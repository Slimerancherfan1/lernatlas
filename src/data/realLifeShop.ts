import {
  ActiveView,
  DailyActionTracker,
  DailyShopCoupon,
  FocusRealm,
  HeroClassId,
  LearningState,
  RealLifeRewardCategory,
  RealLifeRewardDef,
} from '../types/learning';

export const MAX_COMBINED_REAL_LIFE_DISCOUNT_PCT = 20;
export const MIN_REAL_LIFE_COIN_PRICE = 12;
export const CHEST_TARGET_ACTIONS = 6;

export const REAL_LIFE_CATEGORY_META: Record<
  RealLifeRewardCategory,
  { label: string; shortLabel: string; accentCls: string; desc: string }
> = {
  gaming: {
    label: 'Gaming & Medien',
    shortLabel: 'Gaming',
    accentCls: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
    desc: 'Zocken, Serien & digitale Auszeiten mit klarem Zeitrahmen.',
  },
  treat: {
    label: 'Genuss & Snacks',
    shortLabel: 'Genuss',
    accentCls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    desc: 'Lieblingsgetränke, Snacks & kleine Genussmomente im Alltag.',
  },
  lifestyle: {
    label: 'Ausgleich & Alltag',
    shortLabel: 'Ausgleich',
    accentCls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
    desc: 'Erholung, Hobbys, Ausschlafen & echter schuldgefühlsfreier Feierabend.',
  },
  epic: {
    label: 'Grosse Wünsche',
    shortLabel: 'Wünsche',
    accentCls: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200',
    desc: 'Grössere Wochen-Meilensteine für echte Durchhalte-Serien.',
  },
  surprise: {
    label: 'Überraschung',
    shortLabel: 'Wundertüte',
    accentCls: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
    desc: 'Fynns kuratierter Überraschungs-Beutel — immer fair, immer spannend.',
  },
};

