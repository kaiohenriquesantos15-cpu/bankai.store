/* ============================================================
   BANKAI — script.js
   ============================================================ */

let products = []; 
let cart = [];
let currentCategory = "Todos";
let pdpState = { product: null, size: null, color: null, imgIndex: 0, images: [] };

const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function getImages(product, color) {
  if (color && color.images && color.images.length) return color.images;
  if (product.images && product.images.length) return product.images;
  if (product.colors && product.colors.length) {
    for (const c of product.colors) if (c.images && c.images.length) return c.images;
  }
  return [];
}

function toast(msg) {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast success';
  el.textContent = msg;
  wrap.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2200);
}

async function carregarProdutos() {
  try {
    const resposta = await fetch('/api/produtos');
    products = await resposta.json();
    document.getElementById('totalProdutos').textContent = products.length;
    renderGrid();
  } catch (erro) {
    console.error("Erro ao carregar produtos:", erro);
    document.getElementById('grid').innerHTML = "<p style='color:#fff; text-align:center; width:100%;'>Erro ao conectar com o servidor Python. O Flask está rodando?</p>";
  }
}

function renderGrid() {
  const grid = document.getElementById('grid');
  const list = currentCategory === "Todos"
    ? products
    : products.filter(p => p.cat === currentCategory);

  if (list.length === 0) {
    grid.innerHTML = `<p style="color:#999; width:100%; text-align:center; grid-column: 1 / -1;">Nenhum produto encontrado nesta categoria.</p>`;
    return;
  }

  grid.innerHTML = list.map(p => {
    const imgs = getImages(p, p.colors && p.colors[0]);
    const img = imgs[0] ? `<img src="${imgs[0]}" alt="${p.name}" loading="lazy">` : 'IMAGEM EM BREVE';
    return `
      <article class="card" onclick="openPDP(${p.id})">
        <div class="card-img">${img}${p.cat ? `<span class="card-tag">${p.cat}</span>` : ''}</div>
        <div class="card-body">
          <div class="card-name">${p.name}</div>
          <div class="card-price">${fmt(p.price)}</div>
          <button class="card-add" onclick="event.stopPropagation();quickAdd(${p.id})">Adicionar</button>
        </div>
      </article>`;
  }).join('');
}

function selectCategory(cat) {
  currentCategory = cat;
  document.getElementById('filterCurrent').textContent = cat;
  document.querySelectorAll('.menu-cats button').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });
  renderGrid();
  toggleMenu(false);
  document.getElementById('grid').scrollIntoView({ behavior: 'smooth' });
}

function toggleMenu(force) {
  const drawer = document.getElementById('menuDrawer');
  const btn = document.getElementById('menuBtn');
  const overlay = document.getElementById('overlay');
  const open = force !== undefined ? force : !drawer.classList.contains('show');
  drawer.classList.toggle('show', open);
  btn.classList.toggle('open', open);
  overlay.classList.toggle('show', open);
}

