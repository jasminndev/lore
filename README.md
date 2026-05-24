# LORE
### *The institutional memory your company never knew it was losing.*

---

> Engineers leave. Knowledge doesn't have to.

LORE is an AI-powered knowledge transfer and onboarding platform built for engineering teams who are tired of watching six years of production wisdom walk out the door every time a senior engineer quits.

It turns your postmortems, runbooks, schemas, and tribal knowledge into a living, breathing onboarding system — one that actually teaches people how your systems *fail*, not just how they work.

---

## What it does

**For interns and new hires:**
- A personalized learning plan built around your actual company — not generic tutorials
- An AI tutor that knows your codebase, your incidents, and your architecture — and refuses to make things up
- Real production incidents reconstructed as branching simulations where your decisions have consequences and your score earns XP
- Quizzes and flashcards generated from your own documentation
- A trust score that grows as you prove you understand the systems you're touching

**For senior engineers and HR leads:**
- A live cohort dashboard showing exactly who's on track, who's falling behind, and who's quietly about to drop out
- AI-generated alerts before problems become problems
- One-click quiz and flashcard generation pushed directly to intern challenges
- Knowledge gap analysis across the entire cohort
- A program setup that configures itself — difficulty curves, auto-unlock, stretch tasks for fast learners

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND                           │
│              Next.js 14 · TypeScript · Tailwind         │
│          Framer Motion · Lucide · Supabase JS           │
└────────────────────────┬────────────────────────────────┘
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              ▼              ▼
   ┌─────────────┐ ┌──────────┐ ┌────────────────┐
   │   SUPABASE  │ │   n8n    │ │  SUPABASE      │
   │  (database) │ │(backend) │ │  (storage)     │
   │             │ │          │ │                │
   │ interns     │ │ webhooks │ │ knowledge-     │
   │ incidents   │ │ + AI     │ │ files bucket   │
   │ submissions │ │ + Gemini │ │                │
   │ tutor_msgs  │ │          │ └────────────────┘
   │ knowledge_  │ └──────────┘
   │ base        │
   │ generated_  │
   │ content     │
   └─────────────┘
```

### The backend is n8n. All of it.

> **Image setup:** Place the three workflow screenshots in a `docs/` folder at your project root: `docs/workflow-generate-content.png`, `docs/workflow-ai-tutor.png`, `docs/workflow-incident-sandbox.png`

There is no Express server. No FastAPI. No Lambda functions. No Docker container sitting somewhere pretending to be an API.

Every piece of backend logic — AI grading, knowledge extraction, tutor responses, dashboard aggregation, content generation — runs as a workflow in [n8n](https://n8n.io), a self-hostable workflow automation platform. Each workflow is a webhook endpoint the frontend calls directly.

This was a deliberate choice. n8n gives you:
- Visual workflow editing without touching code
- Built-in Gemini / OpenAI / Anthropic integrations
- Supabase nodes that write to your database in one click
- Full observability — every execution is logged, inspectable, and replayable
- Zero cold starts, zero infrastructure to manage

The tradeoff: n8n workflows are not version-controlled here. Back them up from your n8n instance.

---

## n8n Workflows

Three core workflows power everything. Here's exactly what runs when the frontend calls each webhook.

---

### 1. Generate Quiz & Flashcards — `POST /generate-content`

![Generate Quiz & Flashcards workflow](docs/workflow-generate-content.png)

**What it does:** Takes a `type` (quiz or flashcards), `difficulty`, `domain`, and `count` — fetches the full knowledge base and relevant incidents from Supabase in parallel, merges them into a single context, builds a structured Gemini prompt, parses the JSON output, saves it to `generated_content`, and responds. The result is immediately visible on the intern Challenges page.

**Nodes:** Webhook → Parse Params → [Get Knowledge Base + Get Incidents] → Merge → Build Prompt → AI Agent (Gemini) → Parse Output → [Save to Supabase + Respond]

---

### 2. AI Tutor — `POST /ask-tutor`

![AI Tutor workflow](docs/workflow-ai-tutor.png)

**What it does:** Receives the intern's question plus their conversation history. Simultaneously fetches the knowledge base, all incidents, and the intern's own profile from Supabase. Merges everything into a RAG context, feeds it to the Gemini tutor agent with a strict "only answer from the sources" system prompt, formats the answer with cited sources, saves both the user message and assistant reply to `tutor_messages`, and responds. The tutor cannot hallucinate — if it's not in the knowledge base, it says so.

**Nodes:** Webhook → Parse Request → [Get Knowledge Base + Get Incidents + Get Intern Profile] → Merge → Build RAG Context → AI Agent: Tutor (Gemini) → Format Answer → [Save User Message + Save Assistant Message + Respond]

---

### 3. Incident Sandbox — `POST /submit-solution`

![Incident Sandbox workflow](docs/workflow-incident-sandbox.png)

**What it does:** The most consequential workflow. Takes the intern's written answer, fetches the full incident record (including the real solution hidden from the UI) and the intern's profile. Builds a grading prompt comparing the intern's answer against what senior engineers actually did. Passes it to Gemini. Parses the structured score, feedback, `what_they_got_right`, and `what_they_missed`. Saves the full submission to `submissions`. Returns the grade.

The `Wait` node between prompt build and grading gives Gemini enough runway for thorough evaluation without timing out.

**Nodes:** Webhook → Get Incident → Get Intern → Build Grading Prompt → Wait → AI Agent: Grade Submission (Gemini) → Parse Grade JSON → Save Submission → Respond

---

## Backend webhooks (n8n)

All webhooks live at `https://muhibullo.app.n8n.cloud/webhook/`