export const REAL_LIFE_REWARD_CATALOG: RealLifeRewardDef[] = [
  {
    id: 'rl-gaming-20',
    title: '20 Min. Gaming-Pass',
    subtitle: 'Kurze, verdiente Zock-Runde',
    description: 'Starte nach dem Lernblock ohne schlechtes Gewissen eine knackige 20-Minuten-Gaming-Session.',
    category: 'gaming',
    icon: '🎮',
    coinCost: 45,
    durationMinutes: 20,
    limitPeriod: 'day',
    limitCount: 2,
  },
  {
    id: 'rl-gaming-45',
    title: '45 Min. Gaming-Session',
    subtitle: 'Ausgiebiger Feierabend-Block',
    description: 'Perfekt nach zwei starken Lerneinheiten: 45 Minuten am Stück eintauchen und abschalten.',
    category: 'gaming',
    icon: '🕹️',
    coinCost: 95,
    durationMinutes: 45,
    limitPeriod: 'day',
    limitCount: 1,
  },
  {
    id: 'rl-media-20',
    title: '20 Min. YouTube / Serie / Podcast',
    subtitle: 'Kurzer Medien-Break',
    description: 'Eine Folge, ein spannendes Video oder entspannt Podcast hören zwischen zwei Lernblöcken.',
    category: 'gaming',
    icon: '📺',
    coinCost: 35,
    durationMinutes: 20,
    limitPeriod: 'day',
    limitCount: 2,
  },
  {
    id: 'rl-gaming-90',
    title: '90 Min. Gaming-Abend / Film-Special',
    subtitle: 'Grosser Wochenend- oder Abend-Pass',
    description: 'Ein ganzer Film oder ein richtiger Gaming-Abend als Belohnung für echte Wochenkonstanz.',
    category: 'epic',
    icon: '🎬',
    coinCost: 190,
    durationMinutes: 90,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-barista-pause',
    title: 'Barista-Pause',
    subtitle: 'Spezial-Kaffee, Tee oder Kakao',
    description: 'Mach dir ganz bewusst dein Lieblingsgetränk (Cappuccino, Chai, heisse Schoggi) und geniesse 15 Min. Ruhe.',
    category: 'treat',
    icon: '☕',
    coinCost: 30,
    durationMinutes: 15,
    limitPeriod: 'day',
    limitCount: 2,
  },
  {
    id: 'rl-snack',
    title: 'Lieblings-Snack / Schoggi',
    subtitle: 'Kleine Genuss-Belohnung',
    description: 'Gönn dir deinen Lieblingssnack, ein Stück gute Schoggi oder ein feines Gebäck.',
    category: 'treat',
    icon: '🍫',
    coinCost: 40,
    limitPeriod: 'day',
    limitCount: 1,
  },
  {
    id: 'rl-wish-meal',
    title: 'Wunsch-Essen / Take-Away / Café',
    subtitle: 'Kulinarisches Highlight der Woche',
    description: 'Bestell dein Lieblingsessen, hol dir etwas Feines oder geh gemütlich ins Café.',
    category: 'epic',
    icon: '🍕',
    coinCost: 180,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-power-nap',
    title: '25 Min. Power-Nap / Musik-Chill',
    subtitle: 'Akku-Reset fürs Gehirn',
    description: '25 Minuten Kopfhörer auf oder Power-Nap — wissenschaftlich top für Gedächtniskonsolidierung.',
    category: 'lifestyle',
    icon: '🎧',
    coinCost: 25,
    durationMinutes: 25,
    limitPeriod: 'day',
    limitCount: 2,
  },
  {
    id: 'rl-hobby-book',
    title: '30 Min. Freizeit-Buch / Kreativ-Hobby',
    subtitle: 'Weisheits-Tausch für echte Auszeit',
    description: 'Zeit für ein privates Buch, Zeichnen, Musik oder Basteln — vergünstigt dank Weisheits-Funken.',
    category: 'lifestyle',
    icon: '🎨',
    coinCost: 24,
    wisdomCost: 2,
    durationMinutes: 30,
    limitPeriod: 'day',
    limitCount: 2,
  },
  {
    id: 'rl-streak-shield',
    title: 'Streak-Schild (Schutz-Amulett)',
    subtitle: 'Rettet deinen Tages-Streak automatisch 1×',
    description: 'Falls du einen Tag pausieren musst, springt dein Streak-Schild automatisch ein und bewahrt deine Serie (max. 2–3 gleichzeitig).',
    category: 'lifestyle',
    icon: '🛡️',
    coinCost: 55,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-sleep-in',
    title: 'Ausschlaf- / Langsam-Start-Joker',
    subtitle: 'Entspannter Morgen ohne Stress',
    description: 'Einmal pro Woche bewusst ausschlafen oder ganz langsam mit Kaffee in den Tag starten.',
    category: 'lifestyle',
    icon: '🛌',
    coinCost: 90,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-evening-off',
    title: 'Schuldgefühlsfreier Feierabend',
    subtitle: 'Hefte zu, Kopf komplett frei',
    description: 'Ab 18:00 oder nach deinem Lernblock ist heute komplett Schluss mit Studium — 100% erlaubt.',
    category: 'lifestyle',
    icon: '🌙',
    coinCost: 120,
    limitPeriod: 'week',
    limitCount: 2,
  },
  {
    id: 'rl-wish-buy',
    title: 'Kleiner Wunsch-Kauf (~10–15 CHF)',
    subtitle: 'Etwas Kleines, das du dir schon länger wünschst',
    description: 'Ein kleines Spiel, Buch, Gadget oder Deko-Teil im echten Leben — verdient durch Ausdauer.',
    category: 'epic',
    icon: '🛍️',
    coinCost: 260,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-day-off',
    title: 'Halber Lernfrei-Tag / Ausflug-Pass',
    subtitle: 'Legendäre Wochen-Belohnung',
    description: 'Einen halben Tag komplett raus in die Natur, Ausflug, Freunde treffen oder einfach leben.',
    category: 'epic',
    icon: '🏔️',
    coinCost: 380,
    limitPeriod: 'week',
    limitCount: 1,
  },
  {
    id: 'rl-mystery-bag',
    title: 'Fynns Überraschungs-Beutel',
    subtitle: 'Wundertüte mit garantiertem fairem Wert',
    description: 'Was steckt heute drin? Von 15–20 Min. Gaming-Pass über Barista-Pause + kleine Bonus-Münzen bis zum Tages-Coupon!',
    category: 'surprise',
    icon: '🎁',
    coinCost: 42,
    limitPeriod: 'day',
    limitCount: 1,
  },
];

export interface HeroClassShopAffinity {
  perkTitle: string;
  discountCategory: RealLifeRewardCategory;
  discountPct: number;
  bonusDesc: string;
  chestBonusOnBoss: number;
  chestBonusOnWorkflow: number;
  wisdomDiscount: number;
  luckBonusPct: number;
}

