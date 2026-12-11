const sources = {
  "630dc155e50430ed4780886f9358b233f3512040d1a0d2770a1a2813d3fb4bf6": {title: "APL summons", pages: {"1": 1, "2": 2}},
  "6ab02b9d09e30c6ab1c920c2f6ff5a977e68849e445ab57d95dee60b05c2d389": {title: "Open letter about sale proceeds · 9 December", pages: {"1": 3}},
  "757255d4da4e4fc778a401c58b060d1d95a5cba156b2784121aa00a2051e8276": {title: "Authenticated order · 19 November", pages: {"2": 4}},
  "771ea4a71ec4e3c9e89a74ded896711f78cdb1d2eb66497f99c09a1a46f96ea0": {title: "Rohan’s sealed substitution summons · 3 December", pages: {"1": 5, "2": 6}},
  "8ec887b24e44ebeae316388b5d164d2aa40683580bfcb39fb1d97e300767cc83": {title: "Michael’s affidavit and exhibit MNL-1 · 24 November", pages: {"2": 7, "29": 8, "34": 9}},
  "988eac81e806329c0dcfe1949113fe88824a3ba648a2b6386f4826b702417f6b": {title: "Rohan’s affidavit and exhibits · 10 December", pages: {"1": 10, "6": 11, "10": 12, "11": 13, "18": 14, "37": 15}},
  "bff82668d8eae97214cfd757c1367d1cb5f67ef761531de5187d53463400601b": {title: "Plaintiff’s proposed directions · 11 December", pages: {"3": 16}},
  "c97addc2eeb76fd47fd33c53cfb7efae0ca5ace33042c1a1a1282f50b4e66824": {title: "Michael’s proposed directions · 11 December", pages: {"1": 17, "2": 18}},
  "d81f911b5c9f301ce1e537551cdfebb669d4512f0e40f7e215df6655bc0fa8c0": {title: "Anna’s affidavit and exhibits · 10 December", pages: {"1": 19, "4": 20, "3": 25, "15": 26}},
  "oral-submission-11-december": {title: "Michael’s speaking script", pages: {"2": 21}},
  "e8d1a92055dacc4832fbfd1aab8d0eb7d7fcfabb250e6df668fb8a1680e52742": {title: "Rohan’s executor affidavit · 16 May 2024", pages: {"2": 22, "3": 23}},
  "9ca246d491ec76e879952f46a95af9e6fb5a9e1f092cb568a4b1e7a5991f9300": {title: "Inventory of assets and liabilities · 16 May 2024", pages: {"2": 24}},
};

