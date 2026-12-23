export const ZONE_ORDER = ['cases', 'about', 'leadership', 'skills', 'experience', 'contacts'];

export const ZONE_META = {
  cases: {
    nav: 'Кейсы',
    label: 'Архив кейсов',
    kicker: '14 проектов · 5 направлений',
    title: 'Проекты, которые можно потрогать',
  },
  about: {
    nav: 'Обо мне',
    label: 'Личный терминал',
    kicker: 'Lead UX/UI Designer · Design Lead',
    title: 'Дмитрий Маринин',
  },
  leadership: {
    nav: 'Лидерство',
    label: 'Стол Design Review',
    kicker: 'Leadership · DesignOps',
    title: 'Играющий тренер, а не только процессы',
  },
  skills: {
    nav: 'Стек',
    label: 'Верстак прототипов',
    kicker: 'UI · UX · AI · Код',
    title: 'От исследования до живого прототипа',
  },
  experience: {
    nav: 'Опыт',
    label: 'Маршрутная линия',
    kicker: '9,5 лет в UX/UI · 2017—2026',
    title: 'Опыт работы и образование',
  },
  contacts: {
    nav: 'Контакты',
    label: 'Пульт связи',
    kicker: 'Москва · Гибрид / удалённо',
    title: 'Давайте обсудим задачу',
  },
};

export const CASES = [
  {
    slug: 'umbrella', company: 'Т1', meta: 'Лид-дизайнер · 2022–2026',
    title: 'Зонтичная система мониторинга (ЗСМ)',
    summary: 'Новая ИА портала, разбор инцидентов и ассистент порогов; в прототипе — 6 пошаговых сценариев S1–S6.',
    cover: './assets/img/t1-umbrella-cover.webp', url: './cases/umbrella.html',
    metrics: [['−47%', 'MTTR'], ['44→18%', 'Шум алертов'], ['76 / 100', 'SUS']],
  },
  {
    slug: 'capacity', company: 'Т1', meta: 'Лид-дизайнер · 2024–2026',
    title: 'Сфера.Мощности — прогноз ИТ-ресурсов',
    summary: 'Графики исчерпания ресурсов, матрица связности и стресс-тест «Что если».',
    cover: './assets/img/t1-capacity-1.webp', url: './cases/capacity.html',
    metrics: [['33→≥80%', 'Дата дефицита'], ['69 / 100', 'SUS до'], ['≈45 млн ₽', 'Экономия / год']],
  },
  {
    slug: 'transactions', company: 'Т1', meta: 'Лид-дизайнер · 2023–2026',
    title: 'Транзакционный мониторинг бизнес-сервисов',
    summary: 'Сквозная трассировка, визуальная карта склейки и кликабельный JSON-конструктор.',
    cover: './assets/img/t1-transactions-1.webp', url: './cases/transactions.html',
    metrics: [['83 / 100', 'SUS'], ['98,4%', 'Склейка КИ'], ['4 шага', 'До КТ']],
  },
  {
    slug: 'ai-support', company: 'Т1', meta: 'Лид-дизайнер · 2024–2026',
    title: 'ИИ для поддержки — управление моделями',
    summary: 'Консоль для 6 модулей ИИ: контроль дрейфа, ассистент порога и поэтапный запуск.',
    cover: './assets/img/t1-ai-support-cover.webp', url: './cases/ai-support.html',
    metrics: [['6 модулей', 'Консоль'], ['81 / 100', 'SUS'], ['1 клик', 'Дообучение']],
  },
  {
    slug: 'watchman', company: 'Т1', meta: 'Лид-дизайнер · 2024–2026',
    title: 'Вочман — тепловая карта процессов',
    summary: 'Тепловая матрица и граф процессов по стандарту ЗСМ с компактным режимом для платформы.',
    cover: './assets/img/watchman-1.webp', url: './cases/watchman.html',
    metrics: [['×2,0', 'Поиск узких мест'], ['81 / 100', 'SUS'], ['6 паттернов', 'В стандарт']],
  },
  {
    slug: 'sputnik', company: 'Т1', meta: 'Lead UX/UI Designer · MVP · 2026',
    title: 'ИИ-ассистент «Спутник» в экосистеме Т1 Сфера',
    summary: 'Контекстный ассистент с привязкой к объектам на экране, управлением UI и видимыми расчётами.',
    cover: './assets/img/t1-sputnik-watchman-cover.webp', url: './cases/sputnik.html',
    metrics: [['12 сценариев', '3 продукта'], ['−68%', 'Подготовка отчёта'], ['82 / 100', 'SUS']],
  },
  {
    slug: 'efr', company: 'РСХБ Интекс', meta: 'UX/UI-дизайнер · 2021',
    title: 'Единое фронтальное решение (АРМ)',
    summary: 'Банковские модули в едином окне: полевые наблюдения, прототип и UI Kit на 65+ компонентов.',
    cover: './assets/img/rshb-efr-cover.webp', url: './cases/efr.html',
    metrics: [['−30%', 'Шагов'], ['−42%', 'Время приёма'], ['84 / 100', 'SUS']],
  },
  {
    slug: 'light-front', company: 'РСХБ Интекс', meta: 'UX/UI-дизайнер · 2021',
    title: 'Легкий Фронт — планшетный АРМ',
    summary: 'Приложение для выездного менеджера: Material 3, биометрия, подпись и оффлайн-очередь.',
    cover: './assets/img/rshb-lightfront-cover.webp', url: './cases/light-front.html',
    metrics: [['6,7 мин', 'Выдача карты'], ['4 шага', 'Без бумаги'], ['86 / 100', 'SUS']],
  },
  {
    slug: 'perekrestok', company: 'X5 Retail Group', meta: 'Product Designer · iOS & Android · 2020–2021',
    title: 'Перекрёсток — быстрая доставка',
    summary: 'Геозоны, краевые состояния остатков, замены, режим «В магазине» и 29-страничный UI Kit.',
    cover: './assets/img/x5-perekrestok-cover.webp', url: './cases/perekrestok.html',
    metrics: [['до 45 мин', 'Доставка'], ['29 стр.', 'UI Kit'], ['6 сценариев', 'Продуктовых контуров']],
  },
  {
    slug: 'mtsd', company: 'ИнфоТеКС', meta: 'UX/UI-дизайнер · Android · 2017–2020',
    title: 'Терминал проводника МТСД',
    summary: 'Редизайн промышленного терминала: полевые рейсы, 2D-сканер «светофор» и схема 36 мест.',
    cover: './assets/img/infotecs-mtsd-1.webp', url: './cases/mtsd.html',
    metrics: [['−45,6%', 'Время посадки'], ['7 → 3', 'Шагов'], ['82 / 100', 'SUS']],
  },
  {
    slug: 'vipnet-connect', company: 'ИнфоТеКС', meta: 'UX/UI-дизайнер · Cross-platform · 2018–2020',
    title: 'ViPNet Connect — корпоративный мессенджер',
    summary: 'Видимое шифрование, различимые статусы вызовов и понятное удаление файлов на трёх ОС.',
    cover: './assets/img/infotecs-vipnet-connect-cover.webp', url: './cases/vipnet-connect.html',
    metrics: [['0 → 100%', 'Защита в чате'], ['62 → 84', 'SUS'], ['3 ОС', 'iOS, Android, ПК']],
  },
  {
    slug: 'quantum-phone', company: 'ИнфоТеКС', meta: 'UX/UI-дизайнер · Hardware UI · 2019–2020',
    title: 'ViPNet Quantum Phone — квантовый телефон',
    summary: 'Интерфейс настольного аппарата квантовой связи: защита вызова, UX-аудит и 10 тестовых сессий.',
    cover: './assets/img/infotecs-qphone-cover.webp', url: './cases/vipnet-qphone.html',
    metrics: [['82%', 'Задач без помощи'], ['71 / 100', 'SUS'], ['12 BLF', 'Аппаратный контур']],
  },
  {
    slug: 'vipnet', company: 'ИнфоТеКС', meta: 'UX/UI-дизайнер · Endpoint Protection · 2019–2020',
    title: 'ViPNet Endpoint Protection',
    summary: 'Пересчёт статуса, матрица Firewall, группировка повторов в журнале и контроль USB.',
    cover: './assets/img/vipnet-epp-cover.webp', url: './cases/vipnet.html',
    metrics: [['46 → 68+', 'SUS'], ['975 → 1', 'Шум в журнале'], ['7 → 3', 'Шагов в USB-флоу']],
  },
  {
    slug: 'ai-concepts', company: 'Собственные инициативы / AI', meta: 'AI-концепт · 2026',
    title: 'AI-ассистент и Bento-апсейл для Битрикс24',
    summary: 'Самостоятельный концепт промо-попапа AI-ассистента и Bento-апсейла тарифа: сценарий, 3D-графика и интерактивный прототип.',
    cover: './assets/img/bitrix24-ai-concept-cover.webp', url: './cases/ai-concepts.html',
    metrics: [['2 экрана', 'Попап + Bento'], ['3D-графика', '3 рендера'], ['1 прототип', 'HTML/CSS/JS']],
  },
];

