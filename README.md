# Портфолио Дмитрия Маринина — версия для GitHub Pages

Это статическая сборка портфолио: HTML, CSS и локальные ассеты. Сборка не требует Node.js, базы данных или серверной части — достаточно загрузить содержимое папки в репозиторий.

## Что уже сделано

- Все внутренние ссылки проверены: 14 кейсов (13 коммерческих проектов и собственный AI-концепт) и живые прототипы открываются.
- Картинки переведены в WebP и уменьшены до разумных размеров: обложка `t1-transactions` была 7,7 МБ, стала ~0,1 МБ. Внешние фото с Unsplash в прототипах скачаны локально.
- Видео для хиро-блока перекодировано без аудиодорожки: 3,25 МБ → ~1,3 МБ, с ключевым кадром каждые 0,5 с — скролл-скраббинг стал заметно отзывчивее (перемотка ~4 мс вместо ~80 мс).
- Tailwind CSS собран локально для каждой страницы (`assets/css/tailwind-*.css`), CDN-скрипт `cdn.tailwindcss.com` больше не используется.
- Шрифты Manrope, Inter, JetBrains Mono и Roboto лежат в `assets/fonts/` (WOFF2) и подключены через `assets/css/fonts.css`. Внешних запросов к Google Fonts нет: фирменная типографика и моноширинные цифры работают у посетителей из России и в офлайне.
- Добавлены `favicon.svg`, `apple-touch-icon.png`, `og-cover.png`.
- Добавлены базовые meta-теги, Open Graph и Twitter Card.
- Добавлены `404.html` (сама определяет корень сайта, в том числе для `/REPO/`), `robots.txt` и `.nojekyll` (важно для GitHub Pages).
- Старые страницы вне текущего архива (`architecture`, `messenger`, `uc`, `perekrestok-redesign`, `_pk1`) в сборку не включены.
- Убраны неиспользуемые дубли и битые ссылки на логотипы.
- Добавлена альтернативная версия `room.html`: процедурная 3D-комната на локальном Three.js, стилизованный аватар, перемещение по клику и WASD, шесть разделов, 13 коммерческих кейсов и самостоятельный AI-концепт, контакты и резюме. Предусмотрены мобильная раскладка, reduced motion и HTML-фолбэк при недоступном WebGL.
- Добавлены отзывы заказчиков: на главной после архива кейсов — блок «Что говорят заказчики» с 4 выбранными цитатами из разных компаний, на всех 13 страницах кейсов — полный отзыв с ролью и компанией сразу после блока «Главное за 30 секунд». Тексты цитат сверены с исходником; правки — `review-2026-12-23/customer-voices/add_customer_voices.py`.
- Аватар доработан по исходному портрету: локальная фотопроекция лица, текстурированные волосы, очки и одежда. Добавлены суставные иерархические анимации — ходьба с коленями и руками, дыхание, моргание, приветствие, осмотр архива, Design Review, работа за верстаком и другие контекстные жесты. Скорость не зависит от FPS; при слабом рендере разрешение адаптивно снижается. Полный skinning/img2 rig-gate не заявляется.
- Подключена Яндекс Метрика (счётчик `115406203`): просмотры всех страниц, Вебвизор, карта скроллинга и 9 JavaScript-целей для кейсов, прототипов, резюме, контактов и глубины чтения. Схема событий, ограничения и недельный сценарий анализа — в [ANALYTICS.md](./ANALYTICS.md).

## Как опубликовать на GitHub Pages

1. Создайте репозиторий на GitHub. Для личного сайта удобно назвать его `username.github.io`, для проекта — любым другим именем.
2. Загрузите **содержимое** папки `deploy` в корень репозитория (не саму папку `deploy`).
   - Через веб-интерфейс GitHub: `Add file → Upload files`, перетащите файлы и папки.
   - Или через Git:
     ```bash
     git init
     git add .
     git commit -m "Portfolio"
     git branch -M main
     git remote add origin https://github.com/USERNAME/REPO.git
     git push -u origin main
     ```
3. Откройте `Settings → Pages`.
4. В разделе `Build and deployment` выберите `Deploy from a branch`.
5. Укажите ветку `main` и папку `/ (root)`, сохраните.
6. Через 1–2 минуты сайт будет доступен по адресу:
   - `https://USERNAME.github.io/` — если репозиторий называется `USERNAME.github.io`;
   - `https://USERNAME.github.io/REPO/` — если это обычный репозиторий.

Все ссылки в сборке относительные, поэтому она работает и в корне домена, и в подпапке `/REPO/`.

## Что нужно добавить вручную

### 1. PDF-резюме

