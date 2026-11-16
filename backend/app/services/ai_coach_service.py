"""
Business logic service for Personalised AI Revision Coach.
Coordinates session lifecycle, student learning context snapshots,
Gemma 4 interactions, practice question generation, confidence-aware answer evaluation,
and seamless integration with RETAIN.AI forgetting risk recalculation.
"""
import json
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models import (
    User,
    Concept,
    Subject,
    RevisionSession,
    AIRevisionSession,
    AIRevisionMessage,
    AIPracticeQuestion,
)
from app.services.learning_context_service import (
    build_student_learning_context,
    format_context_for_llm_prompt,
)
from app.services.gemma_service import gemma_service
from app.services.scoring import generate_and_store_prediction


async def create_ai_session(
    db: Session,
    user_id: int,
    concept_id: int,
    session_mode: str = "interactive_coaching",
    difficulty_preference: str = "intermediate",
    explanation_style: str = "simple",
    learning_notes: Optional[str] = None
) -> AIRevisionSession:
    """
    Initialize a persistent AI Revision Coach session for an authenticated student.
    Captures historical context, initializes linked revision tracking, and generates personalized opening.
    """
    concept = db.query(Concept).filter(Concept.id == concept_id).first()
    if not concept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Concept with ID {concept_id} not found."
        )

    subject = db.query(Subject).filter(Subject.id == concept.subject_id).first()
    subject_name = subject.name if subject else "General Academic"

    now = datetime.now(timezone.utc)

    # 1. Capture strictly historical learning context (no future leakage)
    context_data = build_student_learning_context(db, user_id, concept_id, as_of_time=now)
    context_json = json.dumps(context_data)
    context_prompt = format_context_for_llm_prompt(context_data)

    # 2. Optionally create linked standard RevisionSession to integrate with RETAIN.AI platform analytics
    linked_rev = RevisionSession(
        user_id=user_id,
        concept_id=concept_id,
        started_at=now,
        completed_at=None,
        duration_seconds=0.0,
        revision_type="ai_coach",
        notes=learning_notes or f"AI Revision Coach session ({session_mode})",
    )
    db.add(linked_rev)
    db.flush()

    # 3. Create AIRevisionSession record
    ai_session = AIRevisionSession(
        user_id=user_id,
        concept_id=concept_id,
        session_mode=session_mode,
        difficulty_level=difficulty_preference,
        explanation_style=explanation_style,
        status="active",
        model_name=gemma_service.model_name,
        context_snapshot_json=context_json,
        summary=None,
        notes=learning_notes,
        duration_seconds=0.0,
        created_at=now,
        updated_at=now,
        completed_at=None,
        linked_revision_id=linked_rev.id,
    )
    db.add(ai_session)
    db.flush()

    # 4. Generate AI Opening Greeting & Concept Overview
    opening_text = await gemma_service.generate_session_opening(
        context_text=context_prompt,
        concept_name=concept.name,
        subject_name=subject_name,
        explanation_style=explanation_style,
        learning_notes=learning_notes
    )

    opening_msg = AIRevisionMessage(
        session_id=ai_session.id,
        sender="ai",
        interaction_type="greeting",
        content=opening_text,
        metadata_json=json.dumps({"style": explanation_style}),
        created_at=datetime.now(timezone.utc),
    )
    db.add(opening_msg)

    # 5. If session_mode is "practice_questions", automatically generate the first question
    if session_mode == "practice_questions":
        q_data = await gemma_service.generate_practice_question(
            context_text=context_prompt,
            concept_name=concept.name,
            subject_name=subject_name,
            difficulty=difficulty_preference,
        )
        practice_q = AIPracticeQuestion(
            session_id=ai_session.id,
            question_order=1,
            difficulty=difficulty_preference,
            prompt=q_data["prompt"],
            option_a=q_data.get("option_a"),
            option_b=q_data.get("option_b"),
            option_c=q_data.get("option_c"),
            option_d=q_data.get("option_d"),
            correct_option=q_data["correct_option"],
            explanation=q_data.get("explanation"),
            hint=q_data.get("hint"),
            misconception_analysis=q_data.get("misconception_analysis"),
            created_at=datetime.now(timezone.utc),
        )
        db.add(practice_q)
        db.flush()

        q_msg = AIRevisionMessage(
            session_id=ai_session.id,
            sender="ai",
            interaction_type="question",
            content=f"**Practice Exercise 1 ({difficulty_preference.capitalize()}):**\n\n{q_data['prompt']}",
            metadata_json=json.dumps({"question_id": practice_q.id, "order": 1}),
            created_at=datetime.now(timezone.utc),
        )
        db.add(q_msg)

    db.commit()
    db.refresh(ai_session)
    return ai_session


