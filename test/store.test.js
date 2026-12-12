const test = require('node:test');
const assert = require('node:assert');
const createStore = require('../js/store.js');

const memory = () => {
  const m = {};
  return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } };
};

test('data persists between sessions', () => {
  const storage = memory();
  createStore(storage).put('departments', { name: 'Civil', code: 'CE' });
  assert.equal(createStore(storage).all('departments')[0].name, 'Civil');
});

test('codes, emails and enrollments must be unique', () => {
  const s = createStore(memory());
  s.loadSample();
  assert.throws(() => s.put('departments', { name: 'X', code: 'cse' }), /code/);
  assert.throws(() => s.put('students', { name: 'X', email: 'AARAV@example.edu' }), /email/);
  const e = s.all('enrollments')[0];
  assert.throws(() => s.put('enrollments', { studentId: e.studentId, courseId: e.courseId }), /already enrolled/);
});

test('editing a record keeps its id', () => {
  const s = createStore(memory());
  const d = s.put('departments', { name: 'Civil', code: 'CE' });
  s.put('departments', { id: d.id, name: 'Civil Engg', code: 'CE' });
  assert.equal(s.all('departments').length, 1);
  assert.equal(s.get('departments', d.id).name, 'Civil Engg');
});

test('deleting keeps references consistent', () => {
  const s = createStore(memory());
  s.loadSample();
  assert.throws(() => s.remove('departments', s.all('departments')[0].id), /still has/);
  const course = s.all('courses')[0];
  s.remove('faculty', course.facultyId);
  assert.equal(s.get('courses', course.id).facultyId, '');
  s.remove('courses', course.id);
  assert.ok(s.all('enrollments').every(e => e.courseId !== course.id));
  assert.ok(s.all('attendance').every(a => a.courseId !== course.id));
});

test('attendance percentage, and re-marking a date replaces it', () => {
  const s = createStore(memory());
  s.markAttendance('c', '2026-01-01', { a: true });
  s.markAttendance('c', '2026-01-02', { a: true });
  s.markAttendance('c', '2026-01-02', { a: false });
  assert.deepEqual(s.attendanceSummary('c', 'a'), { present: 1, total: 2, percent: 50 });
});

test('restore rejects files that are not backups', () => {
  const s = createStore(memory());
  s.loadSample();
  const backup = s.dump();
  assert.throws(() => s.replaceAll({ students: [] }), /not a Campus Connect backup/);
  s.clear();
  s.replaceAll(backup);
  assert.equal(s.all('students').length, 4);
});
