import React, { useMemo, useState } from 'react';
import { Check, Flame, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import {
  countUnlockedKnightGear,
  getKnightGearForSlot,
  getKnightGearItem,
  isKnightGearUnlocked,
  KNIGHT_GEAR_SLOTS,
  KnightGearRarity,
  resolveEquippedKnightGear,
} from '../data/knightGear';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { KnightGearSlot } from '../types/learning';
import { getLevelInfo } from '../utils/spacedRepetition';
import { KnightAvatar } from './KnightAvatar';

interface KnightArmoryPanelProps {
  onOpenCampfire?: () => void;
}

const RARITY_BADGE: Record<KnightGearRarity, { label: string; cls: string }> = {
  common: {
    label: 'Gewöhnlich',
    cls: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
  },
  rare: {
    label: 'Selten',
    cls: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
  },
  epic: {
    label: 'Episch',
    cls: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
  },
  legendary: {
    label: 'Legendär',
    cls: 'border-amber-400/60 bg-amber-500/20 text-amber-200',
  },
};

export const KnightArmoryPanel: React.FC<KnightArmoryPanelProps> = ({ onOpenCampfire }) => {
  const { state, allTopics, equipKnightGear } = useLearningStore();
  const [activeSlot, setActiveSlot] = useState<KnightGearSlot>('shield');

  const equipped = useMemo(
    () => resolveEquippedKnightGear(state.profile),
    [state.profile]
  );
  const rpg = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const lvl = useMemo(() => getLevelInfo(state.profile.xp ?? 0), [state.profile.xp]);
  const gearCounts = useMemo(
    () => countUnlockedKnightGear(state, allTopics),
    [state, allTopics]
  );

  const slotItems = useMemo(() => getKnightGearForSlot(activeSlot), [activeSlot]);

  return (
    <div className="rpg-frame rounded-3xl bg-gradient-to-br from-[#1b121b] via-[#130f18] to-[#1a1312] p-5 shadow-2xl sm:p-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Ritter-Avatar Stage */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-amber-500/25 bg-black/35 p-5 text-center lg:col-span-5">
          <div className="flex w-full items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-extrabold text-amber-200">
              <Shield className="h-3.5 w-3.5" />
              <span>Ritter-Profil</span>
            </span>
            <span className="font-mono-code text-[11px] font-bold text-amber-300/90">
              {gearCounts.unlocked}/{gearCounts.total} Ausrüstung
            </span>
          </div>

          <div className="my-3 flex flex-col items-center">
            <KnightAvatar
              equippedGear={equipped}
              heroClass={state.profile.heroClass}
              size="lg"
              pose="idle"
              showAura
            />
            <h3 className="font-rpg mt-2 text-lg font-bold tracking-wide text-amber-100">
              {rpg.activeTitle || lvl.rankTitle}
            </h3>
            <p className="text-xs font-semibold text-amber-300/80">
              Level {lvl.level} · {rpg.heroClass ? rpg.heroClass.name : 'Noch ohne Klasse'}
            </p>
          </div>

          {/* Currently equipped 4 slots summary */}
          <div className="grid w-full grid-cols-2 gap-2 text-left">
            {KNIGHT_GEAR_SLOTS.map((slot) => {
              const item = getKnightGearItem(equipped[slot.id]);
              const isSelected = activeSlot === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setActiveSlot(slot.id)}
                  className={`rounded-xl border px-2.5 py-2 transition ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                      : 'border-amber-500/20 bg-white/5 text-slate-300 hover:border-amber-400/40'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400/85">
                    {slot.label}
                  </div>
                  <div className="truncate text-xs font-bold text-white">
                    {item?.name ?? '—'}
                  </div>
                </button>
              );
            })}
          </div>

          {onOpenCampfire && (
            <button
              type="button"
              onClick={onOpenCampfire}
              className="game-btn-crimson mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
            >
              <Flame className="h-4 w-4 text-amber-200" />
              <span>Mit diesem Ritter ans Lagerfeuer</span>
            </button>
          )}
        </div>

        {/* Right: Interactive Armory Slot Picker */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-rpg flex items-center gap-2 text-lg font-bold text-amber-100">
                  <Swords className="h-5 w-5 text-rose-400" />
                  <span>Rüstkammer des Ateliers</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">
                  Schalte Schild, Schwert, Umhang und Laterne durch echten Lernfortschritt frei und rüste deinen Ritter aus.
                </p>
              </div>
            </div>

            {/* Slot Tabs */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {KNIGHT_GEAR_SLOTS.map((slot) => {
                const active = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setActiveSlot(slot.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                      active
                        ? 'border-amber-400 bg-gradient-to-r from-rose-700 to-amber-600 text-white shadow-sm'
                        : 'border-amber-500/20 bg-black/30 text-slate-300 hover:border-amber-400/50 hover:text-amber-100'
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>

            {/* Items Grid */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {slotItems.map((item) => {
                const unlocked = isKnightGearUnlocked(item, state, allTopics);
                const isEquipped = equipped[activeSlot] === item.id;
                const badge = RARITY_BADGE[item.rarity];

                return (
                  <div
                    key={item.id}
                    className={`portal-card flex flex-col justify-between rounded-2xl border p-4 ${
                      isEquipped
                        ? 'border-amber-400/80 bg-amber-500/12'
                        : unlocked
                        ? 'border-amber-500/25 bg-black/35'
                        : 'border-slate-700/60 bg-black/20 opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {isEquipped && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-300">
                            <Sparkles className="h-3 w-3" />
                            Aktiv
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2 font-display text-sm font-extrabold text-white">
                        {item.name}
                      </h4>
                      <p className="mt-0.5 text-[11px] font-semibold text-amber-300/90">
                        {item.tagline}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/10">
                      {isEquipped ? (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-extrabold text-emerald-200">
                          <Check className="h-3.5 w-3.5" />
                          <span>Ausgerüstet</span>
                        </div>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => equipKnightGear(activeSlot, item.id)}
                          className="game-btn-gold w-full rounded-xl py-2 text-xs font-extrabold"
                        >
                          Ausrüsten
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-black/40 px-2.5 py-2 text-[11px] font-semibold text-slate-400">
                          <Lock className="h-3.5 w-3.5 shrink-0 text-amber-400/70" />
                          <span>{item.unlockLabel}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
