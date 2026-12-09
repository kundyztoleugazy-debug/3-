import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { createReadStream, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { choices, criteria, steps } from './public/assessment.js';
import { loginBadges } from './public/artwork.js';

const projectRoot = fileURLToPath(new URL('./', import.meta.url));
const publicRoot = resolve(projectRoot, 'public');
const dataRoot = resolve(process.env.DATA_DIR || resolve(projectRoot, '.data'));
const teacherPassword = process.env.TEACHER_PASSWORD || '';
const secureCookies = process.env.SECURE_COOKIES === '1';
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT ?? 3000);
const cookieName = 'game_studio_session';
const bodyLimit = 64 * 1024;
const maxStep = steps.length - 1;
const classes = ['А', 'Б', 'В'];
const loginBadgeIds = Object.keys(loginBadges);

if (teacherPassword && teacherPassword.length < 12) {
  throw new Error('TEACHER_PASSWORD должен содержать не менее 12 символов.');
}

// The database and its journal contain pupil work. Keep new files private.
process.umask(0o077);
mkdirSync(dataRoot, { recursive: true, mode: 0o700 });
const database = new DatabaseSync(resolve(dataRoot, 'studio.sqlite'));
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    open INTEGER NOT NULL DEFAULT 1 CHECK (open IN (0, 1))
  ) STRICT;
  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    class_id TEXT NOT NULL REFERENCES classes(id),
    code_hash TEXT NOT NULL UNIQUE,
    badge_code TEXT,
    login_name TEXT NOT NULL,
    step INTEGER NOT NULL DEFAULT 0 CHECK (step BETWEEN 0 AND 5),
    data TEXT NOT NULL DEFAULT '{}',
    revision INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'not-started'
      CHECK (status IN ('not-started', 'in-progress', 'submitted', 'graded')),
    scores TEXT,
    feedback TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    submitted_at TEXT
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK (role IN ('teacher', 'student')),
    student_id TEXT REFERENCES students(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY,
    student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('started', 'stage', 'submitted', 'reopened', 'graded')),
    step INTEGER NOT NULL,
    at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS sessions_by_student ON sessions(student_id);
  CREATE INDEX IF NOT EXISTS sessions_by_expiry ON sessions(expires_at);
  CREATE INDEX IF NOT EXISTS activity_by_student ON activity(student_id, id DESC);
  CREATE TRIGGER IF NOT EXISTS record_activity
    AFTER UPDATE OF status, step ON students
    WHEN NEW.status <> OLD.status OR NEW.step <> OLD.step
  BEGIN
    INSERT INTO activity (student_id, kind, step, at)
    SELECT NEW.id, CASE NEW.status
      WHEN 'in-progress' THEN CASE OLD.status WHEN 'not-started' THEN 'started' ELSE 'reopened' END
      ELSE NEW.status
    END, NEW.step, NEW.updated_at
    WHERE NEW.status <> OLD.status;

    INSERT INTO activity (student_id, kind, step, at)
    SELECT NEW.id, 'stage', NEW.step, NEW.updated_at
    WHERE NEW.step <> OLD.step;

    DELETE FROM activity WHERE student_id = NEW.id AND id <= (
      SELECT id FROM activity WHERE student_id = NEW.id ORDER BY id DESC LIMIT 1 OFFSET 30
    );
  END;
