/* =========================================================
   SETOR SEGURO — Painel de rotinas e ocorrências
   Dados persistidos em localStorage.
   ========================================================= */
(function () {
    "use strict";

    const KEYS = {
        ocorrencias: "setorSeguro_ocorrencias",
        rotinas: "setorSeguro_rotinas",
        usuario: "setorSeguro_usuario"
    };

    const ROUTINES = {
        abertura: {
            label: "Abertura",
            title: "Abertura de setor",
            items: [
                "Sinalização de segurança e rotas de fuga visíveis",
                "Extintores e alarmes desobstruídos",
                "Iluminação e ventilação operacionais",
                "EPIs disponíveis e em bom estado",
                "Áreas comuns higienizadas antes do turno"
            ]
        },
        fechamento: {
            label: "Fechamento",
            title: "Fechamento de setor",
            items: [
                "Máquinas e equipamentos desligados",
                "Resíduos segregados e descartados",
                "Bancadas e utensílios higienizados",
                "Acessos e saídas de emergência liberados",
                "Leitura de medidores registrada"
            ]
        }
    };

    const TOTAL_ITEMS = ROUTINES.abertura.items.length + ROUTINES.fechamento.items.length;

    let day = null;
    let allDays = null;
    let todayKey = "";
    let occurrenceFilter = "todas";

    /* ---------- Utilidades ---------- */

    function loadJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            const value = JSON.parse(raw);
            return value === null || value === undefined ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function saveJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            showToast("Não foi possível salvar os dados neste dispositivo.", "error");
        }
    }

    function dateKey(date) {
        const d = date || new Date();
        return [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, "0"),
            String(d.getDate()).padStart(2, "0")
        ].join("-");
    }

    function escapeHTML(value) {
        return String(value === undefined || value === null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatWhen(timestamp) {
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) return "Data não informada";

        const now = new Date();
        const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === now.toDateString()) return "Hoje · " + time;
        if (date.toDateString() === yesterday.toDateString()) return "Ontem · " + time;

        return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) + " · " + time;
    }

    function currentTime() {
        return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }

    function showToast(message, type) {
        const stack = document.getElementById("toastStack");
        if (!stack) return;

        const toast = document.createElement("div");
        toast.className = "toast " + (type || "");
        toast.textContent = message;
        stack.appendChild(toast);

        window.setTimeout(function () {
            toast.classList.add("out");
            window.setTimeout(function () {
                toast.remove();
            }, 320);
        }, 3600);
    }

    /* ---------- Estado do dia ---------- */

    function emptyDay() {
        return {
            abertura: { checks: ROUTINES.abertura.items.map(() => false), done: false, time: "" },
            fechamento: { checks: ROUTINES.fechamento.items.map(() => false), done: false, time: "" }
        };
    }

    function normalizeRoutine(source, type) {
        const base = source && typeof source === "object" ? source : {};
        const checks = ROUTINES[type].items.map(function (_, index) {
            return Boolean(base.checks && base.checks[index]);
        });
        return {
            checks: checks,
            done: Boolean(base.done),
            time: typeof base.time === "string" ? base.time : ""
        };
    }

    function loadDay() {
        allDays = loadJSON(KEYS.rotinas, {});
        todayKey = dateKey();

        if (!allDays[todayKey] || typeof allDays[todayKey] !== "object") {
            allDays[todayKey] = emptyDay();
        }

        day = {
            abertura: normalizeRoutine(allDays[todayKey].abertura, "abertura"),
            fechamento: normalizeRoutine(allDays[todayKey].fechamento, "fechamento")
        };
        allDays[todayKey] = day;
    }

    function persistDay() {
        allDays[todayKey] = day;
        saveJSON(KEYS.rotinas, allDays);
    }

    /* ---------- Ocorrências ---------- */

    function sampleOccurrences() {
        const now = Date.now();
        return [
            {
                id: "OC-1042",
                type: "insegura",
                setor: "Produção",
                local: "Corredor B · próximo à empilhadeira",
                severity: "alta",
                status: "Aberta",
                description: "Piso com desnível de aproximadamente 3 cm junto à faixa de pedestres. Risco de tropeço em área de circulação de empilhadeiras.",
                action: "Área sinalizada com cones e fita de isolamento.",
                photo: "",
                author: "Rafael Souza",
                createdAt: now - 47 * 60 * 1000
            },
            {
                id: "OC-1041",
                type: "higiene",
                setor: "Refeitório",
                local: "Bancada de apoio · micro-ondas",
                severity: "media",
                status: "Em análise",
                description: "Resíduos acumulados na bancada e ausência de sabão no dispenser próximo à pia.",
                action: "Limpeza imediata solicitada à equipe de apoio.",
                photo: "",
                author: "Marina Alves",
                createdAt: now - 2.4 * 60 * 60 * 1000
            },
            {
                id: "OC-1040",
                type: "insegura",
                setor: "Almoxarifado",
                local: "Prateleira 04 · quadro elétrico",
                severity: "critica",
                status: "Aberta",
                description: "Fiação exposta no quadro elétrico da prateleira 04, com risco de choque durante o manuseio de materiais.",
                action: "Energia do setor desligada preventivamente e manutenção acionada.",
                photo: "",
                author: "Diego Martins",
                createdAt: now - 26 * 60 * 60 * 1000
            }
        ];
    }

    function getOccurrences() {
        const raw = localStorage.getItem(KEYS.ocorrencias);

        if (raw === null) {
            const seeded = sampleOccurrences();
            saveJSON(KEYS.ocorrencias, seeded);
            return seeded;
        }

        const parsed = loadJSON(KEYS.ocorrencias, []);
        return Array.isArray(parsed) ? parsed : [];
    }

    function isOpen(occurrence) {
        return occurrence.status !== "Resolvida";
    }

    /* ---------- Cabeçalho / usuário ---------- */

    function hydrateUser() {
        const stored = (
            localStorage.getItem(KEYS.usuario) ||
            sessionStorage.getItem(KEYS.usuario) ||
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
        document.getElementById("summarySupervisor").textContent = name;
    }

    function renderDates() {
        const now = new Date();
        const label = now
            .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
            .replace(/\./g, "")
            .toUpperCase();

        document.getElementById("todayLabel").textContent = label;
        document.getElementById("todayTag").textContent = label;
        document.getElementById("footerTime").textContent = currentTime();
    }

    /* ---------- Checklists ---------- */

    function buildChecklist(type) {
        const list = document.getElementById(type === "abertura" ? "checkAbertura" : "checkFechamento");
        if (!list) return;

        list.innerHTML = "";
        const routine = day[type];

        ROUTINES[type].items.forEach(function (text, index) {
            const item = document.createElement("li");
            const label = document.createElement("label");
            label.className = "check";

            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = Boolean(routine.checks[index]);
            input.disabled = routine.done;
            input.dataset.routine = type;
            input.dataset.index = String(index);

            const box = document.createElement("span");
            box.className = "check-box";

            const textSpan = document.createElement("span");
            textSpan.className = "check-text";
            textSpan.textContent = text;

            label.append(input, box, textSpan);
            item.appendChild(label);
            list.appendChild(item);
        });
    }

    function buildChecklists() {
        buildChecklist("abertura");
        buildChecklist("fechamento");
    }

    function renderRoutine(type) {
        const routine = day[type];
        const checked = routine.checks.filter(Boolean).length;
        const total = routine.checks.length;
        const percent = Math.round((checked / total) * 100);
        const suffix = type === "abertura" ? "Abertura" : "Fechamento";

        const count = document.getElementById("count" + suffix);
        const bar = document.getElementById("bar" + suffix);
        const status = document.getElementById("status" + suffix);
        const button = document.getElementById("btn" + suffix);
        const card = document.querySelector('.routine[data-routine="' + type + '"]');
        const hint = document.querySelector('[data-hint="' + type + '"]');

        if (count) count.textContent = String(checked);
        if (bar) bar.style.width = percent + "%";
        if (hint) hint.textContent = "";
        if (card) card.classList.toggle("is-complete", routine.done);

        if (status) {
            status.classList.remove("is-progress", "is-done");
            if (routine.done) {
                status.textContent = "Concluído";
                status.classList.add("is-done");
            } else if (checked > 0) {
                status.textContent = "Em andamento";
                status.classList.add("is-progress");
            } else {
                status.textContent = "Pendente";
            }
        }

        if (button) {
            if (routine.done) {
                button.textContent = "Concluído · " + (routine.time || currentTime());
                button.disabled = true;
            } else {
                button.textContent = "Concluir roteiro";
                button.disabled = false;
            }
        }
    }

    function renderSummary() {
        const checked =
            day.abertura.checks.filter(Boolean).length +
            day.fechamento.checks.filter(Boolean).length;
        const percent = Math.round((checked / TOTAL_ITEMS) * 100);
        const doneCount = (day.abertura.done ? 1 : 0) + (day.fechamento.done ? 1 : 0);

        const ring = document.getElementById("shiftRing");
        if (ring) {
            ring.style.setProperty("--p", String(percent));
            ring.setAttribute("aria-label", "Aderência do checklist: " + percent + "%");
        }
        document.getElementById("ringPercent").textContent = percent + "%";

        const navRoutines = document.getElementById("navRoteiros");
        if (navRoutines) navRoutines.textContent = String(2 - doneCount);

        const lastCheck = document.getElementById("lastCheck");
        if (lastCheck) {
            const times = [];
            if (day.abertura.done && day.abertura.time) times.push(day.abertura.time);
            if (day.fechamento.done && day.fechamento.time) times.push(day.fechamento.time);
            lastCheck.textContent = times.length ? times[times.length - 1] : "—";
        }

        renderKPIs();
    }

    function renderKPIs() {
        const doneCount = (day.abertura.done ? 1 : 0) + (day.fechamento.done ? 1 : 0);
        const checked =
            day.abertura.checks.filter(Boolean).length +
            day.fechamento.checks.filter(Boolean).length;

        const occurrences = getOccurrences();
        const open = occurrences.filter(isOpen);
        const critical = open.filter(function (occurrence) {
            return occurrence.severity === "critica";
        }).length;
        const hygiene = occurrences.filter(function (occurrence) {
            return occurrence.type === "higiene";
        });
        const openHygiene = hygiene.filter(isOpen).length;

        document.getElementById("kpiRoteiros").innerHTML = String(doneCount) + "<small>/2</small>";
        document.getElementById("kpiItens").innerHTML = String(checked) + "<small>/" + TOTAL_ITEMS + "</small>";
        document.getElementById("kpiOcorrencias").textContent = String(open.length);
        document.getElementById("kpiCriticas").textContent = String(critical);
        document.getElementById("kpiHigiene").textContent = String(openHygiene);

        document.getElementById("barKpiRoteiros").style.width = (doneCount / 2) * 100 + "%";
        document.getElementById("barKpiItens").style.width = (checked / TOTAL_ITEMS) * 100 + "%";
        document.getElementById("barKpiOcorrencias").style.width =
            (occurrences.length ? (open.length / occurrences.length) * 100 : 0) + "%";
        document.getElementById("barKpiHigiene").style.width =
            (hygiene.length ? (openHygiene / hygiene.length) * 100 : 0) + "%";

        const navOccurrences = document.getElementById("navOcorrencias");
        if (navOccurrences) navOccurrences.textContent = String(open.length);

        const statusCard = document.getElementById("sectorStatus");
        const statusText = document.getElementById("sectorStatusText");
        if (statusCard && statusText) {
            const alert = critical > 0;
            statusCard.classList.toggle("is-alert", alert);
            statusText.textContent = alert ? "Atenção no setor" : "Setor operacional";
        }
    }

    function renderAll() {
        buildChecklists();
        renderRoutine("abertura");
        renderRoutine("fechamento");
        renderSummary();
        renderOccurrences();
        renderDates();
    }

    /* ---------- Ações dos roteiros ---------- */

    function onChecklistChange(event) {
        const input = event.target;
        if (!input || input.type !== "checkbox" || !input.dataset.routine) return;

        const type = input.dataset.routine;
        const index = Number(input.dataset.index);
        if (!day[type] || day[type].done) return;

        day[type].checks[index] = input.checked;
        persistDay();
        renderRoutine(type);
        renderSummary();
    }

    function completeRoutine(type) {
        const routine = day[type];
        if (!routine || routine.done) return;

        const hint = document.querySelector('[data-hint="' + type + '"]');

        if (!routine.checks.every(Boolean)) {
            if (hint) hint.textContent = "Marque todos os itens para concluir.";
            return;
        }

        routine.done = true;
        routine.time = currentTime();
        persistDay();
        buildChecklists();
        renderRoutine("abertura");
        renderRoutine("fechamento");
        renderSummary();
        showToast("Roteiro de " + ROUTINES[type].label.toLowerCase() + " concluído às " + routine.time + ".", "success");
    }

    /* ---------- Renderização das ocorrências ---------- */

    const TYPE_LABEL = {
        insegura: "Condição insegura",
        higiene: "Falha de higiene"
    };

    const SEVERITY_LABEL = {
        critica: "Crítica",
        alta: "Alta",
        media: "Média",
        baixa: "Baixa"
    };

    function severityClass(severity) {
        return "sev-" + (SEVERITY_LABEL[severity] ? severity : "media");
    }

    function statusClass(status) {
        if (status === "Resolvida") return "st-resolvida";
        if (status === "Em análise") return "st-analise";
        return "st-aberta";
    }

    function typeIcon(type) {
        if (type === "higiene") {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69 6.34 8.35a8 8 0 1 0 11.32 0Z"></path></svg>';
        }
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>';
    }

    function renderOccurrences() {
        const list = document.getElementById("occurrencesList");
        if (!list) return;

        const occurrences = getOccurrences()
            .slice()
            .sort(function (a, b) { return b.createdAt - a.createdAt; });

        const filtered = occurrences.filter(function (occurrence) {
            return occurrenceFilter === "todas" || occurrence.type === occurrenceFilter;
        });

        list.innerHTML = "";

        if (!filtered.length) {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            empty.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line></svg>' +
                "<strong>Nenhuma ocorrência neste filtro</strong>" +
                "<p>Os reportes da equipe aparecerão aqui.</p>" +
                '<a href="gerador.html">Registrar ocorrência</a>';
            list.appendChild(empty);
            return;
        }

        filtered.forEach(function (occurrence) {
            const row = document.createElement("button");
            row.type = "button";
            row.className = "occ-row";
            row.setAttribute("aria-label", "Ver detalhes da ocorrência " + occurrence.id);

            row.innerHTML =
                '<span class="occ-icon' + (occurrence.type === "higiene" ? " hygiene" : "") + '">' + typeIcon(occurrence.type) + "</span>" +
                '<span class="occ-main">' +
                    '<span class="occ-title">' + escapeHTML(occurrence.local) + "</span>" +
                    '<span class="occ-meta">' + escapeHTML(occurrence.setor) + " · " + escapeHTML(occurrence.id) + " · " + formatWhen(occurrence.createdAt) + "</span>" +
                "</span>" +
                '<span class="occ-badges">' +
                    '<span class="badge ' + severityClass(occurrence.severity) + '">' + (SEVERITY_LABEL[occurrence.severity] || "Média") + "</span>" +
                    '<span class="badge ' + statusClass(occurrence.status) + '">' + escapeHTML(occurrence.status) + "</span>" +
                "</span>" +
                '<span class="occ-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg></span>';

            row.addEventListener("click", function () {
                openOccurrence(occurrence.id);
            });

            list.appendChild(row);
        });
    }

    /* ---------- Detalhes da ocorrência ---------- */

    function openOccurrence(id) {
        const occurrence = getOccurrences().find(function (item) {
            return item.id === id;
        });
        const dialog = document.getElementById("occDialog");
        const body = document.getElementById("occDialogBody");
        if (!occurrence || !dialog || !body) return;

        body.innerHTML =
            '<div class="modal-top">' +
                "<div>" +
                    '<span class="eyebrow">Ocorrência ' + escapeHTML(occurrence.id) + "</span>" +
                    '<h2 id="occDialogTitle">' + escapeHTML(TYPE_LABEL[occurrence.type] || "Ocorrência") + "</h2>" +
                    '<div class="detail-badges">' +
                        '<span class="badge ' + severityClass(occurrence.severity) + '">' + (SEVERITY_LABEL[occurrence.severity] || "Média") + "</span>" +
                        '<span class="badge ' + statusClass(occurrence.status) + '">' + escapeHTML(occurrence.status) + "</span>" +
                    "</div>" +
                "</div>" +
                '<button type="button" class="modal-close" data-close aria-label="Fechar">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
                "</button>" +
            "</div>" +
            '<dl class="detail-grid">' +
                '<div><dt>Setor</dt><dd>' + escapeHTML(occurrence.setor) + "</dd></div>" +
                '<div><dt>Local</dt><dd>' + escapeHTML(occurrence.local) + "</dd></div>" +
                '<div><dt>Registrado por</dt><dd>' + escapeHTML(occurrence.author || "Equipe") + "</dd></div>" +
                '<div><dt>Registrado em</dt><dd>' + formatWhen(occurrence.createdAt) + "</dd></div>" +
            "</dl>" +
            '<div class="detail-block"><h3>Descrição</h3><p>' + escapeHTML(occurrence.description) + "</p></div>" +
            (occurrence.action ? '<div class="detail-block"><h3>Ação imediata</h3><p>' + escapeHTML(occurrence.action) + "</p></div>" : "") +
            (occurrence.photo ? '<div class="detail-block"><h3>Evidência</h3><img class="detail-photo" src="' + occurrence.photo + '" alt="Evidência da ocorrência"></div>' : "") +
            '<div class="modal-actions">' +
                '<button type="button" class="btn btn-danger btn-sm" data-delete>Excluir</button>' +
                (isOpen(occurrence) ? '<button type="button" class="btn btn-primary btn-sm" data-resolve>Marcar como resolvida</button>' : "") +
                '<button type="button" class="btn btn-ghost btn-sm" data-close>Fechar</button>' +
            "</div>";

        body.querySelectorAll("[data-close]").forEach(function (button) {
            button.addEventListener("click", function () { dialog.close(); });
        });

        const resolveButton = body.querySelector("[data-resolve]");
        if (resolveButton) {
            resolveButton.addEventListener("click", function () {
                resolveOccurrence(id);
            });
        }

        const deleteButton = body.querySelector("[data-delete]");
        if (deleteButton) {
            deleteButton.addEventListener("click", function () {
                deleteOccurrence(id);
            });
        }

        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            dialog.setAttribute("open", "");
        }
    }

    function updateOccurrence(id, changes) {
        const occurrences = getOccurrences().map(function (occurrence) {
            return occurrence.id === id ? Object.assign({}, occurrence, changes) : occurrence;
        });
        saveJSON(KEYS.ocorrencias, occurrences);
    }

    function resolveOccurrence(id) {
        updateOccurrence(id, { status: "Resolvida", resolvedAt: Date.now() });
        closeOccurrenceDialog();
        renderOccurrences();
        renderKPIs();
        showToast("Ocorrência marcada como resolvida.", "success");
    }

    function deleteOccurrence(id) {
        const confirmed = window.confirm("Excluir a ocorrência " + id + "? Esta ação não pode ser desfeita.");
        if (!confirmed) return;

        const occurrences = getOccurrences().filter(function (occurrence) {
            return occurrence.id !== id;
        });

        saveJSON(KEYS.ocorrencias, occurrences);
        closeOccurrenceDialog();
        renderOccurrences();
        renderKPIs();
        showToast("Ocorrência excluída.", "success");
    }

    function closeOccurrenceDialog() {
        const dialog = document.getElementById("occDialog");
        if (dialog && dialog.open) dialog.close();
    }

    /* ---------- Sessão ---------- */

    function openSignOut() {
        const dialog = document.getElementById("signOutDialog");
        if (!dialog) return;
        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            dialog.setAttribute("open", "");
        }
    }

    function confirmSignOut() {
        localStorage.removeItem(KEYS.usuario);
        sessionStorage.removeItem(KEYS.usuario);
        window.location.href = "login.html";
    }

    /* ---------- Inicialização ---------- */

    function bindEvents() {
        document.getElementById("checkAbertura").addEventListener("change", onChecklistChange);
        document.getElementById("checkFechamento").addEventListener("change", onChecklistChange);

        document.querySelectorAll("[data-complete]").forEach(function (button) {
            button.addEventListener("click", function () {
                completeRoutine(button.dataset.complete);
            });
        });

        document.querySelectorAll(".filter").forEach(function (button) {
            button.addEventListener("click", function () {
                occurrenceFilter = button.dataset.filter;
                document.querySelectorAll(".filter").forEach(function (item) {
                    item.classList.toggle("active", item === button);
                });
                renderOccurrences();
            });
        });

        document.getElementById("signOutBtn").addEventListener("click", openSignOut);
        document.getElementById("sidebarSignOut").addEventListener("click", function (event) {
            event.preventDefault();
            openSignOut();
        });

        document.getElementById("cancelSignOut").addEventListener("click", function () {
            document.getElementById("signOutDialog").close();
        });

        document.getElementById("confirmSignOut").addEventListener("click", confirmSignOut);

        const dialog = document.getElementById("occDialog");
        if (dialog) {
            dialog.addEventListener("click", function (event) {
                if (event.target === dialog) dialog.close();
            });
        }
    }

    function init() {
        hydrateUser();
        loadDay();
        bindEvents();
        renderAll();
    }

    document.addEventListener("DOMContentLoaded", init);
})();
