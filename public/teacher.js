import { choices, criteria, maxScore, steps, suggestScores } from './assessment.js';
import { downloadScratch } from './scratch.js';
import { loginBadges, badgeSvg } from './artwork.js';

const byId = id => document.getElementById(id);
const overview = { classes: [], students: [] };
const statusLabels = {
  'not-started': 'Не начал',
  'in-progress': 'В работе',
  submitted: 'Сдал',
  graded: 'Проверен',
};
const activityLabels = {
  started: 'Вход в мастерскую',
  stage: 'Перешёл к этапу',
  submitted: 'Отправил работу',
  reopened: 'Возврат на доработку',
  graded: 'Оценка сохранена',
};

const classTabs = byId('class-tabs');
const addForm = byId('add-form');
const renameForm = byId('rename-form');
const gradeForm = byId('grade-form');
const rosterBody = byId('roster-body');
const loginForm = byId('login-form');
const classToggle = byId('class-toggle');
const readyToGrade = new Set(['submitted', 'graded']);
const clockFormat = new Intl.DateTimeFormat('ru-KZ', { hour: '2-digit', minute: '2-digit' });
const dateTimeFormat = new Intl.DateTimeFormat('ru-KZ', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

let selectedClass = 'А';
let selectedId = null;
let pollTimer;
let noticeTimer;
let dashboardActive = false;
let refreshVersion = 0;
let pendingAction = false;
let rosterSignature = '';
let detailSignature = '';
let gradeSignature = '';
let gradeDirty = false;
let activity = null;
let activitySignature = '';

function element(tag, value, className) {
  const result = document.createElement(tag);
  if (value != null) result.textContent = value;
  if (className) result.className = className;
  return result;
}

function setText(id, value) {
  const target = byId(id);
  const text = String(value);
  if (target.textContent !== text) target.textContent = text;
}

function feedback(id, value) {
  setText(id, value);
  byId(id).hidden = !value;
}

function announce(message) {
  clearTimeout(noticeTimer);
  feedback('dashboard-notice', message);
  if (message) noticeTimer = setTimeout(() => feedback('dashboard-notice', ''), 4500);
}

function presentStatus(target, status, text) {
  target.dataset.status = status;
  target.textContent = text;
}

function sync(connected, text) {
  byId('sync-status').dataset.state = connected ? 'live' : 'offline';
  setText('sync-status', text);
}

async function api(path, method = 'GET', data) {
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers: data ? { 'Content-Type': 'application/json' } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });

  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.error || 'Не удалось выполнить запрос.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function currentClass() {
  return overview.classes.find(entry => entry.id === selectedClass);
}

function currentStudent() {
  return overview.students.find(student => student.id === selectedId && student.classId === selectedClass);
}

function currentStep(student) {
  if (student.status === 'not-started') return '—';
  return steps[student.step]?.title ?? 'Моя игра';
}

function timeLabel(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '—';
  const sameDay = date.toDateString() === new Date().toDateString();
  return (sameDay ? clockFormat : dateTimeFormat).format(date);
}

function renderRoster(students) {
  byId('roster-wrap').hidden = !students.length;
  byId('no-students').hidden = Boolean(students.length);
  const signature = JSON.stringify([selectedId, students.map(student => [
    student.id, student.name, student.status, student.step, student.updatedAt,
  ])]);
  if (signature === rosterSignature) return;
  rosterSignature = signature;
  const focusedId = document.activeElement?.dataset.studentId;
  const sorted = [...students].sort((left, right) => left.name.localeCompare(right.name, 'ru'));
  const rows = sorted.map(student => {
    const row = element('tr');
    const name = element('td');
    const button = element('button', student.name);
    button.type = 'button';
    button.dataset.studentId = student.id;
    row.dataset.selected = String(student.id === selectedId);
    if (student.id === selectedId) button.setAttribute('aria-current', 'true');
    const badge = element('span', null, 'teacher-badge');
    presentStatus(badge, student.status, statusLabels[student.status]);
    name.append(button, badge);
    const lastActivity = student.status === 'not-started' ? null : student.updatedAt;
    row.append(name, element('td', currentStep(student)), element('td', timeLabel(lastActivity)));
    return row;
  });
  rosterBody.replaceChildren(...rows);
  if (focusedId) {
    [...rosterBody.querySelectorAll('button')].find(button => button.dataset.studentId === focusedId)?.focus();
  }
}

