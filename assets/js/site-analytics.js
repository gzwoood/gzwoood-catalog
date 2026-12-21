// Only the live catalog sends data. Never include buyer input in event parameters.
(() => {
  if (!['gzwoood.com', 'www.gzwoood.com'].includes(location.hostname) || window.catalogTracking) return;
  window.catalogTracking = true;
  const id = 'G-8KBKPMQ3FR';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(tag);

  const path = location.pathname.replace(/index\.html$/, '');
  const home = path === '/';
  const padel = path === '/padel-pickleball-packaging/';
  const track = (name, params) => window.gtag('event', name, params);
  const product = /^\/products\/([^/]+)\/$/;
  if (product.test(path)) track('view_product', { product_slug: path.match(product)[1] });

  // The home and sports templates already handle some link clicks and form starts.
  const started = new WeakSet();
  document.addEventListener('input', e => {
    const form = e.target.form;
    if (home || !form || !form.dataset.dualInquiryReady || started.has(form)) return;
    started.add(form);
    track('quote_start', { form_id: form.id });
  }, true);
  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.querySelector('.online-quote') && !e.submitter?.closest('.dual-inquiry-actions')) return;
    if (form.dataset.dualInquiryReady && form.checkValidity()) {
      track('quote_handoff', { method: 'whatsapp', form_id: form.id });
    }
  }, true);
  document.addEventListener('click', e => {
    const button = e.target.closest('.dual-inquiry-email');
    if (button && button.form && button.form.matches(':valid')) {
      track('quote_handoff', { method: 'email', form_id: button.form.id });
    }
    const link = e.target.closest('a[href]');
    if (!link || home) return;
    if (link.protocol === 'mailto:') track('click_email', { method: 'email' });
    if (padel) return;
    if (['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(link.hostname)) {
      track('click_whatsapp', { method: 'whatsapp' });
    }
    if (link.origin === location.origin && link.pathname !== path && product.test(link.pathname)) {
      track('select_product', { product_slug: link.pathname.match(product)[1] });
    }
  }, true);
})();
