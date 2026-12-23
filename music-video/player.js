// Progressive controls for a single recording. Native playback remains
// available if this script is blocked, or an older browser cannot run it.
(() => {
  'use strict';
  const host = document.getElementById('homepage-feature');
  if (!host) return;
  const find = selector => host.querySelector(selector);
  const song = find('audio');
  const image = find('img');
  if (!song || !image) {
    // An old cached page may request this URL before its worker updates.
    if (!host.childElementCount) {
      const link = document.createElement('a');
      link.href = '/music-video/';
      link.textContent = 'Open True Nature';
      host.append(link);
    }
    return;
  }
  const play = find('.tn-start');
  const seek = find('input');
  const clock = find('.tn-clock');
  const message = find('.tn-message');
  const wide = find('.tn-wide');
  const ready = () => host.dispatchEvent(new Event('ready'));
  const inPractice = () => /^#(?:practice|studio)(?:\/|$)/.test(location.hash);
  const connection = navigator.connection;
  const nav = performance.getEntriesByType?.('navigation')[0];
  const elapsed = nav && Math.max(nav.responseEnd, performance.now()) - nav.responseStart;
  // Compressed page bytes per millisecond, in kbps. Cached navigations
  // have no useful transfer sample. Browser downlink estimates can be stale.
  // Some engines publish the navigation byte count only after load.
  // Use the compressed size of this shell as a conservative fallback.
  const bytes = nav?.encodedBodySize || (document.getElementById('stage-path') ? 34000 : 12500);
  const kbps = nav?.responseStart && elapsed > 100 ? bytes * 8 / elapsed :
    (connection?.downlink || 10) * 1000;
  const slow = kbps < 850 || connection?.saveData || /2g$/.test(connection?.effectiveType);
  Object.defineProperties(host, {
    playing: { get: () => !song.paused || song.seeking },
    busy: { get: () => !image.complete || (!song.paused && song.readyState < 3) },
    constrained: { get: () => Boolean(slow) }
  });

  let started = false;
  let pendingPrint = true;
  let check, printDeadline, opened;
  function releasePrint() {
    if (!pendingPrint) return;
    clearTimeout(check);
    clearTimeout(printDeadline);
    pendingPrint = false;
    document.documentElement.classList.remove('tn-defer');
    image.loading = 'eager';
  }
  // Do not spend half a narrow link on the picture while the song is
  // building its first buffer. Once released, the same original stays put.
  function whenBuffered() {
    if (!pendingPrint) return;
    let ahead = 0;
    for (let i=0; i<song.buffered.length; i++) {
      if (song.buffered.start(i) <= song.currentTime + .1)
        ahead = song.buffered.end(i) - song.currentTime;
    }
    // A fast-growing buffer is better evidence than the network hint.
    // WebKit can buffer several seconds before it actually starts audio.
    const sinceOpen = (performance.now() - opened) / 1000;
    const growing = sinceOpen >= 6 && ahead > sinceOpen * 1.18;
    const reserve = kbps < 320 && !growing ? 19 : 4;
    // On a marginal connection a tap a few seconds after opening the
    // page needs the same reserve as a tap immediately after navigation.
    // A phone that disallows preload should never wait for a gesture.
    const idle = song.paused && (song.currentTime > 0 || sinceOpen >= 17 ||
      connection?.saveData || (sinceOpen >= 4 && !ahead && song.networkState !== 2));
    if (idle || song.error || (ahead >= reserve && (song.paused || song.currentTime > .1)) ||
        ahead + song.currentTime >= duration() - .15) releasePrint();
    else check = setTimeout(whenBuffered, 400);
  }
  function startHome() {
    if (started || inPractice()) return;
    started = true;
    if (!connection?.saveData && navigator.onLine !== false && song.preload !== 'auto') song.preload = 'auto';
    if (slow) {
      opened = performance.now();
      check = setTimeout(whenBuffered, 1100);
      // A stream with no useful buffer information must not suppress the print.
      printDeadline = setTimeout(releasePrint, 64000);
    } else releasePrint();
    ready();
  }
  function showPrint() {
    if (image.naturalWidth) image.parentNode.classList.add('loaded');
    ready();
  }
  image.addEventListener('load', showPrint);
  if (image.complete) showPrint();
  let triedImage = false;
  image.addEventListener('error', () => {
    if (navigator.onLine && !triedImage) {
      triedImage = true;
      window.setTimeout(() => { if (!image.naturalWidth) image.src = image.src; }, 1000);
    }
    ready();
  });
  window.addEventListener('online', () => {
    if (image.complete && !image.naturalWidth) image.src = image.src;
  });
  window.addEventListener('hashchange', () => {
    if (inPractice()) {
      if (host.classList.contains('tn-expanded')) collapse();
      song.pause();
    } else startHome();
  });

  const stamp = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
  const duration = () => Number.isFinite(song.duration) && song.duration > 0 ? song.duration : 276.64;
  let pendingSeek = null;
  let dragging = false;
  function display(time) {
    const total = duration();
    const end = stamp(Math.round(total));
    const here = time >= total - .04 ? end : stamp(time);
    clock.textContent = time > 0 ? here : end;
    seek.setAttribute('aria-valuetext', here + ' of ' + end);
  }
  function update() {
    if (dragging || pendingSeek !== null) return;
    seek.value = song.currentTime;
    display(song.currentTime);
  }
  function syncPlay() {
    const active = !song.paused && !song.ended;
    play.toggleAttribute('data-active', active);
    play.setAttribute('aria-label', active ? 'Pause True Nature' : 'Play True Nature');
    ready();
  }
  let waiting;
  function status(text = '') {
    clearTimeout(waiting);
    message.textContent = text;
  }
  function loading() {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (!song.paused && song.readyState < 3) status('Buffering…');
    }, 700);
  }
  function failed() {
    syncPlay();
    status(navigator.onLine === false ? 'Offline. Reconnect and press play.' : 'Press play to retry.');
  }
  function applySeek() {
    if (pendingSeek === null || song.readyState === 0) return;
    song.currentTime = Math.min(pendingSeek, duration());
    pendingSeek = null;
  }
  play.addEventListener('click', () => {
    status();
    if (!song.paused && !song.error) {
      song.pause();
    } else {
      if (song.error) {
        if (pendingSeek === null) pendingSeek = song.currentTime;
        song.load();
      }
      // This must stay inside the gesture on phones, even during a seek.
      song.play()?.catch(error => { if (error.name !== 'AbortError') failed(); });
    }
    syncPlay();
  });
  // Some touch engines emit input without a final change. Coalesce long
  // drags into one native seek and commit a tap on release or keyboard input.
  let holding = false;
  function commitSeek() {
    holding = false;
    if (!dragging) return;
    dragging = false;
    pendingSeek = seek.valueAsNumber;
    if (song.readyState) applySeek();
    else song.preload = 'auto';
  }
  seek.addEventListener('pointerdown', () => { holding = true; });
  seek.addEventListener('input', () => {
    dragging = true;
    display(seek.valueAsNumber);
    if (!holding) commitSeek();
  });
  seek.addEventListener('change', () => {
    if (!dragging && Math.abs(seek.valueAsNumber - song.currentTime) > .06) dragging = true;
    commitSeek();
  });
  for (const event of ['pointerup','touchend','blur','lostpointercapture']) seek.addEventListener(event, commitSeek);
  seek.addEventListener('pointercancel', () => { holding = dragging = false; update(); });
  song.addEventListener('loadedmetadata', () => {
    seek.max = duration();
    applySeek();
    update();
  });
  song.addEventListener('timeupdate', () => {
    if (message.textContent && song.currentTime > 0 && !song.error && !song.paused && song.readyState >= 2) status();
    update();
  });
  song.addEventListener('waiting', loading);
  song.addEventListener('play', syncPlay);
  song.addEventListener('error', failed);
  for (const event of ['playing', 'pause', 'ended', 'canplay']) {
    song.addEventListener(event, () => { if (!song.error) status(); syncPlay(); update(); });
  }

  // A fixed, keyboard-dismissible view also works without the fullscreen API.
  function expand(on) {
    host.classList.toggle('tn-expanded', on);
    wide.setAttribute('aria-pressed', String(on));
    wide.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    document.documentElement.classList.toggle('tn-open', on);
  }
  function collapse() {
    expand(false);
    if (document.fullscreenElement === host) document.exitFullscreen().catch(() => {});
  }
  wide.addEventListener('click', () => {
    if (host.classList.contains('tn-expanded')) return collapse();
    expand(true);
    if (document.fullscreenEnabled && host.requestFullscreen) host.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) expand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && host.classList.contains('tn-expanded')) collapse();
  });

  syncPlay();
  update();
  song.controls = false;
  song.hidden = true;
  find('.tn-controls').hidden = false;
  startHome();
})();