| Endpoint | Method | Used by | What it does |
|---|---|---|---|
| `/incidents` | GET | Incidents, Challenges | Returns all incidents enriched with difficulty, XP, and the intern's submission history |
| `/submit-solution` | POST | Incidents, Challenges | Grades the intern's answer with Gemini against the real postmortem solution |
| `/ask-tutor` | POST | AI Tutor | Answers questions grounded strictly in the knowledge base via Gemini |
| `/dashboard` | GET | Dashboard, Senior dashboard | Returns intern stats or full cohort HR view depending on `?view=` param |
| `/process-knowledge-file` | POST | Knowledge base | Extracts text from an uploaded file and saves it to `knowledge_base` |
| `/generate-content` | POST | Knowledge base, Senior dashboard | Generates quizzes or flashcards from the knowledge base using Gemini |

---

## Database (Supabase)

Six tables. No ORM. Direct REST calls where it matters.

```sql
interns            -- who's in the program
incidents          -- the real production scenarios
submissions        -- intern answers + AI scores
tutor_messages     -- full chat history per session
knowledge_base     -- extracted document content
generated_content  -- quizzes + flashcards from seniors
```

The `generated_content` table is read **directly from Supabase** on the intern Challenges page — no n8n in the middle, no latency, no extra hop:

```
GET /rest/v1/generated_content?type=eq.quiz&order=created_at.desc&limit=10
GET /rest/v1/generated_content?type=eq.flashcards&order=created_at.desc&limit=10
```

---

## Getting started

```bash
# 1. Clone and install
git clone <your-repo>
cd lore
npm install

# 2. Environment — already configured in .env.local
NEXT_PUBLIC_SUPABASE_URL=https://skvsranderozargvmeti.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# 3. Run
npm run dev
# → http://localhost:3000
```

---

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Intern | `aziz@uzum.uz` | `intern123` |
| Senior / HR | `timur@uzum.uz` | `senior123` |

---

## Routes

| Route | Who sees it | What it is |
|---|---|---|
| `/login` | Everyone | Login with demo credentials |
| `/dashboard` | Intern | XP, progress, skill radar, mentor messages |
| `/incidents` | Intern | Incident library with XP system — solve real Uzum production failures |
| `/challenges` | Intern | Branching simulations + senior-assigned quizzes and flashcards |
| `/tutor` | Intern | AI tutor grounded in the knowledge base |
| `/plan` | Intern | Week-by-week learning plan |
| `/knowledge` | Both | Upload sources, generate quizzes and flashcards |
| `/senior-dashboard` | Senior | Cohort intelligence, alerts, generate content for interns |
| `/program-setup` | Senior | Configure difficulty curves, AI behaviour, reviewer settings |

---

## Tech stack

```
Frontend        Next.js 14 (App Router) · TypeScript · Tailwind CSS
Animations      Framer Motion
Icons           Lucide React
Database        Supabase (PostgreSQL)
Storage         Supabase Storage (knowledge-files bucket)
Backend         n8n (all business logic + AI)
AI              Gemini 1.5 Flash via n8n
Auth            localStorage session (demo — replace with Supabase Auth for production)
```

---

## The XP system

Every solved incident and completed quiz awards XP. The amount scales with how well you did:

```
xpEarned = baseXp × (0.4 + (score / 100) × 0.6)
```

So a perfect score on a 250 XP hard incident gives 250 XP. A 60% score gives 150 XP. You always earn something.

Level thresholds: `0 → 500 → 1200 → 2000 → 3000 → 5000`

XP is stored in `localStorage` and displayed live in the sidebar. It resets on clear — replace with a Supabase column in production.

---

## Adding incidents

Drop them directly into Supabase:

```sql
insert into incidents (title, description, real_solution, domain, severity, tags, unlock_week)
values (
           'Your incident title',
           'What the intern sees — the problem scenario',
           'The real root cause and fix — hidden from interns, used by Gemini to grade',
           'uzum_bank',   -- uzum_bank | uzum_market | tezkor | nasiya
           'p1',          -- p0 | p1 | p2
           ARRAY['postgresql', 'deadlock'],
           3              -- which week unlocks this
       );
```

The n8n `/incidents` webhook reads this table and enriches it automatically.

---

## Production checklist

- [ ] Replace `localStorage` auth with Supabase Auth
- [ ] Move XP from `localStorage` to `interns.xp` column in Supabase
- [ ] Add Row Level Security policies to all Supabase tables
- [ ] Export and back up n8n workflows
- [ ] Set `GEMINI_API_KEY` in n8n credentials
- [ ] Set up Supabase Storage CORS for your domain
- [ ] Replace demo passwords with real identity provider

---

*Built for Uzum. Generalizes everywhere.*