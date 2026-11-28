// Pipsy landing page — hand-written, dependency-free vanilla JS.
// Renders the gallery from assets/catalog.json (generated), filters, copies snippets.
const state = { query: '', category: 'all', catalog: null };

const RUST_KEYWORDS = new Set(
  'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while abstract become box do final macro override priv typeof unsized virtual yield try gen'.split(' ')
);

const PYTHON_KEYWORDS = new Set(
  'False None True and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try type while with yield _'.split(' ')
);

function rustName(name) {
  const snake = name.replaceAll('-', '_');
  return RUST_KEYWORDS.has(snake) ? `${snake}_art` : snake;
}

function pythonName(name) {
  const snake = name.replaceAll('-', '_');
  return PYTHON_KEYWORDS.has(snake) ? `${snake}_art` : snake;
}

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.remove('show'), 1800);
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast('Copy failed — your browser blocked clipboard access');
  }
}

async function copySvg(name) {
  const response = await fetch(`assets/illustrations/${name}.svg`);
  copyText(await response.text(), `Copied ${name}.svg`);
}

function cardHtml(item) {
  const name = item.name;
  const chips = item.categories.map((c) => `<span>${c}</span>`).join('');
  return `
    <article class="card" data-name="${name}">
      <div class="art"><img loading="lazy" src="assets/illustrations/${name}.svg" alt="${escapeHtml(item.title)} illustration" width="220" height="220"></div>
      <div class="body">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="cats">${chips}</div>
        <div class="actions">
          <button class="icon-btn" data-action="copy-svg" type="button"><i data-icon="copy" data-size="14"></i> Copy SVG</button>
          <button class="icon-btn" data-action="copy-html" type="button">HTML</button>
          <button class="icon-btn" data-action="copy-rust" type="button">Rust</button>
          <button class="icon-btn" data-action="copy-py" type="button">Python</button>
          <button class="icon-btn" data-action="copy-js" type="button">JS</button>
          <a class="icon-btn" href="assets/illustrations/${name}.svg" download="${name}.svg"><i data-icon="download" data-size="14"></i> SVG</a>
        </div>
      </div>
    </article>`;
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function matches(item) {
  if (state.category !== 'all' && !item.categories.includes(state.category)) return false;
  const q = state.query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.name.includes(q) ||
    item.title.toLowerCase().includes(q) ||
    item.tags.some((tag) => tag.includes(q))
  );
}

function render() {
  const items = state.catalog.illustrations.filter(matches);
  const grid = document.getElementById('grid');
  grid.innerHTML = items.map(cardHtml).join('');
  globalThis.ActixIcons?.create({ root: grid });
  document.getElementById('count').textContent =
    `${items.length} of ${state.catalog.illustrations.length} illustrations`;
}

function renderChips() {
  const counts = new Map();
  for (const item of state.catalog.illustrations) {
    for (const c of item.categories) counts.set(c, (counts.get(c) || 0) + 1);
  }
  const chips = [{ id: 'all', label: 'All', count: state.catalog.illustrations.length }];
  for (const category of state.catalog.categories) {
    if (counts.has(category.id)) {
      chips.push({ id: category.id, label: category.label, count: counts.get(category.id) });
    }
  }
  document.getElementById('chips').innerHTML = chips
    .map((chip) => `<button class="chip" type="button" data-category="${chip.id}" aria-pressed="${chip.id === state.category}">${chip.label} · ${chip.count}</button>`)
    .join('');
}

function renderSwatches() {
  document.getElementById('swatches').innerHTML = Object.entries(state.catalog.palette)
    .map(([token, hex]) => `
      <div class="swatch">
        <div class="color" style="background:${hex}"></div>
        <div class="meta"><strong>${token}</strong>${hex}</div>
      </div>`)
    .join('');
}

document.addEventListener('click', async (event) => {
  const chip = event.target.closest('.chip');
  if (chip) {
    state.category = chip.dataset.category;
    renderChips();
    render();
    return;
  }

  const copyBtn = event.target.closest('.copy-btn[data-copy-target]');
  if (copyBtn) {
    const pre = document.getElementById(copyBtn.dataset.copyTarget);
    await copyText(pre.textContent, 'Copied!');
    return;
  }

  const button = event.target.closest('.icon-btn[data-action]');
  if (!button) return;
  const card = button.closest('.card');
  const name = card.dataset.name;
  const item = state.catalog.illustrations.find((i) => i.name === name);
  switch (button.dataset.action) {
    case 'copy-svg':
      await copySvg(name);
      break;
    case 'copy-html': {
      const html = `<img src="https://cdn.jsdelivr.net/npm/@nour-yahyaouii/pipsy/illustrations/${name}.svg" alt="${item.title}" width="320" height="320">`;
      await copyText(html, `Copied <img> snippet for ${name}`);
      break;
    }
    case 'copy-rust': {
      const rust = `pipsy::art::${rustName(name)}()`;
      await copyText(rust, `Copied Rust snippet for ${name}`);
      break;
    }
    case 'copy-py': {
      const py = `pipsy.art.${pythonName(name)}()`;
      await copyText(py, `Copied Python snippet for ${name}`);
      break;
    }
    case 'copy-js': {
      const js = `import ${rustName(name)} from 'pipsy/dist/illustrations/${name}.js';`;
      await copyText(js, `Copied JS import for ${name}`);
      break;
    }
  }
});

document.getElementById('search').addEventListener('input', (event) => {
  state.query = event.target.value.toLowerCase();
  render();
});

const themeToggle = document.getElementById('theme-toggle');

function syncThemeIcon(isDark) {
  themeToggle.innerHTML = `<i data-icon="${isDark ? 'sun' : 'moon'}" data-size="18"></i>`;
  globalThis.ActixIcons?.create({ root: themeToggle });
}

themeToggle.addEventListener('click', () => {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  syncThemeIcon(next === 'dark');
  try { localStorage.setItem('pipsy-theme', next); } catch { /* private mode */ }
});
try {
  const saved = localStorage.getItem('pipsy-theme');
  if (saved === 'dark' || (saved === null && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.body.dataset.theme = 'dark';
    syncThemeIcon(true);
  }
} catch { /* private mode */ }

globalThis.ActixIcons?.create();

fetch('assets/catalog.json')
  .then((response) => response.json())
  .then((catalog) => {
    state.catalog = catalog;
    document.getElementById('hero-count').textContent = catalog.illustrations.length;
    document.getElementById('footer-count').textContent = `${catalog.illustrations.length} illustrations in v${catalog.version}.`;
    renderSwatches();
    renderChips();
    render();
  })
  .catch(() => {
    document.getElementById('count').textContent = 'Could not load the catalog — was `npm run build:site` run?';
  });
