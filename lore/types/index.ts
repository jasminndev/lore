export type Role = "intern" | "senior";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  domain?: string;
  mentor?: string;
  week_current?: number;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  real_solution: string;
  domain: string | null;
  severity: "p0" | "p1" | "p2" | null;
  tags: string[];
  unlock_week: number;
  created_at: string;
}

export interface KnowledgeBase {
  id: string;
  title: string;
  content: string;
  domain: string | null;
  tags: string[];
  created_at: string;
}

export interface Intern {
  id: string;
  name: string;
  email: string | null;
  week_current: number;
  domain: string | null;
  mentor: string | null;
  created_at: string;
}

export interface Submission {
  id: string;
  intern_id: string;
  incident_id: string;
  answer: string;
  ai_score: number | null;
  ai_feedback: string | null;
  is_correct: boolean | null;
  submitted_at: string;
}

export interface TutorMessage {
  id: string;
  intern_id: string;
  session_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

// Derived / UI types
export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface IncidentWithMeta extends Incident {
  difficulty: Difficulty;
  xp: number;
  estimated_time: string;
  submission?: Submission | null;
  _locked?: boolean;
}

export interface XpState {
  total: number;
  rank: number;
  totalInterns: number;
  levelMin: number;
  levelMax: number;
}
