# RETAIN.AI
### Personalized Learning Retention & Forgetting Risk Evaluation System

RETAIN.AI is a personalized learning retention system that records student practice and revision interactions, estimates concept-level forgetting risk using an auditable mathematical half-life baseline and machine learning, recommends what to revise next, and evaluates predictions against empirical delayed recall tests.

---

## 1. Core Research Loop

```
Study / Practice → Concept Quiz → Collect Interaction Data → Predict Forgetting Risk
       → Prioritize Revision Queue → Delayed Recall Test (T + H) → Compare Predictions vs Outcomes
```

- **Objective**: Estimate the probability that a student will fail to recall a concept at a defined future assessment point ($T + H$), then rank concepts in a personalized revision queue.
- **Leakage Prevention**: Features at time $T$ strictly use historical events prior to $T$. Ground-truth delayed recall outcomes and future interactions are never leaked into prediction features.
- **Traceability**: Every prediction stores timestamp, target horizon, model name, model version, and an auditable feature snapshot JSON.

---

## 2. System Architecture

- **Backend**: Python + FastAPI
  - ORM: SQLAlchemy with strict SQLite foreign key PRAGMAs (`PRAGMA foreign_keys=ON`)
  - Validation: Pydantic v2 schemas
  - Baseline Memory Modeling: Mathematical half-life decay $P(\text{recall}) = 2^{-\Delta / H}$, $\text{Risk} = 1 - P(\text{recall})$
  - Machine Learning: Scikit-learn Pipelines (Logistic Regression & Random Forest) with chronological evaluation splits
  - Authentication: JWT tokens and secure password hashing using bcrypt
  - Database: SQLite for local development (`backend/database/retain.db`), seamless PostgreSQL compatibility for deployment
- **Frontend**: Vite + React + Tailwind CSS + Lucide Icons
  - Interactive timed quizzes with confidence rating (1–5)
  - Prioritized Revision Queue with mathematical risk explanations
  - Active Revision Session mode with stopwatch duration tracking
  - Delayed Recall Assessment portal linked to earlier predictions
  - Interactive Retention Curves ($P(\text{recall}) = 2^{-\Delta/H}$ vs empirical ground truth)
  - Research Administration portal with de-identified JSON and CSV exports
- **Unified Development Runner**: `start.py`
  - Runs FastAPI backend and Vite frontend concurrently with color-prefixed logging and credential redaction.

---

## 3. Project Structure

```
Retain-AI/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI application setup & CORS
│   │   ├── config.py                   # Pydantic Settings
│   │   ├── database.py                 # SQLAlchemy engine, session & SQLite foreign keys
│   │   ├── models/                     # 8 SQLAlchemy models (User, Subject, Concept, etc.)
│   │   ├── schemas/                    # Pydantic request/response validation schemas
│   │   ├── routers/                    # Clean REST API endpoints
│   │   ├── services/                   # Features, Half-Life scoring & Queue ranking
│   │   └── ml/                         # Scikit-learn pipelines & chronological training
│   ├── database/                       # Local SQLite database (retain.db)
│   ├── scripts/
│   │   ├── seed_data.py                # Repeatable seed script (Appendix A benchmark curriculum)
│   │   ├── train_model.py              # ML model trainer CLI
│   │   └── export_data.py              # De-identified CSV/JSON research export CLI
│   ├── tests/                          # 26 automated unit & integration tests
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/                 # Navbar, StatCard, RiskBadge
│   │   ├── pages/                      # Dashboard, Curriculum, Quiz, Queue, Recall, Analytics, Admin
│   │   ├── services/api.js             # API client with token storage
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html                      # Tailwind CSS CDN & Inter font
│   └── package.json
├── docs/                               # Developer specification documents
├── start.py                            # Unified development runner
└── README.md
```

---

## 4. Quick Start & Execution

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Setup Backend Environment
```bash
# Windows
python -m venv backend/.venv
backend\.venv\Scripts\pip install -r backend/requirements.txt

# Linux / macOS
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
```

### 2. Seed Database
Populate subjects (Chemistry, Physics, Computer Science), benchmark concepts, 15 demo questions, and initial pilot history:
```bash
# Windows
backend\.venv\Scripts\python backend/scripts/seed_data.py

# Linux / macOS
backend/.venv/bin/python backend/scripts/seed_data.py
```

