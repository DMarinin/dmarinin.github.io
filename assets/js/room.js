import { CASES, EXPERIENCE, TOOL_GROUPS, ZONE_META, ZONE_ORDER } from './room-data.js';
import { RoomScene } from './room-scene.js';
import { AVATAR_ACTION_LABELS } from './avatar-animation.js';

const app = document.querySelector('#app');
const sceneShell = document.querySelector('#scene-shell');
const sceneContainer = document.querySelector('#scene-canvas');
const panel = document.querySelector('#zone-panel');
const panelTitle = document.querySelector('#panel-title');
const panelKicker = document.querySelector('#panel-kicker');
const panelContent = document.querySelector('#panel-content');
const closePanelButton = document.querySelector('#close-panel');
const avatarState = document.querySelector('#avatar-state');
const srStatus = document.querySelector('#sr-status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const companies = ['Т1', 'РСХБ Интекс', 'X5 Retail Group', 'ИнфоТеКС', 'Собственные инициативы / AI'];

let scene = null;
let activeZone = null;
let currentCompany = 'all';
let lastTrigger = null;
let toastTimer = null;

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

function caseCards(company = 'all') {
  const filtered = company === 'all' ? CASES : CASES.filter((item) => item.company === company);
  if (!filtered.length) return '<p class="case-empty">В этой компании пока нет опубликованных кейсов.</p>';
  return filtered.map((item) => {
    const [metricValue, metricLabel] = item.metrics[0];
    return `
      <a class="case-card" href="${escapeHtml(item.url)}" aria-label="Открыть кейс: ${escapeHtml(item.title)}">
        <img class="case-cover" src="${escapeHtml(item.cover)}" alt="" loading="lazy" width="212" height="176" />
        <div class="case-info">
          <span class="case-company">${escapeHtml(item.company)} · прототип внутри</span>
          <h3 class="case-title">${escapeHtml(item.title)}</h3>
          <p class="case-summary">${escapeHtml(item.summary)}</p>
          <span class="case-metric"><strong>${escapeHtml(metricValue)}</strong>${escapeHtml(metricLabel)}</span>
        </div>
        <span class="case-arrow">${icon('arrow')}</span>
      </a>`;
  }).join('');
}

function casesTemplate() {
  return `
    <p class="panel-lead">14 кейсов: 13 коммерческих проектов и собственный AI-концепт. Внутри каждого — живой интерактивный прототип; цифры концепта — демонстрационные гипотезы.</p>
    <div class="panel-section">
      <div class="case-filters" role="group" aria-label="Фильтр по компаниям">
        <button class="case-filter" type="button" data-case-filter="all" aria-pressed="${currentCompany === 'all'}">Все · ${CASES.length}</button>
        ${companies.map((company) => {
          const count = CASES.filter((item) => item.company === company).length;
          return `<button class="case-filter" type="button" data-case-filter="${escapeHtml(company)}" aria-pressed="${currentCompany === company}">${escapeHtml(company)} · ${count}</button>`;
        }).join('')}
      </div>
      <div id="case-list" class="case-list">${caseCards(currentCompany)}</div>
      <p id="case-filter-status" class="visually-hidden" role="status" aria-live="polite"></p>
      <p class="panel-note">Метрики Т1 приведены по внутренней оценке. Коммерческие метрики X5 Retail Group защищены NDA. AI-концепт — личная инициатива, не официальный проект Битрикс24.</p>
    </div>`;
}

function aboutTemplate() {
  return `
    <div class="about-portrait">
      <img src="./assets/img/dmitry-marinin.webp" alt="Дмитрий Маринин" width="640" height="420" />
      <div class="about-status"><span class="status-dot"></span>Открыт к предложениям</div>
    </div>
    <p class="panel-lead">Проектирую сложные B2B-, Enterprise-, FinTech-, E-Grocery- и AI/ML-продукты. Совмещаю руководство дизайн-командой с собственным проектированием и прототипированием в коде.</p>
    <div class="metric-grid">
      <div><strong>9,5</strong><span>лет в UX/UI</span></div>
      <div><strong>4 года</strong><span>лидерства</span></div>
      <div><strong>14</strong><span>кейсов с прототипами</span></div>
    </div>
    <div class="panel-section">
      <h3 class="panel-section-title">Чем буду полезен</h3>
      <div class="fact-list">
        <div class="fact-item"><h3>Сложные продуктовые системы</h3><p>Информационная архитектура, ролевые модели, дизайн-системы и кросс-платформенные сценарии.</p></div>
        <div class="fact-item"><h3>Лидерство с hands-on подходом</h3><p>Могу защитить приоритеты перед CPO, провести Design Review и сам собрать ключевой сценарий.</p></div>
        <div class="fact-item"><h3>Проверка гипотез в коде</h3><p>HTML/CSS/JS-прототипы помогают обсуждать не картинку, а поведение будущего продукта.</p></div>
      </div>
    </div>
    <div class="panel-actions">
      <a class="button button-primary" href="./assets/docs/CV_Dmitry_Marinin_RU.pdf" download="Marinin_Dmitry_Lead_UX_UI_Designer_CV.pdf">${icon('download')}Скачать резюме</a>
      <button class="button button-glass" type="button" data-panel-zone="contacts">Связаться</button>
    </div>`;
}

function leadershipTemplate() {
  return `
    <p class="panel-lead">Вырастил дизайн-направление с 3 до 7 специалистов, сохранив собственную продуктовую работу. Строю процессы, которые ускоряют команду, а не создают дополнительную бюрократию.</p>
    <div class="metric-grid">
      <div><strong>3 → 7</strong><span>рост команды</span></div>
      <div><strong>×1,5</strong><span>скорость согласований</span></div>
      <div><strong>−30%</strong><span>доработок после разработки</span></div>
    </div>
    <div class="panel-section">
      <h3 class="panel-section-title">Управление и DesignOps</h3>
      <div class="fact-list">
        <div class="fact-item"><span class="fact-value">КОМАНДА</span><h3>Найм и развитие</h3><p>Нанял 6 дизайнеров совместно с HR, провожу 1-on-1, развиваю матрицу грейдов. Два Junior выросли до Middle за 2 года.</p></div>
        <div class="fact-item"><span class="fact-value">КАЧЕСТВО</span><h3>Design Review и аудит вёрстки</h3><p>Стандартизировал проверку решений и реализации — по внутренней оценке согласования стали в 1,5 раза быстрее, доработок стало на 30% меньше.</p></div>
        <div class="fact-item"><span class="fact-value">ПРИОРИТЕТЫ</span><h3>Дизайн подключается на Discovery</h3><p>Выстраиваю кросс-командную синхронизацию и защищаю продуктовые приоритеты перед CPO и лидами направлений.</p></div>
        <div class="fact-item"><span class="fact-value">HANDS-ON</span><h3>Сам проектирую ключевые сценарии</h3><p>Дизайн-системы, AI/ML-интерфейсы, исследования и живые прототипы остаются частью моей ежедневной работы.</p></div>
      </div>
    </div>
    <div class="panel-actions">
      <button class="button button-primary" type="button" data-panel-zone="cases">Смотреть проекты${icon('arrow')}</button>
      <button class="button button-glass" type="button" data-panel-zone="skills">Экспертиза и стек</button>
    </div>`;
}

function skillsTemplate() {
  return `
    <p class="panel-lead">Подключаюсь на этапе Discovery, исследую реальный контекст, собираю системные интерфейсы и проверяю поведение на интерактивных прототипах.</p>
    <div class="panel-section">
      <div class="fact-list">
        <div class="fact-item"><span class="fact-value">UI · AI · SYSTEMS</span><h3>Дизайн-системы и AI UX</h3><p>65+ компонентов и дизайн-токены, масштабирование паттернов на 5 систем, консоли ML/RAG-моделей, контроль дрейфа и пороги уверенности.</p></div>
        <div class="fact-item"><span class="fact-value">UX · RESEARCH</span><h3>Исследования и архитектура</h3><p>Полевые наблюдения, глубинные интервью, юзабилити-тесты «До / После», SUS, SEQ, Task Success, CJM, User Flow и приоритизация находок.</p></div>
        <div class="fact-item"><span class="fact-value">PROTOTYPING</span><h3>Живые прототипы в коде</h3><p>Собираю HTML/CSS/JS-прототипы с AI-стеком для пилотной проверки гипотез и более точной передачи в разработку.</p></div>
      </div>
    </div>
    <div class="panel-section">
      <h3 class="panel-section-title">Актуальный рабочий стек · 2026</h3>
      ${TOOL_GROUPS.map((group, groupIndex) => `
        <div class="tool-group">
          <h3>${escapeHtml(group.title)}</h3>
          <div class="tag-list">${group.tools.map((tool, toolIndex) => `<span class="tag ${groupIndex === 0 && toolIndex < 2 ? 'tag-accent' : ''}">${escapeHtml(tool)}</span>`).join('')}</div>
        </div>`).join('')}
    </div>
    <div class="panel-actions"><button class="button button-primary" type="button" data-panel-zone="cases">14 прототипов в кейсах${icon('arrow')}</button></div>`;
}

function experienceTemplate() {
  return `
    <p class="panel-lead">От Hardware UI и мобильных продуктов до руководства дизайн-направлением в крупном IT-интеграторе.</p>
    <div class="panel-section">
      <div class="timeline">
        ${EXPERIENCE.map((item) => `
          <article class="timeline-item">
            <div class="timeline-period">${escapeHtml(item.period)}</div>
            <h3>${escapeHtml(item.company)}</h3>
            <div class="timeline-role">${escapeHtml(item.role)}</div>
            <p class="timeline-text">${escapeHtml(item.text)}</p>
          </article>`).join('')}
      </div>
    </div>
    <div class="panel-section">
      <h3 class="panel-section-title">Образование и развитие</h3>
      <div class="education-card">
        <div class="eyebrow">Высшее образование · 2001</div>
        <h3>Пензенский государственный университет</h3>
        <p>Автоматизированные системы обработки информации и управления.</p>
      </div>
      <div class="education-card" style="margin-top: 9px">
        <div class="eyebrow">Повышение квалификации</div>
        <h3>Т1 · Нетология · БВШД · Skillbox</h3>
        <p>Управленческие навыки, мобильный UI, продуктовый и UX-дизайн.</p>
      </div>
      <div class="education-card" style="margin-top: 9px">
        <div class="eyebrow">Языки</div>
        <h3>Русский · Английский B1</h3>
        <p>Русский — родной. Английский — Intermediate.</p>
      </div>
      <p class="panel-note">Подробные результаты проектов и оговорки по метрикам — в соответствующих кейсах.</p>
    </div>`;
}

function contactRow(label, value, copyValue, href, external = false) {
  return `
    <div class="contact-row">
      <button class="contact-main" type="button" data-copy="${escapeHtml(copyValue)}" data-copy-label="${escapeHtml(label)}" aria-label="Скопировать ${escapeHtml(label)}: ${escapeHtml(value)}">
        <span><span class="contact-label">${escapeHtml(label)} · нажмите, чтобы скопировать</span><span class="contact-value">${escapeHtml(value)}</span></span>
        ${icon('copy')}
      </button>
      <a class="contact-direct" href="${escapeHtml(href)}" ${external ? 'target="_blank" rel="noopener noreferrer"' : ''} aria-label="Открыть ${escapeHtml(label)}" title="Открыть ${escapeHtml(label)}">${icon('external')}</a>
    </div>`;
}

function contactsTemplate() {
  return `
    <div class="contact-availability">
      <div class="eyebrow"><span class="status-dot" style="margin-right: 8px"></span>Открыт к предложениям</div>
      <h3>Lead UX/UI Designer<br />или Design Lead</h3>
      <p>Москва · гибрид / удалённо. Можно начать с короткого сообщения о продукте, команде и задаче.</p>
    </div>
    <div class="contact-list">
      ${contactRow('Telegram', '@MarininD', '@MarininD', 'https://t.me/MarininD', true)}
      ${contactRow('Email', 'dmarinin@gmail.com', 'dmarinin@gmail.com', 'mailto:dmarinin@gmail.com')}
      ${contactRow('Телефон', '+7 (964) 877-41-05', '+7 (964) 877-41-05', 'tel:+79648774105')}
    </div>
    <div class="panel-actions">
      <a class="button button-primary" href="https://t.me/MarininD" target="_blank" rel="noopener noreferrer">Написать в Telegram${icon('arrow')}</a>
      <a class="button button-glass" href="./assets/docs/CV_Dmitry_Marinin_RU.pdf" download="Marinin_Dmitry_Lead_UX_UI_Designer_CV.pdf">${icon('download')}Резюме PDF</a>
    </div>
    <p class="panel-note">Кнопка рядом с каждым контактом открывает прямое действие. Нажатие на саму карточку копирует значение.</p>`;
}

const templates = {
  cases: casesTemplate,
  about: aboutTemplate,
  leadership: leadershipTemplate,
  skills: skillsTemplate,
  experience: experienceTemplate,
  contacts: contactsTemplate,
};

function updateZoneUI(id) {
  document.querySelectorAll('.zone-dock [data-open-zone]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.openZone === id));
  });
  document.querySelectorAll('[data-hotspot]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.hotspot === id);
  });
}

