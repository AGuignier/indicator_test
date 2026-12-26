(function () {
    async function create(firstPageHtml, styles) {
        if (!window.html2canvas) {
            throw new Error('Le module de génération d’image n’a pas pu être chargé. Vérifiez votre connexion puis rechargez la page.');
        }

        if (!window.DOMPurify) {
            throw new Error('Le module de nettoyage HTML n’a pas pu être chargé.');
        }

        if (!firstPageHtml) {
            throw new Error('La première page du document Word est introuvable.');
        }

        const cleanHtml = window.DOMPurify.sanitize(firstPageHtml, {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ['style', 'script', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
            ALLOW_DATA_ATTR: true,
            ADD_ATTR: ['colwidth']
        });
        const template = document.createElement('template');
        template.innerHTML = cleanHtml;

        const sourcePage = template.content.querySelector('section.docx');
        if (!sourcePage) {
            throw new Error('La première page du document Word est introuvable.');
        }

        const page = sourcePage.cloneNode(true);
        const sandbox = document.createElement('div');
        const style = document.createElement('style');
        const wordStyles = Array.isArray(styles) ? styles.join('\n') : String(styles || '');

        sandbox.className = 'report-thumbnail-source';
        sandbox.setAttribute('aria-hidden', 'true');
        sandbox.style.position = 'fixed';
        sandbox.style.left = '-100000px';
        sandbox.style.top = '0';
        sandbox.style.padding = '0';
        sandbox.style.pointerEvents = 'none';
        sandbox.style.background = '#ffffff';
        style.textContent = `${wordStyles}\n.report-thumbnail-source > section.docx { margin: 0 !important; box-shadow: none !important; break-after: auto !important; page-break-after: auto !important; }`;
        sandbox.append(style, page);
        document.body.append(sandbox);

        try {
            if (document.fonts?.ready) {
                await document.fonts.ready;
            }

            const bounds = page.getBoundingClientRect();
            const pageWidth = bounds.width || page.offsetWidth || 794;
            const canvas = await window.html2canvas(page, {
                backgroundColor: '#ffffff',
                scale: Math.min(2, Math.max(1, 1000 / pageWidth)),
                useCORS: true,
                imageTimeout: 15000,
                logging: false
            });
            const blob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/jpeg', 0.85);
            });

            if (!blob) {
                throw new Error('La vignette JPEG n’a pas pu être générée.');
            }

            return blob;
        } finally {
            sandbox.remove();
        }
    }

    window.reportThumbnail = { create };
})();