async def send_user_message(
    db: Session,
    user_id: int,
    session_id: int,
    message: str,
    interaction_type: str = "user_message",
    explanation_style: Optional[str] = None,
    target_difficulty: Optional[str] = None,
) -> Tuple[AIRevisionMessage, AIRevisionMessage]:
    """
    Handle student message, prompt Gemma 4, save interaction turns, and return user + AI messages.
    """
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI revision session not found or access denied."
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This AI revision session has already been completed. Please start a new session."
        )

    concept = session.concept
    subject = concept.subject if concept else None
    subject_name = subject.name if subject else "General Academic"

    now = datetime.now(timezone.utc)
    session.updated_at = now

    # Load context text from snapshot or rebuild
    try:
        snapshot = json.loads(session.context_snapshot_json) if session.context_snapshot_json else None
        context_prompt = format_context_for_llm_prompt(snapshot) if snapshot else ""
    except Exception:
        context_prompt = ""

    # Record User Message
    user_msg = AIRevisionMessage(
        session_id=session.id,
        sender="user",
        interaction_type=interaction_type,
        content=message,
        metadata_json=json.dumps({
            "explanation_style": explanation_style,
            "target_difficulty": target_difficulty,
        }),
        created_at=now,
    )
    db.add(user_msg)
    db.flush()

    # Determine AI response based on interaction type
    style = explanation_style or session.explanation_style

    if interaction_type in ("explain_concept", "simplify", "request_example"):
        if interaction_type == "simplify":
            style = "simple"
        elif interaction_type == "request_example":
            style = "example_based"

        session.explanation_style = style
        ai_text = await gemma_service.generate_explanation(
            context_text=context_prompt,
            concept_name=concept.name,
            subject_name=subject_name,
            explanation_style=style,
            user_query=message,
        )
        ai_interaction_type = "explanation"

    elif interaction_type == "change_difficulty" and target_difficulty:
        session.difficulty_level = target_difficulty
        ai_text = (
            f"I have adjusted our practice difficulty to **{target_difficulty.capitalize()}**. "
            f"Future exercises and explanations will be calibrated to this academic depth. "
            f"Would you like to try a question at this level now?"
        )
        ai_interaction_type = "difficulty_change"

    else:
        # Conversational dialogue / student follow-up question
        history = [
            {"sender": m.sender, "content": m.content}
            for m in session.messages[-8:]
        ]
        ai_text = await gemma_service.generate_chat_reply(
            context_text=context_prompt,
            concept_name=concept.name,
            subject_name=subject_name,
            message_history=history,
            user_message=message,
        )
        ai_interaction_type = "ai_reply"

    ai_msg = AIRevisionMessage(
        session_id=session.id,
        sender="ai",
        interaction_type=ai_interaction_type,
        content=ai_text,
        metadata_json=json.dumps({"style": style}),
        created_at=datetime.now(timezone.utc),
    )
    db.add(ai_msg)

    db.commit()
    db.refresh(user_msg)
    db.refresh(ai_msg)
    return user_msg, ai_msg


async def generate_next_practice_question(
    db: Session,
    user_id: int,
    session_id: int,
    difficulty: Optional[str] = None
) -> AIPracticeQuestion:
    """
    Generate an isolated practice question for the active session, presenting one at a time.
    """
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI revision session not found or access denied."
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate practice questions for a completed session."
        )

    concept = session.concept
    subject = concept.subject if concept else None
    subject_name = subject.name if subject else "General Academic"
    diff = difficulty or session.difficulty_level or "intermediate"

    # Context text
    try:
        snapshot = json.loads(session.context_snapshot_json) if session.context_snapshot_json else None
        context_prompt = format_context_for_llm_prompt(snapshot) if snapshot else ""
    except Exception:
        context_prompt = ""

    existing_questions = session.practice_questions
    excluded_prompts = [q.prompt for q in existing_questions]
    next_order = len(existing_questions) + 1

    q_data = await gemma_service.generate_practice_question(
        context_text=context_prompt,
        concept_name=concept.name,
        subject_name=subject_name,
        difficulty=diff,
        excluded_prompts=excluded_prompts,
    )

    now = datetime.now(timezone.utc)
    practice_q = AIPracticeQuestion(
        session_id=session.id,
        question_order=next_order,
        difficulty=diff,
        prompt=q_data["prompt"],
        option_a=q_data.get("option_a"),
        option_b=q_data.get("option_b"),
        option_c=q_data.get("option_c"),
        option_d=q_data.get("option_d"),
        correct_option=q_data["correct_option"],
        explanation=q_data.get("explanation"),
        hint=q_data.get("hint"),
        misconception_analysis=q_data.get("misconception_analysis"),
        created_at=now,
    )
    db.add(practice_q)
    db.flush()

    # Log to conversation timeline
    q_msg = AIRevisionMessage(
        session_id=session.id,
        sender="ai",
        interaction_type="question",
        content=f"**Practice Exercise {next_order} ({diff.capitalize()}):**\n\n{q_data['prompt']}",
        metadata_json=json.dumps({"question_id": practice_q.id, "order": next_order}),
        created_at=now,
    )
    db.add(q_msg)

    session.updated_at = now
    db.commit()
    db.refresh(practice_q)
    return practice_q


