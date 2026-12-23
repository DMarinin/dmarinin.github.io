# Т1 Сфера · Единая дизайн-система интерактивных демо

Общие токены и правила для шести демо Т1: **ЗСМ** (`zsm-demo.html`), **Сфера.Мощности** (`capacity-demo.html`),
**Вочман** (`watchman-demo.html`), **Транзакционный мониторинг** (`transactions-demo.html`),
**ИИ для поддержки** (`ai-support-demo.html`) и **ИИ-ассистент «Спутник»** (`sputnik-demo.html`).

Источник истины — один файл: [`assets/css/t1-ds.css`](assets/css/t1-ds.css). Он подключён во всех шести демо
перед инлайн-стилями:

```html
<link rel="stylesheet" href="../assets/css/t1-ds.css" />
<style> ... стили конкретного демо ... </style>
```

Инлайн-стили демо больше не содержат собственных правил фокуса, тостов, анимаций графиков/спарклайнов
и `prefers-reduced-motion` для них — только разметку и специфичные для кейса стили.

---

## 1. Токены

Все токены имеют префикс `--t1-`. Светлая тема — в `:root`, тёмная — в `html[data-theme="dark"], html.dark`.
В демо тёмная тема включается либо классом `html.dark` (ЗСМ, Вочман), либо атрибутом `html[data-theme="dark"]`
(Мощности, Транзакционный мониторинг, ИИ для поддержки, Спутник) — оба варианта покрыты в `t1-ds.css`.

### Поверхности

| Токен | Светлая | Тёмная | Назначение |
|---|---|---|---|
| `--t1-bg-canvas` | `#F4F5F8` | `#0E1016` | фон страницы |
| `--t1-bg-surface` | `#FFFFFF` | `#151822` | карточки, панели, поля |
| `--t1-bg-subtle` | `#F8F9FC` | `#1B1F2D` | вложенные блоки, шапки таблиц |
| `--t1-bg-hover` | `#F1F3F9` | `#222736` | ховер строк/пунктов |
| `--t1-bg-track` | `#EEF1F6` | `#1E222D` | дорожки, нейтральные плашки, info-тост |
| `--t1-bg-input` | `#FFFFFF` | `#12151E` | поля ввода |
| `--t1-bg-disabled` | `#ECEEF5` | `#1D212D` | неактивные контролы |

### Текст и линии

| Токен | Светлая | Тёмная | Назначение |
|---|---|---|---|
| `--t1-text-primary` | `#181B25` | `#F0F3F9` | основной текст |
| `--t1-text-secondary` | `#5A6275` | `#9FA8BC` | подписи, описания |
| `--t1-text-muted` | `#5F6B80` | `#929DB4` | метаданные, placeholder (AA на поверхностях) |
| `--t1-border` | `#E4E7EE` | `rgba(255,255,255,.08)` | хайрлайн-рамки |
| `--t1-border-strong` | `#CFD5E2` | `#374058` | усиленные рамки, разделители |

### Акцент (индиго)

| Токен | Светлая | Тёмная |
|---|---|---|
| `--t1-accent` | `#445ADB` | `#7A92FA` |
| `--t1-accent-rgb` | `68 90 219` | `122 146 250` |
| `--t1-accent-hover` | `#3A4FC7` | `#93A6FB` |
| `--t1-accent-soft` | `rgba(68,90,219,.10)` | `rgba(122,146,250,.16)` |
| `--t1-accent-border` | `rgba(68,90,219,.32)` | `rgba(122,146,250,.38)` |

Полупрозрачные заливки акцента записываются через RGB-токен:
`rgb(var(--t1-accent-rgb) / 0.14)`, а не через отдельный hex/rgba. Для canvas-графиков
значения читаются из CSS-переменных в рантайме (`--t1-accent` и `--t1-accent-rgb`),
поэтому переключение темы меняет и цвет линий без перезагрузки.

### Статусы

У каждого статуса четыре роли: `--t1-<status>` (текст/иконка), `-bg` (фон плашки), `-border` (рамка), `-bar` (сплошная заливка: точки, бары, полосы).
В тёмной теме текст и фоны переопределяются, `-bar` остаются яркими базовыми.