export function getHeroClassShopAffinity(heroClass?: HeroClassId | null): HeroClassShopAffinity {
  if (heroClass === 'knight') {
    return {
      perkTitle: 'Disziplin-Deal',
      discountCategory: 'lifestyle',
      discountPct: 5,
      bonusDesc: '-5% auf Ausgleich & Feierabend + +5% Schatz-Glück',
      chestBonusOnBoss: 0,
      chestBonusOnWorkflow: 0,
      wisdomDiscount: 0,
      luckBonusPct: 5,
    };
  }
  if (heroClass === 'fighter') {
    return {
      perkTitle: 'Arena-Beute',
      discountCategory: 'gaming',
      discountPct: 5,
      bonusDesc: '-5% auf Gaming & Medien + Boss-Fights geben doppelte Truhen-Ladung (+2)',
      chestBonusOnBoss: 1,
      chestBonusOnWorkflow: 0,
      wisdomDiscount: 0,
      luckBonusPct: 4,
    };
  }
  if (heroClass === 'architect') {
    return {
      perkTitle: 'Atelier-Genuss',
      discountCategory: 'treat',
      discountPct: 5,
      bonusDesc: '-5% auf Genuss & Snacks + +6% Schatz-Glück',
      chestBonusOnBoss: 0,
      chestBonusOnWorkflow: 0,
      wisdomDiscount: 0,
      luckBonusPct: 6,
    };
  }
  if (heroClass === 'chronicler') {
    return {
      perkTitle: 'Weisheits-Tausch',
      discountCategory: 'lifestyle',
      discountPct: 0,
      bonusDesc: '-1 ✨ bei Weisheits-Belohnungen (min. 1 ✨) + +10% Schatz-Glück',
      chestBonusOnBoss: 0,
      chestBonusOnWorkflow: 0,
      wisdomDiscount: 1,
      luckBonusPct: 10,
    };
  }
  return {
    perkTitle: 'Basis-Abenteurer',
    discountCategory: 'lifestyle',
    discountPct: 0,
    bonusDesc: 'Wähle im Skilltree eine Klasse für deinen eigenen Shop-Vorteil.',
    chestBonusOnBoss: 0,
    chestBonusOnWorkflow: 0,
    wisdomDiscount: 0,
    luckBonusPct: 0,
  };
}

export function hashDateSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface DailyMerchantState {
  date: string;
  merchantName: string;
  greeting: string;
  dealItemId: string;
  dealDiscountPct: number;
}

const MERCHANT_THEMES = [
  {
    merchantName: 'Fynns Fokus-Markt',
    greeting: '„Schlau gelernt heute? Hier wartet dein faires Extra für den Feierabend.“',
  },
  {
    merchantName: 'Ollies Gemütlichkeits-Basar',
    greeting: '„Kopf & Herz brauchen Ausgleich — such dir etwas Wohltuendes aus!“',
  },
  {
    merchantName: 'Goldener Kompass-Tag',
    greeting: '„Heute weht ein frischer Wind über den Marktplatz. Ein Angebot ist besonders günstig!“',
  },
  {
    merchantName: 'Überraschungs-Tauschtag',
    greeting: '„Neugierig, was heute glitzert? Check die Truhe und meinen Geheim-Hinweis!“',
  },
  {
    merchantName: 'Ruhe-Oase am Hafen',
    greeting: '„Erst konzentriert abhaken, dann ohne jedes schlechte Gewissen geniessen.“',
  },
  {
    merchantName: 'Abenteurer-Markt',
    greeting: '„Deine verdienten Münzen sind echte Lebenszeit-Gutscheine. Wähle weise!“',
  },
];

export function getDailyMerchantState(dateStr: string): DailyMerchantState {
  const seed = hashDateSeed(`merchant:${dateStr}`);
  const theme = MERCHANT_THEMES[seed % MERCHANT_THEMES.length];
  const eligibleDeals = REAL_LIFE_REWARD_CATALOG.filter(
    (item) => item.category !== 'epic' && item.category !== 'surprise'
  );
  const dealItem = eligibleDeals[(seed >>> 3) % eligibleDeals.length] ?? eligibleDeals[0];
  const dealDiscountPct = (seed % 2 === 0) ? 10 : 15;

  return {
    date: dateStr,
    merchantName: theme.merchantName,
    greeting: theme.greeting,
    dealItemId: dealItem.id,
    dealDiscountPct,
  };
}

export interface EffectivePriceResult {
  baseCoins: number;
  finalCoins: number;
  baseWisdom: number;
  finalWisdom: number;
  totalDiscountPct: number;
  appliedTags: string[];
  couponApplied: boolean;
}

