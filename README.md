# 🚀 MockAI - AI Powered Technical Mock Interview Platform

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue?logo=react" />
  <img src="https://img.shields.io/badge/Vite-Fast-purple?logo=vite" />
  <img src="https://img.shields.io/badge/Node.js-Backend-green?logo=node.js" />
  <img src="https://img.shields.io/badge/Express.js-API-black?logo=express" />
  <img src="https://img.shields.io/badge/MongoDB-Database-green?logo=mongodb" />
  <img src="https://img.shields.io/badge/Google-Gemini-blue?logo=google" />
  <img src="https://img.shields.io/badge/TailwindCSS-Styling-38BDF8?logo=tailwindcss" />
  <img src="https://img.shields.io/badge/License-MIT-success" />
</p>

---

# 🤖 About MockAI

**MockAI** is an AI-powered technical mock interview platform that generates personalized interview questions from your resume.

Instead of answering generic interview questions, candidates receive questions based on:

- 📄 Resume
- 💻 Technical Skills
- 🎯 Experience Level
- 🏢 Previous Companies
- 📚 Projects
- 🛠 Selected Technologies

After the interview, MockAI evaluates the answers using **Google Gemini AI** and provides an intelligent performance report with personalized improvement suggestions.

---

# ✨ Features

## 🔐 Accounts, Profile & History

- Passwordless login with email **or** mobile number via a 6-digit OTP
- Nodemailer (SMTP) for email, MSG91 or Twilio for SMS
- Development mode prints the OTP to the server console (never sent to the browser)
- Hashed OTPs, 5-minute expiry, 5 attempts, resend cooldown and rate limiting
- JWT stored in an httpOnly cookie, with logout and server-side token revocation
- Profile page: avatar, skills, total tests, average/best score, progress chart and badges
- Interview history with date, technologies and score
- Sessions are linked to the logged-in user and only visible to that user
- Branded PDF report download with scores, strengths, weak areas, improvement plan and badges
- All interview flows require a signed-in account

See **[AUTH_PROFILE_SETUP.md](./AUTH_PROFILE_SETUP.md)** for provider setup and the full testing checklist.

---

## 📄 Resume Analysis

- Upload PDF Resume
- Upload DOCX Resume
- AI Resume Parsing
- Skills Extraction
- Experience Detection
- Education Detection
- Projects Detection
- Company Detection

---

## 🎯 Smart Interview Generator

Generate interviews based on

- Java
- Python
- JavaScript
- React
- Node.js
- Express
- MongoDB
- SQL
- HTML
- CSS
- Data Structures
- Algorithms
- Operating System
- DBMS
- System Design
- Any Custom Technology

---

## ⚙️ Interview Configuration

Candidates can customize

- 👨‍💻 Beginner
- 🚀 Intermediate
- 🔥 Advanced

Question Count

- 10 Questions
- 15 Questions
- 20 Questions

Question Types

- ✅ MCQ
- ✅ True / False
- ✅ Fill in the Blank
- ✅ Short Answer
- ✅ Code Output

Difficulty

- 🟢 Easy
- 🟡 Medium
- 🔴 Hard

Interview Style

- Standard
- Technical
- FAANG
- Practical

Timer

- ⏰ Timed Interview
- ♾ Untimed Interview

---

## 🛡️ Resume Proof Score

MockAI can verify the skills your resume actually claims to know.

- Skills are matched between your resume and the tech stacks you select for the test.
- Each selected skill gets **2–3 questions of increasing depth** (fundamentals → applied reasoning → production edge cases).
- When the test has room, general warm-up questions are kept alongside the depth questions.
- If the question count cannot cover every matched skill, you choose which skills to verify.
- Every verified skill is labelled **Proven**, **Shaky**, or **Not Shown**, with a short reason and one improvement tip.

Scoring rules:

| Label | Rule |
| --- | --- |
| ✅ Proven | Skill score ≥ 70% **and** the deepest question scored ≥ 70% |
| 🟡 Shaky | Skill score ≥ 40% |
| 🔴 Not Shown | Below 40%, unanswered, or no usable questions |

An empty skill selection opts out and generates a normal test.

---

# 🧠 AI Powered Evaluation

MockAI automatically evaluates

✅ Objective Questions

AND

🤖 AI evaluates

- Short Answers
- Concept Understanding
- Explanation Quality
- Technical Accuracy

Finally it generates

- 📊 Score
- 📈 Technology-wise Analysis
- 📉 Weak Areas
- 🏆 Strengths
- 🎯 Personalized Learning Plan

---

# 📊 Result Dashboard

The report contains

- Overall Score
- Technology Score
- Difficulty Analysis
- Question Type Analysis
- Accuracy Percentage
- Time Taken
- AI Suggestions
- Improvement Roadmap
- Achievement Badges
- Resume Proof Score badges for claimed skills

---

# 🏗 Project Architecture

```
                Resume Upload
                       │
                       ▼
            Resume Parser (PDF/DOCX)
                       │
                       ▼
                Google Gemini AI
                       │
      Extract Skills + Experience
                       │
                       ▼
          Interview Question Generator
                       │
                       ▼
              MongoDB Database
                       │
                       ▼
              Candidate Takes Test
                       │
                       ▼
               AI Evaluation Engine
                       │
                       ▼
              Personalized Report
```

---

# 🛠 Tech Stack

## 🎨 Frontend

| Technology | Purpose |
|------------|----------|
| ⚛ React | UI Development |
| ⚡ Vite | Fast Build Tool |
| 🎨 Tailwind CSS | Styling |
| 🎬 Framer Motion | Animations |
| 📈 Recharts | Charts |
| 🌐 Axios | API Calls |

