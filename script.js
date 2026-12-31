
const siteLoader = document.querySelector('[data-site-loader]');
const hideSiteLoader = () => {
  if (!siteLoader) return;
  siteLoader.classList.add('is-hidden');
  window.setTimeout(() => siteLoader.remove(), 320);
};

// Заставка: ~0,7 с показа + 0,3 с исчезновения = 1 с, на каждой странице
window.addEventListener('load', () => {
  window.setTimeout(hideSiteLoader, Math.max(0, 700 - performance.now()));
});
window.setTimeout(hideSiteLoader, 2500);
const nav = document.querySelector('[data-nav]');
const toast = document.querySelector('.toast');

const setNavState = () => {
  nav?.classList.toggle('is-scrolled', window.scrollY > 24);
};

window.addEventListener('scroll', setNavState, { passive: true });
setNavState();

const navToggle = document.querySelector('[data-nav-toggle]');
const setMenuOpen = (open) => {
  nav?.classList.toggle('is-open', open);
  navToggle?.setAttribute('aria-expanded', String(open));
  navToggle?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
};
navToggle?.addEventListener('click', () => setMenuOpen(!nav.classList.contains('is-open')));
nav?.querySelectorAll('.main-nav a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenuOpen(false);
});

// Копирование IP: всегда через окно выбора «Из России / Из других стран»
const SERVER_IPS = [
  { ip: 'play.mineream.ru', title: 'Из России', note: 'Основной адрес' },
  { ip: 'eu.mineream.ru', title: 'Из других стран', note: 'Если основной не пускает' },
  { ip: 'mineream.joinserver.xyz', title: 'Из других стран', note: 'Альтернативный адрес' },
];
const copyText = async (value) => {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch (error) {
    const area = document.createElement('textarea');
    area.value = value;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
};

let ipModal = null;
const closeIpModal = () => { if (ipModal) ipModal.hidden = true; };
const openIpModal = () => {
  if (!ipModal) {
    ipModal = document.createElement('div');
    ipModal.className = 'ip-modal';
    ipModal.hidden = true;
    ipModal.innerHTML = `
      <div class="ip-modal-card" role="dialog" aria-modal="true" aria-labelledby="ip-modal-title">
        <button class="ip-modal-close" type="button" aria-label="Закрыть">×</button>
        <h3 id="ip-modal-title">Откуда ты играешь?</h3>
        <p>Нажми на адрес, он скопируется.</p>
        <div class="ip-modal-list"></div>
      </div>`;
    const list = ipModal.querySelector('.ip-modal-list');
    SERVER_IPS.forEach(({ ip, title, note }) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'ip-option';
      option.innerHTML = `<span class="ip-option-title"></span><strong></strong><small></small>`;
      option.querySelector('.ip-option-title').textContent = title;
      option.querySelector('strong').textContent = ip;
      option.querySelector('small').textContent = note;
      option.addEventListener('click', async () => {
        const ok = await copyText(ip);
        option.querySelector('small').textContent = ok ? 'Скопировано ✓' : 'Скопируй вручную';
        option.classList.toggle('is-copied', ok);
        if (ok) window.setTimeout(() => {
          closeIpModal();
          option.querySelector('small').textContent = note;
          option.classList.remove('is-copied');
        }, 900);
      });
      list.append(option);
    });
    ipModal.addEventListener('click', (event) => {
      if (event.target === ipModal || event.target.closest('.ip-modal-close')) closeIpModal();
    });
    document.body.append(ipModal);
  }
  ipModal.hidden = false;
  ipModal.querySelector('.ip-option')?.focus();
};
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeIpModal();
});

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    const value = button.getAttribute('data-copy');
    if (SERVER_IPS.some((item) => item.ip === value)) {
      openIpModal();
      return;
    }
    if (await copyText(value) && toast) {
      toast.hidden = false;
      window.clearTimeout(window.__toastTimer);
      window.__toastTimer = window.setTimeout(() => { toast.hidden = true; }, 1800);
    }
  });
});

const lightbox = document.querySelector('[data-lightbox]');
const lightboxImage = document.querySelector('[data-lightbox-image]');
const lightboxCaption = document.querySelector('[data-lightbox-caption]');
const lightboxClose = document.querySelector('[data-lightbox-close]');

const closeLightbox = () => {
  if (!lightbox) return;
  lightbox.hidden = true;
};

