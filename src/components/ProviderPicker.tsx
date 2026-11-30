import React from 'react';
import { formatShortDate, formatTime12h } from '../lib/date';
import { getOrderedProviders } from '../lib/engine';
import { getHostname } from '../lib/platforms';
import { useStudyOS } from '../state/StudyOSContext';
import type { LectureInstance, StudyPlatform } from '../types/studyos';
import { ExternalLinkIcon, ProviderBadgeIcon, WifiOffIcon } from './Icons';
import { Modal } from './Modal';

interface ProviderPickerProps {
  lecture: LectureInstance | null;
  onClose: () => void;
}

export const ProviderPicker: React.FC<ProviderPickerProps> = ({ lecture, onClose }) => {
  const { state, isOnline, launchProvider, announceStatus } = useStudyOS();
  const providers = getOrderedProviders(state);
  const lastId = state.providerVisits.lastVisitedProviderId;

  const handleSelect = (provider: StudyPlatform) => {
    if (!isOnline) {
      announceStatus(
        `${provider.name} requires an internet connection. Local tracking still works offline.`,
      );
    }
    launchProvider(provider.id, provider.url);
    onClose();
  };

  return (
    <Modal
      open={Boolean(lecture)}
      onClose={onClose}
      title={lecture ? `Watch ${lecture.subject}` : 'Choose study platform'}
      subtitle={
        lecture
          ? `Class ${formatShortDate(lecture.originalDate)} · ${formatTime12h(
              lecture.originalTime,
            )} · Mark complete manually after watching`
          : undefined
      }
      maxWidth={480}
    >
      {!isOnline && (
        <div className="inline-warning" role="status">
          <WifiOffIcon size={15} />
          <span>
            You are offline. External video sites require internet access, while completion tracking still works locally.
          </span>
        </div>
      )}

      <div className="picker-list">
        {providers.map((provider) => {
          const isLast = provider.id === lastId;
          return (
            <button
              key={provider.id}
              type="button"
              className={`picker-row ${isLast ? 'is-last-visited' : ''}`}
              onClick={() => handleSelect(provider)}
            >
              <div className="picker-row-left">
                <ProviderBadgeIcon provider={provider} size={34} />
                <div className="picker-row-text">
                  <span className="picker-provider-name">{provider.name}</span>
                  <span className="picker-provider-host">{getHostname(provider.url)}</span>
                </div>
                {isLast && <span className="last-visited-tag">Last Visited</span>}
              </div>
              <ExternalLinkIcon size={16} className="provider-ext-icon" />
            </button>
          );
        })}
      </div>
    </Modal>
  );
};