function openZone(id, options = {}) {
  if (!ZONE_ORDER.includes(id)) return;
  const { focus = true, updateHash = true, trigger = null } = options;
  if (trigger) lastTrigger = trigger;
  else if (!panel.contains(document.activeElement)) lastTrigger = document.activeElement;

  activeZone = id;
  const meta = ZONE_META[id];
  panelKicker.textContent = meta.kicker;
  panelTitle.textContent = meta.title;
  panelContent.innerHTML = templates[id]();
  panelContent.scrollTop = 0;
  panel.inert = false;
  panel.removeAttribute('inert');
  panel.setAttribute('aria-hidden', 'false');
  panel.classList.add('is-open');
  app.classList.add('panel-open');
  updateZoneUI(id);
  scene?.setActiveZone(id);
  scene?.goToZone(id);
  avatarState.textContent = `маршрут: ${meta.label.toLowerCase()}`;
  document.title = `${meta.nav} — 3D-портфолио Дмитрия Маринина`;
  srStatus.textContent = `Открыт раздел: ${meta.nav}`;
  if (updateHash) {
    try { history.replaceState({ zone: id }, '', `#${id}`); } catch { /* file:// fallback */ }
  }
  if (focus) requestAnimationFrame(() => panelTitle.focus({ preventScroll: true }));
}