function renderOverview() {
  const students = overview.students.filter(student => student.classId === selectedClass);
  const group = currentClass();
  classToggle.disabled = !group || pendingAction;
  setText('class-toggle', group?.open ? 'Закрыть доступ' : 'Открыть доступ');
  presentStatus(
    byId('class-access-text'),
    group?.open ? 'open' : 'closed',
    group ? (group.open ? 'Доступ открыт' : 'Доступ закрыт') : 'Ожидаем данные',
  );
  for (const tab of classTabs.querySelectorAll('button')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.class === selectedClass));
  }

  setText('metric-total', students.length);
  setText('metric-active', students.filter(student => student.status === 'in-progress').length);
  setText('metric-submitted', students.filter(student => readyToGrade.has(student.status)).length);
  setText('metric-graded', students.filter(student => student.status === 'graded').length);
  renderRoster(students);
  renderStudent();
}

function choiceLabel(dictionary, id) {
  if (!id || !Object.hasOwn(dictionary ?? {}, id)) return '';
  return dictionary[id].label;
}

function blockSequence(blocks) {
  return Array.isArray(blocks)
    ? blocks.map(block => choiceLabel(choices.block, block)).filter(Boolean).join(' → ')
    : '';
}

function renderEvidence(data) {
  const evidence = byId('draft-evidence');
  const fields = [
    ['Название', data.title],
    ['Формат', choiceLabel(choices.format, data.format)],
    ['Тема', choiceLabel(choices.theme, data.theme)],
    ['Главный герой', choiceLabel(choices.hero, data.hero)],
    ['Второй персонаж', choiceLabel(choices.hero, data.partner)],
    ['Начальный фон', choiceLabel(choices.background, data.background1)],
    ['Следующий фон', choiceLabel(choices.background, data.background2)],
    ['Алгоритм словами', data.words],
    ['Схема алгоритма', blockSequence(data.diagram)],
    ['Число повторов', data.count],
    ['Команды в цикле', blockSequence(data.actions)],
    ['Событие', choiceLabel(choices.cue, data.cue)],
    ['Реплика', data.dialogue],
  ].filter(([, value]) => value != null && String(value).trim() !== '');

  if (!fields.length) {
    evidence.replaceChildren(element('p', 'Ученик пока не сохранил ответы.', 'teacher-message'));
    return;
  }

  const list = element('dl', null, 'teacher-evidence');
  for (const [label, value] of fields) list.append(element('dt', label), element('dd', value));
  evidence.replaceChildren(list);
}

function renderActivity(student) {
  const current = activity?.id === student.id ? activity : null;
  const entries = Array.isArray(current?.entries) ? current.entries : [];
  const signature = JSON.stringify([student.id, current]);
  if (signature === activitySignature) return;
  activitySignature = signature;
  const list = byId('activity-list');
  const items = entries.map(entry => {
    const event = activityLabels[entry.kind] || 'Обновление работы';
    const stage = entry.kind === 'stage' ? ' «' + (steps[entry.step]?.title || 'Моя игра') + '»' : '';
    return element('li', timeLabel(entry.at) + ' · ' + event + stage);
  });
  list.replaceChildren(...items);
  list.hidden = !items.length;
  const caption = current?.error ? 'Не удалось загрузить события.'
    : current ? 'Событий пока нет.' : 'Загружаем события…';
  feedback('activity-message', items.length ? '' : caption);
}

function scoreControls() {
  return Array.from(gradeForm.querySelectorAll('select'));
}

function updateTotal() {
  const controls = scoreControls();
  const total = controls.reduce((sum, select) => sum + Number(select.value), 0);
  setText('score-total', total + ' / ' + maxScore);
  byId('score-total').title = controls.some(select => select.value === '')
    ? 'Часть критериев ещё не оценена'
    : 'Сумма баллов';
}

