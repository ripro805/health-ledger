<div align="center">

<img src="https://img.shields.io/badge/Status-Live%20%F0%9F%9F%A2-brightgreen?style=for-the-badge" />
<img src="https://img.shields.io/badge/Client-Kanti%20Diagnostic%20Centre-blue?style=for-the-badge" />
<img src="https://img.shields.io/badge/Type-Paid%20Project-gold?style=for-the-badge&color=f59e0b" />

# 🏥 Health Ledger
### Billing & Receipt Management System

**A full-stack, production-grade billing system built exclusively for [Kanti Diagnostic Centre](https://kanti-diagnostic-centre.vercel.app).**

[![🚀 Live Demo](https://img.shields.io/badge/🚀%20Live%20Demo-kanti--diagnostic--centre.vercel.app-6366f1?style=for-the-badge&logo=vercel)](https://kanti-diagnostic-centre.vercel.app)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧾 **Receipt Management** | Create, view, print, and manage patient receipts |
| 👨‍⚕️ **Doctor Management** | Track referring doctors and their commissions |
| 🧑‍🤝‍🧑 **Patient Management** | Full patient records with contact & history |
| 💳 **Payment Tracking** | Track paid/due amounts with real-time balance |
| 📊 **Dashboard Analytics** | Revenue, collection, and due summaries |
| 🔐 **Secure Auth** | Role-based login with session management |
| 📧 **Email Integration** | Password reset and activation via Resend |
| 🖨️ **PDF Printing** | One-click professional receipt printing |

---

## 🛠️ Tech Stack

<div align="center">

![React](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TanStack](https://img.shields.io/badge/TanStack_Start-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Neon](https://img.shields.io/badge/Neon_DB-00E599?style=flat-square&logo=neon&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

</div>

---

## 🚀 Local Development

### Prerequisites
- **Node.js** v18+ — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- **PostgreSQL** database (Neon recommended)

### Setup

```sh
# Clone the repository
git clone https://github.com/ripro805/health-ledger.git
cd health-ledger

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# → Fill in your values (see Environment Variables section below)

# Run development server
npm run dev
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` and fill in the values. **Never commit `.env` with real secrets.**

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `RESEND_API_KEY` | Resend API key for emails |
| `SESSION_SECRET` | Secure random string for session encryption |
| `SITE_ORIGIN` | Base URL (e.g. `https://kanti-diagnostic-centre.vercel.app`) |

---

## 🗄️ Database Migrations

SQL migrations live in `supabase/migrations/`. To apply them:

```bash
# Set your database URL
export DATABASE_URL="postgresql://user:pass@host:5432/dbname"

# Run migrations
npm run migrate
```

> The migration runner executes `.sql` files in `supabase/migrations` in filename order, inside a transaction.

---

## 📦 Deployment (Vercel)

1. Push to `main` branch
2. Connect repo to [Vercel](https://vercel.com)
3. Add all environment variables in **Project Settings → Environment Variables**
4. Run migrations against production DB before first deploy

---

## 🧰 Utility Scripts

| Script | Purpose |
|---|---|
| `npm run migrate` | Apply SQL migrations |
| `node seed-users.mjs` | Seed initial users |
| `node remove-patient.mjs` | Remove a specific patient and their records |
| `node clear-data.mjs` | Clear all test data |

---

## 👨‍💻 Developer

<div align="center">

**Md. Rifat Islam Rizvi**
*Full Stack Developer*

[![GitHub](https://img.shields.io/badge/GitHub-ripro805-181717?style=flat-square&logo=github)](https://github.com/ripro805)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Md._Rifat_Islam_Rizvi-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/md-rifat-islam-rizvi-9b5273328/)
[![Portfolio](https://img.shields.io/badge/Portfolio-rizvi.dev-6366f1?style=flat-square&logo=globe)](https://portfolio-rizvi-teal.vercel.app)
[![Email](https://img.shields.io/badge/Email-rifatrizviofficial001@gmail.com-EA4335?style=flat-square&logo=gmail)](mailto:rifatrizviofficial001@gmail.com)

</div>

---

<div align="center">

*Built with ❤️ for **Kanti Diagnostic Centre** — All rights reserved © 2026*

</div>