document.querySelectorAll('[data-lightbox-src]').forEach((button) => {
  button.addEventListener('click', () => {
    if (!lightbox || !lightboxImage || !lightboxCaption) return;
    const src = button.getAttribute('data-lightbox-src');
    const title = button.getAttribute('data-lightbox-title') || button.querySelector('img')?.alt || '';
    lightboxImage.src = src;
    lightboxImage.alt = title;
    lightboxCaption.textContent = title;
    lightbox.hidden = false;
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeLightbox();
});

const serverStatus = document.querySelector('[data-server-status]');
const serverStatusText = document.querySelector('[data-server-status-text]');
const onlineDot = document.querySelector('[data-online-dot]');
const onlineCount = document.querySelector('[data-online-count]');

const renderServerStatus = (state, text, players) => {
  onlineDot?.classList.toggle('is-online', state === 'is-online');
  if (onlineCount) onlineCount.textContent = state === 'is-online' ? `${players} онлайн` : '';
  if (!serverStatus || !serverStatusText) return;
  serverStatus.classList.remove('is-checking', 'is-online', 'is-offline');
  serverStatus.classList.add(state);
  serverStatusText.textContent = text;
};

const loadServerStatus = async () => {
  if (!serverStatus && !onlineDot) return;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6500);

  try {
    const response = await fetch('https://api.mcsrvstat.us/3/play.mineream.ru', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('status request failed');

    const data = await response.json();
    const onlinePlayers = Number.isFinite(Number(data.players?.online)) ? Number(data.players.online) : 0;
    const maxPlayers = Number.isFinite(Number(data.players?.max)) ? Number(data.players.max) : 99;

    if (data.online) {
      renderServerStatus('is-online', `Онлайн: ${onlinePlayers} / ${maxPlayers}`, onlinePlayers);
    } else {
      renderServerStatus('is-offline', 'Сервер офлайн');
    }
  } catch (error) {
    renderServerStatus('is-checking', 'Статус недоступен');
  } finally {
    window.clearTimeout(timeout);
  }
};

loadServerStatus();

const scrollTopButton = document.querySelector('[data-scroll-top]');
const updateScrollTopButton = () => {
  if (!scrollTopButton) return;
  scrollTopButton.hidden = window.scrollY < 520;
};

window.addEventListener('scroll', updateScrollTopButton, { passive: true });
updateScrollTopButton();

scrollTopButton?.addEventListener('click', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
});

// Brewery filters
(() => {
  const cards = Array.from(document.querySelectorAll("[data-recipe-card]"));
  const search = document.querySelector("[data-brewery-search]");
  const clear = document.querySelector("[data-brewery-clear]");
  const status = document.querySelector("[data-brewery-status]");
  const empty = document.querySelector("[data-brewery-empty]");
  const filters = Array.from(document.querySelectorAll("[data-brewery-filter]"));

  if (!cards.length || !search || !status) return;

  let activeCategory = "all";

  const update = () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;

    cards.forEach((card) => {
      const category = card.dataset.category || "";
      const text = card.dataset.search || "";
      const categoryMatch = activeCategory === "all" || category === activeCategory;
      const searchMatch = !query || text.includes(query);
      const show = categoryMatch && searchMatch;
      card.hidden = !show;
      if (show) visible += 1;
    });

    status.textContent = query || activeCategory !== "all"
      ? `Найдено рецептов: ${visible}.`
      : "Показаны все рецепты.";

    if (clear) clear.hidden = !query && activeCategory === "all";
    if (empty) empty.hidden = visible !== 0;
  };

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.breweryFilter || "all";
      filters.forEach((item) => item.classList.toggle("is-active", item === button));
      update();
    });
  });

  search.addEventListener("input", update);
  clear?.addEventListener("click", () => {
    search.value = "";
    activeCategory = "all";
    filters.forEach((item) => item.classList.toggle("is-active", item.dataset.breweryFilter === "all"));
    update();
    search.focus();
  });
})();

