import {
  buildStarterPendenzen,
  DEFAULT_GEMINI_LINKS,
  DEFAULT_SUBJECT_EXAM_CONFIGS,
} from '../data/starterData';
import { mergeIslandFarmState } from '../data/islandFarm';
import { GeminiLinksConfig, LearningState } from '../types/learning';

export const DRIVE_SCOPE =
  'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly';
export const SYNC_FILE_NAME = 'lernatlas-sync.json';
export const STATUS_DOC_NAME = 'LernAtlas – Aktueller Lernstand';
export const INBOX_DOC_NAME = 'LernAtlas – Gemini Inbox';
export const GEMINI_LOG_MARKER = 'LERNATLAS_SYNC_LOG_V1';
export const GOOGLE_DOC_MIME = 'application/vnd.google-apps.document';
export const DRIVE_CONFIG_KEY = 'lernatlas_gdrive_config_v1';
export const DRIVE_SESSION_KEY = 'lernatlas_gdrive_session_v1';

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export interface DriveSyncConfig {
  clientId: string;
  syncStatusDoc: boolean;
  fileId?: string;
  statusDocId?: string;
  statusDocUrl?: string;
  lastStatusDocSyncedAt?: string;
  inboxDocId?: string;
  inboxDocUrl?: string;
  lastInboxCheckedAt?: string;
  lastInboxImportCount?: number;
  userEmail?: string;
  lastSyncedAt?: string;
  autoConnect?: boolean;
}

export interface DriveSession {
  accessToken: string;
  expiresAt: number;
  clientId: string;
}

export type DriveSyncStatus =
  | 'unconfigured'
  | 'disconnected'
  | 'connecting'
  | 'syncing'
  | 'synced'
  | 'auth_required'
  | 'offline'
  | 'error';

