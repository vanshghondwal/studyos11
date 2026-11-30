import React, { useState } from 'react';
import { getAutoFaviconUrl } from '../lib/platforms';
import type { StudyPlatform } from '../types/studyos';

interface IconProps {
  size?: number;
  className?: string;
}

export const StudyOSLogoIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 3L21 7.5L12 12L3 7.5L12 3Z" fill="#4BA8F5" />
    <path
      d="M3 12L12 16.5L21 12"
      stroke="#F2F5FA"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3 16.5L12 21L21 16.5"
      stroke="#A1AEC2"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HomeIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

export const VideoListIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M10 9l5 3-5 3V9z" />
  </svg>
);

export const ProgressIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M4 20V14M10 20V8M16 20V11M22 20V4" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 12l10 5 10-5" />
    <path d="M2 17l10 5 10-5" />
  </svg>
);

export const FlameIcon: React.FC<{ active?: boolean; size?: number; className?: string }> = ({
  active = true,
  size = 22,
  className,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M12.5 2C12.1 5.2 9.8 7 8.5 8.8C6.9 10.8 5.8 12.6 5.8 15.1a6.2 6.2 0 0 0 12.4 0c0-3-1.8-5.7-3.6-7.6-.6-.6-.9-1.5-1.1-2.7-.1-.9-.5-2-1-2.8z"
      fill={active ? '#FFAD42' : '#242E3E'}
    />
    <path
      d="M12.2 8.8c-.3 1.4-1.3 2.4-2 3.3-.7.9-1.2 1.8-1.2 3a3 3 0 0 0 6 0c0-1.4-.8-2.6-1.6-3.5-.4-.5-.8-1.3-1.2-2.8z"
      fill={active ? '#FFD166' : '#1B2331'}
    />
    <path
      d="M12 12.5c-.7.9-1.4 1.7-1.4 2.8a1.4 1.4 0 1 0 2.8 0c0-1.1-.7-1.9-1.4-2.8z"
      fill={active ? '#FFF3C4' : '#121823'}
    />
  </svg>
);

export const EmptyVisualIcon: React.FC<IconProps> = ({ size = 36, className }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
    <rect x="6" y="8" width="28" height="24" rx="6" fill="#121925" stroke="#202B3C" strokeWidth="1.5" />
    <path d="M13 17h14M13 23h9" stroke="#68768C" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="30" cy="11" r="3" fill="#439CFF" fillOpacity="0.45" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M8 5.5v13l10-6.5-10-6.5z" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M5 13l4 4L19 7" />
  </svg>
);

export const ExternalLinkIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);

export const EditIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M9 18l6-6-6-6" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
  </svg>
);

export const WifiOffIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M12 20h.01" />
  </svg>
);

export const GraduationCapIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M22 10L12 5 2 10l10 5 10-5z" />
    <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
  </svg>
);

export type SubjectAccentKey = 'blue' | 'emerald' | 'amber' | 'cyan' | 'neutral';

export function getSubjectAccent(subject: string): { key: SubjectAccentKey; color: string } {
  const s = subject.toLowerCase();
  if (s.includes('business') || s.includes('bst')) {
    return { key: 'blue', color: '#3B9EFF' };
  }
  if (s.includes('account')) {
    return { key: 'emerald', color: '#34C99A' };
  }
  if (s.includes('econ')) {
    return { key: 'amber', color: '#F5A524' };
  }
  if (s.includes('math')) {
    return { key: 'cyan', color: '#58D5FF' };
  }
  return { key: 'neutral', color: '#97A4B8' };
}

export const SubjectIcon: React.FC<{ subject: string; size?: number; className?: string }> = ({
  subject,
  size = 20,
  className,
}) => {
  const s = subject.toLowerCase();
  if (s.includes('business') || s.includes('bst')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M3 13h18" />
      </svg>
    );
  }
  if (s.includes('account')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2M8 18h8" />
      </svg>
    );
  }
  if (s.includes('econ')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <path d="M3 3v18h18" />
        <path d="M7 15l4-4 4 3 5-6" />
      </svg>
    );
  }
  if (s.includes('math')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
        <path d="M18 5H7l6 7-6 7h11" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
};

export const GlobeIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" />
  </svg>
);

export const MoreVerticalIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <circle cx="12" cy="5" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="12" cy="19" r="1.75" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const BellIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size = 15, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const CoffeeIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
    <path d="M6 2v2M10 2v2M14 2v2" />
  </svg>
);

export const TrophyWreathIcon: React.FC<IconProps> = ({ size = 64, className }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    <path d="M16 44c-5-6-6-16-2-24M13 38c-3-4-3-10 0-15M20 48c-3-2-5-5-6-8" stroke="#1E6FD9" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M48 44c5-6 6-16 2-24M51 38c3-4 3-10 0-15M44 48c3-2 5-5 6-8" stroke="#1E6FD9" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M23 18h18v11a9 9 0 0 1-18 0V18Z" fill="#00D4F5" />
    <path d="M23 21h-4a3 3 0 0 0 0 6h4M41 21h4a3 3 0 0 1 0 6h-4" stroke="#00D4F5" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M32 38v7M26 45h12" stroke="#2196FF" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const ProviderBadgeIcon: React.FC<{ provider: Pick<StudyPlatform, 'name' | 'url' | 'icon'>; size?: number }> = ({
  provider,
  size = 36,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const src = provider.icon || getAutoFaviconUrl(provider.url);

  React.useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Reset error state if icon source or connectivity changes
  React.useEffect(() => {
    setImgFailed(false);
  }, [src, isOnline]);

  const canLoadRemote = isOnline || (src ? src.startsWith('data:') : false);

  return (
    <span
      className="provider-icon-box"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src && canLoadRemote && !imgFailed ? (
        <img
          src={src}
          alt=""
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.62)}
          className="provider-favicon-img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <GlobeIcon size={Math.round(size * 0.56)} className="icon-muted" />
      )}
    </span>
  );
};
