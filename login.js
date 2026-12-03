/* =========================================================
   SETOR SEGURO — Autenticação de demonstração
   Valida o formulário e inicia a sessão local.
   ========================================================= */
(function () {
    "use strict";

    const USER_KEY = "setorSeguro_usuario";
    const form = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("senha");
    const togglePass = document.getElementById("togglePass");
    const rememberInput = document.getElementById("remember");
    const loginBtn = document.getElementById("loginBtn");
    const message = document.getElementById("loginMessage");

    function showMessage(text, ok) {
        message.textContent = text;
        message.className = "login-message" + (ok ? " ok" : "");
    }

    function deriveName(email) {
        const name = email
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map(function (part) {
                return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
            })
            .join(" ");

        return name || "Supervisor";
    }

    function setLoading(loading) {
        loginBtn.disabled = loading;
        loginBtn.querySelector("span").textContent = loading ? "Verificando..." : "Acessar plataforma";
    }

    togglePass.addEventListener("click", function () {
        const visible = passwordInput.type === "text";
        passwordInput.type = visible ? "password" : "text";
        togglePass.textContent = visible ? "mostrar" : "ocultar";
        togglePass.setAttribute("aria-label", visible ? "Mostrar senha" : "Ocultar senha");
        passwordInput.focus();
    });

    form.addEventListener("input", function () {
        if (message.textContent) showMessage("", false);
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showMessage("Informe um e-mail corporativo válido.", false);
            emailInput.focus();
            return;
        }

        if (password.length < 4) {
            showMessage("A senha deve ter pelo menos 4 caracteres.", false);
            passwordInput.focus();
            return;
        }

        setLoading(true);
        showMessage("", true);

        window.setTimeout(function () {
            try {
                const name = deriveName(email);

                if (rememberInput && !rememberInput.checked) {
                    sessionStorage.setItem(USER_KEY, name);
                    localStorage.removeItem(USER_KEY);
                } else {
                    localStorage.setItem(USER_KEY, name);
                    sessionStorage.removeItem(USER_KEY);
                }

                showMessage("Acesso liberado. Abrindo o painel do turno...", true);
                window.location.href = "index.html";
            } catch (error) {
                setLoading(false);
                showMessage("Não foi possível iniciar a sessão neste dispositivo.", false);
            }
        }, 650);
    });
})();
