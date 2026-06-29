# سلاح التلميذ — Meeting Management & Analytics System

A full-stack bilingual (English / Arabic) meeting management platform for the **Selah El Telmeez** content sector team. Records every meeting, tracks action items, and delivers a rich analytics dashboard with qualitative insights.

---

## ✨ Features

| Module | Description |
|---|---|
| **Bilingual form** | Fill meetings in English or Arabic — single toggle switches everything including dropdown options, labels, layout direction (LTR/RTL), and saved language |
| **Smart dropdowns** | 151 employees pre-loaded with section filter; suggestions for objectives, locations, blockers, action items — all ending in OTHER |
| **Analytics dashboard** | 8 KPIs, 8 charts, auto-generated qualitative insights engine, 9 simultaneous filters |
| **Meeting detail drawer** | Click any meeting row for full details — attendees, action items, notes, next meeting |
| **REST API** | Full CRUD + `/analytics` endpoint with 16 SQL aggregations |
| **JWT auth** | Secure login, role-based access, 7-day token |

---

## 🚀 Run locally — 2 commands

```bash
# 1. Install everything + seed the database (151 employees + 12 sample meetings)
npm run setup

# 2. Start dev server (API on :5000, React on :3000)
npm run dev
```

Open **http://localhost:3000**

### Login
| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Administrator |
| `manager` | `manager123` | Content Director |

---

## ☁️ Deploy to GitHub Pages / Cloud

### Option A — Render (recommended, free tier, 1 click)

1. Push this repo to GitHub
2. Go to **render.com → New → Web Service**
3. Connect your GitHub repo
4. Render reads `render.yaml` automatically — click **Deploy**
5. Your live URL: `https://slt-meetings.onrender.com`

### Option B — Railway

1. Push to GitHub
2. **railway.app → New Project → Deploy from GitHub repo**
3. Set env vars (see below)
4. Add start command: `node server/index.js`
5. Build command: `npm install && cd client && npm install && npm run build && node database/init.js`

### Option C — Heroku

```bash
heroku create slt-meetings
heroku config:set NODE_ENV=production JWT_SECRET=your_secret_here
git push heroku main
heroku run node database/init.js
```

### Environment variables (production)

```env
NODE_ENV=production
PORT=5000
JWT_SECRET=<generate a strong random string>
JWT_EXPIRES_IN=7d
DB_PATH=./database/slt_meetings.db
CLIENT_URL=https://your-app-domain.com
```

---

## 📁 Project structure

```
slt-meetings/
├── server/
│   ├── index.js               Express server — serves API + React build
│   ├── middleware/auth.js      JWT authentication middleware
│   └── routes/
│       ├── auth.js             POST /api/auth/login, GET /api/auth/me
│       ├── meetings.js         Full CRUD + /analytics endpoint
│       └── members.js          151 employee records
├── database/
│   ├── db.js                  SQLite singleton connection
│   └── init.js                Schema + 151 employees + 12 sample meetings
├── client/src/
│   ├── App.jsx                Root — topbar, lang toggle, page routing
│   ├── api.js                 All API calls (axios)
│   ├── context/AuthContext.js JWT auth state
│   └── pages/
│       ├── Login.jsx           Bilingual login screen
│       ├── MeetingForm.jsx     Bilingual meeting input form
│       └── MeetingDashboard.jsx Analytics + insights dashboard
├── .github/workflows/ci.yml   GitHub Actions — build + smoke test
├── render.yaml                One-click Render deployment config
├── Procfile                   Heroku / Railway process file
└── .env                       Local dev config (not committed)
```

---

## 📊 Analytics dashboard

### Filters (9 simultaneous)
Date range · Term · Grade level · Subject · Milestone · Objective type · Capacity outcome · Exam shift · Full-text search

### Charts (8)
- Meetings over time — line chart
- Meeting objective frequency — horizontal bar
- By milestone — bar chart
- By subject — bar chart
- Cognitive balance flagged — bar chart
- Digital enhancements requested — bar chart
- Capacity outcomes — doughnut
- Action item ownership & completion — grouped bar

### KPIs (8)
Total meetings · Average attendance · Total action items · Completion % · Blocker rate · Exam pattern shifts · Capacity shortfalls · Open actions

### Insights engine (auto-generated)
Generates 8–10 qualitative bullets per filter state, covering:
- Blocker rate risk level
- Action item backlog risk
- Ministry exam shift frequency
- Attendance adequacy
- Meeting type distribution pattern
- Pipeline phase concentration
- Cognitive balance (Bloom's) gaps
- Capacity shortfall trend
- Facilitator continuity analysis

---

## 🗃 Database schema

```sql
users                  -- Admin + 151 employee accounts
members                -- 151 Selah El Telmeez employees (full org hierarchy)
meetings               -- Core meeting record
meeting_attendees      -- Per-meeting attendance (linked to members)
meeting_action_items   -- Action items with owner, deadline, status
```

### API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/meetings` | List with filters |
| GET | `/api/meetings/analytics` | Full analytics payload |
| GET | `/api/meetings/:id` | Single meeting + attendees + actions |
| POST | `/api/meetings` | Create |
| PUT | `/api/meetings/:id` | Update |
| DELETE | `/api/meetings/:id` | Delete (admin only) |
| GET | `/api/members` | All 151 employees |

### Filter query params (`/api/meetings` & `/api/meetings/analytics`)
`dateFrom` `dateTo` `term` `grade` `subject` `milestone` `facilitator` `objective` `capacity` `exam` `section` `search`

---

## 🌐 Bilingual

The entire app toggles between English (LTR) and Arabic (RTL) in one click. The language toggle in the topbar updates:
- All labels, headings, and buttons
- All dropdown option text
- Chart titles, subtitles, and axis labels
- Meeting table column headers and row content
- Detail drawer field labels, discussion notes, cognitive levels, action items
- All insight bullets (fully re-generated in the target language)
- Layout direction (LTR ↔ RTL)

---

## 🔑 Changing the admin password

```bash
# Using the Node REPL
node -e "
const bcrypt = require('bcryptjs');
const db = require('./database/db')();
db.prepare(\"UPDATE users SET password=? WHERE username='admin'\")
  .run(bcrypt.hashSync('your_new_password', 10));
console.log('Done');
"
```
