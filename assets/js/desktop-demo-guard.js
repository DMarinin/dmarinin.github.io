/**
 * Мобильная защита десктопных интерактивных прототипов (Desktop Demo Guard)
 * ---------------------------------------------------------------------------
 * Показывает аккуратную шторку на экранах шириной меньше 900 px при попытке
 * открыть десктопный прототип (*-demo.html). Позволяет скопировать ссылку
 * для компьютера, отправить её себе через системное меню «Поделиться»
 * (Telegram / Заметки) или всё равно открыть прототип на телефоне.
 *
 * Мобильный терминал mtsd-demo.html и ссылки с атрибутом data-mobile-ok="true"
 * пропускаются автоматически.
 *
 * КАК ПОДКЛЮЧИТЬ (одной строкой перед </body>):
 *
 * 1) На страницах кейсов (umbrella.html, capacity.html, ai-support.html,
 *    watchman.html, efr.html, light-front.html):
 *
 *    <script
 *      id="desktop-demo-guard"
 *      src="../assets/js/desktop-demo-guard.js"
 *      data-guard-mode="case"
 *      data-demo-name="ИИ для поддержки"
 *      data-demo-summary="6 модулей ИИ · Ассистент порога · Песочница · Поэтапный запуск"
 *    ></script>
 *
 * 2) Внутри самих десктопных прототипов (*-demo.html), на случай прямого
 *    перехода по ссылке со смартфона:
 *
 *    <script
 *      id="desktop-demo-guard"
 *      src="../assets/js/desktop-demo-guard.js"
 *      data-guard-mode="demo"
 *      data-demo-name="ИИ для поддержки"
 *      data-demo-summary="6 модулей ИИ · Ассистент порога · Песочница · Поэтапный запуск"
 *      data-case-url="./ai-support.html"
 *    ></script>
 */
