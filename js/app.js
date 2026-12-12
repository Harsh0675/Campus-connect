/* UI: hash routing, one generic table + form for every record type. */
(function () {
  const $ = (sel, el = document) => el.querySelector(sel);
  const view = $('#view'), dialog = $('#dialog'), form = $('#form');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const nameOf = (table, id, key = 'name') => Store.get(table, id)?.[key] ?? '—';
  const opts = (table, label) => () => Store.all(table).map(r => [r.id, label(r)]);
  const badge = v => `<span class="badge ${esc(String(v).toLowerCase())}">${esc(v)}</span>`;
  const departments = opts('departments', d => d.name);

  // Field: [key, label, type, options, required]
  const PAGES = {
    students: {
      title: 'Students', one: 'Student', hint: 'Manage student records and status',
      filter: ['status', ['Active', 'Graduated', 'Suspended']],
      fields: [
        ['name', 'Full name', 'text', null, true], ['email', 'Email', 'email', null, true], ['phone', 'Phone', 'tel'],
        ['enrollmentDate', 'Enrollment date', 'date'], ['year', 'Year of study', 'select', ['1', '2', '3', '4'], true],
        ['status', 'Status', 'select', ['Active', 'Graduated', 'Suspended'], true],
        ['departmentId', 'Department', 'select', departments, true]
      ],
      columns: [
        ['Name', r => r.name], ['Email', r => r.email], ['Phone', r => r.phone], ['Year', r => r.year],
        ['Department', r => nameOf('departments', r.departmentId)], ['Status', r => r.status, badge]
      ]
    },
    faculty: {
      title: 'Faculty', one: 'Faculty member', hint: 'Teaching staff and their departments',
      fields: [
        ['name', 'Full name', 'text', null, true], ['email', 'Email', 'email', null, true], ['phone', 'Phone', 'tel'],
        ['designation', 'Designation', 'text'], ['departmentId', 'Department', 'select', departments, true],
        ['hireDate', 'Hire date', 'date']
      ],
      columns: [
        ['Name', r => r.name], ['Email', r => r.email], ['Phone', r => r.phone], ['Designation', r => r.designation],
        ['Department', r => nameOf('departments', r.departmentId)], ['Hired', r => r.hireDate]
      ]
    },
    courses: {
      title: 'Courses', one: 'Course', hint: 'Course catalogue and assigned faculty',
      fields: [
        ['title', 'Course title', 'text', null, true], ['code', 'Course code', 'text', null, true],
        ['credits', 'Credits', 'number', null, true], ['departmentId', 'Department', 'select', departments, true],
        ['facultyId', 'Assigned faculty', 'select', opts('faculty', f => f.name)], ['description', 'Description', 'textarea']
      ],
      columns: [
        ['Code', r => r.code], ['Title', r => r.title], ['Credits', r => r.credits],
        ['Department', r => nameOf('departments', r.departmentId)], ['Faculty', r => nameOf('faculty', r.facultyId)]
      ]
    },
    enrollments: {
      title: 'Enrollments', one: 'Enrollment', hint: 'Who is taking which course, with grades',
      filter: ['status', ['Enrolled', 'Completed', 'Dropped']],
      fields: [
        ['studentId', 'Student', 'select', opts('students', s => `${s.name} (${s.email})`), true],
        ['courseId', 'Course', 'select', opts('courses', c => `${c.code} – ${c.title}`), true],
        ['grade', 'Grade', 'select', ['A', 'B', 'C', 'D', 'F']],
        ['status', 'Status', 'select', ['Enrolled', 'Completed', 'Dropped'], true]
      ],
      columns: [
        ['Student', r => nameOf('students', r.studentId)], ['Course', r => nameOf('courses', r.courseId, 'title')],
        ['Grade', r => r.grade || 'Not graded'], ['Status', r => r.status, badge]
      ]
    },
    departments: {
      title: 'Departments', one: 'Department', hint: 'Academic departments',
      fields: [['name', 'Department name', 'text', null, true], ['code', 'Department code', 'text', null, true]],
      columns: [['Name', r => r.name], ['Code', r => r.code], ['Created', r => String(r.createdAt || '').slice(0, 10)]]
    }
  };

  let query = '', status = '';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t.timer);
    t.timer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  function header(title, hint, actions = '') {
    return `<div class="page-head"><div><h1>${title}</h1><p>${hint}</p></div><div class="actions">${actions}</div></div>`;
  }

  function table(heads, rows, emptyText) {
    if (!rows.length) return `<div class="card empty">${emptyText}</div>`;
    return `<div class="card scroll"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }

  /* ---------- Dashboard ---------- */
  function dashboard() {
    const students = Store.all('students'), enrollments = Store.all('enrollments');
    const stats = [
      ['Total students', students.length], ['Faculty members', Store.all('faculty').length],
      ['Courses', Store.all('courses').length], ['Enrollments', enrollments.length],
      ['Departments', Store.all('departments').length], ['Active students', students.filter(s => s.status === 'Active').length]
    ];
    const bars = Store.all('departments').map(d => {
      const n = students.filter(s => s.departmentId === d.id).length;
      const width = students.length ? n * 100 / students.length : 0;
      return `<li><div><span>${esc(d.name)}</span><b>${n}</b></div><div class="bar"><i style="width:${width}%"></i></div></li>`;
    }).join('');
    const recent = enrollments.slice(-5).reverse().map(e =>
      `<li><div><span>${esc(nameOf('students', e.studentId))} · ${esc(nameOf('courses', e.courseId, 'title'))}</span>${badge(e.status)}</div></li>`).join('');
    const completed = enrollments.filter(e => e.status === 'Completed').length;
    const isEmpty = !students.length && !Store.all('departments').length;

    view.innerHTML = header('Dashboard', 'Overview of your college at a glance') +
      (isEmpty ? `<div class="card welcome"><p>No records yet. Load sample data to try the app, or start by adding a department.</p><button class="btn primary" data-act="sample">Load sample data</button></div>` : '') +
      `<section class="stats">${stats.map(([label, n]) => `<div class="card stat"><b>${n}</b><span>${label}</span></div>`).join('')}</section>
      <section class="two">
        <div class="card"><h2>Recent enrollments</h2><ul class="list">${recent || '<li>No enrollments yet</li>'}</ul></div>
        <div class="card"><h2>Students by department</h2><ul class="list">${bars || '<li>No departments yet</li>'}</ul></div>
      </section>
      <div class="card"><b>${completed}</b> completed out of ${enrollments.length} total enrollments</div>`;
  }

  /* ---------- Record pages ---------- */
  function visibleRows(name) {
    const page = PAGES[name], q = query.toLowerCase();
    return Store.all(name).filter(r =>
      (!status || r[page.filter[0]] === status) &&
      page.columns.some(([, get]) => String(get(r) ?? '').toLowerCase().includes(q)));
  }

  function renderRows(name) {
    const page = PAGES[name];
    const rows = visibleRows(name).map(r => `<tr>${page.columns.map(([, get, fmt]) => `<td>${fmt ? fmt(get(r)) : esc(get(r) || '—')}</td>`).join('')}
      <td class="row-actions"><button class="btn small" data-act="edit" data-id="${esc(r.id)}">Edit</button><button class="btn small danger" data-act="delete" data-id="${esc(r.id)}">Delete</button></td></tr>`);
    $('#results').innerHTML = table([...page.columns.map(c => c[0]), 'Actions'], rows,
      Store.all(name).length ? 'No records match your search.' : `No ${page.title.toLowerCase()} yet.`);
  }

  function recordPage(name) {
    const page = PAGES[name];
    const filter = page.filter ? `<select id="status" aria-label="Filter by status"><option value="">All statuses</option>${page.filter[1].map(s => `<option>${s}</option>`).join('')}</select>` : '';
    view.innerHTML = header(page.title, page.hint,
      `<button class="btn" data-act="csv">Export CSV</button><button class="btn primary" data-act="add">+ Add ${page.one.toLowerCase()}</button>`) +
      `<div class="toolbar"><input id="search" type="search" placeholder="Search ${page.title.toLowerCase()}..." aria-label="Search">${filter}</div><div id="results"></div>`;
    $('#search').oninput = e => { query = e.target.value; renderRows(name); };
    if (page.filter) $('#status').onchange = e => { status = e.target.value; renderRows(name); };
    renderRows(name);
  }

  function openForm(name, record) {
    const page = PAGES[name];
    const inputs = page.fields.map(([key, label, type, options, required]) => {
      const value = record?.[key] ?? '', attrs = `name="${key}" ${required ? 'required' : ''}`;
      let input;
      if (type === 'select') {
        const list = (typeof options === 'function' ? options() : options).map(o => Array.isArray(o) ? o : [o, o]);
        input = `<select ${attrs}><option value="">Select…</option>${list.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
      } else if (type === 'textarea') {
        input = `<textarea ${attrs} rows="3">${esc(value)}</textarea>`;
      } else {
        const extra = type === 'number' ? 'min="1" max="10"' : type === 'tel' ? 'pattern="[0-9+ \\-]{7,15}" title="7 to 15 digits"' : '';
        input = `<input type="${type}" ${attrs} ${extra} value="${esc(value)}">`;
      }
      return `<label>${label}${required ? ' *' : ''}${input}</label>`;
    }).join('');

    form.innerHTML = `<h2>${record ? 'Edit' : 'Add'} ${page.one.toLowerCase()}</h2>${inputs}<p class="error" id="error" role="alert"></p>
      <div class="actions"><button type="button" class="btn" id="cancel">Cancel</button><button class="btn primary">Save</button></div>`;
    $('#cancel').onclick = () => dialog.close();
    form.onsubmit = e => {
      e.preventDefault();
      try {
        const data = Object.fromEntries(new FormData(form));
        Store.put(name, record ? { ...data, id: record.id } : data);
        dialog.close();
        renderRows(name);
        toast(`${page.one} saved`);
      } catch (err) {
        $('#error').textContent = err.message;
      }
    };
    dialog.showModal();
  }

  /* ---------- Attendance ---------- */
  function attendance() {
    const courses = Store.all('courses');
    view.innerHTML = header('Attendance', 'Mark daily attendance. Below 75% is highlighted.') + (courses.length ? `
      <div class="toolbar">
        <select id="course" aria-label="Course">${courses.map(c => `<option value="${esc(c.id)}">${esc(c.code)} – ${esc(c.title)}</option>`).join('')}</select>
        <input id="date" type="date" value="${today()}" max="${today()}" aria-label="Date">
      </div><div id="results"></div>` : '<div class="card empty">Add a course first.</div>');
    if (!courses.length) return;
    $('#course').onchange = $('#date').onchange = roster;
    roster();
  }

  function roster() {
    const courseId = $('#course').value, date = $('#date').value;
    const rows = Store.all('enrollments').filter(e => e.courseId === courseId && e.status === 'Enrolled').map(e => {
      const marked = Store.all('attendance').find(a => a.courseId === courseId && a.studentId === e.studentId && a.date === date);
      const s = Store.attendanceSummary(courseId, e.studentId);
      return `<tr><td>${esc(nameOf('students', e.studentId))}</td>
        <td><label class="check"><input type="checkbox" data-student="${esc(e.studentId)}" ${!marked || marked.present ? 'checked' : ''}> Present</label></td>
        <td>${marked ? 'Saved' : 'Not saved'}</td>
        <td class="${s.percent !== null && s.percent < 75 ? 'low' : ''}">${s.percent === null ? '—' : `${s.percent}% (${s.present}/${s.total})`}</td></tr>`;
    });
    $('#results').innerHTML = table(['Student', 'Mark', 'This date', 'Overall'], rows, 'No students are currently enrolled in this course.') +
      (rows.length ? '<button class="btn primary" data-act="save-attendance">Save attendance</button>' : '');
  }

  /* ---------- Export / backup ---------- */
  function download(filename, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportCsv(name) {
    const page = PAGES[name];
    const cell = v => {
      let s = String(v ?? '');
      if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheets running it as a formula
      return `"${s.replace(/"/g, '""')}"`;
    };
    const lines = [page.columns.map(c => cell(c[0])), ...visibleRows(name).map(r => page.columns.map(([, get]) => cell(get(r))))];
    download(`${name}.csv`, '﻿' + lines.map(l => l.join(',')).join('\r\n'), 'text/csv');
  }

  /* ---------- Events and routing ---------- */
  const route = () => location.hash.slice(2) || 'dashboard';

  function render() {
    const name = route();
    query = ''; status = '';
    if (dialog.open) dialog.close();
    if (PAGES[name]) recordPage(name);
    else if (name === 'attendance') attendance();
    else dashboard();
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.hash === '#/' + (PAGES[name] || name === 'attendance' ? name : 'dashboard')));
    document.body.classList.remove('menu-open');
  }

  view.addEventListener('click', e => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    const { act, id } = button.dataset, name = route();
    if (act === 'add') openForm(name);
    if (act === 'edit') openForm(name, Store.get(name, id));
    if (act === 'csv') exportCsv(name);
    if (act === 'sample') { Store.loadSample(); render(); toast('Sample data loaded'); }
    if (act === 'delete' && confirm('Delete this record? Linked enrollments and attendance are removed too.')) {
      try { Store.remove(name, id); renderRows(name); toast('Deleted'); }
      catch (err) { toast(err.message); }
    }
    if (act === 'save-attendance') {
      const marks = Object.fromEntries([...view.querySelectorAll('[data-student]')].map(c => [c.dataset.student, c.checked]));
      if (!$('#date').value) return toast('Pick a date first');
      Store.markAttendance($('#course').value, $('#date').value, marks);
      roster();
      toast('Attendance saved');
    }
  });

  $('#menu').onclick = () => document.body.classList.toggle('menu-open');
  $('#backup').onclick = () => download(`campus-connect-backup-${today()}.json`, JSON.stringify(Store.dump(), null, 2), 'application/json');
  $('#restore').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (confirm('Replace all current data with this backup?')) { Store.replaceAll(data); render(); toast('Backup restored'); }
    } catch (err) {
      toast(err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message);
    }
    e.target.value = '';
  };

  window.addEventListener('hashchange', render);
  render();
})();
