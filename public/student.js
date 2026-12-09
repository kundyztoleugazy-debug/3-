import { choices, maxScore, steps } from './assessment.js';
import { characterSvg, sceneSvg, overlaySvg, loginBadges, badgeSvg } from './artwork.js';

const qs = (selector) => document.querySelector(selector);
const landing = qs('#landing');
const workshop = qs('#workshop');
const joinForm = qs('#join-form');
const joinClass = qs('#join-class');
const joinName = qs('#join-name');
const joinError = qs('#join-error');
const logout = qs('#logout');
const classLabel = { A: 'А', B: 'Б', V: 'В', 'А': 'А', 'Б': 'Б', 'В': 'В' };
const palette = ['event', 'motion', 'looks', 'loop', 'event', 'looks'];
const themedBackgrounds = {
  alatau: ['valley', 'lake'],
  space: ['baikonur', 'moon'],
  steppe: ['steppe', 'yurt'],
  tech: ['lab', 'park'],
};
let soundMuted = false;
let tutorOpen = true;
const tutorGuides = [
  'Нажми на одну карточку формата, одну тему и одного главного героя. Когда выберешь — нажми кнопку «Дальше →» внизу.',
  'Сначала напечатай свой план в верхнем поле. Затем нажимай на цветные блоки, чтобы собрать схему. Кнопки ↑ и ↓ меняют порядок блоков, а × удаляет лишний блок.',
  'Нажми на один фон для начала и на другой фон для продолжения. Потом нажми «Дальше →».',
  'Нажми на цифру повторений, а затем добавляй блоки команд внутрь цикла. Справа нажми «▶ Запустить игру», чтобы увидеть результат на экране!',
  'Выбери второго героя, нажми на способ встречи и впиши его реплику в поле ввода. Проверь сценку кнопкой «▶ Запустить игру».',
  'Запусти игру и проверь, всё ли тебе нравится. Придумай название в поле ввода и нажми «Отправить учителю ✓». Файл .sb3 можно скачать для Scratch.',
];
const html = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

let lang = localStorage.getItem('igradel_lang') === 'kz' ? 'kz' : 'ru';
const kzText = {
  joinTitle: 'Оқушының кіруі',
  joinDesc: 'Мұғалім берген карточкаға қара. Сыныбыңды таңда, карточкадағы атыңды жаз да, өз суретіңді бас.',
  classLabel: 'Сыныбың',
  classEmpty: 'Таңда',
  nameLabel: 'Карточкадағы атың',
  pictureLabel: 'Өз суретіңді бас',
  badLogin: 'Сыныбыңды, атыңды және суретіңді карточкамен салыстырып тексер.',
  waitLogin: 'Әрекет тым көп болды. Бірнеше минуттан кейін қайталап көр.',
  connectionError: 'Қосылу мүмкін болмады. Қайта байқап көр.',
  heroTitle: 'Өзіңнің<br><em>алғашқы ойыныңды</em> жаса!',
  heroDesc: 'Әлем мен кейіпкерлерді таңда, блоктармен жандандыр және мұғалімге көрсет.',
  heroBtn: 'Ойынды бастау →',
  routeHead: 'Идеядан ойынға дейін',
  prev: '← Артқа',
  next: 'Келесі →',
  submit: 'Мұғалімге жіберу ✓',
  play: '▶ Ойынды іске қосу',
  tutorHead: 'Тьютор-көмекші: бұл қадамда не істеу керек',
  tutorHide: 'Жасыру',
  tutorShow: 'Көрсету',
  tutorGuides: [
    'Форматты, тақырыпты және басты кейіпкерді бас. Таңдап болған соң төмендегі «Келесі →» батырмасын бас.',
    'Алдымен жоғарғы өріске жоспарыңды жаз. Содан кейін түрлі-түсті блоктарды басып сызба құрастыр. ↑ және ↓ блоктардың орнын ауыстырады, × артық блокты өшіреді.',
    'Бастапқы және келесі көрініс үшін екі түрлі фонды бас. Содан кейін «Келесі →» батырмасын бас.',
    'Қайталау санын таңда, содан кейін цикл ішіне команда блоктарын қос. Оң жақтағы «▶ Ойынды іске қосу» батырмасын басып тексер!',
    'Екінші кейіпкерді, кездесу тәсілін таңда және оның сөзін жаз. «▶ Ойынды іске қосу» батырмасымен тексер.',
    'Ойынды іске қосып тексер. Атауын жазып, «Мұғалімге жіберу ✓» батырмасын бас. Қаласаң .sb3 файлын жүктеп ал.',
  ],
  steps: [
    { title: 'Ойын идеясы', summary: 'Әлеміңді таңда' },
    { title: 'Ойын жоспары', summary: 'Сызба құрастыр' },
    { title: 'Сахна', summary: 'Екі фон таңда' },
    { title: 'Цикл', summary: 'Кейіпкерді қозғалт' },
    { title: 'Кездесу', summary: 'Кейіпкерлерді достастыр' },
    { title: 'Менің ойыным', summary: 'Тексер және жібер' },
  ],
};

