(function () {
    let initialized = false;

    function safeFilename(value) {
        return (value || 'rapport').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'rapport';
    }

    function init() {
        if (initialized || !window.indicatorEditor) {
            return;
        }

        initialized = true;

        const api = window.indicatorEditor;
        const nameInput = document.querySelector('#report-name');
        const idInput = document.querySelector('#report-id');
        const imageInput = document.querySelector('#report-image');
        const saveButton = document.querySelector('#save-report');
        const pdfButton = document.querySelector('#export-pdf');
        const status = document.querySelector('#status');

        function setStatus(message, isError = false) {
            status.textContent = message;
            status.classList.toggle('error', isError);
        }

        function setBusy(busy) {
            saveButton.disabled = busy;
            pdfButton.disabled = busy;
        }

        async function save() {
            if (!nameInput.value.trim()) {
                setStatus('Le nom du rapport est requis.', true);
                nameInput.focus();
                return;
            }

            if (!window.htmlDocx) {
                setStatus('Le module Word n’a pas pu être chargé.', true);
                return;
            }

            setBusy(true);
            setStatus('Enregistrement du rapport…');

            try {
                const html = api.getDocumentHtml();
                const docx = window.htmlDocx.asBlob(html);
                const form = new FormData();
                form.append('action', 'save');
                form.append('id', idInput.value);
                form.append('nom', nameInput.value);
                form.append('html', html);
                form.append('docx', docx, safeFilename(nameInput.value) + '.docx');

                if (imageInput.files[0]) {
                    form.append('image', imageInput.files[0]);
                }

                const response = await fetch('rapport_actions.php', {
                    method: 'POST',
                    headers: { 'X-CSRF-Token': window.reportCsrf || '' },
                    body: form
                });
                const result = await response.json().catch(() => null);

                if (!response.ok || !result || !result.success) {
                    throw new Error(result?.message || 'Erreur lors de l’enregistrement.');
                }

                idInput.value = result.report.id;
                window.history.replaceState({}, '', 'page_rapport.php?id=' + encodeURIComponent(result.report.id));
                setStatus('Rapport enregistré.');
            } catch (error) {
                console.error(error);
                setStatus(error.message || 'Erreur lors de l’enregistrement.', true);
            } finally {
                setBusy(false);
            }
        }

        async function exportPdf() {
            setBusy(true);
            setStatus('Génération du PDF…');

            try {
                await window.reportExport.pdf(api.getDocumentHtml(), nameInput.value);
                setStatus('PDF généré.');
            } catch (error) {
                console.error(error);
                setStatus(error.message || 'Erreur lors de la génération du PDF.', true);
            } finally {
                setBusy(false);
            }
        }

        api.setBaseName(nameInput.value);

        if (Array.isArray(window.initialWordStyles) && window.initialWordStyles.length > 0) {
            api.setStyles(window.initialWordStyles);
        }

        nameInput.addEventListener('input', () => {
            api.setBaseName(nameInput.value);
        });

        window.addEventListener('indicator:imported', event => {
            if (!idInput.value && (!nameInput.value || nameInput.value === 'Nouveau rapport')) {
                nameInput.value = event.detail.baseName;
            }

            api.setBaseName(nameInput.value);
        });

        saveButton.addEventListener('click', save);
        pdfButton.addEventListener('click', exportPdf);
    }

    if (window.indicatorEditor) {
        init();
    } else {
        window.addEventListener('indicator:ready', init, { once: true });
    }
})();