export class DriveAuthError extends Error {
  readonly isAuthError = true;
  constructor(message = 'Google Drive Sitzung abgelaufen. Bitte erneut verbinden.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: TokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => TokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export function loadDriveConfig(): DriveSyncConfig {
  try {
    const raw = localStorage.getItem(DRIVE_CONFIG_KEY);
    if (!raw) {
      return { clientId: '', syncStatusDoc: true };
    }
    const parsed = JSON.parse(raw) as Partial<DriveSyncConfig>;
    return {
      clientId: typeof parsed.clientId === 'string' ? parsed.clientId.trim() : '',
      syncStatusDoc: typeof parsed.syncStatusDoc === 'boolean' ? parsed.syncStatusDoc : true,
      fileId: typeof parsed.fileId === 'string' ? parsed.fileId : undefined,
      statusDocId: typeof parsed.statusDocId === 'string' ? parsed.statusDocId : undefined,
      statusDocUrl: typeof parsed.statusDocUrl === 'string' ? parsed.statusDocUrl : undefined,
      lastStatusDocSyncedAt:
        typeof parsed.lastStatusDocSyncedAt === 'string' ? parsed.lastStatusDocSyncedAt : undefined,
      inboxDocId: typeof parsed.inboxDocId === 'string' ? parsed.inboxDocId : undefined,
      inboxDocUrl: typeof parsed.inboxDocUrl === 'string' ? parsed.inboxDocUrl : undefined,
      lastInboxCheckedAt:
        typeof parsed.lastInboxCheckedAt === 'string' ? parsed.lastInboxCheckedAt : undefined,
      lastInboxImportCount:
        typeof parsed.lastInboxImportCount === 'number' ? parsed.lastInboxImportCount : undefined,
      userEmail: typeof parsed.userEmail === 'string' ? parsed.userEmail : undefined,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : undefined,
      autoConnect: Boolean(parsed.autoConnect),
    };
  } catch {
    return { clientId: '', syncStatusDoc: true };
  }
}

export function saveDriveConfig(cfg: DriveSyncConfig): void {
  try {
    localStorage.setItem(DRIVE_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function loadDriveSession(clientId: string): DriveSession | null {
  if (!clientId) return null;
  try {
    const raw = sessionStorage.getItem(DRIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DriveSession>;
    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.clientId !== clientId
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now() + 60_000) {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      expiresAt: parsed.expiresAt,
      clientId: parsed.clientId,
    };
  } catch {
    return null;
  }
}

export function saveDriveSession(session: DriveSession): void {
  try {
    sessionStorage.setItem(DRIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearDriveSession(): void {
  try {
    sessionStorage.removeItem(DRIVE_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function extractClientIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;

  const searchParams = new URLSearchParams(window.location.search);
  const fromSearch = searchParams.get('gdrive_client_id');
  if (fromSearch && fromSearch.trim()) {
    searchParams.delete('gdrive_client_id');
    const nextSearch = searchParams.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', cleanUrl);
    return fromSearch.trim();
  }

  const hash = window.location.hash;
  if (hash && hash.includes('gdrive_client_id=')) {
    const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
    const hashParams = new URLSearchParams(rawHash);
    const fromHash = hashParams.get('gdrive_client_id');
    if (fromHash && fromHash.trim()) {
      hashParams.delete('gdrive_client_id');
      const nextHash = hashParams.toString();
      const cleanUrl = `${window.location.pathname}${window.location.search}${nextHash ? `#${nextHash}` : ''}`;
      window.history.replaceState(null, '', cleanUrl);
      return fromHash.trim();
    }
  }

  return null;
}

let gisLoadPromise: Promise<void> | null = null;

export function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      gisLoadPromise = null;
      reject(new Error('Google Login-Skript konnte nicht geladen werden (Timeout oder offline).'));
    }, 12_000);

    const finish = () => {
      if (window.google?.accounts?.oauth2) {
        window.clearTimeout(timeoutId);
        resolve();
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        finish();
        return;
      }
      existing.addEventListener('load', finish, { once: true });
      existing.addEventListener(
        'error',
        () => {
          window.clearTimeout(timeoutId);
          gisLoadPromise = null;
          reject(new Error('Google Login-Skript konnte nicht geladen werden.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = finish;
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      gisLoadPromise = null;
      reject(new Error('Google Login-Skript konnte nicht geladen werden (Netzwerk prüfen).'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestDriveToken(
  clientId: string,
  promptMode: '' | 'consent' | 'select_account' = ''
): Promise<DriveSession> {
  const cleanClientId = clientId.trim();
  if (!cleanClientId) {
    throw new Error('Bitte zuerst eine Google OAuth Client-ID eintragen.');
  }

  await loadGisScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services sind noch nicht bereit.');
  }

  return new Promise<DriveSession>((resolve, reject) => {
    let settled = false;
    const tokenClient = oauth2.initTokenClient({
      client_id: cleanClientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (settled) return;
        settled = true;
        if (resp.error || !resp.access_token) {
          reject(
            new Error(
              resp.error_description || resp.error || 'Google Anmeldung wurde abgebrochen.'
            )
          );
          return;
        }
        const expiresIn = typeof resp.expires_in === 'number' ? resp.expires_in : 3600;
        const session: DriveSession = {
          accessToken: resp.access_token,
          expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000,
          clientId: cleanClientId,
        };
        saveDriveSession(session);
        resolve(session);
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        const msg =
          err.type === 'popup_closed'
            ? 'Google Anmeldefenster wurde geschlossen.'
            : err.type === 'popup_failed_to_open'
            ? 'Popup wurde vom Browser blockiert. Bitte Popups für diese Seite erlauben.'
            : err.message || 'Google Anmeldung fehlgeschlagen.';
        reject(new Error(msg));
      },
    });

    tokenClient.requestAccessToken({ prompt: promptMode });
  });
}

async function driveFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  return res;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    if (data?.error?.message) return data.error.message;
  } catch {
    // ignore JSON parse failure
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function fetchDriveUserEmail(token: string): Promise<string | null> {
  const res = await driveFetch(
    'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',
    token
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { user?: { emailAddress?: string } };
  return data.user?.emailAddress ?? null;
}

export async function findSyncFile(
  token: string
): Promise<{ id: string; modifiedTime: string } | null> {
  const q = encodeURIComponent(`name='${SYNC_FILE_NAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`;
  const res = await driveFetch(url, token);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Konnte Google Drive nicht durchsuchen'));
  }
  const data = (await res.json()) as {
    files?: Array<{ id?: string; modifiedTime?: string }>;
  };
  const first = data.files?.[0];
  if (!first?.id) return null;
  return {
    id: first.id,
    modifiedTime: first.modifiedTime ?? new Date().toISOString(),
  };
}

export async function downloadSyncFile(token: string, fileId: string): Promise<LearningState> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await driveFetch(url, token);
  if (res.status === 404) {
    throw new Error('SYNC_FILE_NOT_FOUND');
  }
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Konnte Sync-Datei nicht von Drive laden'));
  }
  const parsed = (await res.json()) as Partial<LearningState>;
  if (!parsed || !parsed.profile || !parsed.topicProgress) {
    throw new Error('Ungültiges Format in lernatlas-sync.json.');
  }
  return parsed as LearningState;
}

export async function uploadSyncFile(
  token: string,
  payload: LearningState,
  existingFileId?: string
): Promise<{ id: string; modifiedTime: string }> {
  const jsonBody = JSON.stringify(payload);

  if (existingFileId) {
    const patchUrl = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      existingFileId
    )}?uploadType=media&fields=id,modifiedTime`;
    const patchRes = await driveFetch(patchUrl, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: jsonBody,
    });
    if (patchRes.ok) {
      const data = (await patchRes.json()) as { id: string; modifiedTime?: string };
      return { id: data.id, modifiedTime: data.modifiedTime ?? new Date().toISOString() };
    }
    if (patchRes.status !== 404) {
      throw new Error(await parseErrorMessage(patchRes, 'Upload zu Google Drive fehlgeschlagen'));
    }
  }

  const boundary = `lernatlas_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const metadata = JSON.stringify({
    name: SYNC_FILE_NAME,
    mimeType: 'application/json',
    description: 'LernAtlas automatischer Lernstand-Sync',
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonBody,
    `--${boundary}--`,
  ].join('\r\n');

  const createUrl =
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime';
  const createRes = await driveFetch(createUrl, token, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipartBody,
  });

  if (!createRes.ok) {
    throw new Error(
      await parseErrorMessage(createRes, 'Konnte Sync-Datei auf Google Drive nicht anlegen')
    );
  }
  const created = (await createRes.json()) as { id: string; modifiedTime?: string };
  return { id: created.id, modifiedTime: created.modifiedTime ?? new Date().toISOString() };
}

export async function findStatusDoc(
  token: string
): Promise<{ id: string; webViewLink: string } | null> {
  const q = encodeURIComponent(
    `name='${STATUS_DOC_NAME}' and mimeType='${GOOGLE_DOC_MIME}' and trashed=false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,webViewLink,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`;
  const res = await driveFetch(url, token);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Konnte Google Doc nicht suchen'));
  }
  const data = (await res.json()) as {
    files?: Array<{ id?: string; webViewLink?: string }>;
  };
  const first = data.files?.[0];
  if (!first?.id) return null;
  return {
    id: first.id,
    webViewLink: first.webViewLink || `https://docs.google.com/document/d/${first.id}/edit`,
  };
}

export async function upsertStatusDoc(
  token: string,
  htmlContent: string,
  existingDocId?: string
): Promise<{ id: string; webViewLink: string }> {
  let targetId = existingDocId;

  if (!targetId) {
    const existing = await findStatusDoc(token).catch(() => null);
    if (existing) targetId = existing.id;
  }

  if (targetId) {
    const patchUrl = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
      targetId
    )}?uploadType=media&fields=id,webViewLink`;
    const patchRes = await driveFetch(patchUrl, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'text/html; charset=UTF-8' },
      body: htmlContent,
    });
    if (patchRes.ok) {
      const data = (await patchRes.json()) as { id: string; webViewLink?: string };
      return {
        id: data.id,
        webViewLink: data.webViewLink || `https://docs.google.com/document/d/${data.id}/edit`,
      };
    }
    if (patchRes.status !== 404) {
      throw new Error(
        await parseErrorMessage(patchRes, 'Konnte Lernstand-Google-Doc nicht aktualisieren')
      );
    }
  }

  const boundary = `lernatlas_doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const metadata = JSON.stringify({
    name: STATUS_DOC_NAME,
    mimeType: GOOGLE_DOC_MIME,
    description: 'Automatisch aktualisierter Lernstand aus LernAtlas für Gemini & Gemini Notebook',
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    htmlContent,
    `--${boundary}--`,
  ].join('\r\n');

  const createUrl =
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';
  const createRes = await driveFetch(createUrl, token, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipartBody,
  });

  if (!createRes.ok) {
    throw new Error(
      await parseErrorMessage(createRes, 'Konnte Lernstand-Google-Doc nicht anlegen')
    );
  }
  const created = (await createRes.json()) as { id: string; webViewLink?: string };
  return {
    id: created.id,
    webViewLink: created.webViewLink || `https://docs.google.com/document/d/${created.id}/edit`,
  };
}

export async function findInboxDoc(
  token: string
): Promise<{ id: string; webViewLink: string; modifiedTime: string } | null> {
  const q = encodeURIComponent(
    `name='${INBOX_DOC_NAME}' and mimeType='${GOOGLE_DOC_MIME}' and trashed=false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,webViewLink,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`;
  const res = await driveFetch(url, token);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Konnte Gemini-Inbox-Doc nicht suchen'));
  }
  const data = (await res.json()) as {
    files?: Array<{ id?: string; webViewLink?: string; modifiedTime?: string }>;
  };
  const first = data.files?.[0];
  if (!first?.id) return null;
  return {
    id: first.id,
    webViewLink: first.webViewLink || `https://docs.google.com/document/d/${first.id}/edit`,
    modifiedTime: first.modifiedTime ?? new Date().toISOString(),
  };
}

export async function ensureInboxDoc(
  token: string,
  existingDocId?: string
): Promise<{ id: string; webViewLink: string }> {
  if (existingDocId) {
    const checkUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      existingDocId
    )}?fields=id,webViewLink,trashed`;
    const checkRes = await driveFetch(checkUrl, token);
    if (checkRes.ok) {
      const info = (await checkRes.json()) as {
        id?: string;
        webViewLink?: string;
        trashed?: boolean;
      };
      if (info.id && !info.trashed) {
        return {
          id: info.id,
          webViewLink: info.webViewLink || `https://docs.google.com/document/d/${info.id}/edit`,
        };
      }
    }
  }

