import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LINGUISTIK_TOPICS } from '../data/linguistikData';
import {
  buildDefaultDailyQuests,
  buildStarterPendenzen,
  createInitialLearningState,
  DEFAULT_GEMINI_LINKS,
} from '../data/starterData';
import { buildProgressSnapshotHtml } from '../services/geminiBridge';
import {
  clearDriveSession,
  downloadSyncFile,
  DriveAuthError,
  DriveSyncConfig,
  DriveSyncStatus,
  extractClientIdFromUrl,
  fetchDriveUserEmail,
  findStatusDoc,
  findSyncFile,
  loadDriveConfig,
  loadDriveSession,
  mergeRemoteState,
  prepareStateForDrive,
  requestDriveToken,
  saveDriveConfig,
  uploadSyncFile,
  upsertStatusDoc,
} from '../services/googleDriveSync';
import {
  ActivityEntry,
  BibleVerse,
  BookEntry,
  BossQuestion,
  BossTrophy,
  CurveballQuestion,
  CustomSubject,
  GeminiLinksConfig,
  LearningState,
  MindmapBranch,
  PendenzItem,
  PendenzStatus,
  TopicProgress,
  TopicRegion,
} from '../types/learning';
import { calculateNextReview, calculateVerseReview, getLevelInfo } from '../utils/spacedRepetition';
import { soundFx } from '../utils/sounds';

const STORAGE_KEY = 'lernatlas_v1_state';

function normalizeGeminiLinks(raw?: Partial<GeminiLinksConfig>): GeminiLinksConfig {
  return {
    geminiChatUrl: raw?.geminiChatUrl?.trim() || DEFAULT_GEMINI_LINKS.geminiChatUrl,
    notebookUrl: raw?.notebookUrl?.trim() || DEFAULT_GEMINI_LINKS.notebookUrl,
    subjectNotebookUrls: { ...(raw?.subjectNotebookUrls ?? {}) },
    driveFolderUrl: raw?.driveFolderUrl?.trim() || DEFAULT_GEMINI_LINKS.driveFolderUrl,
  };
}

export interface XpToast {
  id: string;
  amount: number;
  label: string;
  leveledUp?: number;
}

export interface DriveSyncController {
  status: DriveSyncStatus;
  clientId: string;
  syncStatusDoc: boolean;
  statusDocUrl?: string;
  lastStatusDocSyncedAt?: string;
  userEmail?: string;
  lastSyncedAt?: string;
  hasPendingChanges: boolean;
  errorMessage: string | null;
  setClientId: (clientId: string) => void;
  setSyncStatusDoc: (enabled: boolean) => void;
  connect: (promptMode?: '' | 'consent' | 'select_account') => Promise<void>;
  disconnect: () => void;
  syncNow: () => Promise<void>;
  syncStatusDocNow: () => Promise<void>;
  pullFromDrive: () => Promise<void>;
  pushToDrive: () => Promise<void>;
}

interface LearningContextValue {
  state: LearningState;
  allTopics: TopicRegion[];
  toasts: XpToast[];
  dismissToast: (id: string) => void;
  awardXp: (amount: number, label: string, type: ActivityEntry['type'], questId?: string) => void;
  discoverTopic: (topicId: string) => void;
  markBranchExplored: (topicId: string, branchId: string) => void;
  toggleBranchStar: (topicId: string, branchId: string) => void;
  toggleLernziel: (topicId: string, index: number) => void;
  togglePrimitiveMastered: (topicId: string, primitiveId: string) => void;
  addPersonalBranch: (topicId: string, title: string, summary: string, detail: string) => void;
  updatePersonalNotes: (topicId: string, notes: string) => void;
  recordTopicReview: (topicId: string, quality: 1 | 2 | 3 | 4 | 5, label: string, type: ActivityEntry['type']) => void;
  addCustomCurveball: (cb: Omit<CurveballQuestion, 'id' | 'createdAt'>) => void;
  addCustomCurveballsBatch: (items: Omit<CurveballQuestion, 'id' | 'createdAt'>[]) => void;
  addCustomBossQuestions: (questions: BossQuestion[]) => void;
  recordBossVictory: (title: string, score: number, total: number, topicIds: string[]) => void;
  reviewBibleVerse: (verseId: string, quality: 1 | 2 | 3 | 4 | 5) => void;
  addBibleVerse: (reference: string, text: string, theme: string, translation?: string) => void;
  deleteBibleVerse: (verseId: string) => void;
  addBook: (book: Omit<BookEntry, 'id' | 'addedAt'>) => void;
  toggleBookFact: (bookId: string, factId: string) => void;
  addBookFact: (bookId: string, text: string, whyItMatters: string) => void;
  deleteBook: (bookId: string) => void;
  updateGeminiLinks: (patch: Partial<GeminiLinksConfig>) => void;
  setSubjectNotebookUrl: (subjectId: string, url: string) => void;
  toggleSound: () => void;
  addCustomSubjectWithTopics: (subject: Omit<CustomSubject, 'id' | 'createdAt'>, topics: Omit<TopicRegion, 'id' | 'subjectId'>[]) => string;
  addPendenz: (
    item: Omit<PendenzItem, 'id' | 'createdAt' | 'status' | 'completedAt'> & { status?: PendenzStatus }
  ) => string;
  updatePendenz: (id: string, patch: Partial<PendenzItem>) => void;
  setPendenzStatus: (id: string, status: PendenzStatus) => void;
  togglePendenzSubtask: (pendenzId: string, subtaskId: string) => void;
  addPendenzSubtask: (pendenzId: string, label: string) => void;
  deletePendenz: (id: string) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonStr: string) => boolean;
  resetAllData: () => void;
  driveSync: DriveSyncController;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function loadStoredState(): LearningState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialLearningState();
    }
    const parsed = JSON.parse(raw) as LearningState;
    const todayStr = new Date().toISOString().slice(0, 10);

    // Refresh daily quests & streak if a new day started
    if (parsed.profile.questsDate !== todayStr) {
      const { quests, date } = buildDefaultDailyQuests(todayStr);
      const lastDate = parsed.profile.lastActiveDate;
      const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const streakDays =
        lastDate === todayStr
          ? parsed.profile.streakDays
          : lastDate === yesterdayStr
          ? parsed.profile.streakDays + 1
          : 1;
      parsed.profile.dailyQuests = quests;
      parsed.profile.questsDate = date;
      parsed.profile.streakDays = streakDays;
      parsed.profile.lastActiveDate = todayStr;
    }

    if (!Array.isArray(parsed.pendenzen)) {
      parsed.pendenzen = buildStarterPendenzen();
    }

    if (!parsed.updatedAt) {
      parsed.updatedAt = parsed.profile?.activityLog?.[0]?.timestamp ?? new Date().toISOString();
    }

    parsed.profile.geminiLinks = normalizeGeminiLinks(parsed.profile?.geminiLinks);
    if (!Array.isArray(parsed.profile.customBossQuestions)) {
      parsed.profile.customBossQuestions = [];
    }

    return parsed;
  } catch {
    return createInitialLearningState();
  }
}

