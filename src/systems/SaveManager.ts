import { SAVE_KEY } from '@/config/game';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
  bestTimeMs?: number;
  deaths?: number;
}

export interface SaveData {
  version: 2;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
  /** Accessibility assist mode preference. */
  assistMode?: boolean;
}

const DEFAULT_UNLOCKED = ['1-1'];

function defaultSave(): SaveData {
  return { version: 2, unlocked: [...DEFAULT_UNLOCKED], best: {} };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function sanitizeBestMap(rawBest: unknown): Record<string, BestEntry> {
  if (!rawBest || typeof rawBest !== 'object' || Array.isArray(rawBest)) return {};
  const result: Record<string, BestEntry> = {};
  for (const [id, entry] of Object.entries(rawBest as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Partial<BestEntry>;
    const coins = typeof rec.coins === 'number' && Number.isFinite(rec.coins) ? rec.coins : 0;
    const score = typeof rec.score === 'number' && Number.isFinite(rec.score) ? rec.score : 0;
    const clean: BestEntry = { coins, score };
    if (typeof rec.bestTimeMs === 'number' && Number.isFinite(rec.bestTimeMs) && rec.bestTimeMs >= 0) {
      clean.bestTimeMs = rec.bestTimeMs;
    }
    if (typeof rec.deaths === 'number' && Number.isFinite(rec.deaths) && rec.deaths >= 0) {
      clean.deaths = rec.deaths;
    }
    result[id] = clean;
  }
  return result;
}

/**
 * Progress persistence. Versioned JSON blob with explicit v1 -> v2 migration
 * so older player saves carry over seamlessly.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw) as { version?: unknown };
      const migrated = this.migrate(parsed);
      if (parsed && typeof parsed === 'object' && parsed.version !== migrated.version) {
        this.data = migrated;
        this.persist();
      }
      return migrated;
    } catch {
      return defaultSave();
    }
  }

  private migrate(raw: unknown): SaveData {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaultSave();
    const record = raw as { version?: unknown; unlocked?: unknown; best?: unknown; assistMode?: unknown };
    if (record.version !== 1 && record.version !== 2) return defaultSave();

    const unlocked =
      Array.isArray(record.unlocked) && record.unlocked.length > 0
        ? [...new Set([...DEFAULT_UNLOCKED, ...record.unlocked.filter((v): v is string => typeof v === 'string')])]
        : [...DEFAULT_UNLOCKED];

    const migrated: SaveData = {
      version: 2,
      unlocked,
      best: sanitizeBestMap(record.best),
    };
    if (typeof record.assistMode === 'boolean') {
      migrated.assistMode = record.assistMode;
    }
    return migrated;
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      version: this.data.version,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
      ...(this.data.assistMode !== undefined ? { assistMode: this.data.assistMode } : {}),
    };
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the Level Select judge shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    const next: BestEntry = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
    };

    if (entry.bestTimeMs !== undefined) {
      next.bestTimeMs =
        previous?.bestTimeMs !== undefined
          ? Math.min(previous.bestTimeMs, entry.bestTimeMs)
          : entry.bestTimeMs;
    } else if (previous?.bestTimeMs !== undefined) {
      next.bestTimeMs = previous.bestTimeMs;
    }

    if (entry.deaths !== undefined) {
      next.deaths =
        previous?.deaths !== undefined ? Math.min(previous.deaths, entry.deaths) : entry.deaths;
    } else if (previous?.deaths !== undefined) {
      next.deaths = previous.deaths;
    }

    this.data.best[levelId] = next;
    this.persist();
  }

  get assistMode(): boolean {
    return Boolean(this.data.assistMode);
  }

  setAssistMode(enabled: boolean): void {
    this.data.assistMode = enabled;
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

export const save = new SaveManager();