  const found = await findInboxDoc(token).catch(() => null);
  if (found) {
    return { id: found.id, webViewLink: found.webViewLink };
  }

  const initialHtml = `<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><title>${INBOX_DOC_NAME}</title></head>
<body style="font-family:Arial,sans-serif;line-height:1.45;color:#111827;">
  <h1>${INBOX_DOC_NAME}</h1>
  <p><strong>Zweck:</strong> Dieses Dokument ist die Schreib-Inbox für Gemini (Projekt/Gem). Nach einer Lern- oder Abfrage-Session hängt Gemini hier unten jeweils einen kompakten <code>${GEMINI_LOG_MARKER}</code>-JSON-Block an.</p>
  <p><em>Wichtig: LernAtlas liest dieses Dokument automatisch beim Öffnen und Synchronisieren und übernimmt neue Sessions einmalig (Deduplizierung über <code>sessionId</code>). Alte Einträge können einfach stehen bleiben oder gelegentlich archiviert werden.</em></p>
  <hr/>
</body>
</html>`;

  const boundary = `lernatlas_inbox_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const metadata = JSON.stringify({
    name: INBOX_DOC_NAME,
    mimeType: GOOGLE_DOC_MIME,
    description: 'Schreib-Inbox für LernAtlas-Sessions aus Gemini (LERNATLAS_SYNC_LOG_V1)',
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    initialHtml,
    `--${boundary}--`,
  ].join('\r\n');

  const createUrl =
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';
  const createRes = await driveFetch(createUrl, token, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipartBody,
  });

  if (!createRes.ok) {
    throw new Error(
      await parseErrorMessage(createRes, 'Konnte Gemini-Inbox-Google-Doc nicht anlegen')
    );
  }
  const created = (await createRes.json()) as { id: string; webViewLink?: string };
  return {
    id: created.id,
    webViewLink: created.webViewLink || `https://docs.google.com/document/d/${created.id}/edit`,
  };
}

