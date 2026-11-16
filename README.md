# RETAIN.AI
### Personalised Learning Retention, Forgetting Risk Evaluation & AI Revision Coach

RETAIN.AI is an evidence-based EdTech platform and cognitive research testbed designed to help students optimize academic revision. The system records chronological practice attempts, estimates concept-level forgetting risk using an auditable mathematical half-life baseline and machine learning, prioritizes what to revise next, and evaluates predictions against empirical delayed recall outcomes.

Integrated within this retention engine is the **Personalised AI Revision Coach**, powered by Google's **Gemma 4** (`gemma-4-26b-a4b-it`) via the Gemini API and official `google-genai` Python SDK. The coach delivers context-aware concept explanations, generates adaptive practice problems, evaluates answers with formative diagnostic feedback, and calibrates metacognitive confidence without replacing the deterministic retention models.

---

## 1. Core Research & Retention Loop

```
Study / Practice → Concept Quiz → Collect Interaction Data → Predict Forgetting Risk
       → Prioritise Revision Queue → Personalised AI Revision Coach (Gemma 4)
       → Delayed Recall Test (T + H) → Compare Predictions vs Empirical Ground Truth
```

- **Objective**: Estimate the probability that a student will fail to recall a concept at a defined future assessment point ($T + H$), then rank concepts in a personalized revision queue.
- **Leakage Prevention**: Features computed at time $T$ strictly isolate historical events prior to $T$. Ground-truth delayed recall outcomes and future interactions are never leaked into prediction features.
- **Traceability**: Every prediction stores timestamp, target horizon, model name, model version, and an auditable feature snapshot JSON.
- **Strict Separation of Concerns**: The LLM teaches students and clarifies misconceptions. Official forgetting-risk scores remain strictly governed by the mathematical half-life baseline and empirical models.

---

## 2. Personalised AI Revision Coach

The AI Revision Coach is deeply integrated into the RETAIN.AI ecosystem, translating student learning history into tailored pedagogical revision.

### Feature Modules

#### Module A: Personalised Concept Explanation
Students launch an AI revision session directly from their high-risk queue or curriculum syllabus. The coach greets the learner with context tailored to their past accuracy, confidence rating, and forgetting risk, offering 6 distinct explanation modes:
1. **Simple Explanation**: Plain, approachable language demystifying core principles.
2. **Step-by-Step Breakdown**: Sequential breakdown of complex processes.
3. **Example-Based Learning**: Practical, applied, and numerical scenarios.
4. **Important Formulas**: Key equations, variables, boundary conditions, and applications.
5. **Common Mistakes & Traps**: Typical pitfalls and misconceptions students encounter.
6. **Quick Revision & Recap**: High-yield summary for rapid review.

#### Module B: Personalised Practice Question Generation
- Generates 3 difficulty tiers (**Easy**, **Intermediate**, **Advanced**) based on the student's mastery history.
- Questions are served **one at a time** with optional progressive hints.
- **Provenance Isolation**: AI-generated practice questions are isolated in dedicated database tables (`ai_practice_questions`) and never contaminate official question banks or delayed-recall assessment ground truths.

#### Module C: Formative Evaluation & Misconception Analysis
- Goes beyond binary correct/incorrect scoring to provide formative feedback.
- Diagnoses the root cause of errors and clarifies subtle conceptual misunderstandings.
- Provides worked step-by-step solutions for mathematical or formula-driven problems.
- Employs deterministic backend answer-key checking alongside generative diagnostic evaluation.

#### Module D: Metacognitive & Confidence Calibration
RETAIN.AI captures self-reported student confidence on a 1–5 scale:
- **Illusion of Competence** (High confidence + Incorrect answer): The coach gently addresses overconfidence, highlights the deceptive trap, and guides the student through foundational checks.
- **Underconfidence / Imposter Phenomenon** (Low confidence + Correct answer): The coach reinforces positive mastery, validating that their conceptual reasoning was solid.
- **Calibrated States**: Normal reinforcement and progressive difficulty adjustment.

