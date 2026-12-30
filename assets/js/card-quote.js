(() => {
  const demo = location.protocol === 'file:' && document.querySelector('#quote-demo');
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal ||
      (!demo && !['gzwoood.com','www.gzwoood.com'].includes(location.hostname))) return;
  // Keep the dialog out of the shared page-form initializer.
  window.addEventListener('DOMContentLoaded', () => {
    const box = document.querySelector('#cqTemplate')?.content.firstElementChild;
    if (!box) return;
    const source = document.querySelector('link[rel="canonical"]')?.href || location.origin + location.pathname;
    document.body.append(box);
    const form = box.querySelector('form');
    const {units,destination,reply,notes} = form.elements;
    const status = box.querySelector('[role=status]');
    const drafts = new Map();
    let active, busy = false, started = false;
    function track(event, method) {
      if (!demo && window.gtag) window.gtag('event', event, {
        form_id:form.id, product_name:active.name, method
      });
    }
    box.querySelector('.cq-close').onclick = () => box.close();
    box.addEventListener('close', () => {
      if (active && !form.classList.contains('done')) drafts.set(active.name,[units.value,destination.value,reply.value,notes.value]);
    });
    document.querySelectorAll('.product-card .product-actions a, .category-product-card .category-product-actions a').forEach(link => {
      if (link.textContent.trim() !== 'Quote This Product') return;
      const card = link.closest('.product-card, .category-product-card');
      const name = card.querySelector('h3').textContent.trim();
      const min = parseInt(card.querySelector('.spec-value').textContent,10);
      const image = card.querySelector('img');
      link.href = '#quote';
      link.removeAttribute('target');
      link.setAttribute('aria-haspopup','dialog');
      link.setAttribute('aria-label','Quote This Product: ' + name);
      link.setAttribute('aria-controls',box.id);
      link.addEventListener('click', e => {
        e.preventDefault();
        if (!busy) {
          active = {name,min};
          started = false;
          form.classList.remove('done');
          status.textContent = '';
          reply.setCustomValidity('');
          units.min = min || 1;
          [units.value,destination.value,reply.value,notes.value] = drafts.get(name) || ['','','',''];
          box.querySelector('img').src = image.currentSrc || image.src;
          box.querySelector('#cqName').textContent = name;
          box.querySelector('#cqMin').textContent = min ?
            'MOQ: '+min+' pcs · Ask about pricing for 500+ pcs' : 'Minimum quantity to be confirmed';
          track('quote_open','product_card');
        }
        box.showModal();
        box.scrollTop = 0;
      });
    });
    form.addEventListener('input', () => {
      reply.setCustomValidity('');
      if (!started) track('quote_start','product_card');
      started = true;
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy || form.classList.contains('done')) return;
      const method = e.submitter?.value || 'web';
      const contact = reply.value.trim();
      const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      const phone = /^\+?[\d\s().-]+$/.test(contact) && /^\d{7,15}$/.test(contact.replace(/\D/g,''));
      if (method === 'web' && !mail && !phone) {
        reply.setCustomValidity('Enter an email or WhatsApp number with country code.');
        reply.reportValidity();
        reply.setCustomValidity('');
        return;
      }
      const data = {Product:active.name, Quantity:units.valueAsNumber+' pcs', Destination:destination.value.trim()};
      if (contact) data[mail?'email':'WhatsApp'] = contact;
      if (notes.value.trim()) data.Requirements = notes.value.trim();
      data.Page = source;
      const subject = 'Packaging quote | '+data.Product+' | '+data.Quantity;
      if (method !== 'web') {
        if (demo) {status.textContent = 'Preview only · External apps are disabled.';return;}
        const body = encodeURIComponent('Hello GZ Woood, please quote the following:\n\n'+Object.entries(data).map(([k,v])=>k+': '+v).join('\n'));
        track('quote_handoff',method);
        if (method === 'whatsapp') window.open('https://wa.me/8613189018213?text='+body,'_blank','noopener,noreferrer');
        else window.location.href = 'mailto:timwu@gzwoood.com?subject='+encodeURIComponent(subject)+'&body='+body;
        return;
      }
      busy = true;
      for (const field of form.elements) field.disabled = true;
      status.textContent = 'Submitting…';
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(),15000);
      try {
        if (demo) {
          await new Promise(resolve=>setTimeout(resolve,450));
          if (demo.value === 'error') throw Error();
        } else {
          const res = await fetch('https://formspree.io/f/mvkrwqgr',{
            method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},
            body:JSON.stringify({subject,...data}),credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal
          });
          if (!res.ok || (await res.json()).ok !== true) throw Error();
        }
        drafts.delete(active.name);
        form.classList.add('done');
        status.textContent = demo ? 'Preview only · Nothing was sent.' : 'Thank you! We received your inquiry and will reply using the contact details you provided.';
        track('generate_lead','web_form');
      } catch {
        status.textContent = 'Submission unconfirmed. Your details are here. Retry or use WhatsApp or email below.';
        track('quote_submit_error','web_form');
      } finally {
        clearTimeout(timer);
        busy = false;
        for (const field of form.elements) field.disabled = false;
        if (box.open) status.focus();
      }
    });
  });
})();
