(() => {
  const sheet = document.getElementById('compare');
  const fields = Array.from(sheet.querySelectorAll('input'));
  const result = document.getElementById('difference');
  const reset = document.getElementById('reset');
  const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  let used = false;
  // Keep calculations in ten-thousandths of a dollar so fractional unit prices are preserved.
  function calculate() {
    const amounts = fields.map((field,i) => {
      const raw = field.value.trim();
      const valid = i === 0 ? /^\d{1,7}$/.test(raw) && Number(raw) > 0 :
        /^(?:\d{1,8}(?:\.\d{0,4})?|\.\d{1,4})$/.test(raw);
      field.setAttribute('aria-invalid',String(!valid));
      return valid ? Math.round(Number(raw) * (i ? 10000 : 1)) : NaN;
    });
    const qty = amounts[0];
    const totals = [0,1].map(i => qty * (amounts[1+i] + amounts[7+i]) + amounts[3+i] + amounts[5+i]);
    const valid = totals.every(Number.isSafeInteger);
    const cents = totals.map(t => Math.round(t / 100));
    totals.forEach((amount,i) => {
      document.getElementById('total'+i).textContent = valid ? money.format(cents[i] / 100) : '—';
      document.getElementById('unit'+i).textContent = valid ? money.format(amount / 10000 / qty) : '—';
    });
    result.classList.toggle('error',!valid);
    if (!valid) {
      result.textContent = !Number.isFinite(qty) ? 'Enter a whole number of boxes above zero.' :
        amounts.some(Number.isNaN) ? 'Enter a cost of zero or more in each field. Use a decimal point and up to four decimal places. Omit thousands separators.' :
        'This order is too large for the worksheet.';
      return false;
    }
    const delta = cents[0] - cents[1];
    result.textContent = delta === 0 ? 'Both options cost the same to the nearest cent.' :
      (delta > 0 ? 'Folding' : 'Fixed') + ' saves ' + money.format(Math.abs(delta) / 100) + ' on this order.';
    return true;
  }
  sheet.addEventListener('input', () => {
    if (calculate() && !used) {
      used = true;
      if (window.gtag) window.gtag('event','rigid_box_comparison');
    }
  });
  fields.forEach(field => field.readOnly = false);
  reset.hidden = false;
  reset.addEventListener('click', () => {
    fields.forEach(field => field.value = field.defaultValue);
    calculate();
  });
  calculate();
})();
