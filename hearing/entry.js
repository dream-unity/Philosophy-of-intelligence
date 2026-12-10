import {unlock} from './vault.js';
import {openDesk} from './desk.js';

const root = document.querySelector('#app');
const template = document.querySelector('#entry-view');
const base = new URL('./', import.meta.url);

// Resolve only after this scope's worker has installed its complete reading shell.
async function offlineWorker() {
  if (!('serviceWorker' in navigator)) throw new Error('Offline reading requires service workers in this browser.');
  let registration = await navigator.serviceWorker.getRegistration(base.href);
  if (registration?.scope !== base.href || !registration.active) {
    registration = await navigator.serviceWorker.register(new URL('sw.js', base), {scope:base.href, updateViaCache:'none'});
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
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js',base), {scope:base.href,updateViaCache:'none'}).catch(() => {});

function showEntry() {
  document.title = 'Private reading room';
  root.replaceChildren(template.content.cloneNode(true));
  const code = root.querySelector('#entry-key');
  const toggle = root.querySelector('#entry-show');
  const status = root.querySelector('#entry-status');
  const submit = root.querySelector('#entry-open');
  toggle.addEventListener('click', () => {
    const reveal = code.type === 'password';
    code.type = reveal ? 'text' : 'password'; toggle.textContent = reveal ? 'Hide' : 'Show';
    toggle.setAttribute('aria-pressed', String(reveal)); toggle.setAttribute('aria-label', `${reveal ? 'Hide' : 'Show'} access code`);
  });
  root.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault(); if (submit.disabled) return;
    submit.disabled = true; status.textContent = 'Opening your workspace…';
    try {
      if (!crypto.subtle) throw new Error('Open this page over HTTPS in a current browser.');
      const vault = await unlock(code.value.trim());
      code.value = ''; status.textContent = '';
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
      await openDesk({root, ...vault, cacheOffline, onDiskStatus, lock:() => location.reload()});
    } catch (error) {
      if (!root.contains(code)) showEntry();
      const feedback = root.querySelector('#entry-status');
      if (feedback) feedback.textContent = error?.message || 'Unable to open the workspace. Check the code and connection.';
      submit.disabled = false; code.select();
    }
  });
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
showEntry();
