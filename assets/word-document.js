import { Extension, Mark, Node } from '@tiptap/core';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { preserveWordStyles } from './word-styles.js';

const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const preservedAttributes = [
    'class',
    'style',
    'id',
    'data-word-toc',
    'data-toc-instruction',
    'data-word-toc-start',
    'data-word-toc-end',
    'data-word-style',
    'data-word-style-name',
    'data-word-numbering',
    'data-word-run'
];

function preservedAttribute(name) {
    return {
        default: null,
        parseHTML: element => element.getAttribute(name),
        renderHTML: attributes => attributes[name] == null ? {} : { [name]: attributes[name] }
    };
}

const WordAttributes = Extension.create({
    name: 'wordAttributes',

    addGlobalAttributes() {
        return [
            {
                types: [
                    'docxPage',
                    'docxArticle',
                    'docxRun',
                    'paragraph',
                    'heading',
                    'blockquote',
                    'table',
                    'tableRow',
                    'tableCell',
                    'tableHeader',
                    'image',
                    'link'
                ],
                attributes: Object.fromEntries(
                    preservedAttributes.map(name => [name, preservedAttribute(name)])
                )
            }
        ];
    }
});

const DocxPage = Node.create({
    name: 'docxPage',
    group: 'block',
    content: 'docxArticle+',

    parseHTML() {
        return [{ tag: 'section.docx' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['section', HTMLAttributes, 0];
    }
});

const DocxArticle = Node.create({
    name: 'docxArticle',
    group: 'block',
    content: 'block+',

    parseHTML() {
        return [{ tag: 'article' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['article', HTMLAttributes, 0];
    }
});

const DocxRun = Mark.create({
    name: 'docxRun',
    priority: 110,

    parseHTML() {
        return [{ tag: 'span[data-word-run]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', HTMLAttributes, 0];
    }
});

const ReportGraph = Node.create({
    name: 'reportGraph',
    group: 'block',
    atom: true,
    draggable: true,
    selectable: true,

    addAttributes() {
        return {
            graphId: { default: '' },
            name: { default: '' },
            src: { default: '' },
            alt: { default: '' }
        };
    },

    parseHTML() {
        return [
            {
                tag: 'figure[data-report-graph]',
                getAttrs: element => {
                    const image = element.querySelector('img');
                    const name = element.querySelector('.report-graph-name');

                    return {
                        graphId: element.getAttribute('data-graph-id') || '',
                        name: element.getAttribute('data-graph-name') || name?.textContent || '',
                        src: image?.getAttribute('src') || '',
                        alt: image?.getAttribute('alt') || ''
                    };
                }
            }
        ];
    },

    renderHTML({ node }) {
        const { graphId, name, src, alt } = node.attrs;

        return [
            'figure',
            {
                class: 'report-graph',
                'data-report-graph': 'true',
                'data-graph-id': graphId,
                'data-graph-name': name
            },
            ['img', { src, alt: alt || name }],
            [
                'figcaption',
                { class: 'report-graph-caption' },
                ['span', { class: 'report-graph-name' }, name],
                ['span', { class: 'report-graph-id', 'data-editor-only': 'true' }, ` (${graphId})`]
            ]
        ];
    },

    renderText({ node }) {
        return node.attrs.name;
    }
});

const WordPageBreak = Node.create({
    name: 'wordPageBreak',
    group: 'block',
    atom: true,

    parseHTML() {
        return [{ tag: 'div[data-page-break]' }];
    },

    renderHTML() {
        return [
            'div',
            {
                class: 'docx-manual-page-break',
                'data-page-break': 'true',
                style: 'break-after: page; page-break-after: always;'
            }
        ];
    },

    addCommands() {
        return {
            setPageBreak: () => ({ chain }) => chain().insertContent({ type: 'wordPageBreak' })
        };
    }
});

export const wordExtensions = [
    WordAttributes,
    DocxPage,
    DocxArticle,
    DocxRun,
    ReportGraph,
    WordPageBreak,
    Underline,
    Subscript,
    Superscript,
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['paragraph', 'heading'] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    Image.configure({ inline: true, allowBase64: true }),
    Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer' }
    })
];

function cssWidthToPx(value) {
    if (!value || value.includes('%')) {
        return null;
    }

    const match = /([\d.]+)(px|pt|in|cm|mm)?/i.exec(value);

    if (!match) {
        return null;
    }

    const factors = {
        px: 1,
        pt: 96 / 72,
        in: 96,
        cm: 96 / 2.54,
        mm: 96 / 25.4
    };
    const unit = (match[2] || 'px').toLowerCase();

    return Math.max(1, Math.round(parseFloat(match[1]) * factors[unit]));
}

function preserveWordRuns(container) {
    container.querySelectorAll('span').forEach(span => {
        span.setAttribute('data-word-run', 'true');
    });
}

function preserveTableWidths(container) {
    container.querySelectorAll('table').forEach(table => {
        const colgroup = table.querySelector('colgroup');
        const firstRow = table.rows[0];

        if (!colgroup || !firstRow) {
            return;
        }

        const widths = Array.from(colgroup.children)
            .filter(column => column.tagName === 'COL')
            .map(column => cssWidthToPx(column.style.width));
        let columnIndex = 0;

        Array.from(firstRow.cells).forEach(cell => {
            const span = cell.colSpan || 1;
            const cellWidths = widths
                .slice(columnIndex, columnIndex + span)
                .filter(width => width != null);

            if (cellWidths.length > 0) {
                cell.setAttribute('colwidth', cellWidths.join(','));
            }

            columnIndex += span;
        });
    });
}

function normalizeInstruction(value) {
    return value.replace(/\s+/g, ' ').trim();
}

function isTocInstruction(value) {
    return /^(?:=\s*)?TOC\b/i.test(normalizeInstruction(value));
}

function readTocFields(sourceParagraphs) {
    const fields = [];
    const stack = [];

    sourceParagraphs.forEach((paragraph, index) => {
        const elements = Array.from(paragraph.getElementsByTagNameNS(wordNamespace, '*'));

        elements.forEach(element => {
            if (element.localName === 'fldSimple') {
                const instruction = element.getAttributeNS(wordNamespace, 'instr')
                    || element.getAttribute('w:instr')
                    || '';

                if (isTocInstruction(instruction)) {
                    fields.push({ start: index, end: index, instruction });
                }

                return;
            }

            if (element.localName === 'instrText') {
                if (stack.length > 0 && stack[stack.length - 1].separate == null) {
                    stack[stack.length - 1].instruction += element.textContent || '';
                }

                return;
            }

            if (element.localName !== 'fldChar') {
                return;
            }

            const type = element.getAttributeNS(wordNamespace, 'fldCharType')
                || element.getAttribute('w:fldCharType');

            if (type === 'begin') {
                stack.push({ start: index, instruction: '' });
            } else if (type === 'separate' && stack.length > 0) {
                stack[stack.length - 1].separate = index;
            } else if (type === 'end' && stack.length > 0) {
                const field = stack.pop();

                if (isTocInstruction(field.instruction)) {
                    fields.push({ ...field, end: index });
                }
            }
        });
    });

    return fields;
}

async function preserveTocFields(zip, container) {
    const documentFile = zip.file('word/document.xml');

    if (!documentFile) {
        return [];
    }

    const xml = new window.DOMParser().parseFromString(
        await documentFile.async('string'),
        'application/xml'
    );

    if (xml.querySelector('parsererror')) {
        throw new Error('Le XML du document Word est invalide.');
    }

    const body = xml.getElementsByTagNameNS(wordNamespace, 'body')[0];

    if (!body) {
        return [];
    }

    const sourceParagraphs = Array.from(body.getElementsByTagNameNS(wordNamespace, 'p'));
    const renderedParagraphs = Array.from(container.querySelectorAll('article p'));
    const fields = readTocFields(sourceParagraphs);

    if (fields.length === 0) {
        return [];
    }

    if (sourceParagraphs.length !== renderedParagraphs.length) {
        return [
            {
                type: 'warning',
                message: 'Le sommaire est visible, mais ses métadonnées de champ n’ont pas pu être associées aux paragraphes HTML.'
            }
        ];
    }

    fields.forEach(field => {
        const instruction = normalizeInstruction(field.instruction);

        for (let index = field.start; index <= field.end; index += 1) {
            const paragraph = renderedParagraphs[index];

            if (!paragraph) {
                continue;
            }

            paragraph.setAttribute('data-word-toc', 'true');
            paragraph.setAttribute('data-toc-instruction', instruction);
            paragraph.classList.add('docx-toc-field');

            if (index === field.start) {
                paragraph.setAttribute('data-word-toc-start', 'true');
            }

            if (index === field.end) {
                paragraph.setAttribute('data-word-toc-end', 'true');
            }
        }
    });

    return [
        {
            type: 'info',
            message: 'Sommaire détecté : son contenu mis en cache et son instruction de champ sont conservés dans le HTML.'
        }
    ];
}

export async function renderDocx(arrayBuffer) {
    if (!window.docx || !window.JSZip) {
        throw new Error('Les modules docx-preview et JSZip n’ont pas pu être chargés. Vérifiez votre connexion puis rechargez la page.');
    }

    const sandbox = document.createElement('div');
    const container = document.createElement('div');
    const styleContainer = document.createElement('div');
    sandbox.style.position = 'fixed';
    sandbox.style.left = '-100000px';
    sandbox.style.top = '0';
    sandbox.setAttribute('aria-hidden', 'true');
    sandbox.append(container, styleContainer);
    document.body.append(sandbox);

    try {
        await window.docx.renderAsync(arrayBuffer, container, styleContainer, {
            className: 'docx',
            inWrapper: false,
            ignoreFonts: true,
            breakPages: true,
            ignoreLastRenderedPageBreak: false,
            useBase64URL: true,
            renderChanges: false,
            renderHeaders: false,
            renderFooters: false,
            renderFootnotes: false,
            renderEndnotes: false,
            renderComments: false,
            renderAltChunks: false,
            debug: false
        });

        preserveWordRuns(container);
        preserveTableWidths(container);

        const zip = await window.JSZip.loadAsync(arrayBuffer);
        const messages = [];
        let paragraphStyleResult = {
            styles: [{ id: 'Normal', name: 'Normal', className: 'docx_normal' }],
            usedStyleIds: ['Normal'],
            messages: []
        };

        try {
            paragraphStyleResult = await preserveWordStyles(zip, container);
        } catch (error) {
            console.error(error);
            messages.push({
                type: 'warning',
                message: 'Les styles Word n’ont pas pu être lus. Le menu conserve les styles génériques.'
            });
        }

        messages.push(...paragraphStyleResult.messages);

        try {
            messages.push(...await preserveTocFields(zip, container));
        } catch (error) {
            console.error(error);
            messages.push({
                type: 'warning',
                message: 'Le contenu du document est importé, mais les métadonnées du sommaire n’ont pas pu être lues.'
            });
        }

        const styles = Array.from(styleContainer.querySelectorAll('style'))
            .map(style => style.textContent)
            .filter(Boolean);
        const firstPage = container.querySelector('section.docx');

        return {
            html: container.innerHTML,
            firstPageHtml: firstPage ? firstPage.outerHTML : '',
            styles,
            messages,
            paragraphStyles: paragraphStyleResult.styles,
            usedStyleIds: paragraphStyleResult.usedStyleIds
        };
    } finally {
        sandbox.remove();
    }
}
