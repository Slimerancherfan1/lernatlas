import React from 'react';
import {
  Check,
  Coins,
  Compass,
  Lock,
  Rocket,
  Sparkles,
  Trees,
} from 'lucide-react';
import { computeActiveRpgBonuses, getDiscountedWorldCost } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { WORLD_ITEMS } from '../utils/workflow';

const ROADMAP_PHASES = [
  {
    phase: 'Phase 1 (Aktiv)',
    title: '2D-Lerninsel & Münz-Ausbau',
    desc: 'Verdiene Münzen durch echte Lernschritte, Mindmaps & Pendenzen und baue damit deine Insel (Lagerfeuer, Fuchsbau, Atelier, Bibliothek, Sternwarte, Leuchtturm) Stück für Stück aus.',
    active: true,
  },
  {
    phase: 'Phase 2 (Nächster Schritt)',
    title: 'Gefährten-Upgrades & Modul-Trophäen',
    desc: 'Freischaltbare Outfits & Dekorationen für Fynn & Ollie sowie eigene Modul-Banner pro bestandener Prüfung.',
    active: false,
  },
  {
    phase: 'Phase 3 (Ausbau)',
    title: 'Begehbare 2D-/Isometrie-Welt',
    desc: 'Mit Fynn direkt über die Insel laufen, Gebäude anklicken und Mindmaps oder Curveball-Arenen direkt in der Welt betreten.',
    active: false,
  },
  {
    phase: 'Phase 4 (Zukunft)',
    title: '3D-Adventure-Welt',
    desc: 'Echte 3D-Lernwelt (Three.js / React Three Fiber), in der jedes Modul eine begehbare Landschaft mit geheimen Lern-Schätzen ist.',
    active: false,
  },
];

