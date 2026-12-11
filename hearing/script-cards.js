import {references} from './script-references.js';
import {showSourcePreview} from './source-preview.js';

const related = {
  costFigures: [['costDifference','What the difference covers'], ['nilLiabilities','The 2024 inventory'], ['accountsReply','Requests for the breakdown']],
  costDifference: [['costFigures','All three amounts'], ['burden','Offer to account'], ['accountsReply','Dated requests']],
  nilLiabilities: [['costDifference','The 2026 proceeding costs'], ['annaCosts','Anna’s evidence']],
  annaCosts: [['nilLiabilities','The original affidavit'], ['costFigures','Reported costs'], ['anna22','Anna’s request for substitution first']],
  accountsReply: [['costFigures','Costs breakdown'], ['costDifference','Remaining claim'], ['confirmation','Dated confirmation']],
  serviceRecord: [['order2','What proposed order 2 adds'], ['timetable','Time to answer']],
  order2: [['serviceRecord','Affidavits already served'], ['order3','Time to answer']],
  order1: [['order1a','Order 1A'], ['february','February listing']],
  order1a: [['order1','Order 1'], ['coordinated','Next directions']],
  rohan58: [['anna22','Anna’s position'], ['burden','Offer to account'], ['handover','Cost of changing solicitors']],
  anna22: [['annaNotice','Notice to Anna'], ['handover','Cost of changing solicitors'], ['rohan58','Rohan’s position']],
  annaNotice: [['anna22','Anna’s position'], ['order1','Order 1']],
  handover: [['lawyers','If the Court asks about cost'], ['consentCosts','MST’s 16 November letter'], ['annaNotice','Notice to Anna']],
  lawyers: [['costFigures','Costs breakdown'], ['consentCosts','MST’s 16 November letter'], ['confirmation','Dated confirmation'], ['costsReply','Today’s costs']],
  consentCosts: [['handover','Cost of changing solicitors'], ['order1','Order 1']],
  octoberBalance: [['proceeds','Who holds the proceeds now?'], ['confirmation','Dated confirmation']],
  proceeds: [['confirmation','Dated confirmation'], ['octoberBalance','October balance']],
  evidence: [['serviceRecord','Affidavits already served'], ['order2','Order 2'], ['order3','Order 3'], ['order4','Order 4']],
  timetable: [['serviceRecord','Affidavits already served'], ['order2','Order 2'], ['order3','Order 3'], ['order4','Order 4']],
  february: [['order1','Order 1'], ['order1a','Order 1A']]
};

let active = null;
let cancelPreview = null;
const cardSize = new ResizeObserver(positionCard);

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(label, className, handler) {
  const node = element('button', className, label);
  node.type = 'button';
  node.addEventListener('click', handler);
  return node;
}

function endPreview() {
  cancelPreview?.();
  cancelPreview = null;
}

