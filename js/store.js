/* Data layer: all records live in one object saved to localStorage.
   Works in the browser (window.Store) and in Node (for tests). */
(function (root) {
  const KEY = 'campus-connect-v1';
  const TABLES = ['departments', 'faculty', 'students', 'courses', 'enrollments', 'attendance'];

  const empty = () => Object.fromEntries(TABLES.map(t => [t, []]));
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

  function createStore(storage) {
    let db = load();

    function load() {
      try {
        const saved = JSON.parse(storage.getItem(KEY));
        if (saved && TABLES.every(t => Array.isArray(saved[t]))) return saved;
      } catch (e) { /* damaged data: start fresh */ }
      return empty();
    }

    const save = () => storage.setItem(KEY, JSON.stringify(db));
    const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const all = table => db[table];
    const get = (table, id) => db[table].find(r => r.id === id);

    // Rules a database would normally enforce with UNIQUE constraints.
    function check(table, rec) {
      const clash = fields => db[table].some(r => r.id !== rec.id && fields.every(f => same(r[f], rec[f])));
      if ((table === 'students' || table === 'faculty') && clash(['email'])) return 'That email is already in use.';
      if ((table === 'departments' || table === 'courses') && clash(['code'])) return 'That code is already in use.';
      if (table === 'enrollments' && clash(['studentId', 'courseId'])) return 'This student is already enrolled in that course.';
      return null;
    }

    function put(table, data) {
      const rec = { ...data };
      for (const k in rec) if (typeof rec[k] === 'string') rec[k] = rec[k].trim();
      const error = check(table, rec);
      if (error) throw new Error(error);
      const i = db[table].findIndex(r => r.id === rec.id);
      if (i >= 0) {
        db[table][i] = { ...db[table][i], ...rec };
      } else {
        rec.id = newId();
        rec.createdAt = new Date().toISOString();
        db[table].push(rec);
      }
      save();
      return rec;
    }

    // Deleting keeps references consistent (like foreign keys).
    function remove(table, id) {
      const drop = (t, keep) => { db[t] = db[t].filter(keep); };
      if (table === 'departments' && ['students', 'faculty', 'courses'].some(t => db[t].some(r => r.departmentId === id))) {
        throw new Error('This department still has students, faculty or courses.');
      }
      if (table === 'faculty') db.courses.forEach(c => { if (c.facultyId === id) c.facultyId = ''; });
      if (table === 'students') {
        drop('enrollments', e => e.studentId !== id);
        drop('attendance', a => a.studentId !== id);
      }
      if (table === 'courses') {
        drop('enrollments', e => e.courseId !== id);
        drop('attendance', a => a.courseId !== id);
      }
      if (table === 'enrollments') {
        const e = get('enrollments', id);
        if (e) drop('attendance', a => !(a.studentId === e.studentId && a.courseId === e.courseId));
      }
      drop(table, r => r.id !== id);
      save();
    }

    // marks: { studentId: true (present) | false (absent) }
    function markAttendance(courseId, date, marks) {
      db.attendance = db.attendance.filter(a => !(a.courseId === courseId && a.date === date && a.studentId in marks));
      for (const [studentId, present] of Object.entries(marks)) {
        db.attendance.push({ id: newId(), courseId, studentId, date, present: !!present });
      }
      save();
    }

    function attendanceSummary(courseId, studentId) {
      const rows = db.attendance.filter(a => a.courseId === courseId && a.studentId === studentId);
      const present = rows.filter(a => a.present).length;
      return { present, total: rows.length, percent: rows.length ? Math.round(present * 100 / rows.length) : null };
    }

    function replaceAll(data) {
      const valid = data && TABLES.every(t => Array.isArray(data[t]) && data[t].every(r => r && typeof r.id === 'string'));
      if (!valid) throw new Error('This file is not a Campus Connect backup.');
      db = Object.fromEntries(TABLES.map(t => [t, data[t]]));
      save();
    }

    const clear = () => { db = empty(); save(); };
    const dump = () => JSON.parse(JSON.stringify(db));

    function loadSample() {
      clear();
      const cs = put('departments', { name: 'Computer Science', code: 'CSE' });
      const ec = put('departments', { name: 'Electronics', code: 'ECE' });
      const f1 = put('faculty', { name: 'Dr. Meera Iyer', email: 'meera@example.edu', phone: '9000000001', designation: 'Professor', departmentId: cs.id, hireDate: '2018-07-02' });
      const f2 = put('faculty', { name: 'Prof. Arjun Rao', email: 'arjun@example.edu', phone: '9000000002', designation: 'Assistant Professor', departmentId: ec.id, hireDate: '2021-01-11' });
      const students = ['Aarav Sharma', 'Diya Patel', 'Kabir Singh', 'Ananya Gupta'].map((name, i) => put('students', {
        name, email: name.split(' ')[0].toLowerCase() + '@example.edu', phone: '90000001' + (10 + i),
        enrollmentDate: '2025-08-01', year: String(i % 2 + 2), status: 'Active', departmentId: i < 3 ? cs.id : ec.id
      }));
      const c1 = put('courses', { title: 'Database Management Systems', code: 'CS301', credits: '4', departmentId: cs.id, facultyId: f1.id, description: 'Relational model, SQL and normalisation.' });
      const c2 = put('courses', { title: 'Digital Circuits', code: 'EC201', credits: '3', departmentId: ec.id, facultyId: f2.id, description: 'Logic gates and sequential circuits.' });
      students.forEach((s, i) => put('enrollments', { studentId: s.id, courseId: i < 3 ? c1.id : c2.id, grade: i === 0 ? 'A' : '', status: i === 0 ? 'Completed' : 'Enrolled' }));
      ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].forEach((d, i) =>
        markAttendance(c1.id, d, { [students[1].id]: true, [students[2].id]: i % 2 === 0 }));
    }

    return { all, get, put, remove, markAttendance, attendanceSummary, replaceAll, clear, dump, loadSample };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = createStore;
  else root.Store = createStore(root.localStorage);
})(this);