export async function exportGoogleDocAsText(token: string, docId: string): Promise<string> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    docId
  )}/export?mimeType=text%2Fplain`;
  const res = await driveFetch(url, token);
  if (res.status === 404 || res.status === 403) {
    return '';
  }
  if (!res.ok) {
    return '';
  }
  return await res.text();
}

export async function findExternalGeminiLogDocs(
  token: string
): Promise<Array<{ id: string; name: string; modifiedTime: string }>> {
  const q = encodeURIComponent(
    `mimeType='${GOOGLE_DOC_MIME}' and trashed=false and (name contains 'LernAtlas-Log' or fullText contains '${GEMINI_LOG_MARKER}')`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=12`;
  const res = await driveFetch(url, token);
  if (res.status === 403 || res.status === 400) {
    return [];
  }
  if (!res.ok) {
    return [];
  }
  const data = (await res.json()) as {
    files?: Array<{ id?: string; name?: string; modifiedTime?: string }>;
  };
  return (data.files ?? [])
    .filter((f): f is { id: string; name: string; modifiedTime?: string } => Boolean(f.id && f.name))
    .filter((f) => f.name !== STATUS_DOC_NAME)
    .map((f) => ({
      id: f.id,
      name: f.name,
      modifiedTime: f.modifiedTime ?? new Date().toISOString(),
    }));
}