function closeCard(restoreFocus) {
  if (!active) return;
  const {card, trigger} = active;
  active = null;
  cardSize.disconnect();
  endPreview();
  card.hidden = true;
  trigger.setAttribute('aria-expanded','false');
  if (location.hash === '#source-' + trigger.dataset.card) {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  if (restoreFocus && trigger.isConnected) trigger.focus({preventScroll:true});
}

function positionCard() {
  if (!active?.card.isConnected) return;
  const {trigger, card} = active;
  const box = trigger.getBoundingClientRect();
  const margin = 10, gap = 7;
  const viewWidth = document.documentElement.clientWidth;
  const viewHeight = window.innerHeight;
  const expanded = card.dataset.view === 'source';
  const left = Math.max(margin, Math.min(box.left, viewWidth - card.offsetWidth - margin));
  const below = viewHeight - box.bottom - margin - gap;
  const above = box.top - margin - gap;
  const side = below >= 365 || below >= above ? 'below' : 'above';
  const room = side === 'below' ? below : above;
  card.style.maxHeight = (expanded ? Math.min(viewHeight * .82, 760) : Math.max(Math.min(215,viewHeight * .5), Math.min(room, viewHeight * .75, 660))) + 'px';
  const desired = side === 'below' ? box.bottom + gap : box.top - gap - card.offsetHeight;
  card.style.top = Math.max(margin, Math.min(desired, viewHeight - card.offsetHeight - margin)) + 'px';
  card.style.left = left + 'px';
}

function showSource() {
  const {card, key, sourceIndex} = active;
  const item = references[key];
  const src = item.sources[sourceIndex];
  const panel = card.querySelector('#source-panel');
  endPreview();
  panel.replaceChildren();
  if (item.sources.length > 1) {
    const label = element('label','card-source-label','Choose passage');
    const select = document.createElement('select');
    select.className = 'card-source-select';
    for (const [i,source] of item.sources.entries()) select.add(new Option(source.label, String(i)));
    select.selectedIndex = sourceIndex;
    select.addEventListener('change', () => {
      active.sourceIndex = select.selectedIndex;
      showSource();
      panel.querySelector('select').focus({preventScroll:true});
    });
    label.append(select); panel.append(label);
  } else {
    panel.append(element('p','card-citation',src.label));
  }
  panel.append(element('blockquote','card-excerpt',src.excerpt));
  const jump = button('Open full document','card-document',() => {
    jump.dispatchEvent(new CustomEvent('script-source',{bubbles:true,detail:{id:src.id,page:src.page}}));
  });
  panel.append(jump);
  const preview = element('div','card-page-preview','');
  panel.append(preview);
  cancelPreview = showSourcePreview(preview, src.id, src.page, {excerpt:src.excerpt});
  panel.scrollTop = 0;
}

function switchView(isSource, focusTab = false) {
  const {card} = active;
  card.dataset.view = isSource ? 'source' : 'point';
  const point = card.querySelector('#point-tab'), source = card.querySelector('#source-tab');
  for (const [tab, selected] of [[point,!isSource],[source,isSource]]) {
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  card.querySelector('#point-panel').hidden = isSource;
  card.querySelector('#source-panel').hidden = !isSource;
  card.querySelector('[data-source-status]').textContent = '';
  if (isSource) showSource(); else endPreview();
  positionCard();
  if (focusTab) (isSource ? source : point).focus({preventScroll:true});
}

function fillCard(key) {
  const {card} = active;
  const item = references[key];
  active.key = key;
  active.sourceIndex = 0;
  const question = document.querySelector('.script-replies [data-card="'+key+'"]');
  card.querySelector('#card-title').textContent = item.title;
  card.querySelector('#point-tab').textContent = question ? 'Suggested reply' : 'Speaking point';
  const body = card.querySelector('#point-panel');
  body.replaceChildren();
  if (question) body.append(element('p','card-reply',question.closest('h3').nextElementSibling.textContent));
  body.append(element('p','card-context',item.note));
  if (item.figures) {
    const table = element('table','card-figures','');
    table.setAttribute('aria-label','Legal costs in Rohan’s affidavit');
    const headings = table.createTHead().insertRow();
    for (const label of ['Category','Reported costs','Paid from estate']) {
      const heading = element('th','',label);
      heading.scope = 'col';
      headings.append(heading);
    }
    const rows = table.createTBody();
    for (const [label,reported,paid,sourceIndex] of item.figures) {
      const row = rows.insertRow();
      const heading = element('th','','');
      heading.scope = 'row';
      heading.append(button(label,'card-pinpoint',() => {
        active.sourceIndex = sourceIndex;
        switchView(true,true);
      }));
      row.append(heading);
      row.insertCell().textContent = reported;
      row.insertCell().textContent = paid;
    }
    body.append(table);
  }
  const src = item.sources[0];
  body.append(element('blockquote','card-excerpt',src.excerpt));
  body.append(button(src.label,'card-pinpoint',() => switchView(true,true)));
  if (related[key] || active.trail.length) {
    const nav = element('div','card-related','');
    if (active.trail.length) nav.append(button('← Back','card-chip',() => {
      fillCard(active.trail.pop());card.focus({preventScroll:true});
    }));
    for (const [target,label] of related[key] || []) {
      nav.append(button(label,'card-chip',() => {
        active.trail.push(key);fillCard(target);card.focus({preventScroll:true});
      }));
    }
    body.append(nav);
  }
  const preparation = item.preparation || (item.privateMail && {
    label:'Private preparation',
    note:'The 3 December email accompanied settlement terms. Use the filed passages for the sequencing argument. If the email itself becomes material, ask the Court to rule on its use before quoting it.',
    links:[{label:'Open MST’s 3 December email in Gmail (online)',href:item.privateMail}]
  });
  if (preparation) {
    const details = element('details','card-preparation','');
    details.append(element('summary','',preparation.label),element('p','',preparation.note));
    for (const original of preparation.links) {
      const link = element('a','card-pinpoint',original.label);
      link.href = original.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      details.append(link);
    }
    body.append(details);
  }
  body.scrollTop = 0;
  switchView(false);
}

document.addEventListener('click', event => {
  const node = event.target;
  if (!(node instanceof Element) || !node.isConnected) return;
  const trigger = node.closest('.oral-script [data-card]');
  if (trigger) {
    if (active?.trigger === trigger) { closeCard(true); return; }
    closeCard(false);
    const card = document.querySelector('#app #script-card');
    active = {trigger,card,key:trigger.dataset.card,sourceIndex:0,trail:[]};
    trigger.setAttribute('aria-expanded','true');
    card.hidden = false;
    fillCard(trigger.dataset.card);
    cardSize.observe(card);
    card.focus({preventScroll:true});
    return;
  }
  if (!active?.card.isConnected) return;
  if (node.closest('.card-close')) closeCard(true);
  else if (node.closest('#source-tab')) switchView(true);
  else if (node.closest('#point-tab')) switchView(false);
  else if (!event.composedPath().includes(active.card)) closeCard(false);
});

document.addEventListener('keydown', event => {
  if (!active?.card.isConnected) return;
  if (event.key === 'Escape') {event.preventDefault();closeCard(true);return;}
  const tab = event.target.closest?.('.card-tabs [role=tab]');
  if (tab && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
    event.preventDefault();
    switchView(event.key === 'End' || (event.key !== 'Home' && tab.id === 'point-tab'),true);
  }
});

function openLinkedSource() {
  const prefix = '#source-';
  if (!location.hash.startsWith(prefix)) return;
  const key = location.hash.slice(prefix.length);
  if (!Object.hasOwn(references, key)) return;
  const trigger = document.querySelector('#app .oral-script [data-card="' + CSS.escape(key) + '"]');
  if (!trigger) return;
  trigger.scrollIntoView({block:'center'});
  if (active?.trigger !== trigger) trigger.click();
  if (active) switchView(true);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', openLinkedSource, {once:true});
} else {
  openLinkedSource();
}
window.addEventListener('hashchange', openLinkedSource);
window.addEventListener('resize',positionCard);
window.addEventListener('scroll',positionCard,{passive:true});
document.addEventListener('script-return',positionCard);
