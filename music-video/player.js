// Progressive controls for a single recording. Native playback remains
// available if this script is blocked, or an older browser cannot run it.
(function initialize() {
  'use strict';
  // The head preloads this file. The script runs beside its controls,
  // before the streaming reserve or the rest of the page has to arrive.
  if (document.readyState === 'loading' && !document.querySelector('#homepage-feature .tn-message')) {
    document.addEventListener('DOMContentLoaded', initialize, {once:true});
    return;
  }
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
  const bytes = nav?.encodedBodySize || 130000;
  const kbps = nav?.responseStart && elapsed > 100 ? bytes * 8 / elapsed :
    (connection?.downlink || 10) * 1000;
  const slow = kbps < 850 || connection?.saveData || /2g$/.test(connection?.effectiveType);
  Object.defineProperties(host, {
    playing: { get: () => !song.paused || song.seeking },
    busy: { get: () => !image.complete || upgrading || (!song.paused && song.readyState < 3) },
    constrained: { get: () => Boolean(slow) }
  });

  const panel = find('.tn-player');
  const recording = song.src;
  let pendingSeek = null;
  let startup = false;
  let sample;
  let stream = null;
  let releaseStream;
  const listening = new Promise(resolve => { releaseStream = resolve; });
  song.addEventListener('play', releaseStream, {once:true});

  function playSong() {
    song.play()?.catch(error => { if (error.name !== 'AbortError') failed(); });
  }
  function contains(time) {
    for (let i = 0; i < song.buffered.length; i++)
      if (time >= song.buffered.start(i) && time <= song.buffered.end(i)) return true;
    return false;
  }
  // If a device rejects streaming or a listener jumps beyond the available
  // bytes, hand the same element and position back to native HTTP seeking.
  function nativeAudio(time = song.currentTime, resume = !song.paused) {
    if (!stream) return;
    const old = stream;
    stream = null;
    old.abort();
    releaseStream();
    pendingSeek = time > 0 ? time : null;
    song.preload = 'auto';
    song.src = recording;
    song.load();
    if (resume) playSong();
  }
  function append(buffer, bytes) {
    return new Promise((resolve, reject) => {
      const finish = event => {
        for (const name of ['error','abort','updateend']) buffer.removeEventListener(name, finish);
        if (event.type === 'updateend') resolve();
        else reject(Error('Audio decoder rejected the stream'));
      };
      for (const name of ['error','abort','updateend']) buffer.addEventListener(name, finish);
      buffer.appendBuffer(bytes);
    });
  }
  // The parser can still be receiving the page when the listener presses
  // Play. Feed the reserve in half-second groups as each becomes available.
  function nextGroup(offset, signal) {
    const id = 'tn-part-' + offset;
    const current = document.getElementById(id);
    if (current || document.readyState !== 'loading') return current;
    return new Promise(resolve => {
      const observer = new MutationObserver(check);
      function check() {
        const part = document.getElementById(id);
        if (!part && !signal.aborted && document.readyState === 'loading') return;
        observer.disconnect();
        document.removeEventListener('DOMContentLoaded', check);
        signal.removeEventListener('abort', check);
        resolve(part);
      }
      observer.observe(document.body, {childList:true, subtree:true});
      document.addEventListener('DOMContentLoaded', check);
      signal.addEventListener('abort', check);
    });
  }
  async function feed(source, request, pending) {
    const buffer = source.addSourceBuffer('audio/mpeg');
    source.duration = 276.64;
    const first = Uint8Array.from(atob(panel.dataset.opening), c => c.charCodeAt(0));
    const size = Number(panel.dataset.size);
    await append(buffer, first);
    let offset = first.length;
    const resume = Number(panel.dataset.resume);
    while (offset < resume && stream === request) {
      const part = await nextGroup(offset, request.signal);
      if (stream !== request) return;
      if (!part?.dataset.frames) throw Error('Incomplete audio reserve');
      const bytes = Uint8Array.from(atob(part.dataset.frames), c => c.charCodeAt(0));
      await append(buffer, bytes);
      offset += bytes.length;
    }
    if (offset > resume) throw Error('Unexpected audio boundary');
    // A narrow link needs more audio in reserve before fetching the WebP.
    const limit = kbps < 420 ? 524288 : 262144;
    // Bound the initial download on visits where the song is never played.
    // One decoder receives every byte exactly once, including the MP3 header.
    while (offset < size && stream === request) {
      if (offset >= limit || connection?.saveData) await listening;
      if (stream !== request) return;
      const early = pending?.offset === offset;
      const last = early ? pending.last : (offset < limit && song.paused ? limit - 1 : size - 1);
      const response = early ? await pending.response : await fetch(recording, {
        headers: {Range:'bytes=' + offset + '-' + last}, signal:request.signal, priority:'high'
      });
      if (!response || response.status !== 206 ||
          response.headers.get('Content-Range') !== 'bytes ' + offset + '-' + last + '/' + size)
        throw Error('Audio range unavailable');
      const reader = response.body.getReader();
      while (stream === request) {
        const {value, done} = await reader.read();
        if (done) break;
        if (offset + value.length > last + 1) throw Error('Wrong audio length');
        await append(buffer, value);
        offset += value.length;
      }
      if (offset !== last + 1) throw Error('Interrupted audio');
      // Paused WebKit may emit no progress event when this range finishes.
      // The preload has stopped, so the print can use the connection now.
      if (offset === limit && song.paused && stream === request) upgrade();
    }
    if (stream === request) source.endOfStream();
  }
  function startAudio() {
    if (startup || inPractice() || navigator.onLine === false) return;
    startup = true;
    const pending = song.pendingRange;
    delete song.pendingRange;
    if (song.preload !== 'none' || !song.paused || song.currentTime || !panel.dataset.opening ||
        !window.MediaSource?.isTypeSupported?.('audio/mpeg') || !window.AbortController ||
        !window.ReadableStream || !window.fetch) {
      pending?.controller.abort();
      if (!connection?.saveData) song.preload = 'auto';
      return;
    }
    const request = stream = pending?.controller || new AbortController();
    try {
      const source = new MediaSource();
      const url = URL.createObjectURL(source);
      const fallback = () => { if (stream === request) nativeAudio(); };
      const guard = setTimeout(() => { if (!song.readyState) fallback(); }, 2000);
      request.signal.addEventListener('abort', () => {
        clearTimeout(guard);
        URL.revokeObjectURL(url);
      }, {once:true});
      source.addEventListener('sourceopen', () => {
        if (stream === request) feed(source, request, pending).catch(fallback);
      }, {once:true});
      song.src = url;
      song.preload = 'auto';
    } catch (_) { nativeAudio(); }
  }
  song.addEventListener('seeking', () => {
    if (stream && song.currentTime && !contains(song.currentTime)) nativeAudio();
  });

  // The HTML already carries a complete 2904 x 1080 image. Decode the
  // original independently, so no scan lines replace a portion of the coast.
  let upgrading = false;
  let attempts = 0;
  let completePrint = false;
  function upgrade() {
    if (attempts >= 2 || completePrint || upgrading || inPractice() || !image.dataset.original) return;
    upgrading = true;
    const original = new Image();
    original.fetchPriority = image.naturalWidth ? 'low' : 'high';
    original.onload = async () => {
      try {
        if (original.decode) await original.decode();
        if (original.naturalWidth !== 2904 || original.naturalHeight !== 1080) throw Error();
        completePrint = true;
        image.src = original.src;
        upgrading = false;
        ready();
      } catch (_) { retry(); }
    };
    function retry() {
      upgrading = false;
      if (navigator.onLine !== false && ++attempts < 2) setTimeout(upgrade, 1000);
      ready();
    }
    original.onerror = retry;
    original.src = image.dataset.original;
  }
  function improveWhenReady() {
    if (inPractice() || completePrint || upgrading) return;
    if (image.complete && !image.naturalWidth) return upgrade();
    if (!slow || song.error || song.ended) return upgrade();
    // Keep enough audio in reserve for the additional 527 KB on slow links.
    // Native preloading can have a large lead before the script arrives.
    // Measure only fresh audio since the first nonempty buffer sample.
    const buffered = song.buffered;
    if (!buffered.length) return;
    const end = buffered.end(buffered.length-1);
    const now = performance.now();
    // The six seconds bundled with the page are not a sample of the
    // network rate, even if several groups were decoded together.
    if (!sample || end < sample.end || (stream && sample.end < 6)) sample = {end, now};
    const elapsed = (now - sample.now) / 1000;
    const growing = buffered.length === 1 && buffered.start(0) < .1 &&
      elapsed > 2 && (end - sample.end) > elapsed * 2.2;
    const reserve = kbps < 420 && !growing ? 20 : 4;
    if (end - song.currentTime >= reserve) upgrade();
  }
  function startHome() {
    if (inPractice()) return;
    image.loading = 'eager';
    startAudio();
    improveWhenReady();
    if (slow) setTimeout(() => {
      if (song.paused && (kbps >= 420 || connection?.saveData || song.networkState !== 2)) upgrade();
    }, 4000);
    ready();
  }
  image.addEventListener('load', ready);
  image.addEventListener('error', upgrade);
  for (const name of ['progress','canplay','ended','error','pause','timeupdate','suspend']) song.addEventListener(name, improveWhenReady);
  window.addEventListener('online', () => { attempts = 0; startAudio(); upgrade(); });
  window.addEventListener('hashchange', () => {
    if (inPractice()) {
      if (host.classList.contains('tn-expanded')) collapse();
      song.pause();
    } else startHome();
  });
  const stamp = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2,'0');
  const duration = () => Number.isFinite(song.duration) && song.duration > 0 ? song.duration : 276.64;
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
    if (stream) return nativeAudio(song.currentTime, play.hasAttribute('data-active'));
    syncPlay();
    status(navigator.onLine === false ? 'Offline. Reconnect and press play.' : 'Press play to retry.');
  }
  function applySeek() {
    if (pendingSeek === null || song.readyState === 0) return;
    if (stream && !contains(pendingSeek)) return nativeAudio(pendingSeek);
    song.currentTime = Math.min(pendingSeek, duration());
    pendingSeek = null;
  }
  play.addEventListener('click', () => {
    status();
    if (!song.paused && !song.error) {
      song.pause();
    } else {
      // On managed-media WebKit, reopening an ended MP3 buffer after
      // rapid seeks can crash the renderer. Use native replay there.
      if (stream && song.ended && window.ManagedMediaSource) nativeAudio(0, false);
      if (song.error) {
        if (pendingSeek === null) pendingSeek = song.currentTime;
        song.load();
      }
      // This must stay inside the gesture on phones, even during a seek.
      playSong();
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
  panel.hidden = false;
  const native = find('.tn-native');
  if (native) native.hidden = true;
  song.controls = false;
  song.hidden = true;
  find('.tn-controls').hidden = false;
  startHome();
})();