// Окно «Как скрафтить» в гайдах: берёт скрытый крафт из карточки
let craftModal = null;
const closeCraftModal = () => { if (craftModal) craftModal.hidden = true; };
document.querySelectorAll('.craft-open').forEach((button) => {
  button.addEventListener('click', () => {
    const source = button.nextElementSibling;
    if (!source || !source.classList.contains('craft-source')) return;
    if (!craftModal) {
      craftModal = document.createElement('div');
      craftModal.className = 'ip-modal craft-modal';
      craftModal.hidden = true;
      craftModal.innerHTML = `
        <div class="ip-modal-card craft-modal-card" role="dialog" aria-modal="true" aria-labelledby="craft-modal-title">
          <button class="ip-modal-close" type="button" aria-label="Закрыть">×</button>
          <span class="craft-modal-label">Крафт на верстаке</span>
          <h3 id="craft-modal-title"></h3>
          <div class="craft-modal-body"></div>
        </div>`;
      craftModal.addEventListener('click', (event) => {
        if (event.target === craftModal || event.target.closest('.ip-modal-close')) closeCraftModal();
      });
      document.body.append(craftModal);
    }
    craftModal.querySelector('h3').textContent = button.dataset.craftTitle || 'Крафт';
    const body = craftModal.querySelector('.craft-modal-body');
    body.innerHTML = source.innerHTML;
    craftModal.querySelector('.craft-modal-label').textContent = button.dataset.craftLabel || 'Крафт на верстаке';
    const slot = (spec) => {
      const span = document.createElement('span');
      if (spec) {
        const [src, name] = spec.split('|');
        const img = document.createElement('img');
        img.src = src;
        img.alt = name;
        span.append(img);
      }
      return span;
    };
    // Сетка по шаблону: data-pattern="MMM,MSM, S ", буква M берётся из data-m, S — палка
    body.querySelectorAll('.craft-grid[data-pattern]').forEach((grid) => {
      const keys = { S: 'assets/craft/stick.webp|Палка' };
      Object.entries(grid.dataset).forEach(([key, value]) => { if (key.length === 1) keys[key.toUpperCase()] = value; });
      grid.dataset.pattern.split(',').join('').split('').forEach((ch) => grid.append(slot(keys[ch])));
    });
    // Плавильня: четыре слоя 3×3 (C — крест, K — углы, W — стены, F — костёр)
    const SMELTERY_LAYERS = [
      ['1 · низ', 'KCK,CCC,KCK'],
      ['2 · костёр', 'W W, F ,W W'],
      ['3', 'WWW,W W,WWW'],
      ['4 · верх', ' W ,W W, W '],
    ];
    body.querySelectorAll('.smeltery').forEach((figure) => {
      const keys = { C: figure.dataset.c, K: figure.dataset.k, W: figure.dataset.w, F: 'assets/craft/campfire.webp|Костёр' };
      const holder = figure.querySelector('.smeltery-layers');
      SMELTERY_LAYERS.forEach(([title, pattern]) => {
        const layer = document.createElement('div');
        layer.className = 'smeltery-layer';
        const grid = document.createElement('div');
        grid.className = 'craft-grid';
        pattern.split(',').join('').split('').forEach((ch) => grid.append(slot(keys[ch])));
        const label = document.createElement('small');
        label.textContent = `Слой ${title}`;
        layer.append(grid, label);
        holder.append(layer);
      });
    });
    // Вкладки вариантов (молоты, плавильни)
    body.querySelectorAll('.craft-variants').forEach((box) => {
      const variants = [...box.querySelectorAll('.craft-variant')];
      const tabs = document.createElement('div');
      tabs.className = 'craft-tabs';
      const show = (index) => {
        variants.forEach((variant, i) => { variant.hidden = i !== index; });
        [...tabs.children].forEach((tab, i) => tab.classList.toggle('is-active', i === index));
      };
      variants.forEach((variant, i) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'craft-tab';
        tab.dataset.name = variant.dataset.tab;
        tab.setAttribute('aria-label', variant.dataset.tab);
        const icon = document.createElement('img');
        icon.src = variant.dataset.icon;
        icon.alt = '';
        tab.append(icon);
        tab.addEventListener('click', () => show(i));
        tabs.append(tab);
      });
      box.before(tabs);
      show(0);
    });
    // Подсказка с названием предмета при наведении (своя, вместо серого title)
    body.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
      img.removeAttribute('title');
      if (img.alt) img.parentElement.dataset.name = img.alt;
    });
    // Подпись (Шашки, Шахматы…) ставим прямо под готовым предметом
    body.querySelectorAll('figure').forEach((figure) => {
      const caption = figure.querySelector('figcaption');
      const result = figure.querySelector('.craft-result');
      if (!caption || !result) return;
      const out = document.createElement('div');
      out.className = 'craft-out';
      result.before(out);
      out.append(result, caption);
    });
    craftModal.hidden = false;
    craftModal.querySelector('.ip-modal-close').focus();
  });
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeCraftModal();
});