Файл уже лежит в сборке: `assets/docs/CV_Dmitry_Marinin_RU.pdf` (207 КБ). На него ведёт кнопка «Резюме PDF» на главной (скачивается как `Marinin_Dmitry_Lead_UX_UI_Designer_CV.pdf`). Если захотите обновить резюме — просто замените файл, сохранив имя.

### 2. Абсолютные URL для соцсетей (после публикации)

Сейчас `og:image` и `twitter:image` указывают на относительный путь `assets/og-cover.png`. Для корректных превью в Telegram, LinkedIn и X замените их на абсолютный адрес, например:

```html
<meta property="og:image" content="https://USERNAME.github.io/REPO/assets/og-cover.png" />
<meta name="twitter:image" content="https://USERNAME.github.io/REPO/assets/og-cover.png" />
```

Также после публикации можно добавить:

```html
<link rel="canonical" href="https://USERNAME.github.io/REPO/" />
```

и `sitemap.xml` с абсолютными адресами страниц.

### 3. Свой домен (опционально)

Если нужен собственный домен:

1. `Settings → Pages → Custom domain`.
2. Укажите домен и создайте `CNAME`-запись у регистратора.
3. GitHub сам создаст файл `CNAME` в репозитории.

## Шрифты

Все гарнитуры сайта отдаются с того же GitHub Pages, без обращений к внешним CDN:

| Семейство | Файлы | Диапазон весов | Где используется |
| --- | --- | --- | --- |
| Inter | `assets/fonts/inter-cyrillic.woff2`, `inter-latin.woff2` | 300–700, variable | основной текст, интерфейсы кейсов |
| Manrope | `assets/fonts/manrope-cyrillic.woff2`, `manrope-latin.woff2` | 300–800, variable | крупные заголовки портфолио |
| JetBrains Mono | `assets/fonts/jetbrains-mono-cyrillic.woff2`, `jetbrains-mono-latin.woff2` | 400–700, variable | метрики, лейблы, код |
| Roboto | `assets/fonts/roboto-cyrillic.woff2`, `roboto-latin.woff2` | 400–700, variable | Android-прототипы МТСД и «Перекрёстка» |

В каждом WOFF2 — вариативный шрифт, урезанный до реально используемых весов и двух наборов символов: кириллицы и латиницы с пунктуацией, цифрами, валютой и символами страниц. Знак рубля `₽` включён в латинский сабсет (в стандартных сабсетах Google его нет). Если в новых материалах появятся символы вне этих наборов, для них сработает системный fallback — проверьте такие места или пересоберите сабсеты.

Подключение задаётся в `assets/css/fonts.css`: у каждого `@font-face` есть `font-display: swap`, диапазон `font-weight` и `unicode-range`. На главной, в 3D-комнате и кейсах предзагружаются только основные кириллические файлы; браузер не скачивает гарнитуру, которой нет в разметке страницы. Все пути относительные, поэтому сборка работает и в корне домена, и в подпапке `/REPO/`.

