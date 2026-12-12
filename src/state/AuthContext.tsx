import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as backend from "../lib/backend";
import type { AuthUser, PublicProfile } from "../lib/backend";
import { useApp } from "./AppContext";
import type { Game } from "../types";

const LS_TOKEN = "vortex-auth-token";

interface AuthCtx {
  user: AuthUser | null;
  token: string | null;
  profiles: PublicProfile[];
  backendOnline: boolean;
  showLoginScreen: boolean;
  hasSteam: boolean;
  hasEpic: boolean;
  openSwitchProfile(): void;
  closeLoginScreen(): void;
  refreshProfiles(): Promise<void>;
  refreshMe(): Promise<AuthUser | null>;
  login(body: { userId?: string; username?: string; password?: string; pin?: string }): Promise<AuthUser>;
  register(body: {
    username: string;
    password: string;
    pin?: string;
    avatarType: "preset" | "custom";
    avatarValue: string;
  }): Promise<AuthUser>;
  logout(): Promise<void>;
  syncNow(): Promise<void>;
  setUserDirect(u: AuthUser): void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { addGame, toast } = useApp();
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LS_TOKEN);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [backendOnline, setBackendOnline] = useState(true);
  // Uygulama her açıldığında ana menüden önce PS5 "Kim Oynuyor?" ekranı açılır!
  const [showLoginScreen, setShowLoginScreen] = useState(true);

  const mergeSyncedGames = useCallback(
    (u: AuthUser) => {
      for (const sg of u.syncedGames) {
        const g: Game = {
          id: `${sg.provider}-${sg.appId}`,
          title: sg.title,
          platformLabel: sg.provider === "steam" ? "Steam • Senkronize" : "Epic Games • Senkronize",
          kind: "url",
          target: sg.target,
          cover: sg.cover ?? undefined,
          hero: sg.hero ?? undefined,
          source: sg.provider,
          playtime: sg.playtimeMinutes * 60,
          addedAt: sg.syncedAt,
        };
        addGame(g);
      }
    },
    [addGame],
  );

  const refreshProfiles = useCallback(async () => {
    try {
      const { profiles: list } = await backend.listProfiles();
      setProfiles(list);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  const refreshMe = useCallback(async () => {
    if (!token) return null;
    try {
      const { user: fresh } = await backend.getMe(token);
      setUser(fresh);
      mergeSyncedGames(fresh);
      return fresh;
    } catch {
      setToken(null);
      setUser(null);
      try {
        localStorage.removeItem(LS_TOKEN);
      } catch {}
      return null;
    }
  }, [token, mergeSyncedGames]);

  useEffect(() => {
    void refreshProfiles();
  }, [refreshProfiles]);

  // OAuth popup tamamlandığında otomatik olarak kullanıcıyı ve senkronize oyunları yenile
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.data?.type === "vortex-oauth-complete") {
        void refreshMe().then(() => {
          toast(`${String(ev.data.provider || "").toUpperCase()} hesabı bağlandı ve oyunların senkronize edildi!`, "success");
        });
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [refreshMe, toast]);

  const login = useCallback(
    async (body: { userId?: string; username?: string; password?: string; pin?: string }) => {
      const res = await backend.loginProfile(body);
      setToken(res.token);
      setUser(res.user);
      try {
        localStorage.setItem(LS_TOKEN, res.token);
      } catch {}
      mergeSyncedGames(res.user);
      setShowLoginScreen(false);
      void refreshProfiles();
      return res.user;
    },
    [mergeSyncedGames, refreshProfiles],
  );

  const register = useCallback(
    async (body: {
      username: string;
      password: string;
      pin?: string;
      avatarType: "preset" | "custom";
      avatarValue: string;
    }) => {
      const res = await backend.registerProfile(body);
      setToken(res.token);
      setUser(res.user);
      try {
        localStorage.setItem(LS_TOKEN, res.token);
      } catch {}
      mergeSyncedGames(res.user);
      setShowLoginScreen(false);
      void refreshProfiles();
      return res.user;
    },
    [mergeSyncedGames, refreshProfiles],
  );

  const logout = useCallback(async () => {
    if (token) {
      await backend.logoutProfile(token).catch(() => {});
    }
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem(LS_TOKEN);
    } catch {}
    setShowLoginScreen(true);
    void refreshProfiles();
  }, [token, refreshProfiles]);

  const syncNow = useCallback(async () => {
    if (!token) return;
    const { user: fresh } = await backend.syncMyLibrary(token);
    setUser(fresh);
    mergeSyncedGames(fresh);
    toast("Kütüphane Steam/Epic ile senkronize edildi!", "success");
  }, [token, mergeSyncedGames, toast]);

  const setUserDirect = useCallback(
    (u: AuthUser) => {
      setUser(u);
      mergeSyncedGames(u);
      void refreshProfiles();
    },
    [mergeSyncedGames, refreshProfiles],
  );

  const hasSteam = Boolean(user?.linkedAccounts.some((a) => a.provider === "steam" && a.status === "active"));
  const hasEpic = Boolean(user?.linkedAccounts.some((a) => a.provider === "epic" && a.status === "active"));

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      token,
      profiles,
      backendOnline,
      showLoginScreen,
      hasSteam,
      hasEpic,
      openSwitchProfile: () => {
        void refreshProfiles();
        setShowLoginScreen(true);
      },
      closeLoginScreen: () => {
        if (user) setShowLoginScreen(false);
      },
      refreshProfiles,
      refreshMe,
      login,
      register,
      logout,
      syncNow,
      setUserDirect,
    }),
    [
      user,
      token,
      profiles,
      backendOnline,
      showLoginScreen,
      hasSteam,
      hasEpic,
      refreshProfiles,
      refreshMe,
      login,
      register,
      logout,
      syncNow,
      setUserDirect,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AuthProvider eksik");
  return c;
}
