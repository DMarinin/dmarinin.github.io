/* ==========================================================================
   Дмитрий Маринин — портфолио · интерактивный слой
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     Появление контента: классы ставятся из JS, чтобы без JS всё было видно
     ------------------------------------------------------------------------ */
  docEl.classList.add('reveal-ready');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { body.classList.add('is-loaded'); });
  });

  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.1 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     Шапка: фон при скролле, прогресс, активный раздел
     ------------------------------------------------------------------------ */
  var header = document.getElementById('siteHeader');
  var progress = document.getElementById('scrollProgress');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  var navTargets = navLinks.map(function (link) {
    return { link: link, el: document.getElementById(link.getAttribute('data-nav')) };
  }).filter(function (item) { return item.el; });

  var scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;
    var y = window.pageYOffset || docEl.scrollTop || 0;
    var max = Math.max(1, docEl.scrollHeight - window.innerHeight);
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / max)).toFixed(4) + ')';

    var marker = y + window.innerHeight * 0.42;
    var activeKey = '';
    navTargets.forEach(function (item) {
      var top = item.el.getBoundingClientRect().top + y;
      if (top <= marker) activeKey = item.link.getAttribute('data-nav');
    });
    if (y >= max - 4 && navTargets.length) activeKey = navTargets[navTargets.length - 1].link.getAttribute('data-nav');
    navLinks.forEach(function (link) {
      var isActive = link.getAttribute('data-nav') === activeKey;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function requestScrollUpdate() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateOnScroll);
    }
  }
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateOnScroll();

  /* ------------------------------------------------------------------------
     Мобильное меню
     ------------------------------------------------------------------------ */
  var menu = document.getElementById('mobileMenu');
  var menuOpen = document.getElementById('menuOpen');
  var menuClose = document.getElementById('menuClose');
  var menuLastFocus = null;

  function getMenuFocusables() {
    if (!menu) return [];
    return Array.prototype.slice.call(menu.querySelectorAll('a[href], button:not([disabled])')).filter(function (el) {
      return el.offsetParent !== null;
    });
  }
  function openMenu() {
    if (!menu || !menuOpen) return;
    menuLastFocus = document.activeElement;
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    menuOpen.setAttribute('aria-expanded', 'true');
    body.classList.add('menu-open');
    document.addEventListener('keydown', onMenuKeydown);
    if (menuClose) menuClose.focus();
  }
  function closeMenu(restoreFocus) {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    if (menuOpen) menuOpen.setAttribute('aria-expanded', 'false');
    body.classList.remove('menu-open');
    document.removeEventListener('keydown', onMenuKeydown);
    if (restoreFocus !== false) {
      if (menuOpen && menuLastFocus === menuOpen) menuOpen.focus();
      else if (menuLastFocus && menuLastFocus.focus) menuLastFocus.focus();
    }
  }
  function onMenuKeydown(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
    if (e.key !== 'Tab') return;
    var items = getMenuFocusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  if (menuOpen) menuOpen.addEventListener('click', openMenu);
  if (menuClose) menuClose.addEventListener('click', function () { closeMenu(); });
  if (menu) {
    menu.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('[data-mm-link]') : null;
      if (link) closeMenu(false);
    });
  }
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1080 && menu && menu.classList.contains('is-open')) closeMenu(false);
  });

  /* ------------------------------------------------------------------------
     Фильтр кейсов
     ------------------------------------------------------------------------ */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('.case-group'));
  var casesRoot = document.getElementById('casesRoot');
  var casesStatus = document.getElementById('casesStatus');
  var currentFilter = 'all';

  function plural(n, forms) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  function applyFilterState(filter) {
    var count = 0;
    var label = 'Все кейсы';
    groups.forEach(function (group) {
      var show = filter === 'all' || group.getAttribute('data-company') === filter;
      group.hidden = !show;
      if (show) {
        group.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
        var cards = group.querySelectorAll('.case-card').length;
        count += cards;
        if (filter !== 'all') {
          var nameEl = group.querySelector('.company-name');
          if (nameEl) label = nameEl.textContent.trim();
        }
      }
    });
    filterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
    if (casesStatus) {
      casesStatus.textContent = label + ': ' + count + ' ' + plural(count, ['кейс', 'кейса', 'кейсов']) + '.';
    }
    currentFilter = filter;
  }

  function setFilter(filter, shouldScroll) {
    if (!casesRoot) return;
    var changed = filter !== currentFilter;
    var doUpdate = function () { applyFilterState(filter); };

    if (changed) {
      if (!reduceMotion && typeof document.startViewTransition === 'function') {
        try {
          document.startViewTransition(doUpdate);
        } catch (err) {
          doUpdate();
        }
      } else if (!reduceMotion) {
        casesRoot.classList.add('is-switching');
        window.setTimeout(function () {
          doUpdate();
          requestAnimationFrame(function () { casesRoot.classList.remove('is-switching'); });
        }, 200);
      } else {
        doUpdate();
      }
    }

    if (shouldScroll) {
      var target = document.getElementById('cases');
      var delay = changed && !reduceMotion ? 60 : 0;
      window.setTimeout(function () {
        if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, delay);
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setFilter(btn.getAttribute('data-filter') || 'all', false);
    });
  });

  Array.prototype.slice.call(document.querySelectorAll('[data-company-jump]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      setFilter(btn.getAttribute('data-company-jump') || 'all', true);
    });
  });

  // Начальное состояние: показываем все 13 кейсов и озвучиваем счётчик для скринридеров
  applyFilterState('all');

  /* ------------------------------------------------------------------------
     Табы компетенций
     ------------------------------------------------------------------------ */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.atab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.apanel'));

  function activateTab(tab, focusTab) {
    tabs.forEach(function (t) {
      var isActive = t === tab;
      t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      t.tabIndex = isActive ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      if (isActive) {
        panel.hidden = false;
        void panel.offsetWidth;
        panel.classList.add('is-active');
      } else {
        panel.classList.remove('is-active');
        panel.hidden = true;
      }
    });
    if (focusTab) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () { activateTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var nextIndex = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIndex = 0;
      else if (e.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      e.preventDefault();
      activateTab(tabs[nextIndex], true);
    });
  });

  /* ------------------------------------------------------------------------
     Счётчики в hero
     ------------------------------------------------------------------------ */
  var counters = Array.prototype.slice.call(document.querySelectorAll('.count[data-count]'));
  function formatNumber(value, decimals) {
    return value.toLocaleString('ru-RU', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  function setupCounters() {
    if (!counters.length) return;
    var running = false;
    function run() {
      if (running) return;
      running = true;
      var duration = 1500;
      var start = null;
      counters.forEach(function (el) {
        var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
        var prefix = el.getAttribute('data-prefix') || '';
        var suffix = el.getAttribute('data-suffix') || '';
        el.textContent = prefix + formatNumber(0, decimals) + suffix;
      });
      function frame(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / duration);
        var eased = 1 - Math.pow(1 - p, 4);
        counters.forEach(function (el) {
          var target = parseFloat(el.getAttribute('data-count') || '0');
          var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
          var prefix = el.getAttribute('data-prefix') || '';
          var suffix = el.getAttribute('data-suffix') || '';
          el.textContent = prefix + formatNumber(target * eased, decimals) + suffix;
        });
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    if (reduceMotion) return;
    window.setTimeout(run, 900);
  }
  setupCounters();

  /* ------------------------------------------------------------------------
     Копирование контактов и тост
     ------------------------------------------------------------------------ */
  var toast = document.getElementById('toast');
  var toastText = document.getElementById('toastText');
  var toastTimer = null;

  function showToast(message, isError) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.toggle('is-error', !!isError);
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2600);
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  Array.prototype.slice.call(document.querySelectorAll('[data-copy]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || '';
      var success = function () { showToast('Скопировано: ' + text, false); };
      var failure = function () {
        if (legacyCopy(text)) success();
        else showToast('Не удалось скопировать — выделите вручную', true);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(success).catch(failure);
      } else {
        failure();
      }
    });
  });

  /* ------------------------------------------------------------------------
     Время в Москве
     ------------------------------------------------------------------------ */
  var timeEl = document.getElementById('moscowTime');
  function updateMoscowTime() {
    if (!timeEl) return;
    try {
      var time = new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hour12: false
      }).format(new Date());
      timeEl.textContent = 'Москва · ' + time;
    } catch (err) {
      timeEl.textContent = 'Москва · UTC+3';
    }
  }
  updateMoscowTime();
  window.setInterval(updateMoscowTime, 30000);

  /* ------------------------------------------------------------------------
     Магнитные кнопки
     ------------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    Array.prototype.slice.call(document.querySelectorAll('.magnetic')).forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var rect = el.getBoundingClientRect();
        var dx = e.clientX - (rect.left + rect.width / 2);
        var dy = e.clientY - (rect.top + rect.height / 2);
        el.style.transition = 'transform 0.18s ease-out';
        el.style.transform = 'translate(' + (dx * 0.16).toFixed(2) + 'px,' + (dy * 0.22).toFixed(2) + 'px)';
      });
      var reset = function () {
        el.style.transition = 'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
        el.style.transform = '';
      };
      el.addEventListener('pointerleave', reset);
      el.addEventListener('blur', reset);
    });
  }

  /* ------------------------------------------------------------------------
     Кастомный курсор
     ------------------------------------------------------------------------ */
  (function initCursor() {
    if (!finePointer || reduceMotion) return;
    var cursor = document.getElementById('cursor');
    var dot = document.getElementById('cursorDot');
    var ring = document.getElementById('cursorRing');
    var label = document.getElementById('cursorLabel');
    if (!cursor || !dot || !ring || !label) return;

    docEl.classList.add('has-custom-cursor');
    var mouseX = window.innerWidth / 2;
    var mouseY = window.innerHeight / 2;
    var ringX = mouseX;
    var ringY = mouseY;
    var visible = false;
    var down = false;

    function setVisible(state) {
      if (visible === state) return;
      visible = state;
      cursor.classList.toggle('is-visible', state);
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      setVisible(true);
      dot.style.transform = 'translate3d(' + mouseX + 'px,' + mouseY + 'px,0)';
    }, { passive: true });

    document.addEventListener('mouseleave', function () { setVisible(false); });
    document.addEventListener('mouseenter', function () { setVisible(true); });
    window.addEventListener('pointerdown', function () { down = true; });
    window.addEventListener('pointerup', function () { down = false; });

    document.addEventListener('pointerover', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('[data-cursor], a, button') : null;
      cursor.classList.toggle('is-link', !!target);
      var labelHost = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (labelHost) {
        label.textContent = labelHost.getAttribute('data-cursor') || '';
        cursor.classList.add('is-label');
      } else {
        cursor.classList.remove('is-label');
        label.textContent = '';
      }
    });

    function renderCursor() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = 'translate3d(' + ringX.toFixed(2) + 'px,' + ringY.toFixed(2) + 'px,0) scale(' + (down ? 0.86 : 1) + ')';
      requestAnimationFrame(renderCursor);
    }
    requestAnimationFrame(renderCursor);
  })();

  /* ------------------------------------------------------------------------
     WebGL-сцена «Хаос → порядок»
     ------------------------------------------------------------------------ */
  (function initSignalScene() {
    var canvas = document.getElementById('signalCanvas');
    var stage = document.getElementById('heroStage');
    if (!canvas || !stage) return;

    function fallback() {
      stage.classList.add('no-webgl');
    }

    if (reduceMotion) { fallback(); return; }

    // Проверяем поддержку WebGL до загрузки библиотеки
    try {
      var testCanvas = document.createElement('canvas');
      var gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) { fallback(); return; }
    } catch (err) { fallback(); return; }

    function loadThree() {
      return new Promise(function (resolve, reject) {
        if (window.THREE) { resolve(window.THREE); return; }
        var script = document.createElement('script');
        script.src = './assets/vendor/three.min.js';
        script.async = true;
        script.onload = function () { window.THREE ? resolve(window.THREE) : reject(new Error('THREE is not defined')); };
        script.onerror = function () { reject(new Error('Three.js failed to load')); };
        document.head.appendChild(script);
      });
    }

    function boot(THREE) {
      var renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      } catch (err) {
        fallback();
        return;
      }

      var isCompact = window.innerWidth < 760;
      var tile = isCompact ? 11 : 15;
      var spacing = isCompact ? 0.54 : 0.4;
      var extent = (tile - 1) * spacing * 0.5;

      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompact ? 1.75 : 2));

      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 0, 10.4);

      var world = new THREE.Group();
      world.rotation.x = -0.3;
      world.rotation.y = 0.58;
      scene.add(world);

      var colA = new THREE.Color('#62C79C');
      var colB = new THREE.Color('#E9F7D5');
      var colC = new THREE.Color('#F08CA9');
      var colD = new THREE.Color('#D7F26B');

      /* ---------- Частицы ---------- */
      var count = tile * tile * tile;
      var positions = new Float32Array(count * 3);
      var randoms = new Float32Array(count * 3);
      var seeds = new Float32Array(count);
      var accents = new Float32Array(count);
      var idx = 0;
      for (var ix = 0; ix < tile; ix++) {
        for (var iy = 0; iy < tile; iy++) {
          for (var iz = 0; iz < tile; iz++) {
            positions[idx * 3] = ix * spacing - extent;
            positions[idx * 3 + 1] = iy * spacing - extent;
            positions[idx * 3 + 2] = iz * spacing - extent;
            randoms[idx * 3] = Math.random();
            randoms[idx * 3 + 1] = Math.random();
            randoms[idx * 3 + 2] = Math.random();
            var seed = Math.random();
            seeds[idx] = seed;
            accents[idx] = seed > 0.948 ? 1.0 : (seed > 0.902 ? 2.0 : 0.0);
            idx++;
          }
        }
      }
      var pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('aRand', new THREE.BufferAttribute(randoms, 3));
      pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
      pGeo.setAttribute('aAccent', new THREE.BufferAttribute(accents, 1));

      var pUniforms = {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerStrength: { value: 0 },
        uSize: { value: isCompact ? 50 : 58 },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uColorA: { value: colA },
        uColorB: { value: colB },
        uColorC: { value: colC },
        uColorD: { value: colD }
      };

      var pVertex = [
        'uniform float uTime;',
        'uniform float uReveal;',
        'uniform vec2 uPointer;',
        'uniform float uPointerStrength;',
        'uniform float uSize;',
        'uniform float uPixelRatio;',
        'attribute vec3 aRand;',
        'attribute float aSeed;',
        'attribute float aAccent;',
        'varying float vAlpha;',
        'varying float vAccent;',
        'varying float vMix;',
        'varying float vHeat;',
        'float easeOutCubic(float x) { return 1.0 - pow(1.0 - x, 3.0); }',
        'void main() {',
        '  float t = uTime;',
        '  vec3 p = position;',
        '  float w1 = sin(p.x * 1.25 + t * 0.85) * cos(p.z * 1.05 - t * 0.55);',
        '  float w2 = sin((p.x + p.z) * 0.9 + p.y * 0.8 - t * 0.7);',
        '  p.y += w1 * 0.17 + w2 * 0.07;',
        '  p.x += sin(p.y * 1.1 + t * 0.45) * 0.06;',
        '  p.z += cos(p.x * 1.15 - t * 0.5) * 0.11;',
        '  float radial = length(position) / (extentLength());',
        '  float loosen = smoothstep(0.6, 1.0, radial);',
        '  p += aRand * 0.7 * loosen * (0.32 + 0.22 * sin(t * 0.6 + aSeed * 6.2831));',
        '  vec3 m = vec3(uPointer.x * 3.4, uPointer.y * 2.9, 0.9);',
        '  float dm = distance(p, m);',
        '  float pull = smoothstep(2.1, 0.0, dm) * uPointerStrength;',
        '  vec3 dir = normalize(p - m + vec3(0.0001));',
        '  p += dir * pull * 0.5;',
        '  p.z += pull * 0.85;',
        '  p *= mix(0.74, 1.0, easeOutCubic(clamp(uReveal, 0.0, 1.0)));',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  float size = uSize * uPixelRatio * (0.55 + aSeed * 0.72 + pull * 1.25) * (10.0 / max(1.0, -mv.z));',
        '  gl_PointSize = size * 0.1;',
        '  float twinkle = 0.72 + 0.28 * sin(t * 1.7 + aSeed * 37.0);',
        '  vAlpha = (0.34 + aSeed * 0.55) * twinkle * clamp(uReveal, 0.0, 1.0) * (0.72 + pull * 0.9);',
        '  vAccent = aAccent;',
        '  vMix = clamp((position.y + 3.0) / 6.0 * 0.62 + aRand.x * 0.5 - 0.08, 0.0, 1.0);',
        '  vHeat = pull;',
        '}'
      ].join('\n');

      // Вспомогательная константа для шейдера (длина диагонали решётки)
      var extentLength = (isCompact ? 0.5 : 0.5) * Math.sqrt(3) * extent * 1.72;
      pVertex = pVertex.replace('extentLength()', extentLength.toFixed(3));

      var pFragment = [
        'uniform vec3 uColorA;',
        'uniform vec3 uColorB;',
        'uniform vec3 uColorC;',
        'uniform vec3 uColorD;',
        'varying float vAlpha;',
        'varying float vAccent;',
        'varying float vMix;',
        'varying float vHeat;',
        'void main() {',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  float d = length(uv);',
        '  if (d > 0.5) discard;',
        '  float core = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2);',
        '  float halo = smoothstep(0.5, 0.05, d);',
        '  vec3 col = mix(uColorA, uColorB, vMix);',
        '  if (vAccent > 0.5 && vAccent < 1.5) col = uColorC;',
        '  else if (vAccent >= 1.5) col = uColorD;',
        '  col = mix(col, vec3(0.95, 0.99, 0.82), vHeat * 0.4);',
        '  float alpha = (core * 0.92 + halo * 0.12) * vAlpha;',
        '  gl_FragColor = vec4(col * (0.82 + core * 0.55), alpha);',
        '}'
      ].join('\n');

      var pMat = new THREE.ShaderMaterial({
        uniforms: pUniforms,
        vertexShader: pVertex,
        fragmentShader: pFragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      var points = new THREE.Points(pGeo, pMat);
      world.add(points);

      /* ---------- Связи внутреннего каркаса ---------- */
      var lineVerts = [];
      var lineSeeds = [];
      var pad = Math.max(1, Math.round(tile * 0.16));
      for (var lx = pad; lx < tile - pad; lx++) {
        for (var ly = pad; ly < tile - pad; ly++) {
          for (var lz = pad; lz < tile - pad; lz++) {
            var base = [lx * spacing - extent, ly * spacing - extent, lz * spacing - extent];
            if (lx < tile - pad - 1) lineVerts.push(base[0], base[1], base[2], base[0] + spacing, base[1], base[2]);
            if (ly < tile - pad - 1) lineVerts.push(base[0], base[1], base[2], base[0], base[1] + spacing, base[2]);
            if (lz < tile - pad - 1) lineVerts.push(base[0], base[1], base[2], base[0], base[1], base[2] + spacing);
          }
        }
      }
      for (var s = 0; s < lineVerts.length / 3; s++) lineSeeds.push(Math.random());
      var lGeo = new THREE.BufferGeometry();
      lGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lineVerts), 3));
      lGeo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(lineSeeds), 1));
      var lMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: pUniforms.uTime,
          uReveal: pUniforms.uReveal,
          uColor: { value: new THREE.Color('#7AD4AE') }
        },
        vertexShader: [
          'uniform float uTime;',
          'uniform float uReveal;',
          'attribute float aSeed;',
          'varying float vAlpha;',
          'void main() {',
          '  vec3 p = position;',
          '  float t = uTime;',
          '  float w1 = sin(p.x * 1.25 + t * 0.85) * cos(p.z * 1.05 - t * 0.55);',
          '  float w2 = sin((p.x + p.z) * 0.9 + p.y * 0.8 - t * 0.7);',
          '  p.y += w1 * 0.17 + w2 * 0.07;',
          '  p.x += sin(p.y * 1.1 + t * 0.45) * 0.06;',
          '  p.z += cos(p.x * 1.15 - t * 0.5) * 0.11;',
          '  p *= mix(0.74, 1.0, 1.0 - pow(1.0 - clamp(uReveal, 0.0, 1.0), 3.0));',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
          '  vAlpha = (0.35 + aSeed * 0.45) * clamp(uReveal, 0.0, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor;',
          'varying float vAlpha;',
          'void main() { gl_FragColor = vec4(uColor, vAlpha * 0.2); }'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      var lines = new THREE.LineSegments(lGeo, lMat);
      world.add(lines);

      /* ---------- Орбиты ---------- */
      var rings = new THREE.Group();
      function makeRing(rx, ry, color, opacity, rxRot, ryRot, rzRot) {
        var curve = new THREE.EllipseCurve(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
        var pts = curve.getPoints(160).map(function (pt) { return new THREE.Vector3(pt.x, pt.y, 0); });
        var geo = new THREE.BufferGeometry().setFromPoints(pts);
        var mat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, blending: THREE.AdditiveBlending });
        var ring = new THREE.LineLoop(geo, mat);
        ring.rotation.set(rxRot, ryRot, rzRot);
        return ring;
      }
      var ringA = makeRing(4.35, 4.0, 0xD7F26B, 0.3, 1.18, 0.42, -0.35);
      var ringB = makeRing(4.5, 3.85, 0xF08CA9, 0.24, -0.95, -0.52, 0.62);
      rings.add(ringA, ringB);
      world.add(rings);

      /* ---------- Взаимодействие и цикл ---------- */
      var pointerTarget = new THREE.Vector2(0, 0);
      var pointerCurrent = new THREE.Vector2(0, 0);
      var strengthTarget = 0;
      var strengthCurrent = 0;
      var rotTargetX = -0.3;
      var rotTargetY = 0.58;
      var rotX = -0.3;
      var rotY = 0.58;
      var visible = true;
      var startTime = performance.now();
      var revealStart = 0;

      function resize() {
        var w = stage.clientWidth || 1;
        var h = stage.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        pUniforms.uPixelRatio.value = renderer.getPixelRatio();
      }
      resize();
      if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(stage);
      } else {
        window.addEventListener('resize', resize);
      }

      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var rect = stage.getBoundingClientRect();
        var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        var ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        pointerTarget.set(Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny)));
        strengthTarget = 1;
        rotTargetY = 0.58 + pointerTarget.x * 0.42;
        rotTargetX = -0.3 - pointerTarget.y * 0.24;
      }, { passive: true });
      stage.addEventListener('pointerleave', function () {
        strengthTarget = 0;
        pointerTarget.set(0, 0);
        rotTargetY = 0.58;
        rotTargetX = -0.3;
      });
      stage.addEventListener('pointercancel', function () {
        strengthTarget = 0;
        pointerTarget.set(0, 0);
      });

      if ('IntersectionObserver' in window) {
        var visObserver = new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
        }, { threshold: 0.02 });
        visObserver.observe(stage);
      }

      function render(now) {
        requestAnimationFrame(render);
        if (!visible || document.hidden) return;

        if (!revealStart) revealStart = now;
        var elapsed = (now - startTime) / 1000;
        var reveal = Math.min(1, (now - revealStart) / 1700);
        pUniforms.uTime.value = elapsed;
        pUniforms.uReveal.value = reveal;

        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.07;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.07;
        strengthCurrent += (strengthTarget - strengthCurrent) * 0.06;
        pUniforms.uPointer.value.set(pointerCurrent.x, pointerCurrent.y);
        pUniforms.uPointerStrength.value = strengthCurrent;

        rotX += (rotTargetX - rotX) * 0.045;
        rotY += (rotTargetY - rotY) * 0.055;
        world.rotation.x = rotX + Math.sin(elapsed * 0.24) * 0.045;
        world.rotation.y = rotY + elapsed * 0.055 + Math.sin(elapsed * 0.18) * 0.05;
        rings.rotation.z = elapsed * 0.08;
        rings.rotation.y = Math.sin(elapsed * 0.22) * 0.14;

        renderer.render(scene, camera);
      }

      stage.classList.add('is-gl-ready');
      canvas.setAttribute('aria-hidden', 'true');
      requestAnimationFrame(render);
    }

    // Загружаем Three.js после первой отрисовки страницы
    var kickoff = function () {
      loadThree().then(function (THREE) { boot(THREE); }).catch(function () { fallback(); });
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(kickoff, { timeout: 1200 });
    } else {
      window.setTimeout(kickoff, 250);
    }
  })();

})();