### 3. Setup Frontend
```bash
cd frontend
npm install
cd ..
```

### 4. Run Both Services (One Command)
Run the unified development runner:
```bash
python start.py
```
- **Web Application**: [http://localhost:5173](http://localhost:5173)
- **FastAPI Backend**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

*Alternatively, run the backend standalone with:*
```bash
python backend/run.py
```

---

## 5. Instant Dev Bypass & Demo Credentials

To jump directly into the application with pre-seeded sample curriculum, practice history, and delayed recall evaluations without typing passwords, use the **Instant Dev Bypass** buttons on the sign-in page:

| Role | Email | Password | Dev Bypass Button | Access |
| :--- | :--- | :--- | :--- | :--- |
| **Demo Student** | `student@retain.ai` | `student123` | **⚡ Student Bypass** | Quizzes, Revision Sessions, Queue, Delayed Recall, Retention Analytics |
| **Research Admin** | `admin@retain.ai` | `admin123` | **⚡ Admin Bypass** | Full access + Protocol Adherence + ML Benchmark + De-identified Research Export |

---

## 6. Running Tests

Run the complete 28-test verification suite:
```bash
# Windows PowerShell
$env:PYTHONPATH="backend"; backend\.venv\Scripts\pytest backend/tests -v

# Linux / macOS
PYTHONPATH=backend backend/.venv/bin/pytest backend/tests -v
```

### Test Coverage Highlights (28 Passing Tests):
- **Database constraints**: Enforces SQLite foreign keys, unique email, confidence check ($1 \le \text{confidence} \le 5$), response time non-negativity ($\ge 0$).
- **Authentication**: JWT token signing, bcrypt password hashing, duplicate email rejection.
- **Quiz**: Questions hide correct answers/explanations; server independently computes correctness; immutable attempt rows.
- **Revision tracking**: Non-negative durations, explicit start/complete lifecycle, ownership verification.
- **Leakage prevention**: Historical feature calculation strictly isolates events before timestamp $T$.
- **Mathematical baseline**: Fixed-$H$ forgetting risk increases monotonically with elapsed time $\Delta$ and remains in $[0, 1]$.
- **Delayed recall**: Assessment at horizon $T + H$ evaluated against binary threshold ($\ge 70\%$) and linked to earlier prediction.
- **Privacy**: Cross-user data isolation and restricted research export.

---

## 7. Research Methodology & Academic Report Generator

### Primary Ground Truth: Delayed Recall
Unlike conventional systems that optimize only for next-question accuracy, RETAIN.AI treats delayed recall at horizon $T + H$ as the ground-truth outcome:
- $y = 1$ (Forgotten): Student fails delayed recall threshold ($< 70\%$).
- $y = 0$ (Retained): Student passes delayed recall threshold ($\ge 70\%$).

### Research Findings Report & Figure Generator (M11)
Generate publication-grade figures and reproducible academic Markdown report:
```bash
python backend/scripts/generate_research_report.py
```
Outputs generated in `backend/reports/`:
- `backend/reports/research_findings_report.md`: Complete academic pilot paper.
- `backend/reports/figures/retention_decay_curve.png`: Theoretical Half-Life decay curve vs empirical delayed recall probes.
- `backend/reports/figures/metacognitive_calibration.png`: Metacognitive confidence vs observed accuracy calibration plot.
- `backend/reports/figures/model_benchmark.png`: Brier score and accuracy comparison (Baseline vs Logistic Regression vs Random Forest).
- `backend/reports/figures/feature_importance.png`: Feature importance breakdown for forgetting prediction.

### De-Identified Research Data Export
Authorized researchers can export research data in JSON or CSV directly from the Admin portal or via CLI:
```bash
python backend/scripts/export_data.py --format json --output research_data.json
python backend/scripts/export_data.py --format csv --output recall_evaluations.csv
```
Direct participant identifiers (names, emails) are stripped and mapped to anonymous participant tokens (`P_001`, `P_002`, ...).

---

## 8. License
Academic and research use under the Retain-AI Project specification.
Owner: Samanwita Paul | BTech CSE (IoT, CS & BT).