export async function findDriveFileByName(
  token: string,
  fileName: string
): Promise<{ id: string; name: string; webViewLink: string } | null> {
  const clean = fileName.trim();
  if (!clean) return null;

  const esc = (val: string) => val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const baseNoExt = clean.replace(/\.[^.]+$/, '');
  const topicPrefix = clean.match(/^(\d{2})/)?.[1];

  const queries = [
    `name='${esc(clean)}' and trashed=false`,
    `name contains '${esc(baseNoExt)}' and trashed=false`,
  ];
  if (topicPrefix) {
    queries.push(`name contains 'Thema ${Number(topicPrefix)}' and mimeType='application/zip' and trashed=false`);
  }

  for (const rawQ of queries) {
    const q = encodeURIComponent(rawQ);
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink,mimeType)&pageSize=5`;
    const res = await driveFetch(url, token);
    if (!res.ok) continue;
    const data = (await res.json()) as {
      files?: Array<{ id?: string; name?: string; webViewLink?: string }>;
    };
    const hit = data.files?.find((f) => f.id && f.name);
    if (hit?.id && hit.name) {
      return {
        id: hit.id,
        name: hit.name,
        webViewLink: hit.webViewLink || `https://drive.google.com/file/d/${hit.id}/view`,
      };
    }
  }
  return null;
}

function mergeGeminiLinks(
  remoteLinks?: Partial<GeminiLinksConfig>,
  localLinks?: Partial<GeminiLinksConfig>
): GeminiLinksConfig {
  return {
    geminiChatUrl:
      remoteLinks?.geminiChatUrl?.trim() ||
      localLinks?.geminiChatUrl?.trim() ||
      DEFAULT_GEMINI_LINKS.geminiChatUrl,
    notebookUrl:
      remoteLinks?.notebookUrl?.trim() ||
      localLinks?.notebookUrl?.trim() ||
      DEFAULT_GEMINI_LINKS.notebookUrl,
    subjectNotebookUrls: {
      ...(localLinks?.subjectNotebookUrls ?? {}),
      ...(remoteLinks?.subjectNotebookUrls ?? {}),
    },
    driveFolderUrl:
      remoteLinks?.driveFolderUrl?.trim() ||
      localLinks?.driveFolderUrl?.trim() ||
      DEFAULT_GEMINI_LINKS.driveFolderUrl,
  };
}

