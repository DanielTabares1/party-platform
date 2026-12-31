import { CONTROLLER_BUTTONS, type ControllerButton } from "@party/contracts";

export type DigitalSnapshot = Readonly<Record<ControllerButton, boolean>>;

export class DigitalInputState {
  readonly #active = new Set<ControllerButton>();
  readonly #listeners = new Set<(state: DigitalSnapshot) => void>();

  getSnapshot(): DigitalSnapshot {
    return Object.freeze(
      Object.fromEntries(
        CONTROLLER_BUTTONS.map((id) => [id, this.#active.has(id)]),
      ) as Record<ControllerButton, boolean>,
    );
  }

  subscribe(listener: (state: DigitalSnapshot) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  setPressed(button: ControllerButton, pressed: boolean): void {
    const changed = pressed
      ? !this.#active.has(button)
      : this.#active.has(button);
    if (!changed) return;
    if (pressed) this.#active.add(button);
    else this.#active.delete(button);
    const snapshot = this.getSnapshot();
    for (const listener of this.#listeners) listener(snapshot);
  }

  reset(): void {
    if (!this.#active.size) return;
    this.#active.clear();
    const snapshot = this.getSnapshot();
    for (const listener of this.#listeners) listener(snapshot);
  }
}
