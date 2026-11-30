import React from 'react';
import { getHostname } from '../lib/platforms';
import type { StudyPlatform } from '../types/studyos';
import { ExternalLinkIcon, ProviderBadgeIcon } from './Icons';

interface ProviderCardProps {
  provider: StudyPlatform;
  isLastVisited: boolean;
  isOnline: boolean;
  onLaunch: (provider: StudyPlatform) => void;
}

export const ProviderCard: React.FC<ProviderCardProps> = ({
  provider,
  isLastVisited,
  isOnline,
  onLaunch,
}) => {
  return (
    <button
      type="button"
      className={`provider-card ${isLastVisited ? 'is-last-visited' : ''}`}
      onClick={() => onLaunch(provider)}
      aria-label={`Open ${provider.name}${isLastVisited ? ' (Last Visited)' : ''}`}
    >
      <div className="provider-card-top">
        <ProviderBadgeIcon provider={provider} size={36} />
        <ExternalLinkIcon size={15} className="provider-ext-icon" />
      </div>
      <div className="provider-card-bottom">
        <span className="provider-name">{provider.name}</span>
        {isLastVisited ? (
          <span className="last-visited-tag">Last Visited</span>
        ) : (
          <span className="provider-host-mini">{getHostname(provider.url)}</span>
        )}
        {!isOnline && <span className="provider-offline-note">Needs internet</span>}
      </div>
    </button>
  );
};
