import { createInitialLearningState } from './starterData';
import { getIsoWeekKey } from './realLifeShop';
import { LearningState } from '../types/learning';
import { getLevelInfo } from '../utils/spacedRepetition';

export type DemoScenarioId = 'fresh' | 'midgame' | 'endgame';

export interface EconomyBenchmarkRow {
  label: string;
  timeframe: string;
  xpRange: string;
  coinsRange: string;
  whatItBuys: string;
}

export const ECONOMY_BENCHMARKS: EconomyBenchmarkRow[] = [
  {
    label: '1 Fokus-Stunde (Workflow + 25m Sprint)',
    timeframe: '~60 Min.',
    xpRange: '55 – 75 XP',
    coinsRange: '18 – 24 M',
    whatItBuys: '≈ 1× Power-Nap (25 M) oder ½ Gaming-Pass',
  },
  {
    label: '1 normaler Lerntag (2–2,5 Std.)',
    timeframe: '1 Tag',
    xpRange: '130 – 185 XP',
    coinsRange: '42 – 58 M',
    whatItBuys: '1× 20 Min. Gaming-Pass (45 M) oder Barista + Spareinlage',
  },
  {
    label: '1 starke Lernwoche (5 Lerntage)',
    timeframe: '1 Woche',
    xpRange: '700 – 950 XP',
    coinsRange: '220 – 310 M',
    whatItBuys: 'Alltags-Pausen + 1 grosses Wochen-Special ODER 1–2 Insel-Bauwerke',
  },
  {
    label: 'Komplette Lern-Insel + Gear (12 Items)',
    timeframe: '1 Semester',
    xpRange: 'Level 10 – 14',
    coinsRange: '4.170 M gesamt',
    whatItBuys: 'Langfristiges Semester-Ziel neben fairen Real-Life-Belohnungen',
  },
];

function getDemoDate(dayOffset = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return d;
}

