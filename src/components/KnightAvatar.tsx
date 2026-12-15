import React, { useId } from 'react';
import { EquippedKnightGear, HeroClassId } from '../types/learning';

interface KnightAvatarProps {
  equippedGear: EquippedKnightGear;
  heroClass?: HeroClassId | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'campfire';
  pose?: 'idle' | 'campfire';
  showAura?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<KnightAvatarProps['size']>, string> = {
  xs: 'h-9 w-9',
  sm: 'h-16 w-16',
  md: 'h-28 w-28',
  lg: 'h-48 w-48',
  campfire: 'h-44 w-44 sm:h-52 sm:w-52',
};

function getEyeColor(heroClass?: HeroClassId | null): string {
  if (heroClass === 'fighter') return '#fb7185';
  if (heroClass === 'architect') return '#38bdf8';
  if (heroClass === 'chronicler') return '#34d399';
  return '#fbbf24';
}

export const KnightAvatar: React.FC<KnightAvatarProps> = ({
  equippedGear,
  heroClass = null,
  size = 'md',
  pose = 'idle',
  showAura = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const eyeColor = getEyeColor(heroClass);
  const { shield, sword, cape, lantern, boots } = equippedGear;

  const lanternPalette =
    lantern === 'lantern_wisdom'
      ? { glow: '#c084fc', core: '#f5d0fe', frame: '#fbbf24' }
      : lantern === 'lantern_soul'
      ? { glow: '#67e8f9', core: '#ecfeff', frame: '#cbd5e1' }
      : lantern === 'lantern_sunfire'
      ? { glow: '#fbbf24', core: '#fef9c3', frame: '#f59e0b' }
      : { glow: '#fb923c', core: '#ffedd5', frame: '#d97706' };

  const capePalette =
    cape === 'cape_crimson'
      ? { top: '#be123c', bottom: '#4c0519', trim: '#fbbf24', stars: false }
      : cape === 'cape_cartographer'
      ? { top: '#f59e0b', bottom: '#78350f', trim: '#fef08a', stars: false }
      : cape === 'cape_starlight'
      ? { top: '#1e1b4b', bottom: '#09090b', trim: '#fde68a', stars: true }
      : { top: '#334155', bottom: '#111827', trim: '#d97706', stars: false };

  return (
    <svg
      viewBox="0 0 180 180"
      className={`${SIZE_MAP[size]} select-none overflow-visible ${className}`}
      role="img"
      aria-label="Ritter-Avatar mit ausgerüstetem Schild, Schwert, Umhang und Laterne"
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={eyeColor} stopOpacity="0.28" />
          <stop offset="65%" stopColor="#be123c" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#09080c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-cape`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={capePalette.top} />
          <stop offset="100%" stopColor={capePalette.bottom} />
        </linearGradient>
        <radialGradient id={`${uid}-lantern`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={lanternPalette.core} stopOpacity="0.95" />
          <stop offset="45%" stopColor={lanternPalette.glow} stopOpacity="0.45" />
          <stop offset="100%" stopColor={lanternPalette.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-armor`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2e2836" />
          <stop offset="100%" stopColor="#141118" />
        </linearGradient>
        <linearGradient id={`${uid}-helm`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f4efe6" />
          <stop offset="65%" stopColor="#d6cfc2" />
          <stop offset="100%" stopColor="#9c9385" />
        </linearGradient>
      </defs>

      {/* Runic Aura */}
      {showAura && (
        <g>
          <circle cx="90" cy="92" r="76" fill={`url(#${uid}-aura)`} />
          <circle
            cx="90"
            cy="92"
            r="68"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1"
            strokeDasharray="6 8"
            opacity="0.32"
            className="animate-rune-spin"
          />
        </g>
      )}

      {/* Ground shadow */}
      <ellipse
        cx="90"
        cy={pose === 'campfire' ? 156 : 162}
        rx={pose === 'campfire' ? 50 : 42}
        ry="9"
        fill="#000000"
        opacity="0.42"
      />

      {/* ==================== UMHANG (CAPE) ==================== */}
      <g className={pose === 'idle' ? 'animate-cape-sway' : ''}>
        {pose === 'campfire' ? (
          <path
            d="M66 96 C54 114, 48 134, 52 152 L116 152 C114 132, 108 112, 102 96 Z"
            fill={`url(#${uid}-cape)`}
            stroke={capePalette.trim}
            strokeWidth="2"
          />
        ) : (
          <path
            d="M66 84 C52 110, 44 136, 48 156 L72 148 L90 157 L110 148 L132 155 C135 134, 126 108, 114 84 Z"
            fill={`url(#${uid}-cape)`}
            stroke={capePalette.trim}
            strokeWidth="2"
          />
        )}
        {capePalette.stars && (
          <g fill="#fef08a" opacity="0.9">
            <circle cx="64" cy="122" r="1.8" />
            <circle cx="116" cy="130" r="1.5" />
            <circle cx="76" cy="140" r="1.4" />
            <circle cx="105" cy="116" r="1.9" />
          </g>
        )}
      </g>

      {/* ==================== SCHWERT (SWORD) ==================== */}
      <g transform={pose === 'campfire' ? 'translate(132, 82) rotate(12)' : 'translate(130, 36) rotate(14)'}>
        {sword === 'sword_runeblade' ? (
          <g>
            <path d="M0 0 L7 16 L5 74 L-5 74 L-7 16 Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
            <line x1="0" y1="12" x2="0" y2="66" stroke="#d97706" strokeWidth="2.2" />
            <circle cx="0" cy="28" r="3" fill="#f43f5e" />
            <path d="M-14 74 L14 74 L10 80 L-10 80 Z" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.2" />
            <rect x="-3" y="80" width="6" height="15" rx="2" fill="#7c2d12" />
            <circle cx="0" cy="97" r="4.5" fill="#fbbf24" />
          </g>
        ) : sword === 'sword_crimson' ? (
          <g>
            <path d="M0 2 L8 18 L6 74 L-6 74 L-8 18 Z" fill="#e11d48" stroke="#fda4af" strokeWidth="1.4" />
            <line x1="0" y1="14" x2="0" y2="68" stroke="#4c0519" strokeWidth="2" />
            <rect x="-13" y="73" width="26" height="6" rx="2" fill="#f59e0b" />
            <rect x="-3" y="79" width="6" height="14" rx="2" fill="#1f1722" />
            <circle cx="0" cy="95" r="4" fill="#fbbf24" />
          </g>
        ) : sword === 'sword_quill' ? (
          <g>
            <path d="M0 0 L4 14 L3 74 L-3 74 L-4 14 Z" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M-11 73 Q0 82 11 73" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
            <rect x="-2.5" y="75" width="5" height="16" rx="2" fill="#1e293b" />
            <circle cx="0" cy="93" r="3.5" fill="#38bdf8" />
          </g>
        ) : (
          <g>
            <path d="M0 6 L5.5 20 L4.5 74 L-4.5 74 L-5.5 20 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.4" />
            <rect x="-11" y="74" width="22" height="5" rx="2" fill="#94a3b8" />
            <rect x="-2.8" y="79" width="5.6" height="14" rx="2" fill="#334155" />
            <circle cx="0" cy="95" r="3.5" fill="#cbd5e1" />
          </g>
        )}
      </g>

      {/* ==================== RITTER-KÖRPER & HELM ==================== */}
      <g transform={pose === 'campfire' ? 'translate(0, 12)' : ''}>
        {/* Torso */}
        <path
          d="M68 86 L112 86 L106 132 L74 132 Z"
          fill={`url(#${uid}-armor)`}
          stroke="#fbbf24"
          strokeWidth="1.6"
          strokeOpacity="0.6"
        />
        {/* Chest emblem */}
        <path d="M90 95 L96 104 L90 113 L84 104 Z" fill={eyeColor} opacity="0.85" />

        {/* Legs & Boots */}
        {pose === 'campfire' ? (
          <g fill="#1c1622" stroke="#475569" strokeWidth="1.3">
            <rect x="72" y="128" width="16" height="14" rx="6" />
            <rect x="92" y="128" width="16" height="14" rx="6" />
            {boots === 'boots_feather' && (
              <g fill="#fef3c7" stroke="#38bdf8" strokeWidth="1">
                <path d="M72 135 L63 130 L67 139 Z" />
                <path d="M108 135 L117 130 L113 139 Z" />
              </g>
            )}
            {boots === 'boots_dash' && (
              <g stroke="#f43f5e" strokeWidth="1.8" strokeLinecap="round">
                <line x1="74" y1="136" x2="86" y2="136" />
                <line x1="94" y1="136" x2="106" y2="136" />
              </g>
            )}
          </g>
        ) : (
          <g>
            <g fill="#1c1622" stroke="#475569" strokeWidth="1.3">
              <rect x="76" y="130" width="11" height="24" rx="4" />
              <rect x="93" y="130" width="11" height="24" rx="4" />
            </g>
            {boots === 'boots_feather' ? (
              <g>
                <rect x="75" y="143" width="13" height="12" rx="3" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="1.4" />
                <rect x="92" y="143" width="13" height="12" rx="3" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="1.4" />
                <path d="M75 147 L65 141 L69 151 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
                <path d="M105 147 L115 141 L111 151 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
              </g>
            ) : boots === 'boots_dash' ? (
              <g>
                <rect x="75" y="142" width="13" height="13" rx="3" fill="#18101c" stroke="#f43f5e" strokeWidth="1.6" />
                <rect x="92" y="142" width="13" height="13" rx="3" fill="#18101c" stroke="#f43f5e" strokeWidth="1.6" />
                <line x1="68" y1="148" x2="74" y2="148" stroke="#fb7185" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="106" y1="148" x2="112" y2="148" stroke="#fb7185" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            ) : boots === 'boots_strider' ? (
              <g>
                <rect x="75" y="144" width="13" height="11" rx="3" fill="#065f46" stroke="#fbbf24" strokeWidth="1.3" />
                <rect x="92" y="144" width="13" height="11" rx="3" fill="#065f46" stroke="#fbbf24" strokeWidth="1.3" />
              </g>
            ) : (
              <g>
                <rect x="75" y="145" width="13" height="10" rx="3" fill="#334155" stroke="#92400e" strokeWidth="1.2" />
                <rect x="92" y="145" width="13" height="10" rx="3" fill="#334155" stroke="#92400e" strokeWidth="1.2" />
              </g>
            )}
          </g>
        )}

        {/* Hollow-Knight inspired crested/horned Helm */}
        <g>
          {/* Horns */}
          <path
            d="M72 48 C62 32, 65 18, 76 14 C74 26, 77 36, 82 44 Z"
            fill={`url(#${uid}-helm)`}
            stroke="#57534e"
            strokeWidth="1.4"
          />
          <path
            d="M108 48 C118 32, 115 18, 104 14 C106 26, 103 36, 98 44 Z"
            fill={`url(#${uid}-helm)`}
            stroke="#57534e"
            strokeWidth="1.4"
          />
          {/* Helmet dome */}
          <path
            d="M64 60 C64 42, 116 42, 116 60 C116 78, 106 88, 90 88 C74 88, 64 78, 64 60 Z"
            fill={`url(#${uid}-helm)`}
            stroke="#57534e"
            strokeWidth="1.6"
          />
          {/* Dark visor */}
          <path
            d="M71 62 C71 54, 109 54, 109 62 C109 73, 101 80, 90 80 C79 80, 71 73, 71 62 Z"
            fill="#0c0a0f"
          />
          {/* Glowing Eyes */}
          <ellipse cx="82" cy="66" rx="3.4" ry="4.8" fill={eyeColor} />
          <ellipse cx="98" cy="66" rx="3.4" ry="4.8" fill={eyeColor} />
          <ellipse cx="82" cy="65" rx="1.4" ry="2.2" fill="#ffffff" opacity="0.8" />
          <ellipse cx="98" cy="65" rx="1.4" ry="2.2" fill="#ffffff" opacity="0.8" />
        </g>
      </g>

      {/* ==================== SCHILD (SHIELD) ==================== */}
      <g transform={pose === 'campfire' ? 'translate(38, 118) rotate(-14)' : 'translate(42, 92)'}>
        {shield === 'shield_radiant' ? (
          <g>
            <path
              d="M0 -24 L22 -14 L18 16 L0 30 L-18 16 L-22 -14 Z"
              fill="#1c1917"
              stroke="#fbbf24"
              strokeWidth="2.8"
            />
            <path d="M0 -14 L10 -4 L0 16 L-10 -4 Z" fill="#fbbf24" opacity="0.92" />
            <circle cx="0" cy="-2" r="4" fill="#fef9c3" />
          </g>
        ) : shield === 'shield_aegis' ? (
          <g>
            <path
              d="M0 -24 L21 -12 L16 14 L0 28 L-16 14 L-21 -12 Z"
              fill="#9f1239"
              stroke="#fbbf24"
              strokeWidth="2.4"
            />
            <path d="M0 -16 L0 20 M-12 -4 L12 -4" stroke="#fde68a" strokeWidth="2.2" />
          </g>
        ) : shield === 'shield_bulwark' ? (
          <g>
            <path
              d="M-19 -22 L19 -22 L17 12 L0 28 L-17 12 Z"
              fill="#334155"
              stroke="#94a3b8"
              strokeWidth="2.8"
            />
            <path d="M0 -15 L0 20" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="0" cy="0" r="5" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
          </g>
        ) : shield === 'shield_guardian' ? (
          <g>
            <path
              d="M-18 -18 L18 -18 L16 10 L0 25 L-16 10 Z"
              fill="#1e293b"
              stroke="#f59e0b"
              strokeWidth="2.4"
            />
            <path d="M0 -11 L0 15 M-10 0 L10 0" stroke="#fbbf24" strokeWidth="2.4" />
          </g>
        ) : (
          <g>
            <circle cx="0" cy="2" r="20" fill="#334155" stroke="#94a3b8" strokeWidth="2.6" />
            <circle cx="0" cy="2" r="7" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" />
          </g>
        )}
      </g>

      {/* ==================== LATERNE (LANTERN) ==================== */}
      <g
        transform={pose === 'campfire' ? 'translate(148, 128)' : 'translate(146, 118)'}
        className="animate-lantern-bob"
      >
        <circle cx="0" cy="0" r="24" fill={`url(#${uid}-lantern)`} />
        <path d="M-7 -10 L7 -10 L9 8 L-9 8 Z" fill="#18121c" stroke={lanternPalette.frame} strokeWidth="2" />
        <path d="M-5 -10 Q0 -17 5 -10" fill="none" stroke={lanternPalette.frame} strokeWidth="2" />
        <ellipse cx="0" cy="-1" rx="4.2" ry="5.5" fill={lanternPalette.glow} />
        <ellipse cx="0" cy="-1" rx="2" ry="3" fill={lanternPalette.core} />
        <line x1="-10" y1="8" x2="10" y2="8" stroke={lanternPalette.frame} strokeWidth="2.2" />
      </g>
    </svg>
  );
};
