(function () {
  const originalViewDashboards = window.viewDashboards;
  if (typeof originalViewDashboards !== 'function' || typeof state === 'undefined') return;

  if (!state.dashLayouts) state.dashLayouts = {};
  if (!state.dashViews) state.dashViews = [];
  if (!state.dashWidgetSettings) state.dashWidgetSettings = {};
  if (!state.dashViewSeq) state.dashViewSeq = 1;
  state.dashEditMode = !!state.dashEditMode;
  state.dashUndo = state.dashUndo || null;
  state.dashEditSnapshot = state.dashEditSnapshot || null;
  state.widgetAppearanceDraft = state.widgetAppearanceDraft || null;

  let lastDefs = {};
  let dashDraggingId = null;
  let dashSizeTrigger = null;
  const originalGenerateSeriesData = window.generateSeriesData;
  const dashLiveCache = { key: null, series: null };
  let dashLiveTimer = null;

  const DASH_ICONS = {
    grip: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="4" r="1.1"/><circle cx="11" cy="4" r="1.1"/><circle cx="5" cy="8" r="1.1"/><circle cx="11" cy="8" r="1.1"/><circle cx="5" cy="12" r="1.1"/><circle cx="11" cy="12" r="1.1"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    resize: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>',
    duplicate: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    expand: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>'
  };

  const DASH_SPAN_LABELS = { 3: '1/4 · узкий', 4: '1/3', 5: '5/12', 6: '1/2', 7: '7/12', 8: '2/3', 12: 'Во всю ширину' };
  const DASH_TEMPLATES = {
    sre: {
      label: 'Дежурный SRE',
      desc: 'Все блоки, полный график и технические детали',
      settings: { tooltip: 'auto', axes: 'full', showGrid: true, thresholds: true, legend: true }
    },
    manager: {
      label: 'Руководитель',
      desc: 'KPI, график и сводная таблица, затем детали',
      settings: { tooltip: 'bottom', axes: 'compact', showGrid: false, thresholds: true, legend: true },
      order: ['kpi', 'main-chart', 'table', 'bars', 'nodes'],
      spans: { kpi: 12, 'main-chart': 12, table: 12, bars: 6, nodes: 6 }
    },
    incident: {
      label: 'Разбор инцидента',
      desc: 'Сначала график, ответы, узлы и таблица — без KPI-ленты',
      settings: { tooltip: 'right', axes: 'full', showGrid: true, thresholds: true, legend: true },
      order: ['main-chart', 'bars', 'nodes', 'table'],
      spans: { 'main-chart': 12, bars: 7, nodes: 5, table: 12 }
    }
  };

  const WIDGET_APPEARANCE_DEFAULTS = {
    title: '',
    compact: false,
    tooltip: 'auto',
    axes: 'full',
    showGrid: true,
    thresholds: true,
    legend: true
  };

  function getWidgetDisplay(widgetId) {
    const saved = ((state.dashWidgetSettings || {})[state.dashId] || {})[widgetId] || {};
    return Object.assign({}, WIDGET_APPEARANCE_DEFAULTS, saved);
  }

  function getDashDisplay(widgetId = 'main-chart') {
    return getWidgetDisplay(widgetId);
  }

  function setWidgetDisplay(widgetId, field, value) {
    const all = state.dashWidgetSettings = state.dashWidgetSettings || {};
    const current = all[state.dashId] || (all[state.dashId] = {});
    current[widgetId] = Object.assign({}, current[widgetId] || {}, { [field]: value });
    render();
  }

  function setDashDisplay(field, value) {
    setWidgetDisplay('main-chart', field, value);
  }

  function resetDashDisplay() {
    if (state.dashWidgetSettings) state.dashWidgetSettings[state.dashId] = {};
    render();
    openDashSettings();
    announceDash('Настройки отображения сброшены');
    toast('Настройки отображения сброшены');
  }

  function announceDash(message) {
    const live = document.getElementById('dashLive');
    if (!live) return;
    live.textContent = '';
    setTimeout(() => {
      const current = document.getElementById('dashLive');
      if (current) current.textContent = message;
    }, 40);
  }

  function dashWidgetTitle(id) {
    return (lastDefs[id] && lastDefs[id].title) || 'виджет';
  }

  function ensureLayout(defs) {
    const current = state.dashLayouts[state.dashId];
    let layout;
    if (Array.isArray(current)) {
      layout = current.filter(entry => defs.some(def => def.id === entry.id)).map(entry => {
        const def = defs.find(item => item.id === entry.id);
        const span = def.sizes.includes(entry.span) ? entry.span : def.span;
        const item = { id: entry.id, span };
        if (Number.isFinite(Number(entry.height)) && Number(entry.height) > 0) item.height = Math.round(Number(entry.height));
        return item;
      });
      defs.filter(def => def.id.startsWith('custom-') && !layout.some(entry => entry.id === def.id))
        .forEach(def => layout.push({ id: def.id, span: def.span }));
    } else {
      layout = defs.map(def => ({ id: def.id, span: def.span }));
    }
    state.dashLayouts[state.dashId] = layout;
    return layout;
  }

  function defaultDefsFromDom(content, cfg) {
    const kpi = content.querySelector('.grid.grid-4');
    const mainWrap = content.querySelector('#main-ts-wrap');
    const mainCard = mainWrap && mainWrap.closest('.card');
    const widgetGrid = content.querySelector('.widget-grid');
    const customEls = widgetGrid ? Array.from(widgetGrid.children) : [];
    const barsGrid = content.querySelector('.grid.grid-12');
    const barsEl = barsGrid && barsGrid.children[0];
    const nodesEl = barsGrid && barsGrid.children[1];
    const tableEl = barsGrid && barsGrid.nextElementSibling;

    if (mainCard) {
      const legacyExpand = mainCard.querySelector('[onclick*="openZoomChartModal"]');
      if (legacyExpand) legacyExpand.remove();
    }
    const mainEntry = Array.isArray(state.dashLayouts[state.dashId])
      ? state.dashLayouts[state.dashId].find(entry => entry.id === 'main-chart')
      : null;
    if (mainCard && mainEntry && Number(mainEntry.height) > 0 && Array.isArray(currentDashSeries) && currentDashSeries.length) {
      const oldSvg = mainCard.querySelector('#main-ts-svg');
      if (oldSvg) {
        const chartHeight = Math.max(220, Math.min(760, Math.round(Number(mainEntry.height) - 132)));
        oldSvg.insertAdjacentHTML('afterend', buildTimeSeriesSVG(currentDashSeries, cfg, 1200, chartHeight, 'main'));
        oldSvg.remove();
      }
    }
    customEls.forEach(el => {
      const legacyDelete = el.querySelector('[onclick^="removeWidget("]');
      if (legacyDelete) legacyDelete.remove();
    });

    [kpi, mainCard, widgetGrid, barsGrid, tableEl].filter(Boolean).forEach(el => el.remove());
    if (kpi) kpi.classList.remove('mb-3');
    if (mainCard) mainCard.classList.remove('mb-3');
    if (barsEl) barsEl.classList.remove('col-7', 'mb-3');
    if (nodesEl) nodesEl.classList.remove('col-5', 'mb-3');
    if (tableEl) tableEl.classList.remove('mb-3');
    if (mainCard && !getWidgetDisplay('main-chart').legend) {
      const legend = mainCard.querySelector('.legend-row');
      if (legend) legend.remove();
    }
    if (barsEl && !getWidgetDisplay('bars').legend) {
      const legend = barsEl.querySelector('.legend-row');
      if (legend) legend.remove();
    }
    const applyTitleOverride = (id, titleNode) => {
      const customTitle = (getWidgetDisplay(id).title || '').trim();
      if (titleNode && customTitle) titleNode.textContent = customTitle;
      return customTitle || null;
    };
    const mainTitle = mainCard ? applyTitleOverride('main-chart', mainCard.querySelector('.flex-between > div > div')) : null;
    const barsTitle = barsEl ? applyTitleOverride('bars', barsEl.firstElementChild) : null;
    const nodesTitle = nodesEl ? applyTitleOverride('nodes', nodesEl.querySelector('.flex-between strong')) : null;
    const tableTitle = tableEl ? applyTitleOverride('table', tableEl.querySelector('.flex-between strong')) : null;

    const defs = [];
    if (kpi) defs.push({ id: 'kpi', title: 'Сводные KPI', span: 12, sizes: [12], html: kpi.outerHTML });
    if (mainCard) defs.push({ id: 'main-chart', title: mainTitle || cfg.title, span: 12, sizes: [6, 8, 12], html: mainCard.outerHTML });
    state.customWidgets.forEach((widget, index) => {
      const el = customEls[index];
      if (!el) return;
      defs.push({
        id: 'custom-' + widget.id,
        title: widget.title,
        span: [3, 4, 6, 8, 12].includes(widget.dashSpan) ? widget.dashSpan : 6,
        sizes: [3, 4, 6, 8, 12],
        html: el.outerHTML
      });
    });
    if (barsEl) defs.push({ id: 'bars', title: barsTitle || (cfg.bars ? cfg.bars.title : 'Распределение ответов'), span: 7, sizes: [4, 6, 7, 12], html: barsEl.outerHTML });
    if (nodesEl) defs.push({ id: 'nodes', title: nodesTitle || cfg.nodesTitle || 'Состояние узлов', span: 5, sizes: [4, 5, 6, 12], html: nodesEl.outerHTML });
    if (tableEl) defs.push({ id: 'table', title: tableTitle || 'Сводная таблица', span: 12, sizes: [6, 12], html: tableEl.outerHTML });

    content.querySelectorAll(':scope > :not(.page-header):not(.card)').forEach(node => node.remove());
    return defs;
  }

  function widgetChromeHtml(def) {
    const title = h(def.title);
    const id = def.id;
    const editing = state.dashEditMode;
    const editLabel = def.id.startsWith('custom-') ? 'Редактировать виджет' : 'Настроить внешний вид виджета';
    const resize = editing && def.sizes.length > 1
      ? `<button type="button" class="dash-resize-handle" onpointerdown="startDashResize(event,'${id}')" onkeydown="dashResizeKey(event,'${id}')" aria-label="Изменять ширину виджета ${title}: потяните за правый край или используйте стрелки влево и вправо" title="Потяните за правый край, чтобы изменить ширину"></button>`
      : '';
    const resizeY = editing
      ? `<button type="button" class="dash-resize-handle dash-resize-y" onpointerdown="startDashResizeY(event,'${id}')" onkeydown="dashResizeKeyY(event,'${id}')" aria-label="Изменять высоту виджета ${title}: потяните за нижний край или используйте стрелки вверх и вниз" title="Потяните за нижний край, чтобы изменить высоту"></button>`
      : '';
    const expand = id === 'main-chart'
      ? `<button type="button" class="dash-widget-action dash-expand-btn" onclick="openZoomChartModal()" aria-label="Развернуть график: ${title}" title="Развернуть график">${DASH_ICONS.expand}</button>`
      : '';
    const drag = editing
      ? `<button type="button" class="dash-widget-action dash-drag-handle" draggable="true" onkeydown="dashHandleKey(event,'${id}')" ondragstart="dashDragStart(event,'${id}')" ondragend="dashDragEnd(event)" aria-label="Переместить виджет ${title}: перетащите или нажмите Alt со стрелкой" title="Перетащить · Alt + ↑/↓">${DASH_ICONS.grip}</button>`
      : '';
    const remove = editing
      ? `<button type="button" class="dash-widget-action danger" onclick="removeDashboardWidget('${id}')" aria-label="Удалить виджет ${title} с дашборда" title="Удалить с дашборда">${DASH_ICONS.trash}</button>`
      : '';
    return `${drag}
      <div class="dash-widget-actions">
        ${expand}
        <button type="button" class="dash-widget-action" onclick="openDashWidgetEditor('${id}')" aria-label="${editLabel}: ${title}" title="${editLabel}">${DASH_ICONS.edit}</button>
        ${remove}
      </div>
      ${resize}${resizeY}`;
  }

  function buildDashboardEditor(originalHtml) {
    const template = document.createElement('template');
    template.innerHTML = originalHtml;
    const content = template.content;
    const header = content.querySelector('.page-header');
    if (!header) return originalHtml;
    const cfg = getDashCtx().cfg;
    const defs = defaultDefsFromDom(content, cfg);
    const layout = ensureLayout(defs);
    const defsById = Object.fromEntries(defs.map(def => [def.id, def]));
    lastDefs = Object.fromEntries(defs.map(def => [def.id, { id: def.id, title: def.title, span: def.span, sizes: def.sizes }]));

    const actions = Array.from(header.children).pop();
    if (actions) {
      const gear = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/></svg>';
      actions.insertAdjacentHTML('beforeend',
        `<button type="button" class="btn btn-outline btn-sm dash-settings-icon-btn" onclick="openDashSettings()" aria-label="Общие настройки дашборда" title="Общие настройки дашборда">${gear}</button>
         ${state.dashEditMode
           ? `<button type="button" class="btn btn-sm btn-primary" data-dash-edit-done onclick="finishDashEditMode()">Сохранить</button>
              <button type="button" class="btn btn-sm btn-outline" data-dash-edit-cancel onclick="cancelDashEditMode()">Отменить</button>`
           : `<button type="button" class="btn btn-sm btn-outline" data-dash-edit-toggle onclick="startDashEditMode()">Редактировать</button>`}`);
    }
    const dashSelect = header.querySelector('select[aria-label="Выбор дашборда"]');
    if (dashSelect) dashSelect.setAttribute('onchange', "state.dashId=this.value; state.dashPaused=false; state.dashUndo=null; state.dashEditMode=false; state.dashEditSnapshot=null; state.widgetAppearanceDraft=null; render();");

    const gridHtml = layout.map(entry => {
      const def = defsById[entry.id];
      if (!def) return '';
      const widgetHeight = Number(entry.height) > 0 ? Math.round(Number(entry.height)) : 0;
      return `<div class="dash-widget${getWidgetDisplay(def.id).compact ? ' is-compact' : ''}${widgetHeight ? ' has-custom-height' : ''}" data-widget-id="${def.id}" style="grid-column:span ${entry.span};${widgetHeight ? `min-height:${widgetHeight}px;` : ''}" ondragover="dashDragOver(event,'${def.id}')" ondragleave="dashDragLeave(event)" ondrop="dashDrop(event,'${def.id}')">
        ${widgetChromeHtml(def)}
        <div class="dash-widget-body">${def.html}</div>
      </div>`;
    }).join('');

    const undoHtml = state.dashUndo && state.dashUndo.dashId === state.dashId
      ? `<div class="dash-undo" role="status"><span>${h(state.dashUndo.label)}</span><span class="dash-undo-actions"><button type="button" class="btn btn-sm btn-outline" onclick="undoDashRemove()">Вернуть</button><button type="button" class="btn btn-sm btn-ghost" onclick="dismissDashUndo()" aria-label="Скрыть сообщение">×</button></span></div>`
      : '';
    const emptyHtml = !layout.length
      ? `<div class="dash-empty"><strong>На дашборде нет виджетов</strong><span>Верните исходную раскладку или создайте новый виджет.</span><div class="flex-center flex-wrap" style="justify-content:center;margin-top:12px;"><button type="button" class="btn btn-sm btn-outline" onclick="resetDashLayout()">Сбросить раскладку</button><button type="button" class="btn btn-sm btn-primary" onclick="openWidgetBuilder()">+ Создать виджет</button></div></div>`
      : '';

    const rest = document.createElement('div');
    rest.appendChild(content);
    return `${rest.innerHTML}
      <div class="dash-studio ${state.dashEditMode ? 'is-editing' : ''}">
        ${undoHtml}
        ${layout.length ? `<div class="dash-grid">${gridHtml}</div>` : emptyHtml}
        <div id="dashLive" class="dash-sr" role="status" aria-live="polite"></div>
      </div>`;
  }

  function viewDashboards() {
    return buildDashboardEditor(originalViewDashboards());
  }

  function getDashLiveKey() {
    return [state.dashId, state.dashEnv, state.dashDc, state.dashRange].join('|');
  }

  function getLiveDashboardSeries() {
    const key = getDashLiveKey();
    if (!dashLiveCache.series || dashLiveCache.key !== key) {
      dashLiveCache.series = originalGenerateSeriesData();
      dashLiveCache.key = key;
    }
    return dashLiveCache.series;
  }

  function generateDashboardSeriesData() {
    if (state.route === 'dashboards' && typeof originalGenerateSeriesData === 'function') {
      return getLiveDashboardSeries();
    }
    return originalGenerateSeriesData();
  }

  function nextDashLivePoint(points, cfg, rangeMin, n) {
    const prev = points[points.length - 1];
    const step = rangeMin / Math.max(1, n - 1);
    const next = Object.assign({}, prev, {
      tMin: prev.tMin + step,
      t: minToHHMM(prev.tMin + step)
    });
    const jitter = (value, amount, min, max) => Math.max(min, Math.min(max, Math.round(Number(value) + (Math.random() - 0.5) * amount)));
    if (cfg.id === 'pay-master') {
      next.p50 = jitter(prev.p50, 8, 50, 180);
      next.p95 = jitter(prev.p95, 10, 100, 360);
      next.p99 = jitter(prev.p99, 14, 140, 470);
      next.baseLow = jitter(prev.baseLow, 5, 50, 160);
      next.baseHigh = jitter(prev.baseHigh, 8, 140, 300);
      next.r2xx = jitter(prev.r2xx, 36, 900, 2000);
      next.r4xx = jitter(prev.r4xx, 4, 10, 100);
      next.r5xx = jitter(prev.r5xx, 5, 1, 160);
    } else if (cfg.id === 'db-cluster') {
      next.pool = jitter(prev.pool, 4, 40, 99);
      next.cpu = jitter(prev.cpu, 3, 30, 99);
      next.wal = jitter(prev.wal, 3, 20, 99);
      next.baseLow = jitter(prev.baseLow, 3, 20, 80);
      next.baseHigh = jitter(prev.baseHigh, 4, 40, 95);
      const wait = Math.max(0, Math.round((next.pool - 60) / 100 * 250));
      const active = Math.round(next.pool / 100 * 500 * 0.66);
      next.connActive = active;
      next.connWait = wait;
      next.connIdle = Math.max(0, 500 - active - wait);
    } else {
      next.sbp = jitter(prev.sbp, 4, 5, 99);
      next.salary = jitter(prev.salary, 4, 5, 99);
      next.credit = jitter(prev.credit, 3, 5, 99);
      next.burnNorm = jitter(prev.burnNorm, 2, 4, 25);
      next.burnWarn = jitter(prev.burnWarn, 2, 0, 30);
      next.burnCrit = jitter(prev.burnCrit, 2, 0, 35);
    }
    return next;
  }

  function refreshDashboardLiveDom() {
    const ctx = getDashCtx();
    const cfg = ctx.cfg;
    const pts = currentDashSeries;
    if (!Array.isArray(pts) || !pts.length) return;
    const last = pts[pts.length - 1];
    const mainSvg = document.getElementById('main-ts-svg');
    if (mainSvg) {
      const parts = String(mainSvg.getAttribute('viewBox') || '0 0 1200 260').trim().split(/\s+/).map(Number);
      const chartHeight = Number.isFinite(parts[3]) && parts[3] > 0 ? parts[3] : 260;
      mainSvg.outerHTML = buildTimeSeriesSVG(pts, cfg, 1200, chartHeight, 'main');
      if (typeof bindDashboardHover === 'function') bindDashboardHover();
    }
    const kpiGrid = document.querySelector('.dash-widget[data-widget-id="kpi"] .dash-widget-body > .grid.grid-4');
    if (kpiGrid) {
      kpiGrid.innerHTML = buildDashKpis(ctx, pts, last).map(k => `<div class="card card-pad">
        <div class="text-sec" style="font-size:12px;">${k.label}</div>
        <div class="flex-between mt-2"><strong class="tnum" style="font-size:22px;${k.valueColor ? 'color:' + k.valueColor + ';' : ''}">${k.value}</strong><span class="badge ${k.badgeClass || 'badge-primary'}">${k.badge}</span></div>
      </div>`).join('');
    }
    const barSvg = document.querySelector('.dash-widget[data-widget-id="bars"] .dash-widget-body > .card > svg');
    if (barSvg && typeof buildStackedBarSVG === 'function') barSvg.outerHTML = buildStackedBarSVG(pts, cfg);
  }

  function dashLiveTick() {
    if (state.route !== 'dashboards' || state.dashPaused) return;
    if (!dashLiveCache.series || !dashLiveCache.series.length) return;
    const modal = document.getElementById('modal-overlay');
    if (modal && modal.classList.contains('open')) return;
    const ctx = getDashCtx();
    const nextPoint = nextDashLivePoint(dashLiveCache.series, ctx.cfg, ctx.rangeMin, dashLiveCache.series.length);
    dashLiveCache.series.shift();
    dashLiveCache.series.push(nextPoint);
    currentDashSeries = dashLiveCache.series;
    refreshDashboardLiveDom();
  }

  function startDashLiveLoop() {
    if (dashLiveTimer) return;
    dashLiveTimer = setInterval(() => {
      try { dashLiveTick(); } catch (error) { console.error('ZSM live dashboard update failed', error); }
    }, 2000);
  }

  function cloneDashValue(value) {
    return JSON.parse(JSON.stringify(value == null ? null : value));
  }

  function startDashEditMode() {
    if (state.dashEditMode) return;
    state.dashEditSnapshot = {
      layouts: cloneDashValue(state.dashLayouts || {}),
      widgetSettings: cloneDashValue(state.dashWidgetSettings || {}),
      customWidgets: cloneDashValue(state.customWidgets || [])
    };
    state.dashEditMode = true;
    state.dashUndo = null;
    closeDashSizeMenu();
    render();
    announceDash('Режим редактирования включён. Теперь виджеты можно перетаскивать, менять по ширине и удалять.');
  }

  function finishDashEditMode() {
    if (!state.dashEditMode) return;
    state.dashEditMode = false;
    state.dashEditSnapshot = null;
    closeDashSizeMenu();
    render();
    announceDash('Изменения дашборда сохранены');
    toast('Изменения дашборда сохранены');
  }

  function cancelDashEditMode() {
    if (!state.dashEditMode) return;
    const snapshot = state.dashEditSnapshot;
    if (snapshot) {
      state.dashLayouts = cloneDashValue(snapshot.layouts);
      state.dashWidgetSettings = cloneDashValue(snapshot.widgetSettings);
      state.customWidgets = cloneDashValue(snapshot.customWidgets);
    }
    state.dashEditMode = false;
    state.dashEditSnapshot = null;
    state.dashUndo = null;
    state.widgetAppearanceDraft = null;
    closeDashSizeMenu();
    render();
    announceDash('Изменения дашборда отменены');
    toast('Изменения дашборда отменены');
  }

  function toggleDashEditMode() {
    if (state.dashEditMode) finishDashEditMode();
    else startDashEditMode();
  }

  function openDashWidgetEditor(id) {
    if (!id.startsWith('custom-')) {
      openWidgetAppearance(id);
      return;
    }
    const widget = state.customWidgets.find(item => 'custom-' + item.id === id);
    if (!widget) return;
    const metric = getMetricCatalog().find(item => item.name === widget.metricName && item.isId === widget.isId)
      || getMetricCatalog().find(item => item.name === widget.metricName);
    if (!metric) {
      toast('Не удалось найти метрику виджета');
      return;
    }
    state.wb = {
      isId: widget.isId,
      metricKey: metric.key,
      viz: widget.viz,
      env: widget.env,
      title: '',
      warn: 0,
      crit: 0,
      compact: getWidgetDisplay(id).compact,
      editingId: widget.id
    };
    wbSyncMetric();
    state.wb.title = widget.title;
    state.wb.warn = widget.warn;
    state.wb.crit = widget.crit;
    state.lastDrawer = { type: 'wbuilder' };
    renderWidgetBuilder();
  }

  function openDashSizeMenu(event, id) {
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId] || [];
    const entry = layout.find(item => item.id === id);
    if (!def || !entry || def.sizes.length < 2) return;
    event.stopPropagation();
    const menu = document.getElementById('dash-size-menu');
    if (!menu) return;
    dashSizeTrigger = event.currentTarget;
    dashSizeTrigger.setAttribute('aria-expanded', 'true');
    menu.innerHTML = `<div class="dash-size-title">Размер виджета</div>${def.sizes.map(size => `<button type="button" class="dash-size-option ${size === entry.span ? 'is-current' : ''}" role="menuitemradio" aria-checked="${size === entry.span}" onclick="resizeDashboardWidget('${id}',${size})"><span>${DASH_SPAN_LABELS[size] || size + '/12'}</span><span aria-hidden="true">${size}/12</span></button>`).join('')}`;
    menu.hidden = false;
    const rect = event.currentTarget.getBoundingClientRect();
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    const left = Math.max(8, Math.min(window.innerWidth - mw - 8, rect.right - mw));
    const top = rect.bottom + 6 + mh > window.innerHeight - 8 ? Math.max(8, rect.top - mh - 6) : rect.bottom + 6;
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    const current = menu.querySelector('.is-current') || menu.querySelector('button');
    if (current) current.focus({ preventScroll: true });
  }

  function closeDashSizeMenu() {
    const menu = document.getElementById('dash-size-menu');
    if (menu) menu.hidden = true;
    if (dashSizeTrigger) dashSizeTrigger.setAttribute('aria-expanded', 'false');
    dashSizeTrigger = null;
  }

  function resizeDashboardWidget(id, span) {
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    if (!def || !Array.isArray(layout) || !def.sizes.includes(span)) return;
    const entry = layout.find(item => item.id === id);
    if (!entry) return;
    entry.span = span;
    closeDashSizeMenu();
    render();
    announceDash(`Размер виджета «${def.title}» изменён`);
    requestAnimationFrame(() => {
      const button = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-resize-handle`);
      if (button) button.focus({ preventScroll: true });
    });
  }

  function startDashResize(event, id) {
    if (event.button !== 0) return;
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    const widget = event.currentTarget.closest('.dash-widget');
    if (!def || !Array.isArray(layout) || !widget || def.sizes.length < 2) return;
    const entry = layout.find(item => item.id === id);
    const grid = widget.parentElement;
    if (!entry || !grid) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startSpan = entry.span;
    const columns = def.sizes.slice().sort((a, b) => a - b);
    const step = grid.getBoundingClientRect().width / 12;
    let previewSpan = startSpan;
    widget.classList.add('is-resizing');
    document.body.classList.add('dash-resizing');
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) {}

    const nearestAllowed = desired => columns.reduce((best, value) =>
      Math.abs(value - desired) < Math.abs(best - desired) ? value : best, columns[0]);
    const onMove = moveEvent => {
      const desired = startSpan + Math.round((moveEvent.clientX - startX) / step);
      const next = nearestAllowed(Math.max(1, Math.min(12, desired)));
      if (next !== previewSpan) {
        previewSpan = next;
        widget.style.gridColumn = `span ${next}`;
        widget.dataset.previewSpan = String(next);
      }
    };
    const finish = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      widget.classList.remove('is-resizing');
      document.body.classList.remove('dash-resizing');
      delete widget.dataset.previewSpan;
      if (previewSpan !== startSpan) {
        entry.span = previewSpan;
        render();
        announceDash(`Ширина виджета «${def.title}» изменена`);
        requestAnimationFrame(() => {
          const handle = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-resize-handle`);
          if (handle) handle.focus({ preventScroll: true });
        });
      } else {
        widget.style.gridColumn = `span ${startSpan}`;
      }
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  }

  function dashResizeKey(event, id) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    if (!def || !Array.isArray(layout)) return;
    const entry = layout.find(item => item.id === id);
    if (!entry) return;
    const columns = def.sizes.slice().sort((a, b) => a - b);
    const current = columns.indexOf(entry.span);
    if (current < 0) return;
    const next = current + (event.key === 'ArrowRight' ? 1 : -1);
    if (next < 0 || next >= columns.length) return;
    event.preventDefault();
    entry.span = columns[next];
    render();
    announceDash(`Ширина виджета «${def.title}» изменена`);
    requestAnimationFrame(() => {
      const handle = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-resize-handle`);
      if (handle) handle.focus({ preventScroll: true });
    });
  }

  function startDashResizeY(event, id) {
    if (event.button !== 0) return;
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    const widget = event.currentTarget.closest('.dash-widget');
    if (!def || !Array.isArray(layout) || !widget) return;
    const entry = layout.find(item => item.id === id);
    if (!entry) return;
    event.preventDefault();
    event.stopPropagation();
    const startY = event.clientY;
    const startHeight = Math.max(120, Math.round(widget.getBoundingClientRect().height));
    let previewHeight = startHeight;
    widget.classList.add('is-resizing', 'has-custom-height');
    widget.style.minHeight = `${startHeight}px`;
    document.body.classList.add('dash-resizing-y');
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) {}

    const onMove = moveEvent => {
      const next = Math.max(120, Math.min(1200, Math.round((startHeight + moveEvent.clientY - startY) / 4) * 4));
      if (next !== previewHeight) {
        previewHeight = next;
        widget.style.minHeight = `${next}px`;
        widget.dataset.previewHeight = String(next);
      }
    };
    const finish = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      widget.classList.remove('is-resizing');
      document.body.classList.remove('dash-resizing-y');
      delete widget.dataset.previewHeight;
      if (previewHeight !== startHeight) {
        entry.height = previewHeight;
        render();
        announceDash(`Высота виджета «${def.title}» изменена`);
        requestAnimationFrame(() => {
          const handle = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-resize-y`);
          if (handle) handle.focus({ preventScroll: true });
        });
      } else {
        widget.style.minHeight = entry.height ? `${entry.height}px` : '';
        if (!entry.height) widget.classList.remove('has-custom-height');
      }
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  }

  function dashResizeKeyY(event, id) {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    const widget = event.currentTarget.closest('.dash-widget');
    if (!def || !Array.isArray(layout) || !widget) return;
    const entry = layout.find(item => item.id === id);
    if (!entry) return;
    event.preventDefault();
    const current = Math.round(widget.getBoundingClientRect().height);
    const next = Math.max(120, Math.min(1200, (entry.height || current) + (event.key === 'ArrowDown' ? 24 : -24)));
    entry.height = next;
    render();
    announceDash(`Высота виджета «${def.title}» изменена`);
    requestAnimationFrame(() => {
      const handle = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-resize-y`);
      if (handle) handle.focus({ preventScroll: true });
    });
  }

  function removeDashboardWidget(id) {
    const def = lastDefs[id];
    const layout = state.dashLayouts[state.dashId];
    if (!def || !Array.isArray(layout)) return;
    const layoutIndex = layout.findIndex(item => item.id === id);
    if (layoutIndex < 0) return;
    const layoutEntry = { ...layout[layoutIndex] };
    const customIndex = id.startsWith('custom-') ? state.customWidgets.findIndex(widget => 'custom-' + widget.id === id) : -1;
    const customWidget = customIndex >= 0 ? state.customWidgets[customIndex] : null;
    state.dashLayouts[state.dashId] = layout.filter(item => item.id !== id);
    if (customIndex >= 0) state.customWidgets.splice(customIndex, 1);
    state.dashUndo = { dashId: state.dashId, id, title: def.title, label: `${customIndex >= 0 ? 'Виджет удалён' : 'Виджет скрыт'}: ${def.title}`, layoutEntry, layoutIndex, customWidget, customIndex };
    closeDashSizeMenu();
    render();
    announceDash(`Виджет «${def.title}» удалён с дашборда. Доступна отмена.`);
  }

  function undoDashRemove() {
    const undo = state.dashUndo;
    if (!undo || undo.dashId !== state.dashId) return;
    const layout = state.dashLayouts[state.dashId] || (state.dashLayouts[state.dashId] = []);
    if (!layout.some(item => item.id === undo.id)) {
      layout.splice(Math.min(undo.layoutIndex, layout.length), 0, undo.layoutEntry);
    }
    if (undo.customWidget && !state.customWidgets.some(widget => widget.id === undo.customWidget.id)) {
      state.customWidgets.splice(Math.min(undo.customIndex, state.customWidgets.length), 0, undo.customWidget);
    }
    const title = undo.title || 'виджет';
    state.dashUndo = null;
    render();
    announceDash(`Виджет «${title}» возвращён на дашборд`);
    toast('Виджет возвращён на дашборд');
  }

  function dismissDashUndo() {
    state.dashUndo = null;
    render();
  }

  function cleanupDashDrag() {
    dashDraggingId = null;
    document.querySelectorAll('.dash-widget.is-drop-target, .dash-widget.is-dragging').forEach(el => {
      el.classList.remove('is-drop-target', 'is-dragging');
    });
  }

  function dashDragStart(event, id) {
    dashDraggingId = id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      try { event.dataTransfer.setData('text/plain', id); } catch (error) {}
    }
    const widget = event.currentTarget.closest('.dash-widget');
    if (widget) widget.classList.add('is-dragging');
  }

  function dashDragOver(event, id) {
    if (!dashDraggingId || dashDraggingId === id) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.dash-widget.is-drop-target').forEach(el => {
      if (el.dataset.widgetId !== id) el.classList.remove('is-drop-target');
    });
    const widget = event.currentTarget.closest('.dash-widget');
    if (widget) widget.classList.add('is-drop-target');
  }

  function dashDragLeave(event) {
    const widget = event.currentTarget.closest('.dash-widget');
    if (widget && !widget.contains(event.relatedTarget)) widget.classList.remove('is-drop-target');
  }

  function dashDrop(event, targetId) {
    event.preventDefault();
    const sourceId = dashDraggingId;
    cleanupDashDrag();
    if (!sourceId || sourceId === targetId) return;
    const layout = state.dashLayouts[state.dashId];
    if (!Array.isArray(layout)) return;
    const from = layout.findIndex(item => item.id === sourceId);
    if (from < 0) return;
    const [entry] = layout.splice(from, 1);
    const target = layout.findIndex(item => item.id === targetId);
    if (target < 0) {
      layout.splice(from, 0, entry);
      return;
    }
    layout.splice(target + (from < target ? 1 : 0), 0, entry);
    render();
    announceDash(`Виджет «${dashWidgetTitle(sourceId)}» перемещён`);
  }

  function dashDragEnd() {
    cleanupDashDrag();
  }

  function moveDashboardWidget(id, delta) {
    const layout = state.dashLayouts[state.dashId];
    if (!Array.isArray(layout)) return;
    const from = layout.findIndex(item => item.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= layout.length) {
      toast('Виджет уже на краю раскладки');
      return;
    }
    const [entry] = layout.splice(from, 1);
    layout.splice(to, 0, entry);
    render();
    announceDash(`Виджет «${dashWidgetTitle(id)}» перемещён на позицию ${to + 1} из ${layout.length}`);
    requestAnimationFrame(() => {
      const button = document.querySelector(`.dash-widget[data-widget-id="${id}"] .dash-drag-handle`);
      if (button) button.focus({ preventScroll: true });
    });
  }

  function dashHandleKey(event, id) {
    if (!event.altKey) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveDashboardWidget(id, event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 1);
  }

  function duplicateDashboardWidget(id) {
    if (!id.startsWith('custom-')) return;
    const widget = state.customWidgets.find(item => 'custom-' + item.id === id);
    const layout = state.dashLayouts[state.dashId];
    if (!widget || !Array.isArray(layout)) return;
    const copy = { ...widget, id: 'W-' + (state.dashSeq++), title: widget.title + ' (копия)', createdAt: minToHHMM(DEMO_NOW_MIN) };
    state.customWidgets.push(copy);
    const index = layout.findIndex(item => item.id === id);
    const span = index >= 0 ? layout[index].span : 6;
    layout.splice(index + 1, 0, { id: 'custom-' + copy.id, span });
    render();
    announceDash(`Виджет «${widget.title}» продублирован`);
    toast('Виджет продублирован');
  }

  function buildDashTemplateLayout(key) {
    const tpl = DASH_TEMPLATES[key];
    if (!tpl) return null;
    const defs = Object.values(lastDefs);
    const ids = tpl.order
      ? [...tpl.order, ...defs.filter(def => def.id.startsWith('custom-')).map(def => def.id)]
      : defs.map(def => def.id);
    return ids.filter(id => lastDefs[id]).map(id => ({
      id,
      span: (tpl.spans && tpl.spans[id]) || lastDefs[id].span
    })).filter(item => lastDefs[item.id].sizes.includes(item.span));
  }

  function applyDashTemplate(key) {
    const tpl = DASH_TEMPLATES[key];
    const layout = buildDashTemplateLayout(key);
    if (!tpl || !layout) return;
    state.dashLayouts[state.dashId] = layout;
    const all = state.dashWidgetSettings = state.dashWidgetSettings || {};
    const styles = all[state.dashId] || (all[state.dashId] = {});
    styles['main-chart'] = { ...getWidgetDisplay('main-chart'), ...tpl.settings };
    state.dashUndo = null;
    render();
    openDashSettings();
    announceDash(`Применён шаблон «${tpl.label}»`);
    toast('Применён шаблон: ' + tpl.label);
  }

  function resetDashLayout() {
    delete state.dashLayouts[state.dashId];
    state.dashUndo = null;
    render();
    if (state.lastDrawer && state.lastDrawer.type === 'dashsettings') openDashSettings();
    announceDash('Раскладка дашборда сброшена');
    toast('Раскладка дашборда сброшена');
  }

  function openWidgetAppearance(id) {
    const def = lastDefs[id];
    if (!def || id.startsWith('custom-')) return;
    const style = getWidgetDisplay(id);
    state.lastDrawer = { type: 'dashwidgetsettings', widgetId: id };
    state.widgetAppearanceDraft = {
      dashId: state.dashId,
      widgetId: id,
      snapshot: cloneDashValue(style)
    };
    const option = (value, current, label) => `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`;
    const titleField = id === 'kpi' ? '' : `
      <div class="dash-field">
        <label class="dash-field-label" for="widget-title-override">Заголовок</label>
        <input class="input" id="widget-title-override" aria-label="Заголовок виджета" value="${h(style.title || '')}" placeholder="Оставить исходный" onchange="setWidgetDisplay('${id}','title',this.value)" />
      </div>`;
    const densityField = `
      <div class="dash-field${id === 'kpi' ? ' dash-field-full' : ''}">
        <label class="dash-field-label" for="widget-density">Плотность</label>
        <select class="select" id="widget-density" onchange="setWidgetDisplay('${id}','compact',this.value === 'compact')">
          ${option('standard', style.compact ? 'compact' : 'standard', 'Стандартная')}
          ${option('compact', style.compact ? 'compact' : 'standard', 'Компактная')}
        </select>
      </div>`;
    const mainFields = id === 'main-chart' ? `
      <div class="dash-field">
        <label class="dash-field-label" for="widget-tooltip-pos">Расположение подсказки</label>
        <select class="select" id="widget-tooltip-pos" onchange="setWidgetDisplay('${id}','tooltip',this.value)">
          ${option('auto', style.tooltip, 'Авто — рядом с курсором')}
          ${option('right', style.tooltip, 'Справа вверху')}
          ${option('bottom', style.tooltip, 'Снизу слева')}
          ${option('hidden', style.tooltip, 'Скрыть подсказку')}
        </select>
      </div>
      <div class="dash-field">
        <label class="dash-field-label" for="widget-axis-mode">Подписи осей</label>
        <select class="select" id="widget-axis-mode" onchange="setWidgetDisplay('${id}','axes',this.value)">
          ${option('full', style.axes, 'Полные')}
          ${option('compact', style.axes, 'Краткие')}
          ${option('hidden', style.axes, 'Скрыть подписи')}
        </select>
      </div>
      <div class="dash-field dash-field-full">
        <span class="dash-field-label">Дополнительно</span>
        <div class="dash-checks">
          <label class="dash-check"><input type="checkbox" ${style.legend ? 'checked' : ''} onchange="setWidgetDisplay('${id}','legend',this.checked)"> Легенда</label>
          <label class="dash-check"><input type="checkbox" ${style.showGrid ? 'checked' : ''} onchange="setWidgetDisplay('${id}','showGrid',this.checked)"> Сетка</label>
          <label class="dash-check"><input type="checkbox" ${style.thresholds ? 'checked' : ''} onchange="setWidgetDisplay('${id}','thresholds',this.checked)"> Пороги</label>
        </div>
      </div>` : '';
    const barLegend = id === 'bars' ? `
      <div class="dash-field dash-field-full">
        <span class="dash-field-label">Подписи категорий</span>
        <div class="dash-checks">
          <label class="dash-check"><input type="checkbox" ${style.legend ? 'checked' : ''} onchange="setWidgetDisplay('${id}','legend',this.checked)"> Легенда</label>
        </div>
      </div>` : '';
    openDrawer(`
      <div class="drawer-head">
        <div>
          <h2 style="font-size:18px;font-weight:700;">Настройка виджета</h2>
          <div class="text-sec" style="font-size:12px;margin-top:3px;">${h(def.title)} · внешний вид применяется только к этому виджету</div>
        </div>
        <button class="drawer-close" onclick="closeDrawer()" aria-label="Закрыть">${ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <div class="card card-pad">
          <strong style="font-size:13.5px;">Внешний вид</strong>
          <div class="text-sec" style="font-size:11.5px;margin:3px 0 4px;">Настройки этого виджета не меняют остальные блоки дашборда.</div>
          <div class="dash-form-grid">
            ${titleField}
            ${densityField}
            ${mainFields}${barLegend}
          </div>
        </div>
      </div>
      <div class="drawer-foot">
        <button type="button" class="btn btn-primary" onclick="commitWidgetAppearance()">Сохранить</button>
        <button type="button" class="btn btn-outline" onclick="cancelWidgetAppearance()">Отменить</button>
      </div>
    `, true);
    updateGuide();
  }

  function commitWidgetAppearance() {
    state.widgetAppearanceDraft = null;
    closeDrawer();
    announceDash('Настройки внешнего вида виджета сохранены');
    toast('Настройки внешнего вида виджета сохранены');
  }

  function cancelWidgetAppearance() {
    const draft = state.widgetAppearanceDraft;
    if (!draft) {
      closeDrawer();
      return;
    }
    const all = state.dashWidgetSettings = state.dashWidgetSettings || {};
    const map = all[draft.dashId] || (all[draft.dashId] = {});
    map[draft.widgetId] = cloneDashValue(draft.snapshot);
    state.widgetAppearanceDraft = null;
    closeDrawer();
    render();
    announceDash('Изменения внешнего вида виджета отменены');
  }

  function openDashSettings() {
    state.widgetAppearanceDraft = null;
    const views = (state.dashViews || []).filter(view => view.dashId === state.dashId);
    state.lastDrawer = { type: 'dashsettings' };
    const templateButtons = Object.entries(DASH_TEMPLATES).map(([key, tpl]) => `<button type="button" class="dash-template-btn" onclick="applyDashTemplate('${key}')"><strong>${tpl.label}</strong><span>${tpl.desc}</span></button>`).join('');
    const viewsHtml = views.length
      ? views.map(view => `<div class="dash-view-row"><span>${h(view.name)}</span><span class="flex-center" style="gap:4px;"><button type="button" class="btn btn-sm btn-outline" onclick="applyDashView('${view.id}')">Применить</button><button type="button" class="btn btn-sm btn-ghost" onclick="deleteDashView('${view.id}')" aria-label="Удалить представление ${h(view.name)}">×</button></span></div>`).join('')
      : '<div class="text-sec" style="font-size:12px;margin-top:8px;">Сохранённых представлений пока нет.</div>';
    openDrawer(`
      <div class="drawer-head">
        <div>
          <h2 style="font-size:18px;font-weight:700;">Общие настройки дашборда</h2>
          <div class="text-sec" style="font-size:12px;margin-top:3px;">Раскладка, шаблоны и сохранённые представления</div>
        </div>
        <button class="drawer-close" onclick="closeDrawer()" aria-label="Закрыть">${ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <div class="card card-pad">
          <strong style="font-size:13.5px;">Внешний вид виджетов</strong>
          <div class="text-sec" style="font-size:11.5px;margin-top:3px;">Подсказки, оси, легенда, плотность и заголовок настраиваются отдельно у каждого виджета — по иконке редактирования на нём. Здесь можно вернуть оформление всех виджетов к исходному.</div>
          <div class="mt-2"><button type="button" class="btn btn-sm btn-ghost" onclick="resetDashDisplay()">Сбросить внешний вид всех виджетов</button></div>
        </div>

        <div class="card card-pad mt-3">
          <div class="flex-between flex-wrap" style="gap:8px;"><div><strong style="font-size:13.5px;">Раскладка</strong><div class="text-sec" style="font-size:11.5px;margin-top:3px;">Шаблон меняет порядок, размеры и видимость виджетов текущего дашборда.</div></div><button type="button" class="btn btn-sm btn-ghost" onclick="resetDashLayout()">Сбросить раскладку</button></div>
          <div class="dash-template-grid" style="margin-top:10px;">${templateButtons}</div>
        </div>

        <div class="card card-pad mt-3">
          <strong style="font-size:13.5px;">Сохранённые представления</strong>
          <div class="text-sec" style="font-size:11.5px;margin-top:3px;">В представление входят фильтры, видимые серии, раскладка и внешний вид виджетов. Живут до перезагрузки демо.</div>
          <div class="flex-center flex-wrap" style="gap:8px;margin-top:10px;">
            <input class="input" id="dash-view-name" aria-label="Название представления" placeholder="Например, «Утренний обход»" style="flex:1;min-width:190px;" onkeydown="if(event.key==='Enter'){saveDashView();}" />
            <button type="button" class="btn btn-primary btn-sm" onclick="saveDashView()">Сохранить текущее</button>
          </div>
          <div class="dash-views-list">${viewsHtml}</div>
        </div>
      </div>
      <div class="drawer-foot"><button type="button" class="btn btn-primary" onclick="closeDrawer()">Готово</button></div>
    `, true);
    updateGuide();
  }

  function saveDashView() {
    const input = document.getElementById('dash-view-name');
    const name = (input ? input.value : '').trim();
    if (!name) {
      toast('Укажите название представления');
      if (input) input.focus();
      return;
    }
    state.dashViews.push({
      id: 'view-' + (state.dashViewSeq++),
      dashId: state.dashId,
      name,
      snapshot: {
        env: state.dashEnv,
        dc: state.dashDc,
        range: state.dashRange,
        seriesVisible: { ...state.dashSeriesVisible },
        layout: (state.dashLayouts[state.dashId] || []).map(item => ({ ...item })),
        appearance: cloneDashValue((state.dashWidgetSettings || {})[state.dashId] || {})
      }
    });
    render();
    openDashSettings();
    toast('Представление сохранено: ' + name);
  }

  function applyDashView(id) {
    const view = state.dashViews.find(item => item.id === id && item.dashId === state.dashId);
    if (!view) return;
    const snapshot = view.snapshot;
    state.dashEnv = snapshot.env;
    state.dashDc = snapshot.dc;
    state.dashRange = snapshot.range;
    state.dashSeriesVisible = { ...snapshot.seriesVisible };
    state.dashLayouts[state.dashId] = snapshot.layout.map(item => ({ ...item }));
    state.dashWidgetSettings[state.dashId] = snapshot.appearance
      ? cloneDashValue(snapshot.appearance)
      : (snapshot.display ? { 'main-chart': { ...snapshot.display } } : {});
    state.dashUndo = null;
    state.dashEditMode = false;
    state.dashEditSnapshot = null;
    state.widgetAppearanceDraft = null;
    closeDrawer();
    render();
    toast('Применено представление: ' + view.name);
  }

  function deleteDashView(id) {
    state.dashViews = state.dashViews.filter(item => item.id !== id);
    render();
    openDashSettings();
    toast('Представление удалено');
  }

  function duplicateWidgetFromBuilder(id) {
    state.wb = null;
    closeDrawer();
    duplicateDashboardWidget('custom-' + id);
  }

  const dashSizeMenu = document.createElement('div');
  dashSizeMenu.id = 'dash-size-menu';
  dashSizeMenu.className = 'dash-size-menu';
  dashSizeMenu.setAttribute('role', 'group');
  dashSizeMenu.setAttribute('aria-label', 'Размер виджета');
  dashSizeMenu.hidden = true;
  document.body.appendChild(dashSizeMenu);

  document.addEventListener('click', event => {
    const menu = document.getElementById('dash-size-menu');
    if (!menu || menu.hidden) return;
    if (menu.contains(event.target) || event.target.closest('.dash-tool-resize')) return;
    closeDashSizeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDashSizeMenu();
  });

  window.getDashDisplay = getDashDisplay;
  window.viewDashboards = viewDashboards;
  window.removeWidget = function (id) { removeDashboardWidget('custom-' + id); };
  window.startDashEditMode = startDashEditMode;
  window.finishDashEditMode = finishDashEditMode;
  window.cancelDashEditMode = cancelDashEditMode;
  window.toggleDashEditMode = toggleDashEditMode;
  window.openDashWidgetEditor = openDashWidgetEditor;
  window.openWidgetAppearance = openWidgetAppearance;
  window.commitWidgetAppearance = commitWidgetAppearance;
  window.cancelWidgetAppearance = cancelWidgetAppearance;
  window.setWidgetDisplay = setWidgetDisplay;
  window.getWidgetDisplay = getWidgetDisplay;
  window.openDashSizeMenu = openDashSizeMenu;
  window.closeDashSizeMenu = closeDashSizeMenu;
  window.resizeDashboardWidget = resizeDashboardWidget;
  window.removeDashboardWidget = removeDashboardWidget;
  window.undoDashRemove = undoDashRemove;
  window.dismissDashUndo = dismissDashUndo;
  window.dashDragStart = dashDragStart;
  window.dashDragOver = dashDragOver;
  window.dashDragLeave = dashDragLeave;
  window.dashDrop = dashDrop;
  window.dashDragEnd = dashDragEnd;
  window.dashHandleKey = dashHandleKey;
  window.startDashResize = startDashResize;
  window.dashResizeKey = dashResizeKey;
  window.startDashResizeY = startDashResizeY;
  window.dashResizeKeyY = dashResizeKeyY;
  window.duplicateDashboardWidget = duplicateDashboardWidget;
  window.duplicateWidgetFromBuilder = duplicateWidgetFromBuilder;
  window.applyDashTemplate = applyDashTemplate;
  window.resetDashLayout = resetDashLayout;
  window.setDashDisplay = setDashDisplay;
  window.resetDashDisplay = resetDashDisplay;
  window.openDashSettings = openDashSettings;
  window.saveDashView = saveDashView;
  window.applyDashView = applyDashView;
  window.deleteDashView = deleteDashView;
  window.getDashLiveSeries = getLiveDashboardSeries;
  window.dashLiveTick = dashLiveTick;
  if (typeof originalGenerateSeriesData === 'function') {
    window.generateSeriesData = generateDashboardSeriesData;
  }
  startDashLiveLoop();

  if (state.route === 'dashboards') {
    try { render(); } catch (error) { console.error('ZSM dashboard editor initialization failed', error); }
  }
})();
