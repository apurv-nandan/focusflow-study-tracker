import React from 'react';

interface BlueLockEmblemProps {
  size?: number;
  className?: string;
}

export const BlueLockEmblem: React.FC<BlueLockEmblemProps> = React.memo(
  ({ size = 40, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_0_12px_rgba(0,102,255,0.45)] ${className}`}
    >
      <defs>
        <linearGradient
          id="blCrestBg"
          x1="0"
          y1="0"
          x2="128"
          y2="128"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#050B1C" />
          <stop offset="100%" stopColor="#0B1F54" />
        </linearGradient>
        <linearGradient
          id="blCrestStroke"
          x1="20"
          y1="18"
          x2="108"
          y2="110"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#00E5FF" />
          <stop offset="55%" stopColor="#0066FF" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="30" fill="url(#blCrestBg)" />
      <rect
        x="3"
        y="3"
        width="122"
        height="122"
        rx="28"
        stroke="url(#blCrestStroke)"
        strokeOpacity="0.55"
        strokeWidth="3"
      />
      <polygon
        points="64,18 106,48 90,98 38,98 22,48"
        stroke="url(#blCrestStroke)"
        strokeWidth="6.5"
        strokeLinejoin="round"
        fill="#0066FF"
        fillOpacity="0.16"
      />
      <polygon
        points="64,34 89,52 79,83 49,83 39,52"
        stroke="#00E5FF"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeOpacity="0.88"
      />
      <circle cx="64" cy="61" r="8" fill="#00E5FF" />
      <path d="M64 69 L59.5 81 H68.5 Z" fill="#FFFFFF" />
    </svg>
  )
);

BlueLockEmblem.displayName = 'BlueLockEmblem';