function renderRubric(student) {
  const savedScores = student.scores;
  const scores = savedScores ?? suggestScores(student.data ?? {});
  setText('grade-information', savedScores
    ? 'Сохранённую оценку можно изменить.'
    : 'Предложенные баллы можно изменить. Описание алгоритма проверьте вручную.');
  const fields = criteria.map((criterion, index) => {
    const wrapper = element('div', null, 'teacher-rubric-row');
    const description = element('div');
    const label = element('label', criterion.title);
    const goal = element('span', criterion.goal, 'teacher-rubric-goal');
    const indicators = element('ul', null, 'teacher-rubric-descriptors');
    const select = element('select');
    const id = 'rubric-score-' + criterion.key;
    label.htmlFor = id;
    select.id = id;
    select.name = id;
    select.required = true;
    for (const descriptor of criterion.descriptors) indicators.append(element('li', descriptor));
    const options = [new Option('Выбрать', '')];
    const scoreLabels = ['0 баллов', '1 балл', '2 балла'];
    for (let points = 0; points <= criterion.descriptors.length; points += 1) {
      options.push(new Option(scoreLabels[points], String(points)));
    }
    options[0].disabled = true;
    select.append(...options);
    select.value = scores[index] == null ? '' : String(scores[index]);
    description.append(label, goal, indicators);
    wrapper.append(description, select);
    return wrapper;
  });
  byId('rubric-fields').replaceChildren(...fields);
  byId('grade-feedback').value = student.feedback ?? '';
  updateTotal();
}

function renderStudent() {
  const student = currentStudent();
  byId('select-student').hidden = Boolean(student);
  byId('student-detail').hidden = !student;
  if (!student) {
    detailSignature = '';
    gradeSignature = '';
    activitySignature = '';
    return;
  }

  setText('detail-name', student.name);
  const stageLabel = student.status === 'not-started'
    ? 'Ожидает входа'
    : 'Этап «' + currentStep(student) + '» · ' + timeLabel(student.updatedAt);
  setText('detail-stage', stageLabel);
  presentStatus(byId('detail-status'), student.status, statusLabels[student.status]);
  renderActivity(student);
  const canGrade = readyToGrade.has(student.status);
  byId('reopen').hidden = !canGrade;
  gradeForm.hidden = !canGrade;
  const data = student.data ?? {};
  const projectFields = ['hero', 'partner', 'background1', 'background2', 'count', 'actions', 'cue'];
  byId('download-project').hidden = !projectFields.every(field => Boolean(data[field]));

  const nextDetail = JSON.stringify([student.id, student.revision, student.data]);
  if (nextDetail !== detailSignature) {
    detailSignature = nextDetail;
    feedback('detail-error', '');
    renderEvidence(data);
  }

  if (!canGrade) {
    gradeSignature = '';
    gradeDirty = false;
    return;
  }

  const nextGrade = JSON.stringify([student.id, student.status, student.scores, student.feedback]);
  if (!gradeDirty && nextGrade !== gradeSignature) {
    gradeSignature = nextGrade;
    renderRubric(student);
  }
}

function chooseStudent(id) {
  if (selectedId === id) {
    byId('detail-name').focus();
    return;
  }
  if (gradeDirty &&
      !window.confirm('Перейти к другому ученику без сохранения оценки?')) return;
  selectedId = id;
  gradeDirty = false;
  setRenameForm(false);
  hideCode();
  renderOverview();
  byId('detail-name').focus();
  refreshOverview();
}

function setAddForm(open) {
  addForm.hidden = !open;
  byId('show-add').setAttribute('aria-expanded', String(open));
  feedback('add-error', '');
  if (open) byId('student-name').focus();
  else addForm.reset();
}

function setRenameForm(open) {
  renameForm.hidden = !open;
  byId('show-rename').setAttribute('aria-expanded', String(open));
  feedback('rename-error', '');
  if (open) {
    const input = byId('rename-name');
    input.value = currentStudent().name;
    input.focus();
    input.select();
  } else {
    renameForm.reset();
  }
}

function classLabel(classId) {
  return '3 «' + classId + '»';
}

function badgeChip(id) {
  const chip = element('span', null, 'teacher-badge-chip');
  chip.innerHTML = badgeSvg(id);
  chip.querySelector('svg')?.setAttribute('aria-hidden', 'true');
  chip.append(element('span', loginBadges[id]?.name || id));
  return chip;
}

