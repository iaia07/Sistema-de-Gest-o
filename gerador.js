/* =========================================================
   SETOR SEGURO — Registro de ocorrências
   Valida o formulário, processa a evidência e salva o
   reporte no localStorage.
   ========================================================= */
(function () {
    "use strict";

    const STORAGE_KEY = "setorSeguro_ocorrencias";
    const USER_KEY = "setorSeguro_usuario";
    const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

    const form = document.getElementById("occurrenceForm");
    const formMessage = document.getElementById("formMessage");
    const submitBtn = document.getElementById("submitBtn");
    const photoInput = document.getElementById("occPhoto");
    const preview = document.getElementById("photoPreview");
    const previewImage = document.getElementById("photoPreviewImage");
    const fileName = document.getElementById("photoFileName");
    const removePhoto = document.getElementById("removePhoto");
    const uploadLabel = document.querySelector(".upload");

    let photoData = "";
    let submitting = false;

    /* ---------- Utilidades ---------- */

    function loadOccurrences() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }

    function nextId(occurrences) {
        const numbers = occurrences
            .map(function (occurrence) {
                return parseInt(String(occurrence.id).replace(/\D/g, ""), 10);
            })
            .filter(function (number) {
                return !Number.isNaN(number);
            });

        const highest = numbers.length ? Math.max.apply(null, numbers) : 1042;
        return "OC-" + (highest + 1);
    }

    function showMessage(text, type) {
        formMessage.textContent = text;
        formMessage.className = "form-message " + type;
    }

    function clearMessage() {
        formMessage.textContent = "";
        formMessage.className = "form-message";
    }

    function deriveName(email) {
        return email
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map(function (part) {
                return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
            })
            .join(" ");
    }

    /* ---------- Cabeçalho ---------- */

    function hydrateUser() {
        const stored = (
            localStorage.getItem(USER_KEY) ||
            sessionStorage.getItem(USER_KEY) ||
            ""
        ).trim();
        const name = stored || "Rafael Souza";
        const initials = name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(function (part) { return part.charAt(0); })
            .join("")
            .toUpperCase() || "SS";

        document.getElementById("userName").textContent = name;
        document.getElementById("userInitials").textContent = initials;
    }

    function preselectType() {
        const params = new URLSearchParams(window.location.search);
        const type = params.get("tipo");

        if (type !== "insegura" && type !== "higiene") return;

        const radio = form.querySelector('input[name="occType"][value="' + type + '"]');
        if (radio) radio.checked = true;
    }

    /* ---------- Evidência ---------- */

    function resetPhoto() {
        photoData = "";
        photoInput.value = "";
        preview.hidden = true;
        previewImage.removeAttribute("src");
        fileName.textContent = "";
        uploadLabel.style.display = "";
    }

    function onPhotoChange() {
        const file = photoInput.files && photoInput.files[0];
        if (!file) return;

        clearMessage();

        if (!file.type.startsWith("image/")) {
            showMessage("Selecione um arquivo de imagem válido (JPG ou PNG).", "error");
            resetPhoto();
            return;
        }

        if (file.size > MAX_PHOTO_BYTES) {
            showMessage("A imagem ultrapassa 2 MB. Escolha um arquivo menor.", "error");
            resetPhoto();
            return;
        }

        const reader = new FileReader();
        reader.onload = function () {
            photoData = String(reader.result);
            previewImage.src = photoData;
            fileName.textContent = file.name;
            preview.hidden = false;
            uploadLabel.style.display = "none";
        };
        reader.onerror = function () {
            showMessage("Não foi possível ler a imagem. Tente novamente.", "error");
            resetPhoto();
        };
        reader.readAsDataURL(file);
    }

    /* ---------- Envio ---------- */

    function validate() {
        const setor = document.getElementById("occSetor");
        const local = document.getElementById("occLocal");
        const description = document.getElementById("occDesc");
        const severity = form.querySelector('input[name="occSeverity"]:checked');

        if (!setor.value) {
            setor.focus();
            return "Selecione o setor onde a ocorrência foi identificada.";
        }

        if (!local.value.trim()) {
            local.focus();
            return "Informe o ponto exato da ocorrência.";
        }

        if (!description.value.trim() || description.value.trim().length < 12) {
            description.focus();
            return "Descreva a ocorrência com pelo menos 12 caracteres.";
        }

        if (!severity) {
            return "Selecione a gravidade da ocorrência.";
        }

        return "";
    }

    function onSubmit(event) {
        event.preventDefault();
        if (submitting) return;

        clearMessage();

        const error = validate();
        if (error) {
            showMessage(error, "error");
            return;
        }

        const type = form.querySelector('input[name="occType"]:checked').value;
        const severity = form.querySelector('input[name="occSeverity"]:checked').value;
        const occurrences = loadOccurrences();
        const author =
            (
                localStorage.getItem(USER_KEY) ||
                sessionStorage.getItem(USER_KEY) ||
                ""
            ).trim() ||
            deriveName("supervisor@empresa.com") ||
            "Equipe";

        const record = {
            id: nextId(occurrences),
            type: type,
            setor: document.getElementById("occSetor").value,
            local: document.getElementById("occLocal").value.trim(),
            severity: severity,
            status: "Aberta",
            description: document.getElementById("occDesc").value.trim(),
            action: document.getElementById("occAction").value.trim(),
            photo: photoData,
            author: author,
            createdAt: Date.now()
        };

        submitting = true;
        submitBtn.disabled = true;
        submitBtn.textContent = "Enviando...";

        try {
            occurrences.unshift(record);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(occurrences));

            showMessage(
                "Registro " + record.id + " enviado com sucesso. Redirecionando para o painel...",
                "success"
            );

            window.setTimeout(function () {
                window.location.href = "index.html#ocorrencias";
            }, 1100);
        } catch (error) {
            submitting = false;
            submitBtn.disabled = false;
            submitBtn.textContent = "Enviar registro";
            showMessage("Não foi possível salvar o registro. Tente novamente com uma imagem menor.", "error");
        }
    }

    /* ---------- Inicialização ---------- */

    document.addEventListener("DOMContentLoaded", function () {
        hydrateUser();
        preselectType();

        photoInput.addEventListener("change", onPhotoChange);
        removePhoto.addEventListener("click", resetPhoto);

        form.addEventListener("input", clearMessage);
        form.addEventListener("submit", onSubmit);
    });
})();
