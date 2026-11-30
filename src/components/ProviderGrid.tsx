import React from 'react';
import { getOrderedProviders } from '../lib/engine';
import { useStudyOS } from '../state/StudyOSContext';
import type { StudyPlatform } from '../types/studyos';
import { LayersIcon, WifiOffIcon } from './Icons';
import { ProviderCard } from './ProviderCard';

interface ProviderGridProps {
  onOpenPlatformsRoute?: () => void;
  onOpenAddPlatform?: () => void;
  showHeaderAction?: boolean;
}

export const ProviderGrid: React.FC<ProviderGridProps> = ({
  onOpenPlatformsRoute,
  onOpenAddPlatform,
  showHeaderAction = true,
}) => {
  const { state, isOnline, launchProvider, announceStatus } = useStudyOS();
  const providers = getOrderedProviders(state).slice(0, 6);
  const lastId = state.providerVisits.lastVisitedProviderId;

  const handleLaunch = (provider: StudyPlatform) => {
    if (!isOnline) {
      announceStatus(
        `${provider.name} requires an internet connection. Local tracking still works offline.`,
      );
    }
    launchProvider(provider.id, provider.url);
  };

  return (
    <section className="panel providers-panel" aria-label="Study platforms">
      <div className="panel-header-row">
        <div className="panel-title-group">
          <LayersIcon size={18} className="icon-muted" />
          <h2 className="panel-title">Study Platforms</h2>
        </div>
        {showHeaderAction && (
          <div className="provider-header-actions">
            {onOpenAddPlatform && (
              <button
                type="button"
                className="text-btn"
                onClick={onOpenAddPlatform}
              >
                + Add
              </button>
            )}
            {onOpenPlatformsRoute && (
              <button
                type="button"
                className="text-btn"
                onClick={onOpenPlatformsRoute}
              >
                View All
              </button>
            )}
          </div>
        )}
      </div>

      {!isOnline && (
        <div className="inline-warning" role="status">
          <WifiOffIcon size={15} />
          <span>You are offline. External platforms require internet access.</span>
        </div>
      )}

      {providers.length === 0 ? (
        <div className="empty-state-box">
          <p className="empty-state-title">No study platforms configured.</p>
          <p className="empty-state-desc">Open Study Platforms to add or restore providers.</p>
        </div>
      ) : (
        <div className="providers-grid">
          {providers.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              isLastVisited={provider.id === lastId}
              isOnline={isOnline}
              onLaunch={handleLaunch}
            />
          ))}
        </div>
      )}
    </section>
  );
};