export function prepareStateForDrive(state: LearningState): LearningState {
  return {
    ...state,
    stateVersion: state.stateVersion ?? 2,
    updatedAt: state.updatedAt ?? new Date().toISOString(),
    profile: {
      ...state.profile,
      coins: typeof state.profile.coins === 'number' ? state.profile.coins : 0,
      geminiLinks: mergeGeminiLinks(state.profile.geminiLinks),
      customBossQuestions: Array.isArray(state.profile.customBossQuestions)
        ? state.profile.customBossQuestions
        : [],
      questionHistory: Array.isArray(state.profile.questionHistory)
        ? state.profile.questionHistory
        : [],
      geminiSessions: Array.isArray(state.profile.geminiSessions)
        ? state.profile.geminiSessions
        : [],
      processedGeminiSessionIds: Array.isArray(state.profile.processedGeminiSessionIds)
        ? state.profile.processedGeminiSessionIds
        : [],
      claimedRewardIds: Array.isArray(state.profile.claimedRewardIds)
        ? state.profile.claimedRewardIds
        : [],
      resourceLinks:
        state.profile.resourceLinks && typeof state.profile.resourceLinks === 'object'
          ? state.profile.resourceLinks
          : {},
      unlockedWorldItems: Array.isArray(state.profile.unlockedWorldItems)
        ? state.profile.unlockedWorldItems
        : [],
      subjectExamConfigs: {
        ...DEFAULT_SUBJECT_EXAM_CONFIGS,
        ...(state.profile.subjectExamConfigs ?? {}),
      },
      bossHistory: Array.isArray(state.profile.bossHistory) ? state.profile.bossHistory : [],
      heroClass: state.profile.heroClass ?? null,
      focusRealm: state.profile.focusRealm ?? 'both',
      themeMode: state.profile.themeMode,
      equippedKnightGear: state.profile.equippedKnightGear,
      campfireAmbient: state.profile.campfireAmbient,
      campfireVolume: state.profile.campfireVolume,
      activeProfileFrame: state.profile.activeProfileFrame,
      activeHeaderCrest: state.profile.activeHeaderCrest,
      activeIslandWeather: state.profile.activeIslandWeather,
      unlockedSkillIds: Array.isArray(state.profile.unlockedSkillIds)
        ? state.profile.unlockedSkillIds
        : [],
      claimedMilestoneIds: Array.isArray(state.profile.claimedMilestoneIds)
        ? state.profile.claimedMilestoneIds
        : [],
      claimedAchievementIds: Array.isArray(state.profile.claimedAchievementIds)
        ? state.profile.claimedAchievementIds
        : [],
      claimedSubjectMilestoneIds: Array.isArray(state.profile.claimedSubjectMilestoneIds)
        ? state.profile.claimedSubjectMilestoneIds
        : [],
      wisdomSparks:
        typeof state.profile.wisdomSparks === 'number' ? state.profile.wisdomSparks : 0,
      lastPersonalActivityDate: state.profile.lastPersonalActivityDate,
      dailyReviewCounts:
        state.profile.dailyReviewCounts && typeof state.profile.dailyReviewCounts === 'object'
          ? state.profile.dailyReviewCounts
          : {},
      bonusSkillPoints:
        typeof state.profile.bonusSkillPoints === 'number' ? state.profile.bonusSkillPoints : 0,
      spentSkillPoints:
        typeof state.profile.spentSkillPoints === 'number' ? state.profile.spentSkillPoints : 0,
      startedQuestIds:
        state.profile.startedQuestIds && typeof state.profile.startedQuestIds === 'object'
          ? state.profile.startedQuestIds
          : {},
      realLifeVouchers: Array.isArray(state.profile.realLifeVouchers)
        ? state.profile.realLifeVouchers
        : [],
      redeemedVoucherHistory: Array.isArray(state.profile.redeemedVoucherHistory)
        ? state.profile.redeemedVoucherHistory
        : [],
      customRealLifeRewards: Array.isArray(state.profile.customRealLifeRewards)
        ? state.profile.customRealLifeRewards
        : [],
      realLifePurchaseLog: Array.isArray(state.profile.realLifePurchaseLog)
        ? state.profile.realLifePurchaseLog
        : [],
      dailyActionTracker: state.profile.dailyActionTracker ?? undefined,
      claimedBountyDates: Array.isArray(state.profile.claimedBountyDates)
        ? state.profile.claimedBountyDates
        : [],
      claimedChestDates: Array.isArray(state.profile.claimedChestDates)
        ? state.profile.claimedChestDates
        : [],
      claimedDiscoveryDates: Array.isArray(state.profile.claimedDiscoveryDates)
        ? state.profile.claimedDiscoveryDates
        : [],
      dailyShopCoupon: state.profile.dailyShopCoupon ?? null,
      surpriseEventsCompleted:
        typeof state.profile.surpriseEventsCompleted === 'number'
          ? state.profile.surpriseEventsCompleted
          : 0,
      activeRewardTimer: state.profile.activeRewardTimer ?? null,
    },
  };
}

