/* Public RUM loader. Ingestion credentials never enter this file. */
(() => {
  const urlFields = [
    'url.full', 'page.url.full', 'view.url.full',
    'page.detected_name', 'view.detected_name', 'view.source.detected_name',
  ];
  const appHosts = new Set([
    location.hostname, 'salesdrone.in', 'www.salesdrone.in',
    'sales-drone-avinya.web.app', 'sales-drone-avinya.firebaseapp.com',
  ]);
  const avatarPath = /^\/v0\/b\/sales-drone-avinya\.firebasestorage\.app\/o\/public\/lead-avatars\/v1\/sd-\d{2}\.png$/;
  const staticLeadApiPaths = new Set(['/api/v1/leads/batch', '/api/v1/leads/batch/preview', '/api/v1/leads/export']);

  function safeUrl(value) {
    // Detected names may be relative paths. Leave unrelated labels intact.
    if (typeof value !== 'string' || !/^(?:https?:\/\/|\/)/i.test(value)) return value;
    let url, path;
    try {
      url = new URL(value, location.origin);
      path = decodeURIComponent(url.pathname);
    } catch {
      return value;
    }
    if (url.hostname === 'firebasestorage.googleapis.com' && avatarPath.test(path)) {
      return url.origin + url.pathname;
    }
    if (!appHosts.has(url.hostname)) return value;
    const apiLead = /^\/api\/v1\/leads\/[^/]/.test(path) && !staticLeadApiPaths.has(path.replace(/\/$/, ''));
    const pageLead = /^\/leads\/[^/]/.test(path);
    if (!apiLead && !pageLead) return value;
    const template = apiLead ? '/api/v1/leads/:id' : '/leads/:id';
    return value.startsWith('/') && !value.startsWith('//') ? template : url.origin + template;
  }

  function maskUrls(event) {
    const updates = {};
    for (const key of urlFields) {
      const masked = safeUrl(event[key]);
      if (masked !== event[key]) updates[key] = masked;
    }
    return { ...event, ...updates };
  }

  const script = document.createElement('script');
  script.src = 'https://js-cdn.dynatrace.com/jstag/18b1df4492a/bf12470wrz/18b14a171e918afc_complete.js';
  script.crossOrigin = 'anonymous';
  script.async = true;
  script.onload = () => {
    try {
      window.dynatrace?.addEventModifier?.(maskUrls);
      const rum = window.dtrum;
      if (!rum) return;
      rum.disableSessionReplay?.();
      rum.setAutomaticActionDetection?.(false);
      rum.enableManualPageDetection?.();
      document.documentElement.dataset.salesdroneRum = 'ready';
      window.dispatchEvent(new Event('salesdrone:rum-ready'));
    } catch {
      // RUM must not interrupt the application.
    }
  };
  document.head.appendChild(script);
})();
