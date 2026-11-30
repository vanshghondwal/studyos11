import React from 'react';
import { format12PartsToTime24, parseTime24To12Parts } from '../lib/date';

interface TimePicker12hProps {
  id: string;
  value: string; // HH:mm 24-hour internal format
  onChange: (nextTime24: string) => void;
  ariaLabel?: string;
}

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const STANDARD_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export const TimePicker12h: React.FC<TimePicker12hProps> = ({
  id,
  value,
  onChange,
  ariaLabel = 'Start time',
}) => {
  const { hour12, minute, period } = parseTime24To12Parts(value);
  const minuteOptions = STANDARD_MINUTES.includes(minute)
    ? STANDARD_MINUTES
    : [...STANDARD_MINUTES, minute].sort((a, b) => a - b);

  return (
    <div className="time-picker-12h" role="group" aria-label={ariaLabel}>
      <select
        id={id}
        className="time-select tabular"
        value={hour12}
        aria-label="Hour"
        onChange={(e) =>
          onChange(format12PartsToTime24(Number(e.target.value), minute, period))
        }
      >
        {HOURS_12.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="time-colon" aria-hidden="true">
        :
      </span>
      <select
        className="time-select tabular"
        value={minute}
        aria-label="Minute"
        onChange={(e) =>
          onChange(format12PartsToTime24(hour12, Number(e.target.value), period))
        }
      >
        {minuteOptions.map((m) => (
          <option key={m} value={m}>
            {String(m).padStart(2, '0')}
          </option>
        ))}
      </select>
      <select
        className="time-select time-period"
        value={period}
        aria-label="AM or PM"
        onChange={(e) =>
          onChange(
            format12PartsToTime24(hour12, minute, e.target.value as 'AM' | 'PM'),
          )
        }
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
};
