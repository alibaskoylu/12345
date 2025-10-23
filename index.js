import { supabase } from './supabase.js';

const dynamicRoot = document.getElementById('dynamic-content');
let allData = { cats: [], prods: [] };

function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c == null) continue;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

function formatTRY(val) {
  const n = Number(val || 0);
  try { return n.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' }); }
  catch (e) { return (n + ' ₺'); }
}

// --- MODAL (popup/banner) ---
function ensureModalRoot() {
  let root = document.getElementById('product-modal-root');
  if (root) return root;
  root = document.createElement('div');
  root.id = 'product-modal-root';
  root.style.position = 'fixed';
  root.style.inset = '0';
  root.style.display = 'none';
  root.style.alignItems = 'center';
  root.style.justifyContent = 'center';
  root.style.background = 'rgba(0,0,0,.55)';
  root.style.zIndex = '9999';
  document.body.appendChild(root);
  root.addEventListener('click', (e)=>{
    if(e.target === root) closeModal();
  });
  return root;
}

function openModal(content, product) {
  const root = ensureModalRoot();
  root.innerHTML = '';
  root.style.display = 'flex';

  const card = document.createElement('div');
  card.style.width = 'min(940px, 92vw)';
  card.style.background = "#f8f8f8";
  card.style.borderRadius = '16px';
  card.style.boxShadow = '0 12px 36px rgba(0,0,0,.6)';
  card.style.overflow = 'hidden';
  card.style.maxWidth = '90vw';
  card.style.margin = '10px';
  card.style.padding = '0';
  card.style.animation = 'fadeIn 0.3s ease';
  card.style.display = 'flex';
  card.style.flexDirection = window.innerWidth < 768 ? 'column' : 'row';

  const left = document.createElement('div');
  left.style.width = '100%';
  left.style.overflow = 'hidden';

  const img = document.createElement('img');
  img.src = product.image_url || '';
  img.style.width = '100%';
  img.style.height = window.innerWidth < 768 ? '30vh' : '300px';
  img.style.objectFit = 'cover';
  img.style.borderBottom = '1px solid #ddd';
  left.appendChild(img);

  const right = document.createElement('div');
  right.style.flex = '1';
  right.style.padding = '20px';
  right.style.color = '#222';
  right.style.overflowY = 'auto';
  right.style.maxHeight = window.innerWidth < 768 ? '70vh' : 'auto';
  right.style.boxSizing = 'border-box';
  right.innerHTML = '';
  right.appendChild(content);

  const closeBtn = document.createElement('span');
  closeBtn.textContent = '✖';
  closeBtn.style.position = 'absolute';
  closeBtn.style.right = '15px';
  closeBtn.style.top = '10px';
  closeBtn.style.fontSize = '22px';
  closeBtn.style.cursor = 'pointer';
  closeBtn.style.color = '#111';
  closeBtn.addEventListener('click', closeModal);

  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  wrapper.style.width = '100%';
  wrapper.style.height = '100%';
  wrapper.style.overflow = 'auto';
  wrapper.appendChild(closeBtn);
  wrapper.appendChild(card);

  card.appendChild(left);
  card.appendChild(right);
  root.appendChild(wrapper);

  // --- Modern mobile UX adjustment ---
  if (window.innerWidth < 768) {
    root.style.alignItems = 'stretch';
    root.style.justifyContent = 'stretch';
    card.style.width = '100vw';
    card.style.height = '100vh';
    card.style.maxWidth = '100vw';
    card.style.maxHeight = '100vh';
    card.style.borderRadius = '0';
    card.style.margin = '0';
    card.style.flexDirection = 'column';
    card.style.overflowY = 'auto';
  }

  root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
}

function closeModal() {
  const root = document.getElementById('product-modal-root');
  if (root) root.style.display = 'none';
}

// --- DATA LOAD & RENDER ---
async function fetchData() {
  const { data: cats, error: errCat } = await supabase.from('categories').select('*').order('id');
  if (errCat) { console.error(errCat); alert('Kategoriler alınamadı.'); return; }

  const { data: prods, error: errProd } = await supabase.from('products')
    .select('*, categories(name)')
    .order('id');
  if (errProd) { console.error(errProd); alert('Ürünler alınamadı.'); return; }

  allData = { cats, prods };
  renderAll();
}

function renderAll() {
  const container = document.getElementById('dynamic-content') || document.body;
  container.innerHTML = '';

  for (const cat of allData.cats) {
    const catDiv = el('div', { class: 'kategori' });
    const head = el('div', { class: 'kategori-header' }, [cat.name, el('span', { class: 'ok' }, '▼')]);
    const grid = el('div', { class: 'urunler' });

    head.addEventListener('click', () => {
      grid.style.display = grid.style.display === 'none' ? 'grid' : 'none';
    });

    const filtered = allData.prods.filter(p => p.category_id === cat.id);
    if (filtered.length === 0) {
      grid.appendChild(el('div', { class: 'urun' }, ['Ürün yok']));
    } else {
      for (const p of filtered) {
        const card = el('div', {
          class: 'urun',
          onclick: () => showProduct(p)
        }, [
          el('img', { src: p.image_url || '', alt: p.name }),
          el('p', {}, p.name),
          el('p', { style: 'font-size:13px;color:#555;' }, p.subtitle || ''),
          el('p', { style: 'font-weight:600;color:#2e7d32;' }, formatTRY(p.price))
        ]);
        grid.appendChild(card);
      }
    }

    catDiv.appendChild(head);
    catDiv.appendChild(grid);
    container.appendChild(catDiv);
  }
}

function showProduct(p) {
  const content = document.createElement('div');
  content.innerHTML = `
    <h2>${p.name}</h2>
    <h4 style="color:#555;margin-top:-8px">${p.subtitle || ''}</h4>
    <p>${p.description || ''}</p>
    <div id="modalFiyat">${formatTRY(p.price)}</div>
  `;
  openModal(content, p);
}

document.addEventListener('DOMContentLoaded', fetchData);