// Source-line bounds in thousandths of the displayed page.
const highlights = {
  1: {
    "givedirectionsforanyoutstandings": [[571,701,924,715],[165,729,884,743]],
    "reservethegrantforalaterhearing": [[165,758,460,772]],
    "whoseinstructionstheholderaccept": [[682,823,919,837],[165,851,696,866]],
  },
  2: {
    "confinetheadministratortoobtaini": [[576,394,915,408],[165,423,698,437]],
    "ifadatedrecordoranundertakingoff": [[165,488,926,502],[165,517,912,531],[165,545,345,559]],
  },
  3: {
    "iftheanswerresolvestheneedforali": [[429,736,884,750],[92,755,833,768]],
    "whoseinstructionsdoestheholderac": [[124,545,878,558],[124,564,866,577],[124,582,533,595]],
  },
  4: {
    "anysummonsfiledbytheplaintiffoug": [[697,342,875,358],[191,358,875,374],[191,375,420,391]],
  },
  5: {
    "theplaintiffbepassedoverastheapp": [[534,682,848,697],[239,700,805,716]],
  },
  6: {
    "inthealternativetoparagraph2that": [[239,177,848,192],[239,195,848,211],[239,214,299,230]],
  },
  7: {
    "inmstsemailsthrough22november202": [[373,747,881,759],[180,770,356,783]],
    "ireceivedmststruststatementon17j": [[179,407,534,420]],
    "on2octobermstsentthefinancialrec": [[702,590,897,601],[180,613,410,626]],
  },
  8: {
    "withtotalsbyproviderseparatingpa": [[746,475,913,487],[143,490,654,503]],
  },
  9: {
    "existingbillingsummariesaresuffi": [[147,685,873,698],[146,704,454,717]],
  },
  10: {
    "myaffidavitofexecutoraffirmedon1": [[561,836,869,851],[172,862,867,876],[172,887,579,902]],
  },
  11: {
    "on27october2026msolssonadvisedth": [[184,146,829,159]],
  },
  12: {
    "ibelieveshouldnotbethepersonrequ": [[301,860,877,875],[181,885,330,900]],
  },
  13: {
    "anyapplicationbythedefendantthat": [[373,94,875,107],[180,119,874,133],[180,146,529,159]],
    "thenumberisacountofmatchingmessa": [[318,632,872,646],[176,657,329,672]],
  },
  14: {
    "afterihavefiledtheaccountinthefo": [[183,526,878,539],[182,551,878,564],[183,576,775,590]],
    "iacceptthatdealingwithassetsbefo": [[182,92,879,105]],
    "iagreeasaconditionoftheorderstha": [[182,169,878,182],[182,194,517,207]],
    "ibelievethatthereisnoprejudiceto": [[182,602,878,615],[182,627,692,641]],
    "theamountofthecostsoftheproceedi": [[609,373,879,386],[182,396,881,412],[182,424,272,437]],
    "thecostsofadministrationoftheest": [[182,245,879,258],[182,271,878,284]],
    "thecostsofmstlawyersfortheadmini": [[182,296,878,309],[182,320,448,335]],
    "thecostsofthisproceedingofthepla": [[182,347,877,360],[183,373,879,386],[182,396,881,412],[182,424,272,437]],
  },
  15: {
    "moreoverthiswillavoidfurtherdela": [[513,505,857,514],[129,518,729,528]],
  },
  16: {
    "costsreserved": [[190,159,311,175]],
    "thefurtherhearingofthedirections": [[190,81,876,97],[190,98,566,114]],
  },
  17: {
    "ifonlytheprobateproceedingiscall": [[162,633,866,649],[162,652,445,668]],
  },
  18: {
    "by400pmon18december2026theplaint": [[162,427,863,443],[162,445,602,461]],
    "bythesametimeheserveawrittennoti": [[607,445,833,461],[162,464,874,480],[162,482,881,498],[162,500,747,516]],
    "costsreserved": [[162,891,285,906]],
    "libertytoapplyapartyseekingtovar": [[162,810,873,826],[162,829,881,844],[162,847,855,863],[162,865,387,881]],
    "pendinganexpressfurtherordersett": [[162,304,847,320],[162,322,872,338],[162,341,620,356]],
    "preparatorystepsmayproceedinboth": [[162,258,541,274]],
    "preparatorystepsmayproceedinthem": [[623,359,871,375],[162,377,297,393]],
    "thedefendantmayfileandserveanyaf": [[162,599,844,615],[162,618,876,633],[162,636,330,652]],
    "thenoticemuststateifthereisnosuc": [[752,500,882,516],[162,519,875,535],[162,537,446,553]],
    "thesubstitutionsummonsbelistedfo": [[162,748,877,764],[162,766,872,782],[162,785,314,800]],
    "thissequenceappliesonthepapersan": [[654,221,856,237],[162,240,844,255]],
    "unlessthecourtotherwiseordersnos": [[162,148,808,164],[162,166,830,182],[162,185,811,200]],
    "within14daysafterserviceofthedef": [[162,661,875,677],[162,680,885,696],[162,698,669,714]],
  },
  19: {
    "imakethismyaffidavitinsupportoft": [[210,661,823,674],[210,685,409,697]],
  },
  20: {
    "heardanddeterminedbeforetheheari": [[220,368,833,381],[219,390,642,403]],
    "ifiamsubstitutedastheapplicantfo": [[218,420,832,433],[219,444,834,457],[219,465,678,480]],
  },
  21: {
    "iremainwillingtoresolvethematter": [[81,213,911,234]],
  },
  22: {
    "liabilitiestotalling000": [[152,257,348,270]],
  },
  23: {
    "idonotatthisstagehavesufficienti": [[530,370,810,382],[152,391,698,404]],
    "tolodgeacompleteinventorywithin1": [[151,526,760,539]],
  },
  24: {
    "totalliabilities000": [[655,892,890,906]],
  },
  25: {
    "themattersandthingsinparagraphs1": [[353,597,827,610],[212,620,441,633]],
  },
  26: {
    "totalliabilities000": [[628,855,835,867]],
  },
};

