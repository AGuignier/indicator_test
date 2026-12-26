<?php
declare(strict_types=1);

$initialHtml = '<h1>Document de test</h1><p>Importez un fichier <strong>.docx</strong> pour commencer, ou modifiez directement ce texte.</p><ul><li>Utilisez la barre d’outils pour la mise en forme.</li><li>Ouvrez le mode HTML pour modifier le code.</li><li>Exportez le résultat en HTML ou en Word.</li></ul>';
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <title>Éditeur Word / HTML avec Tiptap</title>
    <link rel="stylesheet" href="assets/styles.css">
</head>
<body>
<main class="app">
    <header class="header">
        <h1>Éditeur Word / HTML</h1>
        <p>Page de test avec Tiptap, docx-preview, JSZip et DOMPurify. Les conversions s’effectuent localement dans votre navigateur.</p>
    </header>

    <section class="panel" aria-labelledby="import-title">
        <h2 id="import-title">1. Importer un document Word</h2>
        <input
            type="file"
            id="docx-file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            aria-describedby="import-hint"
        >
        <p id="import-hint" class="hint">Formats acceptés : .docx, taille maximale : 10 Mo. Styles, tableaux, numérotation et sauts de page sont conservés dans le HTML. Aucun fichier n’est envoyé au serveur PHP.</p>
        <div id="status" class="status" role="status" aria-live="polite">Chargement de l’éditeur…</div>
        <ul id="import-messages" class="messages" aria-label="Messages de conversion" hidden></ul>
    </section>

    <section class="panel" aria-labelledby="editor-title">
        <div class="section-heading">
            <h2 id="editor-title">2. Modifier le document</h2>
            <button
                type="button"
                id="toggle-source"
                class="button secondary"
                aria-expanded="false"
                aria-controls="source-panel"
            >Modifier le HTML</button>
        </div>

        <div id="toolbar" class="toolbar" role="toolbar" aria-label="Mise en forme du document">
            <button type="button" data-action="bold" data-toggle="true" aria-pressed="false">Gras</button>
            <button type="button" data-action="italic" data-toggle="true" aria-pressed="false">Italique</button>
            <button type="button" data-action="strike" data-toggle="true" aria-pressed="false">Barré</button>
            <button type="button" data-action="paragraph" data-toggle="true" aria-pressed="false">Paragraphe</button>
            <button type="button" data-action="heading1" data-toggle="true" aria-pressed="false">Titre 1</button>
            <button type="button" data-action="heading2" data-toggle="true" aria-pressed="false">Titre 2</button>
            <button type="button" data-action="heading3" data-toggle="true" aria-pressed="false">Titre 3</button>
            <button type="button" data-action="bulletList" data-toggle="true" aria-pressed="false">Liste à puces</button>
            <button type="button" data-action="orderedList" data-toggle="true" aria-pressed="false">Liste numérotée</button>
            <button type="button" data-action="blockquote" data-toggle="true" aria-pressed="false">Citation</button>
            <button type="button" data-action="undo">Annuler</button>
            <button type="button" data-action="redo">Rétablir</button>
        </div>

        <div
            id="editor"
            class="editor"
            data-initial-content="<?= htmlspecialchars($initialHtml, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"
        ></div>
        <div id="word-styles" aria-hidden="true" hidden></div>

        <div id="source-panel" class="source-panel" hidden>
            <label for="source-html">Code HTML du document</label>
            <textarea id="source-html" rows="14" spellcheck="false"></textarea>
            <div class="actions">
                <button type="button" id="apply-source" class="button primary">Appliquer le HTML</button>
            </div>
        </div>
    </section>

    <section class="panel" aria-labelledby="export-title">
        <h2 id="export-title">3. Exporter le résultat</h2>
        <div class="actions">
            <button type="button" id="export-html" class="button secondary">Exporter en HTML</button>
            <button type="button" id="export-docx" class="button primary">Exporter en Word (.docx)</button>
        </div>
        <p class="hint">L’export HTML conserve les CSS du document. L’export Word reste simplifié : sommaire dynamique, compteurs CSS et mises en page complexes peuvent ne pas être recréés.</p>
    </section>

    <noscript>
        <p class="status error">JavaScript doit être activé pour utiliser l’éditeur.</p>
    </noscript>
</main>

<script src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/docx-preview@0.4.1/dist/docx-preview.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/html-docx-js@0.3.1/dist/html-docx.js"></script>
<script type="importmap">
{
    "imports": {
        "@tiptap/core": "https://esm.sh/@tiptap/core@2.27.3?external=@tiptap/pm",
        "@tiptap/pm/": "https://esm.sh/@tiptap/pm@2.27.3/",
        "@tiptap/starter-kit": "https://esm.sh/@tiptap/starter-kit@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-table": "https://esm.sh/@tiptap/extension-table@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-table-row": "https://esm.sh/@tiptap/extension-table-row@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-table-header": "https://esm.sh/@tiptap/extension-table-header@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-table-cell": "https://esm.sh/@tiptap/extension-table-cell@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-image": "https://esm.sh/@tiptap/extension-image@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-link": "https://esm.sh/@tiptap/extension-link@2.27.3?external=@tiptap/core,@tiptap/pm"
    }
}
</script>
<script type="module" src="assets/editor.js"></script>
</body>
</html>
