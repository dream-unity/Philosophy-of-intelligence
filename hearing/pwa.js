export function isStandaloneDisplay({ matchMedia, navigator: nav } = {}) {
  const mm = typeof matchMedia === 'function'
    ? matchMedia
    : (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? (q) => window.matchMedia(q)
      : null);
  const navigatorObj = nav || (typeof navigator !== 'undefined' ? navigator : null);
  if (mm) {
    for (const mode of ['standalone', 'minimal-ui', 'window-controls-overlay']) {
      if (mm(`(display-mode: ${mode})`)?.matches) return true;
    }
  }
  return Boolean(navigatorObj && navigatorObj.standalone === true);
}

export function detectPlatform({ userAgent = '', maxTouchPoints = 0, isStandalone = false } = {}) {
  if (isStandalone) return 'standalone';
  const ua = String(userAgent || '');
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && Number(maxTouchPoints) > 1);
  if (isIos) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function getInstallInstructions(platform) {
  if (platform === 'standalone') {
    return {
      heading: 'Your hearing app',
      lead: 'The hearing app is installed on this device.',
      steps: [
        'Use Refresh app while online to load the latest script and highlighted pages.',
        'For full documents offline, open Documents & notes, choose Save offline and select Hearing essentials.'
      ]
    };
  }
  if (platform === 'ios') {
    return {
      heading: 'Download on iPhone or iPad',
      lead: 'Install The Reading Room directly to your home screen for full-screen, offline access.',
      steps: [
        'Tap the Share button in Safari’s toolbar.',
        'Scroll down and choose Add to Home Screen.',
        'Tap Add to open it like a standalone app.'
      ]
    };
  }
  if (platform === 'android') {
    return {
      heading: 'Download on Android',
      lead: 'Install The Reading Room as an app on your device for full-screen, offline access.',
      steps: [
        'Open your browser menu (⋮) in the top-right corner.',
        'Tap Install app or Add to Home screen.',
        'Confirm to add The Reading Room to your home screen.'
      ]
    };
  }
  return {
    heading: 'Download Reading Room app',
    lead: 'Install this Hearing reading room as a standalone app on your computer for quick offline access.',
    steps: [
      'Click the Install icon in your browser’s address bar (or open the browser menu).',
      'Select Install Hearing Reading Room (or Add to Dock in Safari).',
      'Launch it anytime directly from your applications or home screen.'
    ]
  };
}

export function validateHearingManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be a JSON object.'] };
  }
  if (manifest.id !== '/hearing/') errors.push('Manifest id must be "/hearing/".');
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) errors.push('Missing manifest name.');
  if (typeof manifest.short_name !== 'string' || !manifest.short_name.trim()) {
    errors.push('Missing manifest short_name.');
  } else if (manifest.short_name.length > 12) {
    errors.push('short_name exceeds 12 characters.');
  }
  if (!['./open.html', './', '/hearing/'].includes(manifest.start_url)) {
    errors.push('start_url must stay within /hearing/.');
  }
  if (manifest.scope !== './' && manifest.scope !== '/hearing/') {
    errors.push('scope must stay within /hearing/.');
  }
  if (manifest.display !== 'standalone') errors.push('display must be "standalone".');
  if (typeof manifest.theme_color !== 'string' || !manifest.theme_color.trim()) errors.push('Missing theme_color.');
  if (typeof manifest.background_color !== 'string' || !manifest.background_color.trim()) errors.push('Missing background_color.');

  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  const has192 = icons.some((i) => i?.type === 'image/png' && String(i.sizes).includes('192x192') && i.purpose === 'any');
  const has512 = icons.some((i) => i?.type === 'image/png' && String(i.sizes).includes('512x512') && i.purpose === 'any');
  const hasMaskable = icons.some((i) => i?.type === 'image/png' && String(i.sizes).includes('512x512') && i.purpose === 'maskable');
  const hasCombined = icons.some((i) => i && /\bany\b/.test(String(i.purpose || '')) && /\bmaskable\b/.test(String(i.purpose || '')));

  if (!has192) errors.push('Missing 192x192 PNG icon with purpose "any".');
  if (!has512) errors.push('Missing 512x512 PNG icon with purpose "any".');
  if (!hasMaskable) errors.push('Missing 512x512 PNG icon with purpose "maskable".');
  if (hasCombined) errors.push('Icons must not combine "any" and "maskable".');

  return { valid: errors.length === 0, errors };
}

export function createInstallController() {
  let deferredPrompt = null;
  let installed = isStandaloneDisplay();
  const listeners = new Set();

  function notify() {
    for (const listener of listeners) listener(getState());
  }

  function getState() {
    const platform = detectPlatform({
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
      isStandalone: installed
    });
    return {
      installed,
      canPrompt: Boolean(deferredPrompt),
      platform
    };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      notify();
    });
    window.addEventListener('appinstalled', () => {
      installed = true;
      deferredPrompt = null;
      notify();
    });
    const standaloneQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;
    if (standaloneQuery?.addEventListener) {
      standaloneQuery.addEventListener('change', (event) => {
        if (event.matches) {
          installed = true;
          deferredPrompt = null;
          notify();
        }
      });
    }
  }

  async function triggerInstall() {
    if (installed) return { outcome: 'installed', instructions: getInstallInstructions('standalone') };
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        installed = true;
      }
      notify();
      return { outcome: choice?.outcome || 'dismissed' };
    }
    return { outcome: 'guide', instructions: getInstallInstructions(getState().platform) };
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(getState());
    return () => listeners.delete(listener);
  }

  return { getState, triggerInstall, subscribe };
}
