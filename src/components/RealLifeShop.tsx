import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Compass,
  Gift,
  Heart,
  Lock,
  Network,
  PackageOpen,
  Plus,
  Rocket,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Timer,
  Trash2,
  Trees,
  Wand2,
  X,
} from 'lucide-react';
import {
  CHEST_TARGET_ACTIONS,
  computeEffectiveRealLifePrice,
  estimateStudyMinutesForCost,
  getDailyDirectBounty,
  getDailyDiscoverySpot,
  getDailyMerchantState,
  getHeroClassShopAffinity,
  getRealLifePurchaseUsage,
  MAX_COMBINED_REAL_LIFE_DISCOUNT_PCT,
  REAL_LIFE_CATEGORY_META,
  REAL_LIFE_REWARD_CATALOG,
} from '../data/realLifeShop';
import { computeIslandFarmBonuses } from '../data/islandFarm';
import { computeActiveRpgBonuses } from '../data/rpgSystem';
import { useLearningStore } from '../store/useLearningStore';
import { ModalPortal } from './ModalPortal';
import {
  ActiveView,
  FocusRealm,
  RealLifeRewardCategory,
  RealLifeRewardDef,
  RealLifeRewardLimitPeriod,
  RealLifeVoucher,
} from '../types/learning';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';

interface RealLifeShopProps {
  onNavigate: (view: ActiveView) => void;
}

const SOURCE_LABELS: Record<RealLifeVoucher['source'], { label: string; cls: string }> = {
  shop: {
    label: 'Shop-Kauf',
    cls: 'bg-violet-100 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200',
  },
  bounty: {
    label: 'Direkt-Quest',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200',
  },
  chest: {
    label: 'Schatztruhe',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200',
  },
  mystery_bag: {
    label: 'Wundertüte',
    cls: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/25 dark:text-fuchsia-200',
  },
  discovery: {
    label: 'Geheim-Fund',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200',
  },
};

const ICON_CHOICES = ['🎮', '🕹️', '📺', '☕', '🍫', '🍕', '🎧', '🎨', '🛌', '🌙', '🛍️', '🏔️', '🎁', '⚽'];

const CHEST_OPTIONS = [
  { id: 0, label: 'Gold-Kiste', emoji: '🧰', desc: 'Klassischer Glanz' },
  { id: 1, label: 'Sternen-Truhe', emoji: '✨', desc: 'Mystischer Schimmer' },
  { id: 2, label: 'Kompass-Schatulle', emoji: '🧭', desc: 'Abenteurer-Wahl' },
];

