(() => {
  const $ = (selector) => document.querySelector(selector);
  const grid = $('#product-grid');
  const filtersEl = $('#filters');
  const cartPanel = $('#cart-panel');
  const scrim = $('#scrim');
  const currencySymbols = { INR: '₹', USD: '$', GBP: '£', EUR: '€', AUD: 'A$' };
  let products = [];
  let activeCategory = 'All pieces';
  let cart = loadCart();
  const assetVersion = Date.now();
  $('#year').textContent = new Date().getFullYear();

  function loadCart() {
    try { return JSON.parse(localStorage.getItem('atelier-cart') || '[]'); } catch { return []; }
  }
  function saveCart() { localStorage.setItem('atelier-cart', JSON.stringify(cart)); }
  function money(value, currency = 'INR') {
    const symbol = currencySymbols[currency] || `${currency} `;
    return `${symbol}${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  }
  function csvRows(text) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted && c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = !quoted;
      else if (c === ',' && !quoted) { row.push(field); field = ''; }
      else if ((c === '\n' || c === '\r') && !quoted) {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); if (row.some((v) => v.trim())) rows.push(row); row = []; field = '';
      } else field += c;
    }
    row.push(field); if (row.some((v) => v.trim())) rows.push(row);
    if (!rows.length) return [];
    const headers = rows.shift().map((h) => h.trim().replace(/^\uFEFF/, '').toLowerCase());
    return rows.map((values) => Object.fromEntries(headers.map((header, i) => [header, (values[i] || '').trim()])));
  }
  function truthy(value) { return ['true', 'yes', '1', 'available', 'in stock'].includes(String(value).toLowerCase()); }
  const swatchPalette = { 'baby pink': '#e8bfce', 'dusty pink': '#ce9caf', 'hot pink': '#ee69a5', 'rose gold': '#c58b72', champagne: '#e8d2a8', peach: '#e8ae8e', coral: '#e78670', orange: '#d88a42', amber: '#c88436', red: '#bf5a62', wine: '#792f48', maroon: '#77384b', blue: '#72a8d0', 'light blue': '#91c9e8', 'sky blue': '#70b4df', navy: '#35486b', aqua: '#71c5c3', turquoise: '#55b9b0', teal: '#438f92', green: '#6f9961', 'mint green': '#9bd3b2', sage: '#9ba987', olive: '#85864f', yellow: '#e5c55d', mustard: '#c7a33e', gold: '#c8a254', silver: '#c8c9cc', white: '#f7f4ee', cream: '#f2e7d2', ivory: '#f4edda', black: '#38353b', purple: '#806298', lavender: '#b99bd0', violet: '#8760aa', plum: '#79527f', brown: '#916341', bronze: '#9c673b', copper: '#b8734a', charcoal: '#4a4650', emerald: '#32795b' };
  function swatchValue(color) {
    const name = String(color || '').trim().toLowerCase();
    const compactName = name.replace(/[\s_-]+/g, '');
    if (swatchPalette[name]) return swatchPalette[name];
    if (window.CSS?.supports('color', name)) return name;
    if (window.CSS?.supports('color', compactName)) return compactName;
    const namedShade = Object.keys(swatchPalette).sort((a, b) => b.length - a.length).find((shade) => name.includes(shade));
    if (namedShade) return swatchPalette[namedShade];
    const cssColorWord = name.split(/\s+/).find((word) => window.CSS?.supports('color', word));
    return cssColorWord || '#a79caa';
  }
  function parseColorImageMap(value) {
    const map = {};
    String(value || '').split(';').forEach((entry) => {
      const splitAt = entry.indexOf('=');
      if (splitAt < 0) return;
      const color = entry.slice(0, splitAt).trim().toLowerCase();
      const images = entry.slice(splitAt + 1).split('|').map((file) => file.trim()).filter(Boolean);
      if (color && images.length) map[color] = images;
    });
    return map;
  }
  function groupProductRows(rows) {
    const grouped = new Map();
    rows.filter((row) => row.id && row.name).forEach((row) => {
      const id = row.id.trim();
      const name = row.name.trim();
      const key = `${id.toLowerCase()}|${name.toLowerCase()}`;
      if (!grouped.has(key)) grouped.set(key, { ...row, id, name, variants: [], available: false, featured: false });
      const product = grouped.get(key);
      const sharedImages = (row.image || '').split(';').map((file) => file.trim()).filter(Boolean);
      const colorImages = parseColorImageMap(row.color_images);
      const colors = (row.colors || '').split('|').map((color) => color.trim()).filter(Boolean);
      const rowColors = colors.length ? colors : [''];
      rowColors.forEach((color) => {
        const images = colorImages[color.toLowerCase()] || sharedImages;
        const existing = product.variants.find((variant) => variant.color.toLowerCase() === color.toLowerCase());
        if (existing) {
          existing.images = [...new Set([...existing.images, ...images])];
          existing.available = existing.available || truthy(row.available);
        } else {
          product.variants.push({ color, images, price: Number(row.price) || 0, currency: row.currency || product.currency || 'INR', available: truthy(row.available) });
        }
      });
      product.available = product.available || truthy(row.available);
      product.featured = product.featured || truthy(row.featured);
      if (!product.description && row.description) product.description = row.description;
    });
    return [...grouped.values()];
  }
  function imageUrl(filename) { return filename ? `images/${encodeURIComponent(filename.split('/').pop())}?v=${assetVersion}` : ''; }
  function brandImageUrl() { return `Logo%20without%20text.png?v=${assetVersion}`; }
  document.querySelectorAll('img[src="Logo without text.png"]').forEach((img) => { img.src = brandImageUrl(); });
  const heroImage = $('#hero-product-image');
  if (heroImage) heroImage.src = imageUrl('Flora Belle 1.png');
  function productCard(p, index) {
    const card = document.createElement('article');
    card.className = `product-card ${p.available ? '' : 'sold-out'}`;
    const photo = document.createElement('div');
    photo.className = `product-photo tone-${index % 4}`;
    const variants = p.variants?.length ? p.variants : [{ color: '', images: (p.image || '').split(';').map((name) => name.trim()).filter(Boolean), price: p.price, currency: p.currency, available: p.available }];
    let selectedVariant = variants.find((variant) => variant.available) || variants[0];
    let selectedColor = selectedVariant.color || '';
    let photos = selectedVariant.images || [];
    let photoIndex = 0;
    const img = document.createElement('img'); img.alt = p.name; img.loading = 'lazy';
    img.onerror = () => { img.hidden = true; photo.classList.add('image-missing'); };
    img.onload = () => { img.hidden = false; photo.classList.remove('image-missing'); };
    photo.append(img);
    const controls = document.createElement('div'); controls.className = 'photo-controls';
    const previous = document.createElement('button'); previous.type = 'button'; previous.className = 'photo-arrow'; previous.textContent = '‹'; previous.setAttribute('aria-label', `Previous ${p.name} photo`);
    const count = document.createElement('span'); count.className = 'photo-count';
    const next = document.createElement('button'); next.type = 'button'; next.className = 'photo-arrow'; next.textContent = '›'; next.setAttribute('aria-label', `Next ${p.name} photo`);
    function showPhoto(step = 0) {
      if (!photos.length) { img.hidden = true; photo.classList.add('image-missing'); controls.style.display = 'none'; return; }
      photoIndex = (photoIndex + step + photos.length) % photos.length;
      img.src = imageUrl(photos[photoIndex]); img.alt = `${p.name}${selectedColor ? ` in ${selectedColor}` : ''} — photo ${photoIndex + 1}`;
      count.textContent = `${photoIndex + 1} / ${photos.length}`;
      controls.style.display = photos.length > 1 ? 'flex' : 'none';
      photo.classList.remove('image-missing'); img.hidden = false;
    }
    previous.addEventListener('click', () => showPhoto(-1)); next.addEventListener('click', () => showPhoto(1));
    controls.append(previous, count, next); photo.append(controls); showPhoto();
    if (!p.available) { const badge = document.createElement('span'); badge.className = 'product-badge sold-badge'; badge.textContent = 'Sold out'; photo.append(badge); }
    const info = document.createElement('div'); info.className = 'product-info';
    const top = document.createElement('div'); top.className = 'product-title-row';
    const name = document.createElement('h3'); name.textContent = p.name;
    const price = document.createElement('span'); price.className = 'product-price'; price.textContent = money(selectedVariant.price, selectedVariant.currency);
    top.append(name, price);
    const desc = document.createElement('p'); desc.className = 'product-desc'; desc.textContent = p.description || p.category;
    const actions = document.createElement('div'); actions.className = 'product-actions';
    if (variants.some((variant) => variant.color)) {
      const picker = document.createElement('div'); picker.className = 'color-picker';
      const pickerHead = document.createElement('div'); pickerHead.className = 'color-picker-head';
      const label = document.createElement('span'); label.textContent = 'Color';
      const currentColor = document.createElement('span'); currentColor.className = 'current-color'; currentColor.textContent = selectedColor;
      pickerHead.append(label, currentColor);
      const swatches = document.createElement('div'); swatches.className = 'color-swatches'; swatches.setAttribute('role', 'group'); swatches.setAttribute('aria-label', `Choose color for ${p.name}`);
      variants.filter((variant) => variant.color).forEach((variant) => {
        const option = variant.color;
        const swatch = document.createElement('button'); swatch.type = 'button'; swatch.className = 'color-swatch';
        swatch.style.setProperty('--swatch-color', swatchValue(option)); swatch.title = option; swatch.setAttribute('aria-label', `${option}${variant.available ? '' : ' — sold out'}`); swatch.setAttribute('aria-pressed', variant === selectedVariant ? 'true' : 'false'); swatch.disabled = !variant.available;
        swatch.addEventListener('click', () => {
          selectedVariant = variant; selectedColor = option; currentColor.textContent = option; price.textContent = money(variant.price, variant.currency);
          swatches.querySelectorAll('.color-swatch').forEach((button) => button.setAttribute('aria-pressed', button === swatch ? 'true' : 'false'));
          photos = variant.images || []; photoIndex = 0; showPhoto(); add.disabled = !variant.available; add.textContent = variant.available ? 'Add to bag +' : 'Unavailable';
        });
        swatches.append(swatch);
      });
      picker.append(pickerHead, swatches); actions.append(picker);
    }
    const add = document.createElement('button'); add.className = 'add-button'; add.textContent = selectedVariant.available ? 'Add to bag +' : 'Unavailable'; add.disabled = !selectedVariant.available;
    add.addEventListener('click', () => addToCart(p, selectedVariant));
    actions.append(add); info.append(top, desc, actions); card.append(photo, info);
    return card;
  }
  function renderFilters() {
    const categories = ['All pieces', ...new Set(products.map((p) => p.category).filter(Boolean))];
    filtersEl.replaceChildren();
    categories.forEach((category) => {
      const button = document.createElement('button'); button.className = `filter-chip ${category === activeCategory ? 'active' : ''}`;
      button.textContent = category; button.addEventListener('click', () => { activeCategory = category; renderFilters(); renderProducts(); }); filtersEl.append(button);
    });
  }
  function renderProducts() {
    const visible = products.filter((p) => activeCategory === 'All pieces' || p.category === activeCategory)
      .sort((a, b) => Number(b.featured) - Number(a.featured));
    grid.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement('div'); empty.className = 'empty-state';
      const mark = document.createElement('img'); mark.className = 'empty-brand-mark'; mark.src = brandImageUrl(); mark.alt = 'Shimmerelle';
      const title = document.createElement('h3'); title.textContent = 'The shelves are waiting.';
      const instruction = document.createElement('p'); instruction.innerHTML = 'Add your products to <code>products.csv</code> and they will appear here.';
      empty.append(mark, title, instruction);
      grid.append(empty); return;
    }
    visible.forEach((p, i) => grid.append(productCard(p, i)));
  }
  function addToCart(product, variant) {
    const color = variant.color || '';
    const key = `${product.id}|${color}`;
    const existing = cart.find((item) => item.key === key);
    if (existing) existing.quantity++;
    else cart.push({ key, id: product.id, name: product.name, color, price: Number(variant.price ?? product.price) || 0, currency: variant.currency || product.currency || 'INR', quantity: 1 });
    saveCart(); renderCart(); openCart();
  }
  function changeQuantity(key, amount) {
    const item = cart.find((line) => line.key === key); if (!item) return;
    item.quantity += amount; if (item.quantity <= 0) cart = cart.filter((line) => line.key !== key);
    saveCart(); renderCart();
  }
  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    $('#cart-count').textContent = count; $('#panel-count').textContent = `(${count})`;
    const items = $('#cart-items'); items.replaceChildren();
    if (!cart.length) {
      const empty = document.createElement('div'); empty.className = 'cart-empty'; empty.innerHTML = '<span>♡</span><p>Your bag is taking a little breather.</p><button class="text-link" id="shop-now">Find something lovely ↗</button>'; items.append(empty);
      $('#shop-now').addEventListener('click', closeCart);
    }
    cart.forEach((item) => {
      const row = document.createElement('div'); row.className = 'cart-item';
      const art = document.createElement('div'); art.className = 'cart-item-art';
      const mark = document.createElement('img'); mark.src = brandImageUrl(); mark.alt = 'Shimmerelle'; art.append(mark);
      const details = document.createElement('div'); details.className = 'cart-item-details';
      const title = document.createElement('h3'); title.textContent = item.name;
      const variant = document.createElement('p'); variant.textContent = item.color || 'One of a kind';
      const controls = document.createElement('div'); controls.className = 'quantity-controls';
      const minus = document.createElement('button'); minus.textContent = '−'; minus.setAttribute('aria-label', 'Remove one'); minus.onclick = () => changeQuantity(item.key, -1);
      const qty = document.createElement('span'); qty.textContent = item.quantity;
      const plus = document.createElement('button'); plus.textContent = '+'; plus.setAttribute('aria-label', 'Add one'); plus.onclick = () => changeQuantity(item.key, 1);
      controls.append(minus, qty, plus); details.append(title, variant, controls);
      const linePrice = document.createElement('strong'); linePrice.textContent = money(item.price * item.quantity, item.currency);
      row.append(art, details, linePrice); items.append(row);
    });
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const currencies = [...new Set(cart.map((item) => item.currency))];
    $('#cart-total').textContent = currencies.length <= 1 ? money(total, currencies[0] || 'INR') : 'See item prices';
    $('#whatsapp-checkout').disabled = !cart.length;
  }
  function openCart() { cartPanel.classList.add('open'); scrim.classList.add('visible'); cartPanel.setAttribute('aria-hidden', 'false'); document.body.classList.add('cart-open'); }
  function closeCart() { cartPanel.classList.remove('open'); scrim.classList.remove('visible'); cartPanel.setAttribute('aria-hidden', 'true'); document.body.classList.remove('cart-open'); }
  function checkout() {
    const phone = (window.STORE_CONFIG?.whatsappNumber || '').replace(/\D/g, '');
    if (!phone) { alert('Add your WhatsApp number in config.js before using checkout.'); return; }
    const lines = cart.map((item) => `• ${item.name}${item.color ? ` — ${item.color}` : ''} × ${item.quantity} (${money(item.price * item.quantity, item.currency)})`);
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const currencies = [...new Set(cart.map((item) => item.currency))];
    const estimate = currencies.length <= 1 ? money(total, currencies[0] || 'INR') : 'See item prices above';
    const message = `Hello! I'd love to enquire about these pieces:\n\n${lines.join('\n')}\n\nEstimated total: ${estimate}\nPlease confirm availability, delivery and the final price. Thank you!`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  }
  $('#open-cart').addEventListener('click', openCart); $('#close-cart').addEventListener('click', closeCart);
  scrim.addEventListener('click', closeCart); $('#whatsapp-checkout').addEventListener('click', checkout);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeCart(); });
  renderCart();

  async function loadCatalog() {
    const candidates = [
      new URL('products.csv', document.currentScript?.src || document.baseURI),
      new URL('products.csv', document.baseURI),
      new URL('outputs/products.csv', document.baseURI),
      new URL('../products.csv', document.baseURI)
    ];
    const urls = [...new Set(candidates.map((url) => url.href))];
    let lastError = 'File not found';
    for (const url of urls) {
      try {
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) { lastError = `HTTP ${response.status}`; continue; }
        const text = await response.text();
        const rows = csvRows(text);
        if (!rows.length) { lastError = 'CSV is empty or its header could not be read'; continue; }
        return rows;
      } catch (error) { lastError = error.message || 'Network or file access error'; }
    }
    throw new Error(`${lastError}. Tried: ${urls.join(' | ')}`);
  }
  function useCatalogRows(rows) {
    products = groupProductRows(rows);
    renderFilters(); renderProducts();
  }
  loadCatalog().then((rows) => {
    useCatalogRows(rows);
  }).catch((error) => {
    grid.replaceChildren();
    const empty = document.createElement('div'); empty.className = 'empty-state';
    const icon = document.createElement('img'); icon.className = 'empty-brand-mark'; icon.src = brandImageUrl(); icon.alt = 'Shimmerelle';
    const heading = document.createElement('h3'); heading.textContent = 'We couldn’t load the collection.';
    empty.append(icon, heading);
    if (location.protocol === 'file:') {
      const detail = document.createElement('p'); detail.textContent = 'When index.html is opened directly, your browser blocks automatic access to nearby files. Choose products.csv below to load the catalog on this computer.';
      const picker = document.createElement('input'); picker.type = 'file'; picker.accept = '.csv,text/csv'; picker.className = 'local-catalog-picker'; picker.setAttribute('aria-label', 'Choose products.csv');
      const feedback = document.createElement('p'); feedback.className = 'local-catalog-feedback';
      picker.addEventListener('change', async () => {
        const file = picker.files?.[0]; if (!file) return;
        try {
          const rows = csvRows(await file.text());
          if (!rows.length) throw new Error('This CSV has no readable header row.');
          useCatalogRows(rows);
        } catch (loadError) { feedback.textContent = loadError.message || 'Could not read that CSV file.'; }
      });
      empty.append(detail, picker, feedback);
    } else {
      const detail = document.createElement('p'); detail.textContent = `Catalog loading detail: ${error.message}`; empty.append(detail);
    }
    grid.append(empty);
  });
})();
