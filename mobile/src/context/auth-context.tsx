import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";
import {
  forgotPasswordApi,
  loginApi,
  meApi,
  registerApi,
  type PublicUser,
} from "../api/auth.api";
import { ApiError, setUnauthorizedHandler } from "../api/client";
import { getJwtExpiryMs, isJwtExpired } from "../lib/jwt";
import { clearToken, getToken, saveToken } from "../lib/secure-store";

type AuthContextValue = {
  token: string | null;
  user: PublicUser | null;
  isBootstrapping: boolean;
  /** Set when the startup session check could not reach the server. The saved token is kept. */
  bootstrapError: string | null;
  retryBootstrap: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function clearStoredToken() {
  try {
    await clearToken();
  } catch (error) {
    console.warn("Could not delete the saved session", error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapAttempt, setBootstrapAttempt] = useState(0);

  const logout = useCallback(async () => {
    await clearStoredToken();
    setToken(null);
    setUser(null);
    setBootstrapError(null);
  }, []);

  const applySession = useCallback(async (accessToken: string, profile: PublicUser) => {
    if (isJwtExpired(accessToken)) {
      throw new Error("Session expired. Sign in again.");
    }
    try {
      await saveToken(accessToken);
    } catch {
      throw new Error("Could not save your session on this device. Try again.");
    }
    setToken(accessToken);
    setUser(profile);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setIsBootstrapping(true);
      setBootstrapError(null);

      let stored: string | null;
      try {
        stored = await getToken();
      } catch (error) {
        console.warn("Could not read the saved session", error);
        stored = null;
      }

      if (!stored) {
        if (!cancelled) setIsBootstrapping(false);
        return;
      }

      if (isJwtExpired(stored)) {
        await clearStoredToken();
        if (!cancelled) setIsBootstrapping(false);
        return;
      }

      try {
        const profile = await meApi(stored);
        if (cancelled) return;
        setToken(stored);
        setUser(profile);
      } catch (error) {
        if (cancelled) return;
        const status = error instanceof ApiError ? error.status : 0;
        // Unreachable server or server error: the token may still be valid, so keep it and offer Retry.
        if (status === 0 || status >= 500) {
          setBootstrapError(
            status === 0
              ? "Could not reach the server. Check your connection and try again."
              : error instanceof Error
                ? error.message
                : "Could not check your session. Try again.",
          );
        } else {
          await clearStoredToken();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsBootstrapping(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [bootstrapAttempt]);

  const retryBootstrap = useCallback(() => {
    setBootstrapAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }

    const expMs = getJwtExpiryMs(token);
    if (expMs === null) {
      void logout();
      return;
    }

    const delay = Math.max(0, expMs - Date.now());
    // Timers are capped near 24.8 days, so clamp a far expiry.
    const timeoutId = setTimeout(() => {
      void logout();
    }, Math.min(delay, 2_147_483_647));

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && isJwtExpired(token)) {
        void logout();
      }
    });

    return () => {
      clearTimeout(timeoutId);
      subscription.remove();
    };
  }, [token, logout]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await loginApi(email.trim(), password);
      await applySession(result.accessToken, result.user);
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await registerApi(name.trim(), email.trim(), password);
      await applySession(result.accessToken, result.user);
    },
    [applySession],
  );

  const forgotPassword = useCallback(async (email: string) => {
    const result = await forgotPasswordApi(email.trim());
    return result.message;
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isBootstrapping,
      bootstrapError,
      retryBootstrap,
      login,
      register,
      forgotPassword,
      logout,
    }),
    [
      token,
      user,
      isBootstrapping,
      bootstrapError,
      retryBootstrap,
      login,
      register,
      forgotPassword,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