const scannedText = {"14":{"afterihavefiledtheaccountinthefo":"afterihavefiledtheaccountintheformofform36aaiseekthatthecourtpursuanttor54ofthestipremecomtgeneralcivilprocedurerifles2025approvetheamountofthecostsandthepaymentofthecostsoutoftheestate","thecostsofadministrationoftheest":"thecostsofadministrationoftheestatefthedeceasedwhichweremrdenisonscostsareintheamountof2600222thesecostshavebeenpaidoutoftheestate","thecostsofthisproceedingofthepla":"thecostsoftliisproceedingoftheplaintiffincludingmediationanddisbursementsareintheamountof8333550theamountofthecostsoftheproceedingwhichhavebeenpaidoutofthesaidestatefundsisintheamountof6177608"},"23":{"idonotatthisstagehavesufficienti":"donotatthisstagehavesufficientinformationtofullycompletetheinventoryofassetsandliabilities"}};

let documentPromise;

function openSheets() {
  if (!documentPromise) {
    documentPromise = (async () => {
      const pdf = await import('./pdf-engine/pdf.js');
      pdf.GlobalWorkerOptions.workerSrc = new URL('./pdf-engine/pdf.worker.js', import.meta.url).href;
      const file = new URL('./source-pages.pdf', import.meta.url);
      return pdf.getDocument({url:file.href, isEvalSupported:false, useSystemFonts:true, verbosity:0}).promise;
    })().catch(error => {
      documentPromise = null;
      throw error;
    });
  }
  return documentPromise;
}

function make(tag, text) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

