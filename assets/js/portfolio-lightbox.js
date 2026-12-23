/* In-page screenshot viewer for case evidence. */
(function () {
  'use strict';

  var dialog = null;
  var lastTrigger = null;

  function ensureDialog() {
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.className = 'pe-lightbox';
    dialog.setAttribute('aria-labelledby', 'peLightboxTitle');
    dialog.innerHTML = [
      '<div class="pe-lightbox__panel">',
      '  <div class="pe-lightbox__top">',
      '    <div class="pe-lightbox__meta">',
      '      <span class="pe-chip" id="peLightboxChip"></span>',
      '      <h2 class="pe-lightbox__title" id="peLightboxTitle"></h2>',
      '    </div>',
      '    <button type="button" class="pe-lightbox__close" aria-label="Закрыть">',
      '      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',
      '    </button>',
      '  </div>',
      '  <div class="pe-lightbox__media"><img id="peLightboxImg" alt="" /></div>',
      '  <p class="pe-lightbox__caption" id="peLightboxCaption"></p>',
      '</div>'
    ].join('\n');

    document.body.appendChild(dialog);

    dialog.querySelector('.pe-lightbox__close').addEventListener('click', function () {
      dialog.close();
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () {
      document.documentElement.classList.remove('pe-lightbox-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus({ preventScroll: true });
      }
    });
    return dialog;
  }

  function openLightbox(link) {
    ensureDialog();
    lastTrigger = link;

    var figure = link.closest('.pe-shot');
    var thumb = link.querySelector('img');
    var chip = figure ? figure.querySelector('.pe-chip') : null;
    var title = figure ? figure.querySelector('.pe-shot__title') : null;
    var caption = figure ? figure.querySelector('.pe-shot__caption') : null;

    var dialogChip = dialog.querySelector('#peLightboxChip');
    dialogChip.textContent = chip ? chip.textContent : '';
    dialogChip.className = 'pe-chip' + (chip && chip.classList.contains('pe-chip--after') ? ' pe-chip--after' : '');
    dialog.querySelector('#peLightboxTitle').textContent = title ? title.textContent : '';
    dialog.querySelector('#peLightboxCaption').textContent = caption ? caption.textContent : '';

    var img = dialog.querySelector('#peLightboxImg');
    img.src = link.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    dialog.querySelector('.pe-lightbox__media').scrollTop = 0;

    dialog.showModal();
    document.documentElement.classList.add('pe-lightbox-open');
    dialog.querySelector('.pe-lightbox__close').focus({ preventScroll: true });
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest ? event.target.closest('.pe-shot__media') : null;
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    openLightbox(link);
  });
})();
