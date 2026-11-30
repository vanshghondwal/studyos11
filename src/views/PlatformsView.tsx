import React, { useState } from 'react';
import {
  ClockIcon,
  EditIcon,
  ExternalLinkIcon,
  LayersIcon,
  PlusIcon,
  ProviderBadgeIcon,
  TrashIcon,
  WifiOffIcon,
} from '../components/Icons';
import { Modal } from '../components/Modal';
import { PlatformFormModal } from '../components/PlatformFormModal';
import { getOrderedProviders } from '../lib/engine';
import { getHostname } from '../lib/platforms';
import { useStudyOS } from '../state/StudyOSContext';
import type { StudyPlatform } from '../types/studyos';

const WAVE_ACCENTS = ['#00D4F5', '#7C3AED', '#2196FF', '#FFBD27', '#20D3AD', '#6366F1'];

export const PlatformsView: React.FC = () => {
  const {
    state,
    isOnline,
    launchProvider,
    removePlatform,
    restoreDefaultPlatforms,
    announceStatus,
  } = useStudyOS();

  const providers = getOrderedProviders(state);
  const lastId = state.providerVisits.lastVisitedProviderId;
  const hasHiddenDefaults = state.platforms.some((p) => p.isDefault && p.isHidden);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<StudyPlatform | null>(null);
  const [confirmRemoveTarget, setConfirmRemoveTarget] = useState<StudyPlatform | null>(null);

  const handleLaunch = (provider: StudyPlatform) => {
    if (!isOnline) {
      announceStatus(
        `${provider.name} requires an internet connection. Local tracking still works offline.`,
      );
    }
    launchProvider(provider.id, provider.url);
  };

  const handleConfirmRemove = () => {
    if (!confirmRemoveTarget) return;
    removePlatform(confirmRemoveTarget.id);
    setConfirmRemoveTarget(null);
  };

  return (
    <div className="page-stack">
      <section className="ref-page-header">
        <div className="ref-header-title-group">
          <div className="ref-header-icon-tile">
            <LayersIcon size={24} className="ref-header-icon" />
          </div>
          <div>
            <h1 className="page-heading">Study Platforms</h1>
            <p className="page-lead">
              Manage and open all your study platforms in one place.
            </p>
          </div>
        </div>

        <div className="ref-header-controls">
          {hasHiddenDefaults && (
            <button
              type="button"
              className="btn-secondary btn-pill"
              onClick={restoreDefaultPlatforms}
            >
              Restore Defaults
            </button>
          )}
          <button
            type="button"
            className="btn-primary btn-pill"
            onClick={() => {
              setEditingPlatform(null);
              setFormOpen(true);
            }}
          >
            <PlusIcon size={16} />
            <span>Add Platform</span>
          </button>
        </div>
      </section>

      {!isOnline && (
        <div className="inline-warning" role="status">
          <WifiOffIcon size={16} />
          <span>
            You are offline. External websites require internet access, while platform management and lecture tracking work offline.
          </span>
        </div>
      )}

      {providers.length === 0 ? (
        <section className="panel">
          <div className="empty-state-box">
            <p className="empty-state-title">No study platforms configured.</p>
            <p className="empty-state-desc">
              Add a custom platform or restore the six default batch providers.
            </p>
            <div className="empty-state-actions">
              <button
                type="button"
                className="btn-primary btn-pill"
                onClick={() => {
                  setEditingPlatform(null);
                  setFormOpen(true);
                }}
              >
                Add Platform
              </button>
              {hasHiddenDefaults && (
                <button
                  type="button"
                  className="btn-secondary btn-pill"
                  onClick={restoreDefaultPlatforms}
                >
                  Restore Defaults
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="plat-ref-grid">
          {providers.map((provider, idx) => {
            const isLast = provider.id === lastId;
            const waveColor = isLast
              ? '#00D4F5'
              : WAVE_ACCENTS[idx % WAVE_ACCENTS.length];

            return (
              <article
                key={provider.id}
                className={`plat-ref-card ${isLast ? 'is-last-visited' : ''}`}
                style={{ '--card-wave': waveColor } as React.CSSProperties}
              >
                <div
                  className="plat-ref-main"
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${provider.name}`}
                  onClick={() => handleLaunch(provider)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleLaunch(provider);
                    }
                  }}
                >
                  <div className="plat-ref-top">
                    <div className="plat-ref-identity">
                      <ProviderBadgeIcon provider={provider} size={52} />
                      <div className="plat-ref-titles">
                        <h2 className="plat-ref-name">{provider.name}</h2>
                        <p className="plat-ref-host">{getHostname(provider.url)}</p>
                      </div>
                    </div>

                    <span className="plat-ref-ext" aria-hidden="true">
                      <ExternalLinkIcon size={16} />
                    </span>
                  </div>

                  <div className="plat-ref-bottom">
                    <div>
                      {isLast && (
                        <span className="plat-last-visited-pill">
                          <ClockIcon size={12} />
                          <span>Last Visited</span>
                        </span>
                      )}
                    </div>

                    <div
                      className="plat-ref-actions"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="plat-action-btn"
                        aria-label={`Edit ${provider.name}`}
                        onClick={() => {
                          setEditingPlatform(provider);
                          setFormOpen(true);
                        }}
                      >
                        <EditIcon size={15} />
                      </button>
                      <button
                        type="button"
                        className="plat-action-btn is-danger"
                        aria-label={`Delete ${provider.name}`}
                        onClick={() => setConfirmRemoveTarget(provider)}
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PlatformFormModal
        open={formOpen}
        editingPlatform={editingPlatform}
        onClose={() => {
          setFormOpen(false);
          setEditingPlatform(null);
        }}
      />

      <Modal
        open={Boolean(confirmRemoveTarget)}
        onClose={() => setConfirmRemoveTarget(null)}
        title={confirmRemoveTarget?.isDefault ? 'Hide Platform' : 'Delete Platform'}
        subtitle="Your lecture progress, backlog, and streak data will not be affected."
        maxWidth={420}
      >
        <p className="confirm-text">
          {confirmRemoveTarget?.isDefault
            ? `Remove ${confirmRemoveTarget.name} from your study platforms? You can restore defaults later.`
            : `Delete ${confirmRemoveTarget?.name} from your study platforms?`}
        </p>
        <div className="modal-footer-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setConfirmRemoveTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={handleConfirmRemove}
          >
            {confirmRemoveTarget?.isDefault ? 'Remove Platform' : 'Delete Platform'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
