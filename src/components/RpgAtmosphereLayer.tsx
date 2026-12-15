import React from 'react';
import { useLearningStore } from '../store/useLearningStore';

const EMBER_SPECS = [
  { left: '7%', delay: '0s', duration: '11s', size: 3 },
  { left: '16%', delay: '2.4s', duration: '13s', size: 2.5 },
  { left: '28%', delay: '5.1s', duration: '10.5s', size: 3.5 },
  { left: '39%', delay: '1.2s', duration: '14s', size: 2 },
  { left: '51%', delay: '3.8s', duration: '12s', size: 3 },
  { left: '63%', delay: '6.5s', duration: '11.5s', size: 2.5 },
  { left: '74%', delay: '0.8s', duration: '13.5s', size: 3 },
  { left: '84%', delay: '4.3s', duration: '10.8s', size: 2.5 },
  { left: '92%', delay: '2.9s', duration: '12.8s', size: 3 },
  { left: '22%', delay: '7.2s', duration: '15s', size: 2 },
  { left: '58%', delay: '8.1s', duration: '13.2s', size: 2.5 },
  { left: '79%', delay: '6.0s', duration: '14.4s', size: 2 },
];

export const RpgAtmosphereLayer: React.FC = () => {
  const { themeMode } = useLearningStore();
  if (themeMode === 'light') return null;

  const palette =
    themeMode === 'gold'
      ? {
          vignette: 'rgba(245, 158, 11, 0.11)',
          primary: 'rgba(251, 191, 36, 0.68)',
          secondary: 'rgba(253, 230, 138, 0.62)',
        }
      : themeMode === 'hollow'
      ? {
          vignette: 'rgba(6, 182, 212, 0.14)',
          primary: 'rgba(103, 232, 249, 0.70)',
          secondary: 'rgba(186, 230, 253, 0.60)',
        }
      : themeMode === 'emerald'
      ? {
          vignette: 'rgba(16, 185, 129, 0.13)',
          primary: 'rgba(52, 211, 153, 0.68)',
          secondary: 'rgba(251, 191, 36, 0.62)',
        }
      : themeMode === 'astral'
      ? {
          vignette: 'rgba(168, 85, 247, 0.15)',
          primary: 'rgba(192, 132, 252, 0.72)',
          secondary: 'rgba(251, 191, 36, 0.65)',
        }
      : {
          vignette: 'rgba(190, 18, 60, 0.13)',
          primary: 'rgba(244, 63, 94, 0.72)',
          secondary: 'rgba(251, 191, 36, 0.68)',
        };

  return (
    <div
      aria-hidden="true"
      className="rpg-atmosphere-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle top atelier vignette */}
      <div
        className="absolute inset-x-0 top-0 h-56 opacity-70"
        style={{
          background: `radial-gradient(ellipse 75% 100% at 50% 0%, ${palette.vignette}, transparent 72%)`,
        }}
      />

      {/* Rising ember / wisp motes */}
      {EMBER_SPECS.map((spec, idx) => {
        const color = idx % 3 === 0 ? palette.primary : palette.secondary;
        return (
          <span
            key={idx}
            className="animate-ember-rise absolute -bottom-3 rounded-full"
            style={{
              left: spec.left,
              width: `${spec.size}px`,
              height: `${spec.size}px`,
              animationDelay: spec.delay,
              animationDuration: spec.duration,
              backgroundColor: color,
              boxShadow: `0 0 8px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
};
