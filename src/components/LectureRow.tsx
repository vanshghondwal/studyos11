import React from 'react';
import { formatShortDate, formatTime12h } from '../lib/date';
import type { LectureInstance } from '../types/studyos';
import { CheckIcon, PlayIcon, SubjectIcon, getSubjectAccent } from './Icons';

interface LectureRowProps {
  lecture: LectureInstance;
  isBacklog?: boolean;
  onPlay: (lecture: LectureInstance) => void;
  onSelect?: (lecture: LectureInstance) => void;
  onToggleComplete: (id: string) => void;
}

export const LectureRow: React.FC<LectureRowProps> = ({
  lecture,
  isBacklog = false,
  onPlay,
  onSelect,
  onToggleComplete,
}) => {
  const isCompleted = lecture.status === 'completed';
  const accent = getSubjectAccent(lecture.subject);

  const metaParts: string[] = [
    formatShortDate(lecture.originalDate),
    formatTime12h(lecture.originalTime),
  ];
  if (lecture.durationMinutes) {
    metaParts.push(`${lecture.durationMinutes} min`);
  }
  metaParts.push(lecture.modeSnapshot === 'recorded' ? 'Recorded' : 'Live class');

  return (
    <div
      className={`lecture-row ${isCompleted ? 'is-completed' : ''} ${
        isBacklog ? 'is-backlog' : ''
      }`}
    >
      <button
        type="button"
        className="lecture-play-btn"
        onClick={() => onPlay(lecture)}
        aria-label={`Watch ${lecture.subject}`}
        title={`Watch ${lecture.subject}`}
      >
        <PlayIcon size={20} />
      </button>

      <div className="lecture-info">
        <div className="lecture-title-row">
          <span
            className="lecture-subject-badge"
            style={{
              color: accent.color,
              backgroundColor: `${accent.color}18`,
              borderColor: `${accent.color}30`,
            }}
          >
            <SubjectIcon subject={lecture.subject} size={18} />
          </span>
          {onSelect ? (
            <button
              type="button"
              className="lecture-subject-btn"
              onClick={() => onSelect(lecture)}
            >
              {lecture.subject}
            </button>
          ) : (
            <span className="lecture-subject">{lecture.subject}</span>
          )}
          {isBacklog && <span className="backlog-tag">Overdue</span>}
          {isCompleted && <span className="completed-tag">Completed</span>}
        </div>
        <p className="lecture-meta tabular">{metaParts.join(' · ')}</p>
      </div>

      <button
        type="button"
        role="checkbox"
        aria-checked={isCompleted}
        aria-label={
          isCompleted
            ? `Mark ${lecture.subject} as pending`
            : `Mark ${lecture.subject} as completed`
        }
        className={`lecture-checkbox ${isCompleted ? 'is-checked' : ''}`}
        onClick={() => onToggleComplete(lecture.id)}
      >
        {isCompleted && <CheckIcon size={15} />}
      </button>
    </div>
  );
};
