export const BACKEND_URL = "http://localhost:4000";

export interface PublicProfile {
  id: string;
  username: string;
  avatarType: "preset" | "custom";
  avatarValue: string;
  hasPin: boolean;
  status: "active" | "suspended";
  lastLoginAt?: number | null;
  linkedProviders: ("steam" | "epic")[];
}

export interface LinkedAccount {
  id: string;
  provider: "steam" | "epic";
  externalId: string;
  displayName?: string;
  status: "active" | "expired" | "revoked";
  tokenExpiresAt?: number;
  lastSyncedAt?: number;
}

export interface SyncedGame {
  id: string;
  provider: "steam" | "epic";
  appId: string;
  title: string;
  cover?: string | null;
  hero?: string | null;
  playtimeMinutes: number;
  target: string;
  syncedAt: number;
}

export interface AuthUser {
  id: string;
  username: string;
  avatarType: "preset" | "custom";
  avatarValue: string;
  hasPin: boolean;
  status: "active" | "suspended";
  linkedAccounts: LinkedAccount[];
  syncedGames: SyncedGame[];
}

/* -------------------------------------------------------------------------- */
/*  Standalone Local Profile Engine (works 100% offline without localhost:4000) */
/* -------------------------------------------------------------------------- */

const LS_PROFILES = "vortex-local-profiles-v1";
const LS_SESSIONS = "vortex-local-sessions-v1";

interface LocalProfileRecord {
  id: string;
  username: string;
  passwordSalt: string;
  passwordHash: string;
  pinSalt?: string;
  pinHash?: string;
  avatarType: "preset" | "custom";
  avatarValue: string;
  status: "active" | "suspended";
  lastLoginAt?: number | null;
  linkedAccounts: LinkedAccount[];
  syncedGames: SyncedGame[];
}

let centralOfflineUntil = 0;

export function isLocalToken(token: string | null | undefined): boolean {
  return Boolean(token && token.startsWith("local_"));
}

