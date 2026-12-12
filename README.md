# Campus Connect – College Management System

A web app for managing a college's students, faculty, courses, enrollments, attendance and departments. Built as a college minor project.

## Features

- Dashboard with totals, recent enrollments and students per department
- Add, edit, delete and search records; filter by status
- Attendance marking per course and date, with students below 75% highlighted
- Marks entry with automatic grades (A 80+, B 65+, C 50+, D 40+, else F) and credit-weighted SGPA
- Dashboard charts for attendance and grades
- Printable report card and low-attendance list
- Validation: unique emails and codes, no duplicate enrollments, linked records stay consistent
- CSV export, plus JSON backup and restore
- Works on desktop and mobile

## Technology

HTML, CSS and plain JavaScript. No framework and no build step. Data is stored in the browser's `localStorage`.

## Run it

Open `index.html` in a browser. To run the tests (needs Node.js):

```
node --test
```

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and navigation |
| `styles.css` | Styling and mobile layout |
| `js/store.js` | Data layer: storage, validation, relationships |
| `js/app.js` | Screens, forms, routing, export |
| `test/store.test.js` | Tests for the data layer |

## Data model

```mermaid
erDiagram
  DEPARTMENT ||--o{ STUDENT : has
  DEPARTMENT ||--o{ FACULTY : has
  DEPARTMENT ||--o{ COURSE : offers
  FACULTY |o--o{ COURSE : teaches
  STUDENT ||--o{ ENROLLMENT : makes
  COURSE ||--o{ ENROLLMENT : receives
  STUDENT ||--o{ ATTENDANCE : has
  COURSE ||--o{ ATTENDANCE : records
  STUDENT ||--o{ MARKS : scores
  COURSE ||--o{ MARKS : assesses
```

## Limitations and future scope

- Data is stored only in the browser it was entered in. It is not shared between users or devices.
- There is no login or user roles.
- Next steps: a server with a database (for example Node.js with PostgreSQL), admin / faculty / student logins.