#### Module E: Live Interactive Revision Chat & Topic Navigation
- **Optimistic UI Messaging**: User messages render instantaneously on the right side upon pressing Enter, followed immediately by an in-chat status indicator (`Revision Coach is preparing your response...`).
- **In-Chat Topic Switcher**: A dynamic `Switch Topic ▾` dropdown in the session header allows learners to pivot between subjects and concepts on the fly without exiting the revision workspace.
- **Concept Reference Summary**: Context-aware recall strategies and governing principles displayed alongside the chat workspace.
- **Personal Revision Notes**: In-session notes auto-saved to backend session records upon completion.

### Dual-Tier High-Availability Architecture

To deliver an uninterrupted, responsive user experience despite LLM API load spikes or quota limits:
- **Primary Model**: `gemma-4-26b-a4b-it` (Google Gemma 4 26B parameter model via Gemini API with 3.0-second timeout).
- **Fast Failover Circuit Breaker**: If the primary endpoint encounters a 503 high-demand spike or network timeout, a 60-second cooldown is engaged and calls fail over seamlessly to ultra-fast companion models (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`) completing responses in ~1.2s.
- **Academic Domain Fallbacks**: Built-in, curriculum-aligned pedagogical fallbacks for all benchmark concepts (**Recursion**, **Magnetic Field**, **Electrochemistry**, **Definite Integration**) ensure continuous functionality even during total network or API downtime.
- **Student Privacy**: Prompts strictly utilize de-identified tokens (`learner_<user_id>`); no direct PII is transmitted to external model APIs.

---

## 3. Technology Stack & System Architecture

### Backend
- **Framework**: FastAPI (Python 3.10+) with asynchronous routing.
- **ORM & Database**: SQLAlchemy with strict SQLite foreign key PRAGMAs (`PRAGMA foreign_keys=ON`), production-ready for PostgreSQL.
- **Data Validation**: Pydantic v2 schemas for request, response, and session payloads.
- **AI / LLM Integration**: Official `google-genai` Python SDK interacting with the Gemini API (`gemma-4-26b-a4b-it`, `gemini-3.5-flash-lite`).
- **Memory Modeling**:
  - Mathematical half-life decay: $P(\text{recall}) = 2^{-\Delta / H}$, $\text{Risk} = 1 - P(\text{recall})$.
  - Machine Learning: Scikit-learn Pipelines (Logistic Regression & Random Forest) trained on chronological splits.
- **Authentication**: JWT tokens signed with SHA-256 and bcrypt password hashing.

### Frontend
- **Build System & Framework**: Vite + React 18 SPA.
- **Styling**: Tailwind CSS with an academic editorial palette (`#F5F0E7`, `#263456`, `#FFFCF6`, `#EAE1D3`).
- **Icons**: Lucide React.
- **Charts & Visualization**: Recharts for interactive memory decay curves ($P(\text{recall})$ vs empirical ground truth).
- **State & Networking**: Centralized API service layer (`services/api.js`) with automatic JWT bearer header injection.

### Cross-Platform Engineering
- **OS Compatibility**: Engineered and verified for native operation on **Windows**, **macOS**, and **Linux** without OS-specific path syntax or shell dependencies.
- **Path Normalization**: Platform-agnostic `os.path.join`, normalized forward-slash SQLite URLs for cross-platform SQLAlchemy connections, and standard library `tempfile.gettempdir()` for report generation.
- **Process Management**: `start.py` manages process groups and signal cleanups across POSIX (`SIGINT`/`SIGTERM`) and Windows (`taskkill` & `CREATE_NEW_PROCESS_GROUP`).
- **Zero-Config Testing**: Cross-platform test execution via `python start.py --test` or `pytest backend/tests` resolving virtual environment executables dynamically.

---

## 4. Project Structure

```
Retain-AI/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI application setup, CORS & router registration
│   │   ├── config.py                   # Pydantic Settings (JWT, DB, Gemini API & Gemma models)
│   │   ├── database.py                 # SQLAlchemy engine, session factory & SQLite foreign keys
│   │   ├── models/                     # 10 SQLAlchemy database models
│   │   │   ├── user.py                 # Student and Admin accounts
│   │   │   ├── subject.py              # Academic subjects
│   │   │   ├── concept.py              # Subject concepts with baseline half-lives
│   │   │   ├── question.py             # Official assessment questions
│   │   │   ├── attempt.py              # Quiz attempts (confidence 1-5, response time)
│   │   │   ├── revision.py             # Active revision session tracking
│   │   │   ├── prediction.py           # Forgetting risk predictions with feature snapshots
│   │   │   ├── delayed_recall.py       # Ground truth delayed recall evaluations (T + H)
│   │   │   └── ai_session.py           # AIRevisionSession & AIPracticeQuestion records
│   │   ├── schemas/                    # Pydantic validation schemas
│   │   │   ├── auth.py, curriculum.py, quiz.py, revision.py, ...
│   │   │   └── ai_coach.py             # AI session, practice, message & feedback schemas
│   │   ├── routers/                    # REST API endpoints
│   │   │   ├── auth.py                 # Login, registration, dev bypass tokens
│   │   │   ├── curriculum.py           # Subject & concept browsing
│   │   │   ├── quiz.py                 # Timed quizzes & answer evaluation
│   │   │   ├── revisions.py            # Revision queue & session logging
│   │   │   ├── delayed_recall.py       # Delayed recall assessment endpoints
│   │   │   ├── analytics.py            # Metacognitive calibration & retention curves
│   │   │   ├── ai_coach.py             # Personalised AI Revision Coach endpoints
│   │   │   └── admin.py                # Research exports, dataset stats, retraining
│   │   ├── services/
│   │   │   ├── features.py             # Chronological feature computation (leakage-free)
│   │   │   ├── scoring.py              # Mathematical half-life decay baseline
│   │   │   ├── queue.py                # Forgetting-risk revision queue prioritization
│   │   │   └── gemma_service.py        # Gemma 4 LLM integration, circuit breaker & fallbacks
│   │   └── ml/                         # Scikit-learn training & prediction pipelines
│   ├── database/                       # Local SQLite storage (retain.db)
│   ├── scripts/
│   │   ├── seed_data.py                # Benchmark curriculum & pilot data seeding
│   │   ├── train_model.py              # Scikit-learn model trainer CLI
│   │   ├── export_data.py              # De-identified CSV/JSON research export CLI
│   │   └── generate_research_report.py # Academic pilot findings report generator
│   ├── tests/                          # 46 automated unit, integration, and ML tests
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/                 # Navbar, Sidebar, StatCard, RiskBadge
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx       # Student overview & queue preview
│   │   │   ├── CurriculumPage.jsx      # Subject & concept directory
│   │   │   ├── QuizPage.jsx            # Interactive practice quiz with confidence rating
│   │   │   ├── RevisionQueuePage.jsx   # Prioritised revision queue with risk explanations
│   │   │   ├── AICoachPage.jsx         # Full Personalised AI Revision Coach workspace
│   │   │   ├── DelayedRecallPage.jsx   # Delayed recall evaluations linked to prior predictions
│   │   │   ├── AnalyticsPage.jsx       # Retention curves & metacognitive calibration
│   │   │   ├── AdminExportPage.jsx     # Research admin, quality metrics & de-identified export
│   │   │   └── LoginPage.jsx           # Sign in, registration & Instant Dev Bypass
│   │   ├── services/api.js             # Unified Axios/Fetch API client with JWT handling
│   │   ├── App.jsx                     # Route definitions & protected routes
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── .gitignore                          # Clean multi-tier gitignore (secrets, venvs, DBs, caches)
├── requirements.txt                    # Top-level pip requirements pointer (-r backend/requirements.txt)
├── start.py                            # Unified cross-platform dev runner & test executor
└── README.md
```

---

## 5. Quick Start & Execution

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 🚀 One-Command Zero-Setup (Recommended)
`start.py` automatically initializes the virtual environment, installs backend and frontend dependencies, seeds the database, and boots both servers concurrently:

```bash
# Windows / macOS / Linux
python start.py
```

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **FastAPI Backend**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

*Optional runner flags:*
- `python start.py --test`: Run the complete 46-test verification suite cross-platform and exit.
- `python start.py --reinstall`: Force fresh reinstallation of packages.
- `python start.py --backend-port 8080 --frontend-port 3000`: Run on custom ports.
- `python start.py --skip-install`: Launch immediately, bypassing package checks.

---

### Manual Setup (Alternative)

#### 1. Backend Environment & Configuration
```bash
# Create and activate virtual environment
python3 -m venv backend/.venv
source backend/.venv/bin/activate       # Linux / macOS
# or: backend\.venv\Scripts\activate   # Windows

# Install dependencies (root or backend)
pip install -r requirements.txt
# or: pip install -r backend/requirements.txt

# Configure environment variables
cp backend/.env.example backend/.env
# Edit backend/.env to add your GEMINI_API_KEY if testing live Google GenAI queries
```

#### 2. Seed Database
Seeds Computer Science, Physics, and Chemistry benchmark concepts, practice questions, and sample interaction history:
```bash
python backend/scripts/seed_data.py
```

#### 3. Frontend Setup
```bash
cd frontend
npm install
npm run build     # Verify compilation
cd ..
```

#### 4. Run Concurrently or Standalone
```bash
# Recommended: Run both backend and frontend concurrently
python start.py

# Standalone backend only (FastAPI on 127.0.0.1:8000):
python backend/run.py

# Standalone frontend only (Vite on http://localhost:5173):
cd frontend && npm run dev
```

---

## 6. Instant Dev Bypass & Demo Credentials

To explore the platform immediately with populated historical attempts, risk predictions, and revision queues without manual account creation:

| Role | Email | Password | Dev Bypass Button | Privileges |
| :--- | :--- | :--- | :--- | :--- |
| **Demo Student** | `student@retain.ai` | `student123` | **⚡ Student Bypass** | Quizzes, AI Revision Coach, Revision Queue, Delayed Recall, Retention Analytics |
| **Research Admin** | `admin@retain.ai` | `admin123` | **⚡ Admin Bypass** | Full access + Cohort Completeness + ML Retraining + De-identified Research Export |

---

## 7. REST API Endpoints Overview

### Personalised AI Revision Coach (`/api/ai-coach`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/ai-coach/sessions` | Initialize or resume an AI revision session for a concept |
| `GET` | `/api/ai-coach/sessions/{session_id}` | Retrieve session status, history, notes, and metrics |
| `POST` | `/api/ai-coach/messages` | Send interactive prompt to coach with explanation style selection |
| `POST` | `/api/ai-coach/practice/generate` | Generate targeted practice question at Easy / Intermediate / Advanced |
| `POST` | `/api/ai-coach/practice/submit` | Submit answer for formative evaluation & misconception analysis |
| `GET` | `/api/ai-coach/practice/{question_id}/hint` | Request a progressive scaffolded hint |
| `POST` | `/api/ai-coach/complete` | Complete revision session, log duration, and save personal notes |
| `GET` | `/api/ai-coach/health` | Inspect LLM service connectivity and active model identifier |

### Core Learning & Retention Endpoints
- **Authentication**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/dev-bypass`
- **Curriculum**: `GET /api/curriculum/subjects`, `GET /api/curriculum/subjects/{id}/concepts`
- **Quizzes**: `GET /api/quizzes/concepts/{id}/quiz`, `POST /api/quizzes/submit`
- **Revisions**: `GET /api/revisions/queue`, `POST /api/revisions/sessions/start`, `POST /api/revisions/sessions/{id}/complete`
- **Delayed Recall**: `GET /api/delayed-recall/pending`, `POST /api/delayed-recall/assessments/{id}/submit`
- **Analytics**: `GET /api/analytics/retention-curve`, `GET /api/analytics/metacognitive-calibration`
- **Research Admin**: `GET /api/admin/pilot-quality`, `POST /api/admin/retrain-models`, `GET /api/admin/export/json`, `GET /api/admin/export/csv`

---

## 8. Verification & Automated Test Suite

RETAIN.AI contains **46 automated tests** spanning unit, integration, machine learning, and AI coach components. All tests are engineered for seamless, native cross-platform execution on Windows, macOS, and Linux:

```bash
# Recommended cross-platform runner (Windows, macOS, Linux):
python start.py --test

# Or running pytest directly:
pytest backend/tests -v
```

> **Cross-Platform Note**: `backend/tests/conftest.py` automatically anchors the backend root to `sys.path`. No shell-specific `export PYTHONPATH=backend` (Linux/macOS) or `$env:PYTHONPATH="backend"` (PowerShell) is required.

### Coverage Highlights (46 Passing Tests):
- **AI Coach Lifecycle & Routing (`test_ai_coach.py`)**: Tests session initialization, message exchange, dynamic practice question generation, formative answer evaluation, progressive hints, and session completion.
- **Model Fallback & Circuit Breaker**: Validates graceful fallback to fast companion models and rich domain knowledge fallbacks when API keys are absent or rate limits occur.
- **Scoring & Risk Independence**: Confirms that AI practice questions never alter or contaminate deterministic half-life forgetting-risk predictions or delayed-recall baselines.
- **Privacy & Isolation (`test_privacy.py`)**: Validates de-identified participant IDs (`learner_<id>`), strictly preventing cross-user data leakage.
- **Leakage Prevention (`test_features_and_baseline.py`)**: Verifies that temporal feature calculation at time $T$ never accesses events at or after $T$.
- **Database Constraints (`test_database.py`)**: Enforces SQLite foreign key constraints, unique email checks, non-negative response times, and bounded confidence ($1 \le \text{confidence} \le 5$).
- **Delayed Recall Assessment (`test_delayed_recall.py`)**: Validates ground-truth binary thresholding ($\ge 70\%$) at future horizon $T + H$.
- **Live HTTP Network Socket (`test_live_network.py`)**: Verifies real socket communication, auth handshakes, revision lifecycle, and data export on dynamic TCP ports.

---

## 9. Research Methodology & Data Export

### Primary Ground Truth: Delayed Recall
Unlike conventional systems that optimize only for immediate next-question accuracy, RETAIN.AI treats recall at future horizon $T + H$ as the ground-truth outcome:
- $y = 1$ (Forgotten): Student fails delayed recall threshold ($< 70\%$).
- $y = 0$ (Retained): Student passes delayed recall threshold ($\ge 70\%$).

### Research Findings Report & Figure Generator
Researchers can generate reproducible academic Markdown reports and publication-grade figures:
```bash
python backend/scripts/generate_research_report.py
```
Outputs saved in `backend/reports/`:
- `backend/reports/research_findings_report.md`: Complete academic pilot paper.
- `backend/reports/figures/retention_decay_curve.png`: Mathematical half-life decay curve vs empirical delayed recall probes.
- `backend/reports/figures/metacognitive_calibration.png`: Metacognitive confidence vs observed accuracy calibration.
- `backend/reports/figures/model_benchmark.png`: Brier score and accuracy comparison (Baseline vs Logistic Regression vs Random Forest).
- `backend/reports/figures/feature_importance.png`: Feature importance breakdown for forgetting prediction.

### De-Identified Research Data Export
Authorized researchers can export sanitized research data in JSON or CSV directly from the Admin console or via CLI:
```bash
python backend/scripts/export_data.py --format json --output research_data.json
python backend/scripts/export_data.py --format csv --output recall_evaluations.csv
```
Direct participant identifiers (names, emails) are stripped and pseudonymized to research tokens (`P_001`, `P_002`, ...).

---

## 10. License & Attribution

Academic and research use under the RETAIN.AI Project specification.  
**Author**: Samanwita Paul | BTech CSE (IoT, CS & BT).  
**Model Provider**: Google Gemma 4 (`gemma-4-26b-a4b-it`) via Google Gemini API & `google-genai` Python SDK.
