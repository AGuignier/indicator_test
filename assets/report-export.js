(function () {
    function safeFilename(value) {
        const filename = (value || 'rapport')
            .trim()
            .replace(/[\\/:*?"<>|]+/g, '-')
            .replace(/\s+/g, ' ');

        return filename || 'rapport';
    }

    async function pdf(html, name) {
        if (!window.html2pdf) {
            throw new Error('Le module PDF n’a pas pu être chargé. Vérifiez votre connexion puis rechargez la page.');
        }

        const parsed = new DOMParser().parseFromString(html, 'text/html');
        const container = document.createElement('div');
        container.className = 'report-pdf-source';

        parsed.querySelectorAll('style').forEach(style => {
            container.append(style.cloneNode(true));
        });

        if (parsed.body) {
            Array.from(parsed.body.childNodes).forEach(node => {
                container.append(node.cloneNode(true));
            });
        }

        container.style.position = 'fixed';
        container.style.left = '-10000px';
        container.style.top = '0';
        container.style.width = '794px';
        container.style.background = '#ffffff';
        container.style.color = '#000000';
        document.body.append(container);

        try {
            await window.html2pdf().set({
                margin: [10, 10, 10, 10],
                filename: safeFilename(name) + '.pdf',
                image: { type: 'jpeg', quality: 0.95 },
                html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                pagebreak: { mode: ['css', 'legacy'] }
            }).from(container).save();
        } finally {
            container.remove();
        }
    }

    window.reportExport = { pdf };
})();
