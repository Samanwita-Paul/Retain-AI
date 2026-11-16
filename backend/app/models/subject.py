"""SQLAlchemy Subject and Concept models."""
from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    # Relationships
    concepts = relationship("Concept", back_populates="subject", cascade="all, delete-orphan")


class Concept(Base):
    __tablename__ = "concepts"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    difficulty_level = Column(Integer, default=1, nullable=False)  # 1 (beginner) to 5 (advanced)
    is_active = Column(Boolean, default=True, nullable=False)

    # Relationships
    subject = relationship("Subject", back_populates="concepts")
    questions = relationship("Question", back_populates="concept", cascade="all, delete-orphan")
    revision_sessions = relationship("RevisionSession", back_populates="concept", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="concept", cascade="all, delete-orphan")
    recall_tests = relationship("RecallTest", back_populates="concept", cascade="all, delete-orphan")
    ai_revision_sessions = relationship("AIRevisionSession", back_populates="concept", cascade="all, delete-orphan")

