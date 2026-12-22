# Training Camp XIII — CDC & Annexe: Brief Report

> Source documents: *Training Camp XIII – Cahier des charges (FR)* and *Training Camp XIII – Annexe (FR)*.

## 1. The brief (CDC)

**Context:** An internal audit at Doxa found that recruitment information is scattered, decisions aren't recorded, teams don't coordinate well and access to candidate data isn't controlled. The team has to build a system that runs recruitment from the manager's request to the HR director's (DRH) final decision.

**The nine steps the system must support:**

1. The manager expresses the need.
2. The DRH reviews it, can ask for details, and approves or refuses.
3. The recruiter writes the job offer.
4. The recruiter proposes a search strategy and the DRH validates it.
5. Applications are received and filed by offer.
6. The recruiter preselects candidates and must record the reasons.
7. The internal evaluator assigns the evaluators and schedules interviews. Candidates confirm or ask for another slot, and the evaluators fill in a grid.
8. The recruiter puts together a summary comparing candidates.
9. The DRH and the manager must both validate the decision, which can also be to hire nobody. They can ask for more information, and the DRH records the final decision.

**Scope:**

- Six separate spaces: manager, DRH, recruiter, internal evaluator, operational evaluator and candidate.
- CVs are already in the system and linked to offers.
- Publishing offers externally and collecting applications are out of scope.

**Innovation (pick at least one):**

- Help the manager write a clear request, separating must-have skills from ones that can be learned.
- Sort through hundreds of CVs.
- Reschedule interviews when an evaluator drops out.
- Help the DRH compare evaluator opinions that disagree.

**Deliverables by track:**

| Track | What's expected |
|---|---|
| **UI/UX** | Figma prototype covering every space, with edge states (no results, incomplete request, scheduling conflict, changed decision). Use components, variants and states, and organise it by user. |
| **Frontend** | Modular components, with navigation and actions that change with the user's role and the recruitment's progress. Forms with validation and conditional fields. Search, filter, sort and pagination. Responsive, with loading, error and empty states. |
| **Backend** | Data model linking requests, offers, applications, interviews, evaluations and decisions. Authentication and per-record permissions. Rules for moving between steps. Each decision stored with its author and date. Document storage and search. APIs for the Frontend and AI teams. |
| **Agentic AI** | An assistant for the recruiter and both kinds of evaluator that respects each role's access rights: (1) RAG over CVs that cites the passages it uses, (2) a chatbot that carries out existing actions in plain language and asks for confirmation before changing data, (3) multi-step orchestration, for example planning interviews: match skills to evaluators, check availability, fall back when someone is unavailable, get validation, then suggest interview questions. |

## 2. Annexe: five interviews and the requirements they point to

| Person | Pain point | What the system needs |
|---|---|---|
| **Nassim** (manager) | Has to phone HR to find out where his request stands. Thought a request sent back to him had been cancelled. Thinks his approval ends the process. Asked for CRM skills that can actually be learned. | Visible request status, with "returned for completion" clearly separate from "refused". Must-have vs. learnable skills. Make it clear the final decision needs both the DRH and the manager. |
| **Inès** (recruiter) | Juggles eight recruitments across Excel files. Keyword search on 300 CVs matched someone with only a two-day training. Doesn't always record why she rejected someone. Evaluators write their feedback in different formats. | A dashboard across all recruitments. Semantic search that understands context (RAG). A required rejection reason. A standard evaluation grid. |
| **Samira** (DRH) | Two candidates were judged on different criteria. The job description changed mid-process and nobody knows which version the evaluators used. Reconstructing an old recruitment means asking three or four people. | Versioned job descriptions, with each evaluation tied to the version it used. The same criteria for every candidate on an offer. A full audit trail. |
| **Mehdi** (evaluator) | Gave a candidate a top score while the manager was negative, because they were judging different skills. Cancelled at short notice and two candidates still came in. Can still see CVs from last year's campaign. | Each evaluator's assigned skills shown clearly. Automatic notice to candidates when an interview is rescheduled. Access that expires when a campaign ends. |
| **Sarah** (candidate) | Got two conflicting messages about her interview time. Didn't know what kind of interview she was going to. Has heard nothing about one of her two applications. | One source of truth for scheduling. The interview type and who she'll meet shown in her invitation. Status tracking for each application. |

## 3. Gaps and inconsistencies in the documents

- **Who builds the evaluation grid is unclear.** The roles table says the manager prepares it, but step 7 doesn't say who does. Combined with Mehdi's and Samira's complaints, this makes standard criteria for each offer essential.
- **The candidate space has limited scope.** Applications are collected outside the system, so the candidate space mostly covers interview confirmation or rescheduling and status tracking.
- **The diagram has a shortcut the text doesn't describe.** A "CV déjà reçus" path appears to let the process skip from the offer straight to CV review.
- **The AI track leaves out the manager and the DRH**, yet two of the innovation scenarios (manager and DRH) are about them. Those scenarios could be solved with ordinary features, or the assistant could be extended to cover them.
- **The CDC has minor typos** ("l'évaluateur le candidat", "l'entretiens", "ce que vous appris"). They don't change the meaning.

## 4. Recommendation

Make these the backbone of the platform:

1. **A state machine with an audit log.** Every move between steps records who did it, when and why.
2. **Role-based access that expires when a campaign closes.**
3. **Versioned job descriptions linked to standard evaluation grids.**
4. **Notifications and status visible in every space**, so nobody has to ask where things stand.

For the innovation part, interview rescheduling and comparing evaluator opinions are the strongest choices. Both are backed by several interviews, and rescheduling also fits the AI track's orchestration example.
