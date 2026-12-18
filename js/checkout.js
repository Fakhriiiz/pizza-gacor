// PIZZA GACOR — Checkout, Diskon, Pembayaran, dan Penyimpanan Pesanan

document.addEventListener("DOMContentLoaded", async () => {
    const productContainer = document.getElementById("checkout-product");
    const promoForm = document.getElementById("promo-form");
    const promoInput = document.getElementById("promo-code");
    const promoMessage = document.getElementById("promo-message");

    const originalPriceElement = document.getElementById("original-price");
    const discountPriceElement = document.getElementById("discount-price");
    const finalPriceElement = document.getElementById("final-price");

    const orderButton = document.getElementById("order-whatsapp");

    const whatsappNumber = "62895324852834";
    const PROMO_CODE = "GACORHEMAT";
    const DISCOUNT_PERCENT = 10;

    let selectedPizza = null;
    let discountApplied = false;
    let currentUser = null;
    let isProcessing = false;

    // Format harga menjadi Rupiah.
    function formatPrice(price) {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0
        }).format(price);
    }

    // Mengamankan teks HTML.
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // Menampilkan pesan kesalahan.
    function showError(message) {
        productContainer.textContent = message;
        orderButton.disabled = true;
        console.error(message);
    }

    // Periksa elemen halaman.
    if (
        !productContainer ||
        !promoForm ||
        !promoInput ||
        !promoMessage ||
        !originalPriceElement ||
        !discountPriceElement ||
        !finalPriceElement ||
        !orderButton
    ) {
        console.error("Elemen checkout tidak ditemukan.");
        return;
    }

    try {
        // =========================
        // PERIKSA LOGIN
        // =========================

        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "auth.html";
            return;
        }

        currentUser = sessionData.session.user;

        // =========================
        // AMBIL ID PIZZA
        // =========================

        const params = new URLSearchParams(window.location.search);
        const pizzaId = params.get("id");

        if (!pizzaId || !/^\d+$/.test(pizzaId)) {
            showError("ID pesanan tidak ditemukan.");
            return;
        }

        // =========================
        // AMBIL DATA PIZZA
        // =========================

        const { data: pizza, error: pizzaError } = await supabaseClient
            .from("products")
            .select("id, name, description, price, badge")
            .eq("id", Number(pizzaId))
            .maybeSingle();

        if (pizzaError) {
            showError("Gagal mengambil data pizza: " + pizzaError.message);
            return;
        }

        if (!pizza) {
            showError("Pizza tidak ditemukan di database.");
            return;
        }

        selectedPizza = pizza;

        // =========================
        // HITUNG TOTAL
        // =========================

        function getPriceDetails() {
            const originalPrice = Number(selectedPizza.price);

            const discount = discountApplied
                ? Math.round(originalPrice * DISCOUNT_PERCENT / 100)
                : 0;

            const finalPrice = originalPrice - discount;

            return {
                originalPrice,
                discount,
                finalPrice
            };
        }

        function updateTotal() {
            const { originalPrice, discount, finalPrice } =
                getPriceDetails();

            originalPriceElement.textContent = formatPrice(originalPrice);
            discountPriceElement.textContent = formatPrice(discount);
            finalPriceElement.textContent = formatPrice(finalPrice);
        }

        // =========================
        // TAMPILKAN PRODUK
        // =========================

        productContainer.innerHTML = `
            <h3>${escapeHTML(selectedPizza.name)}</h3>
            <p>${escapeHTML(selectedPizza.description)}</p>
            <p>Harga: ${formatPrice(Number(selectedPizza.price))}</p>
        `;

        updateTotal();

        // =========================
        // KODE PROMO
        // =========================

        promoForm.addEventListener("submit", event => {
            event.preventDefault();

            const code = promoInput.value.trim().toUpperCase();

            if (code === PROMO_CODE) {
                discountApplied = true;
                promoMessage.textContent =
                    "Selamat! Diskon 10% berhasil digunakan.";
            } else {
                discountApplied = false;
                promoMessage.textContent =
                    "Kode promo tidak valid.";
            }

            updateTotal();
        });

        // =========================
        // METODE PEMBAYARAN
        // =========================

        function getPaymentMethod() {
            const selectedPayment = document.querySelector(
                'input[name="payment-method"]:checked'
            );

            return selectedPayment ? selectedPayment.value : null;
        }

        // =========================
        // SIMPAN PESANAN KE SUPABASE
        // =========================

        async function saveOrder(paymentMethod) {
            const { originalPrice, discount, finalPrice } =
                getPriceDetails();

            const orderData = {
                user_id: currentUser.id,
                customer_email: currentUser.email ?? null,
                product_name: selectedPizza.name,
                quantity: 1,
                price: originalPrice,
                discount: discount,
                total: finalPrice,
                payment_method: paymentMethod,
                status: "Menunggu"
            };

            const { data, error } = await supabaseClient
                .from("orders")
                .insert([orderData])
                .select()
                .single();

            if (error) {
                throw error;
            }

            return data;
        }

        // =========================
        // PESAN WHATSAPP
        // =========================

        orderButton.addEventListener("click", async () => {
            if (!selectedPizza || isProcessing) return;

            const paymentMethod = getPaymentMethod();

            if (!paymentMethod) {
                alert("Silakan pilih metode pembayaran.");
                return;
            }

            // Buka tab terlebih dahulu agar tidak diblokir browser.
            const whatsappWindow = window.open("about:blank", "_blank");

            if (!whatsappWindow) {
                alert("Izinkan pop-up browser untuk membuka WhatsApp.");
                return;
            }

            isProcessing = true;
            orderButton.disabled = true;
            orderButton.textContent = "MENYIMPAN PESANAN...";

            try {
                // Simpan transaksi ke Supabase.
                const savedOrder = await saveOrder(paymentMethod);

                const { originalPrice, discount, finalPrice } =
                    getPriceDetails();

                const message =
                    `Halo PIZZA GACOR! Saya ingin memesan:\n\n` +
                    `Nomor Pesanan: #${savedOrder.id}\n` +
                    `Nama Pizza: ${selectedPizza.name}\n` +
                    `Harga awal: ${formatPrice(originalPrice)}\n` +
                    `Diskon: ${formatPrice(discount)}\n` +
                    `Total bayar: ${formatPrice(finalPrice)}\n\n` +
                    `Kode promo: ${discountApplied ? PROMO_CODE : "Tidak digunakan"}\n` +
                    `Metode pembayaran: ${paymentMethod}\n\n` +
                    `Mohon konfirmasi pesanan saya. Terima kasih!`;

                const whatsappURL =
                    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

                // Buka WhatsApp setelah pesanan berhasil disimpan.
                whatsappWindow.location.href = whatsappURL;

                orderButton.textContent = "PESANAN TERSIMPAN!";

            } catch (error) {
                console.error("Gagal menyimpan pesanan:", error);

                whatsappWindow.close();

                alert(
                    "Pesanan gagal disimpan ke database.\n\n" +
                    "Silakan coba kembali. Detail: " + error.message
                );

                orderButton.disabled = false;
                orderButton.textContent = "PESAN VIA WHATSAPP";
                isProcessing = false;
            }
        });

    } catch (error) {
        console.error("Kesalahan checkout:", error);
        showError("Terjadi kesalahan saat memproses checkout.");
    }
});


