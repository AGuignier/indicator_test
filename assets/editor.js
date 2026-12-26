import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { renderDocx, wordExtensions } from './word-document.js';

const editorElement = document.querySelector('#editor');
const wordStyleContainer = document.querySelector('#word-styles');
const toolbar = document.querySelector('#toolbar');
const fileInput = document.querySelector('#docx-file');
const statusElement = document.querySelector('#status');
const importMessages = document.querySelector('#import-messages');
const toggleSourceButton = document.querySelector('#toggle-source');
const sourcePanel = document.querySelector('#source-panel');
const sourceInput = document.querySelector('#source-html');
const applySourceButton = document.querySelector('#apply-source');
const exportHtmlButton = document.querySelector('#export-html');
const exportDocxButton = document.querySelector('#export-docx');
const maxFileSize = 10 * 1024 * 1024;
let baseName = 'document-tiptap';

function setStatus(message, isError = false) {
    statusElement.textContent = message;
    statusElement.classList.toggle('error', isError);
}

function sanitize(html) {
    if (!window.DOMPurify) {
        throw new Error('Le module de nettoyage HTML n’a pas pu être chargé. Vérifiez votre connexion puis rechargez la page.');
    }

    return window.DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
        ALLOW_DATA_ATTR: true,
        ADD_ATTR: ['colwidth']
    });
}

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

const editor = new Editor({
    element: editorElement,
    extensions: [
        StarterKit.configure({
            heading: { levels: [1, 2, 3] }
        }),
        ...wordExtensions
    ],
    content: editorElement.dataset.initialContent || '<p></p>',
    editorProps: {
        attributes: {
            'aria-label': 'Contenu du document'
        }
    }
});

const actions = {
    bold: () => editor.chain().focus().toggleBold().run(),
    italic: () => editor.chain().focus().toggleItalic().run(),
    strike: () => editor.chain().focus().toggleStrike().run(),
    paragraph: () => editor.chain().focus().setParagraph().run(),
    heading1: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    heading2: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    heading3: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    bulletList: () => editor.chain().focus().toggleBulletList().run(),
    orderedList: () => editor.chain().focus().toggleOrderedList().run(),
    blockquote: () => editor.chain().focus().toggleBlockquote().run(),
    undo: () => editor.chain().focus().undo().run(),
    redo: () => editor.chain().focus().redo().run()
};

const activeStates = {
    bold: () => editor.isActive('bold'),
    italic: () => editor.isActive('italic'),
    strike: () => editor.isActive('strike'),
    paragraph: () => editor.isActive('paragraph'),
    heading1: () => editor.isActive('heading', { level: 1 }),
    heading2: () => editor.isActive('heading', { level: 2 }),
    heading3: () => editor.isActive('heading', { level: 3 }),
    bulletList: () => editor.isActive('bulletList'),
    orderedList: () => editor.isActive('orderedList'),
    blockquote: () => editor.isActive('blockquote')
};

function refreshToolbar() {
    toolbar.querySelectorAll('button[data-toggle="true"]').forEach(button => {
        const isActive = activeStates[button.dataset.action]?.() ?? false;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });
}

function closeSourcePanel() {
    sourcePanel.hidden = true;
    toggleSourceButton.setAttribute('aria-expanded', 'false');
    toggleSourceButton.textContent = 'Modifier le HTML';
}

function showImportMessages(messages) {
    importMessages.replaceChildren();

    messages.forEach(message => {
        const item = document.createElement('li');
        item.textContent = `${message.type} : ${message.message}`;
        importMessages.append(item);
    });

    importMessages.hidden = messages.length === 0;
}

function setWordStyles(styles) {
    wordStyleContainer.replaceChildren();

    styles.forEach(css => {
        const style = document.createElement('style');
        style.textContent = css;
        wordStyleContainer.append(style);
    });
}

function getWordStyles() {
    return Array.from(wordStyleContainer.querySelectorAll('style'))
        .map(style => style.textContent)
        .join('\n');
}

