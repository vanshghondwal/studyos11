import React, { useState } from 'react';
import { addDays, formatDisplayDate, formatTime12h } from '../lib/date';
import { WEEKDAY_LABELS, WEEKDAY_ORDER, WEEKDAY_SHORT } from '../lib/defaults';
import { useStudyOS } from '../state/StudyOSContext';
import type { TimetableSlot, WeekdayKey } from '../types/studyos';
import { PlusIcon, TrashIcon } from './Icons';
import { Modal } from './Modal';
import { TimePicker12h } from './TimePicker12h';

interface TimetableEditorProps {
  open: boolean;
  onClose: () => void;
}

export const TimetableEditor: React.FC<TimetableEditorProps> = ({ open, onClose }) => {
  const { state, todayIst, saveTimetable, setHoliday, restoreDefaultTimetable } = useStudyOS();
  const latestRev = state.timetableRevisions[state.timetableRevisions.length - 1];

  const [activeDay, setActiveDay] = useState<WeekdayKey>('monday');
  const [days, setDays] = useState(() => structuredClone(latestRev.days));
  const [applyToToday, setApplyToToday] = useState(true);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const [holidayDate, setHolidayDate] = useState(todayIst);
  const [confirmHoliday, setConfirmHoliday] = useState(false);
  const [confirmRestoreDefault, setConfirmRestoreDefault] = useState(false);

  React.useEffect(() => {
    if (open) {
      const rev = state.timetableRevisions[state.timetableRevisions.length - 1];
      setDays(structuredClone(rev.days));
      setApplyToToday(true);
      setConfirmHoliday(false);
      setConfirmRestoreDefault(false);
      setValidationError(null);
      setDuplicateWarning(null);
    }
  }, [open, state.timetableRevisions]);

  const currentDay = days[activeDay];

  const updateSlot = (slotId: string, patch: Partial<TimetableSlot>) => {
    setValidationError(null);
    setDuplicateWarning(null);
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        ...prev[activeDay],
        slots: prev[activeDay].slots.map((s) =>
          s.id === slotId ? { ...s, ...patch } : s,
        ),
      },
    }));
  };

  const addSlot = () => {
    setValidationError(null);
    setDuplicateWarning(null);
    const newSlot: TimetableSlot = {
      id: `${activeDay.slice(0, 3)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      subject: '',
      startTime: '17:00',
    };
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        isRestDay: false,
        slots: [...prev[activeDay].slots, newSlot],
      },
    }));
  };

  const removeSlot = (slotId: string) => {
    setValidationError(null);
    setDuplicateWarning(null);
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        ...prev[activeDay],
        slots: prev[activeDay].slots.filter((s) => s.id !== slotId),
      },
    }));
  };

  const toggleRestDay = () => {
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        ...prev[activeDay],
        isRestDay: !prev[activeDay].isRestDay,
      },
    }));
  };

  const commitSave = () => {
    saveTimetable(
      {
        mode: state.settings.mode,
        recordingOffsetDays: state.settings.recordingOffsetDays,
        days,
      },
      applyToToday,
    );
    onClose();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    for (const dayKey of WEEKDAY_ORDER) {
      const sched = days[dayKey];
      if (sched.isRestDay) continue;
      const seenTimes = new Set<string>();
      for (const slot of sched.slots) {
        const cleanSubject = slot.subject.trim();
        if (!cleanSubject || cleanSubject.toLowerCase() === 'new subject') {
          setActiveDay(dayKey);
          setValidationError(`Enter a valid subject name on ${WEEKDAY_LABELS[dayKey]}.`);
          return;
        }
        if (seenTimes.has(slot.startTime) && !duplicateWarning) {
          setActiveDay(dayKey);
          setDuplicateWarning(
            `${WEEKDAY_LABELS[dayKey]} has multiple slots at ${formatTime12h(slot.startTime)}. Click Save again to confirm simultaneous classes.`,
          );
          return;
        }
        seenTimes.add(slot.startTime);
      }
    }
    commitSave();
  };

  const isHolidayAlready = Boolean(state.dateOverrides[holidayDate]?.isHoliday);

  const handleHolidayConfirm = () => {
    setHoliday(holidayDate, !isHolidayAlready);
    setConfirmHoliday(false);
  };

  const effectivePreview = applyToToday
    ? `Applies from today (${formatDisplayDate(todayIst)}) for uncompleted slots.`
    : `Applies prospectively from tomorrow (${formatDisplayDate(addDays(todayIst, 1))}). Past and completed records stay intact.`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Timetable"
      subtitle="Update weekly slots, recording offset, or mark a specific date as a holiday."
      maxWidth={640}
    >
      <form onSubmit={handleSave} className="editor-form" noValidate>
        <div className="weekday-tabs" role="tablist" aria-label="Days of the week">
          {WEEKDAY_ORDER.map((day) => (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={activeDay === day}
              className={`weekday-tab ${activeDay === day ? 'is-active' : ''}`}
              onClick={() => setActiveDay(day)}
            >
              {WEEKDAY_SHORT[day]}
            </button>
          ))}
        </div>

        <div className="day-editor-card">
          <div className="day-editor-header">
            <h3 className="day-editor-title">{WEEKDAY_LABELS[activeDay]}</h3>
            <label className="switch-label">
              <input
                type="checkbox"
                checked={currentDay.isRestDay}
                onChange={toggleRestDay}
              />
              <span>Rest day</span>
            </label>
          </div>

          {currentDay.isRestDay ? (
            <p className="day-rest-note">
              No original classes scheduled on {WEEKDAY_LABELS[activeDay]}. Recordings from previous days may still be due.
            </p>
          ) : (
            <div className="slots-editor-list">
              {currentDay.slots.map((slot) => (
                <div key={slot.id} className="slot-editor-row">
                  <div className="slot-field-subject">
                    <label htmlFor={`sub-${slot.id}`} className="sr-only">
                      Subject
                    </label>
                    <input
                      id={`sub-${slot.id}`}
                      type="text"
                      className="text-input"
                      value={slot.subject}
                      required
                      onChange={(e) => updateSlot(slot.id, { subject: e.target.value })}
                      placeholder="e.g. Economics"
                    />
                  </div>
                  <div className="slot-field-time">
                    <label htmlFor={`time-${slot.id}`} className="sr-only">
                      Start time (IST)
                    </label>
                    <TimePicker12h
                      id={`time-${slot.id}`}
                      value={slot.startTime}
                      ariaLabel={`Start time for ${slot.subject || 'lecture'}`}
                      onChange={(next24) => updateSlot(slot.id, { startTime: next24 })}
                    />
                  </div>
                  <div className="slot-row-actions">
                    <button
                      type="button"
                      className="icon-btn-sm is-danger"
                      onClick={() => removeSlot(slot.id)}
                      aria-label={`Remove ${slot.subject || 'slot'}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={addSlot}
              >
                <PlusIcon size={15} />
                <span>Add lecture slot</span>
              </button>
            </div>
          )}
        </div>

        {validationError && (
          <p className="field-error" role="alert">
            {validationError}
          </p>
        )}
        {duplicateWarning && (
          <p className="field-warning" role="status">
            {duplicateWarning}
          </p>
        )}

        <div className="effective-preview-box">
          <label className="switch-label">
            <input
              type="checkbox"
              checked={applyToToday}
              onChange={(e) => setApplyToToday(e.target.checked)}
            />
            <span>Apply changes to today's uncompleted classes</span>
          </label>
          <p className="effective-preview-note">{effectivePreview}</p>
        </div>

        <div className="holiday-box">
          <div className="holiday-row">
            <div className="field-group holiday-date-field">
              <label htmlFor="holiday-date" className="field-label">
                Date-specific holiday
              </label>
              <input
                id="holiday-date"
                type="date"
                className="text-input"
                value={holidayDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setHolidayDate(e.target.value);
                    setConfirmHoliday(false);
                  }
                }}
              />
            </div>

            {!confirmHoliday ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmHoliday(true)}
              >
                {isHolidayAlready ? 'Restore classes on date' : 'Mark date as holiday'}
              </button>
            ) : (
              <div className="confirm-inline">
                <span className="confirm-inline-text">
                  {isHolidayAlready
                    ? 'Restore uncompleted classes?'
                    : 'Cancel uncompleted classes on this date?'}
                </span>
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={handleHolidayConfirm}
                >
                  Confirm
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => setConfirmHoliday(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer-actions editor-footer-split">
          <div>
            {!confirmRestoreDefault ? (
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => setConfirmRestoreDefault(true)}
              >
                Restore Default Timetable
              </button>
            ) : (
              <div className="confirm-inline">
                <span className="confirm-inline-text">Reset future slots to default?</span>
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={() => {
                    restoreDefaultTimetable();
                    onClose();
                  }}
                >
                  Confirm
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => setConfirmRestoreDefault(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          <div className="editor-footer-right">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