---

## ⚙ Backend

| Technology | Purpose |
|------------|----------|
| 🟢 Node.js | Runtime |
| 🚂 Express.js | REST API |
| 🍃 MongoDB | Database |
| 📦 Mongoose | ODM |
| 📤 Multer | File Upload |
| 📄 pdf-parse | PDF Parsing |
| 📃 Mammoth | DOCX Parsing |

---

## 🤖 AI

| Technology | Purpose |
|------------|----------|
| 🧠 Google Gemini AI | Resume Analysis |
| 🤖 Gemini API | Question Generation |
| 📝 Gemini | AI Evaluation |
| 🎯 Gemini | Improvement Suggestions |

---

# 📂 Project Structure

```
MockInterviewAI
│
├── client
│   ├── src
│   │   ├── components
│   │   ├── pages
│   │   ├── services
│   │   ├── hooks
│   │   ├── assets
│   │   └── App.jsx
│   │
│   └── vite.config.js
│
├── server
│   ├── controllers
│   ├── routes
│   ├── middleware
│   ├── models
│   ├── uploads
│   ├── services
│   ├── utils
│   └── server.js
│
├── README.md
└── LICENSE
```

---

# 🔄 Workflow

```
Resume Upload
      │
      ▼
Resume Parsing
      │
      ▼
Gemini Resume Analysis
      │
      ▼
Technology Selection
      │
      ▼
Interview Generation
      │
      ▼
Take Test
      │
      ▼
Submit Answers
      │
      ▼
AI Evaluation
      │
      ▼
Result Dashboard
```

---

# 🌐 REST API

| Method | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/health` | Server Status |
| POST | `/api/auth/request-otp` | Send an OTP to an email or mobile number |
| POST | `/api/auth/verify-otp` | Verify OTP and set the auth cookie |
| GET | `/api/auth/me` | Current user (or `null`) |
| POST | `/api/auth/logout` | Clear the auth cookie |
| PATCH | `/api/auth/profile` | Update name, avatar and skills |
| GET | `/api/profile` | Profile stats, progress and badges |
| GET | `/api/history` | Paginated interview history for the user |
| POST | `/api/resume/parse` | Parse Resume |
| POST | `/api/test/generate` | Generate Interview |
| GET | `/api/test/:id` | Fetch Questions |
| POST | `/api/test/:id/submit` | Submit Interview |
| GET | `/api/results/:id` | Get Result |

---

# ⚡ Installation

## Clone Repository

```bash
git clone https://github.com/yourusername/MockAI.git

cd MockAI
```

---

## Backend

```bash
cd server

npm install

npm run dev
```

---

## Frontend

```bash
cd client

npm install

npm run dev
```

---

# 🔐 Environment Variables

Create

```
server/.env
```

```env
PORT=5001

MONGO_URI=your_mongodb_uri

GEMINI_API_KEY=your_gemini_key

GEMINI_MODEL=gemini-3.6-flash

# AI usage limits
AI_DAILY_LIMIT=50
AI_RATE_LIMIT_MAX=30
AI_RATE_WINDOW_MS=300000

# Auth
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
AUTH_COOKIE_NAME=mockai_token
AUTH_COOKIE_DAYS=7
COOKIE_SECURE=false
COOKIE_SAMESITE=lax

# OTP
OTP_TTL_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_SECONDS=30
OTP_GRACE_SECONDS=60
OTP_SECRET=
AUTH_RATE_LIMIT_REQUESTS=
AUTH_RATE_LIMIT_VERIFY=
NODE_ENV=development

# Email OTP
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=MockAI <no-reply@mockai.local>

# SMS OTP: msg91 | twilio | console
SMS_PROVIDER=console
MSG91_AUTH_KEY=
MSG91_TEMPLATE_ID=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM=
```

`SMS_PROVIDER=console` (and no SMTP host) keeps local development working without
paid providers — the OTP is printed in the server console.

---

# 📦 Dependencies

## Frontend

- React
- Vite
- TailwindCSS
- Framer Motion
- Recharts
- Axios
- jsPDF
- canvas-confetti

## Backend

- Express
- MongoDB
- Mongoose
- Multer
- pdf-parse
- Mammoth
- dotenv
- cors
- cookie-parser
- jsonwebtoken
- nodemailer

---

# 🔒 Security

✔ API Keys stay on the server

✔ Temporary uploads deleted

✔ Correct answers hidden before submission

✔ MongoDB secured

✔ Environment variables protected

✔ OTPs hashed (HMAC-SHA256 + salt), expire in 5 minutes and are limited to 5 attempts

✔ JWT stored in an httpOnly cookie; logout revokes previously issued tokens; users can only access their own sessions and results

✔ Auth endpoints rate-limited per IP, with a resend cooldown

✔ State-changing requests checked against allowlisted origins (CSRF protection)

✔ Per-user AI rate limit and weighted daily AI quota shared across every AI route

---

# 🚀 Future Enhancements

- 📧 Email Reports
- 🌍 Multi-language Support
- 💻 Live Coding Editor
- 🎥 Video Interviews
- 📱 Mobile App
- 🏢 Company-specific Interview Templates
- 📊 Admin Dashboard
- 🧠 AI Career Guidance

---

# 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push the branch
5. Open a Pull Request

---

# ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub!

---

# 👨‍💻 Developed By

**Your Name**

Made with ❤️ using **React**, **Node.js**, **MongoDB**, and **Google Gemini AI**.

---

## 🎉 Happy Coding!
