import { useCallback, useEffect, useRef, useState } from "react";
import type { ControllerButton } from "@party/contracts";

export function TouchButton({
  id,
  label,
  onPress,
  onRelease,
  disabled = false,
}: {
  id: ControllerButton;
  label: string;
  onPress?: () => void;
  onRelease?: () => void;
  disabled?: boolean;
}) {
  const pointers = useRef(new Set<number>());
  const keys = useRef(new Set<string>());
  const active = useRef(false);
  const callbacks = useRef({ onPress, onRelease });
  callbacks.current = { onPress, onRelease };
  const [pressed, setPressed] = useState(false);
  const sync = useCallback(() => {
    const next = pointers.current.size + keys.current.size > 0;
    if (active.current === next) return;
    active.current = next;
    setPressed(next);
    (next ? callbacks.current.onPress : callbacks.current.onRelease)?.();
  }, []);
  const clear = useCallback(() => {
    pointers.current.clear();
    keys.current.clear();
    sync();
  }, [sync]);
  useEffect(() => {
    if (disabled) clear();
    const blur = () => clear();
    const visibility = () => {
      if (document.hidden) clear();
    };
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      clear();
    };
  }, [clear, disabled]);
  const releasePointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId))
        event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* capture may already be gone */
    }
    sync();
  };
  return (
    <button
      type="button"
      className={`touch-button touch-button-${id}${pressed ? " is-pressed" : ""}`}
      aria-label={label}
      aria-pressed={pressed}
      data-button={id}
      data-pressed={pressed}
      disabled={disabled}
      onPointerDown={(event) => {
        if (disabled || pointers.current.has(event.pointerId)) return;
        pointers.current.add(event.pointerId);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* pointer may have ended */
        }
        sync();
      }}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
      onLostPointerCapture={(event) => {
        if (pointers.current.delete(event.pointerId)) sync();
      }}
      onKeyDown={(event) => {
        const key = event.code === "Space" ? "Space" : event.key;
        if (
          (key === "Space" || key === "Enter" || key === " ") &&
          !event.repeat
        ) {
          event.preventDefault();
          keys.current.add(key);
          sync();
        }
      }}
      onKeyUp={(event) => {
        const key = event.code === "Space" ? "Space" : event.key;
        const released =
          keys.current.delete(key) ||
          keys.current.delete(event.key) ||
          keys.current.delete(event.code);
        if (released) {
          event.preventDefault();
          sync();
        }
      }}
      onBlur={clear}
      onContextMenu={(event) => event.preventDefault()}
    >
      {id.toUpperCase()}
    </button>
  );
}
