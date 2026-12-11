import {renderReader} from './reader.js';
import {createJumpLinks} from './jump-links.js';

const glyphs = {
  compare: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6 9h3m6 0h3M6 13h3m6 0h3"/>',
  book: '<path d="M3 4.7c3.2-1.1 5.8-.5 9 1.3 3.2-1.8 5.8-2.4 9-1.3v14c-3.3-.9-5.8-.4-9 1.3-3.2-1.7-5.7-2.2-9-1.3z"/><path d="M12 6v14"/>',
  library: '<path d="M3 5h4v14H3zM10 5h3v14h-3zM16 6l3-1 3 13-3 1z"/>',
  pen: '<path d="M4 20l4.6-1 12-12a2.3 2.3 0 0 0-3.3-3.3l-12 12zM15.6 5.4l3 3"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  pin: '<path d="M7 3h10v18l-5-3.7L7 21z"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  back: '<path d="m8 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  doc: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 12h7m-7 4h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 4-4 4 3 4-6 5 7"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 6 8 7 8-7"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  focus: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  cloud: '<path d="M6 18a5 5 0 0 1-.6-9.9A7 7 0 0 1 18.9 9 4.5 4.5 0 0 1 18 18"/><path d="m8.5 15 2.5 2.5 4.5-5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  down: '<path d="m6 9 6 6 6-6"/>'
};

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  svg.innerHTML = glyphs[name];
  return svg;
}

function el(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content != null) element.textContent = content;
  return element;
}

function button(label, glyph, handler, className = 'hd-button') {
  const b = el('button',className);
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label',label);
  if (glyph) b.append(icon(glyph));
  if (!className.includes('hd-icon-only')) b.append(el('span','',label));
  b.addEventListener('click',handler);
  return b;
}

function fmtSize(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes >= 1024 ** 3) return (bytes / 1024 ** 3).toFixed(1) + ' GB';
  if (bytes >= 1024 ** 2) return (bytes / 1024 ** 2).toFixed(1) + ' MB';
  return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

function typeOf(d) {
  const ext = (d.filename || '').split('.').pop();
  return ext && ext.length <= 6 ? ext.toUpperCase() : 'FILE';
}

function groupOf(d) { return d.group || 'Documents'; }
function titleOf(d) { return d.title || d.filename || 'Untitled document'; }
function fileIcon(d) {
  if (/^(png|jpg|jpeg|gif|webp|tif|tiff|bmp)$/i.test(typeOf(d))) return 'image';
  if (/^(eml|msg)$/i.test(typeOf(d))) return 'mail';
  return 'doc';
}
function priority(d) {
  return typeof d.priority === 'number' && Number.isFinite(d.priority) ? d.priority : Infinity;
}
function normalize(s) {
  return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}

