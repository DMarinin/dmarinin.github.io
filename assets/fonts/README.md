# Локальные шрифты портфолио

Здесь лежат единственные файлы шрифтов, которые отдаёт сайт. Внешние запросы к Google Fonts или другим CDN не нужны. Таблица подключений находится в [`../css/fonts.css`](../css/fonts.css).

| Семейство | Файлы | Веса в CSS | Вариативные оси в файле |
| --- | --- | --- | --- |
| Inter | `inter-cyrillic.woff2`, `inter-latin.woff2` | 300–700 | `wght` 300–700, `opsz` 14–32 |
| Manrope | `manrope-cyrillic.woff2`, `manrope-latin.woff2` | 300–800 | `wght` 300–800 |
| JetBrains Mono | `jetbrains-mono-cyrillic.woff2`, `jetbrains-mono-latin.woff2` | 400–700 | `wght` 400–700 |
| Roboto | `roboto-cyrillic.woff2`, `roboto-latin.woff2` | 400–700 | `wght` 400–700 (ширина зафиксирована на 100) |

## Что внутри

- Формат — WOFF2, по одному вариативному файлу на семейство и набор символов. Не дублируются отдельные файлы на каждый вес: браузер интерполирует нужное начертание внутри указанного диапазона.
- Кириллический сабсет: базовый диапазон U+0400–045F в объёме, который поддерживает гарнитура (русский алфавит, украинские и белорусские буквы), знак № и комбинируемое ударение. Знаки препинания и цифры набираются из латинского сабсета.
- Латинский сабсет: базовая латиница U+0020–007E, Latin-1 U+00A0–00FF и только те дополнительные символы, которые реально встречаются в разметке (включая `₽`, `→`, `≈`, `≤`, `≥`, `✓`, `−`, `●`, `★` и т. п.). Это заметно меньше стандартного набора Google Fonts и при этом не теряет рубль.
- Диапазоны `font-weight` ограничены весами, которые использует сайт (см. таблицу). Начертания сверх диапазона не заявлены.
- `font-style` только `normal`: курсивные начертания в дизайне не используются.
- Файлы не переименовывают семейства и не меняют рисунок букв; удалены только неиспользуемые глифы, оси и таблицы.

## Источники и лицензии

Исходники скачаны 23 декабря 2026 года из официального репозитория [`google/fonts`](https://github.com/google/fonts):

- [Inter](https://github.com/google/fonts/tree/main/ofl/inter) — `Inter[opsz,wght].ttf`, лицензия [OFL-Inter.txt](licenses/OFL-Inter.txt);
- [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) — `Manrope[wght].ttf`, лицензия [OFL-Manrope.txt](licenses/OFL-Manrope.txt);
- [JetBrains Mono](https://github.com/google/fonts/tree/main/ofl/jetbrainsmono) — `JetBrainsMono[wght].ttf`, лицензия [OFL-JetBrains-Mono.txt](licenses/OFL-JetBrains-Mono.txt);
- [Roboto](https://github.com/google/fonts/tree/main/ofl/roboto) — `Roboto[wdth,wght].ttf`, лицензия [OFL-Roboto.txt](licenses/OFL-Roboto.txt).

Все четыре семейства распространяются по SIL Open Font License 1.1. Тексты лицензий обязательны к сохранению при публикации; они лежат рядом, в папке `licenses/`.

Сабсеты собраны через `fontTools` (unicodes + `varLib.instancer`). Чтобы добавить вес или символ, проще пересобрать файлы из официальных исходников и обновить соответствующие `unicode-range` и `font-weight` в `../css/fonts.css`; вручную редактировать бинарные WOFF2 не нужно.

## Правила для новых страниц

1. Подключите `assets/css/fonts.css` (из корня) или `../assets/css/fonts.css` (из `cases/`) до собственных стилей.
2. Используйте имена семейств ровно `'Inter'`, `'Manrope'`, `'JetBrains Mono'`, `'Roboto'` и веса из таблицы. Для крупных заголовков портфолио — Manrope, для интерфейсов и текста — Inter.
3. Не возвращайте `<link>` на Google Fonts и не подключайте те же семейства из других CDN: иначе снова появятся внешние запросы и возможный системный fallback.
