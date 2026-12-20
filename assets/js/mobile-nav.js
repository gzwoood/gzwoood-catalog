(() => {
  const logo = document.querySelector('header .gw-header-logo');
  if (!logo) return;
  const row = logo.parentElement;
  const header = logo.closest('header');
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'gw-toggle';
  button.setAttribute('aria-controls', 'gw-dropdown');
  button.innerHTML = '<span></span>';
  const menu = document.createElement('div');
  menu.id = 'gw-dropdown';
  menu.setAttribute('role', 'navigation');
  menu.setAttribute('aria-label', 'Mobile navigation');
  const path = location.pathname.replace(/index\.html$/, '');
  function link(parent, text, href) {
    const item = document.createElement('a');
    item.href = href;
    item.textContent = text;
    if (path === href) item.setAttribute('aria-current', 'page');
    parent.append(item);
    return item;
  }
  function group(name) {
    const box = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = name;
    box.append(title);
    menu.append(box);
    box.addEventListener('toggle', () => {
      if (box.open) {
        menu.querySelectorAll('details').forEach(other => { if (other !== box) other.open = false; });
        menu.scrollTop = 0;
      }
    });
    return box;
  }
  link(menu, 'Home', '/');
  for (const [name, href, entries] of [
  [
    "Products",
    "/products/",
    [
      ["Custom Rigid Boxes", "/custom-rigid-boxes/"],
      [
        "Magnetic Rigid Boxes",
        "/custom-magnetic-gift-boxes/"
      ],
      [
        "Corrugated Mailer Boxes",
        "/custom-corrugated-mailer-boxes/"
      ],
      [
        "Drawer Boxes",
        "/custom-drawer-boxes/"
      ],
      [
        "Faux Book Boxes",
        "/decorative-faux-book-boxes/"
      ],
      [
        "Lid & Base Boxes",
        "/custom-lid-base-boxes/"
      ],
      [
        "MDF Packaging Boxes",
        "/custom-mdf-packaging-boxes/"
      ],
      [
        "Custom Paper Bags",
        "/custom-paper-bags/"
      ],
      ["Custom Box Inserts", "/custom-box-inserts/"],
      [
        "Other Packaging Items",
        "/other-packaging-items/"
      ]
    ]
  ],
  [
    "Industries",
    "/industries/",
    [
      [
        "Decorative Faux Book Boxes",
        "/decorative-faux-book-boxes/"
      ],
      [
        "Padel & Pickleball Packaging",
        "/padel-pickleball-packaging/"
      ],
      [
        "Gift Boxes",
        "/industries/gift-boxes/"
      ],
      [
        "Shipping Boxes",
        "/industries/shipping-boxes/"
      ],
      [
        "Jewelry, Eyewear & Watches Packaging",
        "/industries/jewelry-eyewear-watches-packaging/"
      ],
      [
        "Apparel & Accessories Packaging",
        "/industries/apparel-accessories-packaging/"
      ],
      [
        "Beauty & Health Products Packaging",
        "/industries/beauty-health-products-packaging/"
      ],
      [
        "Oil & Perfume Boxes",
        "/industries/oil-perfume-boxes/"
      ],
      [
        "Packaging Accessories",
        "/industries/packaging-accessories/"
      ],
      [
        "Food & Alcohol Packaging Boxes",
        "/industries/alcohol-packaging-boxes/"
      ]
    ]
  ]
]) {
    const box = group(name);
    link(box, 'View All ' + name, href);
    entries.forEach(([label, url]) => link(box, label, url));
  }
  const local = [...row.querySelectorAll('a[href]')].filter(a =>
    a.pathname === location.pathname && a.hash && a.hash !== '#quote' &&
    document.getElementById(a.hash.slice(1)) && !a.closest('.nav-dropdown'));
  if (local.length) {
    const box = group('On this page');
    local.forEach(a => link(box, a.textContent.trim(), a.href));
  }
  link(menu, 'Blog', '/blog/');
  link(menu, 'Factory & Production', '/#factory');
  link(menu, 'Buyer Support', '/buyer-support/');
  link(menu, 'About Us', '/about/');
  link(menu, 'Contact', '/contact/');
  link(menu, 'Get a Quote', document.getElementById('quote') ? location.pathname + '#quote' : '/contact/#quote').className = 'gw-quote';
  function openMenu(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    if (open) {
      const top = button.getBoundingClientRect().bottom + 10;
      menu.style.top = top + 'px';
      menu.scrollTop = 0;
    } else menu.querySelectorAll('details').forEach(box => box.open = false);
  }
  openMenu(false);
  row.append(button, menu);
  row.classList.add('gw-row');
  header.classList.add('gw-mobile-header');
  button.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('click', e => {
    if (!menu.hidden && !button.contains(e.target) && (!menu.contains(e.target) || e.target.closest('a'))) openMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (!menu.hidden && e.key === 'Escape') { openMenu(false); button.focus(); }
  });
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !row.contains(e.target)) openMenu(false);
  });
  window.addEventListener('scroll', () => { if (!menu.hidden) openMenu(false); }, { passive: true });
  window.addEventListener('resize', () => { if (!menu.hidden) openMenu(false); });
})();