async def submit_practice_answer(
    db: Session,
    user_id: int,
    session_id: int,
    question_id: int,
    answer: str,
    confidence: Optional[int] = None
) -> Dict[str, Any]:
    """
    Evaluate student's answer using deterministic checking + confidence calibration (Module D)
    + formative AI feedback (Module C).
    """
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI revision session not found or access denied."
        )

    question = (
        db.query(AIPracticeQuestion)
        .filter(AIPracticeQuestion.id == question_id, AIPracticeQuestion.session_id == session_id)
        .first()
    )
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Practice question not found in this session."
        )

    concept = session.concept

    # Reconstruct question dictionary
    q_data = {
        "prompt": question.prompt,
        "option_a": question.option_a,
        "option_b": question.option_b,
        "option_c": question.option_c,
        "option_d": question.option_d,
        "correct_option": question.correct_option,
        "explanation": question.explanation,
        "misconception_analysis": question.misconception_analysis,
    }

    try:
        snapshot = json.loads(session.context_snapshot_json) if session.context_snapshot_json else None
        context_prompt = format_context_for_llm_prompt(snapshot) if snapshot else ""
    except Exception:
        context_prompt = ""

    evaluation = await gemma_service.evaluate_answer(
        context_text=context_prompt,
        concept_name=concept.name if concept else "Concept",
        question_data=q_data,
        student_answer=answer,
        confidence_rating=confidence,
    )

    now = datetime.now(timezone.utc)
    question.student_answer = evaluation["student_answer"]
    question.student_confidence = evaluation["student_confidence"]
    question.is_correct = evaluation["is_correct"]
    question.feedback = evaluation["feedback"]
    question.answered_at = now

    # Add evaluation turn to conversation messages
    res_badge = "✅ Correct" if evaluation["is_correct"] else "❌ Incorrect"
    conf_str = f"Confidence: {evaluation['student_confidence']}/5 ({evaluation['confidence_label']})"
    eval_content = (
        f"**Answer Evaluation:** {res_badge} (Option {evaluation['student_answer']})\n"
        f"*{conf_str}*\n\n"
        f"{evaluation['feedback']}"
    )

    eval_msg = AIRevisionMessage(
        session_id=session.id,
        sender="ai",
        interaction_type="answer_eval",
        content=eval_content,
        metadata_json=json.dumps({
            "question_id": question.id,
            "is_correct": evaluation["is_correct"],
            "confidence": evaluation["student_confidence"],
        }),
        created_at=now,
    )
    db.add(eval_msg)

    session.updated_at = now
    db.commit()
    db.refresh(question)

    return {
        "question_id": question.id,
        "is_correct": question.is_correct,
        "correct_option": question.correct_option,
        "student_answer": question.student_answer,
        "student_confidence": question.student_confidence,
        "confidence_label": evaluation["confidence_label"],
        "calibration_diagnostic": evaluation["calibration_diagnostic"],
        "feedback": question.feedback,
        "explanation": question.explanation,
        "misconception_analysis": question.misconception_analysis,
    }


def get_practice_hint(
    db: Session,
    user_id: int,
    session_id: int,
    question_id: int
) -> str:
    """Retrieve hint for a practice question without revealing the answer."""
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found or access denied."
        )

    question = (
        db.query(AIPracticeQuestion)
        .filter(AIPracticeQuestion.id == question_id, AIPracticeQuestion.session_id == session_id)
        .first()
    )
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found in this session."
        )

    hint = question.hint or f"Review the fundamental definition of {session.concept.name if session.concept else 'this concept'}."
    return hint


