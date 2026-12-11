import {openVault} from './vault.js';
import {openDesk} from './desk.js';
import {createInstallController} from './pwa.js';

const root = document.querySelector('#app');
const template = document.querySelector('#entry-view');
const base = new URL('./', import.meta.url);
const installController = createInstallController();

// Resolve only after this scope's worker has installed its complete reading shell.
async function offlineWorker(refresh = false) {
  if (!('serviceWorker' in navigator)) throw new Error('Offline reading requires service workers in this browser.');
  let registration = await navigator.serviceWorker.getRegistration(base.href);
  if (registration?.scope !== base.href || !registration.active) {
    registration = await navigator.serviceWorker.register(new URL('sw.js', base), {scope:base.href, updateViaCache:'none'});
  } else if (refresh) {
    await registration.update();
  }
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker) throw new Error('The offline reader could not start.');
  if (worker.state !== 'activated') {
    await new Promise((resolve,reject) => {
      const timer = setTimeout(() => finish(false), 60000);
      function finish(ok) { clearTimeout(timer); worker.removeEventListener('statechange', check); ok ? resolve() : reject(new Error('The offline reader has not finished installing. Retry while connected.')); }
      function check() { if (worker.state === 'activated') finish(true); if (worker.state === 'redundant') finish(false); }
      worker.addEventListener('statechange', check); check();
    });
  }
  return worker;
}

async function cachedShell() {
  const worker = await offlineWorker();
  return new Promise((resolve,reject) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => { channel.port1.close(); reject(new Error('The offline reader did not respond.')); }, 9000);
    channel.port1.onmessage = e => { clearTimeout(timeout); channel.port1.close(); resolve(e.data?.ready === true); };
    worker.postMessage({type:'check-shell'}, [channel.port2]);
  });
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('sw.js', base), {scope:base.href, updateViaCache:'none'}).catch(() => {});
}

function currentScript() {
  const scriptFilename = 'Speaking-script-11-December.pdf';
  const scriptPages = template.content.querySelectorAll('.script-page');
  return {
    id: 'oral-submission-11-december', filename: scriptFilename, title: 'Speaking script · updated opening and replies',
    group: 'Hearing essentials', priority: 0, mime: 'application/pdf', pages: 2,
    text: Array.from(scriptPages, section => Array.from(section.children, child => child.textContent).join('\n\n')).join('\f'),
    bookmarks: [{title: 'Opening submission', page: 1}, {title: 'If asked', page: 2}]
  };
}

function showEntry() {
  document.title = 'The reading room';
  root.replaceChildren(template.content.cloneNode(true));

  const openBtn = root.querySelector('#entry-open');
  const installBtn = root.querySelector('#entry-install');
  const status = root.querySelector('#entry-status');
  const installDialog = root.querySelector('#install-dialog');
  const dialogTitle = root.querySelector('#install-dialog-title');
  const dialogLead = root.querySelector('#install-dialog-lead');
  const dialogSteps = root.querySelector('#install-dialog-steps');
  const dialogClose = root.querySelector('#install-dialog-close');
  const dialogDone = root.querySelector('#install-dialog-done');
  const refreshBtn = root.querySelector('#app-refresh');
  const updateStatus = root.querySelector('#app-update-status');

  function setStatus(message, info = false) {
    status.textContent = message || '';
    status.classList.toggle('is-info', Boolean(info));
  }

  function closeInstallDialog() {
    if (installDialog.open) installDialog.close();
    installBtn.focus({preventScroll: true});
  }

  dialogClose.addEventListener('click', closeInstallDialog);
  dialogDone.addEventListener('click', closeInstallDialog);
  refreshBtn.addEventListener('click', async () => {
    refreshBtn.disabled = true;
    updateStatus.textContent = 'Checking for the latest hearing papers…';
    try {
      await offlineWorker(true);
      location.reload();
    } catch {
      updateStatus.textContent = 'The app could not refresh. Reconnect and try again.';
      refreshBtn.disabled = false;
    }
  });
  installDialog.addEventListener('click', (event) => {
    if (event.target !== installDialog) return;
    const rect = installDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      closeInstallDialog();
    }
  });

  installBtn.addEventListener('click', async () => {
    try {
      const result = await installController.triggerInstall();
      if (result.outcome === 'accepted') {
        setStatus('Installation accepted. Open Hearing from your device’s apps.', true);
      } else if (result.instructions) {
        dialogTitle.textContent = result.instructions.heading;
        dialogLead.textContent = result.instructions.lead;
        const items = result.instructions.steps.map((step) => {
          const li = document.createElement('li');
          li.textContent = step;
          return li;
        });
        dialogSteps.replaceChildren(...items);
        updateStatus.textContent = '';
        installDialog.showModal();
        dialogDone.focus({preventScroll: true});
      }
    } catch {
      setStatus('Unable to start app installation in this browser.');
    }
  });

  const surface = root.querySelector('.entry-surface');
  let lastRequest = 0;
  async function enterWorkspace(source, trigger = openBtn) {
    const request = ++lastRequest;
    const scrollY = window.scrollY;
    const entryNodes = Array.from(root.childNodes);
    const sourceStatus = trigger.closest('#script-card')?.querySelector('[data-source-status]');
    function report(message, info = false) {
      if (sourceStatus) sourceStatus.textContent = message;
      else setStatus(message, info);
    }
    function restoreEntry() {
      document.title = 'The reading room';
      root.replaceChildren(...entryNodes);
      window.scrollTo({top:scrollY, behavior:'instant'});
      root.dispatchEvent(new CustomEvent('script-return', {bubbles:true}));
      trigger.focus({preventScroll:true});
    }
    report(source ? 'Opening source page…' : 'Opening your workspace…', true);
    try {
      const vault = await openVault(currentScript());
      // Keep the card readable if its full PDF was never saved for offline use.
      const sourceBlob = source ? await vault.readFile(source.id) : null;
      if (request !== lastRequest || !trigger.isConnected || trigger.closest('[hidden]')) return;
      report('');
      document.title = 'Friday December 11th Hearing';
      const cacheOffline = async (progress, scope) => {
        if (!await cachedShell()) throw new Error('The offline reader is incomplete. Reopen the page while connected and retry.');
        return vault.cacheOffline(progress, scope);
      };
      const onDiskStatus = async (scope) => {
        const result = await vault.onDiskStatus(scope);
        if (!result.ready) return result;
        const ready = await cachedShell().catch(() => false);
        return {...result, ready};
      };
      await openDesk({
        root,
        ...vault,
        readFile: source ? id => id === source.id ? Promise.resolve(sourceBlob) : vault.readFile(id) : vault.readFile,
        cacheOffline,
        onDiskStatus,
        initialSource: source,
        lock: source ? restoreEntry : showEntry
      });
    } catch (error) {
      if (request !== lastRequest) return;
      if (!root.contains(surface)) restoreEntry();
      document.title = 'The reading room';
      report(error?.message || 'Unable to open the workspace. Check your connection and try again.');
    }
  }
  // Listening on this entry surface keeps source and normal workspace navigation independent.
  surface.addEventListener('script-source', event => {
    const {id, page} = event.detail || {};
    if (typeof id === 'string' && Number.isInteger(page)) void enterWorkspace({id,page}, event.target);
  });
  openBtn.addEventListener('click', () => void enterWorkspace());
  root.dispatchEvent(new CustomEvent('script-entry', {bubbles:true}));
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

showEntry();
