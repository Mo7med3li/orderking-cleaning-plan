/**
 * Read JWT payload without verifying the signature.
 * Signature checks stay on the API; the app only needs `exp` for auto-logout.
 */
export function getJwtExpiryMs(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const json = JSON.parse(decodeBase64Url(parts[1])) as { exp?: unknown };
    if (typeof json.exp !== "number" || !Number.isFinite(json.exp)) {
      return null;
    }
    return json.exp * 1000;
  } catch {
    return null;
  }
}

/** Fail closed: unreadable or past `exp` counts as expired. */
export function isJwtExpired(token: string, now = Date.now()): boolean {
  const expMs = getJwtExpiryMs(token);
  if (expMs === null) {
    return true;
  }
  return expMs <= now;
}

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const base64 = padded + pad;

  if (typeof atob !== "function") {
    throw new Error("Base64 decode is not available");
  }

  const binary = atob(base64);
  try {
    return decodeURIComponent(
      Array.from(binary, (char) =>
        `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`,
      ).join(""),
    );
  } catch {
    return binary;
  }
}
