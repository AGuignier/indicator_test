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
        const fileInput = document.querySelector('#docx-file');
        const saveButton = document.querySelector('#save-report');
        const pdfButton = document.querySelector('#export-pdf');
        const thumbnailImage = document.querySelector('#report-thumbnail');
        const thumbnailStatus = document.querySelector('#report-thumbnail-status');
        const status = document.querySelector('#status');
        let generatedThumbnail = null;
        let thumbnailUrl = '';
        let thumbnailPromise = null;
        let thumbnailRevision = 0;

        function setStatus(message, isError = false) {
            status.textContent = message;
            status.classList.toggle('error', isError);
        }

        function setBusy(busy) {
            saveButton.disabled = busy;
            pdfButton.disabled = busy;
            fileInput.disabled = busy;
        }

        function clearLocalThumbnail() {
            generatedThumbnail = null;
            if (thumbnailUrl) {
                URL.revokeObjectURL(thumbnailUrl);
                thumbnailUrl = '';
            }
            thumbnailImage.hidden = true;
            thumbnailImage.removeAttribute('src');
        }

        function showLocalThumbnail(blob) {
            if (thumbnailUrl) {
                URL.revokeObjectURL(thumbnailUrl);
            }
            generatedThumbnail = blob;
            thumbnailUrl = URL.createObjectURL(blob);
            thumbnailImage.src = thumbnailUrl;
            thumbnailImage.hidden = false;
            thumbnailStatus.classList.remove('error');
            thumbnailStatus.textContent = 'Aperçu généré. Il sera envoyé sur le serveur lors de l’enregistrement.';
        }

        function showServerThumbnail(report) {
            if (!report.lienImage) {
                return;
            }

            clearLocalThumbnail();
            thumbnailImage.src = 'rapport_export.php?format=image&id=' + encodeURIComponent(report.id) + '&v=' + Date.now();
            thumbnailImage.hidden = false;
            thumbnailStatus.classList.remove('error');
            thumbnailStatus.textContent = 'Vignette enregistrée sur le serveur.';
        }

        function generateThumbnail(detail) {
            const revision = ++thumbnailRevision;
            clearLocalThumbnail();
            thumbnailStatus.classList.remove('error');
            thumbnailStatus.textContent = 'Génération de l’aperçu de la première page…';

            thumbnailPromise = (async () => {
                try {
                    if (!window.reportThumbnail) {
                        throw new Error('Le module de génération d’image n’a pas pu être chargé.');
                    }
                    const blob = await window.reportThumbnail.create(
                        detail.firstPageHtml,
                        detail.styles?.length ? detail.styles : api.getStyles()
                    );
                    if (revision !== thumbnailRevision) {
                        return null;
                    }
                    showLocalThumbnail(blob);
                    return blob;
                } catch (error) {
                    if (revision === thumbnailRevision) {
                        console.error(error);
                        thumbnailStatus.textContent = error.message || 'La vignette n’a pas pu être générée.';
                        thumbnailStatus.classList.add('error');
                    }
                    return null;
                }
            })();

            return thumbnailPromise;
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
                if (thumbnailPromise) {
                    await thumbnailPromise;
                    setStatus('Enregistrement du rapport…');
                }

                const html = api.getDocumentHtml();
                const docx = window.htmlDocx.asBlob(html);
                const form = new FormData();
                form.append('action', 'save');
                form.append('id', idInput.value);
                form.append('nom', nameInput.value);
                form.append('html', html);
                form.append('docx', docx, safeFilename(nameInput.value) + '.docx');

                if (generatedThumbnail) {
                    form.append('image', generatedThumbnail, 'first-page.jpg');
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
                showServerThumbnail(result.report);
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
            generateThumbnail(event.detail);
        });

        window.addEventListener('beforeunload', () => {
            if (thumbnailUrl) {
                URL.revokeObjectURL(thumbnailUrl);
            }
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
