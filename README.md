<div align="center">

# 🎓 Campus Connect

**College Management System — Minor Project**

Students, faculty, courses, attendance, marks and reports in one web app.

[![Deploy](https://github.com/Harsh0675/Campus-connect/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Harsh0675/Campus-connect/actions/workflows/deploy-pages.yml)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

### [🚀 Open the live app](https://harsh0675.github.io/Campus-connect/)

[📄 Report](docs/Campus-Connect-report.pdf) · [📊 Presentation](docs/Campus-Connect-presentation.pdf)

</div>

![Dashboard](docs/screenshots/dashboard.jpg)

## ✨ Features

| Module | What it does |
| --- | --- |
| 📈 Dashboard | Totals, recent enrollments, charts for departments, attendance and grades |
| 🗂️ Records | Add, edit, delete and search students, faculty, courses and departments |
| 📝 Enrollments | Link students to courses, with no duplicates |
| ✅ Attendance | Mark per course and date; students below 75% are highlighted |
| 🧮 Marks | Internal (30) and external (70), with automatic grades and SGPA |
| 🖨️ Reports | Printable report card and low-attendance list |
| 💾 Data | CSV export, JSON backup and restore |

Works on desktop and mobile.

## 🖼️ Screenshots

| Attendance | Marks and grades |
| --- | --- |
| ![Attendance](docs/screenshots/attendance.jpg) | ![Marks](docs/screenshots/marks.jpg) |

**Student report card**

![Report card](docs/screenshots/reports.jpg)

## 📚 Project documents

| Document | View | Edit |
| --- | --- | --- |
| Project report | [PDF](docs/Campus-Connect-report.pdf) | [Word](docs/Campus-Connect-report.docx) |
| Presentation | [PDF](docs/Campus-Connect-presentation.pdf) | [PowerPoint](docs/Campus-Connect-presentation.pptx) |

## 🚀 Run it locally

```bash
git clone https://github.com/Harsh0675/Campus-connect.git
cd Campus-connect
```

Open `index.html` in a browser. No install or build step is needed.

To run the tests (needs Node.js):

```bash
node --test
```

## 🏗️ How it works

```mermaid
flowchart LR
  U([User]) <--> A["Screens<br>js/app.js"]
  A <--> S["Data layer<br>js/store.js"]
  S <--> L[("localStorage")]
  A --> O["Print, CSV, backup"]
```

**Grades:** A 80+, B 65+, C 50+, D 40+, F below 40 (grade points 10, 8, 6, 4, 0).

**SGPA** = Σ (credits × grade points) ÷ Σ credits

### Data model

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

### Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Page layout and navigation |
| `styles.css` | Styling, mobile and print layouts |
| `js/store.js` | Storage, validation and calculations |
| `js/app.js` | Screens, forms, routing, export |
| `test/store.test.js` | Tests for the data layer |
| `docs/` | Report, presentation and screenshots |

## 🔭 Limitations and future scope

- Data stays in the browser it was entered in; it is not shared between users or devices.
- There is no login or user roles.
- Next steps: a server with a database, and admin, faculty and student logins.

## 👥 Team

| Name | Enrollment no. |
| --- | --- |
| Harsh Nagar | 0133CS241129 |
| Hemant Sahu | 0133CS241136 |