let student;
let classOpen = true;
let local = {};
let step = 0;
let saveTimer;
let saveQueue = Promise.resolve(true);
let saveScheduled = false;
let pending = false;
let version = 0;
let saveMessage = '';
let notice = '';
let animation = 0;
let actionBusy = false;
let syncing = false;
let joining = false;

const api = async (path, method = 'GET', body) => {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Не получилось подключиться.'), { result, status: response.status });
  return result;
};

function active() {
  return Boolean(student && classOpen && !['submitted', 'graded'].includes(student.status));
}

function setSession(result) {
  student = result.student;
  classOpen = result.classOpen;
  local = { ...student.data };
  step = student.step;
  pending = false;
  saveMessage = '';
}

function choiceVisual(group, id, icon) {
  if (group === 'hero') return `<span class="choice-svg" aria-hidden="true">${characterSvg(id, false)}</span>`;
  if (group === 'background') return `<span class="choice-thumb" aria-hidden="true">${sceneSvg(id)}</span>`;
  return `<span class="choice-icon" aria-hidden="true">${icon}</span>`;
}

function picker(group, field, label, exclude) {
  const options = Object.entries(choices[group]);
  const recommended = group === 'background' ? themedBackgrounds[local.theme] : undefined;
  if (recommended) options.sort(([left], [right]) => Number(recommended.includes(right)) - Number(recommended.includes(left)));
  return `<fieldset class="pick-group" ${active() ? '' : 'disabled'}>
    <legend>${label}</legend><div class="pick-grid">
    ${options.map(([id, choice]) => `<label class="pick-option" data-value="${id}">
      <input type="radio" name="${field}" value="${id}" ${local[field] === id ? 'checked' : ''} ${id === exclude ? 'disabled' : ''}>
      <span class="pick-contents">${choiceVisual(group, id, choice.icon)}<strong>${choice.label}</strong>${choice.detail ? `<small>${choice.detail}</small>` : ''}</span>
    </label>`).join('')}</div></fieldset>`;
}

function textField(name, label, placeholder, max, multiline = false) {
  const attrib = `id="field-${name}" name="${name}" placeholder="${placeholder}" maxlength="${max}" ${active() ? '' : 'disabled'}`;
  return `<div class="field"><label for="field-${name}">${label}</label>${multiline
    ? `<textarea rows="3" ${attrib}>${html(local[name])}</textarea>`
    : `<input type="text" ${attrib} value="${html(local[name])}">`}</div>`;
}

