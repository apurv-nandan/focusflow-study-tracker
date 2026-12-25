import React, { useEffect, useState } from 'react';

interface NumberInputProps {
  value: number;
  min: number;
  max: number;
  onChangeValue: (value: number) => void;
  ariaLabel?: string;
  className?: string;
}

export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  min,
  max,
  onChangeValue,
  ariaLabel,
  className = 'apple-input',
}) => {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitValue = (rawText: string) => {
    const parsed = Number(rawText);
    const clamped =
      Number.isFinite(parsed) && rawText.trim() !== ''
        ? Math.min(max, Math.max(min, Math.round(parsed)))
        : value;
    setDraft(String(clamped));
    if (clamped !== value) {
      onChangeValue(clamped);
    }
  };

  return (
    <input
      type="number"
      min={min}
      max={max}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (next.trim() === '') return;
        const num = Number(next);
        if (Number.isFinite(num) && num >= min && num <= max) {
          onChangeValue(Math.round(num));
        }
      }}
      onBlur={() => commitValue(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitValue(draft);
        }
      }}
      className={className}
    />
  );
};
