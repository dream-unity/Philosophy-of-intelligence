// All private data is supplied by the unlocked session. No original is sent to a viewer service.
const sessionPages = new WeakMap();
const engineRoot = new URL('./pdf-engine/', import.meta.url);
let resourcePromise;

async function loadResources() {
  const response = await fetch(new URL('resources.bin', engineRoot));
  if (!response.ok) throw new Error('Reader resources could not be loaded.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const headerLength = new DataView(bytes.buffer).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + headerLength)));
  return {index, bytes: bytes.subarray(4 + headerLength)};
}

class ReaderResources {
  async fetch({filename}) {
    resourcePromise ??= loadResources().catch(error => { resourcePromise = null; throw error; });
    const {index, bytes} = await resourcePromise;
    if (!Object.hasOwn(index, filename)) throw new Error('Unknown reader resource.');
    const [start, length] = index[filename];
    return bytes.slice(start, start + length);
  }
}

function element(tag, className, label) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (label !== undefined) node.textContent = label;
  return node;
}

function button(title, label, handler) {
  const node = element('button', 'hr-button', label);
  node.type = 'button';
  node.title = title;
  node.setAttribute('aria-label', title);
  node.addEventListener('click', handler);
  return node;
}

function textFromBytes(bytes) {
  let encoding = 'utf-8';
  if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = 'utf-16be';
  try { return new TextDecoder(encoding, {fatal: true}).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

function makePDFOptions(data) {
  return {
    data, BinaryDataFactory: ReaderResources, useWorkerFetch: false, useSystemFonts: false, isEvalSupported: false,
    cMapUrl: engineRoot.href, standardFontDataUrl: engineRoot.href,
    wasmUrl: engineRoot.href, iccUrl: engineRoot.href, cMapPacked: true,
    enableXfa: true, verbosity: 0
  };
}

export async function renderReader({container, doc, readFile, signal}) {
  if (signal.aborted) return;
  const documentName = doc.filename || doc.title;
  const ext = documentName.split('.').pop().toLowerCase();
  const hasPdf = Boolean(doc.preview || ext === 'pdf' || doc.mime === 'application/pdf');
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp'].includes(ext);
  const isPlain = !hasPdf && (/^text\/(plain|csv|markdown)\b/.test(doc.mime || '') ||
    ['txt', 'md', 'csv', 'tsv', 'json', 'sha256', 'log', 'eml'].includes(ext));
  const hasText = Boolean(doc.textId || doc.text || isPlain);
  let remembered = sessionPages.get(readFile);
  if (!remembered) { remembered = new Map(); sessionPages.set(readFile, remembered); }
  let page = remembered.get(doc.id) || 1;
  let pages = Math.max(1, Number(doc.pages) || 1);
  let mode = hasPdf ? 'page' : isImage ? 'image' : hasText ? 'text' : 'file';
  let generation = 0, zoom = 1, activeTask, loadingTask, pdfPromise, textPromise, rawPromise, imagePromise;
  let pixelsAt = 0, resizeTimer, searchPages = [], query = '';
  const urls = [];
  const workspace = element('div', 'hr-viewer');
  const toolbar = element('div', 'hr-toolbar');
  toolbar.setAttribute('role','toolbar');
  toolbar.setAttribute('aria-label','Document reader');
  const viewGroup = element('div', 'hr-toggle');
  const pageControls = element('div', 'hr-page-controls');
  const actions = element('div', 'hr-actions');
  const zoomGroup = element('div', 'hr-zoom');
  const searchBar = element('div', 'hr-searchbar');
  const original = button('Download original file', 'Download', download);
  const zoomOut = button('Zoom out', '−', () => changeZoom(-0.25));
  const zoomIn = button('Zoom in', '+', () => changeZoom(0.25));
  const zoomReset = button('Fit to reader width', 'Fit', () => { zoom = 1; redraw(); });
  const pageView = button('View original page layout', 'Page', () => switchMode('page'));
  const textView = button('Read or search extracted text', 'Text', () => switchMode('text'));
  const previous = button('Previous page', '‹', () => jump(page - 1));
  const next = button('Next page', '›', () => jump(page + 1));
  const pageInput = element('input', 'hr-page-number');
  pageInput.type = 'number'; pageInput.min = '1'; pageInput.inputMode = 'numeric';
  pageInput.setAttribute('aria-label','Go to page');
  const pageTotal = element('span', 'hr-page-total');
  const places = element('select', 'hr-places');
  places.setAttribute('aria-label', 'Jump to a bookmarked section');
  places.title = 'Jump to a bookmarked section';
  places.append(new Option('Sections', ''));
  for (const item of doc.bookmarks || []) {
    if (Number.isInteger(item.page) && item.page > 0)
      places.append(new Option('  '.repeat(Math.max(0, Math.min(4, (item.level || 1) - 1))) + item.title + ' · p. ' + item.page, String(item.page)));
  }
  places.hidden = places.options.length < 2;
  places.addEventListener('change', () => {
    if (places.value) jump(Number(places.value));
    places.selectedIndex = 0;
  });
  const pageLabel = element('label', 'hr-page-label', 'Page ');
  pageLabel.append(pageInput);
  const searchInput = element('input', 'hr-find');
  searchInput.type = 'search'; searchInput.placeholder = 'Find in this document';
  searchInput.setAttribute('aria-label','Find text in this document');
  const searchStatus = element('span','hr-find-status');
  const previousHit = button('Previous matching page','‹',() => moveHit(-1));
  const nextHit = button('Next matching page','›',() => moveHit(1));
  const searchResults = element('div','hr-match-controls');
  searchResults.append(searchStatus, previousHit, nextHit);
  searchBar.append(searchInput, searchResults);
  const stage = element('div', 'hr-stage');
  stage.setAttribute('tabindex', '0');
  stage.setAttribute('aria-label', 'Document content');
  const status = element('span','hr-live');
  status.setAttribute('role','status');
  let errorActive = false;

  if (hasPdf) viewGroup.append(pageView);
  if (hasText) viewGroup.append(textView);
  pageControls.append(previous, pageLabel, pageTotal, next, places);
  zoomGroup.append(zoomOut, zoomReset, zoomIn);
  actions.append(zoomGroup, original);
  toolbar.append(viewGroup, pageControls, actions);
  workspace.append(toolbar, searchBar, stage, status);
  container.replaceChildren(workspace);

  function getRaw() {
    rawPromise ??= Promise.resolve(readFile(doc.id)).catch(error => { rawPromise = null; throw error; });
    return rawPromise;
  }

  function getPdf() {
    pdfPromise ??= (async () => {
      const [engine, blob] = await Promise.all([
        import('./pdf-engine/pdf.js'),
        doc.preview ? readFile(doc.preview) : getRaw()
      ]);
      if (signal.aborted) throw new DOMException('Aborted','AbortError');
      const data = new Uint8Array(await blob.arrayBuffer());
      if (signal.aborted) throw new DOMException('Aborted','AbortError');
      engine.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.js', engineRoot).href;
      loadingTask = engine.getDocument(makePDFOptions(data));
      return loadingTask.promise;
    })().catch(error => { pdfPromise = null; throw error; });
    return pdfPromise;
  }

  async function getTextPages() {
    textPromise ??= (async () => {
      let text = doc.text;
      if (typeof text !== 'string' || !text.length) {
        const blob = doc.textId ? await readFile(doc.textId) : await getRaw();
        text = textFromBytes(new Uint8Array(await blob.arrayBuffer()));
      }
      // PDF extraction preserves each source page with one form feed.
      return hasPdf ? text.split('\f') : [text];
    })().catch(error => { textPromise = null; throw error; });
    return textPromise;
  }

  async function download() {
    original.disabled = true;
    try {
      const blob = await getRaw();
      if (signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = documentName; document.body.append(link);
      link.click(); link.remove();
      // Keep the download alive when the user immediately changes documents.
      setTimeout(() => URL.revokeObjectURL(url), 20000);
    } catch {
      if (!signal.aborted) status.textContent = 'Download failed. Check your connection and try again.';
    } finally { original.disabled = false; }
  }

  function updateControls() {
    const paged = hasPdf && (mode === 'page' || mode === 'text');
    pageControls.hidden = !paged;
    pageInput.value = page; pageInput.max = pages;
    pageTotal.textContent = '/ ' + pages;
    previous.disabled = page <= 1; next.disabled = page >= pages;
    pageView.setAttribute('aria-pressed', String(mode === 'page'));
    textView.setAttribute('aria-pressed', String(mode === 'text'));
    viewGroup.hidden = !(hasPdf && hasText);
    zoomGroup.hidden = !['page','image'].includes(mode);
    zoomOut.disabled = zoom <= 0.5;
    zoomIn.disabled = zoom >= 2.5;
    zoomReset.textContent = zoom === 1 ? 'Fit' : Math.round(zoom * 100) + '%';
    searchBar.hidden = mode !== 'text';
    searchResults.hidden = !query;
    previousHit.disabled = nextHit.disabled = searchPages.length < 2;
    const count = searchPages.length;
    const index = searchPages.indexOf(page);
    const unit = count === 1 ? 'page' : 'pages';
    searchStatus.textContent = count ? (index >= 0 ? (index + 1) + ' / ' + count : String(count)) + ' ' + unit : 'No matches';
    remembered.set(doc.id, page);
  }

  function clampPage(n) { return Math.max(1, Math.min(Number.isFinite(n) ? Math.floor(n) : page, pages)); }
  function jump(n) {
    const target = clampPage(n);
    if (target === page) { updateControls(); return; }
    page = target; redraw();
  }
  function switchMode(to) {
    if (mode === to) return;
    mode = to; redraw();
  }
  function changeZoom(step) {
    zoom = Math.max(0.5, Math.min(zoom + step, 2.5));
    redraw();
  }
  function moveHit(step) {
    if (!searchPages.length) return;
    let index = searchPages.indexOf(page);
    if (index < 0) index = step > 0 ? -1 : 0;
    page = searchPages[(index + step + searchPages.length) % searchPages.length]; redraw();
  }

  async function search() {
    const requested = searchInput.value.trim();
    const textPages = await getTextPages();
    if (signal.aborted || requested !== searchInput.value.trim()) return;
    query = requested;
    const folded = query.toLowerCase();
    searchPages = [];
    if (folded) textPages.forEach((text, i) => {
      if (text.toLowerCase().includes(folded)) searchPages.push(i + 1);
    });
    if (searchPages.length && !searchPages.includes(page)) page = searchPages[0];
    redraw();
  }

  function appendMarked(node, text) {
    if (!query) { node.textContent = text; return; }
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matcher = new RegExp(safeQuery,'giu');
    let last = 0, count = 0;
    for (const match of text.matchAll(matcher)) {
      if (++count > 500) break;
      node.append(document.createTextNode(text.slice(last, match.index)), element('mark', '', match[0]));
      last = match.index + match[0].length;
    }
    node.append(document.createTextNode(text.slice(last)));
  }

  async function redraw() {
    const version = ++generation;
    const current = () => !signal.aborted && version === generation;
    activeTask?.cancel(); activeTask = null;
    errorActive = false;
    updateControls();
    status.textContent = '';
    stage.scrollTo(0, 0);
    const waiting = element('p', 'hr-message', 'Opening document…');
    stage.replaceChildren(waiting);
    try {
      if (mode === 'page') {
        const pdf = await getPdf();
        if (!current()) return;
        pages = pdf.numPages; page = clampPage(page);
        const pdfPage = await pdf.getPage(page);
        if (!current()) return;
        const base = pdfPage.getViewport({scale: 1});
        pixelsAt = stage.clientWidth;
        const sidePadding = stage.clientWidth < 440 ? 14 : 32;
        const width = Math.max(180, stage.clientWidth - sidePadding) * zoom;
        const outputScale = Math.min(2, window.devicePixelRatio || 1,
          Math.sqrt(5500000 / (width * width * base.height / base.width)));
        const viewport = pdfPage.getViewport({scale: width / base.width * outputScale});
        const canvas = element('canvas','hr-paper');
        canvas.width = Math.max(1, Math.ceil(viewport.width));
        canvas.height = Math.max(1, Math.ceil(viewport.height));
        canvas.style.width = width + 'px'; canvas.style.height = Math.round(width * base.height / base.width) + 'px';
        canvas.setAttribute('role','img');
        canvas.setAttribute('aria-label', documentName + ', page ' + page + ' of ' + pages);
        const task = pdfPage.render({canvas, viewport, background: '#ffffff'});
        activeTask = task;
        await task.promise;
        if (!current()) return;
        activeTask = null;
        const sheet = element('div', 'hr-page-sheet');
        sheet.style.width = canvas.style.width;
        sheet.append(canvas);
        stage.replaceChildren(sheet);
        const targets = await pdfPage.getAnnotations({intent:'display'}).catch(() => []);
        if (!current()) return;
        for (const annotation of targets) {
          if (annotation.subtype !== 'Link' || !annotation.dest || !annotation.rect) continue;
          const [x1,y1,x2,y2] = viewport.convertToViewportRectangle(annotation.rect);
          const anchor = button('Go to linked page', '', async () => {
            try {
              const dest = typeof annotation.dest === 'string' ? await pdf.getDestination(annotation.dest) : annotation.dest;
              if (!dest) return;
              const pageIndex = Number.isInteger(dest[0]) ? dest[0] : await pdf.getPageIndex(dest[0]);
              if (current()) jump(pageIndex + 1);
            } catch { if (current()) status.textContent = 'The linked page could not be opened.'; }
          });
          anchor.className = 'hr-page-link';
          anchor.style.left = (Math.min(x1,x2) / viewport.width * 100) + '%';
          anchor.style.top = (Math.min(y1,y2) / viewport.height * 100) + '%';
          anchor.style.width = (Math.abs(x2 - x1) / viewport.width * 100) + '%';
          anchor.style.height = (Math.abs(y2 - y1) / viewport.height * 100) + '%';
          sheet.append(anchor);
        }
        pdfPage.cleanup();
      } else if (mode === 'text') {
        const textPages = await getTextPages();
        if (!current()) return;
        pages = Math.max(1,textPages.length); page = clampPage(page);
        const text = textPages[page - 1]?.trim();
        if (!text) {
          stage.replaceChildren(element('p','hr-message', hasPdf ? 'This page is image-only. Select Page to see the original.' : 'This document has no readable text.'));
        } else {
          const article = element('article','hr-text');
          if (hasPdf) article.append(element('div','hr-folio','Page ' + page + ' of ' + pages));
          const content = element('div', 'hr-plain');
          appendMarked(content, text); article.append(content);
          stage.replaceChildren(article);
          if (query) article.querySelector('mark')?.scrollIntoView({block:'nearest',inline:'nearest'});
        }
      } else if (mode === 'image') {
        if (!imagePromise) imagePromise = getRaw().then(blob => {
          if (signal.aborted) return null;
          const url = URL.createObjectURL(blob); urls.push(url); return url;
        });
        const url = await imagePromise;
        if (!current() || !url) return;
        const image = element('img','hr-image'); image.alt = documentName; image.src = url;
        image.style.width = zoom * 100 + '%';
        stage.replaceChildren(image);
      } else {
        stage.replaceChildren(element('p','hr-message','Download the original to view this file on your device.'));
      }
      if (current()) updateControls();
    } catch (error) {
      if (!current() || error.name === 'RenderingCancelledException') return;
      errorActive = true;
      const message = element('div','hr-message');
      message.append(element('p','', hasText && mode === 'page' ? 'Page view could not open. Switch to Text or download the original.' : 'This document could not open. Retry or download the original.'));
      message.append(button('Retry opening document','Retry',redraw));
      stage.replaceChildren(message);
      updateControls();
    }
  }

  pageInput.addEventListener('change', () => jump(Number(pageInput.value)));
  pageInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); jump(Number(pageInput.value)); pageInput.blur(); }
  });
  let findTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(findTimer);
    findTimer = setTimeout(() => search().catch(() => {}), 120);
  });
  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && query === searchInput.value.trim() && query) { event.preventDefault(); moveHit(event.shiftKey ? -1 : 1); }
  });
  stage.addEventListener('keydown', event => {
    if (!hasPdf || (event.altKey || event.ctrlKey || event.metaKey)) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault(); jump(page + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  const resize = new ResizeObserver(() => {
    if (!pixelsAt || mode !== 'page' || errorActive || Math.abs(stage.clientWidth - pixelsAt) < 4) return;
    clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (!signal.aborted) redraw(); }, 100);
  });
  resize.observe(stage);
  signal.addEventListener('abort', () => {
    generation++; resize.disconnect(); clearTimeout(findTimer); clearTimeout(resizeTimer);
    activeTask?.cancel(); loadingTask?.destroy().catch(() => {});
    for (const url of urls) URL.revokeObjectURL(url);
    workspace.remove();
  }, {once:true});
  await redraw();
}