function openPDP(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  pdpState = { product: p, size: null, color: p.colors && p.colors.length ? p.colors[0] : null, imgIndex: 0, images: [] };

  document.getElementById('pdpCat').textContent = p.cat;
  document.getElementById('pdpName').textContent = p.name;
  document.getElementById('pdpPrice').textContent = fmt(p.price);
  document.getElementById('pdpInstallment').textContent = `ou 3x de ${fmt(p.price / 3)} sem juros`;
  document.getElementById('pdpObs').innerHTML = `<strong>Sobre a peça</strong>${p.obs || ''}`;

  const sizesEl = document.getElementById('pdpSizes');
  sizesEl.innerHTML = p.sizes.map(s => `<button class="size-btn" onclick="selectSize('${s}', this)">${s}</button>`).join('');

  const colorSection = document.getElementById('pdpColorSection');
  const colorsEl = document.getElementById('pdpColors');
  const colorLabel = document.getElementById('pdpColorLabel');
  if (p.colors && p.colors.length) {
    colorSection.style.display = '';
    colorsEl.innerHTML = p.colors.map((c, i) => `<button class="color-btn ${i === 0 ? 'active' : ''}" style="--swatch:${c.hex}" onclick="selectColor(${i}, this)" title="${c.name}"></button>`).join('');
    colorLabel.textContent = p.colors[0].name;
  } else {
    colorSection.style.display = 'none';
    colorLabel.textContent = '';
  }

  updatePDPImages();
  document.getElementById('pdp').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function updatePDPImages() {
  const { product, color, imgIndex } = pdpState;
  const imgs = getImages(product, color);
  pdpState.images = imgs;

  const main = document.getElementById('pdpImg');
  if (imgs.length) {
    const i = Math.min(imgIndex, imgs.length - 1);
    main.innerHTML = `<img src="${imgs[i]}" alt="${product.name}">
      ${imgs.length > 1 ? `<button class="pdp-nav prev" onclick="event.stopPropagation();pdpNav(-1)">‹</button>
      <button class="pdp-nav next" onclick="event.stopPropagation();pdpNav(1)">›</button>` : ''}`;
  } else {
    main.textContent = 'IMAGEM EM BREVE';
  }

  const thumbs = document.getElementById('pdpThumbs');
  thumbs.innerHTML = imgs.map((src, i) => `<button class="pdp-thumb ${i === pdpState.imgIndex ? 'active' : ''}" onclick="pdpSetImg(${i})"><img src="${src}" alt=""></button>`).join('');
}

function pdpNav(dir) {
  const total = pdpState.images.length;
  if (!total) return;
  pdpState.imgIndex = (pdpState.imgIndex + dir + total) % total;
  updatePDPImages();
}
function pdpSetImg(i) { pdpState.imgIndex = i; updatePDPImages(); }

function selectSize(s, el) {
  pdpState.size = s;
  document.querySelectorAll('#pdpSizes .size-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  updateHint();
}
function selectColor(i, el) {
  pdpState.color = pdpState.product.colors[i];
  pdpState.imgIndex = 0;
  document.querySelectorAll('#pdpColors .color-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('pdpColorLabel').textContent = pdpState.color.name;
  updatePDPImages();
  updateHint();
}
function updateHint() {
  const hint = document.getElementById('pdpHint');
  const needColor = pdpState.product.colors && pdpState.product.colors.length > 0;
  if (!pdpState.size) { hint.textContent = 'Selecione um tamanho'; return; }
  if (needColor && !pdpState.color) { hint.textContent = 'Selecione uma cor'; return; }
  hint.textContent = 'Tudo pronto — pode adicionar';
}

function closePDP() {
  document.getElementById('pdp').classList.remove('show');
  document.body.style.overflow = '';
}

function quickAdd(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (!p.sizes || !p.sizes.length) return addToCart(p, 'Único', p.colors && p.colors[0], null);
  openPDP(id);
  toast('Escolha o tamanho pra adicionar');
}

function addFromPDP() {
  const { product, size, color } = pdpState;
  if (!size) { toast('Selecione um tamanho'); return; }
  const needColor = product.colors && product.colors.length > 0;
  if (needColor && !color) { toast('Selecione uma cor'); return; }
  addToCart(product, size, color, getImages(product, color)[0]);
  closePDP();
}

function addToCart(product, size, color, img) {
  const key = `${product.id}-${size}-${color ? color.name : 'X'}`;
  const existing = cart.find(i => i.key === key);
  if (existing) existing.qty++;
  else cart.push({
    key, id: product.id, name: product.name, price: product.price,
    size, color: color ? color.name : null, img, qty: 1
  });
  updateCartUI();
  toast(`${product.name} adicionado`);
  const badge = document.getElementById('cartCount');
  badge.classList.add('bump');
  setTimeout(() => badge.classList.remove('bump'), 250);
}

function updateCartUI() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const badge = document.getElementById('cartCount');
  badge.textContent = count;
  badge.classList.toggle('is-zero', count === 0);

  const items = document.getElementById('cartItems');
  if (!cart.length) {
    items.innerHTML = `<div class="empty-msg">Seu carrinho está vazio.<br>Bora escolher uma peça?</div>`;
  } else {
    items.innerHTML = cart.map(i => `
      <div class="cart-item">
        <div class="thumb">${i.img ? `<img src="${i.img}" alt="">` : ''}</div>
        <div class="info">
          <div class="name">${i.name}</div>
          <div class="meta">Tam: ${i.size}${i.color ? ` · ${i.color}` : ''}</div>
          <div class="qty-row">
            <button onclick="changeQty('${i.key}', -1)">−</button>
            <span>${i.qty}</span>
            <button onclick="changeQty('${i.key}', 1)">+</button>
            <span class="item-price">${fmt(i.price * i.qty)}</span>
          </div>
          <button class="remove-item" onclick="removeItem('${i.key}')">remover</button>
        </div>
      </div>`).join('');
  }

  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cartSubtotal').textContent = fmt(sub);
}

function changeQty(key, delta) {
  const item = cart.find(i => i.key === key);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.key !== key);
  updateCartUI();
}
function removeItem(key) {
  cart = cart.filter(i => i.key !== key);
  updateCartUI();
}

function toggleCart(open) {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('overlay');
  const show = open !== undefined ? open : !drawer.classList.contains('show');
  drawer.classList.toggle('show', show);
  overlay.classList.toggle('show', show);
}

function openAuth() {
  switchTab('cadastro'); // Abre direto na aba de cadastro
  document.getElementById('authModal').classList.add('show');
  document.getElementById('overlay').classList.add('show');
}

function switchTab(tab) {
  document.getElementById('cadastroPanel').classList.toggle('active', tab === 'cadastro');
  document.getElementById('loginPanel').classList.toggle('active', tab === 'login');
  
  const titulo = document.querySelector('#authModal h2');
  const note = document.getElementById('authNote');
  
  if (tab === 'cadastro') {
    titulo.textContent = 'Crie sua conta';
    note.textContent = 'Finalizar Compra';
  } else {
    titulo.textContent = 'Acesse sua conta';
    note.textContent = 'Bem-vindo de volta';
  }
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  
  const isCadastro = document.getElementById('cadastroPanel').classList.contains('active');
  const formPanel = isCadastro ? document.getElementById('cadastroPanel') : document.getElementById('loginPanel');
  const inputs = formPanel.querySelectorAll('input');
  
  let nome, cpf, endereco, email, senha;

  if (isCadastro) {
    nome = inputs[0].value;
    cpf = inputs[1].value;
    email = inputs[2].value;
    senha = inputs[3].value;
    endereco = inputs[4].value;
  } else {
    nome = "Cliente";
    cpf = "000";
    endereco = "Não informado";
    email = inputs[0].value;
    senha = inputs[1].value;
  }

  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const dadosPedido = {
    nome, cpf, endereco, email, senha, carrinho: cart, total: sub
  };

  try {
    const resposta = await fetch('/api/finalizar_pedido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dadosPedido)
    });
    
    const resultado = await resposta.json();

    if (resultado.sucesso) {
      closeAll();
      toast(`Pedido #${resultado.pedido_id} realizado com sucesso!`);
      cart = [];
      updateCartUI();
    } else {
      toast('Erro: ' + resultado.erro);
    }
  } catch (erro) {
    console.error(erro);
    toast('Erro de conexão com o servidor.');
  }
  
  return false;
}

function handleCheckout() {
  if (!cart.length) { toast('Seu carrinho está vazio'); return; }
  openAuth();
}

function closeAll() {
  document.getElementById('authModal').classList.remove('show');
  document.getElementById('overlay').classList.remove('show');
  document.getElementById('menuDrawer').classList.remove('show');
  document.getElementById('menuBtn').classList.remove('open');
  document.getElementById('cartDrawer').classList.remove('show');
}

/* ---------- INIT ---------- */
carregarProdutos();
updateCartUI();