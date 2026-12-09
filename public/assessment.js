export const steps = [
  { title: 'Идея игры', icon: '✦', summary: 'Выбери свой мир' },
  { title: 'План игры', icon: '🧩', summary: 'Собери схему' },
  { title: 'Сцена', icon: '🏞️', summary: 'Подбери два фона' },
  { title: 'Цикл', icon: '🔁', summary: 'Оживи героя' },
  { title: 'Встреча героев', icon: '💬', summary: 'Подружи персонажей' },
  { title: 'Моя игра', icon: '🏁', summary: 'Запусти и отправь' },
];

export const choices = {
  format: {
    quest: { label: 'Квест', icon: '🗺️', detail: 'Сюжетное приключение: участники проходят цепочку заданий, чтобы достичь конкретной цели.' },
    game: { label: 'Игра', icon: '🎮', detail: 'Деятельность с заданными правилами, где важны процесс, преодоление вызовов и общение.' },
    cartoon: { label: 'Мультфильм', icon: '🎬', detail: 'Анимационный фильм, где рисунки или модели «оживают» за счёт смены кадров и костюмов.' },
  },
  theme: {
    alatau: { label: 'Тайна гор Алатау', icon: '🏔️', detail: 'Пройди горную тропу и передай карту другу.' },
    space: { label: 'Миссия «Байконур»', icon: '🚀', detail: 'Стартуй с космодрома и передай сигнал на Луну.' },
    steppe: { label: 'Степное приключение', icon: '🌷', detail: 'Отправляйся через цветущую степь к юрте у реки.' },
    tech: { label: 'Школа будущего', icon: '⚡', detail: 'Испытай умного героя в лаборатории и парке.' },
  },
  hero: {
    bars: { label: 'Снежный барс', icon: '🐆', detail: 'Хранитель гор' },
    aidana: { label: 'Айдана', icon: '👧', detail: 'Изобретательница' },
    arman: { label: 'Арман', icon: '🧑‍🚀', detail: 'Исследователь' },
    berkut: { label: 'Беркут', icon: '🦅', detail: 'Степной орёл' },
    robot: { label: 'Робот Дос', icon: '🤖', detail: 'Умный помощник' },
    fox: { label: 'Лисичка Корсак', icon: '🦊', detail: 'Следопыт' },
  },
  background: {
    valley: { label: 'Горная долина', icon: '🏔️' },
    lake: { label: 'Горное озеро', icon: '🏞️' },
    baikonur: { label: 'Космодром', icon: '🚀' },
    moon: { label: 'Лунная станция', icon: '🌕' },
    steppe: { label: 'Весенняя степь', icon: '🌷' },
    yurt: { label: 'Юрта у реки', icon: '⛺' },
    lab: { label: 'Робо-лаборатория', icon: '🔬' },
    park: { label: 'Умный парк', icon: '🏙️' },
  },
  block: {
    start: { label: 'Старт', icon: '▶', style: 'event' },
    repeat: { label: 'Повторить 3 раза', icon: '↻', style: 'loop' },
    step: { label: 'Сделать шаг', icon: '➜', style: 'motion' },
    costume: { label: 'Сменить костюм', icon: '✦', style: 'looks' },
    end: { label: 'Конец', icon: '■', style: 'event' },
    say: { label: 'Сказать «Привет!»', icon: '●', style: 'looks' },
  },
  collectible: {
    gems: { label: 'Кристаллы', icon: '💎', items: ['💎', '💎', '💎'] },
    stars: { label: 'Звёзды', icon: '⭐', items: ['⭐', '🌟', '✨'] },
    apples: { label: 'Яблоки', icon: '🍎', items: ['🍎', '🍏', '🍎'] },
    coins: { label: 'Монетки', icon: '🪙', items: ['🪙', '🪙', '🪙'] },
  },
  cue: {
    message: { label: 'По сигналу', icon: '📨', detail: 'Герой отправляет сигнал. Друг отвечает, когда получает его.' },
    touch: { label: 'При касании', icon: '🤝', detail: 'Герой подходит к другу. Друг отвечает, когда они встречаются.' },
  },
};

export const criteria = [
  { key: 'words', title: 'Алгоритм словами', goal: '3.4.1.1', descriptors: ['Своими словами называет два действия героя в верном порядке.', 'Указывает, что оба действия повторяются три раза.'] },
  { key: 'diagram', title: 'Графическая схема', goal: '3.4.1.1', descriptors: ['Размещает «Старт», «Повторить 3 раза» и «Конец» в правильном порядке.', 'Помещает шаг и смену костюма внутрь цикла в правильном порядке.'] },
  { key: 'repeat', title: 'Цикл по сценарию', goal: '3.4.2.1', descriptors: ['Настраивает три повторения.', 'Помещает шаг первым действием повторения.'] },
  { key: 'backgrounds', title: 'Фоны сцены', goal: '3.2.4.1', descriptors: ['Выбирает начальный фон.', 'Задаёт другой фон, который включается после цикла.'] },
  { key: 'characters', title: 'Персонажи', goal: '3.4.2.2', descriptors: ['Выбирает главного героя.', 'Добавляет второго, отличающегося от первого, героя.'] },
  { key: 'interaction', title: 'Взаимодействие', goal: '3.4.2.2', descriptors: ['Выбирает способ, по которому второй герой начинает действие.', 'Задаёт реплику второго героя после сигнала или касания.'] },
  { key: 'costumes', title: 'Смена костюма', goal: '3.4.2.1 · 3.4.2.2', descriptors: ['Добавляет смену костюма в тело цикла.', 'Ставит смену костюма сразу после шага.'] },
];

export const maxScore = criteria.reduce((total, item) => total + item.descriptors.length, 0);

export function suggestScores(data = {}) {
  const diagram = Array.isArray(data.diagram) ? data.diagram : [];
  const actions = Array.isArray(data.actions) ? data.actions : [];
  const repeat = diagram.indexOf('repeat');
  const end = diagram.lastIndexOf('end');
  const body = repeat < 0 || end <= repeat ? [] : diagram.slice(repeat + 1, end);
  const firstBackground = Object.hasOwn(choices.background, data.background1);
  const nextBackground = Object.hasOwn(choices.background, data.background2);
  const firstHero = Object.hasOwn(choices.hero, data.hero);
  const secondHero = Object.hasOwn(choices.hero, data.partner);
  const hasCue = Object.hasOwn(choices.cue, data.cue);
  return [
    null,
    Number(diagram[0] === 'start' && repeat === 1 && end === diagram.length - 1 && end > repeat)
      + Number(body.length === 2 && body[0] === 'step' && body[1] === 'costume'),
    Number(data.count === 3) + Number(actions[0] === 'step'),
    Number(firstBackground) + Number(nextBackground && data.background1 !== data.background2 && firstBackground),
    Number(firstHero) + Number(firstHero && secondHero && data.hero !== data.partner),
    Number(hasCue) + Number(hasCue && firstHero && secondHero && data.hero !== data.partner && Boolean(data.dialogue?.trim?.())),
    Number(actions.includes('costume')) + Number(actions.some((action, i) => action === 'costume' && actions[i - 1] === 'step')),
  ];
}