`);
database.exec('BEGIN IMMEDIATE');
try {
  const columns = new Set(database.prepare('PRAGMA table_info(students)').all().map(({ name }) => name));
  if (!columns.has('badge_code')) database.exec('ALTER TABLE students ADD COLUMN badge_code TEXT');
  if (!columns.has('login_name')) {
    database.exec('ALTER TABLE students ADD COLUMN login_name TEXT');
    const save = database.prepare('UPDATE students SET login_name = ?, badge_code = ?, code_hash = ? WHERE id = ?');
    for (const { id, name, badge_code: badge } of database.prepare('SELECT id, name, badge_code FROM students').all()) {
      save.run(normalizeName(name), loginBadgeIds.includes(badge) ? badge : pickBadge(), digest(id), id);
    }
    database.exec("DELETE FROM sessions WHERE role = 'student'");
  }
  database.exec('CREATE INDEX IF NOT EXISTS students_by_login ON students(class_id, login_name)');
  database.exec('COMMIT');
} catch (error) {
  database.exec('ROLLBACK');
  throw error;
}
const addClass = database.prepare('INSERT OR IGNORE INTO classes (id) VALUES (?)');
for (const classId of classes) addClass.run(classId);

const queries = {
  classes: database.prepare('SELECT id, open FROM classes ORDER BY id'),
  class: database.prepare('SELECT id, open FROM classes WHERE id = ?'),
  setClassOpen: database.prepare('UPDATE classes SET open = ? WHERE id = ?'),
  student: database.prepare('SELECT * FROM students WHERE id = ?'),
  students: database.prepare('SELECT * FROM students ORDER BY class_id, name, id'),
  activity: database.prepare('SELECT kind, step, at FROM activity WHERE student_id = ? ORDER BY id DESC LIMIT 30'),
  studentsByLogin: database.prepare('SELECT * FROM students WHERE class_id = ? AND login_name = ? LIMIT 2'),
  addStudent: database.prepare(`
    INSERT INTO students (id, name, class_id, code_hash, badge_code, login_name, updated_at)
    SELECT $id, $name, $classId, $hash, $badge, $loginName, $time
    WHERE NOT EXISTS (SELECT 1 FROM students WHERE class_id = $classId AND login_name = $loginName)
  `),
  renameStudent: database.prepare(`
    UPDATE students SET name = $name, login_name = $loginName
    WHERE id = $id AND NOT EXISTS (
      SELECT 1 FROM students WHERE class_id = $classId AND login_name = $loginName AND id <> $id
    )
  `),
  changeBadge: database.prepare('UPDATE students SET badge_code = ? WHERE id = ?'),
  beginWork: database.prepare(`
    UPDATE students SET status = 'in-progress', updated_at = ?
    WHERE id = ? AND status = 'not-started'
  `),
  saveWork: database.prepare(`
    UPDATE students SET step = ?, data = ?, updated_at = ?,
      status = 'in-progress', revision = revision + 1
    WHERE id = ? AND revision = ? AND status IN ('not-started', 'in-progress')
      AND (SELECT open FROM classes WHERE id = students.class_id) = 1
  `),
  submit: database.prepare(`
    UPDATE students SET status = 'submitted', submitted_at = ?, updated_at = ?,
      revision = revision + 1
    WHERE id = ? AND revision = ? AND status = 'in-progress' AND step = 5
      AND (SELECT open FROM classes WHERE id = students.class_id) = 1
  `),
  reopen: database.prepare(`
    UPDATE students SET status = 'in-progress', scores = NULL, submitted_at = NULL,
      updated_at = ?, revision = revision + 1
    WHERE id = ? AND status IN ('submitted', 'graded')
  `),
  grade: database.prepare(`
    UPDATE students SET status = 'graded', scores = ?, feedback = ?,
      updated_at = ?, revision = revision + 1
    WHERE id = ? AND status IN ('submitted', 'graded')
  `),
  session: database.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?'),
  addSession: database.prepare(`
    INSERT INTO sessions (token_hash, role, student_id, expires_at) VALUES (?, ?, ?, ?)
  `),
  deleteSession: database.prepare('DELETE FROM sessions WHERE token_hash = ?'),
  deleteStudentSessions: database.prepare('DELETE FROM sessions WHERE student_id = ?'),
  deleteExpiredSessions: database.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
};

class HttpError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function fail(status, message, details) {
  throw new HttpError(status, message, details);
}

function digest(text) {
  return createHash('sha256').update(text).digest('hex');
}

function now() {
  return new Date().toISOString();
}

function studentView(row) {
  return {
    id: row.id,
    name: row.name,
    classId: row.class_id,
    step: row.step,
    data: JSON.parse(row.data),
    revision: row.revision,
    status: row.status,
    scores: row.scores ? JSON.parse(row.scores) : null,
    feedback: row.feedback,
    updatedAt: row.updated_at,
    submittedAt: row.submitted_at,
  };
}

function classView(row) {
  return { id: row.id, open: Boolean(row.open) };
}

function workView(row) {
  return { student: studentView(row), classOpen: Boolean(queries.class.get(row.class_id).open) };
}

function teacherStudentView(row) {
  return { ...studentView(row), badgeCode: row.badge_code || null };
}

function detailView(row) {
  return { student: teacherStudentView(row), activity: queries.activity.all(row.id) };
}

function getStudent(id) {
  const row = queries.student.get(id);
  if (!row) fail(404, 'Ученик не найден.');
  return row;
}

function displayName(value) {
  return typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim() : '';
}

function normalizeName(value) {
  return displayName(value.normalize('NFKC')).toLocaleLowerCase('ru');
}

function readStudentName(value) {
  const name = displayName(value);
  if (!name || name.length > 60 || /[\p{Cc}\p{Cf}]/u.test(name)) return '';
  return name;
}

function requireStudentName(value) {
  const name = readStudentName(value);
  if (!name) fail(400, 'Введите имя или псевдоним ученика длиной до 60 символов.');
  return name;
}

function pickBadge(excluded) {
  const available = loginBadgeIds.filter((badge) => badge !== excluded);
  return available[randomInt(available.length)];
}

function tokenHash(token, role) {
  return digest(role === 'teacher' ? `${token}:${teacherPassword}` : token);
}

function setSessionCookie(response, value, seconds) {
  const attributes = 'Path=/; HttpOnly; SameSite=Strict';
  const secure = secureCookies ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${cookieName}=${value}; Max-Age=${seconds}; ${attributes}${secure}`);
}

