export type HealthResponse = { status: "ok" };

export type SmokeState = { readonly count: number };
export type SmokeCommand = { type: "increment"; value: 1 };
