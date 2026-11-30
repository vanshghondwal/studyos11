import React, { useState } from 'react';
import { formatTime12h } from '../lib/date';
import {
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
  WEEKDAY_SHORT,
  createDefaultDays,
} from '../lib/defaults';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureMode, TimetableSlot, WeekdayKey } from '../types/studyos';
import {
  CalendarIcon,
  CheckIcon,
  EditIcon,
  GraduationCapIcon,
  PlusIcon,
  StudyOSLogoIcon,
  TrashIcon,
} from './Icons';
import { TimePicker12h } from './TimePicker12h';

export const Onboarding: React.FC = () => {
  const { todayIst, completeOnboarding } = useStudyOS();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [selectedMode, setSelectedMode] = useState<LectureMode | null>(null);
  const [offsetDays, setOffsetDays] = useState(1);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  const [startDate, setStartDate] = useState(todayIst);
  const [days, setDays] = useState(() => createDefaultDays());
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [activeDay, setActiveDay] = useState<WeekdayKey>('monday');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setStep1Error('Please enter your name to continue.');
      return;
    }
    if (trimmed.length > 50) {
      setStep1Error('Name must be 50 characters or fewer.');
      return;
    }
    if (!selectedMode) {
      setStep1Error('Please select Live Classes or Recorded Classes.');
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  const validateSchedule = (): boolean => {
    for (const dayKey of WEEKDAY_ORDER) {
      const day = days[dayKey];
      if (day.isRestDay) continue;
      for (const slot of day.slots) {
        if (!slot.subject.trim()) {
          setActiveDay(dayKey);
          setScheduleError(`Please enter a subject name on ${WEEKDAY_LABELS[dayKey]} or remove the empty slot.`);
          return false;
        }
      }
    }
    setScheduleError(null);
    return true;
  };

  const handleDoneEditing = () => {
    if (!validateSchedule()) return;
    setIsEditingSchedule(false);
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMode) return;
    if (!validateSchedule()) {
      setIsEditingSchedule(true);
      return;
    }

    const sanitizedDays = WEEKDAY_ORDER.reduce((acc, dayKey) => {
      const day = days[dayKey];
      acc[dayKey] = {
        isRestDay: day.isRestDay,
        slots: day.isRestDay
          ? []
          : day.slots
              .map((s) => ({ ...s, subject: s.subject.trim() }))
              .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      };
      return acc;
    }, {} as typeof days);

    completeOnboarding({
      name: name.trim(),
      startDate,
      mode: selectedMode,
      recordingOffsetDays: Math.max(1, offsetDays),
      days: sanitizedDays,
    });
  };

  const updateSlot = (slotId: string, patch: Partial<TimetableSlot>) => {
    setScheduleError(null);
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
    setScheduleError(null);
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
    setScheduleError(null);
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        ...prev[activeDay],
        slots: prev[activeDay].slots.filter((s) => s.id !== slotId),
      },
    }));
  };

  const toggleRestDay = () => {
    setScheduleError(null);
    setDays((prev) => ({
      ...prev,
      [activeDay]: {
        ...prev[activeDay],
        isRestDay: !prev[activeDay].isRestDay,
      },
    }));
  };

  const handleResetDefault = () => {
    setScheduleError(null);
    setDays(createDefaultDays());
  };

  const currentEditDay = days[activeDay];
  const totalWeeklyLectures = WEEKDAY_ORDER.reduce(
    (sum, d) => sum + (days[d].isRestDay ? 0 : days[d].slots.length),
    0,
  );

  return (
    <main className="onboarding-shell">
      <section
        className={`onboarding-card ${step === 2 ? 'onboarding-card-wide' : ''}`}
        aria-labelledby="onboarding-heading"
      >
        <div className="onboarding-topbar">
          <div className="onboarding-brand">
            <StudyOSLogoIcon size={28} />
            <span className="brand-wordmark">
              Study<span className="brand-accent">OS</span>
            </span>
          </div>

          <div className="onboarding-steps" aria-label={`Step ${step} of 2`}>
            <span className="onboarding-step-label">Step {step} of 2</span>
            <div className="onboarding-step-bars" aria-hidden="true">
              <span className="onboarding-step-bar is-active" />
              <span className={`onboarding-step-bar ${step === 2 ? 'is-active' : ''}`} />
            </div>
          </div>
        </div>

        {step === 1 ? (
          <form onSubmit={handleStep1Submit} noValidate>
            <div className="onboarding-badge">
              <GraduationCapIcon size={14} />
              <span>Class 11 · Commerce</span>
            </div>
            <h1 id="onboarding-heading" className="onboarding-title">
              Welcome to StudyOS
            </h1>
            <p className="onboarding-desc">
              Enter your name and choose how you attend your batch classes.
            </p>

            <div className="field-group">
              <label htmlFor="student-name" className="field-label">
                Your name
              </label>
              <input
                id="student-name"
                type="text"
                className="text-input onboarding-input"
                placeholder="Enter your name"
                value={name}
                maxLength={50}
                autoFocus
                onChange={(e) => {
                  setName(e.target.value);
                  if (step1Error) setStep1Error(null);
                }}
              />
            </div>

            <div className="field-group">
              <span className="field-label">Preferred study mode</span>
              <div className="mode-choice-grid" role="radiogroup" aria-label="Preferred study mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedMode === 'live'}
                  className={`mode-choice-card ${selectedMode === 'live' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedMode('live');
                    if (step1Error) setStep1Error(null);
                  }}
                >
                  <div className="mode-choice-header">
                    <span className="mode-choice-title">Live Classes</span>
                    <span className="mode-choice-dot" aria-hidden="true" />
                  </div>
                  <span className="mode-choice-desc">
                    Attend classes on their original scheduled date.
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedMode === 'recorded'}
                  className={`mode-choice-card ${selectedMode === 'recorded' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedMode('recorded');
                    if (step1Error) setStep1Error(null);
                  }}
                >
                  <div className="mode-choice-header">
                    <span className="mode-choice-title">Recorded Classes</span>
                    <span className="mode-choice-dot" aria-hidden="true" />
                  </div>
                  <span className="mode-choice-desc">
                    Watch recorded lectures after their original scheduled class date.
                  </span>
                </button>
              </div>
            </div>

            {selectedMode === 'recorded' && (
              <div className="field-group">
                <label htmlFor="onboarding-offset" className="field-label">
                  Recorded lecture offset (days after live class)
                </label>
                <select
                  id="onboarding-offset"
                  className="text-input onboarding-input"
                  value={offsetDays}
                  onChange={(e) => setOffsetDays(Number(e.target.value) || 1)}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>
                      {d} {d === 1 ? 'day' : 'days'} after live class
                    </option>
                  ))}
                </select>
              </div>
            )}

            {step1Error && (
              <p className="field-error" role="alert">
                {step1Error}
              </p>
            )}

            <div className="onboarding-actions">
              <button type="submit" className="btn-primary btn-full onboarding-submit-btn">
                Continue
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleStep2Submit} noValidate>
            <div className="onboarding-badge">
              <CalendarIcon size={14} />
              <span>
                {selectedMode === 'live'
                  ? 'Live Classes'
                  : `Recorded Classes (+${offsetDays} ${offsetDays === 1 ? 'day' : 'days'})`}
              </span>
            </div>
            <h1 id="onboarding-heading" className="onboarding-title">
              Confirm your schedule
            </h1>
            <p className="onboarding-desc">
              Review or customize your weekly timings and tracking start date.
            </p>

            <div className="onboarding-schedule-box">
              <div className="onboarding-schedule-header">
                <div>
                  <span className="onboarding-schedule-heading">Weekly Batch Schedule</span>
                  <span className="onboarding-schedule-meta">
                    {totalWeeklyLectures} {totalWeeklyLectures === 1 ? 'lecture' : 'lectures'} / week
                  </span>
                </div>

                {!isEditingSchedule ? (
                  <button
                    type="button"
                    className="btn-secondary btn-sm onboarding-edit-btn"
                    onClick={() => setIsEditingSchedule(true)}
                  >
                    <EditIcon size={14} />
                    <span>Edit</span>
                  </button>
                ) : (
                  <div className="onboarding-edit-header-actions">
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      onClick={handleResetDefault}
                    >
                      Reset Default
                    </button>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={handleDoneEditing}
                    >
                      <CheckIcon size={14} />
                      <span>Done</span>
                    </button>
                  </div>
                )}
              </div>

              {!isEditingSchedule ? (
                <div className="onboarding-schedule-preview" aria-label="Weekly schedule preview">
                  {WEEKDAY_ORDER.map((day) => {
                    const sched = days[day];
                    return (
                      <button
                        key={day}
                        type="button"
                        className="preview-day-row"
                        onClick={() => {
                          setActiveDay(day);
                          setIsEditingSchedule(true);
                        }}
                        title={`Edit ${WEEKDAY_LABELS[day]} schedule`}
                      >
                        <span className="preview-day-name">{WEEKDAY_SHORT[day]}</span>
                        <div className="preview-day-chips">
                          {sched.isRestDay || sched.slots.length === 0 ? (
                            <span className="preview-rest-pill">Rest day</span>
                          ) : (
                            sched.slots.map((slot) => (
                              <span key={slot.id} className="preview-slot-pill">
                                <span className="preview-slot-subject">{slot.subject}</span>
                                <span className="preview-slot-time">
                                  {formatTime12h(slot.startTime)}
                                </span>
                              </span>
                            ))
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="onboarding-schedule-editor" aria-label="Edit weekly schedule">
                  <div className="onboarding-weekday-tabs" role="tablist" aria-label="Select weekday">
                    {WEEKDAY_ORDER.map((day) => {
                      const dayData = days[day];
                      const count = dayData.isRestDay ? 0 : dayData.slots.length;
                      return (
                        <button
                          key={day}
                          type="button"
                          role="tab"
                          aria-selected={activeDay === day}
                          className={`onboarding-weekday-tab ${activeDay === day ? 'is-active' : ''}`}
                          onClick={() => setActiveDay(day)}
                        >
                          <span>{WEEKDAY_SHORT[day]}</span>
                          <span className="onboarding-tab-count">
                            {dayData.isRestDay ? 'Rest' : count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="onboarding-editor-day-head">
                    <span className="onboarding-editor-day-title">{WEEKDAY_LABELS[activeDay]}</span>
                    <button
                      type="button"
                      className={`btn-sm ${currentEditDay.isRestDay ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={toggleRestDay}
                    >
                      {currentEditDay.isRestDay ? 'Rest Day (On)' : 'Mark Rest Day'}
                    </button>
                  </div>

                  {currentEditDay.isRestDay ? (
                    <div className="onboarding-rest-empty">
                      <p>No classes scheduled on {WEEKDAY_LABELS[activeDay]}.</p>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={addSlot}
                      >
                        <PlusIcon size={14} />
                        <span>Add Class Anyway</span>
                      </button>
                    </div>
                  ) : (
                    <div className="onboarding-slots-list">
                      {currentEditDay.slots.length === 0 ? (
                        <p className="onboarding-empty-slots">No classes added for this day yet.</p>
                      ) : (
                        currentEditDay.slots.map((slot, index) => (
                          <div key={slot.id} className="onboarding-slot-row">
                            <input
                              type="text"
                              className="text-input onboarding-slot-subject"
                              placeholder={`Subject ${index + 1}`}
                              aria-label={`${WEEKDAY_LABELS[activeDay]} subject ${index + 1}`}
                              value={slot.subject}
                              onChange={(e) => updateSlot(slot.id, { subject: e.target.value })}
                            />
                            <TimePicker12h
                              id={`onboarding-time-${slot.id}`}
                              value={slot.startTime}
                              onChange={(nextTime) => updateSlot(slot.id, { startTime: nextTime })}
                              ariaLabel={`${WEEKDAY_LABELS[activeDay]} class ${index + 1} start time`}
                            />
                            <button
                              type="button"
                              className="btn-icon-danger"
                              onClick={() => removeSlot(slot.id)}
                              aria-label={`Remove ${slot.subject || `class ${index + 1}`}`}
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        ))
                      )}
                      <button
                        type="button"
                        className="btn-secondary btn-sm onboarding-add-slot-btn"
                        onClick={addSlot}
                      >
                        <PlusIcon size={14} />
                        <span>Add Class</span>
                      </button>
                    </div>
                  )}

                  {scheduleError && (
                    <p className="field-error" role="alert">
                      {scheduleError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="start-date" className="field-label">
                Tracking start date
              </label>
              <input
                id="start-date"
                type="date"
                className="text-input onboarding-input"
                value={startDate}
                onChange={(e) => {
                  if (e.target.value) setStartDate(e.target.value);
                }}
              />
            </div>

            <div className="onboarding-actions-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setIsEditingSchedule(false);
                  setStep(1);
                }}
              >
                Back
              </button>
              <button type="submit" className="btn-primary onboarding-submit-btn">
                Get Started
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
};