(function () {
  'use strict';

  const MOBILE_BREAKPOINT = 900;
  const scriptEl = document.currentScript || document.getElementById('desktop-demo-guard');
  const mode = (scriptEl && scriptEl.dataset.guardMode) || 'case';
  const demoName = (scriptEl && scriptEl.dataset.demoName) || (document.title || 'Интерактивный прототип').split('—')[0].trim();
  const demoSummary = (scriptEl && scriptEl.dataset.demoSummary) || '';
  const caseUrl = (scriptEl && scriptEl.dataset.caseUrl) || '';

  let activeTargetUrl = '';
  let previousOverflow = '';
  let previouslyFocused = null;

  /**
   * Проверяет, открыт ли сайт на узком экране (смартфон / компактный планшет).
   */
  function isMobileViewport() {
    return window.innerWidth < MOBILE_BREAKPOINT;
  }

  /**
   * Внедряет изолированные стили шторки (не зависят от Tailwind и стилей страницы).
   */
  function injectStyles() {
    if (document.getElementById('ddg-styles')) return;

    const style = document.createElement('style');
    style.id = 'ddg-styles';
    style.textContent = `
      #ddg-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 16px 12px 0;
        background: rgba(7, 8, 11, 0.78);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        color: #F5F7FA;
        box-sizing: border-box;
      }
      #ddg-overlay.is-open {
        opacity: 1;
        pointer-events: auto;
      }
      #ddg-sheet {
        width: 100%;
        max-width: 440px;
        background: #0E1016;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-bottom: none;
        border-radius: 20px 20px 0 0;
        padding: 14px 20px max(22px, env(safe-area-inset-bottom));
        box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.55);
        transform: translateY(18px);
        transition: transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
        box-sizing: border-box;
      }
      #ddg-overlay.is-open #ddg-sheet {
        transform: translateY(0);
      }
      @media (min-width: 640px) {
        #ddg-overlay {
          align-items: center;
          padding: 20px;
        }
        #ddg-sheet {
          border-bottom: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 20px;
          padding: 24px;
        }
        #ddg-handle {
          display: none !important;
        }
      }
      #ddg-handle {
        width: 36px;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        margin: 0 auto 16px;
      }
      .ddg-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }
      .ddg-icon-badge {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: rgba(138, 180, 248, 0.12);
        border: 1px solid rgba(138, 180, 248, 0.28);
        color: #8AB4F8;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .ddg-close {
        width: 40px;
        height: 40px;
        margin: -6px -8px 0 0;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: #8E96A8;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: color 0.15s ease, background-color 0.15s ease;
      }
      .ddg-close:hover {
        color: #F5F7FA;
        background: rgba(255, 255, 255, 0.06);
      }
      .ddg-eyebrow {
        font-family: 'JetBrains Mono', monospace;
        font-size: 10px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #8AB4F8;
        margin-bottom: 8px;
      }
      .ddg-title {
        font-family: 'Manrope', 'Inter', sans-serif;
        font-size: 20px;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: -0.02em;
        color: #F5F7FA;
        margin: 0 0 8px;
      }
      .ddg-title:focus {
        outline: none;
      }
      .ddg-desc {
        font-size: 13px;
        line-height: 1.55;
        color: #8E96A8;
        margin: 0 0 14px;
      }
      .ddg-summary {
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        line-height: 1.5;
        color: rgba(245, 247, 250, 0.78);
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.08);
        margin-bottom: 18px;
      }
      .ddg-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ddg-btn {
        width: 100%;
        min-height: 44px;
        padding: 0 16px;
        border-radius: 999px;
        font-family: 'Inter', sans-serif;
        font-size: 13px;
        font-weight: 500;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        text-decoration: none;
        box-sizing: border-box;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
      }
      .ddg-btn-primary {
        background: #F5F7FA;
        color: #07080B;
        border: 1px solid #F5F7FA;
      }
      .ddg-btn-primary:hover {
        background: #8AB4F8;
        border-color: #8AB4F8;
      }
      .ddg-btn-secondary {
        background: rgba(138, 180, 248, 0.1);
        color: #F5F7FA;
        border: 1px solid rgba(138, 180, 248, 0.35);
      }
      .ddg-btn-secondary:hover {
        background: rgba(138, 180, 248, 0.18);
      }
      .ddg-btn-ghost {
        min-height: 40px;
        background: transparent;
        color: #8E96A8;
        border: none;
        font-size: 12px;
      }
      .ddg-btn-ghost:hover {
        color: #F5F7FA;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Надёжное копирование текста в буфер обмена (работает в том числе внутри iframe).
   */
  function copyViaExecCommand(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);

    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }

    document.body.removeChild(ta);
    return ok;
  }

  /**
   * Создаёт и возвращает DOM-элемент шторки при первом обращении.
   */
  function ensureSheet() {
    let overlay = document.getElementById('ddg-overlay');
    if (overlay) return overlay;

    injectStyles();
    overlay = document.createElement('div');
    overlay.id = 'ddg-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'ddg-title');

    const canShare = typeof navigator.share === 'function';
    const isDirectDemo = mode === 'demo';

    overlay.innerHTML = `
      <div id="ddg-sheet">
        <div id="ddg-handle" aria-hidden="true"></div>
        <div class="ddg-top">
          <div class="ddg-icon-badge" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <path d="M8 21h8M12 17v4"/>
            </svg>
          </div>
          <button type="button" class="ddg-close" id="ddg-close-btn" aria-label="Закрыть окно">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
              <path d="M4 4l8 8M12 4l-8 8"/>
            </svg>
          </button>
        </div>

        <div class="ddg-eyebrow">Десктопный прототип · от 1280 px</div>
        <h2 id="ddg-title" class="ddg-title" tabindex="-1">Прототип лучше открыть на&nbsp;компьютере</h2>
        <p class="ddg-desc">
          Интерактивное демо «${demoName}» содержит рабочие таблицы, графики и выдвижные панели — на узком экране смартфона они будут сжаты.
        </p>
        ${demoSummary ? `<div class="ddg-summary">${demoSummary}</div>` : ''}

        <div class="ddg-actions">
          ${isDirectDemo && caseUrl ? `
            <a href="${caseUrl}" class="ddg-btn ddg-btn-primary">
              <span>Вернуться к описанию кейса</span>
            </a>
            <button type="button" id="ddg-copy-btn" class="ddg-btn ddg-btn-secondary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span id="ddg-copy-label">Скопировать ссылку для ПК</span>
            </button>
          ` : `
            <button type="button" id="ddg-copy-btn" class="ddg-btn ddg-btn-primary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span id="ddg-copy-label">Скопировать ссылку для ПК</span>
            </button>
          `}

          ${canShare ? `
            <button type="button" id="ddg-share-btn" class="ddg-btn ddg-btn-secondary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                <polyline points="16 6 12 2 8 6"/>
                <line x1="12" y1="2" x2="12" y2="15"/>
              </svg>
              <span>Отправить себе (Telegram / Заметки)</span>
            </button>
          ` : ''}

          <button type="button" id="ddg-proceed-btn" class="ddg-btn ddg-btn-ghost">
            <span>${isDirectDemo ? 'Всё равно посмотреть на телефоне' : 'Всё равно открыть прототип'}</span>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Модальная шторка должна быть единственной доступной частью страницы.
    overlay.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(
        overlay.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSheet();
    });
    overlay.querySelector('#ddg-close-btn').addEventListener('click', closeSheet);

    const copyBtn = overlay.querySelector('#ddg-copy-btn');
    const copyLabel = overlay.querySelector('#ddg-copy-label');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const urlToCopy = activeTargetUrl || window.location.href;
        const copied = copyViaExecCommand(urlToCopy);
        if (copyLabel) {
          copyLabel.textContent = copied ? 'Ссылка скопирована' : 'Скопируйте из адресной строки';
          setTimeout(() => {
            copyLabel.textContent = 'Скопировать ссылку для ПК';
          }, 2400);
        }
      });
    }

    const shareBtn = overlay.querySelector('#ddg-share-btn');
    if (shareBtn && typeof navigator.share === 'function') {
      shareBtn.addEventListener('click', () => {
        navigator.share({
          title: `${demoName} · Интерактивный прототип`,
          text: `Открыть на компьютере: интерактивный прототип «${demoName}»`,
          url: activeTargetUrl || window.location.href
        }).catch(() => {});
      });
    }

    overlay.querySelector('#ddg-proceed-btn').addEventListener('click', () => {
      if (isDirectDemo) {
        try {
          sessionStorage.setItem('ddg-bypass-' + window.location.pathname, '1');
        } catch (err) {
          // Игнорируем ограничения sessionStorage в приватном режиме
        }
        closeSheet();
      } else if (activeTargetUrl) {
        const url = activeTargetUrl;
        closeSheet();
        window.location.href = url;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
        closeSheet();
      }
    });

    return overlay;
  }

  /**
   * Открывает шторку и сохраняет целевую ссылку.
   */
  function openSheet(targetHref) {
    try {
      activeTargetUrl = targetHref ? new URL(targetHref, window.location.href).href : window.location.href;
    } catch (err) {
      activeTargetUrl = targetHref || window.location.href;
    }

    const overlay = ensureSheet();
    previouslyFocused = document.activeElement;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    overlay.inert = false;
    overlay.removeAttribute('aria-hidden');
    Array.from(document.body.children).forEach((el) => {
      if (el === overlay || ['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE'].includes(el.tagName)) return;
      el.setAttribute('data-ddg-prev-aria-hidden', el.getAttribute('aria-hidden') || '');
      el.setAttribute('aria-hidden', 'true');
      el.inert = true;
    });
    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      const title = overlay.querySelector('#ddg-title');
      if (title) title.focus({ preventScroll: true });
    });
  }

  /**
   * Закрывает шторку и восстанавливает прокрутку страницы.
   */
  function closeSheet() {
    const overlay = document.getElementById('ddg-overlay');
    if (!overlay) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    document.body.style.overflow = previousOverflow || '';
    Array.from(document.body.children).forEach((el) => {
      if (el === overlay || !el.hasAttribute('data-ddg-prev-aria-hidden')) return;
      const previousAriaHidden = el.getAttribute('data-ddg-prev-aria-hidden');
      if (previousAriaHidden) el.setAttribute('aria-hidden', previousAriaHidden);
      else el.removeAttribute('aria-hidden');
      el.inert = false;
      el.removeAttribute('data-ddg-prev-aria-hidden');
    });
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus({ preventScroll: true });
    }
    previouslyFocused = null;
  }

  // Режим 1: перехват ссылок на десктопные прототипы внутри страниц кейсов
  if (mode === 'case') {
    document.addEventListener('click', (e) => {
      if (!isMobileViewport()) return;
      const link = e.target.closest('a[href]');
      if (!link) return;

      const href = link.getAttribute('href') || '';
      if (!href.includes('-demo.html')) return;
      if (href.includes('mtsd-demo.html') || link.dataset.mobileOk === 'true') return;

      e.preventDefault();
      openSheet(href);
    });
  }

  // Режим 2: защита при прямом открытии файла *-demo.html со смартфона
  if (mode === 'demo') {
    const initDemoGuard = () => {
      if (!isMobileViewport()) return;
      try {
        if (sessionStorage.getItem('ddg-bypass-' + window.location.pathname) === '1') return;
      } catch (err) {
        // Игнорируем ограничения sessionStorage
      }
      openSheet(window.location.href);
    };

    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', initDemoGuard);
    } else {
      initDemoGuard();
    }
  }
})();
