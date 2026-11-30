import React, { useEffect, useState } from 'react';
import { formatDisplayDate, formatTime12h } from '../lib/date';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureInstance } from '../types/studyos';
import { CheckIcon, PlayIcon, SubjectIcon, getSubjectAccent } from './Icons';
import { Modal } from './Modal';

interface LectureDetailDrawerProps {
  lecture: LectureInstance | null;
  onClose: () => void;
  onWatch: (lecture: LectureInstance) => void;
}

export const LectureDetailDrawer: React.FC<LectureDetailDrawerProps> = ({
  lecture,
  onClose,
  onWatch,
}) => {
  const { state, toggleLecture, updateLectureNotes } = useStudyOS();
  const liveLecture = lecture ? state.lectureInstances[lecture.id] ?? lecture : null;
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (liveLecture) {
      setNotes(liveLecture.notes ?? '');
    }
  }, [liveLecture?.id]);

  if (!liveLecture) return null;

  const isCompleted = liveLecture.status === 'completed';
  const accent = getSubjectAccent(liveLecture.subject);

  const handleSaveNotes = (e: React.FormEvent) => {
    e.preventDefault();
    updateLectureNotes(liveLecture.id, notes);
  };

  return (
    <Modal
      open={Boolean(liveLecture)}
      onClose={onClose}
      title={liveLecture.subject}
      subtitle={
        liveLecture.modeSnapshot === 'recorded'
          ? `Recorded lecture (offset +${liveLecture.offsetDaysSnapshot}d)`
          : 'Live batch class'
      }
      maxWidth={480}
    >
      <div className="detail-drawer-head">
        <span className="detail-subject-badge" style={{ color: accent.color }}>
          <SubjectIcon subject={liveLecture.subject} size={20} />
        </span>
        <span className={`detail-status-pill ${isCompleted ? 'is-done' : 'is-pending'}`}>
          {isCompleted ? 'Completed' : 'Pending'}
        </span>
      </div>

      <dl className="detail-meta-list">
        <div className="detail-meta-row">
          <dt>Original class date</dt>
          <dd className="tabular">{formatDisplayDate(liveLecture.originalDate)}</dd>
        </div>
        <div className="detail-meta-row">
          <dt>Original time</dt>
          <dd className="tabular">{formatTime12h(liveLecture.originalTime)}</dd>
        </div>
        <div className="detail-meta-row">
          <dt>Planned watch date</dt>
          <dd className="tabular">{formatDisplayDate(liveLecture.dueDate)}</dd>
        </div>
        {liveLecture.completedAt && (
          <div className="detail-meta-row">
            <dt>Completed at</dt>
            <dd className="tabular">
              {new Date(liveLecture.completedAt).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </dd>
          </div>
        )}
      </dl>

      <div className="detail-actions-row">
        <button
          type="button"
          className="btn-primary"
          onClick={() => onWatch(liveLecture)}
        >
          <PlayIcon size={16} />
          <span>Watch Lecture</span>
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => toggleLecture(liveLecture.id)}
        >
          <CheckIcon size={15} />
          <span>{isCompleted ? 'Undo Completion' : 'Mark Complete'}</span>
        </button>
      </div>

      <form onSubmit={handleSaveNotes} className="detail-notes-form">
        <label htmlFor="lecture-notes-input" className="field-label">
          Personal lecture notes (saved locally)
        </label>
        <textarea
          id="lecture-notes-input"
          className="text-input detail-notes-textarea"
          rows={3}
          placeholder="Add topic timestamps, key formulas, or revision reminders..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="detail-notes-footer">
          <button type="submit" className="btn-secondary btn-compact">
            Save Notes
          </button>
        </div>
      </form>
    </Modal>
  );
};