function closeZone(options = {}) {
  if (!activeZone) return;
  const { restoreFocus = true, updateHash = true } = options;
  activeZone = null;
  panel.classList.remove('is-open');
  panel.setAttribute('aria-hidden', 'true');
  panel.setAttribute('inert', '');
  panel.inert = true;
  app.classList.remove('panel-open');
  updateZoneUI(null);
  scene?.setActiveZone(null);
  avatarState.textContent = 'свободный обзор';
  document.title = '3D-комната — Дмитрий Маринин, Lead UX/UI Designer';
  srStatus.textContent = 'Раздел закрыт';
  if (updateHash) {
    try { history.replaceState(null, '', `${location.pathname}${location.search}`); } catch { /* file:// fallback */ }
  }
  if (restoreFocus && lastTrigger instanceof HTMLElement && lastTrigger.isConnected) {
    lastTrigger.focus({ preventScroll: true });
  }
}

function updateCaseFilter(company) {
  currentCompany = company;
  panelContent.querySelectorAll('[data-case-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.caseFilter === company));
  });
  const list = panelContent.querySelector('#case-list');
  if (list) list.innerHTML = caseCards(company);
  const count = company === 'all' ? CASES.length : CASES.filter((item) => item.company === company).length;
  const status = panelContent.querySelector('#case-filter-status');
  if (status) status.textContent = `Показано кейсов: ${count}`;
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  document.querySelector('#toast-text').textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
}

