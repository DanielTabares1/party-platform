export type RecoveryRole = "host" | "player";

export const RECOVERY_MAX_ATTEMPTS = 8;
export function recoveryRetryDelay(attempt: number) {
  return Math.min(4000, 250 * 2 ** attempt);
}

export function configureRoomReconnection(room: {
  reconnection: { enabled: boolean; minUptime: number; maxRetries: number };
}) {
  room.reconnection.enabled = true;
  room.reconnection.minUptime = 0;
  room.reconnection.maxRetries = RECOVERY_MAX_ATTEMPTS;
}

export type RecoveryRecord = {
  role: RecoveryRole;
  endpoint: string;
  token: string;
  code?: string;
  nickname?: string;
  playerId?: string;
  avatar?: AvatarConfig;
};

function storage() {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
}

function key(role: RecoveryRole, endpoint: string) {
  return `party:recovery:${role}:${encodeURIComponent(endpoint.replace(/\/$/, ""))}`;
}

export function readRecovery(role: RecoveryRole, endpoint: string) {
  const target = storage();
  if (!target) return undefined;
  try {
    const raw = target.getItem(key(role, endpoint));
    if (!raw) return undefined;
    const value = JSON.parse(raw) as RecoveryRecord;
    if (
      value.role !== role ||
      value.endpoint !== endpoint.replace(/\/$/, "") ||
      typeof value.token !== "string" ||
      !value.token
    ) {
      target.removeItem(key(role, endpoint));
      return undefined;
    }
    return value;
  } catch {
    try {
      target.removeItem(key(role, endpoint));
    } catch {
      // Storage may be unavailable or read-only.
    }
    return undefined;
  }
}

export function hasRecovery(role: RecoveryRole, endpoint: string) {
  return readRecovery(role, endpoint) !== undefined;
}

export function writeRecovery(record: RecoveryRecord) {
  const target = storage();
  if (!target) return;
  try {
    target.setItem(key(record.role, record.endpoint), JSON.stringify(record));
  } catch {
    // Recovery is best effort when browser storage is unavailable.
  }
}

export function clearRecovery(role: RecoveryRole, endpoint: string) {
  const target = storage();
  if (!target) return;
  try {
    target.removeItem(key(role, endpoint));
  } catch {
    // Storage is optional and must not interrupt departure or closure.
  }
}
import type { AvatarConfig } from "@party/contracts";