function getSession(request) {
  const pair = (request.headers.cookie || '').split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  const token = pair?.slice(cookieName.length + 1);
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const time = Date.now();
  const student = queries.session.get(tokenHash(token, 'student'), time);
  if (student?.role === 'student') return student;
  if (!teacherPassword) return null;
  const teacher = queries.session.get(tokenHash(token, 'teacher'), time);
  return teacher?.role === 'teacher' ? teacher : null;
}

function startSession(request, response, role, studentId = null) {
  const token = randomBytes(32).toString('base64url');
  const seconds = role === 'teacher' ? 12 * 60 * 60 : 7 * 24 * 60 * 60;
  const time = Date.now();
  const oldSession = getSession(request);
  if (oldSession) queries.deleteSession.run(oldSession.token_hash);
  queries.deleteExpiredSessions.run(time);
  queries.addSession.run(tokenHash(token, role), role, studentId, time + seconds * 1000);
  setSessionCookie(response, token, seconds);
}

function requireRole(request, role) {
  const session = getSession(request);
  if (session?.role !== role) fail(401, 'Войдите, чтобы продолжить.');
  return session;
}

const loginFailures = new Map();

function loginLimit(key, maxFailures) {
  const time = Date.now();
  for (const [key, entry] of loginFailures) {
    if (entry.expiresAt <= time) loginFailures.delete(key);
  }
  const entry = loginFailures.get(key);
  if (entry?.failures >= maxFailures) fail(429, 'Слишком много попыток. Попробуйте через несколько минут.');
  return () => {
    const expiresAt = time + 5 * 60 * 1000;
    loginFailures.set(key, { failures: (entry?.failures || 0) + 1, expiresAt: entry?.expiresAt || expiresAt });
  };
}

async function readJson(request) {
  const mediaType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
  const hasBody = request.headers['transfer-encoding'] || Number(request.headers['content-length']) > 0;
  if (!hasBody) return {};
  if (mediaType !== 'application/json') fail(415, 'Запрос должен быть в формате JSON.');
  if (Number(request.headers['content-length']) > bodyLimit) fail(413, 'Запрос слишком большой.');
  let received = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    received += chunk.length;
    if (received > bodyLimit) fail(413, 'Запрос слишком большой.');
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    fail(400, 'Не удалось прочитать запрос.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Требуется объект JSON.');
  return body;
}

function verifyRequestOrigin(request) {
  const { origin, 'sec-fetch-site': fetchSite, host: requestHost } = request.headers;
  if (fetchSite) {
    if (fetchSite !== 'same-origin' && fetchSite !== 'none') fail(403, 'Запрос с другого сайта отклонён.');
    return;
  }
  if (!origin) return;
  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    fail(403, 'Запрос с другого сайта отклонён.');
  }
  if (originUrl.host !== requestHost) fail(403, 'Запрос с другого сайта отклонён.');
}

function studentCanWrite(row, revision) {
  const view = workView(row);
  if (!view.classOpen) fail(409, 'Учитель поставил класс на паузу.', view);
  if (row.status === 'submitted' || row.status === 'graded') fail(409, 'Работа уже отправлена учителю.', view);
  if (row.revision !== revision) fail(409, 'Работа изменилась на другом устройстве.', view);
}