export const EXPERIENCE = [
  {
    period: 'Дек 2021 — н.в. · 5 лет', company: 'Т1, IT-интегратор',
    role: 'Middle → Lead UX/UI Designer',
    text: 'Возглавил группу из 3 дизайнеров и расширил направление до 7 специалистов. Унифицировал 5 систем платформы «Сфера», запустил ЗСМ, консоль ИИ для поддержки и MVP ассистента «Спутник».',
  },
  {
    period: 'Мар 2021 — Дек 2021 · 9 мес.', company: 'РСХБ Интекс',
    role: 'UX/UI Designer',
    text: 'Спроектировал с нуля десктопный АРМ ЕФР и планшетный Android-АРМ «Легкий Фронт» для выездных менеджеров: от полевых наблюдений и CJM до UI Kit.',
  },
  {
    period: 'Авг 2020 — Фев 2021 · 6 мес.', company: 'X5 Retail Group',
    role: 'Product Designer (UX/UI) · «Перекрёсток»',
    text: 'Проектировал мобильное приложение быстрой доставки для iOS и Android: 6 продуктовых контуров и дизайн-система на 29 страниц. Коммерческие метрики защищены NDA.',
  },
  {
    period: 'Июн 2017 — Авг 2020 · 3 г. 2 мес.', company: 'ИнфоТеКС',
    role: 'UX/UI Designer',
    text: '100+ экранов для 5 продуктов на Web, Desktop, Mobile и Hardware UI: МТСД, ViPNet Connect, Quantum Phone и Endpoint Protection.',
  },
];

export const TOOL_GROUPS = [
  { title: 'Дизайн и системы', tools: ['Figma', 'Pixso', 'Tokens Studio', 'Storybook', 'Material 3', 'Apple HIG'] },
  { title: 'Исследования', tools: ['Miro', 'FigJam', 'Maze', 'Dovetail', 'Яндекс Метрика'] },
  { title: 'Прототипы и AI', tools: ['HTML / CSS / JS', 'Framer', 'Cursor', 'Claude / Gemini', 'Figma AI'] },
  { title: 'Процессы и хэндофф', tools: ['Jira', 'Confluence', 'Notion', 'YouTrack', 'Dev Mode / GitLab'] },
];