| Статус | Токены | Светлая: текст / фон / рамка / bar | Тёмная: текст / фон |
|---|---|---|---|
| Успех | `--t1-ok*` | `#15803D` / `#ECFDF3` / `#A7F3D0` / `#10B981` | `#4ADE80` / `rgba(34,197,94,.14)` |
| Предупреждение | `--t1-warn*` | `#B45309` / `#FFF7ED` / `#FDE68A` / `#F59E0B` | `#FBBF24` / `rgba(245,158,11,.14)` |
| Критично | `--t1-crit*` | `#B91C1C` / `#FEF2F2` / `#FECACA` / `#EF4444` | `#F87171` / `rgba(239,68,68,.14)` |
| Информация | `--t1-info*` | `#1D4ED8` / `#EFF6FF` / `#BFDBFE` | `#60A5FA` / `rgba(59,130,246,.15)` |
| Бирюзовый | `--t1-teal`, `--t1-teal-bg` | `#0D9488` / `#CCFBF1` | `#14B8A6` / `rgba(20,184,166,.18)` |

Рамки статусов в тёмной теме: `--t1-ok-border`, `--t1-warn-border`, `--t1-crit-border`, `--t1-info-border` — полупрозрачные оттенки того же тона (`.32–.35`).

### Графики

| Токен | Светлая | Тёмная | Назначение |
|---|---|---|---|
| `--t1-chart-grid` | `#EAECF4` | `#242938` | сетка |
| `--t1-chart-axis` | `#9AA1B2` | `#7B839A` | подписи осей |
| `--t1-chart-hist` | `#94A3B8` | `#64748B` | исторические/фоновые столбцы |
| `--t1-chart-blue` | `#3B82F6` | — | синяя серия (факт, медиана) |
| `--t1-chart-green` | `#16A34A` | — | норма |
| `--t1-chart-violet` | `#7C3AED` | — | доп. серия |
| `--t1-chart-amber` | `#F59E0B` | — | предупреждение/порог |
| `--t1-chart-orange` | `#F97316` | — | доп. серия |
| `--t1-chart-red` | `#EF4444` | — | нарушение/порог SLA |
| `--t1-chart-purple` | `#C026D3` | — | доп. серия |

### Возвышение, радиусы, типографика, движение, слои

| Группа | Токены |
|---|---|
| Тени | `--t1-shadow-sm` `0 1px 2px rgba(18,24,38,.04)` · `--t1-shadow-md` `0 8px 24px rgba(18,24,38,.08)` · `--t1-shadow-lg` `0 18px 48px rgba(15,18,30,.16)` (в тёмной теме — глубже, см. файл) |
| Радиусы | `--t1-radius-sm` `6px` · `--t1-radius-md` `10px` · `--t1-radius-lg` `12px` · `--t1-radius-pill` `9999px` |
| Шрифты | `--t1-font-sans` `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` · `--t1-font-mono` `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` |
| Движение | `--t1-dur-fast` `0.15s` · `--t1-dur-base` `0.22s` · `--t1-dur-slow` `0.8s` · `--t1-ease` `cubic-bezier(0.25, 0.6, 0.3, 1)` |
| Слои | `--t1-z-drawer` `90` · `--t1-z-modal` `100` · `--t1-z-toast` `120` |

### Легаси-переменные демо → общие токены

Чтобы не переписывать тысячи обращений в разметке и JS, в каждом демо сохранены его исторические имена,
но в блоках темы они определены как алиасы `var(--t1-*)`. Значения задаются только в `t1-ds.css`.

| Демо | Было → стало |
|---|---|
| ЗСМ | `--bg-canvas/surface/subtle/hover`, `--border*`, `--text-main/sec/muted`, `--primary*`, `--crit-*`, `--warn-*`, `--norm-*` (→ `--t1-ok-*`), `--shadow-*`, `--radius-*`, `--font-*` |
| Мощности | `--bg-*`, `--text-*`, `--border-default/strong/focus`, `--brand*` (→ `--t1-accent*`), `--ok-*`, `--warn-*`, `--crit-*`, `--info-*`, `--shadow-sm`, `--chart-*` |
| Транзакционный мониторинг | `--bg`, `--surface`, `--surface-2`, `--track`, `--border*`, `--text`, `--text-2/3`, `--accent*`, `--ok*`, `--warn*`, `--crit*`, `--info*`, `--shadow-sm/md` |
| ИИ для поддержки | `--bg-canvas/surface/track/hover`, `--border-hairline/strong`, `--text-*`, `--accent*`, `--ok*`, `--warn*`, `--crit*`, `--info*`, `--teal*`, `--shadow-card/float` |
| Вочман | `--bg-*`, `--border*`, `--primary*`, `--text-main/sec/muted`, `--ok-*`, `--warn-*`, `--crit-*`, `--shadow-card/md`, `--radius-card`, `--font-sans` |
| Спутник | `--bg-*`, `--border*`, `--text-*`, `--accent*`, `--green*` (→ `--t1-ok*`), `--blue*` (→ `--t1-info*`), `--amber*` (→ `--t1-warn*`), `--red*` (→ `--t1-crit*`), `--shadow-*`, `--radius-*` |

