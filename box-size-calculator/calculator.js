(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const units = {mm: 1, cm: 10, in: 25.4};
  const margins = {PE: [10, 15], EVA: [6, 10], none: [0, 0]};
  const hints = {
    inside: 'Measure the usable space with the lid closed. Include any insert in these dimensions.',
    outside: 'Measure the closed box at its widest points, including the lid.',
    product: 'Measure the packed item or the full cutout layout, including finger recesses.'
  };
  const dims = ['length', 'width', 'height'];
  const gaps = ['end', 'side', 'below', 'above'];
  const buttons = el('controls').querySelectorAll('[aria-pressed]');
  const fields = el('controls').querySelectorAll('input');
  const rows = {};
  // Use the public table as the single source of construction allowances.
  document.querySelectorAll('tr[data-key]').forEach(row => {
    rows[row.dataset.key] = {
      name: row.cells[0].textContent,
      add: Array.from(row.cells).slice(1).map(td => Number(td.textContent))
    };
  });
  let state, sizes, spec, quoteLocked = false, tracked = false;
  const track = event => {
    if (window.gtag) window.gtag('event', event, {box_style: state.style, size_source: state.mode});
  };
  function reset() {
    state = {
      mode: 'inside', unit: 'mm', style: 'folding', foam: 'PE',
      inside: [200,120,50], outside: [215,127,56], product: [160,90,35],
      PE: [15,15,10,5], EVA: [10,10,10,5], none: [0,0,0,0]
    };
    refresh();
  }
  // All input values stay in mm until edited, so switching units cannot accumulate rounding errors.
  const round = value => Number(value.toFixed(6));
  function format(mm) {
    if (!Number.isFinite(mm)) return '';
    return String(Number((mm / units[state.unit]).toFixed(state.unit === 'in' ? 5 : 4)));
  }
  const triple = arr => arr.map(format).join(' × ') + ' ' + state.unit;
  const inMM = arr => arr.map(round).join(' × ') + ' mm';
  function refresh() {
    buttons.forEach(b => {
      const key = Object.keys(b.dataset)[0];
      b.setAttribute('aria-pressed', String(state[key] === b.dataset[key]));
    });
    dims.forEach((id,i) => el(id).value = format(state[state.mode][i]));
    gaps.forEach((id,i) => el(id).value = format(state[state.foam][i]));
    fields.forEach(field => field.setAttribute('aria-label', field.labels[0].textContent.trim() + ' (' + state.unit + ')'));
    el('hint').textContent = hints[state.mode];
    el('dimensionTitle').textContent = state.mode[0].toUpperCase() + state.mode.slice(1) + ' dimensions';
    el('padding').hidden = state.mode !== 'product';
    const [min, preferred] = margins[state.foam];
    el('foamHint').textContent = min
      ? 'Per edge, allow at least ' + min + ' mm. We recommend ' + preferred + ' mm.'
      : 'Add the space you need on each side. Zero gives a tight fit with no extra clearance.';
    calculate();
  }
  function calculate() {
    const {mode, foam, style, unit} = state;
    const {name, add} = rows[style];
    const product = mode === 'product';
    const [end,side,below,above] = state[foam];
    const entry = state[mode];
    const extra = [end * 2, side * 2, below + above];
    const inside = entry.map((v,i) => round(mode === 'outside' ? v - add[i] : product ? v + extra[i] : v));
    const outside = inside.map((v,i) => round(v + add[i]));
    let issue = '';
    fields.forEach(f => f.removeAttribute('aria-invalid'));
    const warn = (id, msg) => {
      el(id).setAttribute('aria-invalid','true');
      if (!issue) issue = msg;
    };
    entry.forEach((v,i) => {
      if (!Number.isFinite(v) || v < 0.001 || v > 1000000) warn(dims[i], 'Enter a positive size between 0.001 and 1,000,000 mm for each dimension.');
      else if (inside[i] <= 0) warn(dims[i], 'Outside ' + dims[i] + ' must exceed the ' + add[i] + ' mm box allowance.');
    });
    if (product) {
      state[foam].forEach((v,i) => {
        if (!Number.isFinite(v) || v < 0 || v > 1000000) warn(gaps[i], 'Enter zero or a positive clearance up to 1,000,000 mm.');
      });
      if (end < margins[foam][0]) warn('end', foam + ' foam needs at least ' + margins[foam][0] + ' mm at each end.');
      if (side < margins[foam][0]) warn('side', foam + ' foam needs at least ' + margins[foam][0] + ' mm on each side.');
    }
    el('error').textContent = issue;
    el('copied').textContent = '';
    el('copy').disabled = !!issue;
    el('getQuote').setAttribute('aria-disabled',String(!!issue));
    if (issue) el('getQuote').removeAttribute('href');
    else el('getQuote').href = '#quote';
    el('inside').textContent = issue ? '—' : triple(inside);
    el('outside').textContent = issue ? '—' : triple(outside);
    el('styleName').textContent = name;
    el('unitName').textContent = unit;
    el('model').replaceChildren();
    el('formula').textContent = issue ? 'Check the highlighted measurements.' :
      (mode === 'outside' ? 'Inside ≈ outside − ' : 'Outside ≈ inside + ') + add.join(' / ') + ' mm (L / W / H).';
    sizes = null;
    spec = '';
    if (!quoteLocked) {
      el('quoteForm').hidden = !!issue || !el('quoteForm').dataset.dualInquiryReady;
      el('quoteFallback').hidden = !el('quoteForm').hidden;
      for (const id of ['structure','boxSize','insert']) el(id).value = '';
      el('brief').textContent = '';
    }
    if (issue) return;
    sizes = {inside, outside};
    draw(outside,style);
    const size = (product ? 'Product / layout ' + inMM(entry) + '. ' : '') +
      'Inside ' + inMM(inside) + '. Outside ' + inMM(outside) + '.';
    const insert = product ? (foam === 'none' ? 'No foam' : foam + ' foam') +
      ' · ' + round(end) + ' mm each end, ' + round(side) + ' mm each side, ' + round(below) + ' mm below, ' + round(above) + ' mm above.' : '';
    const brief = [name, 'Estimated dimensions (L × W × H)', size.replaceAll('. ', '\n'), insert].filter(Boolean).join('\n');
    spec = brief + (unit === 'mm' ? '' : '\nInside ' + triple(inside) + ' · Outside ' + triple(outside));
    if (!quoteLocked) {
      el('structure').value = name;
      el('boxSize').value = 'Estimate (L × W × H). ' + size;
      el('insert').value = insert;
      el('brief').textContent = brief;
    }
  }
  function draw([l,w,h],style) {
    // Project a closed box, keeping very thin faces legible on narrow screens.
    const longest = Math.max(l,w,h);
    const [x,y,z] = [l,w,h].map(v => Math.max(v/longest,0.2));
    const k = Math.min(384 / (x + y * .78), 166 / (x * .29 + y * .46 + z));
    const point = (a,b,c) => [
      250 + ((a-.5)*x - (b-.5)*y*.78) * k,
      123 + ((.5-a)*x*.29 + (.5-b)*y*.46 + (.5-c)*z) * k
    ];
    const A = point(0,0,0), B = point(1,0,0), C = point(1,1,0), D = point(0,1,0);
    const E = point(0,0,1), F = point(1,0,1), G = point(1,1,1), H = point(0,1,1);
    const layer = el('model');
    function shape(tag, attrs, label) {
      const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
      Object.entries(attrs).forEach(([key,val]) => node.setAttribute(key,val));
      if (label) node.textContent = label;
      layer.appendChild(node);
    }
    const face = (pts,fill) => shape('polygon',{points:pts.join(' '),fill,stroke:'#121212','stroke-width':.8});
    const line = (pts,stroke,width=1) => shape('polyline',{points:pts.join(' '),stroke,fill:'none','stroke-width':width});
    shape('polygon',{points:[A,B,C,D].join(' '),transform:'translate(0,5)',fill:'#322610',opacity:.34,filter:'url(#soft)'});
    face([A,D,H,E],'url(#sidewall)');
    face([A,B,F,E],'url(#front)');
    face([E,F,G,H],'url(#top)');
    line([H,E,F],'#706f69');
    const seam = {lid:.58,mailer:.83,folding:.27,magnetic:.27}[style];
    line([point(0,1,style==='lid'?seam:.88),point(0,0,style==='lid'?seam:.88)],'#101010',1.6);
    line([point(0,0,seam),point(1,0,seam)],'#090909',1.6);
    if (style==='folding'||style==='magnetic') line([point(.44,0,seam),point(.56,0,seam)],'#daba72',2.5);
    if (style==='mailer') line([point(.38,0,seam),point(.43,0,.6),point(.57,0,.6),point(.62,0,seam)],'#121212',1.5);
    const center = point(.5,.5,1);
    const scale = Math.min(x*k/128,y*k/55,1.22);
    shape('path',{d:'M-22 -6h5l6 12h-5z M-15 -6h5l6 12h-5z M-8 -6h5l4 8 4-8h4l4 8 4-8h5L15 6h-4L7-2 3 6h-5Z',fill:'#e4c378',transform:'matrix('+[scale,-.29*scale,.75*scale,.58*scale,...center].join(' ')+')'});
    function measure(p,q,dx,dy,label) {
      const offset = ([a,b]) => [a+dx,b+dy];
      const r=offset(p),s=offset(q), color='#90743a';
      line([p,r,s,q],color,.9);
      for (const [a,b] of [r,s]) line([[a-3,b+4],[a+3,b-4]],color,1.5);
      shape('text',{x:(r[0]+s[0])/2,y:(r[1]+s[1])/2+5},label);
    }
    measure(A,B,6,24,'L');
    measure(D,A,-14,21,'W');
    measure(B,F,24,0,'H');
  }
  buttons.forEach(b => b.addEventListener('click', () => {
    const key = Object.keys(b.dataset)[0];
    if (state[key] === b.dataset[key]) return;
    if (key === 'mode' && sizes && b.dataset.mode !== 'product') state[b.dataset.mode] = sizes[b.dataset.mode].slice();
    state[key] = b.dataset[key];
    refresh();
  }));
  fields.forEach(input => input.addEventListener('input', () => {
    const str = input.value.trim().replace(',','.');
    const mm = /^(?:\d+\.?\d*|\.\d+)$/.test(str) ? round(Number(str) * units[state.unit]) : NaN;
    if (dims.includes(input.id)) state[state.mode][dims.indexOf(input.id)] = mm;
    else state[state.foam][gaps.indexOf(input.id)] = mm;
    calculate();
    if (sizes && !tracked) { track('box_size_calculated'); tracked = true; }
  }));
  el('reset').addEventListener('click',reset);
  el('copy').addEventListener('click',async () => {
    if (!spec) return;
    try {
      await navigator.clipboard.writeText(spec);
      el('copied').textContent = 'Sizes copied';
      track('box_size_copy');
    } catch {
      const area = document.createElement('textarea');
      area.readOnly = true;
      area.value = spec;
      area.rows = 5;
      area.setAttribute('aria-label','Select and copy your sizes');
      el('copied').replaceChildren('Select and copy these dimensions',area);
      area.select();
    }
  });
  el('getQuote').addEventListener('click',() => {if (sizes && !quoteLocked) track('box_size_quote_click');});
  const feedback = el('quoteForm').querySelector('.online-feedback');
  if (feedback) new MutationObserver(() => {
    quoteLocked = ['pending','success'].includes(feedback.dataset.state);
    if (!quoteLocked) calculate();
    if (feedback.dataset.state === 'success') el('getQuote').textContent = 'View sent request';
  }).observe(feedback,{attributes:true,attributeFilter:['data-state']});
  el('calculator').hidden = false;
  reset();
})();