export async function openDesk({root,manifest,readFile,saveState,loadState,lock,cacheOffline,onDiskStatus,initialSource}) {
  const docs = [...manifest.docs].sort((a,b) =>
    priority(a) - priority(b) || groupOf(a).localeCompare(groupOf(b)) || titleOf(a).localeCompare(titleOf(b),undefined,{numeric:true})
  );
  const byId = new Map(docs.map(d => [d.id,d]));
  if (initialSource) {
    const doc = byId.get(initialSource.id);
    if (!doc || !Number.isInteger(initialSource.page) || initialSource.page < 1 || initialSource.page > doc.pages) {
      throw new Error('This source page is unavailable in the hearing index.');
    }
  }
  const essentials = docs.filter(d => priority(d) <= 23);
  const comparison = manifest.directionComparison;
  const proposals = comparison ? [byId.get(comparison.personal),byId.get(comparison.plaintiff)] : [];
  const canCompare = proposals.length === 2 && proposals.every((doc,i) =>
    doc && priority(doc) === i+2 && typeOf(doc) === 'PDF' && /proposed directions/i.test(titleOf(doc))
  ) && /plaintiff/i.test(titleOf(proposals[1])) && !/plaintiff/i.test(titleOf(proposals[0]));
  const searchFields = new Map(docs.map(d => [d.id,normalize([titleOf(d),d.filename,groupOf(d),...(d.sources || [])].join(' '))]));
  let prior = {}, readStateError = false;
  try { prior = (await loadState()) || {}; } catch { readStateError = true; }
  const defaultDoc = docs[0];
  const notesMap = prior.notes?.byDocument && typeof prior.notes.byDocument === 'object' ? prior.notes.byDocument : {};
  const state = {
    version: 1,
    notes: {hearing: typeof prior.notes?.hearing === 'string' ? prior.notes.hearing : '',byDocument:{...notesMap}},
    readerPositions: prior.readerPositions && typeof prior.readerPositions === 'object' && !Array.isArray(prior.readerPositions) ? prior.readerPositions : {},
    pins: Array.isArray(prior.pins) ? prior.pins.filter(id=>byId.has(id)) : [],
    selectedId: byId.has(prior.selectedId) ? prior.selectedId : defaultDoc?.id,
    noteScope: prior.noteScope === 'document' ? 'document' : 'hearing',
    panelVisible: typeof prior.panelVisible === 'boolean' ? prior.panelVisible : window.innerWidth >= 1360,
    pane: ['desk','all','pins'].includes(prior.pane) ? prior.pane : (essentials.length ? 'desk' : 'all'),
  };

  const scope = new AbortController();
  let readerCtrl, active = true, saving = null, revision = 0, committed = 0;
  let current = byId.get(initialSource?.id || state.selectedId), history = [], drawer = '', filterGroup = '', limit = 120;
  let focusMode = false, offlineBusy = false, returnFocus = null;
  let comparing=false, activeProposal=0, compareCtrl;
  const proposalMounts=[], proposalTabs=[], proposalPanels=[];
  const offlineStates = new Map();
  let offlineScope='';
  const app = el('div','hd-app');
  root.replaceChildren(app);
  const top = el('header','hd-header');
  const brand = el('div','hd-brand');
  const mark = el('span','hd-mark');
  mark.append(icon('book'));
  const brandCopy = el('div','hd-brand-copy');
  brandCopy.append(el('div','hd-product','Hearing desk'), el('h1','hd-title','Friday December 11th Hearing'));
  brand.append(mark,brandCopy);
  const commands = el('div','hd-commands');
  const menu = button('Index','library',() => {toggleDrawer('index');},'hd-top-button hd-index-toggle');
  const notesToggle = button('Notes','pen',() => toggleNotes(),'hd-top-button');
  const offline = button('Save offline','download',toggleOffline,'hd-top-button hd-offline');
  const offlinePopover = el('section','hd-offline-popover');
  offlinePopover.hidden=true;
  offlinePopover.id='hd-download-options';
  offlinePopover.setAttribute('aria-label','Offline copies');
  offline.setAttribute('aria-controls',offlinePopover.id);
  offline.setAttribute('aria-expanded','false');
  const offlineHeading = el('div','hd-between');
  offlineHeading.append(el('h2','','Save for offline use'),button('Close offline options','close',()=>closeOffline(true),'hd-icon-only'));
  const offlineRows = new Map();
  const scopeNames={essentials:'Hearing essentials',all:'All documents'};
  offlinePopover.append(offlineHeading);
  for(const name of ['essentials','all']) {
    const option=el('button','hd-offline-choice');option.type='button';
    const description=el('span','hd-offline-description');
    const status=el('small','hd-offline-detail','Checking size…');
    description.append(el('strong','',scopeNames[name]));
    if(name==='essentials') description.append(el('span','hd-offline-blurb','Key papers and hearing references'));
    description.append(status);
    option.append(description,icon('download'));offlineRows.set(name,{option,status});
    option.addEventListener('click',()=>startOffline(name));
    offlinePopover.append(option);
  }
  const lockBtn = initialSource
    ? button('Return to script','back',lockDesk,'hd-top-button hd-script-return')
    : button('Front page','back',lockDesk,'hd-top-button hd-lock');
  commands.append(menu,notesToggle);
  if (cacheOffline && onDiskStatus) commands.append(offline);
  commands.append(lockBtn);
  top.append(brand,commands);
  const statusBar = el('div','hd-message');
  statusBar.setAttribute('role','status');
  statusBar.hidden = true;
  const content = el('div','hd-layout');
  const index = el('aside','hd-index');
  index.setAttribute('aria-label','Document index');
  const indexHead = el('div','hd-index-head');
  const headingLine = el('div','hd-between');
  headingLine.append(el('h2','','Document index'),button('Close index','close',closeDrawer,'hd-icon-only hd-drawer-close'));
  const searchWrap = el('div','hd-search');
  const search = el('input');
  search.type = 'search'; search.placeholder = 'Find a document'; search.setAttribute('aria-label','Search all documents by name or source');
  searchWrap.append(icon('search'),search);
  const tabs = el('div','hd-tabs');
  tabs.setAttribute('role','group'); tabs.setAttribute('aria-label','Document collections');
  const tabButtons = new Map();
  for (const [key,label] of [['desk','Hearing set'],['all','All files'],['pins','Pinned']]) {
    if (key === 'desk' && !essentials.length) continue;
    const b = button(label,null,() => {
      state.pane = key; search.value = ''; filterGroup = ''; groupSelect.value = ''; limit=120;
      renderList(); flagChange();
    },'hd-tab');
    tabButtons.set(key,b); tabs.append(b);
  }
  const groupField = el('div','hd-group-field');
  const groupSelect = el('select');
  groupSelect.setAttribute('aria-label','Filter by document group');
  const groupNames = [...new Set(docs.map(groupOf))].sort();
  for (const [value,name] of [['','All groups'],...groupNames.map(g=>[g,g])]) {
    const option = el('option','',name); option.value=value; groupSelect.append(option);
  }
  groupSelect.addEventListener('change',() => {filterGroup = groupSelect.value; limit=120; renderList();});
  groupField.append(icon('folder'),groupSelect);
  const listHeading = el('div','hd-list-summary');
  listHeading.setAttribute('aria-live','polite');
  const list = el('div','hd-list');
  list.setAttribute('aria-label','Documents');
  indexHead.append(headingLine,searchWrap,tabs,groupField,listHeading);
  index.append(indexHead,list);
  const main = el('main','hd-main');
  main.setAttribute('aria-label','Document reader');
  const docHead = el('div','hd-doc-head');
  const headLine = el('div','hd-between hd-doc-topline');
  const groupLabel = el('div','hd-doc-group');
  const docActions = el('div','hd-inline-actions');
  const previousViewed = button('Return to last document','back',() => {
    const id = history.pop(); if (id) selectDoc(byId.get(id),false);
  },'hd-icon-only hd-back-doc');
  const pin = button('Pin this document','pin',togglePin,'hd-icon-only');
  const focus = button('Focus reader','focus',toggleFocus,'hd-icon-only');
  docActions.append(previousViewed,pin,focus);
  headLine.append(groupLabel,docActions);
  const docTitle = el('h2','hd-doc-title');
  const medata = el('div','hd-doc-meta');
  const fileMeta = el('span','hd-file-meta');
  const compareButton = button('Compare directions','compare',openComparison,'hd-lite hd-compare-open');
  const fileLine = el('div','hd-file-line');
  fileLine.append(fileMeta);
  if(canCompare) fileLine.append(compareButton);
  const prev = button('Previous document','left',()=>move(-1),'hd-icon-only');
  const next = button('Next document','right',()=>move(1),'hd-icon-only');
  const docPos = el('span','hd-position-number');
  const nav = el('div','hd-doc-nav');
  nav.append(prev,docPos,next);
  medata.append(fileLine,nav);
  docHead.append(headLine,docTitle,medata);
  const reader = el('div','hd-reader');
  const comparisonView = el('section','hd-comparison');
  comparisonView.hidden=true;
  comparisonView.setAttribute('aria-label','Compare proposed directions');
  const comparisonHead=el('div','hd-comparison-head');
  const comparisonIntro=el('div','hd-compare-title');
  comparisonIntro.append(icon('compare'),el('h2','','Compare directions'));
  const returnButton = button('Return to document','back',()=>closeComparison(true),'hd-button');
  comparisonHead.append(comparisonIntro,returnButton);
  const proposalSwitcher=el('div','hd-compare-switcher');
  proposalSwitcher.setAttribute('role','group');proposalSwitcher.setAttribute('aria-label','Choose a proposal');
  const proposalGrid=el('div','hd-compare-grid');
  if(canCompare) proposals.forEach((doc,i)=>{
    const tab=button(i===0 ? 'Your proposal' : 'Plaintiff’s proposal',null,()=>activateProposal(i),'hd-tab');
    proposalTabs.push(tab);proposalSwitcher.append(tab);
    const pane=el('section','hd-compare-pane');
    pane.setAttribute('aria-label',titleOf(doc));
    const label=el('h3','hd-proposal-name',titleOf(doc));
    const mount=el('div','hd-reader-mount');
    pane.append(label,mount);proposalGrid.append(pane);
    proposalPanels.push(pane);proposalMounts.push(mount);
    for(const event of ['focusin','pointerdown']) pane.addEventListener(event,()=>activateProposal(i));
  });
  comparisonView.append(comparisonHead,proposalSwitcher,proposalGrid);
  main.append(docHead,reader,comparisonView);
  const notes = el('aside','hd-notes');
  notes.setAttribute('aria-label','Notes');
  const noteHeading = el('div','hd-between hd-notes-heading');
  const noteHeadingText=el('div','hd-notes-label'); noteHeadingText.append(icon('pen'),el('h2','','Notes'));
  noteHeading.append(noteHeadingText,button('Close notes','close',()=>toggleNotes(false),'hd-icon-only'));
  const noteTabs = el('div','hd-tabs hd-note-tabs');
  const globalBtn = button('Hearing',null,()=>setNoteScope('hearing'),'hd-tab');
  const docBtn = button('Document',null,()=>setNoteScope('document'),'hd-tab');
  noteTabs.append(globalBtn,docBtn);
  const noteTitle = el('label','hd-note-title');
  const noteInput = el('textarea','hd-note-input');
  noteInput.id = 'hd-note-field'; noteTitle.htmlFor=noteInput.id;
  noteInput.spellcheck=true;
  const noteTools = el('div','hd-note-tools');
  const time = button('Insert time','clock',insertTime,'hd-lite');
  const exportBtn = button('Export notes','download',exportNotes,'hd-lite');
  noteTools.append(time,exportBtn);
  const saveIndicator = el('span','hd-save-indicator');
  saveIndicator.setAttribute('role','status');
  const retry = button('Retry save',null,()=>{void flush().catch(()=>{});},'hd-lite');
  retry.hidden = true;
  const noteFooter = el('div','hd-note-footer');
  noteFooter.append(saveIndicator,retry);
  notes.append(noteHeading,noteTabs,noteTitle,noteInput,noteTools,noteFooter);
  const scrim=el('button','hd-scrim'); scrim.type='button'; scrim.setAttribute('aria-label','Close panel');
  scrim.addEventListener('click',closeDrawer);
  content.append(index,main,notes,scrim);
  app.append(top,offlinePopover,statusBar,content);
  if (manifest.hearingJumps) {
    const links=createJumpLinks({manifest,openPage:(doc,page)=>selectDoc(doc,true,page)});
    if(links) indexHead.insertBefore(links,listHeading);
  }

  function showMessage(msg) {statusBar.hidden=!msg; statusBar.textContent=msg||'';}
  function indicateSave(text,failed = false) {
    saveIndicator.textContent = text;
    saveIndicator.classList.toggle('hd-error',failed);
    retry.hidden = !failed || readStateError;
  }
  function flagChange() {
    if (!active || readStateError) return;
    revision++;
    indicateSave('Saving…');
    void flush().catch(()=>{});
  }
  function flush() {
    if (readStateError) return Promise.resolve();
    if (saving) return saving;
    if (committed >= revision) return Promise.resolve();
    saving = (async () => {
      while (committed < revision) {
        const version = revision;
        await saveState(structuredClone(state));
        committed = version;
      }
      indicateSave('Saved on this device');
    })().catch(error=>{
      indicateSave('Save failed. Export notes for a copy.',true);
      showMessage(error?.message || 'This browser could not save your latest changes. Retry saving or export your notes.');
      throw error;
    }).finally(()=>{saving=null;});
    return saving;
  }
  async function lockDesk() {
    if(lockBtn.disabled) return;
    lockBtn.disabled = true;
    snapshotPositions();
    try {
      await flush();
    } catch {
      lockBtn.disabled=false;
      if (!window.confirm('Changes could not be saved. Lock now and discard unsaved changes?')) return;
    }
    try {
      await lock();
      active=false; scope.abort(); readerCtrl?.abort(); compareCtrl?.abort();
      if (root.contains(app)) {app.replaceChildren(); app.remove();}
    } catch {lockBtn.disabled=false; showMessage('The desk could not be locked. Try again.');}
  }
  function visibleDocs() {
    const q = normalize(search.value.trim());
    let rows = q ? docs : state.pane === 'desk' ? essentials : state.pane === 'pins' ? docs.filter(d=>state.pins.includes(d.id)) : docs;
    if (q) {const terms = q.split(/\s+/); rows = rows.filter(d=>terms.every(t=>searchFields.get(d.id).includes(t)));}
    if (filterGroup && (q || state.pane === 'all')) rows=rows.filter(d=>groupOf(d)===filterGroup);
    return rows;
  }
  function renderList() {
    const searching = Boolean(search.value.trim());
    for (const [key,b] of tabButtons) b.setAttribute('aria-pressed',String((searching ? 'all' : state.pane)===key));
    groupField.hidden=groupNames.length<2 || (!searching && state.pane !== 'all');
    const rows=visibleDocs();
    listHeading.textContent=(searching ? 'Search results' : state.pane==='pins' ? 'Pinned documents' : state.pane==='desk' ? 'Hearing documents' : 'Documents')+' · '+rows.length.toLocaleString();
    const frag=document.createDocumentFragment();
    let lastGroup='';
    for (const d of rows.slice(0,limit)) {
      const group=groupOf(d);
      if(group!==lastGroup) {frag.append(el('div','hd-group-heading',group));lastGroup=group;}
      const row=el('button','hd-row'); row.type='button';
      row.title=titleOf(d)+'\n'+(d.filename||'');
      if(current?.id===d.id) row.setAttribute('aria-current','true');
      const type=el('span','hd-file-icon');type.append(icon(fileIcon(d)));
      const detail=el('span','hd-row-copy');
      detail.append(el('span','hd-row-title',titleOf(d)),el('small','hd-row-details',[typeOf(d),d.pages ? d.pages+' pp.' : ''].filter(Boolean).join(' · ')));
      row.append(type,detail);
      if(state.pins.includes(d.id)) {const p=el('span','hd-row-pin'); p.append(icon('pin'));row.append(p);}
      row.addEventListener('click',()=>selectDoc(d));
      frag.append(row);
    }
    if(!rows.length) frag.append(el('p','hd-list-empty',searching ? 'No matching documents. Try a shorter name or another group.' : state.pane==='pins' ? 'Pin a document using the bookmark beside its title.' : 'No documents in this group.'));
    if(rows.length>limit) frag.append(button('Show more documents',null,()=>{limit+=120;renderList();},'hd-more'));
    list.replaceChildren(frag);
    updateNav(rows);
  }
  function updateNav(rows=visibleDocs()) {
    const pos=rows.findIndex(d=>d.id===current?.id);
    prev.disabled=pos<=0; next.disabled=!rows.length || pos===rows.length-1;
    docPos.textContent=pos<0 ? '' : (pos+1)+' / '+rows.length;
    previousViewed.disabled=!history.length;
  }
  function move(dir) {
    const rows=visibleDocs(), at=rows.findIndex(d=>d.id===current?.id);
    const target=rows[at+dir];
    if(target) selectDoc(target);
  }
  function setPinLabel() {
    const on=Boolean(current && state.pins.includes(current.id));
    pin.setAttribute('aria-pressed',String(on));
    const label=on ? 'Unpin document' : 'Pin document';
    pin.title=label; pin.setAttribute('aria-label',label);
  }
  function togglePin() {
    if(!current) return;
    state.pins=state.pins.includes(current.id) ? state.pins.filter(id=>id!==current.id) : [...state.pins,current.id];
    setPinLabel();renderList();flagChange();
  }
  function snapshotPositions() {
    for(const mount of app.querySelectorAll('.hd-reader-mount')) mount.dispatchEvent(new Event('hearing:flush-position'));
  }
  function openComparison() {
    if(!canCompare || comparing) return;
    snapshotPositions();
    comparing=true;activeProposal=proposals[1].id===current?.id ? 1 : 0;
    docHead.hidden=true;reader.hidden=true;comparisonView.hidden=false;
    app.classList.add('hd-comparing');
    compareCtrl=new AbortController();
    const signal=compareCtrl.signal;
    proposals.forEach((doc,i)=>{
      const container=proposalMounts[i];
      const viewId = i === 0 ? 'compare-left' : 'compare-right';
      // Begin at the directions themselves on first use. Each pane then remembers its own place.
      const initialPage = state.readerPositions[viewId + '/' + doc.id] ? undefined : Math.min(2, doc.pages || 1);
      renderReader({container,doc,readFile,signal,positions:state.readerPositions,onPositionChange:flagChange,viewId,initialPage}).catch(()=>{
        if(!signal.aborted) container.replaceChildren(el('p','hd-reader-error','This proposal could not be opened.'));
      });
    });
    activateProposal(activeProposal,true);updatePanels();returnButton.focus({preventScroll:true});
  }
  function activateProposal(i,force=false) {
    if(!force && activeProposal===i) return;
    activeProposal=i;
    proposalTabs.forEach((tab,n)=>tab.setAttribute('aria-pressed',String(n===i)));
    proposalPanels.forEach((pane,n)=>pane.classList.toggle('hd-chosen',n===i));
    comparisonView.dataset.active=String(i);
    refreshNote();
  }
  function closeComparison(restoreFocus=false) {
    if(!comparing) return;
    snapshotPositions();compareCtrl?.abort();compareCtrl=null;comparing=false;
    for(const mount of proposalMounts) mount.replaceChildren();
    app.classList.remove('hd-comparing');
    comparisonView.hidden=true;reader.hidden=false;docHead.hidden=false;
    updatePanels();refreshNote();
    if(restoreFocus) compareButton.focus({preventScroll:true});
  }
  function noteDocument() {return comparing ? proposals[activeProposal] : current;}
  function selectDoc(d,remember=true,initialPage) {
    if(!d) return;
    if(drawer==='index') closeDrawer();
    closeComparison();
    if(current?.id===d.id && readerCtrl) {
      if(Number.isInteger(initialPage) && initialPage>0) {
        reader.firstElementChild?.dispatchEvent(new CustomEvent('hearing:go-to-page',{detail:{page:initialPage}}));
      }
      return;
    }
    if(remember && current && current.id!==d.id) {history.push(current.id); if(history.length>80) history.shift();}
    current=d;
    if(!initialSource) state.selectedId=d.id;
    groupLabel.textContent=groupOf(d); docTitle.textContent=titleOf(d);
    fileMeta.textContent=[typeOf(d),d.pages ? d.pages+' '+(d.pages===1?'page':'pages') : '',fmtSize(d.size)].filter(Boolean).join('  ·  ');
    fileMeta.title=[d.filename,...(d.sources || [])].filter(Boolean).join('\n');
    setPinLabel(); refreshNote(); renderList();
    readerCtrl?.abort();
    readerCtrl=new AbortController();
    const signal=readerCtrl.signal;
    const mount=el('div','hd-reader-mount');
    reader.replaceChildren(mount);
    Promise.resolve().then(()=>renderReader({container:mount,doc:d,readFile,signal,initialPage,positions:state.readerPositions,onPositionChange:flagChange,viewId:initialSource ? 'script-source' : 'main'})).catch(()=>{
      if(!signal.aborted) mount.replaceChildren(el('p','hd-reader-error','The reader could not open this document.'),button('Retry',null,()=>{readerCtrl.abort();readerCtrl=null;selectDoc(d,false,initialPage);},'hd-button'));
    });
    if(remember) flagChange();
  }
  function refreshNote() {
    const doc=noteDocument();
    const docNote=state.noteScope==='document' && doc;
    globalBtn.setAttribute('aria-pressed',String(!docNote));docBtn.setAttribute('aria-pressed',String(Boolean(docNote)));
    docBtn.disabled=!doc;
    noteTitle.textContent=docNote ? titleOf(doc) : 'Hearing notes';
    noteInput.placeholder=docNote ? 'Add a note for this document…' : 'Record directions, dates or questions…';
    noteInput.value=docNote ? state.notes.byDocument[doc.id] || '' : state.notes.hearing;
  }
  function setNoteScope(s) {
    if(state.noteScope===s) return;
    state.noteScope=s;refreshNote();flagChange();noteInput.focus();
  }
  function recordNote() {
    const doc=noteDocument();
    if(state.noteScope==='document' && doc) state.notes.byDocument[doc.id]=noteInput.value;
    else state.notes.hearing=noteInput.value;
    flagChange();
  }
  function insertTime() {
    const now = new Intl.DateTimeFormat('en-AU',{hour:'numeric',minute:'2-digit',timeZone:'Australia/Melbourne'}).format(new Date());
    const start=noteInput.selectionStart, end=noteInput.selectionEnd;
    const prefix=start>0 && noteInput.value[start-1]!=='\n' ? '\n' : '';
    noteInput.setRangeText(prefix+now+'  ',start,end,'end');noteInput.focus();recordNote();
  }
  function exportNotes() {
    const lines=['Friday December 11th Hearing','Exported '+new Intl.DateTimeFormat('en-AU',{dateStyle:'full',timeStyle:'short',timeZone:'Australia/Melbourne'}).format(new Date())+' (Melbourne)',''];
    if(state.notes.hearing.trim()) lines.push('Hearing notes','',state.notes.hearing,'');
    for(const d of docs) {
      const note=state.notes.byDocument[d.id];
      if(typeof note==='string' && note.trim()) lines.push(titleOf(d),d.filename || '', '',note,'');
    }
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const a=el('a');a.href=url;a.download='Hearing-notes-11-December-2026.txt';app.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function isCompact() {
    return comparing || window.innerWidth<=820 || (window.innerWidth<=1150 && state.panelVisible && !focusMode);
  }
  function isNoteOverlay() {return window.innerWidth<700;}
  function updatePanels() {
    if(!isCompact() && drawer==='index') drawer='';
    if(!isNoteOverlay() && drawer==='notes') drawer='';
    app.dataset.drawer=drawer;
    app.classList.toggle('hd-with-notes',state.panelVisible && !isNoteOverlay() && !focusMode);
    app.classList.toggle('hd-focus',focusMode);
    app.classList.toggle('hd-with-index',!focusMode);
    const hasNotes=drawer==='notes' || (state.panelVisible && !isNoteOverlay() && !focusMode);
    notesToggle.setAttribute('aria-pressed',String(hasNotes));
    menu.setAttribute('aria-expanded',String(drawer==='index' || (!isCompact()&&!focusMode)));
    focus.setAttribute('aria-pressed',String(focusMode));
    focus.title=focusMode ? 'Exit focus view' : 'Focus reader';focus.setAttribute('aria-label',focus.title);
    index.inert=!(drawer==='index' || (!isCompact()&&!focusMode));
    notes.inert=!hasNotes || drawer==='index';
    main.inert=Boolean(drawer);
  }
  function closeDrawer() {
    const restore=returnFocus; drawer='';returnFocus=null;updatePanels();
    if(restore?.isConnected) restore.focus({preventScroll:true});
  }
  function toggleDrawer(panel) {
    if(panel==='index' && !isCompact()) {focusMode=!focusMode;updatePanels();return;}
    if(drawer===panel) {closeDrawer();return;}
    returnFocus=panel==='index'?menu:notesToggle; drawer=panel;updatePanels();
    if(panel==='index') search.focus({preventScroll:true});else noteInput.focus({preventScroll:true});
  }
  function toggleNotes(force) {
    if(isNoteOverlay()) {if(force===false) closeDrawer(); else toggleDrawer('notes');return;}
    state.panelVisible=force ?? !(state.panelVisible && !focusMode);
    drawer='';returnFocus=null;focusMode=false;updatePanels();flagChange();
    if(state.panelVisible) noteInput.focus({preventScroll:true});else notesToggle.focus();
  }
  function toggleFocus() {focusMode=!focusMode;drawer='';updatePanels();}
  function labelOffline(label,glyph,title,disabled=false) {
    offline.replaceChildren(icon(glyph),el('span','',label));
    offline.title=title || label; offline.setAttribute('aria-label',offline.title);offline.disabled=disabled;
  }
  function closeOffline(restoreFocus=false) {
    offlinePopover.hidden=true;offline.setAttribute('aria-expanded','false');
    if(restoreFocus) offline.focus({preventScroll:true});
  }
  function toggleOffline() {
    if(!offlinePopover.hidden) {closeOffline(true);return;}
    offlinePopover.hidden=false;offline.setAttribute('aria-expanded','true');
    const target=[...offlineRows.values()].find(row=>!row.option.disabled)?.option || offlinePopover.querySelector('button');
    target?.focus({preventScroll:true}); void refreshOffline();
  }
  document.addEventListener('pointerdown',event=>{
    if(!offlinePopover.hidden && !offlinePopover.contains(event.target) && !offline.contains(event.target)) closeOffline();
  },{signal:scope.signal});
  function paintOffline() {
    if(!active) return;
    const full=offlineStates.get('all'), essentials=offlineStates.get('essentials');
    for(const [name,{option,status}] of offlineRows) {
      const s=offlineStates.get(name);
      option.disabled=offlineBusy || s?.supported===false || Boolean(s?.ready);
      const size=s?.totalBytes ? fmtSize(s.totalBytes) : '';
      const label=s?.ready ? 'Saved on this device' : s?.supported===false ? 'Unavailable in this browser' : offlineScope===name && offlineBusy ? 'Saving…' : 'Save offline';
      const count=Number.isInteger(s?.documentCount) ? s.documentCount+' files' : '';
      status.textContent=[label,count,size].filter(Boolean).join(' · ');

    }
    if(offlineBusy) {
      const s=offlineStates.get(offlineScope);
      const pct=s?.totalBytes ? Math.min(100,Math.floor(100*(s.downloadedBytes || 0)/s.totalBytes)) : 0;
      labelOffline('Saving '+pct+'%','download','Saving '+scopeNames[offlineScope].toLowerCase()+' for offline use');
      showMessage('Saving '+scopeNames[offlineScope].toLowerCase()+' · '+pct+'%'+(s?.totalBytes ? ' of '+fmtSize(s.totalBytes) : '')+'. Keep the desk open.');
    } else if(full?.ready) labelOffline('Available offline','cloud','Offline copies · All documents saved');
    else if(essentials?.ready) labelOffline('Essentials offline','cloud','Offline copies · Hearing essentials saved');
    else if(full?.supported===false && essentials?.supported===false) labelOffline('Offline unavailable','cloud','This browser cannot store an offline copy',true);
    else labelOffline('Save offline','download','Save offline');
  }
  async function refreshOffline() {
    if(!onDiskStatus || offlineBusy) return;
    await Promise.all(['essentials','all'].map(async name=>{
      try {const s=await onDiskStatus(name); if(!offlineBusy && active) offlineStates.set(name,s);} catch {}
    }));
    paintOffline();
  }
  async function startOffline(name) {
    if(offlineBusy) return;
    closeOffline(true);offlineBusy=true;offlineScope=name;paintOffline();
    try {
      const s=await cacheOffline(status=>{if(active) {offlineStates.set(name,status);paintOffline();}},name);
      offlineStates.set(name,s);offlineBusy=false;
      showMessage(s?.ready ? (name==='all' ? 'The page and documents are available offline on this device.' : 'The hearing essentials are available offline on this device.') : 'The offline copy is incomplete. Open Save offline to continue.');
    } catch {
      offlineBusy=false;
      showMessage('The offline copy is incomplete. Check the connection and available device storage, then retry.');
    } finally {
      offlineScope='';paintOffline();void refreshOffline();
    }
  }
  search.addEventListener('input',()=>{limit=120;list.scrollTop=0;renderList();});
  noteInput.addEventListener('input',recordNote);
  window.addEventListener('resize',updatePanels,{signal:scope.signal});
  window.addEventListener('beforeunload',e=>{if(committed<revision){e.preventDefault();e.returnValue='';}},{signal:scope.signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {snapshotPositions();if(committed<revision) void flush().catch(()=>{});}
  },{signal:scope.signal});
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      if(isCompact()) {if(drawer!=='index') toggleDrawer('index');}
      else {focusMode=false;updatePanels();}
      search.focus();search.select();
    } else if(e.key==='Escape' && !offlinePopover.hidden) {
      e.preventDefault();closeOffline(true);
    } else if(e.key==='Escape' && drawer) {
      e.preventDefault();closeDrawer();
    } else if(e.key==='Escape' && comparing) {
      e.preventDefault();closeComparison(true);
    } else if(e.key==='Escape' && focusMode) {
      e.preventDefault();toggleFocus();
    }
  },{signal:scope.signal});
  if(readStateError) {
    noteInput.readOnly=true;time.disabled=true;
    showMessage('Saved notes could not be read on this device. Return to the front page and reopen the desk to retry.');
    indicateSave('Existing notes could not be loaded.',true);
  } else indicateSave('On this device');
  updatePanels();
  if(current) selectDoc(current,false,initialSource?.page);else {
    renderList();refreshNote();groupLabel.textContent='Document reader';docTitle.textContent='No documents available';
  }
  if(initialSource) lockBtn.focus({preventScroll:true});
  void refreshOffline();
  return {flush,destroy:()=>{active=false;scope.abort();readerCtrl?.abort();compareCtrl?.abort();app.remove();}};
}
