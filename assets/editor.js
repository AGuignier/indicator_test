import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { renderDocx, wordExtensions } from './word-document.js';

const editorElement = document.querySelector('#editor');
const wordStyleContainer = document.querySelector('#word-styles');
const toolbar = document.querySelector('#toolbar');
const blockStyle = document.querySelector('#block-style');
const tableTools = document.querySelector('#table-tools');
const textColorInput = document.querySelector('#text-color');
const highlightColorInput = document.querySelector('#highlight-color');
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
let paragraphStyles = [];
let paragraphStyleMap = new Map();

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
    undo: () => editor.chain().focus().undo().run(),
    redo: () => editor.chain().focus().redo().run(),
    bold: () => editor.chain().focus().toggleBold().run(),
    italic: () => editor.chain().focus().toggleItalic().run(),
    underline: () => editor.chain().focus().toggleUnderline().run(),
    strike: () => editor.chain().focus().toggleStrike().run(),
    subscript: () => editor.chain().focus().toggleSubscript().run(),
    superscript: () => editor.chain().focus().toggleSuperscript().run(),
    paragraph: () => editor.chain().focus().setParagraph().run(),
    heading1: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    heading2: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    heading3: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    alignLeft: () => editor.chain().focus().setTextAlign('left').run(),
    alignCenter: () => editor.chain().focus().setTextAlign('center').run(),
    alignRight: () => editor.chain().focus().setTextAlign('right').run(),
    alignJustify: () => editor.chain().focus().setTextAlign('justify').run(),
    bulletList: () => editor.chain().focus().toggleBulletList().run(),
    orderedList: () => editor.chain().focus().toggleOrderedList().run(),
    blockquote: () => editor.chain().focus().toggleBlockquote().run(),
    setLink: () => {
        const previousUrl = editor.getAttributes('link').href || '';
        const url = window.prompt('Adresse du lien', previousUrl || 'https://');

        if (url === null) {
            return;
        }

        const chain = editor.chain().focus().extendMarkRange('link');

        if (!url.trim()) {
            chain.unsetLink().run();
            return;
        }

        chain.setLink({ href: url.trim() }).run();
    },
    unsetLink: () => editor.chain().focus().extendMarkRange('link').unsetLink().run(),
    insertTable: () => editor.chain().focus().insertTable({
        rows: 3,
        cols: 3,
        withHeaderRow: true
    }).run(),
    addRowAfter: () => editor.chain().focus().addRowAfter().run(),
    addColumnAfter: () => editor.chain().focus().addColumnAfter().run(),
    deleteRow: () => editor.chain().focus().deleteRow().run(),
    deleteColumn: () => editor.chain().focus().deleteColumn().run(),
    deleteTable: () => editor.chain().focus().deleteTable().run(),
    mergeCells: () => editor.chain().focus().mergeCells().run(),
    splitCell: () => editor.chain().focus().splitCell().run(),
    setPageBreak: () => editor.chain().focus().setPageBreak().run()
};

const activeStates = {
    bold: () => editor.isActive('bold'),
    italic: () => editor.isActive('italic'),
    underline: () => editor.isActive('underline'),
    strike: () => editor.isActive('strike'),
    subscript: () => editor.isActive('subscript'),
    superscript: () => editor.isActive('superscript'),
    paragraph: () => editor.isActive('paragraph'),
    heading1: () => editor.isActive('heading', { level: 1 }),
    heading2: () => editor.isActive('heading', { level: 2 }),
    heading3: () => editor.isActive('heading', { level: 3 }),
    alignLeft: () => editor.isActive({ textAlign: 'left' }),
    alignCenter: () => editor.isActive({ textAlign: 'center' }),
    alignRight: () => editor.isActive({ textAlign: 'right' }),
    alignJustify: () => editor.isActive({ textAlign: 'justify' }),
    bulletList: () => editor.isActive('bulletList'),
    orderedList: () => editor.isActive('orderedList'),
    blockquote: () => editor.isActive('blockquote'),
    setLink: () => editor.isActive('link')
};

function currentWordStyleId() {
    return editor.getAttributes('paragraph')['data-word-style']
        || editor.getAttributes('heading')['data-word-style']
        || '';
}

function hasStyleOption(value) {
    return Array.from(blockStyle.options).some(option => option.value === value);
}

function setParagraphStyles(styles, usedStyleIds) {
    paragraphStyles = styles;
    paragraphStyleMap = new Map(styles.map(style => [style.id, style]));

    const usedStyleIdsSet = new Set(usedStyleIds);
    const groups = [
        ['Styles du document', styles.filter(style => usedStyleIdsSet.has(style.id))],
        ['Autres styles', styles.filter(style => !usedStyleIdsSet.has(style.id))]
    ];

    blockStyle.replaceChildren();

    groups.forEach(([label, styles]) => {
        if (styles.length === 0) {
            return;
        }

        const group = document.createElement('optgroup');
        group.label = label;

        styles
            .sort((first, second) => first.name.localeCompare(second.name, 'fr'))
            .forEach(style => {
                const option = document.createElement('option');
                option.value = style.id;
                option.textContent = style.name;
                group.append(option);
            });

        blockStyle.append(group);
    });
}