async function copyText(text, label) {
  showToast(`Копируем: ${label.toLowerCase()}…`);
  let copied = false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch { copied = false; }
  }
  if (!copied) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    textarea.remove();
  }
  if (copied) {
    document.dispatchEvent(new CustomEvent('portfolio:contact-copied', { detail: { text } }));
  }
  showToast(copied ? `${label} скопирован` : 'Не удалось скопировать — откройте прямую ссылку');
}

function handleSceneHover(id) {
  document.querySelectorAll('[data-hotspot]').forEach((button) => {
    button.classList.toggle('is-hovered', button.dataset.hotspot === id);
  });
}

function showFallback(error, reason = null) {
  console.error('3D scene could not be initialized:', error);
  document.querySelector('#scene-loader').classList.add('is-finished');
  document.querySelector('#scene-fallback').hidden = false;
  document.querySelector('#hotspots').hidden = true;
  if (reason) {
    document.querySelector('#fallback-title').textContent = reason.title;
    document.querySelector('#fallback-note').textContent = reason.note;
  }
  avatarState.textContent = 'облегчённый режим';
}

function initializeScene() {
  if (location.protocol === 'file:') {
    showFallback(new Error('ES modules are blocked on file://'), {
      title: 'Нужен локальный сервер',
      note: 'Браузер не загружает ES-модули по протоколу file://. Запустите «python -m http.server» в папке проекта и откройте http://127.0.0.1:8000/room.html. Разделы ниже работают и сейчас.',
    });
    return;
  }
  try {
    scene = new RoomScene(sceneContainer, {
      reducedMotion,
      onZone: (id) => openZone(id),
      onHover: handleSceneHover,
      onReady: () => {
        sceneShell.classList.add('scene-ready');
        document.querySelector('#scene-loader').classList.add('is-finished');
      },
      onMove: (walking) => {
        avatarState.textContent = walking && activeZone
          ? `идёт: ${ZONE_META[activeZone].label.toLowerCase()}`
          : activeZone ? ZONE_META[activeZone].label.toLowerCase() : 'свободный обзор';
      },
      onAvatarAction: (name) => {
        avatarState.textContent = AVATAR_ACTION_LABELS[name] || 'взаимодействует';
      },
    }).init();
    if (activeZone) {
      scene.setActiveZone(activeZone);
      scene.goToZone(activeZone);
    }
  } catch (error) {
    showFallback(error);
  }
}

