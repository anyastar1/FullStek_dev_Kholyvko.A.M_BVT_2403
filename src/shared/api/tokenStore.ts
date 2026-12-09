const REFRESH_KEY = "nashlis.refreshToken";

let accessToken: string | null = null;
let refreshFallback: string | null = null;

function readRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY) ?? refreshFallback;
  } catch {
    return refreshFallback;
  }
}

function writeRefresh(token: string | null): void {
  refreshFallback = token;
  try {
    if (token) localStorage.setItem(REFRESH_KEY, token);
    else localStorage.removeItem(REFRESH_KEY);
  } catch {
  }
}

export const tokenStore = {
  getAccess: (): string | null => accessToken,
  getRefresh: readRefresh,
  set(access: string, refresh: string): void {
    accessToken = access;
    writeRefresh(refresh);
  },
  clear(): void {
    accessToken = null;
    writeRefresh(null);
  },
};