export function computeEffectiveRealLifePrice(
  item: RealLifeRewardDef,
  options: {
    skillRealLifeDiscountPct: number;
    farmShopDiscountPct?: number;
    heroClass?: HeroClassId | null;
    dailyMerchantDeal?: DailyMerchantState | null;
    dailyCoupon?: DailyShopCoupon | null;
    todayStr?: string;
  }
): EffectivePriceResult {
  const todayStr = options.todayStr ?? new Date().toISOString().slice(0, 10);
  const affinity = getHeroClassShopAffinity(options.heroClass);
  const appliedTags: string[] = [];

  let rawDiscount = Math.max(0, options.skillRealLifeDiscountPct);
  if (rawDiscount > 0) {
    appliedTags.push(`Skilltree -${rawDiscount}%`);
  }

  const farmDiscount = Math.max(0, options.farmShopDiscountPct ?? 0);
  if (farmDiscount > 0) {
    rawDiscount += farmDiscount;
    appliedTags.push(`Handelsposten -${farmDiscount}%`);
  }

  if (affinity.discountPct > 0 && affinity.discountCategory === item.category) {
    rawDiscount += affinity.discountPct;
    appliedTags.push(`${affinity.perkTitle} -${affinity.discountPct}%`);
  }

  if (options.dailyMerchantDeal && options.dailyMerchantDeal.dealItemId === item.id) {
    rawDiscount += options.dailyMerchantDeal.dealDiscountPct;
    appliedTags.push(`Tages-Deal -${options.dailyMerchantDeal.dealDiscountPct}%`);
  }

  let couponApplied = false;
  if (
    options.dailyCoupon &&
    options.dailyCoupon.date === todayStr &&
    !options.dailyCoupon.used &&
    item.category !== 'surprise'
  ) {
    rawDiscount += options.dailyCoupon.discountPct;
    appliedTags.push(`Coupon -${options.dailyCoupon.discountPct}%`);
    couponApplied = true;
  }

  const totalDiscountPct = Math.min(MAX_COMBINED_REAL_LIFE_DISCOUNT_PCT, rawDiscount);
  const finalCoins =
    totalDiscountPct > 0
      ? Math.max(
          Math.min(MIN_REAL_LIFE_COIN_PRICE, item.coinCost),
          Math.round(item.coinCost * (1 - totalDiscountPct / 100))
        )
      : item.coinCost;

  const baseWisdom = item.wisdomCost ?? 0;
  const finalWisdom =
    baseWisdom >= 2 && affinity.wisdomDiscount > 0
      ? Math.max(1, baseWisdom - affinity.wisdomDiscount)
      : baseWisdom;

  return {
    baseCoins: item.coinCost,
    finalCoins,
    baseWisdom,
    finalWisdom,
    totalDiscountPct,
    appliedTags,
    couponApplied,
  };
}

export function getRealLifePurchaseUsage(
  item: RealLifeRewardDef,
  purchaseLog: Array<{ rewardId: string; timestamp: string }> | undefined,
  now = new Date()
): { used: number; remaining: number; max: number; canBuyByLimit: boolean } {
  const log = purchaseLog ?? [];
  const todayStr = now.toISOString().slice(0, 10);
  const weekCutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let used = 0;
  for (const entry of log) {
    if (entry.rewardId !== item.id) continue;
    if (item.limitPeriod === 'day') {
      if (entry.timestamp.slice(0, 10) === todayStr) used += 1;
    } else {
      const ts = Date.parse(entry.timestamp);
      if (!Number.isNaN(ts) && ts >= weekCutoffMs) used += 1;
    }
  }

  const max = Math.max(1, item.limitCount);
  const remaining = Math.max(0, max - used);
  return {
    used,
    remaining,
    max,
    canBuyByLimit: remaining > 0,
  };
}

export function estimateStudyMinutesForCost(coinCost: number): number {
  return Math.max(15, Math.round((coinCost / 20) * 60));
}

export interface DailyBountyState {
  id: string;
  title: string;
  description: string;
  metricKey: keyof Pick<
    DailyActionTracker,
    'workflowSteps' | 'pendenzenDone' | 'arenaDone' | 'personalDone'
  >;
  target: number;
  current: number;
  progressPct: number;
  completed: boolean;
  claimed: boolean;
  rewardPreview: string;
  rewardVoucherTemplate: {
    rewardId: string;
    title: string;
    subtitle: string;
    category: RealLifeRewardCategory;
    icon: string;
    durationMinutes?: number;
  };
  bonusCoins: number;
  bonusXp: number;
  bonusWisdomSparks: number;
}