const isChoice = (group) => (value) => typeof value === 'string' && Object.hasOwn(choices[group], value);
const isText = (max) => (value) => typeof value === 'string' && value.length <= max;
const isList = (max, itemCheck) => (value) => Array.isArray(value) && value.length <= max && value.every(itemCheck);
const draftFields = {
  format: isChoice('format'),
  theme: isChoice('theme'),
  hero: isChoice('hero'),
  partner: isChoice('hero'),
  words: isText(500),
  diagram: isList(7, isChoice('block')),
  background1: isChoice('background'),
  background2: isChoice('background'),
  collectible: isChoice('collectible'),
  count: (value) => Number.isInteger(value) && value >= 1 && value <= 5,
  actions: isList(4, (value) => ['step', 'costume', 'say'].includes(value)),
  cue: isChoice('cue'),
  dialogue: isText(100),
  title: isText(80),
};

function isValidDraft(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  return Object.entries(data).every(([field, value]) => Object.hasOwn(draftFields, field) && draftFields[field](value));
}

async function handleApi(request, response, path) {
  const method = request.method;
  const route = `${method} ${path}`;
  const mutation = method === 'POST' || method === 'PATCH';
  if (mutation) verifyRequestOrigin(request);
  const body = mutation ? await readJson(request) : {};

  if (route === 'GET /api/session') {
    const session = getSession(request);
    if (session?.role === 'student') return { role: session.role, ...workView(getStudent(session.student_id)) };
    return { role: session?.role ?? null };
  }

  if (route === 'POST /api/logout') {
    const session = getSession(request);
    if (session) queries.deleteSession.run(session.token_hash);
    setSessionCookie(response, '', 0);
    return { ok: true };
  }

  if (route === 'POST /api/teacher/login') {
    if (!teacherPassword) fail(503, 'Для входа учителя задайте TEACHER_PASSWORD при запуске сервера.');
    const recordFailure = loginLimit(`teacher:${request.socket.remoteAddress}`, 8);
    const password = typeof body.password === 'string' ? body.password : '';
    const supplied = Buffer.from(digest(password), 'hex');
    const expected = Buffer.from(digest(teacherPassword), 'hex');
    if (!timingSafeEqual(supplied, expected)) {
      recordFailure();
      fail(401, 'Пароль учителя не подошёл.');
    }
    startSession(request, response, 'teacher');
    return { role: 'teacher' };
  }

  if (route === 'POST /api/student/login') {
    const recordFailure = loginLimit(`student:${request.socket.remoteAddress}`, 120);
    const name = readStudentName(body.name);
    const canLookup = name && classes.includes(body.classId);
    const loginName = canLookup ? normalizeName(name) : '';
    const profileKey = canLookup ? `student-login:${body.classId}:${loginName}` : null;
    const recordProfileFailure = canLookup ? loginLimit(profileKey, 5) : null;
    const matches = canLookup ? queries.studentsByLogin.all(body.classId, loginName) : [];
    const [student] = matches;
    if (matches.length !== 1 || student.badge_code !== body.badge || !loginBadgeIds.includes(body.badge)) {
      recordFailure();
      recordProfileFailure?.();
      fail(401, 'Не получилось войти. Проверь класс, имя и картинку на своей карточке.');
    }
    loginFailures.delete(profileKey);
    startSession(request, response, 'student', student.id);
    if (queries.class.get(student.class_id).open) queries.beginWork.run(now(), student.id);
    return { role: 'student', ...workView(getStudent(student.id)) };
  }

  if (route === 'GET /api/student/work' || route === 'PATCH /api/student/work' || route === 'POST /api/student/submit') {
    const { student_id: id } = requireRole(request, 'student');
    const student = getStudent(id);
    if (method === 'GET') return workView(student);

    studentCanWrite(student, body.revision);
    let result;
    const time = now();
    if (method === 'PATCH') {
      if (!Number.isInteger(body.step) || body.step < 0 || body.step > maxStep) fail(400, 'Не удалось определить этап работы.');
      if (!isValidDraft(body.data)) fail(400, 'Не удалось прочитать черновик игры.');
      result = queries.saveWork.run(body.step, JSON.stringify(body.data), time, id, body.revision);
    } else {
      if (student.step !== maxStep) fail(409, 'Перейди на последний этап, чтобы отправить игру.', workView(student));
      result = queries.submit.run(time, time, id, body.revision);
    }
    const current = getStudent(id);
    if (!result.changes) fail(409, 'Работа изменилась. Проверь последний черновик.', workView(current));
    return workView(current);
  }

  if (route === 'GET /api/teacher/overview') {
    requireRole(request, 'teacher');
    return { classes: queries.classes.all().map(classView), students: queries.students.all().map(teacherStudentView) };
  }

  if (route === 'POST /api/teacher/students') {
    requireRole(request, 'teacher');
    const name = requireStudentName(body.name);
    const classId = body.classId;
    if (!classes.includes(classId)) fail(400, 'Выберите класс ученика.');
    const code = pickBadge();
    const id = randomUUID();
    // Keep the unique legacy database column populated without using it for authentication.
    const result = queries.addStudent.run({ id, name, classId, hash: digest(id), badge: code, loginName: normalizeName(name), time: now() });
    if (!result.changes) fail(409, 'В этом классе уже есть такое имя. Укажите другое имя или псевдоним.');
    return { student: teacherStudentView(getStudent(id)), code };
  }

  const studentMatch = path.match(/^\/api\/teacher\/students\/([a-f0-9-]{36})$/);
  if (studentMatch && (method === 'GET' || method === 'PATCH')) {
    requireRole(request, 'teacher');
    const id = studentMatch[1];
    const student = getStudent(id);
    if (method === 'GET') return detailView(student);

    if (body.action === 'rename') {
      const name = requireStudentName(body.name);
      const result = queries.renameStudent.run({ id, name, classId: student.class_id, loginName: normalizeName(name) });
      if (!result.changes) fail(409, 'В этом классе уже есть такое имя. Укажите другое имя или псевдоним.');
      return detailView(getStudent(id));
    }

    if (body.action === 'rotate-code') {
      let code;
      database.exec('BEGIN IMMEDIATE');
      try {
        code = pickBadge(getStudent(id).badge_code);
        queries.changeBadge.run(code, id);
        queries.deleteStudentSessions.run(id);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
      return { ...detailView(getStudent(id)), code };
    }

    if (body.action === 'reopen') {
      if (!queries.reopen.run(now(), id).changes) fail(409, 'Можно вернуть только отправленную или проверенную работу.');
      return detailView(getStudent(id));
    }

    if (body.action === 'grade') {
      const scores = body.scores;
      const feedback = body.feedback ?? '';
      if (!Array.isArray(scores) || scores.length !== criteria.length || scores.some((score, index) => (
        !Number.isInteger(score) || score < 0 || score > criteria[index].descriptors.length
      ))) {
        fail(400, 'Укажите от 0 до 2 баллов по каждому из семи критериев.');
      }
      if (typeof feedback !== 'string' || feedback.length > 2000) fail(400, 'Комментарий должен содержать до 2000 символов.');
      if (!queries.grade.run(JSON.stringify(scores), feedback.trim(), now(), id).changes) fail(409, 'Можно оценить только отправленную работу.');
      return detailView(getStudent(id));
    }

    fail(400, 'Действие не найдено.');
  }

  const classMatch = path.match(/^\/api\/teacher\/classes\/([АБВ])$/);
  if (classMatch && method === 'PATCH') {
    requireRole(request, 'teacher');
    if (typeof body.open !== 'boolean') fail(400, 'Укажите статус класса.');
    const id = classMatch[1];
    queries.setClassOpen.run(Number(body.open), id);
    return { class: classView(queries.class.get(id)) };
  }

  fail(404, 'Запрос не найден.');
}

const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
]);

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(payload));
}

