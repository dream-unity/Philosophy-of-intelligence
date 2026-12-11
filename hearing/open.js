// Older installed copies serve the original landing page from their own cache.
// This distinct launch URL can update their worker before entering the desk.
const base = new URL('./', import.meta.url);
const workerURL = new URL('sw.js', base);
const status = document.querySelector('#launch-status');
const retry = document.querySelector('#retry-launch');

function supportsDirectEntry(worker) {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    function finish(direct) {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(direct);
    }
    const timeout = setTimeout(() => finish(false), 1500);
    channel.port1.onmessage = event => finish(event.data?.directEntry === true);
    worker.postMessage({type:'check-entry'}, [channel.port2]);
  });
}

function waitForController(workers, previous) {
  return new Promise((resolve, reject) => {
    function finish(error) {
      workers.removeEventListener('controllerchange', check);
      clearTimeout(timeout);
      if (error) reject(error); else resolve();
    }
    function check() {
      const active = workers.controller;
      if (active && active !== previous && active.scriptURL === workerURL.href) finish();
    }
    const timeout = setTimeout(() => finish(new Error('Update timed out')), 75000);
    workers.addEventListener('controllerchange', check);
    check();
  });
}

async function openDesk() {
  const workers = navigator.serviceWorker;
  const previous = workers?.controller;
  // Without an older hearing worker the normal page can be loaded immediately.
  if (previous?.scriptURL !== workerURL.href) {
    location.replace(base.href);
    return;
  }
  retry.hidden = true;
  status.textContent = 'Updating the saved hearing app…';
  try {
    if (await supportsDirectEntry(previous)) { location.replace(base.href); return; }
    const registration = await workers.getRegistration(base.href);
    if (!registration) { location.replace(base.href); return; }
    const changed = waitForController(workers, previous);
    // A current worker serves the desk at open.html directly. Only a stale
    // controller can serve this bootstrap, even when the tablet has two tabs.
    await Promise.all([changed, registration.update()]);
    location.replace(base.href);
  } catch {
    status.textContent = 'Reconnect to the internet to finish updating this saved copy.';
    retry.hidden = false;
  }
}

retry.addEventListener('click', () => location.reload());
openDesk();