export function getDailyDirectBounty(state: LearningState, dateStr: string): DailyBountyState {
  const focusRealm: FocusRealm = state.profile.focusRealm ?? 'both';
  const tracker: DailyActionTracker =
    state.profile.dailyActionTracker?.date === dateStr
      ? state.profile.dailyActionTracker
      : {
          date: dateStr,
          workflowSteps: 0,
          pendenzenDone: 0,
          arenaDone: 0,
          personalDone: 0,
          chestCharge: 0,
        };
  const hasOpenPendenzen = (state.pendenzen ?? []).some((p) => p.status !== 'done');
  const claimed = (state.profile.claimedBountyDates ?? []).includes(dateStr);

  const candidates: Array<
    Omit<DailyBountyState, 'current' | 'progressPct' | 'completed' | 'claimed'>
  > = [];

  if (focusRealm !== 'personal') {
    candidates.push({
      id: `bounty-${dateStr}-workflow`,
      title: '2 Workflow-Schritte heute abhaken',
      description: 'Schliesse heute 2 echte Schritte im 5-Schritte-Lernablauf ab und kassiere sofort Gaming-Zeit.',
      metricKey: 'workflowSteps',
      target: 2,
      rewardPreview: 'Direkt: 15 Min. Gaming-Pass + 4 Münzen',
      rewardVoucherTemplate: {
        rewardId: 'bounty-gaming-15',
        title: '15 Min. Direkt-Gaming-Pass',
        subtitle: 'Direkt verdient durch 2 Workflow-Schritte',
        category: 'gaming',
        icon: '🎮',
        durationMinutes: 15,
      },
      bonusCoins: 4,
      bonusXp: 10,
      bonusWisdomSparks: 0,
    });

    candidates.push({
      id: `bounty-${dateStr}-arena`,
      title: '2 Arena-Gefechte oder Recalls bestehen',
      description: 'Absolviere heute 2 Boss-Fights, Curveball-Transfers, Teddy-Coach oder Spaced-Rep-Reviews.',
      metricKey: 'arenaDone',
      target: 2,
      rewardPreview: 'Direkt: Barista-Pause-Gutschein + 5 Münzen',
      rewardVoucherTemplate: {
        rewardId: 'bounty-barista',
        title: 'Barista-Pause (Direkt-Belohnung)',
        subtitle: 'Verdient durch aktiven Abruf in der Arena',
        category: 'treat',
        icon: '☕',
        durationMinutes: 15,
      },
      bonusCoins: 5,
      bonusXp: 12,
      bonusWisdomSparks: 0,
    });

    if (hasOpenPendenzen) {
      candidates.push({
        id: `bounty-${dateStr}-pendenz`,
        title: '1 offene Pendenz heute abräumen',
        description: 'Schliesse eine deiner fälligen Abgaben, Vorträge oder Aufgaben ab → sofort Gaming-Pass!',
        metricKey: 'pendenzenDone',
        target: 1,
        rewardPreview: 'Direkt: 15 Min. Gaming-Pass + 4 Münzen',
        rewardVoucherTemplate: {
          rewardId: 'bounty-gaming-15-pend',
          title: '15 Min. Direkt-Gaming-Pass',
          subtitle: 'Direkt verdient durch erledigte Pendenz',
          category: 'gaming',
          icon: '🕹️',
          durationMinutes: 15,
        },
        bonusCoins: 4,
        bonusXp: 12,
        bonusWisdomSparks: 0,
      });
    }
  }

  if (focusRealm !== 'study') {
    candidates.push({
      id: `bounty-${dateStr}-personal`,
      title: '2 Bibelverse oder Buch-Facts meistern',
      description: 'Übe heute 2 Bibelverse oder Buch-Facts für Ruhe, Tiefgang & direkte Freizeit-Belohnung.',
      metricKey: 'personalDone',
      target: 2,
      rewardPreview: 'Direkt: 15 Min. Freizeit-Auszeit + 1 ✨',
      rewardVoucherTemplate: {
        rewardId: 'bounty-chill-15',
        title: '15 Min. Freizeit-Auszeit',
        subtitle: 'Direkt verdient durch Bibel & Bücher',
        category: 'lifestyle',
        icon: '🌿',
        durationMinutes: 15,
      },
      bonusCoins: 3,
      bonusXp: 10,
      bonusWisdomSparks: 1,
    });
  }

  const seed = hashDateSeed(`bounty:${dateStr}:${focusRealm}`);
  const picked = candidates[seed % candidates.length] ?? candidates[0];
  const current = Math.min(picked.target, tracker[picked.metricKey] ?? 0);
  const progressPct = Math.round((current / Math.max(1, picked.target)) * 100);

  return {
    ...picked,
    current,
    progressPct,
    completed: current >= picked.target,
    claimed,
  };
}

export interface MysteryRewardRoll {
  rarity: 'common' | 'uncommon' | 'rare';
  title: string;
  detail: string;
  voucherTemplate?: {
    rewardId: string;
    title: string;
    subtitle: string;
    category: RealLifeRewardCategory;
    icon: string;
    durationMinutes?: number;
  };
  coins: number;
  xp: number;
  wisdomSparks: number;
  coupon?: { discountPct: number; label: string };
}