function serveStatic(request, response, path) {
  if (request.method !== 'GET' && request.method !== 'HEAD') fail(405, 'Этот метод не поддерживается.');
  const pages = { '/': '/index.html', '/teacher': '/teacher.html', '/teacher/': '/teacher.html' };
  const name = pages[path] || path;
  const file = resolve(publicRoot, `.${name}`);
  if (!file.startsWith(`${publicRoot}${sep}`)) fail(404, 'Страница не найдена.');
  const type = contentTypes.get(extname(file));
  const stat = type ? statSync(file, { throwIfNoEntry: false }) : null;
  if (!stat?.isFile()) fail(404, 'Страница не найдена.');
  response.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = createReadStream(file);
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  try {
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    } catch {
      fail(400, 'Неверный адрес запроса.');
    }
    if (path.includes('\0') || path.includes('\\')) fail(400, 'Неверный адрес запроса.');
    if (path.startsWith('/api/')) {
      sendJson(response, 200, await handleApi(request, response, path));
    } else {
      serveStatic(request, response, path);
    }
  } catch (error) {
    request.resume();
    if (error instanceof HttpError) {
      sendJson(response, error.status, { error: error.message, ...error.details });
    } else {
      console.error('Сбой при обработке запроса:', error.code || error.name);
      sendJson(response, 500, { error: 'Произошла ошибка сервера. Попробуйте ещё раз.' });
    }
  }
});

server.listen(port, host, () => {
  console.log(`Мастерская игр запущена на порту ${server.address().port}.`);
});
