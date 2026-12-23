(function () {
  'use strict';

  // Кнопочные фильтры и переключатели: role="group" + aria-pressed.
  // Соседние классы active / card-surface уже используются страницами как
  // визуальное состояние выбранного элемента, поэтому не дублируем логику.
  function syncToggleGroup(group) {
    var buttons = Array.prototype.slice.call(group.children).filter(function (el) {
      return el.tagName === 'BUTTON';
    });
    buttons.forEach(function (button) {
      var pressed = button.classList.contains('active') || button.classList.contains('card-surface');
      button.setAttribute('aria-pressed', String(pressed));
    });
  }

  function initToggleGroups() {
    document.querySelectorAll('[data-toggle-group]').forEach(function (group) {
      if (group.dataset.toggleGroupReady === 'true') return;
      group.dataset.toggleGroupReady = 'true';
      syncToggleGroup(group);
      group.addEventListener('click', function (event) {
        if (!event.target.closest('button')) return;
        syncToggleGroup(group);
      });
    });
  }

  // Настоящие вкладки (role="tab"): roving tabindex и клавиатура Arrow/Home/End.
  // aria-selected по-прежнему обновляет обработчик конкретной страницы.
  function initTabs() {
    document.querySelectorAll('[data-a11y-tabs]').forEach(function (tablist) {
      if (tablist.dataset.a11yTabsReady === 'true') return;
      tablist.dataset.a11yTabsReady = 'true';
      var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
      if (!tabs.length) return;
      var panelId = tablist.dataset.a11yPanel;
      var panel = panelId ? document.getElementById(panelId) : null;

      tabs.forEach(function (tab, index) {
        if (!tab.id) tab.id = (tablist.id || 'a11y-tabs') + '-tab-' + (index + 1);
        if (panelId) tab.setAttribute('aria-controls', panelId);
      });
      if (panel) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('tabindex', '0');
      }

      function syncTabs() {
        var selected = null;
        tabs.forEach(function (tab) {
          var active = tab.getAttribute('aria-selected') === 'true';
          tab.tabIndex = active ? 0 : -1;
          if (active) selected = tab;
        });
        if (panel && selected) panel.setAttribute('aria-labelledby', selected.id);
      }

      tablist.addEventListener('click', function (event) {
        if (event.target.closest('[role="tab"]')) syncTabs();
      });
      tablist.addEventListener('keydown', function (event) {
        var current = event.target.closest('[role="tab"]');
        if (!current) return;
        var currentIndex = tabs.indexOf(current);
        var nextIndex = currentIndex;
        if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
      });
      syncTabs();
    });
  }

  // Широкие таблицы: сохраняем нативный горизонтальный скролл, но делаем
  // регион доступным с клавиатуры, показываем подсказку и край-затемнение
  // только когда таблица действительно не помещается в контейнер.
  function initTableScrollRegions() {
    document.querySelectorAll('[data-table-scroll]').forEach(function (region) {
      if (region.dataset.tableScrollReady === 'true') return;
      region.dataset.tableScrollReady = 'true';
      var hint = region.previousElementSibling;
      if (!hint || !hint.matches('[data-table-scroll-hint]')) hint = null;

      function syncScrollState() {
        var max = region.scrollWidth - region.clientWidth;
        var canScroll = max > 2;
        var atLeft = region.scrollLeft <= 2;
        var atRight = region.scrollLeft >= max - 2;
        region.dataset.canScrollLeft = String(canScroll && !atLeft);
        region.dataset.canScrollRight = String(canScroll && !atRight);
        if (hint) hint.hidden = !canScroll;
      }

      region.addEventListener('scroll', syncScrollState, { passive: true });
      window.addEventListener('resize', syncScrollState);
      if (window.ResizeObserver) {
        var resizeObserver = new ResizeObserver(syncScrollState);
        resizeObserver.observe(region);
        var table = region.querySelector('table');
        if (table) resizeObserver.observe(table);
      }
      syncScrollState();
      // Пересчитываем после загрузки шрифтов: они меняют ширину колонок.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncScrollState);
      }
      window.addEventListener('load', syncScrollState, { once: true });
    });
  }

  function initAccessibleControls() {
    initToggleGroups();
    initTabs();
    initTableScrollRegions();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAccessibleControls);
  } else {
    initAccessibleControls();
  }
})();