export function showSourcePreview(container, id, originalPage, {signal, excerpt = ''} = {}) {
  const source = sources[id];
  const index = source?.pages?.[originalPage];
  if (!index || signal?.aborted) return () => {};
  // Coordinates are measured from the archived PDF in thousandths of the page.
  const quoteKey = excerpt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
  const lines = highlights[index]?.[quoteKey] || [];
  let closed = false, page, renderTask, resizeFrame, zoom = 1, textMode = false, renderVersion = 0;
  const view = make('section');
  const label = source.title + ' · PDF page ' + originalPage;
  view.setAttribute('aria-label', label);
  const heading = make('strong', label);
  const controls = make('div');
  controls.className = 'source-sheet-controls';
  controls.style.cssText = 'display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;margin:.55rem 0';
  const stage = make('div');
  stage.tabIndex = 0;
  stage.setAttribute('role','region');
  stage.setAttribute('aria-label', 'Source page viewer');
  stage.style.cssText = 'overflow:auto;max-height:55dvh;background:#e7e9e3;overscroll-behavior:contain';
  const canvas = make('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label', label);
  canvas.style.cssText = 'display:block;margin:0 auto;background:white;max-width:none';
  const transcript = make('p');
  transcript.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;padding:.7em;background:white;color:#172b22';
  transcript.hidden = true;
  const status = make('small','Loading source page…');
  status.setAttribute('role', 'status');
  function control(label, handler) {
    const button = make('button', label);
    button.type = 'button';
    button.className = 'hr-button';
    button.addEventListener('click', handler);
    controls.append(button);
    return button;
  }
  const zoomOut = control('−', () => changeZoom(-0.5));
  zoomOut.setAttribute('aria-label', 'Zoom out of source page');
  const zoomIn = control('+', () => changeZoom(0.5));
  zoomIn.setAttribute('aria-label', 'Zoom in on source page');
  const toggle = control('Read text', () => {
    textMode = !textMode;
    toggle.setAttribute('aria-pressed', String(textMode));
    toggle.textContent = textMode ? 'View page' : 'Read text';
    transcript.hidden = !textMode;
    canvas.hidden = textMode;
    canvas.style.display = textMode ? 'none' : 'block';
    draw();
    if (textMode) {
      const marked = transcript.querySelector('mark');
      stage.scrollTop = marked ? stage.scrollTop + marked.getBoundingClientRect().top - stage.getBoundingClientRect().top - 12 : 0;
    }
  });
  toggle.setAttribute('aria-pressed','false');
  function changeZoom(delta) {
    zoom = Math.max(1, Math.min(3, zoom + delta));
    draw();
  }
  function draw() {
    if (closed || !page) return;
    const width = stage.clientWidth;
    if (!width) return;
    zoomOut.disabled = textMode || zoom <= 1;
    zoomIn.disabled = textMode || zoom >= 3;
    const version = ++renderVersion;
    renderTask?.cancel();
    if (textMode) return;
    const sheet = page.getViewport({scale:1});
    const cssScale = width * zoom / sheet.width;
    const css = page.getViewport({scale:cssScale});
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, 3600 / Math.max(css.width,css.height));
    const viewport = page.getViewport({scale:cssScale * pixelRatio});
    // A fresh canvas allows an outstanding cancelled render to finish on its own surface.
    const buffer = document.createElement('canvas');
    buffer.width = Math.ceil(viewport.width); buffer.height = Math.ceil(viewport.height);
    renderTask = page.render({canvasContext:buffer.getContext('2d'),viewport});
    renderTask.promise.then(() => {
      if (closed || version !== renderVersion) return;
      canvas.width = buffer.width;
      canvas.height = buffer.height;
      canvas.style.width = css.width + 'px';
      canvas.style.height = css.height + 'px';
      const context = canvas.getContext('2d');
      context.drawImage(buffer,0,0);
      context.globalCompositeOperation = 'multiply';
      context.fillStyle = 'rgba(255,211,71,.56)';
      for (const [left,top,right,bottom] of lines) {
        context.fillRect(left * canvas.width / 1000, top * canvas.height / 1000,
          (right - left) * canvas.width / 1000, (bottom - top) * canvas.height / 1000);
      }
      context.globalCompositeOperation = 'source-over';
      if (lines.length) {
        stage.scrollTop = Math.max(0, lines[0][1] * css.height / 1000 - 24);
        stage.scrollLeft = Math.max(0, lines[0][0] * css.width / 1000 - 16);
      }
      status.textContent = '';
    }).catch(error => {
      if (!closed && version === renderVersion && error?.name !== 'RenderingCancelledException') {
        status.textContent = 'The page image could not be drawn. Select Read text or open the original document.';
      }
    });
  }
  stage.append(canvas, transcript);
  view.append(heading, controls, status, stage);
  container.replaceChildren(view);
  zoomIn.disabled = zoomOut.disabled = toggle.disabled = true;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(draw);
  });
  // The outer width changes when the card or tablet changes orientation.
  observer.observe(controls);
  (async () => {
    const sheets = await openSheets();
    if (closed) return;
    page = await sheets.getPage(index);
    if (closed) return;
    draw();
    const {items} = await page.getTextContent();
    if (closed) return;
    const text = items.filter(item => typeof item.str === 'string').map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim();
    if (text) {
      // Match through PDF line breaks, preserving all original extracted characters.
      const characters = [];
      for (let i = 0; i < text.length; i++) if (/[a-z0-9]/i.test(text[i])) characters.push(i);
      const folded = characters.map(i => text[i].toLowerCase()).join('');
      const quote = excerpt.toLowerCase().replace(/[^a-z0-9]/g,'');
      const scanned = scannedText[index]?.[quoteKey];
      const literalStart = quote ? folded.indexOf(quote) : -1;
      const matched = literalStart >= 0 ? quote : scanned;
      const start = literalStart >= 0 ? literalStart : (scanned ? folded.indexOf(scanned) : -1);
      if (start >= 0) {
        const first = characters[start], last = characters[start + matched.length - 1] + 1;
        transcript.replaceChildren(text.slice(0, first), make('mark',literalStart >= 0 ? text.slice(first,last) : excerpt), text.slice(last));
      } else {
        transcript.textContent = text;
      }
      toggle.disabled = false;
    }
  })().catch(() => {
    if (!closed) status.textContent = 'Source preview unavailable. Open the original document to read this page.';
  });

  function close() {
    if (closed) return;
    closed = true;
    observer.disconnect();
    cancelAnimationFrame(resizeFrame);
    renderTask?.cancel();
    signal?.removeEventListener('abort',close);
    view.remove();
  }
  signal?.addEventListener('abort', close, {once:true});
  return close;
}
