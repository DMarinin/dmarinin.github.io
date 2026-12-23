/**
 * События Яндекс Метрики для портфолио.
 *
 * Счётчик и стандартный код установки подключаются в <head> каждой страницы.
 * Этот файл только отправляет цели через уже созданную очередь window.ym.
 * Схема событий и правила чтения отчётов — в ANALYTICS.md.
 */
(function () {
  'use strict';

  var COUNTER_ID = 115406203;
  var CASE_SLUGS = [
    'umbrella',
    'capacity',
    'transactions',
    'ai-support',
    'watchman',
    'sputnik',
    'efr',
    'light-front',
    'perekrestok',
    'mtsd',
    'vipnet-connect',
    'vipnet-qphone',
    'vipnet'
  ];
  var CASE_SET = new Set(CASE_SLUGS);
  var DEMO_CASE = {
    'zsm-demo': 'umbrella',
    'capacity-demo': 'capacity',
    'transactions-demo': 'transactions',
    'ai-support-demo': 'ai-support',
    'watchman-demo': 'watchman',
    'sputnik-demo': 'sputnik',
    'efr-demo': 'efr',
    'light-front-demo': 'light-front',
    'perekrestok-demo': 'perekrestok',
    'mtsd-demo': 'mtsd',
    'vipnet-connect-demo': 'vipnet-connect',
    'vipnet_quantum_phone_prototype': 'vipnet-qphone',
    'epp-demo-2': 'vipnet'
  };
  var HOME_SECTIONS = [
    ['top', 'intro'],
    ['cases', 'cases'],
    ['voices', 'reviews'],
    ['competencies', 'competencies'],
    ['experience', 'experience'],
    ['contacts', 'contacts']
  ];
  var ROOM_ZONES = new Set(['cases', 'about', 'leadership', 'skills', 'experience', 'contacts']);
  var SCENARIO_RE = /^S[1-6]$/;

  function sendGoal(name, params) {
    if (typeof window.ym !== 'function') return;
    try {
      if (params) window.ym(COUNTER_ID, 'reachGoal', name, params);
      else window.ym(COUNTER_ID, 'reachGoal', name);
    } catch (error) {
      // Аналитика не должна мешать работе портфолио, если счётчик заблокирован.
    }
  }

  function getPageInfo() {
    var path = window.location.pathname.replace(/\\/g, '/');
    var parts = path.split('/').filter(Boolean);
    var file = parts.length ? parts[parts.length - 1] : 'index.html';
    var stem = file.replace(/\.html$/i, '');
    var inCases = parts.some(function (part) { return part.toLowerCase() === 'cases'; });
    var pageType = 'other';

    if (inCases && Object.prototype.hasOwnProperty.call(DEMO_CASE, stem)) pageType = 'demo';
    else if (inCases && CASE_SET.has(stem)) pageType = 'case';
    else if (stem === 'room') pageType = 'room';
    else if (stem === 'index' || path.endsWith('/')) pageType = 'home';

    return { pageType: pageType };
  }

  function targetStem(url) {
    var parts = url.pathname.split('/').filter(Boolean);
    return (parts.length ? parts[parts.length - 1] : '').replace(/\.html$/i, '');
  }

  function casePlacement(anchor, pageType) {
    if (pageType === 'home') {
      if (anchor.closest('.pe-start-card')) return 'quick_start';
      if (anchor.closest('#voices, .pe-voices')) return 'reviews';
      if (anchor.closest('#cases')) return 'archive';
      return 'home_other';
    }
    if (pageType === 'room') return 'room_archive';
    if (pageType === 'case') return 'case_nav';
    return 'other';
  }

  function cvPlacement(anchor) {
    if (anchor.id === 'headerOpenCvBtn') return 'header';
    if (anchor.closest('#mobileActionBar')) return 'mobile_bar';
    if (anchor.closest('.cv-header-link')) return 'room_header';
    if (anchor.closest('.panel-actions')) return 'room_contacts';
    if (anchor.closest('#contacts')) return 'contacts';
    if (anchor.closest('header')) return 'header';
    return 'other';
  }

  function contactChannel(value) {
    var text = String(value || '').trim();
    if (!text) return null;
    if (text.charAt(0) === '@') return 'telegram';
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'email';
    if (/^\+?[\d\s()\-]{7,}$/.test(text)) return 'phone';
    return null;
  }

  function channelFromUrl(url) {
    if (url.protocol === 'mailto:') return 'email';
    if (url.protocol === 'tel:') return 'phone';
    if (url.hostname === 't.me' || url.hostname.endsWith('.t.me')) return 'telegram';
    return null;
  }

  function trackLinkActivation(anchor, pageType) {
    var url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (error) {
      return;
    }

    // Скачивание PDF. Событие фиксирует клик; отмену загрузки пользователем
    // Метрика увидеть не может.
    if (anchor.hasAttribute('download') && /\.pdf$/i.test(url.pathname)) {
      sendGoal('cv_download', { area: cvPlacement(anchor) });
    }

    // Переход в Telegram, почтовый клиент или набор номера.
    var channel = channelFromUrl(url);
    if (channel) {
      sendGoal('contact_click', { channel: channel });
    }

    // Только внутренние переходы на файлы из известных списков.
    // Внешние URL и произвольные значения из query не попадают в параметры.
    if (url.origin === window.location.origin) {
      var stem = targetStem(url);
      if (Object.prototype.hasOwnProperty.call(DEMO_CASE, stem)) {
        var demoParams = { case: DEMO_CASE[stem] };
        var scenario = url.searchParams.get('scenario');
        if (scenario && SCENARIO_RE.test(scenario)) demoParams.scenario = scenario;
        sendGoal('demo_open', demoParams);
      } else if (CASE_SET.has(stem)) {
        sendGoal('case_open', {
          case: stem,
          placement: casePlacement(anchor, pageType)
        });
      }
    }
  }

  function init() {
    var pageType = getPageInfo().pageType;

    // Клики по ссылкам: кейсы, прототипы, резюме и прямые контакты.
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      var anchor = target.closest('a[href]');

      if (anchor) {
        trackLinkActivation(anchor, pageType);
      }

      // Фильтры архива на главной и в 3D-комнате.
      var filterButton = target.closest('.archive-filter-btn');
      if (pageType === 'home' && filterButton && filterButton.dataset.filter) {
        var activeTab = document.querySelector('[data-archive-mode][aria-selected="true"]');
        sendGoal('archive_filter', {
          mode: activeTab ? activeTab.dataset.archiveMode : 'unknown',
          filter: filterButton.dataset.filter
        });
      }
      var roomFilter = target.closest('[data-case-filter]');
      if (pageType === 'room' && roomFilter && roomFilter.dataset.caseFilter) {
        sendGoal('archive_filter', {
          mode: 'room_companies',
          filter: roomFilter.dataset.caseFilter
        });
      }

      // Открытие разделов в 3D-версии. Она меняет только hash, поэтому без
      // отдельного события эти переходы не попали бы в отчёты как действия.
      if (pageType === 'room') {
        var zoneTrigger = target.closest('[data-open-zone], [data-panel-zone]');
        var zone = zoneTrigger && (zoneTrigger.dataset.openZone || zoneTrigger.dataset.panelZone);
        if (zone && ROOM_ZONES.has(zone)) {
          sendGoal('room_zone_open', { zone: zone });
        }
      }
    }, true);

    // Средняя кнопка мыши: браузер отправляет auxclick, а не click.
    document.addEventListener('auxclick', function (event) {
      if (event.button !== 1) return;
      var target = event.target;
      if (!(target instanceof Element)) return;
      var anchor = target.closest('a[href]');
      if (anchor) trackLinkActivation(anchor, pageType);
    }, true);

    // Успешное копирование контакта. Событие отправляет index.html и room.js
    // только после реального успеха Clipboard API или fallback-копирования.
    document.addEventListener('portfolio:contact-copied', function (event) {
      var channel = contactChannel(event.detail && event.detail.text);
      if (channel) sendGoal('contact_copy', { channel: channel });
    });

    // Какие разделы главной реально дочитали: раздел должен занимать не менее
    // 35% экрана в течение секунды. Срабатывает один раз за загрузку страницы.
    if (pageType === 'home') {
      var homeSections = HOME_SECTIONS
        .map(function (pair) {
          return { element: document.getElementById(pair[0]), name: pair[1] };
        })
        .filter(function (item) { return item.element; });
      var sectionTimers = new Map();
      var seenSections = new Set();
      var homeTicking = false;

      var checkHomeSections = function () {
        homeTicking = false;
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        homeSections.forEach(function (item) {
          if (seenSections.has(item.name)) return;
          var rect = item.element.getBoundingClientRect();
          var visibleHeight = Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0));
          var enough = visibleHeight >= viewportHeight * 0.35;
          if (enough && !sectionTimers.has(item.name)) {
            var timer = window.setTimeout(function () {
              sectionTimers.delete(item.name);
              var freshRect = item.element.getBoundingClientRect();
              var freshVisible = Math.max(0, Math.min(freshRect.bottom, viewportHeight) - Math.max(freshRect.top, 0));
              if (freshVisible >= viewportHeight * 0.35 && !seenSections.has(item.name)) {
                seenSections.add(item.name);
                sendGoal('home_section_view', { section: item.name });
              }
            }, 1000);
            sectionTimers.set(item.name, timer);
          } else if (!enough && sectionTimers.has(item.name)) {
            window.clearTimeout(sectionTimers.get(item.name));
            sectionTimers.delete(item.name);
          }
        });
      };

      var scheduleHomeSections = function () {
        if (homeTicking) return;
        homeTicking = true;
        window.requestAnimationFrame(checkHomeSections);
      };

      window.addEventListener('scroll', scheduleHomeSections, { passive: true });
      window.addEventListener('resize', scheduleHomeSections, { passive: true });
      window.addEventListener('load', scheduleHomeSections);
      scheduleHomeSections();
    }

    // Глубина чтения страниц кейсов: 25, 50, 75 и 100% документа.
    // Это не цель-конверсия, а диагностика интереса к конкретному кейсу.
    if (pageType === 'case') {
      var currentCase = targetStem(new URL(window.location.href));
      var thresholds = [25, 50, 75, 100];
      var nextThreshold = 0;
      var depthTicking = false;

      var measureDepth = function () {
        depthTicking = false;
        var scrollHeight = Math.max(1, document.documentElement.scrollHeight);
        var bottom = (window.scrollY || window.pageYOffset || 0) + window.innerHeight;
        var percent = Math.min(100, Math.max(0, Math.round((bottom / scrollHeight) * 100)));
        while (nextThreshold < thresholds.length && percent >= thresholds[nextThreshold]) {
          sendGoal('case_read_depth', {
            case: currentCase,
            depth: String(thresholds[nextThreshold])
          });
          nextThreshold += 1;
        }
      };

      var scheduleDepth = function () {
        if (depthTicking) return;
        depthTicking = true;
        window.requestAnimationFrame(measureDepth);
      };

      window.addEventListener('scroll', scheduleDepth, { passive: true });
      window.addEventListener('resize', scheduleDepth, { passive: true });
      window.addEventListener('load', scheduleDepth);
      scheduleDepth();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
