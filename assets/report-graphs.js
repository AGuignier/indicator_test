(function () {
    let initialized = false;

    function safeImageUrl(value) {
        const url = String(value || '').trim();

        if (!url || /[\u0000-\u001f\u007f]/.test(url)) {
            return '';
        }

        if (/^data:/i.test(url)) {
            return /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(url) ? url : '';
        }

        if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:\/\//i.test(url)) {
            return '';
        }

        return url;
    }

    function init() {
        if (initialized || !window.indicatorEditor) {
            return;
        }

        initialized = true;

        const editor = window.indicatorEditor.getEditor();
        const view = editor.view;
        const editorElement = document.querySelector('#editor');
        const shell = document.querySelector('.report-editor-shell');
        const contextButton = document.querySelector('#graph-context-add');
        const modal = document.querySelector('#report-graph-modal');
        const closeButton = document.querySelector('#report-graph-modal-close');
        const cancelButton = document.querySelector('#report-graph-cancel');
        const insertButton = document.querySelector('#report-graph-insert');
        const list = document.querySelector('#report-graph-list');
        const modalStatus = document.querySelector('#report-graph-modal-status');
        const status = document.querySelector('#status');
        let insertionPos = null;
        let selectedGraph = null;
        let requestRevision = 0;

        function hideContext() {
            contextButton.hidden = true;
        }

        function setModalStatus(message, isError = false) {
            modalStatus.textContent = message;
            modalStatus.classList.toggle('error', isError);
        }

        function closeModal() {
            if (modal.hidden) {
                return;
            }

            requestRevision += 1;
            modal.hidden = true;
            document.body.classList.remove('report-graph-modal-open');
            selectedGraph = null;
            insertButton.disabled = true;
            hideContext();
            view.focus();
        }

        function selectGraph(graph, item) {
            selectedGraph = graph;
            list.querySelectorAll('.report-graph-item').forEach(element => {
                const selected = element === item;
                element.classList.toggle('is-selected', selected);
                element.setAttribute('aria-pressed', selected ? 'true' : 'false');
            });
            insertButton.disabled = !selectedGraph.lien_imagegraph;
        }

        function renderGraphs(graphs) {
            list.replaceChildren();

            graphs.forEach(graph => {
                const id = Number(graph.id);
                if (!Number.isInteger(id) || id <= 0) {
                    return;
                }

                const normalized = {
                    id,
                    titre: String(graph.titre || 'Graphe ' + id),
                    description: String(graph.description || ''),
                    lien_imagegraph: safeImageUrl(graph.lien_imagegraph)
                };
                const item = document.createElement('button');
                const text = document.createElement('span');
                const title = document.createElement('strong');
                const description = document.createElement('span');
                const visual = document.createElement('span');
                const image = document.createElement('img');

                item.type = 'button';
                item.className = 'report-graph-item';
                item.dataset.graphId = String(id);
                item.setAttribute('aria-pressed', 'false');
                text.className = 'report-graph-item-text';
                title.className = 'report-graph-item-title';
                title.textContent = normalized.titre;
                description.className = 'report-graph-item-description';
                description.textContent = normalized.description || 'Aucune description';
                visual.className = 'report-graph-item-visual';
                image.className = 'report-graph-item-image';
                image.alt = normalized.titre;
                image.loading = 'lazy';

                if (normalized.lien_imagegraph) {
                    image.src = normalized.lien_imagegraph;
                    visual.append(image);
                } else {
                    visual.textContent = 'Image indisponible';
                }

                text.append(title, description);
                item.append(text, visual);
                item.addEventListener('click', () => selectGraph(normalized, item));
                list.append(item);
            });

            return list.children.length;
        }

        async function loadGraphs() {
            const revision = ++requestRevision;
            setModalStatus('Chargement des graphiques…');

            try {
                const response = await fetch('rapport_graphes.php', {
                    headers: { 'Accept': 'application/json' }
                });
                const result = await response.json().catch(() => null);

                if (revision !== requestRevision) {
                    return;
                }

                if (!response.ok || !result || !result.success) {
                    throw new Error(result?.message || 'Impossible de charger les graphiques.');
                }

                const graphs = Array.isArray(result.graphes) ? result.graphes : [];
                const count = renderGraphs(graphs);
                setModalStatus(count === 0 ? 'Aucun graphique disponible.' : '');
            } catch (error) {
                if (revision === requestRevision) {
                    list.replaceChildren();
                    setModalStatus(error.message || 'Impossible de charger les graphiques.', true);
                }
            }
        }

        function openModal() {
            if (insertionPos === null) {
                return;
            }

            selectedGraph = null;
            insertButton.disabled = true;
            list.replaceChildren();
            modal.hidden = false;
            document.body.classList.add('report-graph-modal-open');
            hideContext();
            closeButton.focus();
            loadGraphs();
        }

        function showContext(event) {
            if (!modal.hidden || event.button !== 0) {
                return;
            }

            const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
            if (!coordinates) {
                hideContext();
                return;
            }

            const domPosition = view.domAtPos(coordinates.pos);
            const node = domPosition.node;
            const element = node.nodeType === 1 ? node : node.parentElement;
            const block = element?.closest('p, h1, h2, h3, h4, li, blockquote, pre, td, th, figure, article');

            if (!block || !view.dom.contains(block)) {
                hideContext();
                return;
            }

            insertionPos = coordinates.pos;

            const shellRect = shell.getBoundingClientRect();
            const page = block.closest('section.docx') || editorElement;
            const pageRect = page.getBoundingClientRect();
            const blockRect = block.getBoundingClientRect();
            const left = Math.max(4, pageRect.left - shellRect.left - 42);
            const top = Math.max(4, blockRect.top - shellRect.top);

            contextButton.style.left = left + 'px';
            contextButton.style.top = top + 'px';
            contextButton.hidden = false;
        }

        function insertSelectedGraph() {
            if (!selectedGraph || !selectedGraph.lien_imagegraph || insertionPos === null) {
                return;
            }

            const graph = selectedGraph;
            editor.chain()
                .focus()
                .insertContentAt(insertionPos, {
                    type: 'reportGraph',
                    attrs: {
                        graphId: String(graph.id),
                        name: graph.titre,
                        src: graph.lien_imagegraph,
                        alt: graph.titre
                    }
                })
                .run();

            insertionPos = null;
            closeModal();
            status.classList.remove('error');
            status.textContent = 'Le graphe « ' + graph.titre + ' » a été ajouté au rapport.';
        }

        view.dom.addEventListener('click', showContext);
        contextButton.addEventListener('click', openModal);
        closeButton.addEventListener('click', closeModal);
        cancelButton.addEventListener('click', closeModal);
        insertButton.addEventListener('click', insertSelectedGraph);
        editorElement.addEventListener('scroll', hideContext);
        window.addEventListener('resize', hideContext);
        modal.addEventListener('click', event => {
            if (event.target === modal) {
                closeModal();
            }
        });
        document.addEventListener('click', event => {
            if (!editorElement.contains(event.target) && !contextButton.contains(event.target)) {
                hideContext();
            }
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                closeModal();
                hideContext();
            }
        });
    }

    if (window.indicatorEditor) {
        init();
    } else {
        window.addEventListener('indicator:ready', init, { once: true });
    }
})();
