<?php
declare(strict_types=1);

$initialHtml = '<h1>Document de test</h1><p>Importez un fichier <strong>.docx</strong> pour commencer, ou modifiez directement ce texte.</p><ul><li>Utilisez le ruban pour la mise en forme.</li><li>Ouvrez le mode HTML pour modifier le code.</li><li>Exportez le résultat en HTML ou en Word.</li></ul>';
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
<svg class="icon-definitions" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
        <symbol id="i-undo" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 6 6"/></g></symbol>
        <symbol id="i-redo" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 7 5 5-5 5"/><path d="M20 12h-9a6 6 0 0 0-6 6"/></g></symbol>
        <symbol id="i-bold" viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-size="17" font-weight="700" fill="currentColor">B</text></symbol>
        <symbol id="i-italic" viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-size="17" font-style="italic" font-weight="700" fill="currentColor">I</text></symbol>
        <symbol id="i-underline" viewBox="0 0 24 24"><text x="12" y="16" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">U</text><path d="M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
        <symbol id="i-strike" viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">S</text><path d="M4 12h16" fill="none" stroke="currentColor" stroke-width="1.8"/></symbol>
        <symbol id="i-subscript" viewBox="0 0 24 24"><text x="8" y="15" font-size="14" font-weight="700" fill="currentColor">X</text><text x="15" y="19" font-size="9" fill="currentColor">2</text></symbol>
        <symbol id="i-superscript" viewBox="0 0 24 24"><text x="8" y="17" font-size="14" font-weight="700" fill="currentColor">X</text><text x="15" y="9" font-size="9" fill="currentColor">2</text></symbol>
        <symbol id="i-color" viewBox="0 0 24 24"><text x="12" y="15" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">A</text><path d="M5 19h14" fill="none" stroke="#e11d48" stroke-width="3"/></symbol>
        <symbol id="i-highlight" viewBox="0 0 24 24"><path d="m5 15 8-8 4 4-8 8H5v-4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 21h16" fill="none" stroke="#f59e0b" stroke-width="3"/></symbol>
        <symbol id="i-align-left" viewBox="0 0 24 24"><path d="M4 6h16M4 10h10M4 14h16M4 18h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-align-center" viewBox="0 0 24 24"><path d="M4 6h16M7 10h10M4 14h16M7 18h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-align-right" viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M4 14h16M10 18h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-align-justify" viewBox="0 0 24 24"><path d="M4 6h16M4 10h16M4 14h16M4 18h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-bullet-list" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="5" cy="6" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="18" r="1.4"/></g><path d="M9 6h11M9 12h11M9 18h11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-ordered-list" viewBox="0 0 24 24"><g font-size="7" fill="currentColor"><text x="3" y="8">1</text><text x="3" y="14">2</text><text x="3" y="20">3</text></g><path d="M9 6h11M9 12h11M9 18h11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
        <symbol id="i-quote" viewBox="0 0 24 24"><text x="12" y="18" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">“</text></symbol>
        <symbol id="i-link" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></g></symbol>
        <symbol id="i-unlink" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/><path d="m4 4 16 16"/></g></symbol>
        <symbol id="i-table" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></g></symbol>
        <symbol id="i-row-add" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 8h14M3 13h14M8 3v14M18 15v6M15 18h6"/></g></symbol>
        <symbol id="i-column-add" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 8h14M3 13h14M8 3v14M20 3v6M17 6h6"/></g></symbol>
        <symbol id="i-row-delete" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 8h14M3 13h14M8 3v14M15 15l6 6M21 15l-6 6"/></g></symbol>
        <symbol id="i-column-delete" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="3" width="14" height="14" rx="1"/><path d="M3 8h14M3 13h14M8 3v14M17 3l6 6M23 3l-6 6"/></g></symbol>
        <symbol id="i-table-delete" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16M8 9l8 6M16 9l-8 6"/></g></symbol>
        <symbol id="i-merge-cells" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M3 12h18M8 8l4 4-4 4M16 8l-4 4 4 4"/></g></symbol>
        <symbol id="i-split-cell" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M8 12H4M8 8l-4 4 4 4M16 12h4M16 8l4 4-4 4"/></g></symbol>
        <symbol id="i-page-break" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 3h12v18H6z"/><path d="M3 12h18" stroke-dasharray="3 2"/></g></symbol>
        <symbol id="i-html" viewBox="0 0 24 24"><text x="12" y="16" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="currentColor">&lt;/&gt;</text></symbol>
    </defs>
