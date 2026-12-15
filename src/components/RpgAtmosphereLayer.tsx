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

  const isGold = themeMode === 'gold';

  return (
    <div
      aria-hidden="true"
      className="rpg-atmosphere-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle top atelier vignette */}
      <div
        className="absolute inset-x-0 top-0 h-56 opacity-70"
        style={{
          background: isGold
            ? 'radial-gradient(ellipse 75% 100% at 50% 0%, rgba(245, 158, 11, 0.11), transparent 72%)'
            : 'radial-gradient(ellipse 75% 100% at 50% 0%, rgba(190, 18, 60, 0.13), transparent 72%)',
        }}
      />

      {/* Rising ember motes */}
      {EMBER_SPECS.map((spec, idx) => (
        <span
          key={idx}
          className="animate-ember-rise absolute -bottom-3 rounded-full"
          style={{
            left: spec.left,
            width: `${spec.size}px`,
            height: `${spec.size}px`,
            animationDelay: spec.delay,
            animationDuration: spec.duration,
            backgroundColor:
              idx % 3 === 0 && !isGold
                ? 'rgba(244, 63, 94, 0.72)'
                : 'rgba(251, 191, 36, 0.68)',
            boxShadow:
              idx % 3 === 0 && !isGold
                ? '0 0 8px rgba(244, 63, 94, 0.65)'
                : '0 0 8px rgba(251, 191, 36, 0.65)',
          }}
        />
      ))}
    </div>
  );
};