export function rollMysteryChestReward(
  luckPct: number,
  choiceIndex: number,
  salt = ''
): MysteryRewardRoll {
  const seed = hashDateSeed(`chest:${Date.now()}:${choiceIndex}:${salt}:${Math.random()}`);
  const roll = (seed % 1000) / 10; // 0.0 .. 99.9
  const rareThreshold = Math.min(30, 12 + luckPct * 0.65);
  const uncommonThreshold = Math.min(68, 42 + luckPct * 0.55);

  if (roll < rareThreshold) {
    if (seed % 2 === 0) {
      return {
        rarity: 'rare',
        title: 'Seltener Fund: 25 Min. Wunsch-Auszeit + 6 Münzen!',
        detail: 'Du wählst frei: 25 Min. Gaming, Serie oder Hobby — plus 6 Bonus-Münzen.',
        voucherTemplate: {
          rewardId: 'chest-wish-25',
          title: '25 Min. Wunsch-Auszeit (Truhen-Fund)',
          subtitle: 'Gaming, Serie oder Kreativ-Pause — frei wählbar',
          category: 'gaming',
          icon: '👑',
          durationMinutes: 25,
        },
        coins: 6,
        xp: 16,
        wisdomSparks: 0,
      };
    }
    return {
      rarity: 'rare',
      title: 'Schatz-Jackpot: +14 Münzen & +2 ✨ Weisheits-Funken!',
      detail: 'Starker Beutezug für deine Insel und den Real-Life Shop.',
      coins: 14,
      xp: 18,
      wisdomSparks: 2,
    };
  }

  if (roll < rareThreshold + uncommonThreshold) {
    const pick = seed % 3;
    if (pick === 0) {
      return {
        rarity: 'uncommon',
        title: '15 Min. Gaming-Pass gefunden!',
        detail: 'Liegt ab sofort direkt in deinem Gutschein-Rucksack bereit.',
        voucherTemplate: {
          rewardId: 'chest-gaming-15-u',
          title: '15 Min. Gaming-Pass (Schatztruhe)',
          subtitle: 'Verdient durch 6 echte Lernaktionen',
          category: 'gaming',
          icon: '🎮',
          durationMinutes: 15,
        },
        coins: 3,
        xp: 10,
        wisdomSparks: 0,
      };
    }
    if (pick === 1) {
      return {
        rarity: 'uncommon',
        title: 'Lieblings-Snack-Gutschein!',
        detail: 'Hol dir heute einen feinen Snack oder Schoggi ohne schlechtes Gewissen.',
        voucherTemplate: {
          rewardId: 'chest-snack',
          title: 'Lieblings-Snack (Schatztruhe)',
          subtitle: 'Verdiente Genuss-Belohnung aus der Truhe',
          category: 'treat',
          icon: '🍫',
        },
        coins: 2,
        xp: 10,
        wisdomSparks: 0,
      };
    }
    return {
      rarity: 'uncommon',
      title: '10% Tages-Shop-Coupon + 7 Münzen!',
      detail: 'Gilt heute auf deinen nächsten Kauf im Real-Life Shop.',
      coins: 7,
      xp: 10,
      wisdomSparks: 1,
      coupon: { discountPct: 10, label: 'Truhen-Coupon (-10% heute)' },
    };
  }

  const commonPick = seed % 3;
  if (commonPick === 0) {
    return {
      rarity: 'common',
      title: '10 Min. Mini-Gaming-Pass!',
      detail: 'Eine knackige kurze Spielrunde als verdiente Pause.',
      voucherTemplate: {
        rewardId: 'chest-gaming-10',
        title: '10 Min. Mini-Gaming-Pass',
        subtitle: 'Aus deiner täglichen Schatztruhe',
        category: 'gaming',
        icon: '🎮',
        durationMinutes: 10,
      },
      coins: 2,
      xp: 8,
      wisdomSparks: 0,
    };
  }
  if (commonPick === 1) {
    return {
      rarity: 'common',
      title: 'Barista-Pause-Gutschein!',
      detail: 'Spezial-Kaffee, Tee oder Kakao + 15 Min. durchatmen.',
      voucherTemplate: {
        rewardId: 'chest-barista',
        title: 'Barista-Pause (Schatztruhe)',
        subtitle: 'Kaffee-, Tee- oder Kakao-Auszeit',
        category: 'treat',
        icon: '☕',
        durationMinutes: 15,
      },
      coins: 2,
      xp: 8,
      wisdomSparks: 0,
    };
  }
  return {
    rarity: 'common',
    title: 'Münz-Beutel: +9 Münzen & +14 XP!',
    detail: 'Solider Nachschub für deine Insel oder den nächsten Shop-Wunsch.',
    coins: 9,
    xp: 14,
    wisdomSparks: 1,
  };
}

