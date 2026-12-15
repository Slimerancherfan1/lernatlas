import React from 'react';
import { HeaderCrestId } from '../types/learning';

interface HeaderCrestBadgeProps {
  crestId: HeaderCrestId;
  size?: 'sm' | 'md';
  className?: string;
}

export const HeaderCrestBadge: React.FC<HeaderCrestBadgeProps> = ({
  crestId,
  size = 'sm',
  className = '',
}) => {
  const dim = size === 'md' ? 'h-8 w-8' : 'h-6 w-6';

  return (
    <svg
      viewBox="0 0 36 36"
      className={`${dim} shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {crestId === 'iron_shield' ? (
        <g>
          <path
            d="M18 3 L30 8 L28 21 C26.5 27.5 22 31.5 18 33 C14 31.5 9.5 27.5 8 21 L6 8 Z"
            fill="#1e293b"
            stroke="#fbbf24"
            strokeWidth="2.2"
          />
          <path d="M18 8 L18 27 M11 16 L25 16" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="16" r="2.4" fill="#f59e0b" />
        </g>
      ) : crestId === 'owl_quill' ? (
        <g>
          <circle cx="18" cy="18" r="15" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="1.8" />
          <path
            d="M11 26 C13 18, 19 11, 26 9 C24 16, 19 22, 13 24 Z"
            fill="#fde68a"
            stroke="#f59e0b"
            strokeWidth="1.2"
          />
          <line x1="10" y1="27" x2="22" y2="14" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill="#38bdf8" />
        </g>
      ) : crestId === 'crimson_blades' ? (
        <g>
          <path
            d="M18 3 L31 10 L28 24 L18 33 L8 24 L5 10 Z"
            fill="#4c0519"
            stroke="#fbbf24"
            strokeWidth="2"
          />
          <line x1="11" y1="24" x2="25" y2="10" stroke="#fda4af" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="25" y1="24" x2="11" y2="10" stroke="#fda4af" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18" cy="17" r="3" fill="#fbbf24" />
        </g>
      ) : crestId === 'dragon_crown' ? (
        <g>
          <path
            d="M18 5 L30 11 L27 24 L18 33 L9 24 L6 11 Z"
            fill="#1c1917"
            stroke="#fbbf24"
            strokeWidth="2.2"
          />
          <path
            d="M10 15 L13 9 L18 13 L23 9 L26 15 L24 20 L12 20 Z"
            fill="#fbbf24"
            stroke="#fef08a"
            strokeWidth="1"
          />
          <path d="M18 22 L22 26 L18 30 L14 26 Z" fill="#f43f5e" />
        </g>
      ) : (
        <g>
          <circle cx="18" cy="18" r="14" fill="#18121f" stroke="#d97706" strokeWidth="1.6" strokeOpacity="0.7" />
          <path d="M18 9 L25 18 L18 27 L11 18 Z" fill="#fbbf24" opacity="0.88" />
          <circle cx="18" cy="18" r="2.6" fill="#fef9c3" />
        </g>
      )}
    </svg>
  );
};