function presentCode(student, code = student.badgeCode) {
  const issued = byId('issued-code');
  const workshop = byId('card-workshop-link');
  const label = loginBadges[code]?.name || code;
  const description = 'Выбери ' + classLabel(student.classId) + ' и введи имя как на карточке: «' + student.name + '».';
  const picture = 'Нажми на картинку «' + label + '».';
  const card = byId('code-card');
  issued.replaceChildren(badgeChip(code));
  workshop.textContent = workshop.href;
  card.dataset.copyText = [workshop.href, description, picture].join('\n');
  setText('code-description', description);
  setText('card-picture-label', picture);
  card.hidden = false;
  byId('copy-code').focus();
}

function hideCode() {
  const card = byId('code-card');
  card.hidden = true;
  delete card.dataset.copyText;
  setText('issued-code', '');
  setText('code-description', '');
  setText('card-picture-label', '');
}

function showLogin() {
  dashboardActive = false;
  refreshVersion += 1;
  clearInterval(pollTimer);
  overview.classes = [];
  overview.students = [];
  selectedId = null;
  activity = null;
  gradeDirty = false;
  renderOverview();
  hideCode();
  setAddForm(false);
  setRenameForm(false);
  byId('grade-feedback').value = '';
  byId('rubric-fields').replaceChildren();
  byId('draft-evidence').replaceChildren();
  byId('activity-list').replaceChildren();
  setText('detail-name', '');
  setText('detail-stage', '');
  announce('');
  feedback('dashboard-error', '');
  byId('logout').hidden = true;
  byId('dashboard').hidden = true;
  byId('initial-status').hidden = true;
  byId('login-view').hidden = false;
}

function showDashboard() {
  byId('login-view').hidden = true;
  byId('initial-status').hidden = true;
  byId('dashboard').hidden = false;
  byId('logout').hidden = false;
  dashboardActive = true;
  renderOverview();
  refreshOverview();
  clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (!pendingAction && document.visibilityState === 'visible') refreshOverview();
  }, 4000);
}

async function refreshOverview() {
  if (!dashboardActive) return;
  const version = ++refreshVersion;
  const id = selectedId;
  const activityQuery = id ? api('/api/teacher/students/' + encodeURIComponent(id))
    .then(result => ({ id, entries: result.activity }))
    .catch(() => ({ id, error: true })) : Promise.resolve(null);
  try {
    const [result, history] = await Promise.all([api('/api/teacher/overview'), activityQuery]);
    if (version !== refreshVersion || !dashboardActive) return;
    overview.classes = result.classes;
    overview.students = result.students;
    activity = history;
    renderOverview();
    sync(true, 'Обновлено в ' + timeLabel(new Date()));
  } catch (error) {
    if (version !== refreshVersion || !dashboardActive) return;
    if ([401, 403].includes(error.status)) {
      showLogin();
      feedback('login-error', 'Войдите снова, чтобы продолжить работу.');
      return;
    }
    sync(false, 'Связь прервалась · повторяем запрос');
  }
}

async function runAction(button, action, successText, errorId = 'dashboard-error') {
  if (pendingAction) return;
  pendingAction = true;
  refreshVersion += 1;
  button.disabled = true;
  feedback(errorId, '');
  try {
    await action();
    if (successText) announce(successText);
    await refreshOverview();
  } catch (error) {
    if ([401, 403].includes(error.status)) {
      showLogin();
      feedback('login-error', 'Войдите снова, чтобы продолжить работу.');
    } else {
      feedback(errorId, error.message);
    }
  } finally {
    pendingAction = false;
    button.disabled = false;
    if (dashboardActive) renderOverview();
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  feedback('login-error', '');
  event.submitter.disabled = true;
  try {
    await api('/api/teacher/login', 'POST', { password: byId('teacher-password').value });
    loginForm.reset();
    showDashboard();
  } catch (error) {
    feedback('login-error', error.message);
    byId('teacher-password').focus();
  } finally {
    event.submitter.disabled = false;
  }
});

byId('logout').addEventListener('click', event => {
  if (gradeDirty && !window.confirm('Выйти без сохранения оценки?')) return;
  runAction(event.currentTarget, async () => {
    await api('/api/logout', 'POST');
    showLogin();
    byId('teacher-password').focus();
  });
});

