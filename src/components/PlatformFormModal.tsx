import React, { useEffect, useRef, useState } from 'react';
import {
  getHostname,
  isDuplicatePlatformUrl,
  normalizeAndValidatePlatformUrl,
} from '../lib/platforms';
import { useStudyOS } from '../state/StudyOSContext';
import type { StudyPlatform } from '../types/studyos';
import { ExternalLinkIcon, ProviderBadgeIcon } from './Icons';
import { Modal } from './Modal';

interface PlatformFormModalProps {
  open: boolean;
  editingPlatform: StudyPlatform | null;
  onClose: () => void;
}

export const PlatformFormModal: React.FC<PlatformFormModalProps> = ({
  open,
  editingPlatform,
  onClose,
}) => {
  const { state, addPlatform, editPlatform } = useStudyOS();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(editingPlatform?.name ?? '');
      setUrl(editingPlatform?.url ?? '');
      setIconUrl(editingPlatform?.icon ?? '');
      setError(null);
    }
  }, [open, editingPlatform]);

  const handleUploadIcon = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 256 * 1024) {
      setError('Icon image must be 256 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIconUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Platform name is required.');
      return;
    }

    const urlCheck = normalizeAndValidatePlatformUrl(url);
    if (!urlCheck.ok) {
      setError(urlCheck.error);
      return;
    }

    if (isDuplicatePlatformUrl(state.platforms, urlCheck.url, editingPlatform?.id)) {
      setError('A platform with this website URL already exists.');
      return;
    }

    const cleanIcon = iconUrl.trim() || undefined;
    if (editingPlatform) {
      editPlatform(editingPlatform.id, {
        name: trimmedName,
        url: urlCheck.url,
        icon: cleanIcon,
      });
    } else {
      addPlatform({
        name: trimmedName,
        url: urlCheck.url,
        icon: cleanIcon,
      });
    }
    onClose();
  };

  const previewUrl = normalizeAndValidatePlatformUrl(url);
  const previewValidUrl = previewUrl.ok ? previewUrl.url : '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingPlatform ? 'Edit Platform' : 'Add Platform'}
      subtitle="Add any batch website URL. Stored locally in this browser."
      maxWidth={480}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="platform-preview-box" aria-label="Live platform card preview">
          <div className="platform-preview-label">Preview</div>
          <div className="platform-preview-card">
            <div className="provider-card-top">
              <ProviderBadgeIcon
                provider={{
                  name: name.trim() || 'Platform Name',
                  url: previewValidUrl,
                  icon: iconUrl.trim() || undefined,
                }}
                size={38}
              />
              <ExternalLinkIcon size={16} className="provider-ext-icon" />
            </div>
            <div className="provider-card-bottom">
              <span className="provider-name">{name.trim() || 'Platform Name'}</span>
              <span className="provider-hostname">
                {previewUrl.ok ? getHostname(previewUrl.url) : 'example.com'}
              </span>
            </div>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="platform-name-input" className="field-label">
            Platform name
          </label>
          <input
            id="platform-name-input"
            type="text"
            className="text-input"
            placeholder="e.g. Physics Wallah"
            value={name}
            maxLength={50}
            required
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
          />
        </div>

        <div className="field-group">
          <label htmlFor="platform-url-input" className="field-label">
            Website URL
          </label>
          <input
            id="platform-url-input"
            type="url"
            className="text-input"
            placeholder="https://example.com/"
            value={url}
            required
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError(null);
            }}
          />
        </div>

        <div className="field-group">
          <label htmlFor="platform-icon-input" className="field-label">
            Icon URL (optional, auto-detected if left blank)
          </label>
          <div className="icon-input-row">
            <input
              id="platform-icon-input"
              type="text"
              className="text-input"
              placeholder="https://example.com/favicon.ico"
              value={iconUrl}
              onChange={(e) => {
                setIconUrl(e.target.value);
                if (error) setError(null);
              }}
            />
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => fileRef.current?.click()}
            >
              Upload
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleUploadIcon}
              aria-label="Upload platform icon image"
            />
          </div>
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-footer-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {editingPlatform ? 'Save Changes' : 'Add Platform'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
