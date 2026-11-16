"""
Seed data script for Retain-AI.
Populates subjects, concepts, questions, demo users, and sample interaction history.
Idempotent: safe to run multiple times.
"""
import sys
import os
from datetime import datetime, timedelta, timezone

# Add parent directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import SessionLocal, engine, Base
from app.models import (
    User, Subject, Concept, Question, Attempt,
    RevisionSession, Prediction, RecallTest
)
from app.services.auth_service import get_password_hash


def seed_database():
    print("Creating tables if not present...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Users
        users_data = [
            {
                "name": "Samanwita Paul",
                "email": "student@retain.ai",
                "password": "student123",
                "is_admin": False,
            },
            {
                "name": "Research Admin",
                "email": "admin@retain.ai",
                "password": "admin123",
                "is_admin": True,
            },
        ]

        created_users = {}
        for u in users_data:
            existing = db.query(User).filter(User.email == u["email"]).first()
            if not existing:
                user = User(
                    name=u["name"],
                    email=u["email"],
                    password_hash=get_password_hash(u["password"]),
                    is_admin=u["is_admin"],
                    is_active=True,
                )
                db.add(user)
                db.flush()
                created_users[u["email"]] = user
                print(f"Created user: {u['email']}")
            else:
                created_users[u["email"]] = existing
                print(f"User already exists: {u['email']}")

        student = created_users["student@retain.ai"]

        # 2. Subjects & Concepts (Appendix A)
        curriculum = [
            {
                "subject": "Chemistry",
                "description": "Fundamental chemical sciences, physical chemistry, and thermodynamics.",
                "concepts": [
                    {
                        "name": "Electrochemistry",
                        "description": "Redox reactions, galvanic and electrolytic cells, cell potential, and the Nernst equation.",
                        "difficulty": 3,
                        "questions": [
                            {
                                "prompt": "In a galvanic cell, at which electrode does oxidation occur and what is its electrical sign convention?",
                                "option_a": "Anode; negatively charged",
                                "option_b": "Cathode; negatively charged",
                                "option_c": "Anode; positively charged",
                                "option_d": "Cathode; positively charged",
                                "correct": "A",
                                "explanation": "In a galvanic cell, oxidation always occurs at the anode, which acts as the source of electrons and is designated negative."
                            },
                            {
                                "prompt": "According to the Nernst equation at 298 K, what happens to the cell potential E when the reaction quotient Q increases?",
                                "option_a": "E increases linearly",
                                "option_b": "E decreases because - (0.0592/n) * log(Q) becomes more negative",
                                "option_c": "E remains unchanged because standard potential E° is invariant",
                                "option_d": "E drops to zero immediately",
                                "correct": "B",
                                "explanation": "E = E° - (RT/nF)ln(Q). As products accumulate (Q increases), the second term decreases cell potential."
                            },
                            {
                                "prompt": "What is the standard reduction potential assigned by convention to the Standard Hydrogen Electrode (SHE) at all temperatures?",
                                "option_a": "+1.00 V",
                                "option_b": "-1.00 V",
                                "option_c": "0.00 V",
                                "option_d": "+0.76 V",
                                "correct": "C",
                                "explanation": "The SHE is the universal reference electrode defined as 0.00 V at 1 atm H2 gas and 1 M H+ activity."
                            },
                            {
                                "prompt": "Faraday's first law of electrolysis states that the mass of a substance deposited at an electrode is directly proportional to:",
                                "option_a": "The square of the electric current",
                                "option_b": "The quantity of electricity (total charge Q = I * t) passed through the electrolyte",
                                "option_c": "The temperature of the solution",
                                "option_d": "The volume of the electrochemical cell",
                                "correct": "B",
                                "explanation": "m = Z * Q = Z * I * t, where Z is the electrochemical equivalent and Q is electric charge in Coulombs."
                            },
                            {
                                "prompt": "Which of the following conditions signifies that an electrochemical system has reached equilibrium?",
                                "option_a": "E_cell = 0 and ΔG = 0",
                                "option_b": "E°_cell = 0",
                                "option_c": "Q = 0",
                                "option_d": "Current flow is maximized",
                                "correct": "A",
                                "explanation": "At electrochemical equilibrium, the cell can do no more electrical work, so E_cell = 0 and ΔG = -nFE_cell = 0."
                            }
                        ]
                    }
                ]
            },
            {
                "subject": "Physics",
                "description": "Classical mechanics, electrodynamics, magnetism, and wave physics.",
                "concepts": [
                    {
                        "name": "Magnetic Field",
                        "description": "Magnetic forces on moving charges, Lorentz force, Biot-Savart law, and Ampere circuital law.",
                        "difficulty": 3,
                        "questions": [
                            {
                                "prompt": "Consider a circular wire loop of radius R carrying a steady current I. According to the Biot-Savart Law, how does the magnitude of the magnetic field B at the exact center of the loop vary with respect to the radius R?",
                                "option_a": "Inversely proportional to R (B ∝ 1/R)",
                                "option_b": "Inversely proportional to R squared (B ∝ 1/R²)",
                                "option_c": "Directly proportional to R (B ∝ R)",
                                "option_d": "Independent of R (B ∝ R⁰)",
                                "correct": "A",
                                "explanation": "By applying the Biot-Savart differential equation dB = (μ₀ / 4π) · (I dℓ × r̂) / r² and integrating around the closed circular loop of radius R, the field at the center is B = μ₀I / (2R), demonstrating inverse proportionality to R."
                            },
                            {
                                "prompt": "A particle with charge q moves with velocity v in a uniform magnetic field B. What is the magnetic force F acting on it?",
                                "option_a": "F = q * (v · B)",
                                "option_b": "F = q * (v × B)",
                                "option_c": "F = (q / m) * (v × B)",
                                "option_d": "F = q * v * B",
                                "correct": "B",
                                "explanation": "The Lorentz magnetic force vector is given by the cross product F = q(v × B), which is perpendicular to both v and B."
                            },
                            {
                                "prompt": "What work is done by a static magnetic field on a charged particle moving freely through it?",
                                "option_a": "Zero, because magnetic force is always perpendicular to instantaneous velocity",
                                "option_b": "W = q * v * B * d",
                                "option_c": "W = 0.5 * m * v^2",
                                "option_d": "W depends on the strength of B and charge polarity",
                                "correct": "A",
                                "explanation": "Because F = q(v × B) is always perpendicular to velocity v (and displacement dr), dW = F · dr = 0. A static B-field changes direction, not speed."
                            },
                            {
                                "prompt": "According to the Biot-Savart law, how does the magnitude of the magnetic field dB due to a current element I dl vary with distance r?",
                                "option_a": "Inversely proportional to r",
                                "option_b": "Inversely proportional to r^2",
                                "option_c": "Inversely proportional to r^3",
                                "option_d": "Directly proportional to r",
                                "correct": "B",
                                "explanation": "dB = (μ0 / 4π) * (I dl × r̂) / r^2, following an inverse-square distance dependence."
                            },
                            {
                                "prompt": "Lenz's Law, which determines the direction of an induced electromotive force (EMF), is a direct consequence of:",
                                "option_a": "Conservation of electric charge",
                                "option_b": "Conservation of momentum",
                                "option_c": "Conservation of energy",
                                "option_d": "Coulomb's Law",
                                "correct": "C",
                                "explanation": "Lenz's law ensures that induced current opposes the flux change producing it, maintaining the principle of conservation of energy."
                            },
                            {
                                "prompt": "Inside an ideal long solenoid carrying current I with n turns per unit length, what is the magnetic field magnitude B?",
                                "option_a": "B = μ0 * n * I",
                                "option_b": "B = (μ0 * I) / (2π * r)",
                                "option_c": "B = μ0 * n * I / 2",
                                "option_d": "B = 0",
                                "correct": "A",
                                "explanation": "By Ampere's law, the internal magnetic field of an ideal solenoid is uniform and equal to B = μ0 * n * I."
                            }
                        ]
                    }
                ]
            },
            {
                "subject": "Computer Science",
                "description": "Algorithms, data structures, computation theory, and programming paradigms.",
                "concepts": [
                    {
                        "name": "Recursion",
                        "description": "Recursive decomposition, base cases, call stack mechanics, recurrence relations, and tail recursion.",
                        "difficulty": 2,
                        "questions": [
                            {
                                "prompt": "What critical component prevents a recursive function from causing infinite execution and eventual call stack overflow?",
                                "option_a": "A global accumulator variable",
                                "option_b": "A well-defined base case that terminates recursion",
                                "option_c": "A try-except exception block",
                                "option_d": "A while loop around the recursive call",
                                "correct": "B",
                                "explanation": "The base case defines the termination condition where no further recursive invocation is made, allowing stack unwinding."
                            },
                            {
                                "prompt": "What is the naive time complexity of the unmemoized recursive Fibonacci function: fib(n) = fib(n-1) + fib(n-2)?",
                                "option_a": "O(n)",
                                "option_b": "O(n log n)",
                                "option_c": "O(2^n)",
                                "option_d": "O(n^2)",
                                "correct": "C",
                                "explanation": "Each call branches into two child calls, forming an exponential recursion tree of height n and O(2^n) total calls."
                            },
                            {
                                "prompt": "What distinguishes a 'tail recursive' function from a general recursive function?",
                                "option_a": "It only accepts integer arguments",
                                "option_b": "The recursive call is the final operation performed by the function, allowing compiler stack frame reuse",
                                "option_c": "It executes strictly in reverse order",
                                "option_d": "It requires dynamic heap allocation",
                                "correct": "B",
                                "explanation": "In tail recursion, nothing remains to be evaluated after the call returns, enabling tail-call elimination to run in O(1) stack space."
                            },
                            {
                                "prompt": "In the Divide and Conquer algorithm Merge Sort, what recurrence relation models the total runtime T(n)?",
                                "option_a": "T(n) = T(n-1) + O(1)",
                                "option_b": "T(n) = 2T(n/2) + O(n)",
                                "option_c": "T(n) = 2T(n-1) + O(n)",
                                "option_d": "T(n) = T(n/2) + O(1)",
                                "correct": "B",
                                "explanation": "Merge sort divides the array into two halves 2T(n/2) and merges them in linear time O(n), resulting in O(n log n) overall time."
                            },
                            {
                                "prompt": "When a recursive function calls itself, what data structure is maintained internally by the runtime environment to track active activation records?",
                                "option_a": "FIFO Queue",
                                "option_b": "Call Stack (LIFO)",
                                "option_c": "Min-Heap",
                                "option_d": "Hash Table",
                                "correct": "B",
                                "explanation": "The runtime call stack operates in Last-In First-Out (LIFO) order, pushing each activation frame on call and popping on return."
                            }
                        ]
                    }
                ]
            },
            {
                "subject": "Mathematics",
                "description": "Calculus, linear algebra, discrete structures, and applied mathematics.",
                "concepts": [
                    {
                        "name": "Definite Integration",
                        "description": "Riemann sums, Fundamental Theorem of Calculus, integration by substitution, and area under curves.",
                        "difficulty": 3,
                        "questions": [
                            {
                                "prompt": "According to the Fundamental Theorem of Calculus Part 1, if F(x) = ∫[a to x] f(t) dt where f is continuous, what is F'(x)?",
                                "option_a": "f(x)",
                                "option_b": "F(x) - F(a)",
                                "option_c": "f'(x)",
                                "option_d": "f(x) - f(a)",
                                "correct": "A",
                                "explanation": "The Fundamental Theorem of Calculus Part 1 directly proves that the derivative of the accumulation function F(x) with respect to x equals the integrand f(x)."
                            },
                            {
                                "prompt": "What is the value of the definite integral ∫[0 to π] sin(x) dx?",
                                "option_a": "0",
                                "option_b": "1",
                                "option_c": "2",
                                "option_d": "π",
                                "correct": "C",
                                "explanation": "[-cos(x)] from 0 to π = -cos(π) - (-cos(0)) = -(-1) - (-1) = 1 + 1 = 2."
                            },
                            {
                                "prompt": "If a continuous function f(x) is odd (i.e. f(-x) = -f(x)), what is the value of ∫[-a to a] f(x) dx?",
                                "option_a": "2 * ∫[0 to a] f(x) dx",
                                "option_b": "0",
                                "option_c": "a * f(a)",
                                "option_d": "Undefined without explicit f(x)",
                                "correct": "B",
                                "explanation": "By symmetry, the signed areas of an odd function across symmetric limits [-a, a] cancel out identically to 0."
                            },
                            {
                                "prompt": "When evaluating ∫[a to b] f(g(x)) * g'(x) dx by substitution with u = g(x), what are the transformed integration limits?",
                                "option_a": "From g(a) to g(b)",
                                "option_b": "From a to b unchanged",
                                "option_c": "From g'(a) to g'(b)",
                                "option_d": "From 0 to 1",
                                "correct": "A",
                                "explanation": "Under the u-substitution u = g(x) with du = g'(x) dx, the bounds transform into u(a) = g(a) and u(b) = g(b)."
                            },
                            {
                                "prompt": "What does the definite integral ∫[a to b] |f(x) - g(x)| dx represent geometrically?",
                                "option_a": "The net signed area between the curves",
                                "option_b": "The total physical area enclosed between the two curves from x = a to x = b",
                                "option_c": "The perimeter of the region",
                                "option_d": "The centroid of the region",
                                "correct": "B",
                                "explanation": "The absolute difference ensures the integrand is non-negative everywhere, yielding the total physical geometric area between curves."
                            }
                        ]
                    }
                ]
            }
        ]

        created_concepts = {}
        created_questions = {}

        for subj_item in curriculum:
            subj = db.query(Subject).filter(Subject.name == subj_item["subject"]).first()
            if not subj:
                subj = Subject(name=subj_item["subject"], description=subj_item["description"])
                db.add(subj)
                db.flush()
                print(f"Created Subject: {subj.name}")
            else:
                print(f"Subject exists: {subj.name}")

            for c_item in subj_item["concepts"]:
                c = db.query(Concept).filter(Concept.name == c_item["name"], Concept.subject_id == subj.id).first()
                if not c:
                    c = Concept(
                        subject_id=subj.id,
                        name=c_item["name"],
                        description=c_item["description"],
                        difficulty_level=c_item["difficulty"],
                        is_active=True
                    )
                    db.add(c)
                    db.flush()
                    print(f"  Created Concept: {c.name}")
                else:
                    print(f"  Concept exists: {c.name}")

                created_concepts[c.name] = c
                created_questions[c.name] = []

                for q_item in c_item["questions"]:
                    q = db.query(Question).filter(Question.concept_id == c.id, Question.prompt == q_item["prompt"]).first()
                    if not q:
                        q = Question(
                            concept_id=c.id,
                            prompt=q_item["prompt"],
                            option_a=q_item["option_a"],
                            option_b=q_item["option_b"],
                            option_c=q_item["option_c"],
                            option_d=q_item["option_d"],
                            correct_option=q_item["correct"],
                            explanation=q_item["explanation"],
                            is_active=True
                        )
                        db.add(q)
                        db.flush()
                    created_questions[c.name].append(q)

        # 3. Seed Realistic Historical Interaction Data for student@retain.ai
        now = datetime.now(timezone.utc)
        
        # Check if student already has attempts
        existing_attempts = db.query(Attempt).filter(Attempt.user_id == student.id).count()
        if existing_attempts > 0:
            math_c = created_concepts.get("Definite Integration")
            if math_c:
                math_q_ids = [q.id for q in created_questions.get("Definite Integration", [])]
                math_attempts_count = db.query(Attempt).filter(Attempt.user_id == student.id, Attempt.question_id.in_(math_q_ids)).count() if math_q_ids else 0
                if math_attempts_count == 0 and math_q_ids:
                    math_qs = created_questions.get("Definite Integration", [])
                    t_math_learn = now - timedelta(days=2)
                    for i, q in enumerate(math_qs[:4]):
                        db.add(Attempt(
                            user_id=student.id,
                            question_id=q.id,
                            selected_option=q.correct_option if i < 3 else "B",
                            is_correct=True if i < 3 else (q.correct_option == "B"),
                            response_time_seconds=18.0 + i * 2.5,
                            confidence=4 if i < 3 else 3,
                            attempt_type="practice",
                            attempted_at=t_math_learn + timedelta(minutes=i * 4)
                        ))
                    db.add(RevisionSession(
                        user_id=student.id,
                        concept_id=math_c.id,
                        started_at=now - timedelta(days=1, minutes=20),
                        completed_at=now - timedelta(days=1),
                        duration_seconds=1200.0,
                        revision_type="concept_review",
                        notes="Reviewed Fundamental Theorem of Calculus, u-substitution bounds, and symmetry integrals."
                    ))
                    db.add(Prediction(
                        user_id=student.id,
                        concept_id=math_c.id,
                        predicted_at=now - timedelta(days=1),
                        risk_score=0.28,
                        recall_probability=0.72,
                        model_name="half_life_baseline",
                        model_version="v1.0.0-baseline",
                        feature_snapshot_json='{"time_since_revision_hours": 24.0, "accuracy": 0.75, "confidence_mean": 3.75, "attempt_count": 4, "revision_count": 1}',
                        target_horizon_hours=72.0
                    ))

        if existing_attempts == 0:
            print("Seeding student practice attempts, revision sessions, and recall assessments...")

            # Scenario A: Concept "Recursion" (Learned 3 days ago, revised 12 hours ago -> Low forgetting risk)
            recursion_concept = created_concepts["Recursion"]
            rec_qs = created_questions["Recursion"]
            
            # Practice attempts 3 days ago
            t_rec_learn = now - timedelta(days=3)
            for i, q in enumerate(rec_qs[:4]):
                db.add(Attempt(
                    user_id=student.id,
                    question_id=q.id,
                    selected_option=q.correct_option if i < 3 else "A",
                    is_correct=True if i < 3 else (q.correct_option == "A"),
                    response_time_seconds=14.5 + i * 2.0,
                    confidence=4 if i < 3 else 3,
                    attempt_type="practice",
                    attempted_at=t_rec_learn + timedelta(minutes=i * 3)
                ))

            # Completed revision session 12 hours ago
            db.add(RevisionSession(
                user_id=student.id,
                concept_id=recursion_concept.id,
                started_at=now - timedelta(hours=12, minutes=25),
                completed_at=now - timedelta(hours=12),
                duration_seconds=1500.0,
                revision_type="concept_review",
                notes="Reviewed base cases, call stack mechanics, and tail recursion optimization."
            ))

            # Prediction made right after revision
            p_rec = Prediction(
                user_id=student.id,
                concept_id=recursion_concept.id,
                predicted_at=now - timedelta(hours=12),
                risk_score=0.15,
                recall_probability=0.85,
                model_name="half_life_baseline",
                model_version="v1.0.0-baseline",
                feature_snapshot_json='{"time_since_revision_hours": 0.0, "accuracy": 0.75, "confidence_mean": 3.75, "attempt_count": 4, "revision_count": 1}',
                target_horizon_hours=72.0
            )
            db.add(p_rec)
            db.flush()

            # Scenario B: Concept "Magnetic Field" (Learned 4 days ago, revised 2 days ago -> Moderate forgetting risk)
            physics_concept = created_concepts["Magnetic Field"]
            phy_qs = created_questions["Magnetic Field"]
            t_phy_learn = now - timedelta(days=4)
            for i, q in enumerate(phy_qs[:5]):
                db.add(Attempt(
                    user_id=student.id,
                    question_id=q.id,
                    selected_option=q.correct_option if i in (0, 2, 4) else "C",
                    is_correct=True if i in (0, 2, 4) else (q.correct_option == "C"),
                    response_time_seconds=22.0 + i * 1.5,
                    confidence=3 if i in (0, 2) else 2,
                    attempt_type="practice",
                    attempted_at=t_phy_learn + timedelta(minutes=i * 4)
                ))

            db.add(RevisionSession(
                user_id=student.id,
                concept_id=physics_concept.id,
                started_at=now - timedelta(days=2, minutes=30),
                completed_at=now - timedelta(days=2),
                duration_seconds=1800.0,
                revision_type="practice_problems",
                notes="Worked through Biot-Savart and Lorentz force problems."
            ))

            p_phy = Prediction(
                user_id=student.id,
                concept_id=physics_concept.id,
                predicted_at=now - timedelta(days=2),
                risk_score=0.48,
                recall_probability=0.52,
                model_name="half_life_baseline",
                model_version="v1.0.0-baseline",
                feature_snapshot_json='{"time_since_revision_hours": 48.0, "accuracy": 0.60, "confidence_mean": 2.6, "attempt_count": 5, "revision_count": 1}',
                target_horizon_hours=72.0
            )
            db.add(p_phy)
            db.flush()

            # Scenario C: Concept "Electrochemistry" (Learned 6 days ago, never revised -> High forgetting risk)
            chem_concept = created_concepts["Electrochemistry"]
            chem_qs = created_questions["Electrochemistry"]
            t_chem_learn = now - timedelta(days=6)
            for i, q in enumerate(chem_qs[:4]):
                db.add(Attempt(
                    user_id=student.id,
                    question_id=q.id,
                    selected_option=q.correct_option if i == 0 else "D",
                    is_correct=True if i == 0 else (q.correct_option == "D"),
                    response_time_seconds=30.0 + i * 3.0,
                    confidence=2 if i == 0 else 1,
                    attempt_type="practice",
                    attempted_at=t_chem_learn + timedelta(minutes=i * 5)
                ))

            p_chem = Prediction(
                user_id=student.id,
                concept_id=chem_concept.id,
                predicted_at=now - timedelta(days=5),
                risk_score=0.82,
                recall_probability=0.18,
                model_name="half_life_baseline",
                model_version="v1.0.0-baseline",
                feature_snapshot_json='{"time_since_revision_hours": null, "accuracy": 0.25, "confidence_mean": 1.25, "attempt_count": 4, "revision_count": 0}',
                target_horizon_hours=72.0
            )
            db.add(p_chem)
            db.flush()

            # Add completed delayed recall test for Physics (evaluated against p_phy)
            db.add(RecallTest(
                user_id=student.id,
                concept_id=physics_concept.id,
                scheduled_for=now - timedelta(hours=6),
                completed_at=now - timedelta(hours=5),
                score=0.60,
                total_questions=5,
                recalled=False,  # < 0.70 threshold -> predicted high risk was accurate!
                delay_hours=43.0,
                linked_prediction_id=p_phy.id
            ))

            # Add pending/due delayed recall test for Recursion
            db.add(RecallTest(
                user_id=student.id,
                concept_id=recursion_concept.id,
                scheduled_for=now + timedelta(hours=60),
                completed_at=None,
                score=None,
                total_questions=3,
                recalled=None,
                delay_hours=None,
                linked_prediction_id=p_rec.id
            ))

            # Scenario D: Concept "Definite Integration" (Mathematics)
            math_concept = created_concepts.get("Definite Integration")
            if math_concept:
                math_qs = created_questions.get("Definite Integration", [])
                t_math_learn = now - timedelta(days=2)
                for i, q in enumerate(math_qs[:4]):
                    db.add(Attempt(
                        user_id=student.id,
                        question_id=q.id,
                        selected_option=q.correct_option if i < 3 else "B",
                        is_correct=True if i < 3 else (q.correct_option == "B"),
                        response_time_seconds=18.0 + i * 2.5,
                        confidence=4 if i < 3 else 3,
                        attempt_type="practice",
                        attempted_at=t_math_learn + timedelta(minutes=i * 4)
                    ))

                # Completed revision session 1 day ago
                db.add(RevisionSession(
                    user_id=student.id,
                    concept_id=math_concept.id,
                    started_at=now - timedelta(days=1, minutes=20),
                    completed_at=now - timedelta(days=1),
                    duration_seconds=1200.0,
                    revision_type="concept_review",
                    notes="Reviewed Fundamental Theorem of Calculus, u-substitution bounds, and symmetry integrals."
                ))

                p_math = Prediction(
                    user_id=student.id,
                    concept_id=math_concept.id,
                    predicted_at=now - timedelta(days=1),
                    risk_score=0.28,
                    recall_probability=0.72,
                    model_name="half_life_baseline",
                    model_version="v1.0.0-baseline",
                    feature_snapshot_json='{"time_since_revision_hours": 24.0, "accuracy": 0.75, "confidence_mean": 3.75, "attempt_count": 4, "revision_count": 1}',
                    target_horizon_hours=72.0
                )
                db.add(p_math)

            print("Historical study and delayed recall data successfully created.")

        db.commit()
        print("\n--- Seed Summary ---")
        print(f"Users: {db.query(User).count()}")
        print(f"Subjects: {db.query(Subject).count()}")
        print(f"Concepts: {db.query(Concept).count()}")
        print(f"Questions: {db.query(Question).count()}")
        print(f"Attempts: {db.query(Attempt).count()}")
        print(f"Revision Sessions: {db.query(RevisionSession).count()}")
        print(f"Predictions: {db.query(Prediction).count()}")
        print(f"Recall Tests: {db.query(RecallTest).count()}")
        print("Database seed completed successfully!\n")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()

