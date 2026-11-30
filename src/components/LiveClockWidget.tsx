import React, { useEffect, useState } from 'react';

interface IstClockParts {
  hours12: number;
  hours24: number;
  minutes: number;
  seconds: number;
  period: 'AM' | 'PM';
  weekdayShort: string;
  dayNum: string;
}

function getIstClockParts(now: Date): IstClockParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const rawHour = Number(pick('hour')) % 24;
  const minutes = Number(pick('minute')) || 0;
  const seconds = Number(pick('second')) || 0;
  const period: 'AM' | 'PM' = rawHour >= 12 ? 'PM' : 'AM';
  const hours12 = rawHour % 12 === 0 ? 12 : rawHour % 12;

  return {
    hours12,
    hours24: rawHour,
    minutes,
    seconds,
    period,
    weekdayShort: pick('weekday').toUpperCase(),
    dayNum: pick('day'),
  };
}

export const DigitalClockPill: React.FC = () => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { hours12, minutes, seconds, period } = getIstClockParts(now);
  const digitalTime = `${hours12}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${period}`;

  return (
    <div className="hero-digital-clock tabular" aria-label={`Current time ${digitalTime}`}>
      <span>{digitalTime}</span>
    </div>
  );
};

export const LiveClockWidget: React.FC = () => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { hours12, minutes, seconds, period, weekdayShort, dayNum } = getIstClockParts(now);

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours12 % 12) * 30 + minutes * 0.5;

  const digitalTime = `${hours12}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${period}`;

  return (
    <div className="hero-clock-wrap" aria-label={`Analog clock ${digitalTime}`}>
      <div className="hero-analog-clock">
        <svg viewBox="0 0 180 180" className="hero-clock-svg" aria-hidden="true">
          <defs>
            <radialGradient id="clockDialBg" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#0C254B" />
              <stop offset="70%" stopColor="#071630" />
              <stop offset="100%" stopColor="#040D1E" />
            </radialGradient>
            <linearGradient id="clockOuterRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4FF0FF" />
              <stop offset="50%" stopColor="#13E1FF" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>

          {/* Outer glowing bezel */}
          <circle
            cx="90"
            cy="90"
            r="84"
            fill="url(#clockDialBg)"
            stroke="url(#clockOuterRing)"
            strokeWidth="3.2"
          />
          <circle
            cx="90"
            cy="90"
            r="79"
            fill="none"
            stroke="rgba(19, 225, 255, 0.14)"
            strokeWidth="1"
          />

          {/* 60 tick marks */}
          {Array.from({ length: 60 }, (_, idx) => {
            const isHour = idx % 5 === 0;
            const angle = idx * 6;
            return (
              <line
                key={idx}
                x1="90"
                y1={isHour ? '13' : '14'}
                x2="90"
                y2={isHour ? '23' : '19'}
                stroke={isHour ? '#13E1FF' : 'rgba(173, 192, 216, 0.34)'}
                strokeWidth={isHour ? '2.4' : '1.1'}
                strokeLinecap="round"
                transform={`rotate(${angle} 90 90)`}
              />
            );
          })}

          {/* Weekday pill at 6 o'clock */}
          <rect
            x="69"
            y="120"
            width="42"
            height="17"
            rx="5"
            fill="rgba(4, 13, 30, 0.85)"
            stroke="rgba(19, 225, 255, 0.45)"
            strokeWidth="1"
          />
          <text
            x="90"
            y="132"
            textAnchor="middle"
            fill="#67E8F9"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="0.8"
          >
            {weekdayShort}
          </text>

          {/* Date pill at 3 o'clock */}
          <rect
            x="126"
            y="81.5"
            width="24"
            height="17"
            rx="4.5"
            fill="rgba(4, 13, 30, 0.85)"
            stroke="rgba(19, 225, 255, 0.45)"
            strokeWidth="1"
          />
          <text
            x="138"
            y="93.5"
            textAnchor="middle"
            fill="#F5F7FC"
            fontSize="10"
            fontWeight="700"
          >
            {dayNum}
          </text>

          {/* Hour hand */}
          <line
            x1="90"
            y1="96"
            x2="90"
            y2="49"
            stroke="#13E1FF"
            strokeWidth="4.4"
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 90 90)`}
          />

          {/* Minute hand */}
          <line
            x1="90"
            y1="98"
            x2="90"
            y2="33"
            stroke="#EAE4D3"
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${minuteAngle} 90 90)`}
          />

          {/* Second hand */}
          <line
            x1="90"
            y1="104"
            x2="90"
            y2="27"
            stroke="#FF6B4A"
            strokeWidth="1.6"
            strokeLinecap="round"
            transform={`rotate(${secondAngle} 90 90)`}
          />

          {/* Center cap */}
          <circle cx="90" cy="90" r="4.8" fill="#FF6B4A" />
          <circle cx="90" cy="90" r="2" fill="#040D1E" />
        </svg>
      </div>
    </div>
  );
};
