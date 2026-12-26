<?php
declare(strict_types=1);

require_once __DIR__ . '/report_bootstrap.php';

$userId = requirePageUser();
$id = (int) ($_GET['id'] ?? 0);
$report = null;
$initialHtml = '<h1>Nouveau rapport</h1><p>Importez un fichier .docx ou modifiez directement ce texte.</p>';
$initialStyles = [];

try {
    if ($id > 0) {
        $report = findReport($id, $userId);
        $document = readReportDocument($report['lienHtml'], $userId);
        $initialHtml = $document['content'];
        $initialStyles = $document['styles'];
    }
} catch (ReportNotFoundException $error) {
    http_response_code(404);
    exit('Rapport introuvable.');
}

$reportName = $report['nom'] ?? 'Nouveau rapport';
$jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE;
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport - Indicator</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="style2.css">
    <link rel="stylesheet" href="assets/styles.css">
    <link rel="stylesheet" href="assets/reports.css">
</head>
<body class="reports-page report-editor-page">
    <div class="sidebar">
        <?php include 'menu.php'; ?>
    </div>
    <main class="main-content">
        <header class="header report-header report-editor-header">
            <h1 class="page-title report-title">Rapport</h1>
            <div class="header-actions report-top-actions">
                <a class="back-button report-button secondary" href="Rapports.php">
                    <i class="fas fa-arrow-left" aria-hidden="true"></i> Retour
                </a>
                <button type="button" id="save-report" class="save-button report-button">
                    <i class="fas fa-save" aria-hidden="true"></i> Enregistrer
                </button>
                <button type="button" id="export-docx" class="export-button report-button">
                    <i class="fas fa-file-word" aria-hidden="true"></i> Word
                </button>
                <button type="button" id="export-pdf" class="export-button report-button">
                    <i class="fas fa-file-pdf" aria-hidden="true"></i> PDF
                </button>
            </div>
        </header>

        <input type="hidden" id="report-id" value="<?= $id ?>">

        <section class="report-window" aria-label="Importer un document">
            <div class="report-import-fields">
                <label class="report-field" for="report-name">
                    Nom du rapport
                    <input type="text" id="report-name" value="<?= e($reportName) ?>" maxlength="255" required>
                </label>
                <label class="report-field" for="docx-file">
                    Document Word
                    <input
                        type="file"
                        id="docx-file"
                        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    >
                </label>
            </div>

            <div class="report-thumbnail-field">
                <span class="report-thumbnail-label">Aperçu de la première page</span>
                <img
                    id="report-thumbnail"
                    class="report-current-image"
                    <?php if ($report && !empty($report['lienImage'])): ?>
                        src="rapport_export.php?format=image&amp;id=<?= (int) $report['id'] ?>"
                    <?php else: ?>
                        hidden
                    <?php endif; ?>
                    alt="Première page du document Word"
                >
                <span id="report-thumbnail-status" class="report-thumbnail-status" role="status">
                    <?= $report && !empty($report['lienImage'])
                        ? 'Vignette enregistrée sur le serveur.'
                        : 'Elle sera générée automatiquement après l’import du document Word.' ?>
                </span>
            </div>

            <div id="status" class="status" role="status" aria-live="polite">Chargement de l’éditeur…</div>
            <ul id="import-messages" class="messages" aria-label="Messages de conversion" hidden></ul>
        </section>

        <section class="report-window" aria-label="Modifier le document">
            <?php require 'editor_toolbar.php'; ?>

            <div class="report-editor-shell">
                <div
                    id="editor"
                    class="editor"
                    data-initial-content="<?= htmlspecialchars($initialHtml, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"
                ></div>
                <button
                    type="button"
                    id="graph-context-add"
                    class="graph-context-add"
                    title="Ajouter un graphique"
                    aria-label="Ajouter un graphique à cet endroit"
                    hidden
                >+</button>
            </div>
            <div id="word-styles" aria-hidden="true" hidden></div>

            <div id="source-panel" class="source-panel" hidden>
                <label for="source-html">Code HTML du document</label>
                <textarea id="source-html" rows="18" spellcheck="false" wrap="off"></textarea>
                <div class="actions">
                    <button type="button" id="apply-source" class="button primary">Appliquer le HTML</button>
                </div>
            </div>
        </section>

        <noscript>
            <p class="status error">JavaScript doit être activé pour utiliser l’éditeur.</p>
        </noscript>
    </main>

    <div id="report-graph-modal" class="report-graph-modal" hidden>
        <div class="report-graph-dialog" role="dialog" aria-modal="true" aria-labelledby="report-graph-modal-title">
            <div class="report-graph-modal-header">
                <div id="report-graph-modal-title" class="report-graph-modal-title">Ajouter un graphique</div>
                <button
                    type="button"
                    id="report-graph-modal-close"
                    class="report-graph-modal-close"
                    aria-label="Fermer la liste des graphiques"
                ><i class="fas fa-times" aria-hidden="true"></i></button>
            </div>
            <div id="report-graph-list" class="report-graph-list"></div>
            <div id="report-graph-modal-status" class="report-graph-modal-status" role="status" aria-live="polite"></div>
            <div class="report-graph-modal-actions">
                <button type="button" id="report-graph-cancel" class="report-button secondary">Annuler</button>
                <button type="button" id="report-graph-insert" class="report-button" disabled>Ajouter</button>
            </div>
        </div>
    </div>

    <script>
        window.reportCsrf = <?= json_encode(csrfToken(), $jsonFlags) ?>;
        window.initialWordStyles = <?= json_encode($initialStyles, $jsonFlags) ?>;
    </script>
    <?php require 'editor_libraries.php'; ?>
    <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.3/dist/html2pdf.bundle.min.js" defer></script>
    <script src="assets/report-thumbnail.js"></script>
    <script src="assets/report-export.js"></script>
    <script type="module" src="assets/editor.js"></script>
    <script src="assets/report-graphs.js" defer></script>
    <script src="assets/page_rapport.js" defer></script>
</body>
</html>