export function rollMysteryBagReward(luckPct: number): MysteryRewardRoll {
  const seed = hashDateSeed(`bag:${Date.now()}:${Math.random()}`);
  const roll = (seed % 1000) / 10;
  const jackThreshold = Math.min(30, 16 + luckPct * 0.6);

  if (roll < jackThreshold) {
    if (seed % 2 === 0) {
      return {
        rarity: 'rare',
        title: 'Volltreffer: 25 Min. Gaming-Pass + 4 Münzen Cashback!',
        detail: 'Fynns Überraschungs-Beutel war heute richtig grosszügig!',
        voucherTemplate: {
          rewardId: 'bag-gaming-25',
          title: '25 Min. Gaming-Pass (Wundertüte)',
          subtitle: 'Glückstreffer aus Fynns Überraschungs-Beutel',
          category: 'gaming',
          icon: '🎮',
          durationMinutes: 25,
        },
        coins: 4,
        xp: 8,
        wisdomSparks: 0,
      };
    }
    return {
      rarity: 'rare',
      title: 'Genuss-Treffer: Lieblings-Snack + 10% Tages-Coupon!',
      detail: 'Ein leckerer Snack plus 10% Rabatt auf deinen nächsten Shop-Kauf heute.',
      voucherTemplate: {
        rewardId: 'bag-snack',
        title: 'Lieblings-Snack (Wundertüte)',
        subtitle: 'Aus Fynns Überraschungs-Beutel',
        category: 'treat',
        icon: '🍫',
      },
      coins: 2,
      xp: 8,
      wisdomSparks: 1,
      coupon: { discountPct: 10, label: 'Wundertüten-Coupon (-10% heute)' },
    };
  }

  const pick = seed % 4;
  if (pick === 0) {
    return {
      rarity: 'uncommon',
      title: '20 Min. Gaming-Pass!',
      detail: 'Fairer Gegenwert im Rucksack — direkt spielbereit.',
      voucherTemplate: {
        rewardId: 'bag-gaming-20',
        title: '20 Min. Gaming-Pass (Wundertüte)',
        subtitle: 'Aus Fynns Überraschungs-Beutel',
        category: 'gaming',
        icon: '🕹️',
        durationMinutes: 20,
      },
      coins: 0,
      xp: 6,
      wisdomSparks: 0,
    };
  }
  if (pick === 1) {
    return {
      rarity: 'uncommon',
      title: 'Barista-Pause + 4 Münzen Bonus!',
      detail: 'Dein Lieblingsgetränk plus 4 Münzen zurück in die Kasse.',
      voucherTemplate: {
        rewardId: 'bag-barista',
        title: 'Barista-Pause (Wundertüte)',
        subtitle: 'Aus Fynns Überraschungs-Beutel',
        category: 'treat',
        icon: '☕',
        durationMinutes: 15,
      },
      coins: 4,
      xp: 6,
      wisdomSparks: 0,
    };
  }
  if (pick === 2) {
    return {
      rarity: 'common',
      title: '15 Min. Gaming-Pass + 3 Münzen!',
      detail: 'Eine knackige Spielrunde plus kleines Münz-Extra.',
      voucherTemplate: {
        rewardId: 'bag-gaming-15',
        title: '15 Min. Gaming-Pass (Wundertüte)',
        subtitle: 'Aus Fynns Überraschungs-Beutel',
        category: 'gaming',
        icon: '🎮',
        durationMinutes: 15,
      },
      coins: 3,
      xp: 6,
      wisdomSparks: 0,
    };
  }
  return {
    rarity: 'common',
    title: '25 Min. Musik-Chill / Power-Nap + 10% Coupon!',
    detail: 'Entspannung für den Kopf und ein 10%-Rabatt-Coupon für heute.',
    voucherTemplate: {
      rewardId: 'bag-chill-25',
      title: '25 Min. Musik-Chill / Power-Nap',
      subtitle: 'Aus Fynns Überraschungs-Beutel',
      category: 'lifestyle',
      icon: '🎧',
      durationMinutes: 25,
    },
    coins: 2,
    xp: 6,
    wisdomSparks: 0,
    coupon: { discountPct: 10, label: 'Wundertüten-Coupon (-10% heute)' },
  };
}

export interface DailyDiscoverySpot {
  date: string;
  view: ActiveView;
  viewLabel: string;
  title: string;
  hintForCompass: string;
  flavorText: string;
  rewardKind: 'coins' | 'voucher' | 'sparks';
}