function loadLocalProfiles(): LocalProfileRecord[] {
  try {
    const raw = localStorage.getItem(LS_PROFILES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalProfiles(records: LocalProfileRecord[]) {
  try {
    localStorage.setItem(LS_PROFILES, JSON.stringify(records));
  } catch {}
}

function loadLocalSessions(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LS_SESSIONS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalSessions(map: Record<string, string>) {
  try {
    localStorage.setItem(LS_SESSIONS, JSON.stringify(map));
  } catch {}
}

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashSecret(secret: string, salt: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: enc.encode(salt), iterations: 100_000, hash: "SHA-256" },
      keyMaterial,
      256,
    );
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Minimal deterministic fallback if crypto.subtle is unavailable
  let h = 2166136261;
  const s = `${salt}:${secret}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function toPublicProfile(r: LocalProfileRecord): PublicProfile {
  return {
    id: r.id,
    username: r.username,
    avatarType: r.avatarType,
    avatarValue: r.avatarValue,
    hasPin: Boolean(r.pinHash),
    status: r.status,
    lastLoginAt: r.lastLoginAt ?? null,
    linkedProviders: r.linkedAccounts.filter((a) => a.status === "active").map((a) => a.provider),
  };
}

function toAuthUser(r: LocalProfileRecord): AuthUser {
  return {
    id: r.id,
    username: r.username,
    avatarType: r.avatarType,
    avatarValue: r.avatarValue,
    hasPin: Boolean(r.pinHash),
    status: r.status,
    linkedAccounts: r.linkedAccounts,
    syncedGames: r.syncedGames,
  };
}

function createLocalSession(userId: string): string {
  const token = `local_${randomHex(24)}`;
  const sessions = loadLocalSessions();
  sessions[token] = userId;
  saveLocalSessions(sessions);
  return token;
}

function findLocalUserByToken(token: string): { records: LocalProfileRecord[]; idx: number } {
  const sessions = loadLocalSessions();
  const userId = sessions[token];
  const records = loadLocalProfiles();
  const idx = userId ? records.findIndex((r) => r.id === userId) : -1;
  if (idx === -1) throw new Error("Oturum süresi doldu, lütfen tekrar giriş yapın.");
  return { records, idx };
}

async function tryCentral<T>(path: string, opts: RequestInit = {}, token?: string | null): Promise<T | null> {
  if (Date.now() < centralOfflineUntil) return null;
  if (isLocalToken(token)) return null;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 750);
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...opts,
      signal: ctrl.signal,
      headers: { ...headers, ...(opts.headers as Record<string, string>) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Server IS online and returned an actual application error (e.g. wrong password)
      throw new Error(data.error || `Sunucu hatası (${res.status})`);
    }
    return data as T;
  } catch (err) {
    // Distinguish HTTP business errors from unreachable central backend
    if (err instanceof Error && !err.message.includes("Failed to fetch") && err.name !== "AbortError" && !err.message.includes("NetworkError") && !err.message.includes("Load failed")) {
      throw err;
    }
    centralOfflineUntil = Date.now() + 15_000;
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseSteamInput(raw: string): { externalId: string; displayName: string } {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Lütfen Steam profil linkini veya kullanıcı adını gir.");
  const profMatch = trimmed.match(/steamcommunity\.com\/profiles\/(\d{10,20})/i);
  if (profMatch) return { externalId: profMatch[1], displayName: `Steam (${profMatch[1].slice(-4)})` };
  const vanityMatch = trimmed.match(/steamcommunity\.com\/id\/([^/?#]+)/i);
  if (vanityMatch) return { externalId: vanityMatch[1], displayName: vanityMatch[1] };
  return { externalId: trimmed, displayName: trimmed };
}

/* -------------------------------------------------------------------------- */
/*  Public API (Central Server when online, seamless Local Store otherwise)    */
/* -------------------------------------------------------------------------- */

export async function listProfiles(): Promise<{ profiles: PublicProfile[] }> {
  const remote = await tryCentral<{ profiles: PublicProfile[] }>("/api/profiles");
  if (remote) return remote;
  return { profiles: loadLocalProfiles().map(toPublicProfile) };
}

export async function registerProfile(body: {
  username: string;
  password: string;
  pin?: string;
  avatarType: "preset" | "custom";
  avatarValue: string;
}): Promise<{ token: string; user: AuthUser }> {
  const remote = await tryCentral<{ token: string; user: AuthUser }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (remote) return remote;

  const username = body.username.trim();
  if (username.length < 2) throw new Error("Kullanıcı adı en az 2 karakter olmalıdır.");
  if (body.password.length < 4) throw new Error("Şifre en az 4 karakter olmalıdır.");
  if (body.pin && !/^\d{4}$/.test(body.pin)) throw new Error("PIN 4 rakamdan oluşmalıdır.");

  const records = loadLocalProfiles();
  if (records.some((r) => r.username.toLowerCase() === username.toLowerCase())) {
    throw new Error("Bu kullanıcı adı zaten kayıtlı.");
  }

  const passwordSalt = randomHex(16);
  const passwordHash = await hashSecret(body.password, passwordSalt);
  const pinSalt = body.pin ? randomHex(16) : undefined;
  const pinHash = body.pin && pinSalt ? await hashSecret(body.pin, pinSalt) : undefined;

  const rec: LocalProfileRecord = {
    id: `usr_${randomHex(10)}`,
    username,
    passwordSalt,
    passwordHash,
    pinSalt,
    pinHash,
    avatarType: body.avatarType,
    avatarValue: body.avatarValue,
    status: "active",
    lastLoginAt: Date.now(),
    linkedAccounts: [],
    syncedGames: [],
  };
  records.push(rec);
  saveLocalProfiles(records);
  const token = createLocalSession(rec.id);
  return { token, user: toAuthUser(rec) };
}

export async function loginProfile(body: {
  userId?: string;
  username?: string;
  password?: string;
  pin?: string;
}): Promise<{ token: string; user: AuthUser }> {
  const remote = await tryCentral<{ token: string; user: AuthUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (remote) return remote;

  const records = loadLocalProfiles();
  const rec = records.find(
    (r) =>
      (body.userId && r.id === body.userId) ||
      (body.username && r.username.toLowerCase() === body.username.trim().toLowerCase()),
  );
  if (!rec) throw new Error("Profil bulunamadı.");
  if (rec.status === "suspended") throw new Error("Bu hesap askıya alınmış.");

  if (body.pin) {
    if (!rec.pinHash || !rec.pinSalt) throw new Error("Bu profilde PIN tanımlı değil.");
    const h = await hashSecret(body.pin, rec.pinSalt);
    if (h !== rec.pinHash) throw new Error("Hatalı PIN kodu.");
  } else {
    if (!body.password) throw new Error("Lütfen şifrenizi girin.");
    const h = await hashSecret(body.password, rec.passwordSalt);
    if (h !== rec.passwordHash) throw new Error("Hatalı şifre.");
  }

  rec.lastLoginAt = Date.now();
  saveLocalProfiles(records);
  const token = createLocalSession(rec.id);
  return { token, user: toAuthUser(rec) };
}

export async function logoutProfile(token: string): Promise<{ ok: boolean }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ ok: boolean }>("/api/auth/logout", { method: "POST" }, token);
    if (remote) return remote;
  }
  const sessions = loadLocalSessions();
  delete sessions[token];
  saveLocalSessions(sessions);
  return { ok: true };
}

export async function getMe(token: string): Promise<{ user: AuthUser }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ user: AuthUser }>("/api/me", {}, token);
    if (remote) return remote;
  }
  const { records, idx } = findLocalUserByToken(token);
  return { user: toAuthUser(records[idx]) };
}

export async function uploadAvatar(dataUrl: string): Promise<{ url: string }> {
  const remote = await tryCentral<{ url: string }>("/api/uploads/avatar", {
    method: "POST",
    body: JSON.stringify({ dataUrl }),
  });
  if (remote) return remote;
  return { url: dataUrl };
}

export async function syncMyLibrary(token: string): Promise<{ user: AuthUser }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ user: AuthUser }>("/api/sync/me", { method: "POST" }, token);
    if (remote) return remote;
  }
  const { records, idx } = findLocalUserByToken(token);
  const now = Date.now();
  records[idx].linkedAccounts = records[idx].linkedAccounts.map((a) => ({ ...a, lastSyncedAt: now }));
  saveLocalProfiles(records);
  return { user: toAuthUser(records[idx]) };
}

export async function linkSteamManual(
  token: string,
  steamInput: string,
): Promise<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }>(
      "/api/oauth/steam/link",
      { method: "POST", body: JSON.stringify({ steamInput }) },
      token,
    );
    if (remote) return remote;
  }

  const parsed = parseSteamInput(steamInput);
  const { records, idx } = findLocalUserByToken(token);
  const now = Date.now();
  records[idx].linkedAccounts = [
    ...records[idx].linkedAccounts.filter((a) => a.provider !== "steam"),
    {
      id: `lnk_steam_${randomHex(6)}`,
      provider: "steam",
      externalId: parsed.externalId,
      displayName: parsed.displayName,
      status: "active",
      lastSyncedAt: now,
    },
  ];
  saveLocalProfiles(records);
  return {
    ok: true,
    user: toAuthUser(records[idx]),
    syncResult: { gamesFound: 0, message: "Steam hesabı yerel profiline bağlandı." },
  };
}

export async function linkEpicManual(
  token: string,
  displayName: string,
): Promise<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }>(
      "/api/oauth/epic/link",
      { method: "POST", body: JSON.stringify({ displayName }) },
      token,
    );
    if (remote) return remote;
  }

  const clean = displayName.trim();
  if (!clean) throw new Error("Lütfen Epic Games görünen adını gir.");
  const { records, idx } = findLocalUserByToken(token);
  const now = Date.now();
  records[idx].linkedAccounts = [
    ...records[idx].linkedAccounts.filter((a) => a.provider !== "epic"),
    {
      id: `lnk_epic_${randomHex(6)}`,
      provider: "epic",
      externalId: clean,
      displayName: clean,
      status: "active",
      lastSyncedAt: now,
    },
  ];
  saveLocalProfiles(records);
  return {
    ok: true,
    user: toAuthUser(records[idx]),
    syncResult: { gamesFound: 0, message: "Epic Games hesabı yerel profiline bağlandı." },
  };
}

export async function unlinkProvider(token: string, provider: "steam" | "epic"): Promise<{ user: AuthUser }> {
  if (!isLocalToken(token)) {
    const remote = await tryCentral<{ user: AuthUser }>(`/api/oauth/${provider}`, { method: "DELETE" }, token);
    if (remote) return remote;
  }
  const { records, idx } = findLocalUserByToken(token);
  records[idx].linkedAccounts = records[idx].linkedAccounts.filter((a) => a.provider !== provider);
  saveLocalProfiles(records);
  return { user: toAuthUser(records[idx]) };
}

export const steamOAuthStartUrl = (token: string) =>
  isLocalToken(token)
    ? "https://steamcommunity.com/login/home/"
    : `${BACKEND_URL}/api/oauth/steam/start?token=${encodeURIComponent(token)}`;

export const epicOAuthStartUrl = (token: string) =>
  isLocalToken(token)
    ? "https://www.epicgames.com/id/login"
    : `${BACKEND_URL}/api/oauth/epic/start?token=${encodeURIComponent(token)}`;
