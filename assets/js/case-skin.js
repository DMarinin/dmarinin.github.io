/* Единая шапка страниц кейсов: фирменный знак + компактный возврат на главную */
(function () {
  'use strict';
  var header = document.querySelector('header');
  if (!header) return;

  var back = header.querySelector('a[href*="index.html#cases"]');
  if (!back || header.querySelector('.skin-brand')) return;

  var brand = document.createElement('a');
  brand.className = 'skin-brand';
  brand.href = '../index.html';
  brand.setAttribute('aria-label', 'Дмитрий Маринин — на главную страницу портфолио');
  brand.innerHTML = '<span class="skin-brand-mark" aria-hidden="true">м</span><span class="skin-brand-name">маринин</span>';
  back.parentNode.insertBefore(brand, back);

  // Прячем длинную хлебную крошку, чтобы шапка оставалась лёгкой на всех ширинах
  var siblings = back.parentNode.children;
  for (var i = 0; i < siblings.length; i++) {
    var el = siblings[i];
    if (el === brand || el === back) continue;
    if (el.tagName === 'A' || el.tagName === 'BUTTON') continue;
    el.classList.add('skin-hide-crumb');
  }

  // Пары «предыдущий / следующий кейс» на планшетах переносятся, а не вылезают за экран
  var duos = document.querySelectorAll('.grid.grid-cols-2.sm\\:flex');
  for (var j = 0; j < duos.length; j++) {
    if (duos[j].querySelectorAll('a').length === 2) duos[j].classList.add('skin-duo');
  }

  // Группы кнопок-фильтров в старых кейсах были помечены role="tablist" без role="tab".
  // Для скринридеров это некорректно: переводим такие контейнеры в role="group".
  var lists = document.querySelectorAll('[role="tablist"]');
  for (var k = 0; k < lists.length; k++) {
    if (!lists[k].querySelector('[role="tab"]')) lists[k].setAttribute('role', 'group');
  }
})();
