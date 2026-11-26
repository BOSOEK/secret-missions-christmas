import type { StoredSession } from "./types";

const key = (code: string) => `sm:${code}`;

export function loadSession(code: string): StoredSession | null {
  try {
    const raw = localStorage.getItem(key(code));
    if (!raw) return null;
    const s = JSON.parse(raw) as StoredSession;
    return s && s.playerId && s.playerToken ? s : null;
  } catch {
    return null;
  }
}

export function saveSession(code: string, session: StoredSession) {
  try {
    localStorage.setItem(key(code), JSON.stringify(session));
  } catch {
    // Private mode etc. — the game still works for this page view.
  }
}
