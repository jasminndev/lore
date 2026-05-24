# LORE — Institutional Knowledge Transfer Platform

AI-powered onboarding platform that turns company documentation, incidents, and tribal engineering knowledge into a structured learning system.

---

## Quick start

```bash
npm install
npm run dev
# → http://localhost:3000
```

## Demo accounts

| Role        | Email             | Password   | Redirects to         |
|-------------|-------------------|------------|----------------------|
| Intern      | aziz@uzum.uz      | intern123  | /dashboard           |
| Senior / HR | timur@uzum.uz     | senior123  | /senior-dashboard    |

---

## Environment variables

Copy `.env.local` (already included) and optionally add:

```env
# Required — already set
NEXT_PUBLIC_SUPABASE_URL=https://skvsranderozargvmeti.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Optional — enables real AI grading + tutor
GEMINI_API_KEY=your_gemini_api_key
NEXT_PUBLIC_GEMINI_KEY=your_gemini_api_key
```

Without a Gemini key:
- AI Tutor shows a graceful fallback message
- Incident grading uses a heuristic keyword-match scorer (still functional)

Get a free Gemini key at: https://aistudio.google.com/app/apikey

---

## Pages & routes

| Route                | Role     | Description                              |
|----------------------|----------|------------------------------------------|
| `/login`             | All      | Login with demo credentials              |
| `/dashboard`         | Intern   | Progress, XP, skill radar, mentor notes  |
| `/incidents`         | Intern   | Incident library with XP system          |
| `/challenges`        | Intern   | Branching simulation challenges          |
| `/tutor`             | Intern   | AI tutor grounded in knowledge base      |
| `/plan`              | Intern   | Week-by-week learning plan               |
| `/knowledge`         | All      | Knowledge base viewer + search           |
| `/senior-dashboard`  | Senior   | Cohort overview, alerts, skill gaps      |
| `/program-setup`     | Senior   | Program configuration                    |

---

## Tech stack

- **Next.js 14** — App router, server + client components
- **TypeScript** — Strict types throughout
- **Tailwind CSS** — Custom dark design system
- **Framer Motion** — Page transitions, card animations
- **Supabase** — PostgreSQL database + real-time
- **Lucide React** — Icons
- **Gemini 1.5 Flash** — AI grading + tutor (optional)

---

## Project structure

```
lore/
├── app/
│   ├── login/            # Auth page
│   ├── dashboard/        # Intern home
│   ├── incidents/        # Incident library + XP
│   ├── challenges/       # Branching simulations
│   ├── tutor/            # AI tutor chat
│   ├── plan/             # Learning plan
│   ├── knowledge/        # Knowledge base
│   ├── senior-dashboard/ # Cohort analytics
│   ├── program-setup/    # Program config
│   └── api/grade/        # Gemini grading endpoint
├── components/
│   ├── layout/           # AppShell, Sidebar, Topbar
│   ├── incidents/        # IncidentCard, XpBanner, SubmitModal, DifficultyBadge
│   └── ui/               # Badge, Toast, SkeletonCard
├── lib/                  # Supabase, auth, incidents, tutor, knowledge, utils, xp
├── hooks/                # useUser, useXp
└── types/                # All TypeScript interfaces
```

---

## XP system

- Each incident has a base XP value tied to difficulty
- XP is scaled by AI score: `xpEarned = baseXp × (score / 100) × 0.6 + bonusFromDecisions`
- XP is stored in localStorage and displayed live in sidebar + dashboard
- Level thresholds: 0 → 500 → 1200 → 2000 → 3000 → 5000

---

## Adding real data

All incidents and knowledge base entries are seeded in Supabase. To add more:

```sql
insert into incidents (title, description, real_solution, domain, severity, tags, unlock_week)
values ('Your incident title', 'Scenario for intern', 'Hidden solution', 'uzum_bank', 'p1', ARRAY['tag1'], 2);

insert into knowledge_base (title, content, domain, tags)
values ('Doc title', 'Full content text', 'uzum_bank', ARRAY['tag1']);
```
