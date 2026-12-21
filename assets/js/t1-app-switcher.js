(function () {
  var BUTTONS = ['#app-switcher-btn', '.app-switcher-btn', '#appSwitcherBtn', '#btnAppSwitcher', '.app-grid-btn'];
  var DEMOS = [
    { file: 'zsm-demo.html', name: 'Зонтичный мониторинг', note: 'Мониторинг, сценарии, дашборды' },
    { file: 'capacity-demo.html', name: 'Мощности', note: 'Планы мощностей ИС' },
    { file: 'watchman-demo.html', name: 'Вочман', note: 'Process Mining и граф процесса' },
    { file: 'transactions-demo.html', name: 'Транзакции', note: 'Сквозная трассировка транзакций' },
    { file: 'ai-support-demo.html', name: 'ИИ-поддержка', note: 'Модули подбора решений' },
    { file: 'sputnik-demo.html', name: 'Спутник', note: 'Единая платформа и ассистент' }
  ];
  var X_CENTER = 26;
  var Y_CENTER = 28;

  var btn = null;
  for (var i = 0; i < BUTTONS.length && !btn; i++) btn = document.querySelector(BUTTONS[i]);
  if (!btn) return;

  btn.removeAttribute('onclick');
  var fresh = btn.cloneNode(true);
  btn.parentNode.replaceChild(fresh, btn);
  btn = fresh;
  btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
    '<rect x="3" y="3" width="4" height="4" rx="1"/><rect x="10" y="3" width="4" height="4" rx="1"/><rect x="17" y="3" width="4" height="4" rx="1"/>' +
    '<rect x="3" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="17" y="10" width="4" height="4" rx="1"/>' +
    '<rect x="3" y="17" width="4" height="4" rx="1"/><rect x="10" y="17" width="4" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/></svg>';
  btn.style.cssText = 'width:32px;height:32px;min-width:32px;padding:0;margin:0;border:0;background:transparent;box-shadow:none;display:inline-flex;align-items:center;justify-content:center;flex:0 0 32px;color:inherit;';
  btn.classList.add('t1-app-switch');
  btn.setAttribute('aria-haspopup', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Сервисы Т1');
  btn.setAttribute('title', 'Сервисы Т1');

  var current = location.pathname.split('/').pop();
  var menu = document.createElement('div');
  menu.className = 't1-switch-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  menu.innerHTML = '<div class="t1-switch-menu-h">Сервисы Т1</div>' + DEMOS.map(function (d) {
    var on = d.file === current;
    return '<a role="menuitem" class="t1-switch-item' + (on ? ' is-current' : '') + '" href="' + d.file + '"' + (on ? ' aria-current="page"' : '') + '>' +
      '<span class="t1-switch-name">' + d.name + '</span>' +
      '<span class="t1-switch-note">' + d.note + '</span></a>';
  }).join('');
  document.body.appendChild(menu);

  function place() {
    btn.style.transform = '';
    var r = btn.getBoundingClientRect();
    btn.style.transform = 'translate(' + (X_CENTER - (r.left + r.width / 2)) + 'px, ' + (Y_CENTER - (r.top + r.height / 2)) + 'px)';
  }

  function setOpen(open) {
    if (open) {
      var r = btn.getBoundingClientRect();
      menu.style.left = '12px';
      menu.style.top = (r.bottom + 8) + 'px';
    }
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(menu.hidden);
  });
  document.addEventListener('click', function (e) {
    if (!menu.hidden && !menu.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); }
  });
  window.addEventListener('resize', place);
  place();
})();
