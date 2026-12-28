export type LoadThresholds = {
  responseDays: number;
  backlog: number;
};

export const DEFAULT_LOAD_THRESHOLDS: LoadThresholds = {
  responseDays: 7,
  backlog: 50,
};

export const THRESHOLDS_STORAGE_KEY = "oss-x:load-thresholds";

function finitePositive(n: unknown, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return fallback;
  return Math.min(10000, Math.round(n));
}

export function normalizeLoadThresholds(
  input: Partial<LoadThresholds> | null | undefined,
): LoadThresholds {
  return {
    responseDays: finitePositive(
      input?.responseDays,
      DEFAULT_LOAD_THRESHOLDS.responseDays,
    ),
    backlog: finitePositive(input?.backlog, DEFAULT_LOAD_THRESHOLDS.backlog),
  };
}

export function parseLoadThresholds(raw: string | null): LoadThresholds {
  if (!raw) return { ...DEFAULT_LOAD_THRESHOLDS };
  try {
    const parsed = JSON.parse(raw) as Partial<LoadThresholds>;
    return normalizeLoadThresholds(parsed);
  } catch {
    return { ...DEFAULT_LOAD_THRESHOLDS };
  }
}

export function loadThresholdsFromEnv(
  env: Record<string, string | undefined> = process.env,
): LoadThresholds {
  const responseRaw = env.OSSX_LOAD_RESPONSE_DAYS;
  const backlogRaw = env.OSSX_LOAD_BACKLOG;
  return normalizeLoadThresholds({
    responseDays:
      responseRaw != null && responseRaw !== ""
        ? Number(responseRaw)
        : DEFAULT_LOAD_THRESHOLDS.responseDays,
    backlog:
      backlogRaw != null && backlogRaw !== ""
        ? Number(backlogRaw)
        : DEFAULT_LOAD_THRESHOLDS.backlog,
  });
}