function blocks(field, allowed, max) {
  const values = Array.isArray(local[field]) ? local[field] : [];
  return `<div class="block-work">
    <h3>Блоки на выбор</h3>
    <div class="block-palette">${allowed.map((key) => {
      const item = choices.block[key];
      return `<button type="button" class="block block-${item.style}" data-add="${key}" data-field="${field}" ${!active() || values.length >= max ? 'disabled' : ''}>${item.icon} ${item.label} <b aria-hidden="true">+</b></button>`;
    }).join('')}</div>
    <h3>${field === 'diagram' ? 'Твоя схема' : 'Действия внутри цикла'}</h3>
    <ol class="script-stack" aria-label="Твоя последовательность">
    ${values.length ? values.map((key, index) => {
      const item = choices.block[key];
      if (!item) return '';
      const loopIndex = values.indexOf('repeat');
      const endIndex = values.lastIndexOf('end');
      const nested = field === 'diagram' && loopIndex >= 0 && index > loopIndex && (endIndex < 0 || index < endIndex);
      return `<li class="${nested ? 'script-nested' : ''}"><span class="block block-${item.style}">${item.icon} ${item.label}</span>
        <span class="script-controls"><button type="button" aria-label="Поднять блок: ${item.label}" data-shift="-1" data-index="${index}" data-field="${field}" ${!active() || index === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" aria-label="Опустить блок: ${item.label}" data-shift="1" data-index="${index}" data-field="${field}" ${!active() || index === values.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" aria-label="Убрать блок: ${item.label}" data-remove data-index="${index}" data-field="${field}" ${active() ? '' : 'disabled'}>×</button></span></li>`;
    }).join('') : '<li class="empty-stack">Нажми на блок выше, чтобы добавить его сюда.</li>'}
    </ol></div>`;
}

function preview() {
  return `<section class="preview-card" aria-labelledby="preview-title">
    <div class="preview-head"><h2 id="preview-title">Экран игры</h2><button type="button" class="sound-toggle" data-action="mute" aria-label="Переключить звук">${soundMuted ? '🔇 Без звука' : '🔊 Звук'}</button></div>
    <div class="game-scene" id="game-scene" data-scene="${html(local.background1 || 'empty')}">
      <div class="scene-backdrop" id="scene-backdrop">${local.background1 ? sceneSvg(local.background1) : ''}</div>
      <div class="scene-overlay" id="scene-overlay">${overlaySvg(local.format)}</div>
      <div class="quest-items" id="quest-items">${local.format === 'quest' || local.format === 'game' ? (choices.collectible[local.collectible || 'gems']?.items || ['💎','💎','💎']).map((ic, idx) => `<span data-q="${idx + 1}">${ic}</span>`).join('') : ''}</div>
      <span class="scene-name" id="scene-name">${choices.background[local.background1]?.label || 'Выбери фон'}</span>
      <span class="scene-hud" id="scene-hud" hidden></span>
      <div class="sprite main-sprite" id="main-sprite" role="img" aria-label="Главный герой">${local.hero ? characterSvg(local.hero, false) : ''}</div>
      <div class="sprite partner-sprite" id="partner-sprite" role="img" aria-label="Второй герой">${local.partner ? characterSvg(local.partner, false) : ''}</div>
      <span class="signal-pulse" id="signal-pulse" hidden>📨</span>
      <span class="speech" id="game-speech" hidden></span>
      <div class="confetti-layer" id="confetti-layer" hidden></div>
    </div>
    <button type="button" class="outline run-button" data-action="play">${lang === 'kz' ? kzText.play : '▶ Запустить игру'}</button>
    <div class="preview-status" id="play-status" aria-live="polite"></div>
  </section>`;
}

function finalSummary() {
  const score = student.scores?.reduce((sum, item) => sum + item, 0);
  if (score !== undefined && student.status === 'graded') {
    return `<div class="result-card"><strong>${score} из ${maxScore} баллов</strong>${student.feedback ? `<p>${html(student.feedback)}</p>` : ''}</div>`;
  }
  if (student.status === 'submitted') return '<div class="result-card"><strong>Игра у учителя!</strong><p>Загляни сюда позже, чтобы увидеть результат.</p></div>';
  return `<div class="field-note">Можешь открыть любой шаг и поправить свою игру. Когда закончишь, отправь её учителю.</div>`;
}

function renderStep() {
  if (step === 0) {
    return `${picker('format', 'format', lang === 'kz' ? 'Форматты таңда: квест, ойын немесе мультфильм' : 'Выбери формат: квест, игра или мультфильм')}
      ${picker('theme', 'theme', 'Выбери тему игры')}
      ${local.format === 'quest' || local.format === 'game' ? picker('collectible', 'collectible', lang === 'kz' ? 'Жолда не жинаймыз?' : 'Что будем собирать по пути?') : ''}
      ${picker('hero', 'hero', lang === 'kz' ? 'Басты кейіпкерді таңда' : 'Выбери главного героя', local.partner)}`;
  }
  const formatScenarios = {
    quest: 'Квест-задание: герой проходит цепочку из 3 контрольных точек на карте — на каждой точке он делает шаг по тропе и меняет костюм (маскировку) 3 раза, чтобы дойти до цели.',
    game: 'Игровое задание: по правилам герой преодолевает 3 препятствия — перепрыгивает барьер (шаг) и меняет костюм для ускорения 3 раза, набирая очки.',
    cartoon: 'Сценарий мультфильма: герой «оживает» за счёт смены кадров — он выходит на сцену (шаг) и меняет позу/кадр (смена костюма) 3 раза перед встречей с другом.',
  };
  if (step === 1) {
    return `<div class="scenario">${formatScenarios[local.format] || formatScenarios.quest}</div>
      ${textField('words', 'Опиши действия героя своими словами', 'Что он делает? Сколько раз?', 500, true)}
      ${blocks('diagram', ['start', 'repeat', 'step', 'costume', 'end', 'say'], 7)}`;
  }
  if (step === 2) {
    const story = choices.theme[local.theme];
    return `${story ? `<div class="scenario">${story.icon} ${story.detail} Можно выбрать любые места для своей истории.</div>` : ''}
      ${picker('background', 'background1', 'Фон в начале игры', local.background2)}
      ${picker('background', 'background2', 'Фон после цикла', local.background1)}`;
  }
  if (step === 3) {
    const runHint = local.format === 'game'
      ? 'Собери команды для прыжков через барьеры и нажми «Запустить», чтобы увидеть счётчик очков.'
      : local.format === 'cartoon'
        ? 'Собери команды для покадровой анимации и нажми «Запустить», чтобы увидеть смену кадров.'
        : 'Собери команды для прохождения точек квеста и нажми «Запустить», чтобы увидеть маршрут.';
    return `<div class="scenario">${runHint}</div>
      <fieldset ${active() ? '' : 'disabled'} class="pick-group"><legend>Сколько раз повторить действия?</legend><div class="number-choices">
      ${[1, 2, 3, 4, 5].map((count) => `<label><input type="radio" name="count" value="${count}" ${count === local.count ? 'checked' : ''}><span>${count}</span></label>`).join('')}
      </div></fieldset>${blocks('actions', ['step', 'costume', 'say'], 4)}`;
  }
  if (step === 4) {
    return `${picker('hero', 'partner', 'Выбери второго героя', local.hero)}
      ${picker('cue', 'cue', 'Как начинается встреча?')}
      ${textField('dialogue', 'Что скажет второй герой?', 'Напиши его реплику', 100)}`;
  }
  return `${finalSummary()}${textField('title', 'Название твоей игры', 'Придумай название', 80)}
    <button class="outline" type="button" data-action="download">↓ Скачать проект Scratch (.sb3)</button>
    <p class="field-note">В редакторе Scratch выбери «Файл → Загрузить с компьютера» и открой этот проект.</p>`;
}

const taskCopy = [
  ['Придумай, где начнётся приключение.', 'Выбери одну тему и одного главного героя.'],
  ['Расскажи, как будет действовать герой.', 'Напиши план, затем нажимай на блоки в том порядке, в котором герой будет их выполнять. Стрелки меняют порядок.'],
  ['У твоей игры будет два места действия.', 'Выбери один фон для старта и другой для конца цикла.'],
  ['Настрой повторение действий.', 'Выбери число повторов и добавь команды внутрь цикла.'],
  ['Добавь друга для главного героя.', 'Выбери другого персонажа, способ встречи и придумай короткую реплику.'],
  ['Твоя игра готова к показу.', 'Нажми «Запустить игру». Когда будешь готов, отправь работу.'],
];

function render(focusHeading = false) {
  animation += 1;
  landing.hidden = Boolean(student);
  workshop.hidden = !student;
  logout.hidden = !student;
  qs('#route-link').hidden = Boolean(student);
  if (!student) return;

  const item = lang === 'kz' ? { ...steps[step], ...kzText.steps[step] } : steps[step];
  const editable = active();
  const statusLabel = ['submitted', 'graded'].includes(student.status) ? 'Отправлено учителю' : 'Черновик сохранён';
  const lockNote = !classOpen ? 'Учитель приостановил работу класса. Черновик можно посмотреть.' : '';
  workshop.innerHTML = `
    <div class="workshop-heading"><p class="eyebrow">МАСТЕРСКАЯ ИГР</p><div class="workshop-title-row"><h1>Твоя мастерская</h1><span class="identity">${html(student.name)} · 3 «${classLabel[student.classId] || html(student.classId)}»</span></div></div>
    <nav class="wizard-nav" aria-label="Шаги мастерской">${steps.map((level, i) => `<button type="button" data-step="${i}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span>${lang === 'kz' ? kzText.steps[i].title : level.title}</button>`).join('')}</nav>
    ${lockNote ? `<p class="lock-note">${lockNote}</p>` : ''}
    <div class="workspace-layout">
      <article class="mission-card" aria-labelledby="mission-title">
        <p class="eyebrow">ШАГ ${step + 1} ИЗ ${steps.length}</p>
        <h2 id="mission-title" tabindex="-1">${item.title}</h2>
        <p class="mission-intro">${taskCopy[step][0]}</p><p class="mission-instruction">${taskCopy[step][1]}</p>
        <div class="tutor-box">
          <div class="tutor-head">
            <span>🤖 <strong>${lang === 'kz' ? kzText.tutorHead : 'Тьютор-помощник: как работать на этом шаге'}</strong></span>
            <button type="button" class="tutor-toggle" data-action="tutor">${tutorOpen ? (lang === 'kz' ? kzText.tutorHide : 'Скрыть') : (lang === 'kz' ? kzText.tutorShow : 'Показать')}</button>
          </div>
          ${tutorOpen ? `<p class="tutor-text">${lang === 'kz' ? kzText.tutorGuides[step] : tutorGuides[step]}</p>` : ''}
        </div>
        ${renderStep()}
        <p class="notice" id="work-notice" role="status" ${notice ? '' : 'hidden'}>${html(notice)}</p>
        <div class="mission-actions">
          <button class="outline" type="button" data-step="${step - 1}" ${step === 0 ? 'disabled' : ''}>${lang === 'kz' ? kzText.prev : '← Назад'}</button>
          ${step < steps.length - 1 ? `<button class="button" type="button" data-step="${step + 1}">${lang === 'kz' ? kzText.next : 'Дальше →'}</button>` : `<button class="button" type="button" data-action="submit" ${editable ? '' : 'disabled'}>${lang === 'kz' ? kzText.submit : 'Отправить учителю ✓'}</button>`}
        </div>
        <p class="save-status" id="save-status" role="status">${html(saveMessage || (pending ? 'Сохраняем…' : statusLabel))}</p>
        <button type="button" class="outline small" data-action="retry" ${pending && saveMessage ? '' : 'hidden'}>Повторить сохранение</button>
      </article>
      ${preview()}
    </div>
    <dialog id="send-dialog" aria-labelledby="send-title"><form method="dialog"><h2 id="send-title">Отправить игру?</h2><p>После отправки учитель увидит готовую работу. Продолжить редактирование можно, если учитель вернёт её.</p><div class="mission-actions"><button class="outline" value="cancel">Продолжить работу</button><button class="button" value="send">Да, отправить</button></div></form></dialog>`;
  if (focusHeading) qs('#mission-title').focus({ preventScroll: true });
}

function showNotice(message) {
  notice = message;
  const node = qs('#work-notice');
  if (!node) return;
  node.hidden = !message;
  node.textContent = message;
}

function updateSaveStatus(message) {
  saveMessage = message;
  const node = qs('#save-status');
  if (node) node.textContent = message || (pending ? 'Сохраняем…' : 'Черновик сохранён');
  const retry = qs('[data-action="retry"]');
  if (retry) retry.hidden = !pending || !message || message === 'Сохраняем…';
}

function scheduleSave() {
  version += 1;
  pending = true;
  saveMessage = '';
  updateSaveStatus('Сохраняем…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 350);
}

function flushSave() {
  clearTimeout(saveTimer);
  if (!active() || !pending) return saveQueue;
  if (saveScheduled) {
    return saveQueue.then((ok) => ok && pending ? flushSave() : ok);
  }
  saveScheduled = true;
  saveQueue = saveQueue.then(async () => {
    try {
      if (!active() || !pending) return !pending;
      const savedVersion = version;
      const result = await api('student/work', 'PATCH', { data: local, step, revision: student.revision });
      student = result.student;
      classOpen = result.classOpen;
      if (savedVersion === version) pending = false;
      updateSaveStatus(pending ? 'Сохраняем…' : '');
      return true;
    } catch (error) {
      if (error.result?.student && error.result.classOpen === false) {
        classOpen = false;
        updateSaveStatus('Класс приостановлен. Последние изменения сохранятся после открытия, если оставить эту страницу.');
        render();
      } else if (error.result?.student && error.status === 409) {
        setSession(error.result);
        showNotice('Открыта более новая версия работы. Проверь сохранённые ответы.');
        render();
      } else {
        updateSaveStatus('Черновик пока не сохранён. Проверь подключение и попробуй ещё раз.');
      }
      return false;
    } finally {
      saveScheduled = false;
    }
  });
  return saveQueue;
}

function updateField(field, value, redraw = true) {
  if (!active()) return;
  local[field] = value;
  scheduleSave();
  if (redraw) render();
}

function playTone(freq, duration = 0.08, type = 'sine') {
  if (soundMuted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = playTone.ctx || (playTone.ctx = new AudioCtx());
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

function celebrate(layer) {
  layer.innerHTML = Array.from({ length: 14 }, (_, i) => {
    const left = 10 + (i * 6.5) % 85;
    const delay = (i % 5) * 0.08;
    const sym = ['✦', '★', '✧', '●'][i % 4];
    const color = ['#ffd166', '#ef476f', '#06d6a0', '#38bdf8'][i % 4];
    return `<span style="left:${left}%;animation-delay:${delay}s;color:${color}">${sym}</span>`;
  }).join('');
  layer.hidden = false;
}

async function play() {
  const id = ++animation;
  const scene = qs('#game-scene');
  const backdrop = qs('#scene-backdrop');
  const hero = qs('#main-sprite');
  const friend = qs('#partner-sprite');
  const bubble = qs('#game-speech');
  const hud = qs('#scene-hud');
  const signal = qs('#signal-pulse');
  const confetti = qs('#confetti-layer');
  const status = qs('#play-status');
  if (!local.hero) {
    status.textContent = 'Сначала выбери главного героя на первом шаге.';
    return;
  }
  const cue = local.cue;
  const actions = Array.isArray(local.actions) ? [...local.actions] : [];
  const count = Math.min(5, Number(local.count) || 0);
  const totalMoves = count * actions.filter((item) => item === 'step').length;
  const shortDelay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 400;
  let moved = 0;
  let costume = false;
  const wait = (multiple = 1) => new Promise((resolve) => setTimeout(resolve, shortDelay * multiple));
  const background = (value) => {
    scene.dataset.scene = value || 'empty';
    backdrop.innerHTML = value ? sceneSvg(value) : '';
    qs('#scene-name').textContent = choices.background[value]?.label || 'Выбери фон';
  };
  hero.style.left = '15%';
  hero.style.bottom = '10%';
  hero.innerHTML = characterSvg(local.hero, false);
  hero.classList.remove('changed');
  if (local.partner) friend.innerHTML = characterSvg(local.partner, false);
  friend.classList.remove('reacting');
  bubble.hidden = true;
  signal.hidden = true;
  signal.style.left = '20%';
  confetti.hidden = true;
  qs('#scene-overlay').innerHTML = overlaySvg(local.format);
  const qItems = [...document.querySelectorAll('#quest-items span')];
  qItems.forEach((el) => el.classList.remove('collected'));
  hud.hidden = false;
  hud.textContent = 'Старт!';
  background(local.background1);
  status.textContent = 'Старт!';
  playTone(440, 0.08);
  await wait();
  for (let round = 0; round < count && actions.length; round += 1) {
    for (const action of actions) {
      if (animation !== id) return;
      hud.textContent = `Повтор ${round + 1}/${count}`;
      status.textContent = `Повтор ${round + 1} из ${count} · ${choices.block[action]?.label || ''}`;
      if (action === 'step') {
        moved += 1;
        const nextLeft = 15 + moved * Math.min(11, 52 / (totalMoves || 1));
        if (local.format === 'game') {
          // Game: jump over obstacle + earn points
          hero.style.bottom = '36%';
          hero.style.left = `${nextLeft}%`;
          playTone(480 + moved * 40, 0.07, 'square');
          await wait(0.45);
          if (animation !== id) return;
          hero.style.bottom = '10%';
          hud.textContent = `Очки: ${moved * 10}`;
        } else if (local.format === 'cartoon') {
          // Cartoon: theatrical step & frame counter
          hero.style.left = `${nextLeft}%`;
          hero.style.bottom = moved % 2 === 1 ? '14%' : '10%';
          hud.textContent = `Кадр ${moved}`;
          playTone(392, 0.06, 'sine');
        } else {
          // Quest: winding path along checkpoints 1 -> 2 -> 3
          const arcBottom = [22, 12, 24, 14, 20][(moved - 1) % 5];
          hero.style.left = `${nextLeft}%`;
          hero.style.bottom = `${arcBottom}%`;
          hud.textContent = `Точка ${moved}/${totalMoves || 3}`;
          playTone(330 + moved * 35, 0.07, 'triangle');
        }
        if (qItems[moved - 1]) qItems[moved - 1].classList.add('collected');
      }
      if (action === 'costume') {
        costume = !costume;
        hero.innerHTML = characterSvg(local.hero, costume);
        hero.classList.toggle('changed', costume);
        playTone(587, 0.09);
      }
      if (action === 'say') {
        bubble.textContent = 'Привет!';
        bubble.hidden = false;
        playTone(523, 0.08);
      }
      await wait();
      bubble.hidden = true;
    }
  }
  if (animation !== id) return;
  if (local.background2) {
    background(local.background2);
    playTone(659, 0.1);
  }
  if (cue && local.partner) {
    if (cue === 'touch') {
      hero.style.left = '72%';
      hero.style.bottom = '10%';
      await wait(1.3);
      if (animation !== id) return;
    } else {
      signal.hidden = false;
      signal.style.left = hero.style.left;
      await wait(0.15);
      if (animation !== id) return;
      signal.style.left = '78%';
      playTone(784, 0.12);
      await wait(1.1);
      if (animation !== id) return;
      signal.hidden = true;
    }
    friend.innerHTML = characterSvg(local.partner, true);
    friend.classList.add('reacting');
    if (local.dialogue?.trim()) {
      bubble.textContent = local.dialogue.trim();
      bubble.hidden = false;
    }
    hud.textContent = '★ Миссия выполнена!';
    celebrate(confetti);
    playTone(523, 0.08);
    setTimeout(() => playTone(659, 0.08), 90);
    setTimeout(() => playTone(784, 0.16), 180);
    status.textContent = cue === 'touch' ? 'Герои встретились!' : 'Второй герой получил сигнал!';
  } else {
    hud.hidden = true;
    status.textContent = 'Игра завершилась.';
  }
}

async function submit() {
  if (!active() || actionBusy) return;
  actionBusy = true;
  const dialog = qs('#send-dialog');
  try {
    const confirm = new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'send'), { once: true });
    });
    dialog.returnValue = '';
    dialog.showModal();
    if (!(await confirm) || !(await flushSave())) return;
    const result = await api('student/submit', 'POST', { revision: student.revision });
    setSession(result);
    showNotice('');
    render(true);
  } catch (error) {
    if (error.result?.student) setSession(error.result);
    showNotice(error.message);
    render();
  } finally {
    actionBusy = false;
  }
}

function moveTo(next) {
  if (actionBusy || next < 0 || next >= steps.length || next === step) return;
  step = next;
  showNotice('');
  if (active()) {
    scheduleSave();
    void flushSave();
  }
  render(true);
  if (window.scrollY > 110) qs('.wizard-nav').scrollIntoView({ block: 'start', behavior: 'instant' });
}

workshop.addEventListener('input', (event) => {
  const input = event.target;
  if (input.matches('textarea, input[type="text"]')) updateField(input.name, input.value, false);
});

workshop.addEventListener('change', (event) => {
  const input = event.target;
  if (!input.matches('input[type="radio"]')) return;
  updateField(input.name, input.name === 'count' ? Number(input.value) : input.value);
  qs(`input[name="${input.name}"][value="${input.value}"]`)?.focus({ preventScroll: true });
});

workshop.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const { step: target, action, field, add, shift, index } = button.dataset;
  if (target !== undefined) return moveTo(Number(target));
  if (action === 'play') return play();
  if (action === 'tutor') { tutorOpen = !tutorOpen; render(); return; }
  if (action === 'mute') { soundMuted = !soundMuted; button.textContent = soundMuted ? '🔇 Без звука' : '🔊 Звук'; return; }
  if (action === 'submit') return submit();
  if (action === 'retry') return flushSave();
  if (action === 'download') {
    try {
      const { downloadScratch } = await import('./scratch.js');
      await downloadScratch({ ...local, title: local.title?.trim() || 'Моя игра' });
      showNotice('Проект Scratch скачан.');
    } catch (error) {
      showNotice(error.message || 'Не удалось скачать проект.');
    }
    return;
  }
  if (field) {
    const list = [...(local[field] || [])];
    const i = Number(index);
    if (add) list.push(add);
    if (button.hasAttribute('data-remove')) list.splice(i, 1);
    if (shift) {
      const next = i + Number(shift);
      [list[i], list[next]] = [list[next], list[i]];
    }
    updateField(field, list);
    if (add) {
      const buttons = [...workshop.querySelectorAll('[data-add]')];
      (buttons.find((item) => item.dataset.add === add && !item.disabled) || qs('.script-controls button:not(:disabled)'))?.focus({ preventScroll: true });
    } else {
      const nextIndex = Math.min(list.length - 1, shift ? i + Number(shift) : i);
      const controls = [...workshop.querySelectorAll(`[data-index="${nextIndex}"]:not(:disabled)`)];
      (controls.find((item) => shift ? item.dataset.shift === shift : item.hasAttribute('data-remove')) || controls[0] || qs('[data-add]:not(:disabled)'))?.focus({ preventScroll: true });
    }
  }
});

function renderBadgeLogin() {
  const grid = qs('#badge-grid');
  if (!grid) return;
  grid.innerHTML = Object.entries(loginBadges).map(([id, info]) => `
    <button type="button" class="badge-pick" data-badge="${id}">
      <span aria-hidden="true">${badgeSvg(id)}</span>
      <span>${lang === 'kz' ? info.nameKz : info.name}</span>
    </button>
  `).join('');
}

function applyLandingLang() {
  const isKz = lang === 'kz';
  const btn = qs('#lang-toggle');
  if (btn) btn.textContent = isKz ? 'ҚАЗ / РУС' : 'РУС / ҚАЗ';
  qs('#join-title').textContent = isKz ? kzText.joinTitle : 'Вход ученика';
  qs('#join-desc').textContent = isKz ? kzText.joinDesc : 'Посмотри на карточку от учителя. Выбери класс, напиши имя с карточки и нажми свою картинку.';
  qs('#join-class-label').textContent = isKz ? kzText.classLabel : 'Твой класс';
  qs('#join-class-empty').textContent = isKz ? kzText.classEmpty : 'Выбери';
  qs('#join-name-label').textContent = isKz ? kzText.nameLabel : 'Имя на карточке';
  qs('#join-picture-label').textContent = isKz ? kzText.pictureLabel : 'Нажми свою картинку';
  joinError.hidden = true;
  if (qs('#hero-title')) qs('#hero-title').innerHTML = isKz ? kzText.heroTitle : 'Создай свою<br><em>первую игру!</em>';
  if (qs('.hero-copy p')) qs('.hero-copy p').textContent = isKz ? kzText.heroDesc : 'Выбери мир и героев, оживи их с помощью блоков и покажи учителю, что у тебя получилось.';
  if (qs('.hero-button')) qs('.hero-button').innerHTML = isKz ? kzText.heroBtn : 'Начать игру <span aria-hidden="true">→</span>';
  if (qs('.route-section h2')) qs('.route-section h2').textContent = isKz ? kzText.routeHead : 'От идеи до игры';
  qs('#route-grid').innerHTML = steps.map((item, index) => `<article class="route-card">
    <div class="route-card-top"><span class="route-icon block-${palette[index]}" aria-hidden="true">${item.icon}</span><span class="route-number">${String(index + 1).padStart(2, '0')}</span></div>
    <h3>${isKz ? kzText.steps[index].title : item.title}</h3><p>${isKz ? kzText.steps[index].summary : item.summary}</p>
  </article>`).join('');
  renderBadgeLogin();
}

joinForm.addEventListener('input', () => { joinError.hidden = true; });
joinForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (joinForm.reportValidity()) qs('.badge-pick')?.focus();
});

qs('#lang-toggle')?.addEventListener('click', () => {
  lang = lang === 'ru' ? 'kz' : 'ru';
  localStorage.setItem('igradel_lang', lang);
  applyLandingLang();
  if (student) render();
});

qs('#badge-grid')?.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-badge]');
  if (!btn || joining) return;
  joinError.hidden = true;
  if (!joinForm.reportValidity()) return;
  const name = joinName.value.trim();
  if (!name) {
    joinName.value = '';
    joinName.reportValidity();
    return;
  }
  const classId = joinClass.value;
  const pictures = qs('.join-pictures');
  joining = true;
  joinForm.setAttribute('aria-busy', 'true');
  joinClass.disabled = true;
  joinName.disabled = true;
  pictures.disabled = true;
  try {
    const result = await api('student/login', 'POST', { classId, name, badge: btn.dataset.badge });
    setSession(result);
    notice = '';
    joinForm.reset();
    render(true);
    window.scrollTo(0, 0);
  } catch (error) {
    if (lang === 'kz') {
      joinError.textContent = error.status === 401 ? kzText.badLogin
        : error.status === 429 ? kzText.waitLogin : kzText.connectionError;
    } else {
      joinError.textContent = error.status === 401 ? 'Не получилось войти. Проверь класс, имя и картинку по своей карточке.'
        : error.status === 429 ? 'Слишком много попыток. Попробуй ещё раз через несколько минут.'
          : 'Не получилось подключиться. Попробуй ещё раз.';
    }
    joinError.hidden = false;
  } finally {
    joining = false;
    joinForm.removeAttribute('aria-busy');
    joinClass.disabled = false;
    joinName.disabled = false;
    pictures.disabled = false;
    if (!student) btn.focus();
  }
});

logout.addEventListener('click', async () => {
  try {
    if (pending && !(await flushSave()) && !window.confirm('Черновик не сохранился. Всё равно выйти?')) return;
    await api('logout', 'POST');
    student = undefined;
    local = {};
    render();
    renderBadgeLogin();
  } catch (error) {
    showNotice(error.message);
  }
});

window.addEventListener('beforeunload', (event) => {
  if (pending && student) event.preventDefault();
});

setInterval(async () => {
  if (!student || saveScheduled || actionBusy || syncing || (pending && classOpen) || document.hidden) return;
  syncing = true;
  const currentId = student.id;
  try {
    const result = await api('student/work');
    if (student?.id !== currentId || saveScheduled || actionBusy || (pending && classOpen)) return;
    if (result.student.revision !== student.revision || result.classOpen !== classOpen) {
      const wasClosed = !classOpen;
      if (!pending || result.student.revision !== student.revision) {
        const inspectedStep = step;
        setSession(result);
        if (['submitted', 'graded'].includes(student.status)) step = inspectedStep;
      } else {
        classOpen = result.classOpen;
      }
      if (wasClosed && active() && pending) void flushSave();
      render();
    }
  } catch (error) {
    if (error.status === 401) showNotice('Сеанс завершён. Нажми «Выйти» и войди снова по своей карточке.');
  } finally {
    syncing = false;
  }
}, 4000);

qs('#route-grid').innerHTML = steps.map((item, index) => `<article class="route-card">
  <div class="route-card-top"><span class="route-icon block-${palette[index]}" aria-hidden="true">${item.icon}</span><span class="route-number">${String(index + 1).padStart(2, '0')}</span></div>
  <h3>${item.title}</h3><p>${item.summary}</p>
</article>`).join('');

api('session').then((result) => {
  if (result.role === 'student' && !student) {
    setSession(result);
    render();
  }
}).catch(() => {});


applyLandingLang();
