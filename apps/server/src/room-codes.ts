import { randomInt } from "node:crypto";

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_LENGTH = 6;
const MAX_GENERATION_ATTEMPTS = 32;

export class RoomCodeError extends Error {
  readonly code: "INVALID_ROOM_CODE" | "ROOM_CODE_EXHAUSTED";

  constructor(code: "INVALID_ROOM_CODE" | "ROOM_CODE_EXHAUSTED") {
    super(code);
    this.name = "RoomCodeError";
    this.code = code;
  }
}

export function generateRoomCode(
  randomIndex: (max: number) => number = (max) => randomInt(max),
): string {
  return Array.from(
    { length: ROOM_CODE_LENGTH },
    () => ROOM_CODE_ALPHABET[randomIndex(ROOM_CODE_ALPHABET.length)],
  ).join("");
}

export function normalizeRoomCode(input: string): string {
  const normalized = input.trim().toUpperCase();
  if (
    normalized.length !== ROOM_CODE_LENGTH ||
    [...normalized].some((character) => !ROOM_CODE_ALPHABET.includes(character))
  ) {
    throw new RoomCodeError("INVALID_ROOM_CODE");
  }
  return normalized;
}

export class RoomCodeRegistry {
  readonly #byCode = new Map<string, string>();
  readonly #byRoom = new Map<string, string>();
  readonly #admissionUnavailable = new Set<string>();
  readonly #createCode: () => string;

  constructor(createCode: () => string = generateRoomCode) {
    this.#createCode = createCode;
  }

  register(roomId: string): string {
    const existing = this.#byRoom.get(roomId);
    if (existing) return existing;
    for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
      const code = normalizeRoomCode(this.#createCode());
      if (this.#byCode.has(code)) continue;
      this.#byCode.set(code, roomId);
      this.#byRoom.set(roomId, code);
      return code;
    }
    throw new RoomCodeError("ROOM_CODE_EXHAUSTED");
  }

  resolve(input: string): string | undefined {
    return this.#byCode.get(normalizeRoomCode(input));
  }

  setAdmissionAvailable(roomId: string, available: boolean): void {
    if (available) this.#admissionUnavailable.delete(roomId);
    else this.#admissionUnavailable.add(roomId);
  }

  isAdmissionAvailable(input: string): boolean {
    const roomId = this.resolve(input);
    return roomId !== undefined && !this.#admissionUnavailable.has(roomId);
  }

  release(roomId: string): void {
    const code = this.#byRoom.get(roomId);
    if (code === undefined) return;
    this.#byRoom.delete(roomId);
    this.#admissionUnavailable.delete(roomId);
    if (this.#byCode.get(code) === roomId) this.#byCode.delete(code);
  }
}