document.addEventListener('click', (event) => {
  const zoneTrigger = event.target.closest('[data-open-zone]');
  if (zoneTrigger) {
    openZone(zoneTrigger.dataset.openZone, { trigger: zoneTrigger });
    return;
  }
  const panelZoneTrigger = event.target.closest('[data-panel-zone]');
  if (panelZoneTrigger) {
    openZone(panelZoneTrigger.dataset.panelZone, { focus: true });
    return;
  }
  const filter = event.target.closest('[data-case-filter]');
  if (filter) {
    updateCaseFilter(filter.dataset.caseFilter);
    return;
  }
  const copyButton = event.target.closest('[data-copy]');
  if (copyButton) copyText(copyButton.dataset.copy, copyButton.dataset.copyLabel || 'Контакт');
});

closePanelButton.addEventListener('click', () => closeZone());
document.querySelector('#panel-scrim').addEventListener('click', () => closeZone());
document.querySelector('#zoom-in').addEventListener('click', () => scene?.zoom(1));
document.querySelector('#zoom-out').addEventListener('click', () => scene?.zoom(-1));
document.querySelector('#reset-view').addEventListener('click', () => scene?.resetView());
document.querySelector('#avatar-action').addEventListener('click', () => scene?.playAvatarAction('wave'));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && activeZone) {
    event.preventDefault();
    closeZone();
  }
});

document.querySelectorAll('[data-hotspot]').forEach((button) => {
  button.addEventListener('mouseenter', () => scene?.setHoveredZone(button.dataset.hotspot));
  button.addEventListener('mouseleave', () => scene?.setHoveredZone(null));
  button.addEventListener('focus', () => scene?.setHoveredZone(button.dataset.hotspot));
  button.addEventListener('blur', () => scene?.setHoveredZone(null));
});

window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (ZONE_ORDER.includes(id) && id !== activeZone) openZone(id, { updateHash: false });
  else if (!id && activeZone) closeZone({ updateHash: false });
});

const initialZone = location.hash.slice(1);
if (ZONE_ORDER.includes(initialZone)) openZone(initialZone, { focus: false, updateHash: false });
requestAnimationFrame(initializeScene);

if (new URLSearchParams(location.search).has('debug')) {
  window.__ROOM_DEBUG__ = {
    getAvatarState: () => scene?.getAvatarDebugState() || null,
    playAvatarAction: (name) => scene?.playAvatarAction(name) || false,
    setAvatarView: (options) => scene?.setAvatarDebugView(options),
    blinkAvatar: () => scene?.triggerAvatarBlink() || false,
    isReady: () => Boolean(scene?.ready),
  };
}