function initDriveConfigWithUrl(): DriveSyncConfig {
  const stored = loadDriveConfig();
  const urlClientId = extractClientIdFromUrl();
  if (urlClientId && urlClientId !== stored.clientId) {
    const next: DriveSyncConfig = {
      ...stored,
      clientId: urlClientId,
      fileId: undefined,
      userEmail: undefined,
      lastSyncedAt: undefined,
      autoConnect: false,
    };
    saveDriveConfig(next);
    return next;
  }
  return stored;
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LearningState>(loadStoredState);
  const [toasts, setToasts] = useState<XpToast[]>([]);
  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(initDriveConfigWithUrl);
  const [driveStatus, setDriveStatus] = useState<DriveSyncStatus>(() => {
    const cfg = loadDriveConfig();
    if (!cfg.clientId) return 'unconfigured';
    if (loadDriveSession(cfg.clientId)) return 'syncing';
    return cfg.autoConnect ? 'auth_required' : 'disconnected';
  });
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const allTopicsRef = useRef<TopicRegion[]>([
    ...LINGUISTIK_TOPICS,
    ...(state.profile.customTopics ?? []),
  ]);
  allTopicsRef.current = [...LINGUISTIK_TOPICS, ...(state.profile.customTopics ?? [])];

  const configRef = useRef(driveConfig);
  configRef.current = driveConfig;

  const hasPendingRef = useRef(hasPendingChanges);
  hasPendingRef.current = hasPendingChanges;

  const tokenRef = useRef<string | null>(loadDriveSession(driveConfig.clientId)?.accessToken ?? null);
  const initialUpdatedAtRef = useRef<string | undefined>(state.updatedAt);
  const lastRemoteAppliedAtRef = useRef<string | undefined>(undefined);
  const syncInFlightRef = useRef(false);
  const lastSyncAttemptAtRef = useRef(0);

  const updateDriveConfig = useCallback((patch: Partial<DriveSyncConfig>) => {
    setDriveConfig((prev) => {
      const next = { ...prev, ...patch };
      configRef.current = next;
      saveDriveConfig(next);
      return next;
    });
  }, []);

  const mutateState = useCallback(
    (updater: LearningState | ((prev: LearningState) => LearningState)) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next === prev) return prev;
        let nowIso = new Date().toISOString();
        if (nowIso === prev.updatedAt) {
          const bumpedMs = Date.parse(nowIso) + 1;
          nowIso = new Date(Number.isNaN(bumpedMs) ? Date.now() + 1 : bumpedMs).toISOString();
        }
        const updated: LearningState = {
          ...next,
          updatedAt: nowIso,
        };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore quota errors
        }
        return updated;
      });
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const handleSyncError = useCallback((err: unknown) => {
    if (err instanceof DriveAuthError) {
      clearDriveSession();
      tokenRef.current = null;
      setDriveStatus('auth_required');
      setDriveError(err.message);
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDriveStatus('offline');
      setDriveError('Offline – Änderungen werden lokal gespeichert und später synchronisiert.');
      return;
    }
    setDriveStatus('error');
    setDriveError(err instanceof Error ? err.message : 'Google Drive Sync fehlgeschlagen.');
  }, []);

  const refreshStatusDocIfEnabled = useCallback(
    async (token: string, snapshotState: LearningState) => {
      const cfg = configRef.current;
      if (!cfg.syncStatusDoc) return;
      try {
        const topicsForSnapshot = [
          ...LINGUISTIK_TOPICS,
          ...(snapshotState.profile.customTopics ?? []),
        ];
        const html = buildProgressSnapshotHtml(snapshotState, topicsForSnapshot);
        const doc = await upsertStatusDoc(token, html, cfg.statusDocId);
        updateDriveConfig({
          statusDocId: doc.id,
          statusDocUrl: doc.webViewLink,
          lastStatusDocSyncedAt: new Date().toISOString(),
        });
      } catch {
        // Keep primary JSON sync resilient even if status doc update hits a transient error
      }
    },
    [updateDriveConfig]
  );

  const pushStateWithToken = useCallback(
    async (token: string, explicitFileId?: string) => {
      const cfg = configRef.current;
      const payload = prepareStateForDrive(stateRef.current);
      const uploaded = await uploadSyncFile(token, payload, explicitFileId ?? cfg.fileId);
      const syncedAt = new Date().toISOString();
      updateDriveConfig({
        fileId: uploaded.id,
        lastSyncedAt: syncedAt,
        autoConnect: true,
      });
      await refreshStatusDocIfEnabled(token, stateRef.current);
      setHasPendingChanges(false);
      setDriveStatus('synced');
      setDriveError(null);
    },
    [refreshStatusDocIfEnabled, updateDriveConfig]
  );

  const runSmartSync = useCallback(
    async (token: string) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      lastSyncAttemptAtRef.current = Date.now();
      setDriveStatus('syncing');
      setDriveError(null);

      try {
        const cfg = configRef.current;
        let fileId = cfg.fileId;
        let remoteState: LearningState | null = null;

        if (fileId) {
          try {
            remoteState = await downloadSyncFile(token, fileId);
          } catch (err) {
            if (err instanceof Error && err.message === 'SYNC_FILE_NOT_FOUND') {
              fileId = undefined;
              updateDriveConfig({ fileId: undefined });
            } else {
              throw err;
            }
          }
        }

        if (!remoteState) {
          const found = await findSyncFile(token);
          if (found) {
            fileId = found.id;
            remoteState = await downloadSyncFile(token, found.id);
          }
        }

        if (!remoteState) {
          await pushStateWithToken(token, undefined);
          return;
        }

        const remoteTs = Date.parse(remoteState.updatedAt ?? '1970-01-01T00:00:00.000Z') || 0;
        const localTs = Date.parse(stateRef.current.updatedAt ?? '1970-01-01T00:00:00.000Z') || 0;

        if (remoteTs > localTs && !hasPendingRef.current) {
          const merged = mergeRemoteState(remoteState, stateRef.current);
          lastRemoteAppliedAtRef.current = merged.updatedAt;
          setState(merged);
          setHasPendingChanges(false);
          updateDriveConfig({
            fileId,
            lastSyncedAt: new Date().toISOString(),
            autoConnect: true,
          });
          if (cfg.syncStatusDoc && !cfg.statusDocId) {
            const existingDoc = await findStatusDoc(token).catch(() => null);
            if (existingDoc) {
              updateDriveConfig({
                statusDocId: existingDoc.id,
                statusDocUrl: existingDoc.webViewLink,
              });
            } else {
              await refreshStatusDocIfEnabled(token, merged);
            }
          }
          setDriveStatus('synced');
          setDriveError(null);
        } else if (remoteTs > localTs && hasPendingRef.current) {
          // Local edits happened right before sync; prefer local to avoid losing recent work
          await pushStateWithToken(token, fileId);
        } else if (localTs > remoteTs || hasPendingRef.current) {
          await pushStateWithToken(token, fileId);
        } else {
          setHasPendingChanges(false);
          updateDriveConfig({
            fileId,
            lastSyncedAt: new Date().toISOString(),
            autoConnect: true,
          });
          if (cfg.syncStatusDoc && !cfg.statusDocId) {
            const existingDoc = await findStatusDoc(token).catch(() => null);
            if (existingDoc) {
              updateDriveConfig({
                statusDocId: existingDoc.id,
                statusDocUrl: existingDoc.webViewLink,
              });
            } else {
              await refreshStatusDocIfEnabled(token, stateRef.current);
            }
          }
          setDriveStatus('synced');
          setDriveError(null);
        }
      } catch (err) {
        handleSyncError(err);
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [handleSyncError, pushStateWithToken, refreshStatusDocIfEnabled, updateDriveConfig]
  );

  const ensureDriveToken = useCallback(
    async (promptMode: '' | 'consent' | 'select_account' = ''): Promise<string> => {
      if (!promptMode && tokenRef.current) {
        const cached = loadDriveSession(configRef.current.clientId);
        if (cached) return cached.accessToken;
        tokenRef.current = null;
      }
      const session = await requestDriveToken(configRef.current.clientId, promptMode);
      tokenRef.current = session.accessToken;
      return session.accessToken;
    },
    []
  );

  const connectDrive = useCallback(
    async (promptMode: '' | 'consent' | 'select_account' = '') => {
      if (!configRef.current.clientId) {
        setDriveStatus('unconfigured');
        setDriveError('Bitte zuerst eine Google OAuth Client-ID eintragen.');
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setDriveStatus('offline');
        setDriveError('Keine Internetverbindung.');
        return;
      }
      setDriveStatus('connecting');
      setDriveError(null);
      try {
        const session = await requestDriveToken(configRef.current.clientId, promptMode);
        tokenRef.current = session.accessToken;
        const email = await fetchDriveUserEmail(session.accessToken).catch(() => null);
        updateDriveConfig({
          ...(email ? { userEmail: email } : {}),
          autoConnect: true,
        });
        await runSmartSync(session.accessToken);
      } catch (err) {
        handleSyncError(err);
      }
    },
    [handleSyncError, runSmartSync, updateDriveConfig]
  );

  const disconnectDrive = useCallback(() => {
    clearDriveSession();
    tokenRef.current = null;
    updateDriveConfig({ autoConnect: false });
    setDriveStatus(configRef.current.clientId ? 'disconnected' : 'unconfigured');
    setDriveError(null);
  }, [updateDriveConfig]);

  const syncDriveNow = useCallback(async () => {
    if (!configRef.current.clientId) {
      setDriveStatus('unconfigured');
      return;
    }
    try {
      const token = await ensureDriveToken('');
      await runSmartSync(token);
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, runSmartSync]);

  const syncStatusDocNow = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      const html = buildProgressSnapshotHtml(stateRef.current, allTopicsRef.current);
      const doc = await upsertStatusDoc(token, html, configRef.current.statusDocId);
      updateDriveConfig({
        statusDocId: doc.id,
        statusDocUrl: doc.webViewLink,
        lastStatusDocSyncedAt: new Date().toISOString(),
      });
      setDriveStatus('synced');
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, updateDriveConfig]);

  const pullFromDrive = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      let fileId = configRef.current.fileId;
      if (!fileId) {
        const found = await findSyncFile(token);
        fileId = found?.id;
      }
      if (!fileId) {
        setDriveStatus('synced');
        setDriveError('Auf Google Drive wurde noch keine lernatlas-sync.json gefunden.');
        return;
      }
      const remote = await downloadSyncFile(token, fileId);
      const merged = mergeRemoteState(remote, stateRef.current);
      lastRemoteAppliedAtRef.current = merged.updatedAt;
      setState(merged);
      setHasPendingChanges(false);
      updateDriveConfig({ fileId, lastSyncedAt: new Date().toISOString(), autoConnect: true });
      setDriveStatus('synced');
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, updateDriveConfig]);

  const pushToDrive = useCallback(async () => {
    if (!configRef.current.clientId) return;
    setDriveStatus('syncing');
    setDriveError(null);
    try {
      const token = await ensureDriveToken('');
      await pushStateWithToken(token);
    } catch (err) {
      handleSyncError(err);
    }
  }, [ensureDriveToken, handleSyncError, pushStateWithToken]);

  const setDriveClientId = useCallback(
    (rawClientId: string) => {
      const clean = rawClientId.trim();
      clearDriveSession();
      tokenRef.current = null;
      if (clean === configRef.current.clientId) return;
      updateDriveConfig({
        clientId: clean,
        fileId: undefined,
        statusDocId: undefined,
        statusDocUrl: undefined,
        lastStatusDocSyncedAt: undefined,
        userEmail: undefined,
        lastSyncedAt: undefined,
        autoConnect: false,
      });
      setDriveError(null);
      setDriveStatus(clean ? 'disconnected' : 'unconfigured');
    },
    [updateDriveConfig]
  );

  const setDriveSyncStatusDoc = useCallback(
    (enabled: boolean) => {
      updateDriveConfig({ syncStatusDoc: enabled });
    },
    [updateDriveConfig]
  );

  // Initial sync if a valid token is already in sessionStorage
  useEffect(() => {
    if (tokenRef.current && configRef.current.clientId) {
      void runSmartSync(tokenRef.current);
    }
  }, [runSmartSync]);

  // Debounced auto-save to Google Drive when local state changes
  useEffect(() => {
    if (!state.updatedAt) return;
    if (state.updatedAt === initialUpdatedAtRef.current) return;
    if (state.updatedAt === lastRemoteAppliedAtRef.current) return;

    setHasPendingChanges(true);
    const token = tokenRef.current;
    if (!token || !configRef.current.clientId) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDriveStatus('offline');
      return;
    }

    const timer = window.setTimeout(async () => {
      if (syncInFlightRef.current || !tokenRef.current) return;
      syncInFlightRef.current = true;
      setDriveStatus('syncing');
      try {
        await pushStateWithToken(tokenRef.current);
      } catch (err) {
        handleSyncError(err);
      } finally {
        syncInFlightRef.current = false;
      }
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [state.updatedAt, handleSyncError, pushStateWithToken]);

  // Re-sync when coming back online or returning to the tab
  useEffect(() => {
    const onOnline = () => {
      if (tokenRef.current && hasPendingRef.current) {
        void runSmartSync(tokenRef.current);
      }
    };
    const onVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        tokenRef.current &&
        !hasPendingRef.current &&
        Date.now() - lastSyncAttemptAtRef.current > 30_000
      ) {
        void runSmartSync(tokenRef.current);
      }
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [runSmartSync]);

  const allTopics = useMemo(
    () => [...LINGUISTIK_TOPICS, ...(state.profile.customTopics ?? [])],
    [state.profile.customTopics]
  );

  const pushToast = (amount: number, label: string, leveledUp?: number) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, amount, label, leveledUp }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const applyXpAndQuest = (
    prev: LearningState,
    amount: number,
    label: string,
    type: ActivityEntry['type'],
    questId?: string
  ): { next: LearningState; leveledUp?: number } => {
    const oldLevel = getLevelInfo(prev.profile.xp).level;
    let totalBonus = 0;

    const updatedQuests = prev.profile.dailyQuests.map((q) => {
      if (q.completed || !questId || q.id !== questId) return q;
      const nextProg = Math.min(q.target, q.progress + 1);
      const nowDone = nextProg >= q.target;
      if (nowDone) totalBonus += q.xpReward;
      return { ...q, progress: nextProg, completed: nowDone };
    });

    const newXp = prev.profile.xp + amount + totalBonus;
    const newLevelInfo = getLevelInfo(newXp);
    const leveledUp = newLevelInfo.level > oldLevel ? newLevelInfo.level : undefined;

    const entry: ActivityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type,
      label: totalBonus > 0 ? `${label} (+Quest-Bonus!)` : label,
      xpEarned: amount + totalBonus,
    };

    return {
      leveledUp,
      next: {
        ...prev,
        profile: {
          ...prev.profile,
          xp: newXp,
          level: newLevelInfo.level,
          lastActiveDate: new Date().toISOString().slice(0, 10),
          dailyQuests: updatedQuests,
          activityLog: [entry, ...prev.profile.activityLog].slice(0, 40),
        },
      },
    };
  };

  const awardXp = (amount: number, label: string, type: ActivityEntry['type'], questId?: string) => {
    mutateState((prev) => {
      const { next, leveledUp } = applyXpAndQuest(prev, amount, label, type, questId);
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(amount, label, leveledUp);
      return next;
    });
  };

  const ensureProgress = (prev: LearningState, topicId: string): TopicProgress => {
    return (
      prev.topicProgress[topicId] ?? {
        topicId,
        status: 'unexplored',
        mastery: 0,
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 0,
        nextReviewAt: null,
        lastReviewedAt: null,
        exploredBranchIds: [],
        starredBranchIds: [],
        completedLernziele: [],
        personalBranches: [],
        personalNotes: '',
        masteredPrimitives: [],
      }
    );
  };

  const discoverTopic = (topicId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      if (existing.status !== 'unexplored') return prev;

      const updated: TopicProgress = {
        ...existing,
        status: 'discovered',
        mastery: Math.max(existing.mastery, 12),
        nextReviewAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      };
      const topic = [...LINGUISTIK_TOPICS, ...(prev.profile.customTopics ?? [])].find((t) => t.id === topicId);
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updated },
        },
        35,
        `Gebiet entdeckt: ${topic?.regionName ?? topicId}`,
        'discover',
        'quest-discover'
      );
      soundFx.playDiscovery(prev.profile.soundEnabled);
      pushToast(35, `Nebel gelichtet: ${topic?.regionName ?? topicId}`, leveledUp);
      return next;
    });
  };

  const markBranchExplored = (topicId: string, branchId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      if (existing.exploredBranchIds.includes(branchId)) return prev;

      const nextExplored = [...existing.exploredBranchIds, branchId];
      const nextMastery = Math.min(100, Math.max(existing.mastery, 15) + 8);
      const updated: TopicProgress = {
        ...existing,
        status: nextMastery >= 80 ? 'mastered' : 'exploring',
        mastery: nextMastery,
        exploredBranchIds: nextExplored,
      };
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updated },
        },
        15,
        'Mindmap-Ast erschlossen',
        'mindmap',
        'quest-discover'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(15, 'Mindmap-Ast erschlossen', leveledUp);
      return next;
    });
  };

  const toggleBranchStar = (topicId: string, branchId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.starredBranchIds.includes(branchId);
      const nextStarred = has
        ? existing.starredBranchIds.filter((id) => id !== branchId)
        : [...existing.starredBranchIds, branchId];
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, starredBranchIds: nextStarred },
        },
      };
    });
  };

  const toggleLernziel = (topicId: string, index: number) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.completedLernziele.includes(index);
      const nextDone = has
        ? existing.completedLernziele.filter((i) => i !== index)
        : [...existing.completedLernziele, index];
      const bonusMastery = has ? existing.mastery : Math.min(100, existing.mastery + 4);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, completedLernziele: nextDone, mastery: bonusMastery },
        },
      };
    });
  };

  const togglePrimitiveMastered = (topicId: string, primitiveId: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const has = existing.masteredPrimitives.includes(primitiveId);
      const nextList = has
        ? existing.masteredPrimitives.filter((id) => id !== primitiveId)
        : [...existing.masteredPrimitives, primitiveId];
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, masteredPrimitives: nextList },
        },
      };
    });
  };

  const addPersonalBranch = (topicId: string, title: string, summary: string, detail: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const newBranch: MindmapBranch = {
        id: `user-br-${Date.now()}`,
        title,
        summary,
        curiosityHook: 'Eigene Verknüpfung aus deiner Mindmap',
        isUserAdded: true,
        children: detail.trim()
          ? [{ id: `leaf-${Date.now()}`, title: 'Detail / Beispiel', detail }]
          : [],
      };
      const updated: TopicProgress = {
        ...existing,
        status: existing.status === 'unexplored' ? 'exploring' : existing.status,
        personalBranches: [...existing.personalBranches, newBranch],
        exploredBranchIds: [...existing.exploredBranchIds, newBranch.id],
      };
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updated },
        },
        20,
        `Eigener Mindmap-Ast: ${title}`,
        'mindmap'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(20, 'Eigener Mindmap-Ast ergänzt', leveledUp);
      return next;
    });
  };

  const updatePersonalNotes = (topicId: string, notes: string) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: { ...existing, personalNotes: notes },
        },
      };
    });
  };

  const recordTopicReview = (
    topicId: string,
    quality: 1 | 2 | 3 | 4 | 5,
    label: string,
    type: ActivityEntry['type']
  ) => {
    mutateState((prev) => {
      const existing = ensureProgress(prev, topicId);
      const sm2 = calculateNextReview(existing, quality);
      const updated: TopicProgress = { ...existing, ...sm2 };
      const xpGain = quality >= 4 ? 45 : quality === 3 ? 30 : 15;
      const questId = type === 'teddy' || type === 'curveball' ? 'quest-teddy-or-cb' : undefined;
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: { ...prev.topicProgress, [topicId]: updated },
        },
        xpGain,
        label,
        type,
        questId
      );
      if (quality >= 3) soundFx.playCorrect(prev.profile.soundEnabled);
      else soundFx.playWrong(prev.profile.soundEnabled);
      pushToast(xpGain, label, leveledUp);
      return next;
    });
  };

  const addCustomCurveball = (cb: Omit<CurveballQuestion, 'id' | 'createdAt'>) => {
    mutateState((prev) => {
      const newCb: CurveballQuestion = {
        ...cb,
        id: `cb-user-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            customCurveballs: [newCb, ...prev.profile.customCurveballs],
          },
        },
        25,
        'Eigene Curveball-Frage erstellt',
        'curveball'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(25, 'Curveball gespeichert!', leveledUp);
      return next;
    });
  };

  const addCustomCurveballsBatch = (items: Omit<CurveballQuestion, 'id' | 'createdAt'>[]) => {
    if (items.length === 0) return;
    mutateState((prev) => {
      const stamp = Date.now();
      const created: CurveballQuestion[] = items.map((cb, idx) => ({
        ...cb,
        id: `cb-gem-${stamp}-${idx}`,
        createdAt: new Date().toISOString(),
      }));
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            customCurveballs: [...created, ...prev.profile.customCurveballs],
          },
        },
        25,
        `${created.length} Curveball${created.length === 1 ? '' : 's'} aus Gemini importiert`,
        'curveball'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(25, `${created.length} Curveball${created.length === 1 ? '' : 's'} importiert!`, leveledUp);
      return next;
    });
  };

  const addCustomBossQuestions = (questions: BossQuestion[]) => {
    if (questions.length === 0) return;
    mutateState((prev) => {
      const existing = prev.profile.customBossQuestions ?? [];
      const seen = new Set(existing.map((q) => q.prompt.trim().toLowerCase()));
      const unique = questions.filter((q) => !seen.has(q.prompt.trim().toLowerCase()));
      if (unique.length === 0) return prev;
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            customBossQuestions: [...unique, ...existing],
          },
        },
        20,
        `${unique.length} Boss-Testfragen aus Gemini importiert`,
        'boss'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(20, `${unique.length} neue Boss-Fragen gespeichert!`, leveledUp);
      return next;
    });
  };

  const recordBossVictory = (title: string, score: number, total: number, topicIds: string[]) => {
    mutateState((prev) => {
      const ratio = total > 0 ? score / total : 0;
      const quality: 1 | 2 | 3 | 4 | 5 = ratio >= 0.85 ? 5 : ratio >= 0.65 ? 4 : ratio >= 0.45 ? 3 : 2;
      const nextProgressMap = { ...prev.topicProgress };
      for (const tid of topicIds) {
        const existing = ensureProgress(prev, tid);
        nextProgressMap[tid] = { ...existing, ...calculateNextReview(existing, quality) };
      }

      const trophy: BossTrophy = {
        id: `trophy-${Date.now()}`,
        title,
        earnedAt: new Date().toISOString(),
        score,
        total,
      };
      const xpGain = Math.max(25, Math.round(score * 25 + (ratio >= 0.7 ? 50 : 0)));
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          topicProgress: nextProgressMap,
          profile: {
            ...prev.profile,
            bossTrophies: ratio >= 0.6 ? [trophy, ...prev.profile.bossTrophies] : prev.profile.bossTrophies,
          },
        },
        xpGain,
        `Boss-Fight: ${score}/${total} richtig`,
        'boss'
      );
      if (ratio >= 0.6) soundFx.playBossVictory(prev.profile.soundEnabled);
      pushToast(xpGain, `Boss-Fight abgeschlossen (${score}/${total})`, leveledUp);
      return next;
    });
  };

  const reviewBibleVerse = (verseId: string, quality: 1 | 2 | 3 | 4 | 5) => {
    mutateState((prev) => {
      const verse = prev.bibleVerses.find((v) => v.id === verseId);
      if (!verse) return prev;
      const updatedFields = calculateVerseReview(verse, quality);
      const nextVerses = prev.bibleVerses.map((v) => (v.id === verseId ? { ...v, ...updatedFields } : v));
      const xpGain = quality >= 4 ? 35 : quality === 3 ? 25 : 15;
      const { next, leveledUp } = applyXpAndQuest(
        { ...prev, bibleVerses: nextVerses },
        xpGain,
        `Bibelvers geübt: ${verse.reference}`,
        'bible',
        'quest-bible'
      );
      if (quality >= 3) soundFx.playCorrect(prev.profile.soundEnabled);
      pushToast(xpGain, `Bibelvers gefestigt: ${verse.reference}`, leveledUp);
      return next;
    });
  };

  const addBibleVerse = (reference: string, text: string, theme: string, translation = 'Eigene Übersetzung') => {
    const cleanText = text.trim();
    const rawChunks = cleanText
      .split(/(?<=[.;!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const chunks = rawChunks.length > 0 ? rawChunks : [cleanText];
    const newVerse: BibleVerse = {
      id: `verse-${Date.now()}`,
      reference: reference.trim(),
      translation,
      theme: theme.trim() || 'Persönlich',
      text: cleanText,
      chunks,
      mastery: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewAt: new Date().toISOString(),
      lastReviewedAt: null,
      streak: 0,
    };
    mutateState((prev) => ({
      ...prev,
      bibleVerses: [newVerse, ...prev.bibleVerses],
    }));
  };

  const deleteBibleVerse = (verseId: string) => {
    mutateState((prev) => ({
      ...prev,
      bibleVerses: prev.bibleVerses.filter((v) => v.id !== verseId),
    }));
  };

  const addBook = (book: Omit<BookEntry, 'id' | 'addedAt'>) => {
    const entry: BookEntry = {
      ...book,
      id: `book-${Date.now()}`,
      addedAt: new Date().toISOString(),
    };
    mutateState((prev) => {
      const { next, leveledUp } = applyXpAndQuest(
        { ...prev, books: [entry, ...prev.books] },
        30,
        `Buch erfasst: ${book.title}`,
        'book'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(30, `Buch hinzugefügt: ${book.title}`, leveledUp);
      return next;
    });
  };

  const toggleBookFact = (bookId: string, factId: string) => {
    mutateState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id !== bookId
          ? b
          : {
              ...b,
              lastReviewedAt: new Date().toISOString(),
              facts: b.facts.map((f) => (f.id === factId ? { ...f, mastered: !f.mastered } : f)),
            }
      ),
    }));
  };

  const addBookFact = (bookId: string, text: string, whyItMatters: string) => {
    mutateState((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id !== bookId
          ? b
          : {
              ...b,
              facts: [
                ...b.facts,
                { id: `fact-${Date.now()}`, text, whyItMatters, mastered: false },
              ],
            }
      ),
    }));
  };

  const deleteBook = (bookId: string) => {
    mutateState((prev) => ({
      ...prev,
      books: prev.books.filter((b) => b.id !== bookId),
    }));
  };

  const updateGeminiLinks = (patch: Partial<GeminiLinksConfig>) => {
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        geminiLinks: normalizeGeminiLinks({
          ...prev.profile.geminiLinks,
          ...patch,
          subjectNotebookUrls: {
            ...(prev.profile.geminiLinks?.subjectNotebookUrls ?? {}),
            ...(patch.subjectNotebookUrls ?? {}),
          },
        }),
      },
    }));
  };

  const setSubjectNotebookUrl = (subjectId: string, url: string) => {
    mutateState((prev) => {
      const current = normalizeGeminiLinks(prev.profile.geminiLinks);
      const nextMap = { ...current.subjectNotebookUrls };
      if (url.trim()) {
        nextMap[subjectId] = url.trim();
      } else {
        delete nextMap[subjectId];
      }
      return {
        ...prev,
        profile: {
          ...prev.profile,
          geminiLinks: {
            ...current,
            subjectNotebookUrls: nextMap,
          },
        },
      };
    });
  };

  const toggleSound = () => {
    mutateState((prev) => ({
      ...prev,
      profile: { ...prev.profile, soundEnabled: !prev.profile.soundEnabled },
    }));
  };

  const addCustomSubjectWithTopics = (
    subject: Omit<CustomSubject, 'id' | 'createdAt'>,
    topics: Omit<TopicRegion, 'id' | 'subjectId'>[]
  ): string => {
    const subjectId = `subj-${Date.now()}`;
    const newSubj: CustomSubject = {
      ...subject,
      id: subjectId,
      createdAt: new Date().toISOString(),
    };
    const newTopics: TopicRegion[] = topics.map((t, idx) => ({
      ...t,
      id: `${subjectId}-t${idx + 1}`,
      subjectId,
    }));

    mutateState((prev) => {
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          profile: {
            ...prev.profile,
            customSubjects: [...(prev.profile.customSubjects ?? []), newSubj],
            customTopics: [...(prev.profile.customTopics ?? []), ...newTopics],
          },
        },
        40,
        `Neues Fach angelegt: ${subject.name}`,
        'discover'
      );
      soundFx.playDiscovery(prev.profile.soundEnabled);
      pushToast(40, `Neues Fach bereit: ${subject.name}`, leveledUp);
      return next;
    });
    return subjectId;
  };

  const addPendenz = (
    item: Omit<PendenzItem, 'id' | 'createdAt' | 'status' | 'completedAt'> & { status?: PendenzStatus }
  ): string => {
    const id = `pend-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: PendenzItem = {
      ...item,
      id,
      status: item.status ?? 'todo',
      createdAt: new Date().toISOString(),
      completedAt: item.status === 'done' ? new Date().toISOString() : null,
    };
    mutateState((prev) => {
      const { next, leveledUp } = applyXpAndQuest(
        {
          ...prev,
          pendenzen: [newItem, ...(prev.pendenzen ?? [])],
        },
        10,
        `Pendenz erfasst: ${newItem.title}`,
        'pendenz'
      );
      soundFx.playXp(prev.profile.soundEnabled);
      pushToast(10, `Erfasst: ${newItem.title}`, leveledUp);
      return next;
    });
    return id;
  };

  const updatePendenz = (id: string, patch: Partial<PendenzItem>) => {
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const setPendenzStatus = (id: string, status: PendenzStatus) => {
    mutateState((prev) => {
      const current = (prev.pendenzen ?? []).find((p) => p.id === id);
      if (!current) return prev;
      const nowDone = status === 'done' && current.status !== 'done';
      const updatedList = (prev.pendenzen ?? []).map((p) =>
        p.id !== id
          ? p
          : {
              ...p,
              status,
              completedAt: status === 'done' ? new Date().toISOString() : null,
            }
      );

      if (!nowDone) {
        return { ...prev, pendenzen: updatedList };
      }

      const xpGain = current.category === 'exam' ? 50 : 30;
      const { next, leveledUp } = applyXpAndQuest(
        { ...prev, pendenzen: updatedList },
        xpGain,
        `Abgehakt: ${current.title}`,
        'pendenz'
      );
      if (current.category === 'exam') {
        soundFx.playBossVictory(prev.profile.soundEnabled);
      } else {
        soundFx.playCorrect(prev.profile.soundEnabled);
      }
      pushToast(xpGain, `Erledigt: ${current.title}`, leveledUp);
      return next;
    });
  };

  const togglePendenzSubtask = (pendenzId: string, subtaskId: string) => {
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) =>
        p.id !== pendenzId
          ? p
          : {
              ...p,
              subtasks: (p.subtasks ?? []).map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s
              ),
            }
      ),
    }));
  };

  const addPendenzSubtask = (pendenzId: string, label: string) => {
    const clean = label.trim();
    if (!clean) return;
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).map((p) =>
        p.id !== pendenzId
          ? p
          : {
              ...p,
              subtasks: [
                ...(p.subtasks ?? []),
                { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label: clean, done: false },
              ],
            }
      ),
    }));
  };

  const deletePendenz = (id: string) => {
    mutateState((prev) => ({
      ...prev,
      pendenzen: (prev.pendenzen ?? []).filter((p) => p.id !== id),
    }));
  };

  const exportBackupJson = () => JSON.stringify(state, null, 2);

  const importBackupJson = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr) as LearningState;
      if (!parsed.profile || !parsed.topicProgress) return false;
      if (!Array.isArray(parsed.pendenzen)) {
        parsed.pendenzen = buildStarterPendenzen();
      }
      parsed.profile.geminiLinks = normalizeGeminiLinks(parsed.profile.geminiLinks);
      if (!Array.isArray(parsed.profile.customBossQuestions)) {
        parsed.profile.customBossQuestions = [];
      }
      mutateState(parsed);
      return true;
    } catch {
      return false;
    }
  };

  const resetAllData = () => {
    const keptLinks = normalizeGeminiLinks(stateRef.current.profile.geminiLinks);
    const fresh = createInitialLearningState();
    fresh.profile.geminiLinks = keptLinks;
    mutateState({ ...fresh, updatedAt: new Date().toISOString() });
  };

  const driveSync = useMemo<DriveSyncController>(
    () => ({
      status: driveStatus,
      clientId: driveConfig.clientId,
      syncStatusDoc: driveConfig.syncStatusDoc,
      statusDocUrl: driveConfig.statusDocUrl,
      lastStatusDocSyncedAt: driveConfig.lastStatusDocSyncedAt,
      userEmail: driveConfig.userEmail,
      lastSyncedAt: driveConfig.lastSyncedAt,
      hasPendingChanges,
      errorMessage: driveError,
      setClientId: setDriveClientId,
      setSyncStatusDoc: setDriveSyncStatusDoc,
      connect: connectDrive,
      disconnect: disconnectDrive,
      syncNow: syncDriveNow,
      syncStatusDocNow,
      pullFromDrive,
      pushToDrive,
    }),
    [
      driveStatus,
      driveConfig.clientId,
      driveConfig.syncStatusDoc,
      driveConfig.statusDocUrl,
      driveConfig.lastStatusDocSyncedAt,
      driveConfig.userEmail,
      driveConfig.lastSyncedAt,
      hasPendingChanges,
      driveError,
      setDriveClientId,
      setDriveSyncStatusDoc,
      connectDrive,
      disconnectDrive,
      syncDriveNow,
      syncStatusDocNow,
      pullFromDrive,
      pushToDrive,
    ]
  );

  return React.createElement(
    LearningContext.Provider,
    {
      value: {
        state,
        allTopics,
        toasts,
        dismissToast,
        awardXp,
        discoverTopic,
        markBranchExplored,
        toggleBranchStar,
        toggleLernziel,
        togglePrimitiveMastered,
        addPersonalBranch,
        updatePersonalNotes,
        recordTopicReview,
        addCustomCurveball,
        addCustomCurveballsBatch,
        addCustomBossQuestions,
        recordBossVictory,
        reviewBibleVerse,
        addBibleVerse,
        deleteBibleVerse,
        addBook,
        toggleBookFact,
        addBookFact,
        deleteBook,
        updateGeminiLinks,
        setSubjectNotebookUrl,
        toggleSound,
        addCustomSubjectWithTopics,
        addPendenz,
        updatePendenz,
        setPendenzStatus,
        togglePendenzSubtask,
        addPendenzSubtask,
        deletePendenz,
        exportBackupJson,
        importBackupJson,
        resetAllData,
        driveSync,
      },
    },
    children
  );
};

export function useLearningStore(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearningStore must be used inside LearningProvider');
  return ctx;
}