function applyWordParagraphStyle(style) {
    const styleClasses = new Set(paragraphStyles.map(item => item.className));
    const { state } = editor;
    const { from, to } = state.selection;
    const transaction = state.tr;

    state.doc.nodesBetween(from, to, (node, position) => {
        if (node.type.name !== 'paragraph' && node.type.name !== 'heading') {
            return;
        }

        const classes = (node.attrs.class || '')
            .split(/\s+/)
            .filter(className => className && !styleClasses.has(className));

        if (!classes.includes(style.className)) {
            classes.push(style.className);
        }

        transaction.setNodeMarkup(
            position,
            state.schema.nodes.paragraph,
            {
                ...node.attrs,
                class: classes.join(' '),
                'data-word-style': style.id,
                'data-word-style-name': style.name
            },
            node.marks
        );
    });

    editor.view.dispatch(transaction);
}

function refreshToolbar() {
    toolbar.querySelectorAll('button[data-toggle="true"]').forEach(button => {
        const isActive = activeStates[button.dataset.action]?.() ?? false;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });

    const wordStyleId = currentWordStyleId();

    if (wordStyleId && hasStyleOption(wordStyleId)) {
        blockStyle.value = wordStyleId;
    } else {
        const genericStyle = ['heading1', 'heading2', 'heading3']
            .find(action => activeStates[action]()) || 'paragraph';

        if (hasStyleOption(genericStyle)) {
            blockStyle.value = genericStyle;
        } else if (hasStyleOption('Normal')) {
            blockStyle.value = 'Normal';
        } else {
            blockStyle.selectedIndex = 0;
        }
    }
    tableTools.hidden = !editor.isActive('table');
    toolbar.querySelector('[data-action="undo"]').disabled = !editor.can().undo();
    toolbar.querySelector('[data-action="redo"]').disabled = !editor.can().redo();

    const color = editor.getAttributes('textStyle').color || '';
    const highlight = editor.getAttributes('highlight').color || '';

    if (/^#[0-9a-f]{6}$/i.test(color)) {
        textColorInput.value = color;
    }

    if (/^#[0-9a-f]{6}$/i.test(highlight)) {
        highlightColorInput.value = highlight;
    }
}

function closeSourcePanel() {
    sourcePanel.hidden = true;
    toggleSourceButton.setAttribute('aria-expanded', 'false');
    toggleSourceButton.setAttribute('aria-label', 'Modifier le HTML');
    toggleSourceButton.title = 'Modifier le HTML';
    toggleSourceButton.classList.remove('is-active');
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

function getFinalContent() {
    const container = document.createElement('div');
    container.innerHTML = editor.getHTML();
    container.querySelectorAll('[data-editor-only]').forEach(element => element.remove());
    return container.innerHTML;
}

function buildDocumentHtml() {
    const title = escapeHtml(baseName);
    const content = getFinalContent();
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
.docx-manual-page-break { margin: 24px 0; border-top: 2px dashed #94a3b8; }
blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #94a3b8; color: #5b6b7b; }
table { border-collapse: collapse; }
.report-graph { max-width: 100%; margin: 16px auto; text-align: center; }
.report-graph img { max-width: 100%; height: auto; }
.report-graph-caption { margin-top: 4px; color: #6c757d; font-size: 11px; }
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

blockStyle.addEventListener('change', () => {
    const style = paragraphStyleMap.get(blockStyle.value);

    if (style) {
        applyWordParagraphStyle(style);
        return;
    }

    actions[blockStyle.value]?.();
});

textColorInput.addEventListener('change', () => {
    editor.chain().focus().setColor(textColorInput.value).run();
});

highlightColorInput.addEventListener('change', () => {
    editor.chain().focus().setHighlight({ color: highlightColorInput.value }).run();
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
    toggleSourceButton.setAttribute('aria-label', 'Masquer le HTML');
    toggleSourceButton.title = 'Masquer le HTML';
    toggleSourceButton.classList.add('is-active');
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
        setParagraphStyles(result.paragraphStyles, result.usedStyleIds);
        editor.commands.setContent(cleanHtml || '<p></p>');
        baseName = file.name
            .replace(/\.docx$/i, '')
            .replace(/[\\/:*?"<>|]/g, '-')
            .trim() || 'document';
        window.dispatchEvent(new window.CustomEvent('indicator:imported', {
            detail: {
                baseName,
                fileName: file.name,
                firstPageHtml: result.firstPageHtml,
                styles: result.styles
            }
        }));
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

exportHtmlButton?.addEventListener('click', () => {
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

window.indicatorEditor = {
    getDocumentHtml: buildDocumentHtml,
    getContent: () => editor.getHTML(),
    getStyles: getWordStyles,
    setStyles: setWordStyles,
    setBaseName: value => {
        baseName = value || 'document';
    },
    getEditor: () => editor
};

window.dispatchEvent(new window.CustomEvent('indicator:ready'));
