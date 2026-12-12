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

async function req<T>(path: string, opts: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BACKEND_URL}${path}`, { ...opts, headers: { ...headers, ...(opts.headers as Record<string, string>) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Sunucu hatası (${res.status})`);
  return data as T;
}

export const listProfiles = () => req<{ profiles: PublicProfile[] }>("/api/profiles");

export const registerProfile = (body: {
  username: string;
  password: string;
  pin?: string;
  avatarType: "preset" | "custom";
  avatarValue: string;
}) => req<{ token: string; user: AuthUser }>("/api/auth/register", { method: "POST", body: JSON.stringify(body) });

export const loginProfile = (body: { userId?: string; username?: string; password?: string; pin?: string }) =>
  req<{ token: string; user: AuthUser }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) });

export const logoutProfile = (token: string) =>
  req<{ ok: boolean }>("/api/auth/logout", { method: "POST" }, token);

export const getMe = (token: string) => req<{ user: AuthUser }>("/api/me", {}, token);

export const uploadAvatar = (dataUrl: string) =>
  req<{ url: string }>("/api/uploads/avatar", { method: "POST", body: JSON.stringify({ dataUrl }) });

export const syncMyLibrary = (token: string) =>
  req<{ user: AuthUser }>("/api/sync/me", { method: "POST" }, token);

export const linkSteamManual = (token: string, steamInput: string) =>
  req<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }>(
    "/api/oauth/steam/link",
    { method: "POST", body: JSON.stringify({ steamInput }) },
    token,
  );

export const linkEpicManual = (token: string, displayName: string) =>
  req<{ ok: boolean; user: AuthUser; syncResult: { gamesFound: number; message: string } }>(
    "/api/oauth/epic/link",
    { method: "POST", body: JSON.stringify({ displayName }) },
    token,
  );

export const unlinkProvider = (token: string, provider: "steam" | "epic") =>
  req<{ ok: boolean; user: AuthUser }>(`/api/oauth/${provider}`, { method: "DELETE" }, token);

export const steamOAuthStartUrl = (token: string) =>
  `${BACKEND_URL}/api/oauth/steam/start?token=${encodeURIComponent(token)}`;

export const epicOAuthStartUrl = (token: string) =>
  `${BACKEND_URL}/api/oauth/epic/start?token=${encodeURIComponent(token)}`;
