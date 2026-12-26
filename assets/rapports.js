(function () {
    async function postAction(action, id) {
        const response = await fetch('rapport_actions.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Token': window.reportCsrf || ''
            },
            body: JSON.stringify({ action, id })
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result || !result.success) {
            throw new Error(result?.message || 'Erreur lors du traitement du rapport.');
        }

        return result;
    }

    async function exportPdf(button) {
        const id = Number(button.dataset.reportId);
        const response = await fetch('rapport_export.php?format=html&id=' + encodeURIComponent(id));

        if (!response.ok) {
            throw new Error('Impossible de charger le rapport pour l’export PDF.');
        }

        const html = await response.text();
        await window.reportExport.pdf(html, button.dataset.reportName || 'rapport');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-report-action]').forEach(button => {
            button.addEventListener('click', async () => {
                const action = button.dataset.reportAction;
                const id = Number(button.dataset.reportId);
                const name = button.dataset.reportName || 'ce rapport';

                if (action === 'delete' && !window.confirm('Voulez-vous vraiment supprimer « ' + name + ' » ?')) {
                    return;
                }

                button.disabled = true;

                try {
                    if (action === 'pdf') {
                        await exportPdf(button);
                    } else {
                        await postAction(action, id);
                        window.location.reload();
                    }
                } catch (error) {
                    window.alert(error.message || 'Erreur lors du traitement du rapport.');
                } finally {
                    button.disabled = false;
                }
            });
        });
    });
})();