async def complete_ai_session(
    db: Session,
    user_id: int,
    session_id: int,
    notes: Optional[str] = None,
    duration_seconds: float = 0.0
) -> AIRevisionSession:
    """
    Finish an AI Revision Coach session.
    Generates summary, marks session completed, updates linked revision tracking,
    and recalculates cognitive forgetting risk.
    """
    session = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.id == session_id, AIRevisionSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="AI revision session not found or access denied."
        )

    now = datetime.now(timezone.utc)
    concept = session.concept
    subject = concept.subject if concept else None
    subject_name = subject.name if subject else "General Academic"

    session.status = "completed"
    session.completed_at = now
    session.duration_seconds = max(session.duration_seconds, duration_seconds)
    if notes:
        session.notes = (session.notes + "\n" + notes) if session.notes else notes

    # Calculate question tally
    questions = session.practice_questions
    total_q = len(questions)
    correct_q = sum(1 for q in questions if q.is_correct is True)
    duration_min = max(1.0, session.duration_seconds / 60.0)

    try:
        snapshot = json.loads(session.context_snapshot_json) if session.context_snapshot_json else None
        context_prompt = format_context_for_llm_prompt(snapshot) if snapshot else ""
    except Exception:
        context_prompt = ""

    # Generate academic summary
    summary = await gemma_service.generate_session_summary(
        context_text=context_prompt,
        concept_name=concept.name if concept else "Concept",
        subject_name=subject_name,
        total_questions=total_q,
        correct_questions=correct_q,
        duration_minutes=duration_min,
        student_notes=session.notes,
    )
    session.summary = summary

    # Add final summary message to chat
    summary_msg = AIRevisionMessage(
        session_id=session.id,
        sender="ai",
        interaction_type="summary",
        content=summary,
        metadata_json=json.dumps({
            "total_questions": total_q,
            "correct_questions": correct_q,
            "duration_seconds": session.duration_seconds,
        }),
        created_at=now,
    )
    db.add(summary_msg)

    # Complete linked RevisionSession and trigger forgetting-risk recalculation
    if session.linked_revision_id:
        linked_rev = (
            db.query(RevisionSession)
            .filter(RevisionSession.id == session.linked_revision_id)
            .first()
        )
        if linked_rev:
            linked_rev.completed_at = now
            linked_rev.duration_seconds = session.duration_seconds
            linked_rev.notes = f"AI Coach Completed: {correct_q}/{total_q} practice score. {session.notes or ''}".strip()

    db.commit()
    db.refresh(session)

    # Recalculate forgetting risk prediction as of completion time
    generate_and_store_prediction(
        db=db,
        user_id=user_id,
        concept_id=session.concept_id,
        as_of_time=now
    )

    return session


def format_session_response(session: AIRevisionSession) -> Dict[str, Any]:
    """Format full AIRevisionSession for API response, hiding answers on unanswered questions."""
    concept = session.concept
    subject = concept.subject if concept else None

    # Parse context snapshot
    snapshot = None
    if session.context_snapshot_json:
        try:
            snapshot = json.loads(session.context_snapshot_json)
        except Exception:
            snapshot = None

    # Process questions: only show explanation and misconception if student has answered
    processed_questions = []
    for q in session.practice_questions:
        is_answered = (q.student_answer is not None)
        processed_questions.append({
            "id": q.id,
            "session_id": q.session_id,
            "question_order": q.question_order,
            "difficulty": q.difficulty,
            "prompt": q.prompt,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "hint": q.hint,
            "student_answer": q.student_answer,
            "student_confidence": q.student_confidence,
            "is_correct": q.is_correct,
            "feedback": q.feedback,
            "answered_at": q.answered_at,
            "explanation": q.explanation if is_answered else None,
            "misconception_analysis": q.misconception_analysis if is_answered else None,
        })

    return {
        "id": session.id,
        "user_id": session.user_id,
        "concept_id": session.concept_id,
        "concept_name": concept.name if concept else "Concept",
        "subject_name": subject.name if subject else "General Academic",
        "session_mode": session.session_mode,
        "difficulty_level": session.difficulty_level,
        "explanation_style": session.explanation_style,
        "status": session.status,
        "model_name": session.model_name,
        "summary": session.summary,
        "notes": session.notes,
        "duration_seconds": session.duration_seconds,
        "created_at": session.created_at,
        "updated_at": session.updated_at,
        "completed_at": session.completed_at,
        "context_snapshot": snapshot,
        "messages": session.messages,
        "practice_questions": processed_questions,
    }


def list_user_sessions(
    db: Session,
    user_id: int,
    limit: int = 20,
    offset: int = 0
) -> List[Dict[str, Any]]:
    """Retrieve list of student's AI revision sessions."""
    sessions = (
        db.query(AIRevisionSession)
        .filter(AIRevisionSession.user_id == user_id)
        .order_by(desc(AIRevisionSession.created_at))
        .offset(offset)
        .limit(limit)
        .all()
    )

    items = []
    for s in sessions:
        concept = s.concept
        subject = concept.subject if concept else None
        questions = s.practice_questions
        total_q = len(questions)
        correct_q = sum(1 for q in questions if q.is_correct is True)

        items.append({
            "id": s.id,
            "concept_id": s.concept_id,
            "concept_name": concept.name if concept else "Concept",
            "subject_name": subject.name if subject else "General Academic",
            "session_mode": s.session_mode,
            "difficulty_level": s.difficulty_level,
            "status": s.status,
            "created_at": s.created_at,
            "completed_at": s.completed_at,
            "duration_seconds": s.duration_seconds,
            "total_practice_questions": total_q,
            "correct_practice_questions": correct_q,
        })

    return items
