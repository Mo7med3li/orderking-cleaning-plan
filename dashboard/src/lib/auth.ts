import axios from "axios";
import { meApi, type PublicUser } from "@/apis/auth.api";
import { getAuthToken, setAuthToken } from "@/axios/api-client";

export { getAuthToken, setAuthToken };

/** The session could not be checked because the API did not answer successfully. The token stays saved. */
export class SessionUnavailableError extends Error {
  constructor() {
    super("Could not check your session. Check that the API is running, then try again.");
    this.name = "SessionUnavailableError";
  }
}

/** True only for the admin role. Staff accounts must not use the dashboard. */
export function isAdmin(user: PublicUser | null | undefined): user is PublicUser {
  return user?.role === "admin";
}

function clearToken() {
  try {
    setAuthToken(null);
  } catch (error) {
    console.warn("Could not clear the saved admin session.", error);
  }
}

/**
 * Returns the signed-in admin, or null.
 * A missing token, a rejected token, or a non-admin role clears the token.
 * A network failure or server error keeps the token and throws SessionUnavailableError.
 */
export async function loadSession(): Promise<PublicUser | null> {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const user = await meApi();
    if (!isAdmin(user)) {
      clearToken();
      return null;
    }
    return user;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    console.warn("Could not load the admin session.", { status: status ?? "network" });

    if (status !== undefined && status >= 400 && status < 500) {
      clearToken();
      return null;
    }

    throw new SessionUnavailableError();
  }
}
