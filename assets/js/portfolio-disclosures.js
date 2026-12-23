/* Progressive enhancement: fold detailed research tables after the main takeaway. */
(function () {
  'use strict';

  function init() {
    document.querySelectorAll('.table-scroll-region').forEach(function (region) {
      if (region.closest('details.pe-disclosure')) return;

      var hint = region.previousElementSibling;
      if (hint && !hint.matches('[data-table-scroll-hint]')) hint = null;

      var details = document.createElement('details');
      details.className = 'pe-disclosure';

      var summary = document.createElement('summary');
      summary.className = 'pe-disclosure__summary';

      var label = document.createElement('span');
      label.className = 'pe-disclosure__label';
      label.textContent = 'Показать таблицу исследования';

      var meta = document.createElement('span');
      meta.className = 'pe-disclosure__meta';
      meta.textContent = 'Подробные данные';

      summary.appendChild(label);
      summary.appendChild(meta);
      details.appendChild(summary);

      region.parentNode.insertBefore(details, hint || region);
      if (hint) details.appendChild(hint);
      details.appendChild(region);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
