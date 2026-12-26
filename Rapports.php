<?php
declare(strict_types=1);

require_once __DIR__ . '/report_bootstrap.php';

$userId = requirePageUser();
$reports = listReports($userId);
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mes rapports - Indicator</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="assets/reports.css">
    <script src="https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.3/dist/html2pdf.bundle.min.js" defer></script>
    <script src="assets/report-export.js" defer></script>
    <script src="assets/rapports.js" defer></script>
</head>
<body class="reports-page">
    <div class="sidebar">
        <?php include 'menu.php'; ?>
    </div>
    <main class="main-content">
        <div class="report-header">
            <div class="report-logo">Indicator</div>
            <a class="report-button" href="page_rapport.php">Ajouter un rapport</a>
        </div>

        <?php if ($reports === []): ?>
            <div class="report-empty" id="empty-reports">Aucun rapport créé pour le moment.</div>
        <?php else: ?>
            <div class="reports-grid" id="reportsGrid">
                <?php foreach ($reports as $report): ?>
                    <article class="report-card" data-report-id="<?= (int) $report['id'] ?>">
                        <?php if (!empty($report['lienImage'])): ?>
                            <img
                                class="report-card-image"
                                src="rapport_export.php?format=image&amp;id=<?= (int) $report['id'] ?>"
                                alt="Image du rapport <?= e($report['nom']) ?>"
                            >
                        <?php else: ?>
                            <div class="report-card-placeholder" aria-hidden="true">
                                <i class="fas fa-file-word"></i>
                            </div>
                        <?php endif; ?>

                        <div class="report-card-content">
                            <h2><?= e($report['nom']) ?></h2>
                            <p>Créé le <?= e(date('d/m/Y à H:i', strtotime($report['date_creation']))) ?></p>
                        </div>

                        <div class="report-card-actions">
                            <div class="report-action-row">
                                <a
                                    class="report-button"
                                    href="rapport_export.php?format=docx&amp;id=<?= (int) $report['id'] ?>"
                                >Word</a>
                                <button
                                    type="button"
                                    class="report-button"
                                    data-report-action="pdf"
                                    data-report-id="<?= (int) $report['id'] ?>"
                                    data-report-name="<?= e($report['nom']) ?>"
                                >PDF</button>
                                <a
                                    class="report-button"
                                    href="page_rapport.php?id=<?= (int) $report['id'] ?>"
                                >Modifier</a>
                            </div>
                            <div class="report-action-row">
                                <button
                                    type="button"
                                    class="report-button secondary"
                                    data-report-action="duplicate"
                                    data-report-id="<?= (int) $report['id'] ?>"
                                    data-report-name="<?= e($report['nom']) ?>"
                                >Dupliquer</button>
                                <button
                                    type="button"
                                    class="report-button danger"
                                    data-report-action="delete"
                                    data-report-id="<?= (int) $report['id'] ?>"
                                    data-report-name="<?= e($report['nom']) ?>"
                                >Supprimer</button>
                            </div>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </main>
    <script>
        window.reportCsrf = <?= json_encode(csrfToken(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?>;
    </script>
</body>
</html>