Специфичные для кейса переменные (размеры шапки, высоты строк, `--heat-*`, `--tooltip-*`, `--code-*`, `--backdrop` и т. п.)
остаются локальными в демо.

---

## 2. Правила

### 2.1. Фокус и активный элемент — одна синяя обводка 2px

- Кнопки, ссылки, любые элементы с `tabindex`: `:focus-visible { outline: 2px solid var(--t1-accent); outline-offset: 2px; }`.
- Поля и селекты (`.input`, `.select`, `.textarea`, `.input-field`, `.input-control`, `.zsm-cell-input`, `.zsm-cell-select`,
  `.search-input`, `.period-select`, `.field-input`): `outline: 2px solid var(--t1-accent); outline-offset: -1px;`.
  Рамка поля при этом не меняет цвет, `box-shadow`-ореол не используется.
- Составные контролы (`.thresh-level-wrap`, `.zsm-level-wrap`, оболочка чата «Спутника» `.input-shell:has(.sputnik-textarea:focus)`)
  получают обводку `2px` с `outline-offset: -1px` на обёртке; вложенный `select`/`textarea` — `outline: none`.
- `input[type="range"]` — обводка `2px` с отступом `2px`.
- Никаких `border-color: accent` + `box-shadow` одновременно с `outline` в правилах фокуса быть не должно.

### 2.2. Всплывающие сообщения (тосты)

- Контейнер: `.toast-stack` или `.toast-container` — `position: fixed; right: 20px; bottom: 20px; z-index: var(--t1-z-toast)`,
  стопка сверху вниз, `flex-direction: column; align-items: flex-end; gap: 8px; max-width: min(440px, calc(100vw - 40px))`.
- Исключения: `.toast-container.above-bar { bottom: 68px; }` (ЗСМ — над нижней панелью), `.toast-container.toast-center` (Спутник — по центру снизу).
- Элемент: `.toast` или `.toast-item` — `display: flex; gap: 8px; padding: 10px 14px; border-radius: var(--t1-radius-md); border: 1px solid transparent; box-shadow: var(--t1-shadow-md); font: 500 13px/1.4 var(--t1-font-sans); animation: t1-toast-in var(--t1-dur-base) ease;`.
- Типы: `toast-success`, `toast-error`, `toast-warning`, `toast-info` — фон/рамка/текст из статусных токенов (`--t1-ok-*`, `--t1-crit-*`, `--t1-warn-*`, `--t1-bg-track` + `--t1-border-strong` + `--t1-text-primary`).
- Поведение в JS (единое в демо): не более 4 тостов в стопке, тип определяется явно или автоклассификатором по тексту,
  скрытие через класс `.out` (`opacity: 0; translateY(6px)`), время показа: ошибка 4200 мс, предупреждение 3600 мс, остальные 3000 мс,
  удаление через 240 мс после `.out`. Тосты не перехватывают клики (`pointer-events: none`).

### 2.3. Графики и мини-тренды

- Спарклайны и тренды — только там, где есть реальная ось времени/динамика (KPI-карточки с историей, таблицы с трендом за период); декоративные не добавляются.
- Линии графиков: `.line-anim` — прорисовка `stroke-dasharray/dashoffset` за `--t1-dur-slow` (`0.8s`) с `--t1-ease`; `.live-pulse` — пульс «живой» точки.
- Спарклайн: `.spark-svg` (блочный, `overflow: visible`), `.spark-line` (`pathLength="1"`, прорисовка `stroke-dashoffset 1 → 0`), `.spark-end` (точка появляется с задержкой `0.5s`),
  обёртка `.trend-cell` (`gap: 8px`), подпись `.trend-delta` (`11px`, `600`, `tabular-nums`), строка `.kpi-spark-row`.
- Толщина линий 1.2–1.8px, исторические столбцы — `--t1-chart-hist` с малой прозрачностью, сетка — `--t1-chart-grid`.

### 2.4. Reduced motion

При `@media (prefers-reduced-motion: reduce)` в `t1-ds.css`: `.line-anim`, `.spark-line` — `animation: none; stroke-dashoffset: 0;`;
`.live-pulse`, `.spark-end` — `animation: none; opacity: 1;`; тосты — без анимации и transition. Новые анимации в демо должны следовать тому же правилу
(отключаться или сразу показывать финальное состояние).

---

## 3. Паттерны компонентов

Классы компонентов остаются локальными в демо, но значения берутся из общих токенов:

- **Кнопки.** Основная — фон `--t1-accent`, текст `#fff`, ховер `--t1-accent-hover`, радиус `8px`, высота `32–36px`, шрифт `600 12.5–13px`.
  Вторичная — фон `--t1-bg-surface`, рамка `--t1-border-strong`, текст `--t1-text-primary`. Призрачная — прозрачная, ховер `--t1-bg-hover`. Иконочная — `28–34px`, радиус `8px`.
