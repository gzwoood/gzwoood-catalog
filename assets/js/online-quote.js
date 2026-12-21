// Public submission ID. Notification recipients are managed in Formspree.
(() => {
  const formId = 'mvkrwqgr';
  const demo = location.protocol === 'file:' && document.querySelector('#quote-demo');
  if (!demo && (!/^[a-z0-9]{6,32}$/i.test(formId) || !['gzwoood.com','www.gzwoood.com'].includes(location.hostname))) return;
  const form = document.querySelector('form[data-packaging-brief][data-dual-inquiry-ready="true"]');
  if (!form) return;
  const actions = form.querySelector('.dual-inquiry-actions');
  const note = form.querySelector('.dual-inquiry-note');
  const emailButton = actions.querySelector('.dual-inquiry-email');
  const wa = actions.querySelector('[type="submit"]');
  const send = document.createElement('button');
  send.type = 'submit';
  send.className = 'online-quote';
  send.textContent = 'Submit Inquiry';
  const feedback = document.createElement('p');
  feedback.className = 'online-feedback';
  feedback.setAttribute('role','status');
  feedback.tabIndex = -1;
  const help = document.createElement('div');
  help.className = 'online-help';
  help.innerHTML = 'Submit directly through Formspree. No email app needed. <a href="/privacy-policy/">Privacy policy</a>';
  actions.before(send, feedback, help);
  emailButton.textContent = 'Open Email App';
  emailButton.setAttribute('aria-label','Open a draft in your email app');
  wa.textContent = 'WhatsApp';
  actions.classList.add('online-alternatives');
  note.textContent = 'Using WhatsApp or email? Press Send in the app. You can also write to timwu@gzwoood.com.';
  const status = form.querySelector('.form-status');
  const field = key => form.elements.namedItem(key).value.trim();
  const track = name => {
    if (!demo && typeof window.gtag === 'function') window.gtag('event',name,{method:'web_form',form_id:form.id});
  };
  let busy = false;
  let submitted = false;
  const fields = Array.from(form.querySelectorAll('input, textarea, select'));
  function lock(value) {
    fields.forEach(el => el.readOnly = value);
    form.querySelectorAll('select,button').forEach(el => el.disabled = value);
  }
  form.addEventListener('submit', async event => {
    if (event.submitter === wa && !demo) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy || submitted || !form.reportValidity()) return;
    if (status) status.classList.remove('show');
    const contact = field('Email or WhatsApp');
    const data = {
      subject: 'Packaging quote | ' + field('Product') + ' | ' + field('Order Quantity'),
      [contact.includes('@') ? 'email' : 'WhatsApp']: contact,
      Product: field('Product'), Quantity: field('Order Quantity'),
      Destination: field('Destination Country'), Size: field('Product or Box Size'),
      Requirements: field('Project Details'), Page: location.pathname.startsWith('/contact/') ? 'Contact' : 'Homepage'
    };
    busy = true;
    lock(true);
    feedback.textContent = 'Submitting your inquiry…';
    feedback.dataset.state = 'pending';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      if (demo) {
        await new Promise(resolve => setTimeout(resolve, 450));
        if (demo.value === 'error') throw new Error('Preview error');
      } else {
        const response = await fetch('https://formspree.io/f/' + formId, {
          method:'POST', headers:{Accept:'application/json','Content-Type':'application/json'},
          body:JSON.stringify(data), signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'
        });
        if (!response.ok || (await response.json()).ok !== true) throw new Error('Unconfirmed');
      }
      submitted = true;
      feedback.dataset.state = 'success';
      feedback.textContent = (demo ? 'Preview only · Nothing was sent. ' : '') + 'Thank you! Your inquiry was submitted. We’ll reply using the contact details you provided.';
      send.textContent = 'Inquiry submitted ✓';
      actions.hidden = help.hidden = note.hidden = true;
    } catch {
      lock(false);
      feedback.dataset.state = 'error';
      feedback.textContent = 'We couldn’t confirm submission. Your details are still here. Retry or contact timwu@gzwoood.com directly.';
    } finally {
      clearTimeout(timer);
      busy = false;
      feedback.focus();
    }
    track(submitted ? 'generate_lead' : 'quote_submit_error');
  }, true);
  if (demo) {
    actions.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      feedback.textContent = 'Preview only · External apps are disabled.';
    },true);
  }
})();