</svg>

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
        <h2 id="editor-title">2. Modifier le document</h2>

        <div id="toolbar" class="toolbar" role="toolbar" aria-label="Modification du document">
            <div class="toolbar-group" role="group" aria-label="Historique">
                <button type="button" class="tool-button" data-action="undo" title="Annuler (Ctrl+Z)" aria-label="Annuler"><svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg></button>
                <button type="button" class="tool-button" data-action="redo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir"><svg class="icon" aria-hidden="true"><use href="#i-redo"/></svg></button>
            </div>

            <div class="toolbar-group" role="group" aria-label="Style de paragraphe">
                <select id="block-style" class="toolbar-select" title="Style Word du paragraphe" aria-label="Style Word du paragraphe">
                    <option value="paragraph">Normal</option>
                    <option value="heading1">Titre 1</option>
                    <option value="heading2">Titre 2</option>
                    <option value="heading3">Titre 3</option>
                </select>
            </div>

            <div class="toolbar-group" role="group" aria-label="Mise en forme du texte">
                <button type="button" class="tool-button" data-action="bold" data-toggle="true" aria-pressed="false" title="Gras (Ctrl+G)" aria-label="Gras"><svg class="icon" aria-hidden="true"><use href="#i-bold"/></svg></button>
                <button type="button" class="tool-button" data-action="italic" data-toggle="true" aria-pressed="false" title="Italique (Ctrl+I)" aria-label="Italique"><svg class="icon" aria-hidden="true"><use href="#i-italic"/></svg></button>
                <button type="button" class="tool-button" data-action="underline" data-toggle="true" aria-pressed="false" title="Souligné (Ctrl+U)" aria-label="Souligné"><svg class="icon" aria-hidden="true"><use href="#i-underline"/></svg></button>
                <button type="button" class="tool-button" data-action="strike" data-toggle="true" aria-pressed="false" title="Barré" aria-label="Barré"><svg class="icon" aria-hidden="true"><use href="#i-strike"/></svg></button>
                <button type="button" class="tool-button" data-action="subscript" data-toggle="true" aria-pressed="false" title="Indice" aria-label="Indice"><svg class="icon" aria-hidden="true"><use href="#i-subscript"/></svg></button>
                <button type="button" class="tool-button" data-action="superscript" data-toggle="true" aria-pressed="false" title="Exposant" aria-label="Exposant"><svg class="icon" aria-hidden="true"><use href="#i-superscript"/></svg></button>
            </div>

            <div class="toolbar-group" role="group" aria-label="Couleurs">
                <label class="color-tool" title="Couleur du texte">
                    <svg class="icon" aria-hidden="true"><use href="#i-color"/></svg>
                    <input type="color" id="text-color" value="#000000" aria-label="Couleur du texte">
                </label>
                <label class="color-tool" title="Couleur de surlignage">
                    <svg class="icon" aria-hidden="true"><use href="#i-highlight"/></svg>
                    <input type="color" id="highlight-color" value="#fff3a3" aria-label="Couleur de surlignage">
                </label>
            </div>

            <div class="toolbar-group" role="group" aria-label="Alignement">
                <button type="button" class="tool-button" data-action="alignLeft" data-toggle="true" aria-pressed="false" title="Aligner à gauche" aria-label="Aligner à gauche"><svg class="icon" aria-hidden="true"><use href="#i-align-left"/></svg></button>
                <button type="button" class="tool-button" data-action="alignCenter" data-toggle="true" aria-pressed="false" title="Centrer" aria-label="Centrer"><svg class="icon" aria-hidden="true"><use href="#i-align-center"/></svg></button>
                <button type="button" class="tool-button" data-action="alignRight" data-toggle="true" aria-pressed="false" title="Aligner à droite" aria-label="Aligner à droite"><svg class="icon" aria-hidden="true"><use href="#i-align-right"/></svg></button>
                <button type="button" class="tool-button" data-action="alignJustify" data-toggle="true" aria-pressed="false" title="Justifier" aria-label="Justifier"><svg class="icon" aria-hidden="true"><use href="#i-align-justify"/></svg></button>
            </div>

            <div class="toolbar-group" role="group" aria-label="Listes et citation">
                <button type="button" class="tool-button" data-action="bulletList" data-toggle="true" aria-pressed="false" title="Liste à puces" aria-label="Liste à puces"><svg class="icon" aria-hidden="true"><use href="#i-bullet-list"/></svg></button>
                <button type="button" class="tool-button" data-action="orderedList" data-toggle="true" aria-pressed="false" title="Liste numérotée" aria-label="Liste numérotée"><svg class="icon" aria-hidden="true"><use href="#i-ordered-list"/></svg></button>
                <button type="button" class="tool-button" data-action="blockquote" data-toggle="true" aria-pressed="false" title="Citation" aria-label="Citation"><svg class="icon" aria-hidden="true"><use href="#i-quote"/></svg></button>
            </div>

            <div class="toolbar-group" role="group" aria-label="Liens, tableau et saut de page">
                <button type="button" class="tool-button" data-action="setLink" data-toggle="true" aria-pressed="false" title="Insérer ou modifier un lien" aria-label="Insérer ou modifier un lien"><svg class="icon" aria-hidden="true"><use href="#i-link"/></svg></button>
                <button type="button" class="tool-button" data-action="unsetLink" title="Supprimer le lien" aria-label="Supprimer le lien"><svg class="icon" aria-hidden="true"><use href="#i-unlink"/></svg></button>
                <button type="button" class="tool-button" data-action="insertTable" title="Insérer un tableau 3 × 3" aria-label="Insérer un tableau"><svg class="icon" aria-hidden="true"><use href="#i-table"/></svg></button>
                <button type="button" class="tool-button" data-action="setPageBreak" title="Insérer un saut de page" aria-label="Insérer un saut de page"><svg class="icon" aria-hidden="true"><use href="#i-page-break"/></svg></button>
            </div>

            <div id="table-tools" class="toolbar-group contextual-tools" role="group" aria-label="Modification du tableau" hidden>
                <button type="button" class="tool-button" data-action="addRowAfter" title="Ajouter une ligne" aria-label="Ajouter une ligne"><svg class="icon" aria-hidden="true"><use href="#i-row-add"/></svg></button>
                <button type="button" class="tool-button" data-action="addColumnAfter" title="Ajouter une colonne" aria-label="Ajouter une colonne"><svg class="icon" aria-hidden="true"><use href="#i-column-add"/></svg></button>
                <button type="button" class="tool-button" data-action="deleteRow" title="Supprimer la ligne" aria-label="Supprimer la ligne"><svg class="icon" aria-hidden="true"><use href="#i-row-delete"/></svg></button>
                <button type="button" class="tool-button" data-action="deleteColumn" title="Supprimer la colonne" aria-label="Supprimer la colonne"><svg class="icon" aria-hidden="true"><use href="#i-column-delete"/></svg></button>
                <button type="button" class="tool-button" data-action="mergeCells" title="Fusionner les cellules" aria-label="Fusionner les cellules"><svg class="icon" aria-hidden="true"><use href="#i-merge-cells"/></svg></button>
                <button type="button" class="tool-button" data-action="splitCell" title="Diviser la cellule" aria-label="Diviser la cellule"><svg class="icon" aria-hidden="true"><use href="#i-split-cell"/></svg></button>
                <button type="button" class="tool-button danger" data-action="deleteTable" title="Supprimer le tableau" aria-label="Supprimer le tableau"><svg class="icon" aria-hidden="true"><use href="#i-table-delete"/></svg></button>
            </div>

            <div class="toolbar-group toolbar-end" role="group" aria-label="Code source">
                <button type="button" id="toggle-source" class="tool-button" aria-expanded="false" aria-controls="source-panel" aria-label="Modifier le HTML" title="Modifier le HTML"><svg class="icon" aria-hidden="true"><use href="#i-html"/></svg></button>
            </div>
        </div>

        <div
            id="editor"
            class="editor"
            data-initial-content="<?= htmlspecialchars($initialHtml, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"
        ></div>
        <div id="word-styles" aria-hidden="true" hidden></div>

        <div id="source-panel" class="source-panel" hidden>
            <label for="source-html">Code HTML du document</label>
            <textarea id="source-html" rows="18" spellcheck="false" wrap="off"></textarea>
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
        "@tiptap/extension-link": "https://esm.sh/@tiptap/extension-link@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-underline": "https://esm.sh/@tiptap/extension-underline@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-subscript": "https://esm.sh/@tiptap/extension-subscript@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-superscript": "https://esm.sh/@tiptap/extension-superscript@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-text-style": "https://esm.sh/@tiptap/extension-text-style@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-color": "https://esm.sh/@tiptap/extension-color@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-highlight": "https://esm.sh/@tiptap/extension-highlight@2.27.3?external=@tiptap/core,@tiptap/pm",
        "@tiptap/extension-text-align": "https://esm.sh/@tiptap/extension-text-align@2.27.3?external=@tiptap/core,@tiptap/pm"
    }
}
</script>
<script type="module" src="assets/editor.js"></script>
</body>
</html>