function escapeStyleContents(value) {
    return value.replace(/<\/style/gi, '');
}

function buildDocumentHtml() {
    const title = escapeHtml(baseName);
    const content = editor.getHTML();
    const wordStyles = escapeStyleContents(getWordStyles());

    return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
body { margin: 0; padding: 24px; font-family: Arial, sans-serif; line-height: 1.5; color: #172b4d; background: #f4f6f8; }
section.docx { box-sizing: border-box; margin: 0 auto 24px; background: #ffffff; break-after: page; page-break-after: always; }
section.docx:last-child { break-after: auto; page-break-after: auto; }
blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #94a3b8; color: #5b6b7b; }
table { border-collapse: collapse; }
${wordStyles}
</style>
</head>
<body>${content}</body>
</html>`;
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

toolbar.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');

    if (!button) {
        return;
    }

    actions[button.dataset.action]?.();
});

editor.on('transaction', refreshToolbar);
editor.on('selectionUpdate', refreshToolbar);
refreshToolbar();

toggleSourceButton.addEventListener('click', () => {
    if (!sourcePanel.hidden) {
        closeSourcePanel();
        return;
    }

    sourceInput.value = editor.getHTML();
    sourcePanel.hidden = false;
    toggleSourceButton.setAttribute('aria-expanded', 'true');
    toggleSourceButton.textContent = 'Masquer le HTML';
    sourceInput.focus();
});

applySourceButton.addEventListener('click', () => {
    try {
        editor.commands.setContent(sanitize(sourceInput.value));
        closeSourcePanel();
        setStatus('Le code HTML a été appliqué au document.');
    } catch (error) {
        setStatus(error.message, true);
    }
});

fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];

    if (!file) {
        return;
    }

    if (file.size > maxFileSize) {
        setStatus('Le fichier dépasse la taille maximale autorisée de 10 Mo.', true);
        fileInput.value = '';
        return;
    }

    if (!window.docx || !window.JSZip || !window.DOMPurify) {
        setStatus('Les modules d’import n’ont pas pu être chargés. Vérifiez votre connexion puis rechargez la page.', true);
        return;
    }

    fileInput.disabled = true;
    importMessages.hidden = true;
    importMessages.replaceChildren();
    setStatus(`Conversion de « ${file.name} »…`);

    try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await renderDocx(arrayBuffer);
        const cleanHtml = sanitize(result.html);
        setWordStyles(result.styles);
        editor.commands.setContent(cleanHtml || '<p></p>');
        baseName = file.name
            .replace(/\.docx$/i, '')
            .replace(/[\\/:*?"<>|]/g, '-')
            .trim() || 'document';
        closeSourcePanel();
        showImportMessages(result.messages);
        setStatus(`« ${file.name} » a été importé et peut maintenant être modifié.`);
    } catch (error) {
        console.error(error);
        setStatus('Impossible de lire ce document. Vérifiez qu’il s’agit bien d’un fichier .docx valide.', true);
    } finally {
        fileInput.disabled = false;
        fileInput.value = '';
    }
});

exportHtmlButton.addEventListener('click', () => {
    const blob = new Blob([buildDocumentHtml()], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, `${baseName}.html`);
    setStatus('Le fichier HTML a été généré.');
});

exportDocxButton.addEventListener('click', () => {
    if (!window.htmlDocx) {
        setStatus('Le module d’export Word n’a pas pu être chargé. Vérifiez votre connexion puis rechargez la page.', true);
        return;
    }

    try {
        setStatus('Génération du fichier Word…');
        const blob = window.htmlDocx.asBlob(buildDocumentHtml());
        downloadBlob(blob, `${baseName}.docx`);
        setStatus('Le fichier Word a été généré avec une mise en page simplifiée.');
    } catch (error) {
        console.error(error);
        setStatus('Impossible de générer le fichier Word.', true);
    }
});

setStatus('Éditeur prêt. Importez un fichier .docx ou modifiez le document de test.');