classTabs.addEventListener('click', event => {
  const tab = event.target.closest('button[data-class]');
  if (!tab || selectedClass === tab.dataset.class || pendingAction) return;
  if (gradeDirty && !window.confirm('Перейти в другой класс без сохранения оценки?')) return;
  selectedClass = tab.dataset.class;
  selectedId = null;
  gradeDirty = false;
  setAddForm(false);
  setRenameForm(false);
  hideCode();
  feedback('dashboard-error', '');
  renderOverview();
  refreshOverview();
});

classToggle.addEventListener('click', event => {
  const group = currentClass();
  if (!group) return;
  const open = !group.open;
  runAction(event.currentTarget, async () => {
    await api('/api/teacher/classes/' + encodeURIComponent(group.id), 'PATCH', { open });
  }, open ? 'Доступ к работе открыт.' : 'Доступ к работе закрыт.');
});

byId('show-add').addEventListener('click', () => setAddForm(addForm.hidden));
addForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = byId('student-name').value.trim();
  if (!name) {
    byId('student-name').focus();
    return;
  }
  if (gradeDirty && !window.confirm('Добавить ученика и перейти к нему без сохранения оценки?')) return;
  runAction(event.submitter, async () => {
    const result = await api('/api/teacher/students', 'POST', { name, classId: selectedClass });
    selectedId = result.student.id;
    gradeDirty = false;
    setAddForm(false);
    setRenameForm(false);
    presentCode(result.student, result.code);
  }, 'Ученик добавлен.', 'add-error');
});

rosterBody.addEventListener('click', event => {
  const target = event.target.closest('button[data-student-id]');
  if (target && !pendingAction) chooseStudent(target.dataset.studentId);
});

byId('rotate-code').addEventListener('click', event => {
  const student = currentStudent();
  if (!student || !window.confirm('Заменить картинку для ученика «' + student.name + '»? Передайте ученику обновлённую карточку.')) return;
  runAction(event.currentTarget, async () => {
    const result = await api('/api/teacher/students/' + encodeURIComponent(student.id), 'PATCH', { action: 'rotate-code' });
    presentCode(result.student, result.code);
  }, 'Картинка заменена.');
});

byId('show-rename').addEventListener('click', () => {
  if (currentStudent() && !pendingAction) setRenameForm(renameForm.hidden);
});

byId('cancel-rename').addEventListener('click', () => {
  if (pendingAction) return;
  setRenameForm(false);
  byId('show-rename').focus();
});

renameForm.addEventListener('submit', event => {
  event.preventDefault();
  const student = currentStudent();
  const name = byId('rename-name').value.trim();
  if (!student || !name) return;
  runAction(event.submitter, async () => {
    const result = await api('/api/teacher/students/' + encodeURIComponent(student.id), 'PATCH', {
      action: 'rename',
      name,
    });
    setRenameForm(false);
    if (result.student.badgeCode) presentCode(result.student);
    else byId('detail-name').focus();
  }, 'Имя сохранено.', 'rename-error');
});

byId('reopen').addEventListener('click', event => {
  const student = currentStudent();
  if (!student || !window.confirm('Вернуть работу на доработку? После повторной сдачи оцените её снова.')) return;
  runAction(event.currentTarget, async () => {
    await api('/api/teacher/students/' + encodeURIComponent(student.id), 'PATCH', { action: 'reopen' });
    gradeDirty = false;
  }, 'Работа возвращена на доработку.');
});

byId('download-project').addEventListener('click', () => {
  feedback('detail-error', '');
  const student = currentStudent();
  if (!student) return;
  try {
    downloadScratch(student.data);
  } catch (error) {
    feedback('detail-error', error.message);
  }
});

byId('dismiss-code').addEventListener('click', () => {
  hideCode();
  if (currentStudent()) byId('detail-name').focus();
});

byId('copy-code').addEventListener('click', async () => {
  const instructions = byId('code-card').dataset.copyText;
  if (!instructions) return;
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(instructions);
      announce('Инструкция скопирована.');
      return;
    } catch {
      // The browser may require manual copying.
    }
  }
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(byId('card-instructions'));
  selection.removeAllRanges();
  selection.addRange(range);
  announce('Инструкция выделена для копирования.');
});

