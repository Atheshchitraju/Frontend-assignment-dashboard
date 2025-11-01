# 🎓 Assignment & Review Dashboard

A responsive React + Tailwind dashboard for managing student assignments. Students can view tasks, confirm submissions via a two-step flow, and track progress. Admins can create assignments, attach Drive links, and monitor student submissions with visual progress bars using localStorage.

## 🚀 Features
- Register/Login (Role-based)
- Admin: Create assignments & track submissions
- Student: View, filter & confirm submissions
- Progress tracking with responsive UI
- Persistent localStorage data
- Fully mobile-responsive

## 🛠️ Stack
- React.js
- Tailwind CSS
- HTML + CSS
- localStorage (for mock backend)

## ⚙️ Setup
```bash
npm install
npm start
```

## 🧩 Folder Structure
```
assignment-dashboard/
├── README.md
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── index.html
└── src/
    ├── index.js
    ├── index.css
    ├── App.jsx
    ├── components/
    │   ├── RegisterForm.jsx
    │   ├── LoginForm.jsx
    │   ├── Dashboard.jsx
    │   ├── StudentDashboard.jsx
    │   ├── AdminDashboard.jsx
    │   └── ProgressBar.jsx
    └── data/
        └── mockAssignments.json
```

## 💻 Developer
Created by **athesh naidu**.
