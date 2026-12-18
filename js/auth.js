
// Mengambil elemen dari halaman
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");

// Menampilkan pesan
function showMessage(message) {
    if (authMessage) {
        authMessage.textContent = message;
    }
}

// Jika pelanggan baru selesai mendaftar
if (window.location.search.includes("registered=1")) {
    showMessage(
        "Akun berhasil dibuat! Silakan cek email jika diminta verifikasi, lalu login."
    );
}

// =========================
// PENDAFTARAN AKUN
// =========================

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("register-email").value;
        const password = document.getElementById("register-password").value;

        showMessage("Sedang membuat akun...");

        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                emailRedirectTo: window.location.origin + "/auth.html"
            }
        });

        if (error) {
            showMessage("Pendaftaran gagal: " + error.message);
            return;
        }

        // Berhasil daftar, pindah ke halaman login
        window.location.href = "auth.html?registered=1";
    });
}

// =========================
// LOGIN PELANGGAN
// =========================

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;

        showMessage("Sedang login...");

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            showMessage("Login gagal: " + error.message);
            return;
        }

        showMessage("Login berhasil! Mengarahkan ke beranda...");

        window.location.href = "index.html";
    });
}