export const MyWorld: React.FC = () => {
  const { state, unlockWorldItem } = useLearningStore();
  const coins = state.profile.coins ?? 0;
  const unlocked = state.profile.unlockedWorldItems ?? [];
  const rpg = computeActiveRpgBonuses(state.profile);

  const has = (id: string) => unlocked.includes(id);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#16233b] via-[#11192b] to-[#0b111e] p-5 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
            <Trees className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Phase 1 · Gamified Lern-Welt
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Deine Lern-Insel mit Fynn
            </h1>
            <p className="text-xs text-slate-300">
              Nur durch echte erledigte Aufgaben &amp; Lernschritte verdiente Münzen bauen deine eigene Welt auf.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5">
          <Coins className="h-5 w-5 text-amber-300" />
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">
              Verdiente Münzen
            </div>
            <div className="font-mono-code text-xl font-bold text-amber-200">{coins}</div>
          </div>
        </div>
      </div>

      {/* Stylized 2D Island Canvas */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-b from-[#0b1830] via-[#0e2240] to-[#0a1628] p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-200">
            <Compass className="h-4 w-4 text-amber-300" />
            <span>Ausbaustand: {unlocked.length} / {WORLD_ITEMS.length} Bauwerke</span>
          </span>
          <span className="text-[11px] text-slate-400">
            Fynn bewacht dein Basislager
          </span>
        </div>

        <svg viewBox="0 0 900 380" className="h-auto w-full rounded-2xl bg-[#091426]">
          <defs>
            <radialGradient id="skyGlow" cx="50%" cy="25%" r="60%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#091426" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f294a" />
              <stop offset="100%" stopColor="#08172c" />
            </linearGradient>
            <linearGradient id="islandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2e7d5b" />
              <stop offset="100%" stopColor="#1b4d3e" />
            </linearGradient>
          </defs>

          {/* Sky & Stars */}
          <rect width="900" height="380" fill="url(#skyGlow)" />
          <circle cx="110" cy="55" r="2" fill="#fde68a" opacity="0.7" />
          <circle cx="240" cy="38" r="1.5" fill="#bae6fd" opacity="0.6" />
          <circle cx="480" cy="45" r="2" fill="#fde68a" opacity="0.7" />
          <circle cx="710" cy="60" r="1.8" fill="#e2e8f0" opacity="0.6" />
          <circle cx="810" cy="42" r="2.2" fill="#fde68a" opacity="0.75" />

          {/* Ocean */}
          <rect x="0" y="245" width="900" height="135" fill="url(#oceanGrad)" />
          <path d="M40 310 Q140 300 240 310 T440 310 T640 310 T840 310" stroke="#38bdf8" strokeOpacity="0.2" strokeWidth="2" fill="none" />

          {/* Island Sand & Grass */}
          <ellipse cx="450" cy="272" rx="345" ry="62" fill="#d4a373" opacity="0.88" />
          <ellipse cx="450" cy="256" rx="315" ry="52" fill="url(#islandGrad)" />

          {/* Decorative Trees */}
          <g opacity="0.9">
            <rect x="190" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="194" cy="208" r="18" fill="#15803d" />
            <rect x="695" y="218" width="8" height="24" fill="#78350f" />
            <circle cx="699" cy="208" r="18" fill="#166534" />
          </g>

          {/* 1. Campfire */}
          {has('campfire') ? (
            <g transform="translate(360, 228)">
              <circle cx="18" cy="28" r="22" fill="#f97316" opacity="0.22" />
              <line x1="8" y1="32" x2="28" y2="25" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
              <line x1="8" y1="25" x2="28" y2="32" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
              <path d="M18 4 C26 14 25 25 18 27 C11 25 10 14 18 4 Z" fill="#fb923c" />
              <path d="M18 11 C22 17 21 24 18 25 C15 24 14 17 18 11 Z" fill="#fde047" />
              <text x="18" y="48" textAnchor="middle" fill="#fed7aa" fontSize="10" fontWeight="700">Lagerfeuer</text>
            </g>
          ) : (
            <g transform="translate(360, 232)" opacity="0.35">
              <circle cx="18" cy="22" r="14" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="18" y="44" textAnchor="middle" fill="#94a3b8" fontSize="9">Lagerfeuer</text>
            </g>
          )}

          {/* 2. Fox Den */}
          {has('fox_den') ? (
            <g transform="translate(235, 194)">
              <path d="M0 54 L36 18 L72 54 Z" fill="#b45309" />
              <rect x="10" y="34" width="52" height="22" rx="4" fill="#92400e" />
              <path d="M27 56 C27 42 45 42 45 56 Z" fill="#1e293b" />
              <text x="36" y="72" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">Fuchsbau</text>
            </g>
          ) : (
            <g transform="translate(245, 208)" opacity="0.35">
              <rect x="0" y="0" width="52" height="36" rx="8" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="26" y="50" textAnchor="middle" fill="#94a3b8" fontSize="9">Fuchsbau</text>
            </g>
          )}

          {/* 3. Mindmap Atelier */}
          {has('mindmap_tent') ? (
            <g transform="translate(495, 192)">
              <rect x="6" y="22" width="66" height="34" rx="4" fill="#0284c7" />
              <path d="M0 24 L39 0 L78 24 Z" fill="#38bdf8" />
              <rect x="24" y="30" width="30" height="18" rx="2" fill="#f8fafc" />
              <circle cx="32" cy="39" r="3" fill="#f59e0b" />
              <line x1="35" y1="39" x2="46" y2="35" stroke="#0284c7" strokeWidth="1.5" />
              <line x1="35" y1="39" x2="46" y2="43" stroke="#10b981" strokeWidth="1.5" />
              <text x="39" y="72" textAnchor="middle" fill="#bae6fd" fontSize="10" fontWeight="700">Mindmap-Atelier</text>
            </g>
          ) : (
            <g transform="translate(505, 208)" opacity="0.35">
              <rect x="0" y="0" width="58" height="36" rx="8" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="29" y="50" textAnchor="middle" fill="#94a3b8" fontSize="9">Atelier</text>
            </g>
          )}

          {/* 4. Script Library */}
          {has('script_library') ? (
            <g transform="translate(595, 182)">
              <rect x="4" y="22" width="68" height="40" rx="3" fill="#7c2d12" />
              <path d="M0 24 L38 4 L76 24 Z" fill="#d97706" />
              <rect x="14" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <rect x="46" y="32" width="16" height="20" fill="#fef3c7" rx="1" />
              <text x="38" y="76" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">Bibliothek</text>
            </g>
          ) : (
            <g transform="translate(605, 202)" opacity="0.35">
              <rect x="0" y="0" width="56" height="40" rx="8" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="28" y="54" textAnchor="middle" fill="#94a3b8" fontSize="9">Bibliothek</text>
            </g>
          )}

          {/* 5. Observatory */}
          {has('observatory') ? (
            <g transform="translate(390, 128)">
              <rect x="14" y="34" width="38" height="48" rx="4" fill="#475569" />
              <path d="M12 36 C12 14 54 14 54 36 Z" fill="#818cf8" />
              <line x1="42" y1="22" x2="66" y2="10" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
              <text x="33" y="96" textAnchor="middle" fill="#c7d2fe" fontSize="10" fontWeight="700">Sternwarte</text>
            </g>
          ) : (
            <g transform="translate(395, 150)" opacity="0.35">
              <circle cx="28" cy="24" r="22" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="28" y="58" textAnchor="middle" fill="#94a3b8" fontSize="9">Sternwarte</text>
            </g>
          )}

          {/* 6. Lighthouse */}
          {has('lighthouse') ? (
            <g transform="translate(132, 126)">
              <polygon points="32,8 60,4 60,28 32,20" fill="#fde047" opacity="0.28" />
              <path d="M18 112 L24 34 L38 34 L44 112 Z" fill="#f8fafc" />
              <rect x="21" y="56" width="20" height="14" fill="#ef4444" />
              <rect x="19" y="82" width="24" height="14" fill="#ef4444" />
              <rect x="22" y="20" width="18" height="14" rx="2" fill="#fde047" />
              <path d="M20 22 L31 10 L42 22 Z" fill="#ef4444" />
              <text x="31" y="128" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="700">Leuchtturm</text>
            </g>
          ) : (
            <g transform="translate(138, 175)" opacity="0.35">
              <rect x="10" y="0" width="28" height="62" rx="6" stroke="#94a3b8" strokeDasharray="4 4" fill="none" />
              <text x="24" y="76" textAnchor="middle" fill="#94a3b8" fontSize="9">Leuchtturm</text>
            </g>
          )}

          {/* Fynn standing in camp */}
          <g transform="translate(422, 224)">
            <ellipse cx="22" cy="40" rx="14" ry="4" fill="#000000" opacity="0.25" />
            <g transform="scale(0.68)">
              <path d="M12 28 L14 8 L28 20 Z" fill="#f97316" />
              <path d="M15 24 L16 12 L25 20 Z" fill="#fed7aa" />
              <path d="M52 28 L50 8 L36 20 Z" fill="#f97316" />
              <path d="M49 24 L48 12 L39 20 Z" fill="#fed7aa" />
              <ellipse cx="32" cy="36" rx="22" ry="18" fill="#fb923c" />
              <path d="M11 37 C16 34 24 38 32 52 C40 38 48 34 53 37 C49 48 41 55 32 55 C23 55 15 48 11 37 Z" fill="#fff7ed" />
              <circle cx="23" cy="33" r="3" fill="#0f172a" />
              <circle cx="41" cy="33" r="3" fill="#0f172a" />
              <ellipse cx="32" cy="45" rx="3.2" ry="2.2" fill="#1e293b" />
            </g>
          </g>
        </svg>
      </div>

      {/* World Upgrade Shop */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-100">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <span>Bauwerke für deine Lern-Insel</span>
          </h2>
          <span className="text-xs text-slate-400">
            Schalte Stück für Stück neue Orte frei
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORLD_ITEMS.map((item) => {
            const isUnlocked = has(item.id);
            const finalCost = getDiscountedWorldCost(item.cost, rpg.worldDiscountPct);
            const canAfford = coins >= finalCost;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isUnlocked
                    ? 'border-emerald-400/50 bg-emerald-950/20'
                    : canAfford
                    ? 'border-amber-400/50 bg-[#141f35]'
                    : 'border-slate-800 bg-[#101728] opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {item.badge}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-code text-xs font-bold text-amber-200">
                      <Coins className="h-3.5 w-3.5 text-amber-300" />
                      {rpg.worldDiscountPct > 0 && finalCost < item.cost ? (
                        <>
                          <span className="text-slate-500 line-through">{item.cost}</span>
                          <span className="text-emerald-300">{finalCost}</span>
                        </>
                      ) : (
                        item.cost
                      )}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-white">{item.name}</h3>
                  <p className="mt-0.5 text-xs font-medium text-emerald-300">{item.tagline}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.description}</p>
                </div>

                <div className="mt-4">
                  {isUnlocked ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200">
                      <Check className="h-4 w-4" />
                      <span>Auf deiner Insel gebaut</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => unlockWorldItem(item.id)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-md hover:brightness-110'
                          : 'cursor-not-allowed border border-slate-700 bg-slate-800/70 text-slate-400'
                      }`}
                    >
                      {canAfford ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Bauen ({finalCost} Münzen)</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Noch {finalCost - coins} Münzen</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zukunfts-Roadmap: Phasen 1-4 */}
      <div className="rounded-2xl border border-sky-500/25 bg-[#121a2d] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-sky-400" />
          <h2 className="font-display text-lg font-bold text-sky-100">
            Ausbau-Phasen deiner Lern-Welt (Zukunfts-Plan)
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {ROADMAP_PHASES.map((p) => (
            <div
              key={p.phase}
              className={`rounded-xl border p-3.5 ${
                p.active
                  ? 'border-emerald-400/45 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-900/60'
              }`}
            >
              <div
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  p.active ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                {p.phase}
              </div>
              <div className="mt-1 text-sm font-bold text-white">{p.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
