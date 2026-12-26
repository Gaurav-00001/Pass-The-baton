import React from 'react';

interface BatonMarkProps {
  size?: number;
  pulse?: boolean;
}

export const BatonMark: React.FC<BatonMarkProps> = ({ size = 40, pulse = false }) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl border border-[#B7FF00]/25 bg-[#121B13] ${
        pulse ? 'baton-pulse' : ''
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M7.5 24.5L24.5 7.5"
          stroke="#B7FF00"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="2.75" fill="#B7FF00" fillOpacity="0.4" />
        <circle cx="8" cy="8" r="2.75" fill="#F4F7F2" fillOpacity="0.28" />
      </svg>
    </div>
  );
};
