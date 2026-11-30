import React, { useRef, useState } from 'react';
import { exportStateJson } from '../lib/storage';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureMode } from '../types/studyos';
import { Modal } from './Modal';

interface ProfileMenuProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({ open, onClose }) => {
  const {
    state,
    todayIst,
    updateProfileName,
    updateTrackingSettings,
    importBackup,
    resetAll,
  } = useStudyOS();

  const [name, setName] = useState(state.profile.name);
  const [startDate, setStartDate] = useState(state.settings.startDate);
  const [mode, setMode] = useState<LectureMode>(state.settings.mode);
  const [offsetDays, setOffsetDays] = useState(
    Math.max(1, state.settings.recordingOffsetDays || 1),
  );
  const [confirmModeChange, setConfirmModeChange] = useState(false);

  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setName(state.profile.name);
      setStartDate(state.settings.startDate);
      setMode(state.settings.mode);
      setOffsetDays(Math.max(1, state.settings.recordingOffsetDays || 1));
      setConfirmModeChange(false);
      setPendingImportText(null);
      setImportError(null);
      setConfirmReset(false);
    }
  }, [open, state.profile.name, state.settings]);

  const modeOrOffsetChanged =
    mode !== state.settings.mode ||
    (mode === 'recorded' && offsetDays !== state.settings.recordingOffsetDays);

  const applySaveSettings = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateProfileName(trimmed);
    updateTrackingSettings({
      startDate,
      mode,
      recordingOffsetDays: Math.max(1, offsetDays),
    });
    setConfirmModeChange(false);
    onClose();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (modeOrOffsetChanged && !confirmModeChange) {
      setConfirmModeChange(true);
      return;
    }
    applySaveSettings();
  };

  const handleExport = () => {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyos-backup-${todayIst}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportError(null);
      setPendingImportText(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingImportText) return;
    const res = importBackup(pendingImportText);
    if (!res.ok) {
      setImportError(res.error ?? 'Invalid backup file.');
      setPendingImportText(null);
      return;
    }
    setPendingImportText(null);
    onClose();
  };

  const handleReset = () => {
    resetAll();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Profile & Study Settings"
      subtitle="All data is stored locally in this browser (IST timezone)."
      maxWidth={520}
    >
      <form onSubmit={handleSaveProfile} className="profile-form">
        <div className="field-group">
          <label htmlFor="profile-name" className="field-label">
            Display name
          </label>
          <input
            id="profile-name"
            type="text"
            className="text-input"
            value={name}
            maxLength={50}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="profile-start-date" className="field-label">
            Tracking start date
          </label>
          <input
            id="profile-start-date"
            type="date"
            className="text-input"
            value={startDate}
            onChange={(e) => {
              if (e.target.value) setStartDate(e.target.value);
            }}
          />
        </div>

        <div className="field-group">
          <span className="field-label">
            Study mode (currently{' '}
            <strong>
              {state.settings.mode === 'live'
                ? 'Live Classes'
                : `Recorded Classes (+${state.settings.recordingOffsetDays}d)`}
            </strong>
            )
          </span>
          <div className="mode-choice-grid" role="radiogroup" aria-label="Study mode">
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'live'}
              className={`mode-choice-card ${mode === 'live' ? 'is-selected' : ''}`}
              onClick={() => {
                setMode('live');
                setConfirmModeChange(false);
              }}
            >
              <span className="mode-choice-title">Live Classes</span>
              <span className="mode-choice-desc">
                Scheduled on original class date.
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={mode === 'recorded'}
              className={`mode-choice-card ${mode === 'recorded' ? 'is-selected' : ''}`}
              onClick={() => {
                setMode('recorded');
                setConfirmModeChange(false);
              }}
            >
              <span className="mode-choice-title">Recorded Classes</span>
              <span className="mode-choice-desc">
                Scheduled after original class date.
              </span>
            </button>
          </div>
        </div>

        {mode === 'recorded' && (
          <div className="field-group">
            <label htmlFor="profile-offset" className="field-label">
              Recorded lecture offset (days)
            </label>
            <input
              id="profile-offset"
              type="number"
              min={1}
              max={7}
              className="text-input tabular"
              value={offsetDays}
              onChange={(e) => {
                setOffsetDays(Math.max(1, Math.min(7, Number(e.target.value) || 1)));
                setConfirmModeChange(false);
              }}
            />
          </div>
        )}

        {confirmModeChange && (
          <div className="confirm-box" role="alertdialog" aria-label="Confirm study mode change">
            <p className="confirm-text">
              Changing your study mode will update your applicable current and future lecture schedule while preserving completed lectures and existing genuine backlogs.
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={applySaveSettings}
              >
                Confirm Change
              </button>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => setConfirmModeChange(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="modal-footer-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Save Changes
          </button>
        </div>
      </form>

      <div className="profile-divider" />

      <div className="backup-section">
        <h3 className="section-subhead">Backup & Data</h3>
        <p className="section-subdesc">
          Export your timetable, study mode, completion history, and streak as JSON, or restore from a previous backup.
        </p>

        <div className="backup-actions-row">
          <button type="button" className="btn-secondary" onClick={handleExport}>
            Export JSON
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Choose backup JSON file"
          />
        </div>

        {importError && (
          <p className="field-error" role="alert">
            {importError}
          </p>
        )}

        {pendingImportText && (
          <div className="confirm-box" role="alertdialog" aria-label="Confirm backup restore">
            <p className="confirm-text">
              Replace all current StudyOS data with the selected backup file?
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={handleConfirmImport}
              >
                Replace data
              </button>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => setPendingImportText(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="reset-zone">
          {!confirmReset ? (
            <button
              type="button"
              className="btn-danger-outline"
              onClick={() => setConfirmReset(true)}
            >
              Reset all data
            </button>
          ) : (
            <div className="confirm-box is-danger" role="alertdialog" aria-label="Confirm reset">
              <p className="confirm-text">
                This will erase your name, study mode, timetable, completion history, and streak from this browser.
              </p>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn-danger btn-compact"
                  onClick={handleReset}
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-compact"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
