
// PIZZA GACOR — interaksi dan animasi tanpa library tambahan.

document.addEventListener("DOMContentLoaded", () => {
  const menuGrid = document.querySelector("#menu-grid");

  // Menyimpan data menu.
  let currentMenu = [];

  // Format harga menjadi Rupiah.
  function formatPrice(price) {
    if (typeof price === "number" && Number.isFinite(price)) {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
      }).format(price);
    }

    return String(price);
  }

  // Mengamankan teks dari karakter HTML.
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // Mengambil menu dari Supabase atau menu lokal.
  async function renderMenu() {
    if (!menuGrid) return;

    menuGrid.innerHTML = "<p>Memuat menu pizza...</p>";

    try {
      const { data, error } = await supabaseClient
        .from("products")
        .select("id, name, description, price, badge")
        .order("id", { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        // Menggabungkan data database dengan gambar lokal.
        currentMenu = data.map(pizza => {
          const localPizza = pizzaMenu.find(
            item => Number(item.id) === Number(pizza.id)
          );

          return {
            ...pizza,
            image: localPizza?.image || "",
            category: localPizza?.category || ""
          };
        });
      } else {
        // Jika database kosong, gunakan menu lokal.
        currentMenu = pizzaMenu;
      }

    } catch (error) {
      console.error("Gagal mengambil menu Supabase:", error);

      // Jika Supabase bermasalah, gunakan menu lokal.
      currentMenu = pizzaMenu;
    }

    // Tampilkan menu pizza.
    menuGrid.innerHTML = currentMenu.map((pizza, index) => `
      <article class="menu-card reveal"
        data-category="${escapeHTML(pizza.category)}"
        style="--delay:${(index % 3) * 90}ms">

        <div class="menu-card__image">
          <img
            src="${escapeHTML(pizza.image)}"
            alt="${escapeHTML(pizza.name)}"
            loading="lazy">

          <span class="menu-card__badge">
            ${escapeHTML(pizza.badge)}
          </span>
        </div>

        <div class="menu-card__body">
          <div class="menu-card__top">
            <h3>${escapeHTML(pizza.name)}</h3>

            <span class="menu-card__price">
              ${escapeHTML(formatPrice(pizza.price))}
            </span>
          </div>

          <p>${escapeHTML(pizza.description)}</p>

          <button
            class="menu-card__order"
            type="button"
            data-order-id="${Number(pizza.id)}">

            ORDER NOW <span>↗</span>
          </button>
        </div>
      </article>
    `).join("");

    observeReveals();
  }

  // ==================================
  // SISTEM PEMESANAN PELANGGAN
  // ==================================

  menuGrid?.addEventListener("click", async event => {
    const button = event.target.closest("[data-order-id]");

    if (!button) return;

    // Periksa status login pelanggan.
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      alert("Gagal memeriksa login. Silakan coba lagi.");
      console.error(error);
      return;
    }

    // Jika belum login, arahkan ke halaman login.
    if (!data.session) {
      alert("Silakan login terlebih dahulu untuk memesan pizza.");
      window.location.href = "auth.html";
      return;
    }

    // Cari pizza yang dipilih.
    const selectedPizza = currentMenu.find(
      item => Number(item.id) === Number(button.dataset.orderId)
    );

    if (!selectedPizza) {
      alert("Pizza tidak ditemukan.");
      return;
    }

    // Jika sudah login, lanjutkan ke halaman checkout.
    window.location.href =
      `checkout.html?id=${encodeURIComponent(selectedPizza.id)}`;
  });

  // ==================================
  // NAVIGASI MOBILE
  // ==================================

  const toggle = document.querySelector(".nav__toggle");
  const navMenu = document.querySelector("#nav-menu");

  function closeNav() {
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.setAttribute("aria-label", "Buka menu");
    navMenu?.classList.remove("is-open");
  }

  toggle?.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";

    toggle.setAttribute("aria-expanded", String(!isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Buka menu" : "Tutup menu");

    navMenu?.classList.toggle("is-open", !isOpen);
  });

  navMenu?.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", closeNav);
  });

  // ==================================
  // SMOOTH SCROLLING
  // ==================================

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));

      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "start"
      });
    });
  });

  // ==================================
  // ANIMASI REVEAL
  // ==================================

  let revealObserver;

  function observeReveals() {
    const elements = document.querySelectorAll(
      ".reveal:not(.is-visible)"
    );

    if (!("IntersectionObserver" in window)) {
      elements.forEach(element =>
        element.classList.add("is-visible")
      );
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
    }

    elements.forEach(element =>
      revealObserver.observe(element)
    );
  }

  // ==================================
  // TAHUN COPYRIGHT OTOMATIS
  // ==================================

  const year = document.querySelector("#year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // Jalankan menu.
  renderMenu();

  observeReveals();
});
