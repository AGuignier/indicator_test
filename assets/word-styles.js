const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const builtInStyleNames = {
    normal: 'Normal',
    title: 'Titre',
    subtitle: 'Sous-titre',
    header: 'En-tête',
    footer: 'Pied de page',
    quote: 'Citation',
    'intense quote': 'Citation intense',
    'list paragraph': 'Paragraphe de liste'
};

for (let level = 1; level <= 9; level += 1) {
    builtInStyleNames[`heading ${level}`] = `Titre ${level}`;
    builtInStyleNames[`heading${level}`] = `Titre ${level}`;
    builtInStyleNames[`toc ${level}`] = `Table des matières ${level}`;
    builtInStyleNames[`toc${level}`] = `Table des matières ${level}`;
}

function wordAttribute(element, name) {
    return element.getAttributeNS(wordNamespace, name) || element.getAttribute(`w:${name}`) || '';
}

function wordStyleClass(styleId) {
    const className = styleId
        .replace(/[ .]+/g, '-')
        .replace(/&+/g, 'and')
        .toLowerCase();

    return `docx_${className}`;
}

function styleDisplayName(name, styleId) {
    const value = name || styleId;
    return builtInStyleNames[value.toLowerCase()] || value;
}

function parseXml(value) {
    const xml = new window.DOMParser().parseFromString(value, 'application/xml');

    if (xml.querySelector('parsererror')) {
        throw new Error('Le XML des styles Word est invalide.');
    }

    return xml;
}

async function readXmlFile(zip, path) {
    const file = zip.file(path);

    if (!file) {
        return null;
    }

    return parseXml(await file.async('string'));
}

function directChild(element, localName) {
    return Array.from(element.children).find(child =>
        child.namespaceURI === wordNamespace && child.localName === localName
    );
}

function paragraphStyleId(paragraph) {
    const properties = directChild(paragraph, 'pPr');
    const style = properties ? directChild(properties, 'pStyle') : null;
    return style ? wordAttribute(style, 'val') || 'Normal' : 'Normal';
}

function readParagraphStyles(stylesXml) {
    if (!stylesXml) {
        return [];
    }

    return Array.from(stylesXml.getElementsByTagNameNS(wordNamespace, 'style'))
        .filter(style => wordAttribute(style, 'type') === 'paragraph')
        .map(style => {
            const id = wordAttribute(style, 'styleId');
            const nameElement = directChild(style, 'name');
            const name = nameElement ? wordAttribute(nameElement, 'val') : id;

            return {
                id,
                name: styleDisplayName(name, id),
                className: wordStyleClass(id)
            };
        })
        .filter(style => style.id);
}

function ensureStyle(styles, styleMap, styleId) {
    if (styleMap.has(styleId)) {
        return styleMap.get(styleId);
    }

    const style = {
        id: styleId,
        name: styleDisplayName(styleId, styleId),
        className: wordStyleClass(styleId)
    };
    styles.push(style);
    styleMap.set(styleId, style);
    return style;
}

function renderedStyleClass(paragraph, style) {
    if (paragraph.classList.contains(style.className)) {
        return style.className;
    }

    return Array.from(paragraph.classList).find(className =>
        className.startsWith('docx_')
        && !className.startsWith('docx-num-')
        && className !== 'docx-toc-field'
    ) || style.className;
}

function annotateParagraph(paragraph, style) {
    const className = renderedStyleClass(paragraph, style);
    style.className = className;
    paragraph.classList.add(className);
    paragraph.setAttribute('data-word-style', style.id);
    paragraph.setAttribute('data-word-style-name', style.name);
}

export async function preserveWordStyles(zip, container) {
    const [stylesXml, documentXml] = await Promise.all([
        readXmlFile(zip, 'word/styles.xml'),
        readXmlFile(zip, 'word/document.xml')
    ]);
    const styles = readParagraphStyles(stylesXml);
    const styleMap = new Map(styles.map(style => [style.id, style]));
    const normalStyle = ensureStyle(styles, styleMap, 'Normal');
    const usedStyleIds = new Set();
    const messages = [];

    if (!documentXml) {
        return { styles, usedStyleIds: [], messages };
    }

    const body = documentXml.getElementsByTagNameNS(wordNamespace, 'body')[0];

    if (!body) {
        return { styles, usedStyleIds: [], messages };
    }

    const sourceParagraphs = Array.from(body.getElementsByTagNameNS(wordNamespace, 'p'));
    const renderedParagraphs = Array.from(container.querySelectorAll('article p'));
    const annotate = (paragraph, styleId) => {
        const style = ensureStyle(styles, styleMap, styleId || normalStyle.id);
        annotateParagraph(paragraph, style);
        usedStyleIds.add(style.id);
    };

    if (sourceParagraphs.length > 0 && sourceParagraphs.length === renderedParagraphs.length) {
        sourceParagraphs.forEach((paragraph, index) => {
            annotate(renderedParagraphs[index], paragraphStyleId(paragraph));
        });
    } else {
        renderedParagraphs.forEach(paragraph => {
            const style = styles.find(item => paragraph.classList.contains(item.className));

            if (style) {
                annotate(paragraph, style.id);
            }
        });

        if (sourceParagraphs.length !== renderedParagraphs.length) {
            messages.push({
                type: 'warning',
                message: 'Les styles Word sont disponibles dans le menu, mais certains paragraphes n’ont pas pu être associés automatiquement.'
            });
        }
    }

    return {
        styles,
        usedStyleIds: Array.from(usedStyleIds),
        messages
    };
}
