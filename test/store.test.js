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

test('marks give a grade and a credit-weighted SGPA', () => {
  const s = createStore(memory());
  s.loadSample();
  const student = s.all('students')[0];
  assert.equal(s.result(student.id).rows[0].total, 88);
  assert.equal(s.result(student.id).sgpa, '10.00');
  const c2 = s.all('courses')[1];
  s.put('enrollments', { studentId: student.id, courseId: c2.id, status: 'Enrolled' });
  s.saveMarks(c2.id, student.id, 20, 35);
  assert.equal(s.result(student.id).sgpa, '8.29'); // (10*4 + 6*3) / 7
  assert.throws(() => s.saveMarks(c2.id, student.id, 31, 10), /0-30/);
});

test('low attendance list and removing marks with a course', () => {
  const s = createStore(memory());
  s.loadSample();
  assert.deepEqual(s.lowAttendance().map(r => r.percent), [50]);
  s.remove('courses', s.all('courses')[0].id);
  assert.equal(s.all('marks').length, 1);
});

test('data saved before marks existed still loads', () => {
  const storage = memory();
  storage.setItem('campus-connect-v1', JSON.stringify({ departments: [], faculty: [], students: [{ id: 'x' }], courses: [], enrollments: [], attendance: [] }));
  const s = createStore(storage);
  assert.equal(s.all('students').length, 1);
  assert.deepEqual(s.all('marks'), []);
});

test('an enrollment with marks or attendance cannot move to another student or course', () => {
  const s = createStore(memory());
  s.loadSample();
  const e = s.all('enrollments')[0];
  const course = s.all('courses')[1];
  assert.throws(() => s.put('enrollments', { ...e, courseId: course.id }), /attendance or marks/);
  assert.equal(s.get('enrollments', e.id).courseId, e.courseId);
  s.put('enrollments', { ...e, status: 'Dropped' }); // other changes are still allowed
  assert.equal(s.get('enrollments', e.id).status, 'Dropped');
  const fresh = s.put('enrollments', { studentId: s.all('students')[1].id, courseId: course.id, status: 'Enrolled', grade: '' });
  s.put('enrollments', { ...fresh, studentId: s.all('students')[2].id }); // no records yet, so allowed
});

test('damaged saved data is kept, not overwritten', () => {
  const storage = memory();
  storage.setItem('campus-connect-v1', '{broken');
  const s = createStore(storage);
  assert.equal(s.damaged, true);
  s.put('departments', { name: 'Civil', code: 'CE' });
  assert.equal(storage.getItem('campus-connect-v1-damaged'), '{broken');
  assert.equal(createStore(memory()).damaged, false);
});

test('restore rejects a backup with links to missing records', () => {
  const s = createStore(memory());
  s.loadSample();
  const good = s.dump();
  for (const [table, field] of [['students', 'departmentId'], ['courses', 'facultyId'], ['enrollments', 'courseId'], ['marks', 'studentId']]) {
    const bad = JSON.parse(JSON.stringify(good));
    bad[table][0][field] = 'missing';
    assert.throws(() => s.replaceAll(bad), /missing records/, `${table}.${field}`);
  }
  assert.deepEqual(s.dump(), good);
  good.courses[0].facultyId = ''; // a course without a teacher is valid
  s.replaceAll(good);
});