const DISCOVERY_SPOTS: Array<Omit<DailyDiscoverySpot, 'date'>> = [
  {
    view: 'world',
    viewLabel: 'Meine Lern-Insel',
    title: 'Funkelnde Flaschenpost am Inselstrand',
    hintForCompass: 'Fynn hat heute etwas Glitzerndes am Strand deiner Lern-Insel entdeckt…',
    flavorText: 'Zwischen den Wellen deiner Lern-Insel ist heute eine kleine Schatz-Flaschenpost angespült worden!',
    rewardKind: 'coins',
  },
  {
    view: 'skills',
    viewLabel: 'Skilltree & Achievements',
    title: 'Versteckter Sternen-Splitter im Skilltree',
    hintForCompass: 'Zwischen den Konstellationen im Skilltree schimmert heute ein geheimer Splitter…',
    flavorText: 'Ollie hat zwischen deinen Sternen-Knoten einen kleinen Bonus-Fund erspäht!',
    rewardKind: 'voucher',
  },
  {
    view: 'map',
    viewLabel: 'Weltkarte & Themen',
    title: 'Geheimer Kompass-Stein auf der Weltkarte',
    hintForCompass: 'Auf der Themen-Weltkarte liegt heute ein kleiner Entdecker-Fund verborgen…',
    flavorText: 'Wer seine Themen-Landschaft erkundet, wird belohnt — ein glänzender Wegstein!',
    rewardKind: 'coins',
  },
  {
    view: 'shop',
    viewLabel: 'Real-Life Shop',
    title: 'Fynns verstecktes Dankeschön-Kästchen',
    hintForCompass: 'Im Real-Life Shop hat Fynn heute eine winzige Extra-Überraschung versteckt…',
    flavorText: 'Schön, dass du vorbeischaust — hier liegt ein kleiner Gutschein-Funke für dich!',
    rewardKind: 'voucher',
  },
  {
    view: 'compass',
    viewLabel: 'Zentrale',
    title: 'Morgen-Tau-Funke in der Zentrale',
    hintForCompass: 'Direkt hier in der Zentrale glitzert heute ein kleiner Geheim-Funke!',
    flavorText: 'Ein ruhiger Start lohnt sich — nimm diesen kleinen Bonus mit in deinen Tag!',
    rewardKind: 'sparks',
  },
];

export function getDailyDiscoverySpot(dateStr: string, focusRealm: FocusRealm): DailyDiscoverySpot {
  const pool =
    focusRealm === 'personal'
      ? DISCOVERY_SPOTS.filter((s) => s.view !== 'map')
      : DISCOVERY_SPOTS;
  const seed = hashDateSeed(`discovery:${dateStr}:${focusRealm}`);
  const picked = pool[seed % pool.length] ?? pool[0];
  return {
    ...picked,
    date: dateStr,
  };
}

export function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface WeeklyRaidState {
  weekKey: string;
  title: string;
  description: string;
  icon: string;
  current: number;
  target: number;
  progressPct: number;
  completed: boolean;
  claimed: boolean;
  rewardXp: number;
  rewardCoins: number;
  rewardStreakShields: number;
}

export function getWeeklyRaidState(state: LearningState, date = new Date()): WeeklyRaidState {
  const weekKey = getIsoWeekKey(date);
  const tracker =
    state.profile.weeklyActionTracker?.weekKey === weekKey
      ? state.profile.weeklyActionTracker
      : {
          weekKey,
          workflowSteps: 0,
          bossWins: 0,
          focusSprints: 0,
          pendenzenDone: 0,
          totalActions: 0,
        };
  const claimed = (state.profile.claimedWeeklyChallengeKeys ?? []).includes(weekKey);
  const pool = [
    {
      title: 'Wochen-Raid: 8 echte Lernaktionen',
      description: 'Schliesse diese Woche 8 echte Lernschritte, Fokus-Sprints, Pendenzen oder Arena-Runden ab.',
      icon: '⚔️',
      current: tracker.totalActions,
      target: 8,
    },
    {
      title: 'Deep-Work-Raid: 3 Fokus-Sprints',
      description: 'Absolviere diese Woche 3 konzentrierte Fokus-Sprints (15, 25 oder 45 Min.).',
      icon: '⏱️',
      current: tracker.focusSprints,
      target: 3,
    },
    {
      title: 'Struktur-Raid: 6 Workflow-Schritte',
      description: 'Hake diese Woche 6 Schritte im 5-Schritte-Lernablauf ab.',
      icon: '🗺️',
      current: tracker.workflowSteps,
      target: 6,
    },
  ];
  const seed = hashDateSeed(`weekly:${weekKey}`);
  const picked = pool[seed % pool.length] ?? pool[0];
  const current = Math.min(picked.target, picked.current);
  return {
    weekKey,
    title: picked.title,
    description: picked.description,
    icon: picked.icon,
    current,
    target: picked.target,
    progressPct: Math.round((current / Math.max(1, picked.target)) * 100),
    completed: current >= picked.target,
    claimed,
    rewardXp: 35,
    rewardCoins: 20,
    rewardStreakShields: 1,
  };
}