Исходники — официальные вариативные TTF из [google/fonts](https://github.com/google/fonts) (каталоги `ofl/inter`, `ofl/manrope`, `ofl/jetbrainsmono`, `ofl/roboto`). Файлы собраны через `fontTools` (Google Fonts не участвует в отдаче). Тексты лицензий SIL Open Font License лежат в `assets/fonts/licenses/`; перечень источников и сабсетов — в `assets/fonts/README.md`.

## Фото товаров в демо «Перекрёсток»

В демо `cases/perekrestok-demo.html` вместо векторных заглушек стоят локальные фото из `assets/img/perekrestok/products/` (внешних запросов нет). Все фото — WebP 512×512 с прозрачным фоном (вырезаны из исходников Wikimedia Commons), чтобы крупное фото в карточке товара лежало на любом фоне без белого прямоугольника:

| Файл | Источник | Автор | Лицензия |
| --- | --- | --- | --- |
| `danone-5.webp` | [File:Magerquark.jpg](https://commons.wikimedia.org/wiki/File:Magerquark.jpg) | Elskeletto | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `zelenaya-grain.webp` | [File:Творог ТМ Cело Зелёное, Удмуртия, Глазов-молоко 01.jpg](https://commons.wikimedia.org/wiki/File:%D0%A2%D0%B2%D0%BE%D1%80%D0%BE%D0%B3_%D0%A2%D0%9C_C%D0%B5%D0%BB%D0%BE_%D0%97%D0%B5%D0%BB%D1%91%D0%BD%D0%BE%D0%B5,_%D0%A3%D0%B4%D0%BC%D1%83%D1%80%D1%82%D0%B8%D1%8F,_%D0%93%D0%BB%D0%B0%D0%B7%D0%BE%D0%B2-%D0%BC%D0%BE%D0%BB%D0%BE%D0%BA%D0%BE_01.jpg) | Retired electrician | CC0 |
| `prostokvashino-curd.webp` | [File:Творог ТМ Молочный знак, Брянская область, Клинцовский район, пос.Первого Мая 02.jpg](https://commons.wikimedia.org/wiki/File:%D0%A2%D0%B2%D0%BE%D1%80%D0%BE%D0%B3_%D0%A2%D0%9C_%D0%9C%D0%BE%D0%BB%D0%BE%D1%87%D0%BD%D1%8B%D0%B9_%D0%B7%D0%BD%D0%B0%D0%BA,_%D0%91%D1%80%D1%8F%D0%BD%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D0%B1%D0%BB%D0%B0%D1%81%D1%82%D1%8C,_%D0%9A%D0%BB%D0%B8%D0%BD%D1%86%D0%BE%D0%B2%D1%81%D0%BA%D0%B8%D0%B9_%D1%80%D0%B0%D0%B9%D0%BE%D0%BD,_%D0%BF%D0%BE%D1%81.%D0%9F%D0%B5%D1%80%D0%B2%D0%BE%D0%B3%D0%BE_%D0%9C%D0%B0%D1%8F_02.jpg) | Retired electrician | CC0 |
| `cream-cheese.webp` | [File:2019-10-12 15 30 50 A closed carton of Harris Teeter Plain Cream Cheese Spread…](https://commons.wikimedia.org/wiki/File:2019-10-12_15_30_50_A_closed_carton_of_Harris_Teeter_Plain_Cream_Cheese_Spread_in_the_Dulles_section_of_Sterling,_Loudoun_County,_Virginia.jpg) | Famartin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `bananas.webp` | [File:Bananas (white background).jpg](https://commons.wikimedia.org/wiki/File:Bananas_(white_background).jpg) | Justus Blümer | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `ciabatta.webp` | [File:Pains 2624.JPG](https://commons.wikimedia.org/wiki/File:Pains_2624.JPG) | Daniel*D | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `avocado.webp` | [File:Avocado Hass - single and halved.jpg](https://commons.wikimedia.org/wiki/File:Avocado_Hass_-_single_and_halved.jpg) | Ivar Leidus | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

Фото иллюстративные: на упаковках видны другие марки (Speisequark, «Село Зелёное», «Молочный знак», Harris Teeter), а названия товаров в демо — вымышленные или взяты для сценария. Для лицензий CC BY / CC BY-SA при публикации сохраняйте эту таблицу (или ссылку на неё) как указание авторства; файлы Creative Commons можно заменить своими фото без изменения кода — достаточно положить их под теми же именами (оптимально WebP 512×512 с прозрачным фоном и отступами ~3–4% по краям).

## Локальная проверка

Откройте `index.html` в браузере. Для проверки именно в условиях сайта можно запустить любой статический сервер в папке `deploy`, например:

```bash
npx serve .
```

или

```bash
python -m http.server 8000
```

## Структура

```
index.html                  — главная
room.html                   — альтернативная 3D-версия портфолио
avatar-1.webp               — исходный портрет для терминала в 3D-комнате
cases/                      — 13 коммерческих кейсов, AI-концепт и интерактивные прототипы
assets/css/                 — локально собранный Tailwind CSS (по файлу на страницу)
assets/css/fonts.css        — @font-face для локальных шрифтов
assets/fonts/               — WOFF2-сабсеты Inter, Manrope, JetBrains Mono, Roboto и их лицензии
assets/img/                 — обложки, скриншоты и аватары (WebP)
assets/video/               — видео для хиро-блока
assets/js/                  — прототипы, модули 3D-комнаты и portfolio-analytics.js (события Метрики)
assets/vendor/three/        — локальный Three.js и лицензия
assets/docs/                — сюда положить PDF-резюме
assets/og-cover.png         — обложка для соцсетей
assets/favicon.svg          — иконка сайта
assets/apple-touch-icon.png — иконка для iOS
404.html                    — страница ошибки
robots.txt                  — правила для поисковиков
.nojekyll                   — отключает Jekyll на GitHub Pages
README.md                   — эта инструкция (в репозиторий можно не загружать)
ANALYTICS.md                — схема событий Метрики и инструкция по анализу портфолио
```

## Полный офлайн

Шрифты уже входят в сборку, поэтому для типографики интернет не нужен. Для полностью офлайн-просмотра запустите локальный сервер из папки `deploy` (см. «Локальная проверка» выше) — открытие через `file://` может ограничивать загрузку шрифтов в некоторых браузерах.
