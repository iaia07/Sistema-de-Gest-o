/* =========================================================
   SETOR SEGURO — Relatórios diários e ocorrências
   Dados persistidos em localStorage.
   ========================================================= */
(function () {
    "use strict";

    const KEYS = {
        ocorrencias: "setorSeguro_ocorrencias",
        usuario: "setorSeguro_usuario"
    };

    const ROUTINES = {
        abertura: {
            title: "Abertura do setor",
            items: [
                "Sinalização de segurança e rotas de fuga visíveis",
                "Extintores e alarmes desobstruídos",
                "Iluminação e ventilação operacionais",
                "EPIs disponíveis e em bom estado",
                "Áreas comuns higienizadas antes do turno"
            ]
        },
        fechamento: {
            title: "Fechamento do setor",
            items: [
                "Máquinas e equipamentos desligados",
                "Resíduos segregados e descartados",
                "Bancadas e utensílios higienizados",
                "Acessos e saídas de emergência liberados",
                "Leitura de medidores registrada"
            ]
        }
    };

    const REPORTS = [
        {
            id: "dia-1",
            label: "Dia 1",
            offset: -2,
            checks: {
                abertura: [true, true, true, true, true],
                fechamento: [true, true, true, true, true]
            }
        },
        {
            id: "dia-2",
            label: "Dia 2",
            offset: -1,
            checks: {
                abertura: [true, true, true, true, true],
                fechamento: [true, true, true, false, false]
            }
        },
        {
            id: "dia-3",
            label: "Dia 3",
            offset: 0,
            checks: {
                abertura: [false, false, false, false, false],
                fechamento: [false, false, false, false, false]
            }
        }
    ];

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

    function initialsFromEmail(value) {
        const local = String(value).split("@")[0];
        const parts = local.split(/[._\-\s]+/).filter(Boolean);
        const letters = parts.length > 1
            ? parts.slice(0, 2).map(function (part) { return part.charAt(0); }).join("")
            : local.slice(0, 2);

        return letters.toUpperCase() || "SS";
    }

    function hydrateUser() {
        const stored = (
            localStorage.getItem(KEYS.usuario) ||
            sessionStorage.getItem(KEYS.usuario) ||
            ""
        ).trim();
        const name = stored || "Supervisor";

        const nameEl = document.getElementById("userName");
        const initialsEl = document.getElementById("userInitials");
        if (nameEl) nameEl.textContent = name;
        if (initialsEl) initialsEl.textContent = initialsFromEmail(name);
    }

    function renderDates() {
        const now = new Date();
        const label = now
            .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
            .replace(/\./g, "")
            .toUpperCase();

        const todayLabel = document.getElementById("todayLabel");
        const footerTime = document.getElementById("footerTime");
        if (todayLabel) todayLabel.textContent = label;
        if (footerTime) footerTime.textContent = currentTime();
    }

    /* ---------- Relatórios ---------- */

    function dateFromOffset(offset) {
        const date = new Date();
        date.setDate(date.getDate() + offset);
        return date;
    }

    function formatReportDate(date) {
        return date.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    function reportStats(report) {
        const abertura = report.checks.abertura.filter(Boolean).length;
        const fechamento = report.checks.fechamento.filter(Boolean).length;
        const total = ROUTINES.abertura.items.length + ROUTINES.fechamento.items.length;
        const checked = abertura + fechamento;
        const percent = Math.round((checked / total) * 100);

        let status = "Pendente";
        let statusClass = "";

        if (checked === total) {
            status = "Concluído";
            statusClass = "is-done";
        } else if (checked > 0) {
            status = "Em andamento";
            statusClass = "is-progress";
        }

        return {
            abertura: abertura,
            fechamento: fechamento,
            checked: checked,
            total: total,
            percent: percent,
            status: status,
            statusClass: statusClass
        };
    }

    function occurrencesForDate(key) {
        return getOccurrences().filter(function (occurrence) {
            return dateKey(new Date(occurrence.createdAt)) === key;
        });
    }

    function renderReports() {
        const grid = document.getElementById("reportGrid");
        if (!grid) return;

        grid.innerHTML = "";

        REPORTS.forEach(function (report) {
            const stats = reportStats(report);
            const date = dateFromOffset(report.offset);
            const occurrences = occurrencesForDate(dateKey(date));
            const countLabel = occurrences.length === 1 ? "ocorrência" : "ocorrências";

            const card = document.createElement("article");
            card.className = "panel report-card";
            card.innerHTML =
                '<div class="report-card-top">' +
                    '<span class="report-day">' + escapeHTML(report.label) + '</span>' +
                    '<span class="status-pill ' + stats.statusClass + '">' + stats.status + '</span>' +
                '</div>' +
                '<h3>Relatório do ' + escapeHTML(report.label) + '</h3>' +
                '<p class="report-date">' + formatReportDate(date) + '</p>' +
                '<div class="report-stats">' +
                    '<span><b>' + stats.checked + '</b>/' + stats.total + ' itens</span>' +
                    '<span><b>' + occurrences.length + '</b> ' + countLabel + '</span>' +
                '</div>' +
                '<div class="report-progress"><i style="width:' + stats.percent + '%"></i></div>' +
                '<button type="button" class="btn btn-primary btn-sm" data-report="' + escapeHTML(report.id) + '">Acessar</button>';

            grid.appendChild(card);
        });
    }

    function renderReportChecklist(type, checks) {
        return '<ul class="report-checklist">' +
            ROUTINES[type].items.map(function (item, index) {
                const ok = Boolean(checks[index]);
                return '<li class="' + (ok ? "ok" : "no") + '">' +
                    '<span class="report-check" aria-hidden="true">' + (ok ? "✓" : "✕") + '</span>' +
                    '<span>' + escapeHTML(item) + '</span>' +
                '</li>';
            }).join("") +
        '</ul>';
    }

    function renderReportOccurrences(occurrences) {
        return '<div class="report-occ-list">' +
            occurrences.map(function (occurrence) {
                return '<div class="report-occ">' +
                    '<div class="report-occ-info">' +
                        '<strong>' + escapeHTML(occurrence.local) + '</strong>' +
                        '<span>' + escapeHTML(occurrence.setor) + ' · ' + escapeHTML(occurrence.id) + ' · ' + formatWhen(occurrence.createdAt) + '</span>' +
                    '</div>' +
                    '<div class="occ-badges">' +
                        '<span class="badge ' + severityClass(occurrence.severity) + '">' + (SEVERITY_LABEL[occurrence.severity] || "Média") + '</span>' +
                        '<span class="badge ' + statusClass(occurrence.status) + '">' + escapeHTML(occurrence.status) + '</span>' +
                    '</div>' +
                '</div>';
            }).join("") +
        '</div>';
    }

    function openReport(id) {
        const report = REPORTS.find(function (item) { return item.id === id; });
        const dialog = document.getElementById("reportDialog");
        const body = document.getElementById("reportDialogBody");
        if (!report || !dialog || !body) return;

        const stats = reportStats(report);
        const date = dateFromOffset(report.offset);
        const occurrences = occurrencesForDate(dateKey(date));

        body.innerHTML =
            '<div class="modal-top">' +
                '<div>' +
                    '<span class="eyebrow">' + escapeHTML(report.label) + '</span>' +
                    '<h2 id="reportDialogTitle">Relatório do ' + escapeHTML(report.label) + '</h2>' +
                    '<p class="modal-text">' + formatReportDate(date) + '</p>' +
                    '<div class="detail-badges">' +
                        '<span class="status-pill ' + stats.statusClass + '">' + stats.status + '</span>' +
                    '</div>' +
                '</div>' +
                '<button type="button" class="modal-close" data-close aria-label="Fechar">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
                '</button>' +
            '</div>' +
            '<dl class="detail-grid">' +
                '<div><dt>Abertura</dt><dd>' + stats.abertura + '/5 itens</dd></div>' +
                '<div><dt>Fechamento</dt><dd>' + stats.fechamento + '/5 itens</dd></div>' +
                '<div><dt>Aderência</dt><dd>' + stats.percent + '%</dd></div>' +
                '<div><dt>Ocorrências</dt><dd>' + occurrences.length + '</dd></div>' +
            '</dl>' +
            '<div class="report-block">' +
                '<h3>' + ROUTINES.abertura.title + '</h3>' +
                renderReportChecklist("abertura", report.checks.abertura) +
            '</div>' +
            '<div class="report-block">' +
                '<h3>' + ROUTINES.fechamento.title + '</h3>' +
                renderReportChecklist("fechamento", report.checks.fechamento) +
            '</div>' +
            '<div class="report-block">' +
                '<h3>Ocorrências do dia</h3>' +
                (occurrences.length ? renderReportOccurrences(occurrences) : '<p class="report-empty">Nenhuma ocorrência registrada neste dia.</p>') +
            '</div>' +
            '<div class="modal-actions">' +
                '<a class="btn btn-primary btn-sm" href="gerador.html">Registrar ocorrência</a>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-close>Fechar</button>' +
            '</div>';

        body.querySelectorAll("[data-close]").forEach(function (button) {
            button.addEventListener("click", function () { dialog.close(); });
        });

        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            dialog.setAttribute("open", "");
        }
    }

    /* ---------- Renderização das ocorrências ---------- */

    function severityClass(severity) {
        return "sev-" + (SEVERITY_LABEL[severity] ? severity : "media");
    }

    function statusClass(status) {
        if (status === "Resolvida") return "st-resolvida";
        if (status === "Em análise") return "st-analise";
        return "st-aberta";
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
        renderReports();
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
        renderReports();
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

    function doSignOut() {
        localStorage.removeItem(KEYS.usuario);
        sessionStorage.removeItem(KEYS.usuario);
        window.location.href = "login.html";
    }

    /* ---------- Inicialização ---------- */

    function bindEvents() {
        document.querySelectorAll(".filter").forEach(function (button) {
            button.addEventListener("click", function () {
                occurrenceFilter = button.dataset.filter;
                document.querySelectorAll(".filter").forEach(function (item) {
                    item.classList.toggle("active", item === button);
                });
                renderOccurrences();
            });
        });

        const reportGrid = document.getElementById("reportGrid");
        if (reportGrid) {
            reportGrid.addEventListener("click", function (event) {
                const button = event.target.closest("[data-report]");
                if (button) openReport(button.dataset.report);
            });
        }

        const signOutBtn = document.getElementById("signOutBtn");
        if (signOutBtn) signOutBtn.addEventListener("click", openSignOut);

        const cancelSignOut = document.getElementById("cancelSignOut");
        if (cancelSignOut) {
            cancelSignOut.addEventListener("click", function () {
                const dialog = document.getElementById("signOutDialog");
                if (dialog) dialog.close();
            });
        }

        const confirmSignOutBtn = document.getElementById("confirmSignOut");
        if (confirmSignOutBtn) confirmSignOutBtn.addEventListener("click", doSignOut);

        const occDialog = document.getElementById("occDialog");
        if (occDialog) {
            occDialog.addEventListener("click", function (event) {
                if (event.target === occDialog) occDialog.close();
            });
        }

        const reportDialog = document.getElementById("reportDialog");
        if (reportDialog) {
            reportDialog.addEventListener("click", function (event) {
                if (event.target === reportDialog) reportDialog.close();
            });
        }
    }

    function init() {
        hydrateUser();
        bindEvents();
        renderDates();
        renderReports();
        renderOccurrences();
    }

    document.addEventListener("DOMContentLoaded", init);
})();