export const RealLifeShop: React.FC<RealLifeShopProps> = ({ onNavigate }) => {
  const {
    state,
    buyRealLifeReward,
    redeemRealLifeVoucher,
    clearActiveRewardTimer,
    addCustomRealLifeReward,
    deleteCustomRealLifeReward,
    claimDailyBounty,
    openMysteryChest,
  } = useLearningStore();

  const [categoryFilter, setCategoryFilter] = useState<'all' | RealLifeRewardCategory>('all');
  const [showHistory, setShowHistory] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [revealModal, setRevealModal] = useState<{
    badge: string;
    title: string;
    detail: string;
    rarity?: 'common' | 'uncommon' | 'rare';
  } | null>(null);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number | null>(null);

  // Custom reward form state
  const [customTitle, setCustomTitle] = useState('');
  const [customSubtitle, setCustomSubtitle] = useState('');
  const [customCategory, setCustomCategory] = useState<RealLifeRewardCategory>('treat');
  const [customCoinCost, setCustomCoinCost] = useState(35);
  const [customDuration, setCustomDuration] = useState<string>('25');
  const [customLimitPeriod, setCustomLimitPeriod] = useState<RealLifeRewardLimitPeriod>('day');
  const [customLimitCount, setCustomLimitCount] = useState(1);
  const [customIcon, setCustomIcon] = useState('🎁');

  const todayStr = new Date().toISOString().slice(0, 10);
  const focusRealm: FocusRealm = state.profile.focusRealm ?? 'both';
  const coins = state.profile.coins ?? 0;
  const wisdomSparks = state.profile.wisdomSparks ?? 0;

  const bonuses = useMemo(() => computeActiveRpgBonuses(state.profile), [state.profile]);
  const shopAffinity = useMemo(
    () => getHeroClassShopAffinity(state.profile.heroClass),
    [state.profile.heroClass]
  );

  const merchant = useMemo(() => getDailyMerchantState(todayStr), [todayStr]);
  const bounty = useMemo(() => getDailyDirectBounty(state, todayStr), [state, todayStr]);
  const discoverySpot = useMemo(
    () => getDailyDiscoverySpot(todayStr, focusRealm),
    [todayStr, focusRealm]
  );
  const discoveryClaimed = (state.profile.claimedDiscoveryDates ?? []).includes(todayStr);

  const tracker = state.profile.dailyActionTracker;
  const chestCharge = tracker?.date === todayStr ? tracker.chestCharge : 0;
  const chestClaimedToday = (state.profile.claimedChestDates ?? []).includes(todayStr);
  const chestReady = chestCharge >= CHEST_TARGET_ACTIONS && !chestClaimedToday;
  const chestProgressPct = Math.min(100, Math.round((chestCharge / CHEST_TARGET_ACTIONS) * 100));

  const activeCoupon =
    state.profile.dailyShopCoupon &&
    state.profile.dailyShopCoupon.date === todayStr &&
    !state.profile.dailyShopCoupon.used
      ? state.profile.dailyShopCoupon
      : null;

  const activeVouchers = state.profile.realLifeVouchers ?? [];
  const redeemedHistory = state.profile.redeemedVoucherHistory ?? [];
  const activeTimer = state.profile.activeRewardTimer ?? null;

  useEffect(() => {
    if (!activeTimer) {
      setTimerRemainingSec(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(activeTimer.endsAt).getTime() - Date.now()) / 1000)
      );
      setTimerRemainingSec(diff);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const allCatalog = useMemo<RealLifeRewardDef[]>(
    () => [...(state.profile.customRealLifeRewards ?? []), ...REAL_LIFE_REWARD_CATALOG],
    [state.profile.customRealLifeRewards]
  );

  const filteredCatalog = useMemo(
    () =>
      categoryFilter === 'all'
        ? allCatalog
        : allCatalog.filter((item) => item.category === categoryFilter),
    [allCatalog, categoryFilter]
  );

  const dealItem = useMemo(
    () => allCatalog.find((r) => r.id === merchant.dealItemId) ?? allCatalog[0],
    [allCatalog, merchant.dealItemId]
  );

  const dealPricing = useMemo(
    () =>
      dealItem
        ? computeEffectiveRealLifePrice(dealItem, {
            skillRealLifeDiscountPct: bonuses.realLifeDiscountPct,
            farmShopDiscountPct: computeIslandFarmBonuses(state.profile.islandFarm).passiveShopDiscountPct,
            heroClass: state.profile.heroClass,
            dailyMerchantDeal: merchant,
            dailyCoupon: activeCoupon,
            todayStr,
          })
        : null,
    [dealItem, bonuses.realLifeDiscountPct, state.profile.heroClass, merchant, activeCoupon, todayStr]
  );

  const handleBuy = (item: RealLifeRewardDef) => {
    const res = buyRealLifeReward(item.id);
    if (!res.ok) return;
    if (item.category === 'surprise') {
      setRevealModal({
        badge: 'Fynns Überraschungs-Beutel',
        title: res.voucher?.title ?? 'Überraschung ausgepackt!',
        detail: res.message,
        rarity: 'uncommon',
      });
    }
  };

  const handleClaimBounty = () => {
    const res = claimDailyBounty();
    if (res.ok) {
      setRevealModal({
        badge: 'Direkt-Belohnung verdient!',
        title: res.title ?? 'Direkt-Belohnung',
        detail: res.message,
        rarity: 'rare',
      });
    }
  };

  const handleOpenChest = (choiceIndex: number) => {
    const res = openMysteryChest(choiceIndex);
    if (res.ok) {
      setRevealModal({
        badge:
          res.rarity === 'rare'
            ? 'Seltener Truhen-Schatz!'
            : res.rarity === 'uncommon'
            ? 'Starker Truhen-Fund!'
            : 'Truhe geöffnet!',
        title: res.title,
        detail: res.detail,
        rarity: res.rarity,
      });
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = customTitle.trim();
    if (!cleanTitle) return;
    const parsedDur = Number(customDuration);
    addCustomRealLifeReward({
      title: cleanTitle,
      subtitle: customSubtitle.trim() || 'Eigene Real-Life-Belohnung',
      description:
        customSubtitle.trim() ||
        'Selbst definierte Alltags-Belohnung — fair verdient durch fokussiertes Lernen.',
      category: customCategory,
      icon: customIcon,
      coinCost: Math.max(10, Math.min(600, Math.round(customCoinCost))),
      durationMinutes: !Number.isNaN(parsedDur) && parsedDur > 0 ? parsedDur : undefined,
      limitPeriod: customLimitPeriod,
      limitCount: Math.max(1, Math.min(5, customLimitCount)),
    });
    setCustomTitle('');
    setCustomSubtitle('');
    setShowCustomModal(false);
  };

  const estimatedMinutes = estimateStudyMinutesForCost(customCoinCost);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300/80 p-5 shadow-xl dark:border-amber-400/35">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-violet-600 text-white shadow-md">
            <Gift className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Real-Life RPG Shop &amp; Überraschungswelt
              </span>
              {bonuses.realLifeDiscountPct > 0 && (
                <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                  Skilltree -{bonuses.realLifeDiscountPct}%
                </span>
              )}
              {bonuses.surpriseLuckPct > 0 && (
                <span className="rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 text-[10px] font-extrabold text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-200">
                  +{bonuses.surpriseLuckPct}% Schatz-Glück
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
              Deine verdienten Alltags-Belohnungen
            </h1>
            <p className="text-xs text-slate-600 dark:text-violet-200/85">
              <strong>{shopAffinity.perkTitle}:</strong> {shopAffinity.bonusDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-gradient-to-b from-amber-50 to-yellow-50 px-3.5 py-2 dark:border-amber-400/45 dark:from-amber-500/15 dark:to-yellow-500/10">
            <Coins className="h-5 w-5 text-amber-500 dark:text-amber-300" />
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800/80 dark:text-amber-200/80">
                Münzen
              </div>
              <div className="font-mono-code text-lg font-black text-amber-900 dark:text-amber-200">
                {coins}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-violet-300 bg-violet-50 px-3.5 py-2 dark:border-violet-400/45 dark:bg-violet-500/15">
            <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-300" />
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700/80 dark:text-violet-200/80">
                Funken
              </div>
              <div className="font-mono-code text-lg font-black text-violet-900 dark:text-violet-200">
                {wisdomSparks} ✨
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="game-btn-violet flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold"
          >
            <Plus className="h-4 w-4" />
            <span>Eigene Belohnung</span>
          </button>
        </div>
      </div>

      {/* Surprise Spot if today's secret spot landed on 'shop' */}
      <SurpriseSpotWidget currentView="shop" />

      {/* ================================================================= */}
      {/* SECTION 1: DIE ÜBERRASCHUNGSWELT (HEUTE FRISCH GENERIERT!)        */}
      {/* ================================================================= */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-violet-600 dark:text-amber-300" />
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Die Überraschungswelt · Heute frisch gewürfelt
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-violet-300/75">
            Jeden Tag neue Direkt-Belohnungen, Schatztruhen &amp; Geheim-Hinweise
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Card 1: Direkt-Belohnung des Tages (Bounty) */}
          <div className="portal-card flex flex-col justify-between rounded-3xl border border-emerald-300/90 bg-white p-5 dark:border-emerald-400/40 dark:bg-[#19122d]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  Direkt-Belohnung heute
                </span>
                <span className="font-mono-code text-xs font-black text-emerald-700 dark:text-emerald-300">
                  {bounty.current}/{bounty.target}
                </span>
              </div>
              <h3 className="mt-2.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                {bounty.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/80">
                {bounty.description}
              </p>

              <div className="mt-3 space-y-1.5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-violet-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                    style={{ width: `${Math.max(4, bounty.progressPct)}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <span>{bounty.rewardVoucherTemplate.icon}</span>
                  <span>{bounty.rewardPreview}</span>
                </div>
              </div>
            </div>

            <div className="mt-4">
              {bounty.claimed ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                  <Check className="h-4 w-4" />
                  <span>Heute bereits verdient ✓</span>
                </div>
              ) : bounty.completed ? (
                <button
                  type="button"
                  onClick={handleClaimBounty}
                  className="game-btn-gold animate-shimmer flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold"
                >
                  <Gift className="h-4 w-4" />
                  <span>Direkt-Belohnung auspacken!</span>
                </button>
              ) : (
                <div className="rounded-xl border border-violet-200/80 bg-violet-50/70 py-2 text-center text-[11px] font-bold text-slate-600 dark:border-violet-500/20 dark:bg-[#140e27] dark:text-violet-300">
                  Noch {bounty.target - bounty.current} echte Lernaktion
                  {bounty.target - bounty.current === 1 ? '' : 'en'} heute
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Überraschungs-Truhe (5 Lernaktionen) */}
          <div className="portal-card flex flex-col justify-between rounded-3xl border border-amber-300/90 bg-white p-5 dark:border-amber-400/45 dark:bg-[#19122d]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  Tages-Schatztruhe
                </span>
                <span className="font-mono-code text-xs font-black text-amber-700 dark:text-amber-300">
                  {Math.min(CHEST_TARGET_ACTIONS, chestCharge)}/{CHEST_TARGET_ACTIONS} Ladung
                </span>
              </div>
              <h3 className="mt-2.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                Verdiente Überraschungs-Truhe
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-violet-200/80">
                Jede echte Lernaktion lädt deine Truhe (+1). Bei {CHEST_TARGET_ACTIONS}/
                {CHEST_TARGET_ACTIONS} wählst du 1 von 3 Truhen!
              </p>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-violet-950">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, chestProgressPct)}%` }}
                />
              </div>
            </div>

            <div className="mt-4">
              {chestClaimedToday ? (
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                  <PackageOpen className="h-4 w-4" />
                  <span>Heutige Truhe schon geöffnet ✓</span>
                </div>
              ) : chestReady ? (
                <div className="grid grid-cols-3 gap-2">
                  {CHEST_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleOpenChest(c.id)}
                      className="group flex flex-col items-center rounded-xl border border-amber-300 bg-gradient-to-b from-amber-50 to-yellow-50 p-2 text-center transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-amber-400/50 dark:from-amber-500/20 dark:to-purple-600/20"
                    >
                      <span className="text-xl transition group-hover:scale-110">{c.emoji}</span>
                      <span className="mt-0.5 text-[10px] font-extrabold text-amber-900 dark:text-amber-200">
                        {c.label}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-violet-200/80 bg-violet-50/70 py-2 text-center text-[11px] font-bold text-slate-600 dark:border-violet-500/20 dark:bg-[#140e27] dark:text-violet-300">
                  Noch {Math.max(0, CHEST_TARGET_ACTIONS - chestCharge)} echte Aktionen bis zur Wahl
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Fynns Wander-Markt & Geheim-Spur */}
          <div className="portal-card flex flex-col justify-between rounded-3xl border border-violet-300/90 bg-white p-5 dark:border-violet-400/40 dark:bg-[#19122d]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-800 dark:bg-violet-500/25 dark:text-violet-200">
                  {merchant.merchantName}
                </span>
                {activeCoupon && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                    <Tag className="h-3 w-3" />
                    {activeCoupon.label}
                  </span>
                )}
              </div>

              <p className="text-xs italic text-slate-600 dark:text-violet-200/85">
                {merchant.greeting}
              </p>

              {dealItem && dealPricing && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-400/35 dark:bg-amber-500/10">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-2xl">{dealItem.icon}</span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        Tages-Deal (-{merchant.dealDiscountPct}%)
                      </div>
                      <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {dealItem.title}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={
                      coins < dealPricing.finalCoins ||
                      wisdomSparks < dealPricing.finalWisdom ||
                      !getRealLifePurchaseUsage(dealItem, state.profile.realLifePurchaseLog)
                        .canBuyByLimit
                    }
                    onClick={() => handleBuy(dealItem)}
                    className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 font-mono-code text-xs font-black text-amber-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {dealPricing.finalCoins} M
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 rounded-2xl border border-violet-200/80 bg-violet-50/80 p-3 dark:border-violet-500/25 dark:bg-[#140e27]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  <Compass className="h-3.5 w-3.5 text-amber-500" />
                  Geheim-Spur heute
                </span>
                <span className="text-[10px] font-bold text-slate-500 dark:text-violet-300/80">
                  {discoveryClaimed ? 'Gefunden ✓' : `Ort: ${discoverySpot.viewLabel}`}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-violet-200/80">
                {discoveryClaimed
                  ? 'Du hast den heutigen Geheim-Spot schon aufgespürt!'
                  : discoverySpot.hintForCompass}
              </p>
              {!discoveryClaimed && discoverySpot.view !== 'shop' && (
                <button
                  type="button"
                  onClick={() => onNavigate(discoverySpot.view)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-700 hover:underline dark:text-amber-300"
                >
                  <span>Jetzt nachsehen ({discoverySpot.viewLabel})</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 2: GUTSCHEIN-RUCKSACK & LIVE-GENUSS-TIMER                 */}
      {/* ================================================================= */}
      <section className="glass-panel space-y-4 rounded-3xl border border-violet-200/80 p-5 dark:border-violet-500/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-violet-600 dark:text-amber-300" />
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Dein Gutschein-Rucksack ({activeVouchers.length})
            </h2>
          </div>
          {redeemedHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="flex items-center gap-1 rounded-xl border border-violet-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-violet-400 dark:border-violet-500/30 dark:bg-[#1e1538] dark:text-violet-200"
            >
              <span>Verlauf ({redeemedHistory.length})</span>
              {showHistory ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Active Timer Banner inside Shop */}
        {activeTimer && timerRemainingSec !== null && timerRemainingSec > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-white p-4 dark:border-emerald-400/50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-[#19122d]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-xl text-white shadow-sm">
                {activeTimer.icon}
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Timer className="h-3.5 w-3.5 animate-pulse" />
                  <span>Verdiente Auszeit läuft — geniess es ohne schlechtes Gewissen!</span>
                </div>
                <div className="font-display text-base font-black text-slate-900 dark:text-white">
                  {activeTimer.title}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 px-3.5 py-1.5 font-mono-code text-xl font-black text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200">
                {String(Math.floor(timerRemainingSec / 60)).padStart(2, '0')}:
                {String(timerRemainingSec % 60).padStart(2, '0')}
              </div>
              <button
                type="button"
                onClick={clearActiveRewardTimer}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-rose-300 hover:text-rose-700 dark:border-violet-500/30 dark:bg-[#1e1538] dark:text-violet-200"
              >
                Vorzeitig beenden
              </button>
            </div>
          </div>
        )}

        {activeVouchers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-5 text-center text-xs text-slate-600 dark:border-violet-500/25 dark:bg-[#140e27]/70 dark:text-violet-300">
            Dein Rucksack ist noch leer — kaufe dir unten eine verdiente Real-Life-Belohnung oder
            schnapp dir heute eine Direkt-Belohnung bzw. Schatztruhe!
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeVouchers.map((voucher) => {
              const srcMeta = SOURCE_LABELS[voucher.source] ?? SOURCE_LABELS.shop;
              return (
                <div
                  key={voucher.id}
                  className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-white p-4 shadow-xs dark:border-amber-400/35 dark:bg-[#1e1538]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${srcMeta.cls}`}
                      >
                        {srcMeta.label}
                      </span>
                      {voucher.durationMinutes && (
                        <span className="flex items-center gap-1 font-mono-code text-[11px] font-bold text-slate-500 dark:text-violet-300">
                          <Clock className="h-3 w-3" />
                          {voucher.durationMinutes} Min.
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="text-2xl">{voucher.icon}</span>
                      <div>
                        <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                          {voucher.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-violet-300/80">
                          {voucher.subtitle}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => redeemRealLifeVoucher(voucher.id, true)}
                      className="game-btn-gold flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold"
                    >
                      {voucher.durationMinutes ? (
                        <>
                          <Timer className="h-3.5 w-3.5" />
                          <span>Einlösen &amp; Timer</span>
                        </>
                      ) : (
                        <>
                          <Heart className="h-3.5 w-3.5" />
                          <span>Jetzt einlösen</span>
                        </>
                      )}
                    </button>
                    {voucher.durationMinutes && (
                      <button
                        type="button"
                        onClick={() => redeemRealLifeVoucher(voucher.id, false)}
                        title="Ohne Timer abhaken"
                        className="rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] font-bold text-violet-700 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-violet-200"
                      >
                        Ohne Timer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {showHistory && redeemedHistory.length > 0 && (
          <div className="border-t border-violet-100 pt-3 dark:border-violet-500/20">
            <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-violet-300/75">
              Zuletzt im echten Leben genossen
            </div>
            <div className="flex flex-wrap gap-2">
              {redeemedHistory.slice(0, 12).map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-bold text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                >
                  <span>{item.icon}</span>
                  <span>{item.title}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* SECTION 3: REAL-LIFE BELOHNUNGS-KATALOG                           */}
      {/* ================================================================= */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Real-Life Shop ({filteredCatalog.length} Angebote)
            </h2>
            <p className="text-xs text-slate-500 dark:text-violet-300/80">
              Ausbalanciert auf ca. 3,5:1 – 4:1 (Lernen zu Freizeit) · Rabatt-Cap max.{' '}
              {MAX_COMBINED_REAL_LIFE_DISCOUNT_PCT}% · 🛡️ {state.profile.streakFreezes ?? 0}/{bonuses.maxStreakFreezes} Streak-Schilde
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50/90 p-1 dark:border-violet-500/25 dark:bg-[#130d24]">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                categoryFilter === 'all'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
              }`}
            >
              Alle
            </button>
            {(Object.keys(REAL_LIFE_CATEGORY_META) as RealLifeRewardCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                  categoryFilter === cat
                    ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-violet-800 dark:text-violet-300 dark:hover:text-white'
                }`}
              >
                {REAL_LIFE_CATEGORY_META[cat].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => {
            const catMeta = REAL_LIFE_CATEGORY_META[item.category];
            const pricing = computeEffectiveRealLifePrice(item, {
              skillRealLifeDiscountPct: bonuses.realLifeDiscountPct,
              farmShopDiscountPct: computeIslandFarmBonuses(state.profile.islandFarm).passiveShopDiscountPct,
              heroClass: state.profile.heroClass,
              dailyMerchantDeal: merchant,
              dailyCoupon: activeCoupon,
              todayStr,
            });
            const usage = getRealLifePurchaseUsage(item, state.profile.realLifePurchaseLog);
            const enoughCoins = coins >= pricing.finalCoins;
            const enoughWisdom = wisdomSparks >= pricing.finalWisdom;
            const canBuy = enoughCoins && enoughWisdom && usage.canBuyByLimit;
            const isDeal = merchant.dealItemId === item.id;

            return (
              <div
                key={item.id}
                className={`portal-card relative flex flex-col justify-between rounded-3xl border p-4 transition ${
                  isDeal
                    ? 'border-amber-400 bg-gradient-to-b from-amber-50/70 to-white dark:border-amber-400/60 dark:from-[#261b2e] dark:to-[#19122d]'
                    : canBuy
                    ? 'border-violet-200 bg-white dark:border-violet-500/30 dark:bg-[#19122d]'
                    : 'border-violet-200/70 bg-white/80 opacity-90 dark:border-violet-500/20 dark:bg-[#150f27]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${catMeta.accentCls}`}
                      >
                        {catMeta.shortLabel}
                      </span>
                      {isDeal && (
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-amber-950">
                          Tages-Deal
                        </span>
                      )}
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomRealLifeReward(item.id)}
                          title="Eigene Belohnung löschen"
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 font-mono-code text-xs font-extrabold">
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-200">
                        <Coins className="h-3.5 w-3.5 text-amber-500" />
                        {pricing.finalCoins < pricing.baseCoins ? (
                          <>
                            <span className="text-slate-400 line-through">{pricing.baseCoins}</span>
                            <span className="text-emerald-600 dark:text-emerald-300">
                              {pricing.finalCoins}
                            </span>
                          </>
                        ) : (
                          pricing.finalCoins
                        )}
                      </span>
                      {pricing.finalWisdom > 0 && (
                        <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[11px] text-violet-800 dark:bg-violet-500/25 dark:text-violet-200">
                          +{pricing.finalWisdom} ✨
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-200/80 bg-violet-50 text-2xl dark:border-violet-500/25 dark:bg-[#231942]">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs font-bold text-violet-700 dark:text-emerald-300">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-violet-200/80">
                    {item.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg border border-violet-200/80 bg-violet-50/70 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-600 dark:border-violet-500/25 dark:bg-[#140e27] dark:text-violet-300">
                      {item.limitPeriod === 'day' ? 'Heute' : '7 Tage'}: {usage.used}/{usage.max}
                    </span>
                    {item.durationMinutes && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-violet-200/80 bg-violet-50/70 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-600 dark:border-violet-500/25 dark:bg-[#140e27] dark:text-violet-300">
                        <Clock className="h-3 w-3" />
                        {item.durationMinutes} Min.
                      </span>
                    )}
                    {pricing.appliedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => handleBuy(item)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                      canBuy
                        ? item.category === 'surprise'
                          ? 'game-btn-violet'
                          : 'game-btn-gold'
                        : 'cursor-not-allowed border border-violet-200 bg-violet-50 text-slate-400 dark:border-violet-500/25 dark:bg-[#21183b] dark:text-violet-300/60'
                    }`}
                  >
                    {!usage.canBuyByLimit ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>
                          Limit erreicht ({usage.used}/{usage.max})
                        </span>
                      </>
                    ) : !enoughCoins || !enoughWisdom ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>
                          Fehlt:{' '}
                          {[
                            !enoughCoins ? `${pricing.finalCoins - coins} M` : null,
                            !enoughWisdom ? `${pricing.finalWisdom - wisdomSparks} ✨` : null,
                          ]
                            .filter(Boolean)
                            .join(' & ')}
                        </span>
                      </>
                    ) : (
                      <>
                        {item.category === 'surprise' ? (
                          <Sparkles className="h-3.5 w-3.5" />
                        ) : (
                          <Gift className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {item.category === 'surprise'
                            ? `Wundertüte öffnen (${pricing.finalCoins} M)`
                            : `Gutschein holen (${pricing.finalCoins} M${
                                pricing.finalWisdom > 0 ? ` + ${pricing.finalWisdom} ✨` : ''
                              })`}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 4: AUSBLICK & SYSTEM-VERKNÜPFUNG                          */}
      {/* ================================================================= */}
      <section className="glass-panel rounded-3xl border border-violet-200/80 p-5 dark:border-violet-500/25">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-amber-300">
              <Rocket className="h-4 w-4" />
              <span>Zukunfts-Ausbau · Story &amp; Lehrersystem-Verknüpfung</span>
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Später noch tiefer vernetzt
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-violet-200/80">
              <strong>Phase 3 (Story-Kampagne):</strong> Kapitel-Quests rund um Fynn, Ollie und deine
              Lern-Insel mit besonderen Story-Belohnungen.{' '}
              <strong>Phase 4 (Cross-System Shop):</strong> Gemeinsame Coins &amp; abgestimmte
              Shop-Belohnungen zwischen <em>LernAtlas</em> und deinem <em>Lehrersystem für den
              Unterricht</em>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('world')}
              className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200"
            >
              <Trees className="h-4 w-4" />
              <span>Zur Lern-Insel</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="flex items-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-extrabold text-violet-800 transition hover:bg-violet-100 dark:border-violet-400/45 dark:bg-violet-500/15 dark:text-violet-200"
            >
              <Network className="h-4 w-4" />
              <span>Zum Skilltree</span>
            </button>
          </div>
        </div>
      </section>

      {/* Mystery / Bounty Reveal Modal */}
      {revealModal && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/50 p-4 backdrop-blur-sm"
            onClick={() => setRevealModal(null)}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-level-up relative w-full max-w-md rounded-3xl border-2 border-amber-300 bg-white p-6 text-center shadow-2xl dark:border-amber-400/70 dark:bg-[#19122d]"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-violet-600 text-3xl text-white shadow-lg">
              {revealModal.rarity === 'rare' ? '👑' : revealModal.rarity === 'uncommon' ? '🎁' : '✨'}
            </div>
            <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200">
              <Sparkles className="h-3 w-3" />
              <span>{revealModal.badge}</span>
            </div>
            <h3 className="mt-2 font-display text-xl font-black text-slate-900 dark:text-white">
              {revealModal.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-violet-200/85">
              {revealModal.detail}
            </p>
            <button
              type="button"
              onClick={() => setRevealModal(null)}
              className="game-btn-gold mt-5 w-full rounded-2xl py-2.5 text-xs font-extrabold"
            >
              Mega — ab in den Rucksack!
            </button>
          </div>
        </div>
        </ModalPortal>
      )}

      {/* Custom Real-Life Reward Modal */}
      {showCustomModal && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/50 p-4 backdrop-blur-sm"
            onClick={() => setShowCustomModal(false)}
          >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateCustom}
            className="animate-card-pop w-full max-w-lg space-y-4 rounded-3xl border border-violet-200 bg-white p-6 shadow-2xl dark:border-violet-500/40 dark:bg-[#19122d]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-violet-600 dark:text-amber-300" />
                <h3 className="font-display text-lg font-black text-slate-900 dark:text-white">
                  Eigene Real-Life-Belohnung anlegen
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-violet-100 dark:hover:bg-violet-500/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                  Titel (was gönnst du dir?)
                </label>
                <input
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="z. B. 30 Min. Gitarre spielen oder Eiskaffee holen"
                  className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-violet-500 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                  Kurzbeschreibung
                </label>
                <input
                  type="text"
                  value={customSubtitle}
                  onChange={(e) => setCustomSubtitle(e.target.value)}
                  placeholder="Optional: wann & wie es sich am besten anfühlt"
                  className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-violet-500 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-violet-200">Icon</label>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setCustomIcon(ic)}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition ${
                        customIcon === ic
                          ? 'border-amber-400 bg-amber-100 dark:bg-amber-500/25'
                          : 'border-violet-200 bg-violet-50/50 dark:border-violet-500/25 dark:bg-[#140e27]'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                    Kategorie
                  </label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as RealLifeRewardCategory)}
                    className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                  >
                    <option value="gaming">Gaming &amp; Medien</option>
                    <option value="treat">Genuss &amp; Snacks</option>
                    <option value="lifestyle">Ausgleich &amp; Alltag</option>
                    <option value="epic">Grosser Wunsch</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                    Dauer in Min. (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    placeholder="25"
                    className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-400/35 dark:bg-amber-500/10">
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-900 dark:text-amber-200">
                  <span>Preis: {customCoinCost} Münzen</span>
                  <span className="font-mono-code text-[11px]">
                    ≈ {estimatedMinutes} Min. fokussiertes Lernen
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={300}
                  step={5}
                  value={customCoinCost}
                  onChange={(e) => setCustomCoinCost(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-500"
                />
                <div className="mt-1 text-[10px] font-medium text-amber-800/80 dark:text-amber-200/75">
                  Balance-Richtwert: ~30 Münzen entsprechen ca. 1 Stunde echtem Lernen.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                    Limit-Zeitraum
                  </label>
                  <select
                    value={customLimitPeriod}
                    onChange={(e) =>
                      setCustomLimitPeriod(e.target.value as RealLifeRewardLimitPeriod)
                    }
                    className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                  >
                    <option value="day">Pro Tag</option>
                    <option value="week">Pro Woche (7 Tage)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-violet-200">
                    Max. Käufe
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={customLimitCount}
                    onChange={(e) => setCustomLimitCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="rounded-xl border border-violet-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-violet-500/30 dark:text-violet-300"
              >
                Abbrechen
              </button>
              <button type="submit" className="game-btn-gold rounded-xl px-5 py-2 text-xs font-extrabold">
                Speichern
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
};