export function buildDemoState(scenario: DemoScenarioId, dayOffset = 0): LearningState {
  const base = createInitialLearningState();
  const demoDate = getDemoDate(dayOffset);
  const todayStr = demoDate.toISOString().slice(0, 10);
  const nowIso = demoDate.toISOString();
  const weekKey = getIsoWeekKey(demoDate);

  base.profile.lastActiveDate = todayStr;
  base.profile.questsDate = todayStr;
  base.profile.dailyActionTracker = {
    date: todayStr,
    workflowSteps: 0,
    pendenzenDone: 0,
    arenaDone: 0,
    personalDone: 0,
    chestCharge: 0,
  };
  base.profile.dailyCombo = { date: todayStr, count: 0 };
  base.profile.weeklyActionTracker = {
    weekKey,
    workflowSteps: 0,
    bossWins: 0,
    focusSprints: 0,
    pendenzenDone: 0,
    totalActions: 0,
  };

  if (scenario === 'fresh') {
    return {
      ...base,
      updatedAt: nowIso,
    };
  }

  if (scenario === 'midgame') {
    const xp = 820;
    const lvl = getLevelInfo(xp).level;
    const tomorrowIso = new Date(demoDate.getTime() + 24 * 60 * 60 * 1000).toISOString();

    return {
      ...base,
      updatedAt: nowIso,
      profile: {
        ...base.profile,
        xp,
        level: lvl,
        coins: 115,
        wisdomSparks: 5,
        streakDays: 6,
        streakFreezes: 1,
        heroClass: 'architect',
        unlockedSkillIds: [
          'core-awakening',
          'foundation-t1',
          'mindmap-t1',
          'mindmap-t2a',
          'reallife-t1',
        ],
        spentSkillPoints: 5,
        bonusSkillPoints: 4,
        activeProfileFrame: 'ember_pulse',
        equippedKnightGear: {
          shield: 'shield_guardian',
          sword: 'sword_quill',
          cape: 'cape_traveler',
          lantern: 'lantern_ember',
          boots: 'boots_feather',
        },
        unlockedWorldItems: ['campfire', 'fox_den'],
        islandFarm: {
          resources: {
            grain: 11,
            wood: 9,
            stone: 6,
            runes: 5,
            sparks: 5,
          },
          seeds: {
            gold_wheat: 4,
            star_herb: 2,
            ember_berry: 1,
          },
          plots: [
            { id: 'plot-1', cropId: 'gold_wheat', growth: 3, maxGrowth: 3, plantedAt: nowIso, lastWateredDate: null },
            { id: 'plot-2', cropId: 'star_herb', growth: 4, maxGrowth: 4, plantedAt: nowIso, lastWateredDate: null },
            { id: 'plot-3', cropId: 'iron_sapling', growth: 2, maxGrowth: 4, plantedAt: nowIso, lastWateredDate: null },
            { id: 'plot-4', cropId: 'rune_moss', growth: 3, maxGrowth: 5, plantedAt: nowIso, lastWateredDate: null },
            { id: 'plot-5', cropId: null, growth: 0, maxGrowth: 3, plantedAt: null, lastWateredDate: null },
            { id: 'plot-6', cropId: null, growth: 0, maxGrowth: 3, plantedAt: null, lastWateredDate: null },
          ],
          buildings: {
            homestead: 1,
            smithy: 1,
            library: 1,
            sanctuary: 0,
            tavern: 1,
            trading_post: 1,
          },
          ownedDecorIds: ['decor_lantern_post', 'decor_flower_bed', 'decor_knight_banner'],
          placedDecor: [
            { slotId: 'slot-camp-left', decorId: 'decor_lantern_post' },
            { slotId: 'slot-farm-edge', decorId: 'decor_flower_bed' },
            { slotId: 'slot-camp-right', decorId: 'decor_knight_banner' },
          ],
          companionSlots: {
            fynn: 'slot-companion-a',
            ollie: 'slot-companion-b',
          },
          activeBuffs: [
            {
              id: 'tavern_feast_xp',
              label: 'Ernte-Eintopf (+12 % XP)',
              remainingCharges: 3,
            },
          ],
          expeditionTorches: 3,
          minigameLoadoutBonus: {
            bladeOilCharges: 2,
            shieldPolishCharges: 1,
            lanternWickCharges: 0,
          },
          totalHarvests: 5,
          lastDailyWaterDate: null,
        },
        focusSprintsCompleted: 3,
        fynnBondXp: 25,
        dailyCombo: { date: todayStr, count: 3 },
        dailyActionTracker: {
          date: todayStr,
          workflowSteps: 1,
          pendenzenDone: 0,
          arenaDone: 1,
          personalDone: 1,
          chestCharge: 5, // 1 Aktion bis 6/6 Schatztruhe!
        },
        weeklyActionTracker: {
          weekKey,
          workflowSteps: 5,
          bossWins: 1,
          focusSprints: 2,
          pendenzenDone: 2,
          totalActions: 7, // 1 Aktion bis Wochen-Raid!
        },
        bossHistory: [
          {
            id: 'demo-boss-1',
            title: 'Gebiets-Boss: Morphologie & Wortbildung',
            subjectId: 'ph-nms',
            topicIds: ['ling-01', 'ling-02'],
            score: 4,
            total: 5,
            ratio: 0.8,
            passed: true,
            timestamp: nowIso,
          },
        ],
        bossTrophies: [
          {
            id: 'demo-trophy-1',
            title: 'Gebiets-Boss: Morphologie & Wortbildung',
            earnedAt: nowIso,
            score: 4,
            total: 5,
          },
        ],
        realLifeVouchers: [
          {
            id: 'demo-vch-1',
            rewardId: 'rl-gaming-20',
            title: '20 Min. Gaming-Pass',
            subtitle: 'Demo-Gutschein im Rucksack — direkt testbar!',
            category: 'gaming',
            icon: '🎮',
            durationMinutes: 20,
            source: 'shop',
            acquiredAt: nowIso,
            redeemedAt: null,
          },
        ],
        activityLog: [
          {
            id: 'demo-act-1',
            timestamp: nowIso,
            type: 'workflow',
            label: 'Mindmap: Sprache & Kommunikation',
            xpEarned: 21,
          },
          {
            id: 'demo-act-2',
            timestamp: nowIso,
            type: 'boss',
            label: 'Boss-Fight: 4/5 richtig',
            xpEarned: 22,
          },
        ],
      },
      topicProgress: {
        'ling-01': {
          topicId: 'ling-01',
          status: 'mastered',
          mastery: 84,
          easeFactor: 2.5,
          intervalDays: 4,
          repetitions: 2,
          nextReviewAt: tomorrowIso,
          lastReviewedAt: nowIso,
          exploredBranchIds: [],
          starredBranchIds: [],
          completedLernziele: [0, 1],
          personalBranches: [],
          personalNotes: 'Demo-Notiz: Organon-Modell nach Bühler sitzt!',
          masteredPrimitives: [],
          workflowSteps: {
            pre_study: true,
            mindmap: true,
            seminar_details: true,
            skin_mindmap: true,
            curveballs_flashcards: true,
          },
          skinningChecklist: {
            grouped: true,
            reflective: true,
            interconnected: true,
            non_verbal: true,
            directional: true,
            emphasized: true,
          },
          confidence: 4,
          memorized: true,
          curveballsPassed: 3,
          curveballsAttempted: 4,
        },
        'ling-02': {
          topicId: 'ling-02',
          status: 'exploring',
          mastery: 52,
          easeFactor: 2.5,
          intervalDays: 2,
          repetitions: 1,
          nextReviewAt: tomorrowIso,
          lastReviewedAt: nowIso,
          exploredBranchIds: [],
          starredBranchIds: [],
          completedLernziele: [0],
          personalBranches: [],
          personalNotes: '',
          masteredPrimitives: [],
          workflowSteps: {
            pre_study: true,
            mindmap: true,
            seminar_details: false,
            skin_mindmap: false,
            curveballs_flashcards: false,
          },
          confidence: 3,
          curveballsPassed: 2,
          curveballsAttempted: 3,
        },
      },
      pendenzen: base.pendenzen.map((p, idx) =>
        idx < 2 ? { ...p, status: 'done', completedAt: nowIso } : p
      ),
    };
  }

  // Endgame scenario
  const xp = 4150;
  const lvl = getLevelInfo(xp).level;
  const tomorrowIso = new Date(demoDate.getTime() + 48 * 60 * 60 * 1000).toISOString();

  return {
    ...base,
    updatedAt: nowIso,
    profile: {
      ...base.profile,
      xp,
      level: lvl,
      coins: 295,
      wisdomSparks: 14,
      streakDays: 19,
      streakFreezes: 2,
      heroClass: 'fighter',
      unlockedSkillIds: [
        'core-awakening',
        'foundation-t1',
        'foundation-t2a',
        'mindmap-t1',
        'mindmap-t2a',
        'mindmap-t2b',
        'mindmap-t3a',
        'memory-t1',
        'memory-t2a',
        'memory-t3a',
        'arena-t1',
        'arena-t2a',
        'arena-t2b',
        'arena-t3a',
        'arena-t3b',
        'world-t1',
        'world-t2a',
        'reallife-t1',
      ],
      spentSkillPoints: 30,
      bonusSkillPoints: 28,
      activeProfileFrame: 'rune_orbit',
      activeHeaderCrest: 'crimson_blades',
      activeIslandWeather: 'aurora',
      unlockedWorldItems: [
        'campfire',
        'fox_den',
        'garden_sanctuary',
        'mindmap_tent',
        'script_library',
        'fynn_scarf',
      ],
      islandFarm: {
        resources: {
          grain: 22,
          wood: 18,
          stone: 14,
          runes: 13,
          sparks: 12,
        },
        seeds: {
          gold_wheat: 6,
          star_herb: 4,
          ember_berry: 3,
        },
        plots: [
          { id: 'plot-1', cropId: 'ember_berry', growth: 6, maxGrowth: 6, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-2', cropId: 'rune_moss', growth: 5, maxGrowth: 5, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-3', cropId: 'star_herb', growth: 4, maxGrowth: 4, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-4', cropId: 'gold_wheat', growth: 3, maxGrowth: 3, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-5', cropId: 'iron_sapling', growth: 2, maxGrowth: 4, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-6', cropId: 'ember_berry', growth: 4, maxGrowth: 6, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-7', cropId: 'gold_wheat', growth: 1, maxGrowth: 3, plantedAt: nowIso, lastWateredDate: null },
          { id: 'plot-8', cropId: null, growth: 0, maxGrowth: 3, plantedAt: null, lastWateredDate: null },
          { id: 'plot-9', cropId: null, growth: 0, maxGrowth: 3, plantedAt: null, lastWateredDate: null },
        ],
        buildings: {
          homestead: 3,
          smithy: 2,
          library: 2,
          sanctuary: 2,
          tavern: 2,
          trading_post: 2,
        },
        ownedDecorIds: [
          'decor_lantern_post',
          'decor_flower_bed',
          'decor_rune_stone',
          'decor_knight_banner',
          'decor_well',
          'companion_milo_cat',
        ],
        placedDecor: [
          { slotId: 'slot-camp-left', decorId: 'decor_lantern_post' },
          { slotId: 'slot-farm-edge', decorId: 'decor_flower_bed' },
          { slotId: 'slot-north-ridge', decorId: 'decor_rune_stone' },
          { slotId: 'slot-camp-right', decorId: 'decor_knight_banner' },
          { slotId: 'slot-west-shore', decorId: 'decor_well' },
          { slotId: 'slot-harbor-dock', decorId: 'companion_milo_cat' },
        ],
        companionSlots: {
          fynn: 'slot-companion-a',
          ollie: 'slot-companion-b',
        },
        activeBuffs: [
          {
            id: 'tavern_feast_xp',
            label: 'Ritter-Festmahl (+15 % XP)',
            remainingCharges: 4,
          },
          {
            id: 'library_ink_growth',
            label: 'Runen-Wachstumstinte (+1 Wachstum)',
            remainingCharges: 3,
          },
        ],
        expeditionTorches: 7,
        minigameLoadoutBonus: {
          bladeOilCharges: 4,
          shieldPolishCharges: 3,
          lanternWickCharges: 1,
        },
        totalHarvests: 19,
        lastDailyWaterDate: null,
      },
      focusSprintsCompleted: 11,
      fynnBondXp: 85,
      dailyCombo: { date: todayStr, count: 5 },
      dailyActionTracker: {
        date: todayStr,
        workflowSteps: 2,
        pendenzenDone: 1,
        arenaDone: 2,
        personalDone: 2,
        chestCharge: 6, // Truhe sofort bereit!
      },
      weeklyActionTracker: {
        weekKey,
        workflowSteps: 7,
        bossWins: 2,
        focusSprints: 4,
        pendenzenDone: 3,
        totalActions: 12, // Wochen-Raid sofort abholbar!
      },
      bossHistory: [
        {
          id: 'demo-end-boss-1',
          title: 'Fach-Endboss: Deutsch · Linguistik',
          subjectId: 'ph-nms',
          topicIds: ['ling-01', 'ling-02', 'ling-03'],
          score: 9,
          total: 10,
          ratio: 0.9,
          passed: true,
          timestamp: nowIso,
        },
        {
          id: 'demo-end-boss-2',
          title: 'Gebiets-Boss: Syntax & Satzglieder',
          subjectId: 'ph-nms',
          topicIds: ['ling-04', 'ling-05'],
          score: 4,
          total: 5,
          ratio: 0.8,
          passed: true,
          timestamp: nowIso,
        },
        {
          id: 'demo-end-boss-3',
          title: 'Gebiets-Boss: Rechtschreibung CH',
          subjectId: 'ph-nms',
          topicIds: ['ling-06'],
          score: 5,
          total: 5,
          ratio: 1.0,
          passed: true,
          timestamp: nowIso,
        },
      ],
      bossTrophies: [
        {
          id: 'demo-end-trophy-1',
          title: 'Fach-Endboss: Deutsch · Linguistik',
          earnedAt: nowIso,
          score: 9,
          total: 10,
        },
      ],
      equippedKnightGear: {
        shield: 'shield_radiant',
        sword: 'sword_runeblade',
        cape: 'cape_cartographer',
        lantern: 'lantern_soul',
        boots: 'boots_dash',
      },
      realLifeVouchers: [
        {
          id: 'demo-end-vch-1',
          rewardId: 'rl-gaming-45',
          title: '45 Min. Gaming-Session',
          subtitle: 'Verdient im Prüfungs-Endspurt',
          category: 'gaming',
          icon: '🕹️',
          durationMinutes: 45,
          source: 'shop',
          acquiredAt: nowIso,
          redeemedAt: null,
        },
      ],
    },
    topicProgress: {
      'ling-01': {
        topicId: 'ling-01',
        status: 'mastered',
        mastery: 94,
        easeFactor: 2.6,
        intervalDays: 10,
        repetitions: 4,
        nextReviewAt: tomorrowIso,
        lastReviewedAt: nowIso,
        exploredBranchIds: [],
        starredBranchIds: [],
        completedLernziele: [0, 1, 2],
        personalBranches: [],
        personalNotes: 'Sitzt komplett!',
        masteredPrimitives: [],
        workflowSteps: {
          pre_study: true,
          mindmap: true,
          seminar_details: true,
          skin_mindmap: true,
          curveballs_flashcards: true,
        },
        skinningChecklist: {
          grouped: true,
          reflective: true,
          interconnected: true,
          non_verbal: true,
          directional: true,
          emphasized: true,
        },
        confidence: 5,
        memorized: true,
        curveballsPassed: 6,
        curveballsAttempted: 6,
      },
    },
    pendenzen: base.pendenzen.map((p, idx) =>
      idx < 4 ? { ...p, status: 'done', completedAt: nowIso } : p
    ),
  };
}