- **Карточки и панели.** Фон `--t1-bg-surface`, рамка `1px solid var(--t1-border)`, радиус `--t1-radius-lg` (`12px`), тень `--t1-shadow-sm`.
- **Поля и селекты.** Высота `36px` (компактные `30px`), радиус `8px`, рамка `--t1-border`/`--t1-border-strong`, фон `--t1-bg-surface`/`--t1-bg-input`.
- **Статусные плашки.** Фон `-bg`, текст `--t1-<status>`, рамка `-border`, радиус `6px`/пилюля, `11–12px`, `600`.
- **Вкладки.** Активная — текст `--t1-accent`, нижняя линия `2px` акцентом; неактивная — `--t1-text-secondary`; ховер — `--t1-bg-hover`.
- **Таблицы.** Шапка — фон `--t1-bg-subtle`, текст `--t1-text-muted`, `11–12px`, `600`; строки разделяются `--t1-border`; ховер строки — `--t1-bg-hover`.
- **Правые панели создания, добавления и редактирования.** Единый слой [`assets/css/t1-drawers.css`](assets/css/t1-drawers.css) подключается после локальных стилей всех шести демо Т1. Ширина — `--t1-drawer-width: 740px` (на узком экране — `100vw`), фон — `--t1-bg-canvas`, рамка — `--t1-border`, тень — `--t1-shadow-lg`. Шапка — `18px 22px 12px`, тело — `6px 22px 20px`, футер — `14px 22px`, белая поверхность с верхней линией; заголовок `18px / 700`, кнопка закрытия `30×30`, радиус `8px`. На экранах до 760 px отступы уменьшаются до `16/18` и `12/18`.
- **Шторки/модалки.** Фон `--t1-bg-surface`, тень `--t1-shadow-lg`, затемнение через локальный `--backdrop`/`--drawer-backdrop`; слои — `--t1-z-drawer`/`--t1-z-modal`, тосты всегда выше (`--t1-z-toast`).

---

## 4. Чек-лист для нового демо Т1 или изменений

1. Подключить `../assets/css/t1-ds.css` **до** инлайн-`<style>`.
2. В инлайн-блоках темы (`:root`, тёмная тема) оставить только локальные переменные, а общие определить как `var(--t1-*)`.
   Тёмную тему вешать на `html` (`html.dark` или `html[data-theme="dark"]`).
3. Не добавлять в демо собственные правила `:focus-visible`, обводок фокуса, `box-shadow`-ореолов, стилей/кейфреймов тостов и спарклайнов — использовать общие классы.
4. Проверить в светлой и тёмной теме: фокус с клавиатуры (Tab) даёт одну синюю обводку `2px`; тост нужного типа появляется в правом нижнем углу (Спутник — по центру снизу) и не перехватывает клики; при `prefers-reduced-motion: reduce` анимации отключены.
5. Синтаксис инлайн-скриптов: `node --check` на извлечённом JS; для ЗСМ — сборка из частей и синхронизация корневой копии `cases/`.
6. Обновить обе копии (`deploy/` — публикуемая, `cases/` — корневая) и опубликовать `deploy/` в ветку `main` сайта.
7. Не возвращать старые hex-акценты (`#526BF5`, `#637BF7`) и лишние rgba: все они должны
   приходить из `--t1-accent`, `--t1-accent-rgb` или `--t1-chart-*`.

---

## 5. Состав демо на дизайн-системе

| Демо | Файл | Тёмная тема | Особенности |
|---|---|---|---|
| ЗСМ | `cases/zsm-demo.html` | `html.dark` | 6 сценариев S1–S6, дашборды, коллекции, варрум; тосты `.toast-item`, контейнер `.toast-container` (`.above-bar` над нижней панелью) |
| Сфера.Мощности | `cases/capacity-demo.html` | `html[data-theme="dark"]` | планирование мощностей, тренды в таблице планов; тосты `.toast` |
| Вочман | `cases/watchman-demo.html` | `html.dark` | process mining, canvas-граф процесса; тосты `.toast` |
| Транзакционный мониторинг | `cases/transactions-demo.html` | `html[data-theme="dark"]` | трассировка транзакций, таблицы шаблонов; тосты `.toast` |
| ИИ для поддержки | `cases/ai-support-demo.html` | `html[data-theme="dark"]` | модули и инференс моделей; тосты `.toast-item` |
| ИИ-ассистент «Спутник» | `cases/sputnik-demo.html` | `html[data-theme="dark"]` | чат-ассистент поверх «Вочмана»; тосты `.toast` по центру снизу |
