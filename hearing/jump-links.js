// Reference labels and source locations come from the unlocked document index.
export function createJumpLinks({manifest, openPage}) {
  if (!Array.isArray(manifest.hearingJumps)) return null;
  const docs = new Map(manifest.docs.map(doc => [doc.id,doc]));
  const groups = new Map();
  for (const link of manifest.hearingJumps) {
    const doc = docs.get(link.id);
    if (!doc || typeof link.label !== 'string' || typeof link.topic !== 'string' ||
        !Number.isInteger(link.page) || link.page < 1 || link.page > doc.pages) continue;
    if (!groups.has(link.topic)) groups.set(link.topic,[]);
    groups.get(link.topic).push({doc,label:link.label,page:link.page});
  }
  if (!groups.size) return null;
  function node(tag, cls, label) {
    const n = document.createElement(tag);
    n.className = cls;
    if (label) n.textContent = label;
    return n;
  }
  const element = node('div','hearing-ref');
  const trigger = node('button','ref-launch','Hearing references');
  trigger.type = 'button'; trigger.setAttribute('aria-haspopup','dialog');
  const dialog = node('dialog','ref-dialog');
  dialog.setAttribute('aria-label','Hearing references');
  const header = node('div','ref-head');
  const heading = node('h2','ref-title','Hearing references');
  const close = node('button','ref-close','Close');close.type='button';
  header.append(heading,close);dialog.append(header);
  const body = node('div','ref-body'); dialog.append(body);
  const listing = manifest.listing;
  if (listing?.time && listing?.location && listing?.officer) {
    const card = node('div','ref-listing');
    card.append(node('strong','',listing.time),node('span','',listing.location),node('span','',listing.officer));
    const source = node('a','ref-official','Court’s daily list');
    source.href = 'https://www.supremecourt.vic.gov.au/daily-hearing-list';
    source.target = '_blank'; source.rel = 'noopener noreferrer';
    card.append(source);body.append(card);
  }
  for (const [topic,items] of groups) {
    const section = node('section','ref-group'); section.append(node('h3','ref-topic',topic));
    for (const item of items) {
      const jump = node('button','ref-target'); jump.type='button';
      jump.append(node('span','ref-label',item.label),node('span','ref-source',`${item.doc.title} · PDF p. ${item.page}`));
      jump.addEventListener('click',() => { dialog.close();openPage(item.doc,item.page); });
      section.append(jump);
    }
    body.append(section);
  }
  close.addEventListener('click',() => dialog.close());
  trigger.addEventListener('click',() => {dialog.showModal(); body.scrollTop=0;});
  dialog.addEventListener('click',e => {
    if (e.target !== dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  });
  element.append(trigger,dialog);return element;
}