export function mergeRemoteState(remote: LearningState, local: LearningState): LearningState {
  const remoteProcessed = Array.isArray(remote.profile?.processedGeminiSessionIds)
    ? remote.profile.processedGeminiSessionIds
    : [];
  const localProcessed = Array.isArray(local.profile?.processedGeminiSessionIds)
    ? local.profile.processedGeminiSessionIds
    : [];
  const mergedProcessed = Array.from(new Set([...remoteProcessed, ...localProcessed])).slice(-250);

  return {
    ...remote,
    stateVersion: remote.stateVersion ?? local.stateVersion ?? 2,
    pendenzen: Array.isArray(remote.pendenzen) ? remote.pendenzen : buildStarterPendenzen(),
    updatedAt: remote.updatedAt ?? new Date().toISOString(),
    profile: {
      ...remote.profile,
      coins:
        typeof remote.profile?.coins === 'number'
          ? remote.profile.coins
          : typeof local.profile?.coins === 'number'
          ? local.profile.coins
          : 0,
      geminiLinks: mergeGeminiLinks(remote.profile?.geminiLinks, local.profile?.geminiLinks),
      customBossQuestions: Array.isArray(remote.profile?.customBossQuestions)
        ? remote.profile.customBossQuestions
        : local.profile?.customBossQuestions ?? [],
      questionHistory: Array.isArray(remote.profile?.questionHistory)
        ? remote.profile.questionHistory
        : local.profile?.questionHistory ?? [],
      geminiSessions: Array.isArray(remote.profile?.geminiSessions)
        ? remote.profile.geminiSessions
        : local.profile?.geminiSessions ?? [],
      processedGeminiSessionIds: mergedProcessed,
      claimedRewardIds: Array.isArray(remote.profile?.claimedRewardIds)
        ? remote.profile.claimedRewardIds
        : local.profile?.claimedRewardIds ?? [],
      resourceLinks: {
        ...(local.profile?.resourceLinks ?? {}),
        ...(remote.profile?.resourceLinks ?? {}),
      },
      unlockedWorldItems: Array.isArray(remote.profile?.unlockedWorldItems)
        ? remote.profile.unlockedWorldItems
        : local.profile?.unlockedWorldItems ?? [],
      subjectExamConfigs: {
        ...DEFAULT_SUBJECT_EXAM_CONFIGS,
        ...(local.profile?.subjectExamConfigs ?? {}),
        ...(remote.profile?.subjectExamConfigs ?? {}),
      },
      bossHistory: Array.isArray(remote.profile?.bossHistory)
        ? remote.profile.bossHistory
        : local.profile?.bossHistory ?? [],
      heroClass: remote.profile?.heroClass ?? local.profile?.heroClass ?? null,
      focusRealm: remote.profile?.focusRealm ?? local.profile?.focusRealm ?? 'both',
      themeMode: remote.profile?.themeMode ?? local.profile?.themeMode,
      equippedKnightGear: remote.profile?.equippedKnightGear ?? local.profile?.equippedKnightGear,
      campfireAmbient: remote.profile?.campfireAmbient ?? local.profile?.campfireAmbient,
      campfireVolume: remote.profile?.campfireVolume ?? local.profile?.campfireVolume,
      activeProfileFrame: remote.profile?.activeProfileFrame ?? local.profile?.activeProfileFrame,
      activeHeaderCrest: remote.profile?.activeHeaderCrest ?? local.profile?.activeHeaderCrest,
      activeIslandWeather:
        remote.profile?.activeIslandWeather ?? local.profile?.activeIslandWeather,
      unlockedSkillIds: Array.from(
        new Set([
          ...(local.profile?.unlockedSkillIds ?? []),
          ...(remote.profile?.unlockedSkillIds ?? []),
        ])
      ),
      claimedMilestoneIds: Array.from(
        new Set([
          ...(local.profile?.claimedMilestoneIds ?? []),
          ...(remote.profile?.claimedMilestoneIds ?? []),
        ])
      ),
      claimedAchievementIds: Array.from(
        new Set([
          ...(local.profile?.claimedAchievementIds ?? []),
          ...(remote.profile?.claimedAchievementIds ?? []),
          ...(local.profile?.claimedMilestoneIds ?? []),
          ...(remote.profile?.claimedMilestoneIds ?? []),
        ])
      ),
      claimedSubjectMilestoneIds: Array.from(
        new Set([
          ...(local.profile?.claimedSubjectMilestoneIds ?? []),
          ...(remote.profile?.claimedSubjectMilestoneIds ?? []),
        ])
      ),
      wisdomSparks:
        typeof remote.profile?.wisdomSparks === 'number'
          ? remote.profile.wisdomSparks
          : typeof local.profile?.wisdomSparks === 'number'
          ? local.profile.wisdomSparks
          : 0,
      lastPersonalActivityDate: [
        remote.profile?.lastPersonalActivityDate ?? '',
        local.profile?.lastPersonalActivityDate ?? '',
      ]
        .filter(Boolean)
        .sort()
        .pop(),
      dailyReviewCounts: {
        ...(local.profile?.dailyReviewCounts ?? {}),
        ...(remote.profile?.dailyReviewCounts ?? {}),
      },
      bonusSkillPoints: Math.max(
        remote.profile?.bonusSkillPoints ?? 0,
        local.profile?.bonusSkillPoints ?? 0
      ),
      spentSkillPoints: Math.max(
        remote.profile?.spentSkillPoints ?? 0,
        local.profile?.spentSkillPoints ?? 0
      ),
      startedQuestIds: {
        ...(local.profile?.startedQuestIds ?? {}),
        ...(remote.profile?.startedQuestIds ?? {}),
      },
      realLifeVouchers: Array.from(
        new Map(
          [...(local.profile?.realLifeVouchers ?? []), ...(remote.profile?.realLifeVouchers ?? [])].map(
            (v) => [v.id, v]
          )
        ).values()
      ),
      redeemedVoucherHistory: Array.from(
        new Map(
          [
            ...(local.profile?.redeemedVoucherHistory ?? []),
            ...(remote.profile?.redeemedVoucherHistory ?? []),
          ].map((v) => [v.id, v])
        ).values()
      ).slice(0, 60),
      customRealLifeRewards: Array.from(
        new Map(
          [
            ...(local.profile?.customRealLifeRewards ?? []),
            ...(remote.profile?.customRealLifeRewards ?? []),
          ].map((r) => [r.id, r])
        ).values()
      ),
      realLifePurchaseLog: Array.isArray(remote.profile?.realLifePurchaseLog)
        ? remote.profile.realLifePurchaseLog
        : local.profile?.realLifePurchaseLog ?? [],
      dailyActionTracker: (() => {
        const l = local.profile?.dailyActionTracker;
        const r = remote.profile?.dailyActionTracker;
        if (!l) return r;
        if (!r) return l;
        if (r.date > l.date) return r;
        if (l.date > r.date) return l;
        return {
          date: r.date,
          workflowSteps: Math.max(l.workflowSteps, r.workflowSteps),
          pendenzenDone: Math.max(l.pendenzenDone, r.pendenzenDone),
          arenaDone: Math.max(l.arenaDone, r.arenaDone),
          personalDone: Math.max(l.personalDone, r.personalDone),
          chestCharge: Math.max(l.chestCharge, r.chestCharge),
        };
      })(),
      claimedBountyDates: Array.from(
        new Set([
          ...(local.profile?.claimedBountyDates ?? []),
          ...(remote.profile?.claimedBountyDates ?? []),
        ])
      ).slice(-30),
      claimedChestDates: Array.from(
        new Set([
          ...(local.profile?.claimedChestDates ?? []),
          ...(remote.profile?.claimedChestDates ?? []),
        ])
      ).slice(-30),
      claimedDiscoveryDates: Array.from(
        new Set([
          ...(local.profile?.claimedDiscoveryDates ?? []),
          ...(remote.profile?.claimedDiscoveryDates ?? []),
        ])
      ).slice(-30),
      dailyShopCoupon: remote.profile?.dailyShopCoupon ?? local.profile?.dailyShopCoupon ?? null,
      surpriseEventsCompleted: Math.max(
        remote.profile?.surpriseEventsCompleted ?? 0,
        local.profile?.surpriseEventsCompleted ?? 0
      ),
      activeRewardTimer: remote.profile?.activeRewardTimer ?? local.profile?.activeRewardTimer ?? null,
      islandFarm: mergeIslandFarmState(
        remote.profile?.islandFarm,
        local.profile?.islandFarm,
        Array.isArray(remote.profile?.unlockedWorldItems)
          ? remote.profile.unlockedWorldItems
          : local.profile?.unlockedWorldItems ?? []
      ),
    },
  };
}