gradeForm.addEventListener('input', () => {
  gradeDirty = true;
  updateTotal();
});

gradeForm.addEventListener('submit', event => {
  event.preventDefault();
  const student = currentStudent();
  if (!student || !readyToGrade.has(student.status)) return;
  const scores = scoreControls().map(control => Number(control.value));
  const teacherFeedback = byId('grade-feedback').value.trim();
  runAction(event.submitter, async () => {
    const result = await api('/api/teacher/students/' + encodeURIComponent(student.id), 'PATCH', {
      action: 'grade',
      scores,
      feedback: teacherFeedback,
    });
    gradeDirty = false;
    gradeSignature = '';
    const index = overview.students.findIndex(entry => entry.id === student.id);
    if (index >= 0) overview.students[index] = result.student;
    renderOverview();
  }, 'Оценка сохранена.');
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !pendingAction) refreshOverview();
});

try {
  const session = await api('/api/session');
  if (session.role === 'teacher') showDashboard();
  else showLogin();
} catch (error) {
  showLogin();
  feedback('login-error', error.message);
}

byId('print-cards').addEventListener('click', () => {
  if (pendingAction) return;
  feedback('dashboard-error', '');
  const students = overview.students
    .filter(student => student.classId === selectedClass)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  if (!students.length) {
    feedback('dashboard-error', 'В этом классе пока нет учеников.');
    return;
  }
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    feedback('dashboard-error', 'Разрешите всплывающие окна для печати карточек.');
    return;
  }
  win.opener = null;
  win.document.write(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Карточки входа</title>
    <style>
      body{font-family:system-ui,sans-serif;margin:16px;color:#1e1b2e}
      h1{font-size:18px;margin:0 0 12px}
      .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .p-card{border:1.5px dashed #8a79b8;border-radius:12px;padding:10px;break-inside:avoid}
      .p-head{display:flex;justify-content:space-between;gap:8px;font-size:13px;border-bottom:1px solid #ece6f6;padding-bottom:4px}
      .p-head strong,.p-url{overflow-wrap:anywhere}
      .p-head span{white-space:nowrap}
      .p-steps{font-size:11px;padding-inline-start:16px;margin:7px 0}
      .p-steps li+li{margin-top:3px}
      .p-badge{text-align:center}
      .p-badge svg{width:46px;height:50px;display:block;margin:0 auto}
      .p-badge span{font-size:11px;font-weight:700;display:block}
      .p-none{font-size:11px;color:#666}
      .no-print{margin-bottom:12px}
      @media screen and (max-width:620px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media print{.no-print{display:none}}
    </style></head><body>
    <button id="start-print" class="no-print" type="button">Печать</button>
    <h1></h1>
    <p class="no-print">Картинки могут повторяться. Передайте каждому ученику карточку с его именем.</p>
    <div class="grid"></div>
    </body></html>`);
  win.document.close();
  win.document.querySelector('h1').textContent = 'Карточки входа · ' + classLabel(selectedClass);
  win.document.getElementById('start-print').addEventListener('click', () => win.print());

  const worksheet = win.document.querySelector('.grid');
  const url = byId('card-workshop-link').href;
  const cards = students.map(student => {
    const card = element('section', null, 'p-card');
    const heading = element('div', null, 'p-head');
    heading.append(element('strong', student.name), element('span', classLabel(student.classId)));
    card.append(heading);

    const id = student.badgeCode;
    if (!loginBadges[id]) {
      card.append(element('p', 'В панели учителя нажмите «Сменить картинку».', 'p-none'));
      return card;
    }

    const steps = element('ol', null, 'p-steps');
    const open = element('li', 'Открой ');
    const link = element('a', url, 'p-url');
    link.href = url;
    open.append(link);
    steps.append(
      open,
      element('li', 'Выбери ' + classLabel(student.classId) + ' и введи имя как на карточке.'),
      element('li', 'Нажми на картинку ниже.'),
    );
    const picture = element('div', null, 'p-badge');
    picture.append(badgeChip(id));
    card.append(steps, picture);
    return card;
  });
  worksheet.append(...cards);
});
