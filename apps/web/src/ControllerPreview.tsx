import { useState } from "react";
import { CONTROLLER_BUTTONS, type ControllerButton } from "@party/contracts";
import { DigitalInputState } from "./digital-input";
import { TouchButton } from "./TouchButton";

export default function ControllerPreview() {
  const [input] = useState(() => new DigitalInputState());
  const [state, setState] = useState(input.getSnapshot());
  const set = (id: ControllerButton, value: boolean) => {
    input.setPressed(id, value);
    setState(input.getSnapshot());
  };
  return (
    <section className="touch-preview" aria-label="Vista previa del control">
      <h2>Control de prueba</h2>
      <div className="touch-pad">
        {CONTROLLER_BUTTONS.map((id) => (
          <TouchButton
            key={id}
            id={id}
            label={`Botón ${id.toUpperCase()}`}
            onPress={() => set(id, true)}
            onRelease={() => set(id, false)}
          />
        ))}
      </div>
      <output aria-label="Estado digital">
        {CONTROLLER_BUTTONS.map(
          (id) => `${id.toUpperCase()}: ${state[id] ? "pulsado" : "libre"}`,
        ).join(" · ")}
      </output>
      <button
        className="party-button"
        type="button"
        onClick={() => {
          input.reset();
          setState(input.getSnapshot());
        }}
      >
        Restablecer
      </button>
    </section>
  );
}
