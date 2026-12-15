import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Compass,
  Droplets,
  Flame,
  Gift,
  Hammer,
  Home,
  Lock,
  MapPin,
  Rocket,
  Sparkles,
  Sprout,
  Trees,
  Wand2,
} from 'lucide-react';
import {
  computeIslandFarmBonuses,
  FARM_CONVERSION_RECIPES,
  FarmRecipeCategory,
  formatResourceCost,
  getBuildingDef,
  getCropDef,
  hasEnoughResources,
  ISLAND_CROPS,
  ISLAND_DECOR_CATALOG,
  ISLAND_PLACEMENT_SLOTS,
  ISLAND_RESOURCES,
  normalizeIslandFarm,
  SETTLEMENT_BUILDINGS,
} from '../data/islandFarm';
import { computeActiveRpgBonuses, getDiscountedWorldCost } from '../data/rpgSystem';
import { ISLAND_WEATHER_CATALOG, normalizeIslandWeather } from '../data/skillUnlocks';
import { useLearningStore } from '../store/useLearningStore';
import {
  FocusRealm,
  IslandCropId,
  IslandFarmPlot,
  SettlementBuildingId,
} from '../types/learning';
import { SHOP_GEAR_ITEMS, WORLD_ITEMS, WorldItemDef } from '../utils/workflow';
import { IslandSettlementCanvas } from './IslandSettlementCanvas';
import { SurpriseSpotWidget } from './SurpriseSpotWidget';

interface MyWorldProps {
  focusRealm?: FocusRealm;
  onOpenShop?: () => void;
}

type WorldTabId = 'farm' | 'settlement' | 'craft' | 'decor';

const ROADMAP_PHASES = [
  {
    phase: 'Etappe 1–3 (Aktiv)',
    title: 'Ritter-Atelier, Lagerfeuer-Fokus & Skilltree',
    desc: 'Schwarz-Rot-Gold-Design, Ritter-Avatar, Fokus-Sprints am Lagerfeuer sowie Skilltree-Fähigkeiten & UI-Unlocks.',
    active: true,
  },
  {
    phase: 'Etappe 4 (Aktiv)',
    title: 'Lebendige Lern-Insel & Bauernhof',
    desc: 'Lernaktionen & Fokus-Sessions lassen Felder wachsen, liefern Ressourcen und bauen deine Ritter-Siedlung stufenweise aus.',
    active: true,
  },
  {
    phase: 'Etappe 5 (Nächste Etappe)',
    title: 'Abenteuer-Gilde & Modulare Minigames',
    desc: 'Nutze geschmiedete Expeditions-Fackeln, Klingenöl & Skilltree-Fähigkeiten im 2D-Plattformer, Runen-Duell & Schatten-Arena.',
    active: false,
  },
  {
    phase: 'Etappe 6 (Ausblick)',
    title: 'Real-Life-Upgrade & Lehrer-Cockpit-Brücke',
    desc: 'Konfigurierbare Lootboxen, Gutschein-Pass sowie synchronisierte Dual-Key-Wirtschaft zwischen LernAtlas und Lehrer-Cockpit.',
    active: false,
  },
];

