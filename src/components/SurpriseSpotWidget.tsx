import React, { useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import { getDailyDiscoverySpot } from '../data/realLifeShop';
import { useLearningStore } from '../store/useLearningStore';
import { ActiveView, FocusRealm } from '../types/learning';

interface SurpriseSpotWidgetProps {
  currentView: ActiveView;
  onOpenShop?: () => void;
}

export const SurpriseSpotWidget: React.FC<SurpriseSpotWidgetProps> = ({
  currentView,
  onOpenShop,
}) => {
  const { state, claimDailyDiscoverySpot } = useLearningStore();
  const [reveal, setReveal] = useState<{ title: string; detail: string } | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const focusRealm: FocusRealm = state.profile.focusRealm ?? 'both';
  const spot = getDailyDiscoverySpot(todayStr, focusRealm);
  const alreadyClaimed = (state.profile.claimedDiscoveryDates ?? []).includes(todayStr);

  if (reveal) {
    return (
      <div className="animate-card-pop mx-auto max-w-2xl rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-white to-violet-50 p-4 shadow-lg dark:border-amber-400/55 dark:from-[#261b2e] dark:via-[#1d1436] dark:to-[#181f38]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-violet-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Geheim-Spot entdeckt!
              </div>
              <div className="font-display text-sm font-black text-slate-900 dark:text-white">
                {reveal.title}
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-violet-200/90">
                {reveal.detail}
              </p>
              {onOpenShop && (
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-200 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                >
                  <Gift className="h-3 w-3" />
                  <span>Im Real-Life Shop ansehen</span>
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReveal(null)}
            aria-label="Schliessen"
            className="rounded-lg p-1 text-slate-400 hover:bg-violet-100 hover:text-slate-700 dark:hover:bg-violet-500/20 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  if (alreadyClaimed || spot.view !== currentView) {
    return null;
  }

  const handleClaim = () => {
    const res = claimDailyDiscoverySpot();
    if (res.ok) {
      setReveal({ title: res.title, detail: res.detail });
    }
  };

  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={handleClaim}
        title={spot.flavorText}
        className="group inline-flex items-center gap-2 rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 via-yellow-50 to-violet-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 shadow-md shadow-amber-500/15 transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-lg dark:border-amber-400/50 dark:from-amber-500/20 dark:via-violet-600/20 dark:to-purple-600/20 dark:text-amber-200"
      >
        <Sparkles className="h-4 w-4 animate-pulse text-amber-500 dark:text-amber-300" />
        <span>Etwas glitzert hier… ({spot.title})</span>
        <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-black uppercase text-amber-800 dark:text-amber-200">
          Einsammeln
        </span>
      </button>
    </div>
  );
};