export const MyWorld: React.FC<MyWorldProps> = ({ focusRealm = 'both', onOpenShop }) => {
  const {
    state,
    unlockWorldItem,
    plantFarmCrop,
    waterFarmPlot,
    harvestFarmPlot,
    harvestAllFarmPlots,
    upgradeSettlementBuilding,
    buyIslandDecor,
    placeIslandDecor,
    moveIslandCompanion,
    craftFarmRecipe,
    petCompanion,
    setIslandWeather,
    themeMode,
  } = useLearningStore();

  const isDark = themeMode !== 'light';
  const [activeTab, setActiveTab] = useState<WorldTabId>('farm');
  const [selectedCropId, setSelectedCropId] = useState<IslandCropId>('gold_wheat');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [focusedBuildingId, setFocusedBuildingId] = useState<SettlementBuildingId | null>(null);
  const [placementMode, setPlacementMode] = useState(false);
  const [selectedPlaceItem, setSelectedPlaceItem] = useState<
    { kind: 'decor'; id: string } | { kind: 'companion'; id: 'fynn' | 'ollie' } | null
  >(null);
  const [islandNote, setIslandNote] = useState<string | null>(null);
  const [showClassicShop, setShowClassicShop] = useState(false);

  const coins = state.profile.coins ?? 0;
  const wisdomSparks = state.profile.wisdomSparks ?? 0;
  const unlocked = state.profile.unlockedWorldItems ?? [];
  const rpg = computeActiveRpgBonuses(state.profile);
  const farm = useMemo(
    () => normalizeIslandFarm(state.profile.islandFarm, unlocked),
    [state.profile.islandFarm, unlocked]
  );
  const farmBonuses = useMemo(() => computeIslandFarmBonuses(farm), [farm]);
  const rawWeather = normalizeIslandWeather(state.profile.activeIslandWeather);
  const activeWeather = rpg.unlockedWeatherIds.includes(rawWeather) ? rawWeather : 'auto';

  const todayStr = new Date().toISOString().slice(0, 10);
  const waterUsedToday = farm.dailyWaterCount?.date === todayStr ? farm.dailyWaterCount.count : 0;
  const has = (id: string) => unlocked.includes(id);

  const showOllieOnIsland =
    focusRealm !== 'study' ||
    has('ollie_treehouse') ||
    has('garden_sanctuary') ||
    has('ollie_lantern') ||
    (farm.buildings.sanctuary ?? 0) > 0;

  const passedExamsCount = useMemo(
    () =>
      Object.values(state.profile.subjectExamConfigs ?? {}).filter(
        (cfg) => cfg.examOutcome === 'passed'
      ).length,
    [state.profile.subjectExamConfigs]
  );

  const handleCanvasSelectPlot = (plot: IslandFarmPlot) => {
    setSelectedPlotId(plot.id);
    if (plot.cropId && plot.growth >= plot.maxGrowth) {
      const res = harvestFarmPlot(plot.id);
      setIslandNote(res.message);
      return;
    }
    if (!plot.cropId) {
      const res = plantFarmCrop(plot.id, selectedCropId);
      setIslandNote(res.message);
      return;
    }
    setActiveTab('farm');
    const crop = getCropDef(plot.cropId);
    setIslandNote(
      `${crop.emoji} ${crop.name}: ${plot.growth}/${plot.maxGrowth} Wachstum. Schliesse Fokus-Sprints oder Lernaktionen ab (oder giesse 1× täglich).`
    );
  };

  const handleCanvasSelectBuilding = (buildingId: SettlementBuildingId) => {
    setFocusedBuildingId(buildingId);
    setActiveTab('settlement');
    const def = getBuildingDef(buildingId);
    const lv = farm.buildings[buildingId] ?? 0;
    setIslandNote(
      `${def.emoji} ${def.name} (Stufe ${lv}/3): ${def.tagline}`
    );
  };

  const handleCanvasClickSlot = (slotId: string) => {
    if (!placementMode) return;
    if (!selectedPlaceItem) {
      const existing = farm.placedDecor.find((d) => d.slotId === slotId);
      if (existing) {
        const res = placeIslandDecor(slotId, null);
        setIslandNote(res.message);
      } else {
        setIslandNote('Wähle unten im Tab «Deko & Begleiter» zuerst ein Objekt oder Fynn/Ollie aus.');
      }
      return;
    }
    if (selectedPlaceItem.kind === 'companion') {
      const res = moveIslandCompanion(selectedPlaceItem.id, slotId);
      setIslandNote(res.message);
    } else {
      const res = placeIslandDecor(slotId, selectedPlaceItem.id);
      setIslandNote(res.message);
    }
  };

  const renderClassicItemCard = (item: WorldItemDef) => {
    const isUnlocked = has(item.id);
    const finalCost = getDiscountedWorldCost(item.cost, rpg.worldDiscountPct);
    const wisdomReq = item.wisdomCost ?? 0;
    const canAfford = coins >= finalCost && wisdomSparks >= wisdomReq;

    return (
      <div
        key={item.id}
        className={`portal-card flex flex-col justify-between rounded-2xl border p-3.5 transition ${
          isUnlocked
            ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-400/45 dark:bg-emerald-950/25'
            : canAfford
            ? 'border-amber-300 bg-white dark:border-amber-400/50 dark:bg-[#1b1328]'
            : 'border-violet-200/80 bg-white/80 opacity-85 dark:border-violet-500/20 dark:bg-[#140e22]'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-800 dark:bg-violet-500/25 dark:text-amber-300">
              {item.badge}
            </span>
            <span className="font-mono-code text-xs font-extrabold text-amber-700 dark:text-amber-200">
              {finalCost} M{wisdomReq > 0 ? ` + ${wisdomReq} ✨` : ''}
            </span>
          </div>
          <h4 className="mt-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
            {item.name}
          </h4>
          <p className="mt-1 text-xs text-slate-600 dark:text-violet-200/80">{item.tagline}</p>
        </div>
        <div className="mt-3">
          {isUnlocked ? (
            <div className="flex items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-100/80 py-1.5 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Check className="h-3.5 w-3.5" />
              <span>Freigeschaltet</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => unlockWorldItem(item.id)}
              className={`w-full rounded-xl py-2 text-xs font-extrabold transition ${
                canAfford
                  ? 'game-btn-gold'
                  : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-500'
              }`}
            >
              {canAfford ? `Freischalten (${finalCost} M)` : 'Noch zu wenig Mittel'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const recipeCategories: Array<{ id: FarmRecipeCategory; title: string; subtitle: string }> = [
    {
      id: 'buff',
      title: 'Lern- & Fokus-Buffs',
      subtitle: 'Taverne, Bibliothek & Heiligtum verwandeln Ernte in aktive Stärke',
    },
    {
      id: 'shop',
      title: 'Real-Life-Shop-Rabatte (max. 20 % Cap)',
      subtitle: 'Handelsposten-Coupons für faire Belohnungen im Alltag',
    },
    {
      id: 'minigame',
      title: 'Schmiede & Abenteuer-Gilde (Vorrat für Etappe 5)',
      subtitle: 'Expeditions-Fackeln, Klingenöl, Schild-Politur & seltenes Saatgut',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      {/* Header */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300/60 p-5 shadow-xl dark:border-amber-500/30">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 via-amber-500 to-emerald-500 text-white shadow-md">
            <Trees className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-amber-300">
              Lebendige Ritter-Siedlung &amp; Bauernhof
            </div>
            <h1 className="font-display text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
              Deine Lern-Insel mit Fynn &amp; Ollie
            </h1>
            <p className="text-xs text-slate-600 dark:text-violet-200/85">
              Jeder Fokus-Sprint und jede Lernaktion lässt deine Felder wachsen, erzeugt Ressourcen und stärkt deine Siedlung.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 dark:border-amber-400/45 dark:bg-amber-500/15">
            <Coins className="h-4 w-4 text-amber-500 dark:text-amber-300" />
            <span className="font-mono-code text-base font-black text-amber-900 dark:text-amber-200">
              {coins} M
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-2xl border border-violet-300 bg-violet-50 px-3.5 py-2 dark:border-violet-400/45 dark:bg-violet-500/15">
            <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-300" />
            <span className="font-mono-code text-base font-black text-violet-900 dark:text-violet-200">
              {wisdomSparks} ✨
            </span>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2 dark:border-rose-400/45 dark:bg-rose-500/15"
            title="Expeditions-Fackeln für die Abenteuer-Gilde (Etappe 5)"
          >
            <Flame className="h-4 w-4 text-rose-500 dark:text-rose-300" />
            <span className="font-mono-code text-base font-black text-rose-900 dark:text-rose-200">
              {farm.expeditionTorches} Fackeln
            </span>
          </div>
          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="game-btn-gold flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold"
            >
              <Gift className="h-4 w-4" />
              <span>Real-Life Shop</span>
            </button>
          )}
        </div>
      </div>

      {/* Resource Inventory Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {ISLAND_RESOURCES.map((res) => (
          <div
            key={res.id}
            title={res.sourceHint}
            className="glass-panel flex items-center justify-between rounded-2xl border border-violet-200/70 px-3.5 py-2.5 dark:border-amber-500/20"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">{res.emoji}</span>
              <div>
                <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100">
                  {res.shortLabel}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {res.name}
                </div>
              </div>
            </div>
            <span className="font-mono-code text-lg font-black text-slate-900 dark:text-amber-200">
              {farm.resources[res.id] ?? 0}
            </span>
          </div>
        ))}
      </div>

      {/* Active Buffs & Passive Perks Bar */}
      {(farm.activeBuffs.length > 0 ||
        farmBonuses.passiveShopDiscountPct > 0 ||
        (farm.minigameLoadoutBonus?.bladeOilCharges ?? 0) > 0 ||
        (farm.minigameLoadoutBonus?.shieldPolishCharges ?? 0) > 0) && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-300/70 bg-emerald-50/80 px-4 py-2.5 text-xs dark:border-emerald-400/35 dark:bg-emerald-950/30">
          <span className="font-extrabold text-emerald-800 dark:text-emerald-200">
            Aktive Siedlungs-Boni:
          </span>
          {farmBonuses.passiveShopDiscountPct > 0 && (
            <span className="rounded-full bg-emerald-200/80 px-2.5 py-0.5 font-bold text-emerald-900 dark:bg-emerald-500/25 dark:text-emerald-200">
              ⚖️ Handelsposten -{farmBonuses.passiveShopDiscountPct} % Shop-Rabatt
            </span>
          )}
          {farm.activeBuffs.map((buff) => (
            <span
              key={buff.id}
              className="rounded-full bg-amber-200/80 px-2.5 py-0.5 font-bold text-amber-900 dark:bg-amber-500/25 dark:text-amber-200"
            >
              ✨ {buff.label} ({buff.remainingCharges}×)
            </span>
          ))}
          {(farm.minigameLoadoutBonus?.bladeOilCharges ?? 0) > 0 && (
            <span className="rounded-full bg-rose-200/80 px-2.5 py-0.5 font-bold text-rose-900 dark:bg-rose-500/25 dark:text-rose-200">
              ⚔️ Klingenöl: {farm.minigameLoadoutBonus?.bladeOilCharges}×
            </span>
          )}
          {(farm.minigameLoadoutBonus?.shieldPolishCharges ?? 0) > 0 && (
            <span className="rounded-full bg-sky-200/80 px-2.5 py-0.5 font-bold text-sky-900 dark:bg-sky-500/25 dark:text-sky-200">
              🛡️ Schild-Politur: {farm.minigameLoadoutBonus?.shieldPolishCharges}×
            </span>
          )}
        </div>
      )}

      <SurpriseSpotWidget currentView="world" onOpenShop={onOpenShop} />

      {/* Interactive Island Canvas Panel */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-violet-200/80 p-4 shadow-2xl dark:border-amber-500/25">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1.5 font-extrabold text-violet-800 dark:text-amber-200">
              <Compass className="h-4 w-4 text-amber-500 dark:text-amber-300" />
              <span>
                Siedlung: {farmBonuses.totalBuildingLevels}/{farmBonuses.maxBuildingLevels} Stufen
              </span>
            </span>
            {farmBonuses.readyHarvestCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const res = harvestAllFarmPlots();
                  setIslandNote(res.message);
                }}
                className="game-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold"
              >
                <Sprout className="h-3.5 w-3.5" />
                <span>Alle {farmBonuses.readyHarvestCount} reifen Felder ernten</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPlacementMode((v) => !v);
                if (!placementMode) setActiveTab('decor');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                placementMode
                  ? 'border-amber-400 bg-amber-400/20 text-amber-800 dark:text-amber-200'
                  : 'border-violet-200 bg-white/80 text-slate-700 hover:border-amber-400/60 dark:border-violet-500/30 dark:bg-[#1a1330] dark:text-violet-200'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{placementMode ? 'Platzieren beenden' : 'Deko platzieren'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ISLAND_WEATHER_CATALOG.map((w) => {
              const isUnlocked = rpg.unlockedWeatherIds.includes(w.id);
              const isActive = activeWeather === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => setIslandWeather(w.id)}
                  title={
                    isUnlocked
                      ? `${w.name}: ${w.tagline}`
                      : `Gesperrt — Skilltree-Knoten «${w.requiredSkillName ?? w.requiredSkillId}»`
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                    isActive
                      ? 'border-amber-400 bg-amber-400/20 text-amber-700 dark:text-amber-200'
                      : isUnlocked
                      ? 'border-violet-200 bg-white/80 text-slate-600 hover:border-amber-400/60 dark:border-violet-500/25 dark:bg-[#1a1330] dark:text-violet-200'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-100/60 text-slate-400 opacity-65 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                  }`}
                >
                  {!isUnlocked && <Lock className="h-2.5 w-2.5" />}
                  <span>{w.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <IslandSettlementCanvas
          farm={farm}
          activeWeather={activeWeather}
          isDark={isDark}
          unlockedWorldItems={unlocked}
          passedExamsCount={passedExamsCount}
          fynnBondXp={state.profile.fynnBondXp ?? 0}
          showOllie={showOllieOnIsland}
          placementMode={placementMode}
          selectedPlaceItem={selectedPlaceItem}
          selectedPlotId={selectedPlotId}
          onSelectPlot={handleCanvasSelectPlot}
          onSelectBuilding={handleCanvasSelectBuilding}
          onClickSlot={handleCanvasClickSlot}
          onPetCompanion={(who) => {
            petCompanion(who);
            setIslandNote(
              who === 'fynn'
                ? `Fynn (Bindung ${state.profile.fynnBondXp ?? 0}): „Jeder Fokus-Sprint lässt unsere Felder spriessen und schmiedet Fackeln für die Abenteuer-Gilde!“`
                : 'Ollie: „Bibelverse & Bücher schenken dir ✨ Weisheits-Funken und Insel-Funken für das Heiligtum!“'
            );
          }}
        />

        {islandNote && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-2 text-xs font-bold text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200">
            <span>{islandNote}</span>
            <button
              type="button"
              onClick={() => setIslandNote(null)}
              className="text-[11px] font-extrabold underline"
            >
              OK
            </button>
          </div>
        )}
      </div>

      {/* 4 Main Settlement Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'farm',
              label: 'Bauernhof & Felder',
              icon: <Sprout className="h-4 w-4" />,
              badge: farmBonuses.readyHarvestCount > 0 ? `${farmBonuses.readyHarvestCount} reif` : undefined,
            },
            {
              id: 'settlement',
              label: 'Ritter-Siedlung',
              icon: <Home className="h-4 w-4" />,
              badge: `${farmBonuses.totalBuildingLevels}/${farmBonuses.maxBuildingLevels}`,
            },
            {
              id: 'craft',
              label: 'Handwerk & Buffs',
              icon: <Hammer className="h-4 w-4" />,
            },
            {
              id: 'decor',
              label: 'Deko & Begleiter',
              icon: <Wand2 className="h-4 w-4" />,
              badge: `${farm.ownedDecorIds.length}/${ISLAND_DECOR_CATALOG.length}`,
            },
          ] as Array<{ id: WorldTabId; label: string; icon: React.ReactNode; badge?: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition ${
                isActive
                  ? 'border-amber-400 bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-md'
                  : 'border-violet-200 bg-white/85 text-slate-700 hover:border-amber-400/60 dark:border-violet-500/25 dark:bg-[#19122b] dark:text-violet-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-black ${
                    isActive
                      ? 'bg-black/25 text-amber-100'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: BAUERNHOF & FELDER ==================== */}
      {activeTab === 'farm' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-3xl border border-amber-300/60 p-4 dark:border-amber-500/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  Saatgut auswählen (Klick auf ein leeres Feld pflanzt direkt)
                </h2>
                <p className="text-xs text-slate-600 dark:text-violet-200/80">
                  Lernaktionen geben +1 Wachstum, Fokus-Sprints +2 bis +4 Wachstum. Giessen heute: {waterUsedToday}/{farmBonuses.dailyWaterLimit}.
                </p>
              </div>
              {farmBonuses.readyHarvestCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const res = harvestAllFarmPlots();
                    setIslandNote(res.message);
                  }}
                  className="game-btn-gold rounded-xl px-3.5 py-2 text-xs font-extrabold"
                >
                  Alle {farmBonuses.readyHarvestCount} Felder ernten
                </button>
              )}
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {ISLAND_CROPS.map((crop) => {
                const isSelected = selectedCropId === crop.id;
                const seedStock = farm.seeds[crop.id] ?? 0;
                const locked = (crop.requiredHomesteadLevel ?? 0) > (farm.buildings.homestead ?? 0);
                return (
                  <button
                    key={crop.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setSelectedCropId(crop.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      locked
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                        : isSelected
                        ? 'border-amber-400 bg-amber-50/90 shadow-md dark:border-amber-400 dark:bg-amber-500/15'
                        : 'border-violet-200/80 bg-white/80 hover:border-amber-300 dark:border-violet-500/20 dark:bg-[#171029]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xl">{crop.emoji}</span>
                      <span className="rounded-full bg-slate-900/10 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-amber-200">
                        {crop.growthNeeded} Schritte
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                      {crop.name}
                    </div>
                    <div className="mt-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      Ernte: {formatResourceCost(crop.yields)}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                      {locked
                        ? `Benötigt Hof St. ${crop.requiredHomesteadLevel}`
                        : seedStock > 0
                        ? `Samen-Vorrat: ${seedStock}× (gratis)`
                        : `Kosten: ${formatResourceCost(crop.seedCost)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {farm.plots.map((plot, index) => {
              const crop = plot.cropId ? getCropDef(plot.cropId) : null;
              const isReady = Boolean(crop && plot.growth >= plot.maxGrowth);
              const pct = crop ? Math.round((plot.growth / Math.max(1, plot.maxGrowth)) * 100) : 0;
              const wateredToday = plot.lastWateredDate === todayStr;

              return (
                <div
                  key={plot.id}
                  className={`glass-panel flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isReady
                      ? 'border-amber-400 bg-amber-50/75 dark:border-amber-400/60 dark:bg-amber-500/10'
                      : selectedPlotId === plot.id
                      ? 'border-sky-400 dark:border-sky-400/60'
                      : 'border-violet-200/80 dark:border-violet-500/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Parzelle {index + 1}
                      </span>
                      {crop && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                            isReady
                              ? 'bg-amber-400 text-amber-950'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                          }`}
                        >
                          {isReady ? 'Erntereif!' : `${plot.growth}/${plot.maxGrowth}`}
                        </span>
                      )}
                    </div>

                    {crop ? (
                      <div className="mt-2">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                          <span className="text-xl">{crop.emoji}</span>
                          <span>{crop.name}</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isReady ? 'bg-amber-400' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(8, pct)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                          Ertrag: {formatResourceCost(crop.yields)}
                          {farmBonuses.extraHarvestYield > 0 ? ' (+1 Hof-Bonus)' : ''}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        Freie Acker-Parzelle. Bereit für <strong>{getCropDef(selectedCropId).name}</strong>.
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {!crop ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = plantFarmCrop(plot.id, selectedCropId);
                          setIslandNote(res.message);
                        }}
                        className="game-btn-gold w-full rounded-xl py-2 text-xs font-extrabold"
                      >
                        {getCropDef(selectedCropId).emoji} Anpflanzen
                      </button>
                    ) : isReady ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = harvestFarmPlot(plot.id);
                          setIslandNote(res.message);
                        }}
                        className="game-btn-gold w-full rounded-xl py-2 text-xs font-extrabold"
                      >
                        ✨ Jetzt ernten
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={wateredToday || waterUsedToday >= farmBonuses.dailyWaterLimit}
                        onClick={() => {
                          const res = waterFarmPlot(plot.id);
                          setIslandNote(res.message);
                        }}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold transition ${
                          wateredToday || waterUsedToday >= farmBonuses.dailyWaterLimit
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-500'
                            : 'border-sky-400 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-200'
                        }`}
                      >
                        <Droplets className="h-3.5 w-3.5" />
                        <span>{wateredToday ? 'Heute gegossen ✓' : 'Giessen (+1 Wachstum)'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: RITTER-SIEDLUNG ==================== */}
      {activeTab === 'settlement' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SETTLEMENT_BUILDINGS.map((b) => {
              const curLv = farm.buildings[b.id] ?? 0;
              const nextDef = curLv < 3 ? b.levels[curLv] : null;
              const finalCoins = nextDef ? getDiscountedWorldCost(nextDef.coinCost, rpg.worldDiscountPct) : 0;
              const canAfford =
                nextDef !== null &&
                coins >= finalCoins &&
                hasEnoughResources(farm.resources, nextDef.resourceCost);

              return (
                <div
                  key={b.id}
                  className={`glass-panel flex flex-col justify-between rounded-3xl border p-4 transition ${
                    focusedBuildingId === b.id
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : curLv >= 3
                      ? 'border-emerald-400/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-violet-200/80 dark:border-violet-500/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{b.emoji}</span>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                            {b.name}
                          </h3>
                          <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                            Stufe {curLv} / 3
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-2.5 w-2.5 rounded-full ${
                              curLv >= step ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-slate-600 dark:text-violet-200/80">{b.tagline}</p>

                    <div className="mt-3 space-y-1.5">
                      {b.levels.map((lv) => {
                        const done = curLv >= lv.level;
                        return (
                          <div
                            key={lv.level}
                            className={`rounded-xl border px-2.5 py-1.5 text-[11px] ${
                              done
                                ? 'border-emerald-300/70 bg-emerald-50/80 text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                                : 'border-slate-200/70 bg-white/60 text-slate-600 dark:border-slate-700/60 dark:bg-slate-900/40 dark:text-slate-300'
                            }`}
                          >
                            <span className="font-extrabold">
                              {done ? '✓ ' : ''}St. {lv.level} ({lv.title}):{' '}
                            </span>
                            <span>{lv.effectSummary}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4">
                    {nextDef ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-slate-700 dark:text-amber-200">
                          <span>Kosten St. {nextDef.level}:</span>
                          <span>
                            {finalCoins} M · {formatResourceCost(nextDef.resourceCost)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            const res = upgradeSettlementBuilding(b.id);
                            setIslandNote(res.message);
                          }}
                          className={`w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                            canAfford
                              ? 'game-btn-gold'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-500'
                          }`}
                        >
                          {canAfford ? `Ausbauen auf Stufe ${nextDef.level}` : 'Noch zu wenig Ressourcen / Münzen'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-100/80 py-2 text-xs font-extrabold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                        <Check className="h-4 w-4" />
                        <span>Maximalstufe erreicht</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Collapsible Classic Island Landmarks & Companion Gear */}
          <div className="glass-panel rounded-3xl border border-violet-200/80 p-4 dark:border-violet-500/25">
            <button
              type="button"
              onClick={() => setShowClassicShop((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Klassische Insel-Wahrzeichen &amp; Gefährten-Gear ({unlocked.length}/{WORLD_ITEMS.length + SHOP_GEAR_ITEMS.length})
                </h3>
                <p className="text-xs text-slate-600 dark:text-violet-200/75">
                  Leuchtturm, Sternwarte, Fynns Schal, Ollies Laterne, Umhang des Kartografen &amp; Ruhmes-Banner.
                </p>
              </div>
              <span className="rounded-xl border border-violet-300 px-3 py-1 text-xs font-extrabold text-violet-700 dark:border-violet-500/40 dark:text-amber-300">
                {showClassicShop ? 'Einklappen' : 'Anzeigen'}
              </span>
            </button>
            {showClassicShop && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[...WORLD_ITEMS, ...SHOP_GEAR_ITEMS].map(renderClassicItemCard)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: HANDWERK & BUFFS ==================== */}
      {activeTab === 'craft' && (
        <div className="space-y-5">
          {recipeCategories.map((cat) => {
            const list = FARM_CONVERSION_RECIPES.filter((r) => r.category === cat.id);
            return (
              <div key={cat.id} className="space-y-3">
                <div>
                  <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-amber-100">
                    {cat.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-violet-200/80">{cat.subtitle}</p>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((recipe) => {
                    const bReq = recipe.requiredBuilding;
                    const buildingOk = !bReq || (farm.buildings[bReq.id] ?? 0) >= bReq.minLevel;
                    const resOk = hasEnoughResources(farm.resources, recipe.resourceCost);
                    const canCraft = buildingOk && resOk;

                    return (
                      <div
                        key={recipe.id}
                        className="glass-panel flex flex-col justify-between rounded-2xl border border-violet-200/80 p-4 dark:border-amber-500/20"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-2xl">{recipe.emoji}</span>
                            {bReq && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                  buildingOk
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                                }`}
                              >
                                {bReq.label}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
                            {recipe.name}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-violet-200/80">
                            {recipe.tagline}
                          </p>
                          <div className="mt-2 rounded-xl bg-amber-50/90 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                            {recipe.effectLabel}
                          </div>
                        </div>
                        <div className="mt-3 space-y-2">
                          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            Kosten: {formatResourceCost(recipe.resourceCost)}
                          </div>
                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => {
                              const res = craftFarmRecipe(recipe.id);
                              setIslandNote(res.message);
                            }}
                            className={`w-full rounded-xl py-2 text-xs font-extrabold transition ${
                              canCraft
                                ? 'game-btn-gold'
                                : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-500'
                            }`}
                          >
                            {!buildingOk
                              ? `Benötigt ${bReq?.label}`
                              : !resOk
                              ? 'Zu wenig Ressourcen'
                              : 'Herstellen'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 4: DEKO & BEGLEITER ==================== */}
      {activeTab === 'decor' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-3xl border border-amber-300/60 p-4 dark:border-amber-500/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  Freie Platzierung auf der Insel
                </h2>
                <p className="text-xs text-slate-600 dark:text-violet-200/80">
                  Wähle eine freigeschaltete Deko oder Fynn/Ollie aus und klicke oben auf einen markierten Platz — oder weise den Platz direkt zu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlacementMode((v) => !v)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  placementMode
                    ? 'game-btn-gold'
                    : 'border border-amber-400/60 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'
                }`}
              >
                {placementMode ? 'Insel-Platzierung aktiv ✓' : 'Insel-Platzierung aktivieren'}
              </button>
            </div>

            {/* Companion Quick Selectors */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                Gefährten umsetzen:
              </span>
              {(['fynn', 'ollie'] as const).map((comp) => {
                const isSel =
                  selectedPlaceItem?.kind === 'companion' && selectedPlaceItem.id === comp;
                return (
                  <button
                    key={comp}
                    type="button"
                    onClick={() => {
                      setPlacementMode(true);
                      setSelectedPlaceItem({ kind: 'companion', id: comp });
                      setIslandNote(
                        `Klicke oben auf der Insel auf einen Platz, um ${comp === 'fynn' ? 'Fynn' : 'Ollie'} dorthin zu setzen.`
                      );
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      isSel
                        ? 'border-amber-400 bg-amber-400/25 text-amber-900 dark:text-amber-200'
                        : 'border-violet-200 bg-white/80 text-slate-700 dark:border-violet-500/30 dark:bg-[#1a1330] dark:text-violet-200'
                    }`}
                  >
                    {comp === 'fynn' ? '🦊 Fynn umsetzen' : '🦉 Ollie umsetzen'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ISLAND_DECOR_CATALOG.map((decor) => {
              const owned = farm.ownedDecorIds.includes(decor.id);
              const placedEntry = farm.placedDecor.find((p) => p.decorId === decor.id);
              const canAfford = hasEnoughResources(farm.resources, decor.resourceCost);
              const isSelected =
                selectedPlaceItem?.kind === 'decor' && selectedPlaceItem.id === decor.id;

              return (
                <div
                  key={decor.id}
                  className={`glass-panel flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                    isSelected
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : owned
                      ? 'border-emerald-300/70 dark:border-emerald-400/35'
                      : 'border-violet-200/80 dark:border-violet-500/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{decor.emoji}</span>
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-500/20 dark:text-violet-200">
                        {decor.category === 'companion' ? 'Begleiter' : 'Deko'}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
                      {decor.name}
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-violet-200/75">
                      {decor.tagline}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    {!owned ? (
                      <>
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {formatResourceCost(decor.resourceCost)}
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            const res = buyIslandDecor(decor.id);
                            setIslandNote(res.message);
                          }}
                          className={`w-full rounded-xl py-2 text-xs font-extrabold transition ${
                            canAfford
                              ? 'game-btn-gold'
                              : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-500'
                          }`}
                        >
                          {canAfford ? 'Freischalten' : 'Fehlt Material'}
                        </button>
                      </>
                    ) : (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPlacementMode(true);
                            setSelectedPlaceItem({ kind: 'decor', id: decor.id });
                            setIslandNote(
                              `Klicke oben auf der Insel auf einen Platz, um «${decor.name}» zu platzieren.`
                            );
                          }}
                          className={`w-full rounded-xl py-1.5 text-xs font-extrabold transition ${
                            isSelected
                              ? 'game-btn-gold'
                              : 'border border-amber-400/50 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200'
                          }`}
                        >
                          {placedEntry ? 'Umplatzieren' : 'Auf Insel platzieren'}
                        </button>
                        <select
                          aria-label={`Platz für ${decor.name}`}
                          value={placedEntry?.slotId ?? ''}
                          onChange={(e) => {
                            const nextSlot = e.target.value;
                            if (!nextSlot && placedEntry) {
                              const res = placeIslandDecor(placedEntry.slotId, null);
                              setIslandNote(res.message);
                            } else if (nextSlot) {
                              const res = placeIslandDecor(nextSlot, decor.id);
                              setIslandNote(res.message);
                            }
                          }}
                          className="w-full rounded-lg border border-violet-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 dark:border-violet-500/30 dark:bg-[#140e27] dark:text-violet-200"
                        >
                          <option value="">Eingelagert (nicht platziert)</option>
                          {ISLAND_PLACEMENT_SLOTS.map((slot) => (
                            <option key={slot.id} value={slot.id}>
                              Platz: {slot.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ausbau-Phasen Roadmap */}
      <div className="glass-panel rounded-3xl border border-violet-200/80 p-5 dark:border-violet-500/25">
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-violet-600 dark:text-amber-400" />
          <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
            Ausbau-Etappen deiner Lern-Welt
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {ROADMAP_PHASES.map((p) => (
            <div
              key={p.phase}
              className={`rounded-2xl border p-3.5 ${
                p.active
                  ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/45 dark:bg-emerald-500/10'
                  : 'border-violet-200/80 bg-white/80 dark:border-violet-500/20 dark:bg-[#140e27]'
              }`}
            >
              <div
                className={`text-[11px] font-extrabold uppercase tracking-wider ${
                  p.active
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-violet-700 dark:text-violet-300'
                }`}
              >
                {p.phase}
              </div>
              <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {p.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-violet-200/75">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
