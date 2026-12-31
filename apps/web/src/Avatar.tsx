import { useState } from "react";
import type { AvatarConfig } from "@party/contracts";
const AVATAR_COLORS = [
  "purple",
  "yellow",
  "teal",
  "coral",
  "blue",
  "green",
  "orange",
  "lavender",
] as const;
const AVATAR_BODIES = ["round", "square", "bean"] as const;
const AVATAR_EYES = ["normal", "wide", "closed"] as const;
const AVATAR_MOUTHS = ["happy", "smile", "surprised"] as const;

const colorNames: Record<AvatarConfig["color"], string> = {
  purple: "Morado",
  yellow: "Amarillo",
  teal: "Turquesa",
  coral: "Coral",
  blue: "Azul",
  green: "Verde",
  orange: "Naranja",
  lavender: "Lavanda",
};
const bodyNames: Record<AvatarConfig["body"], string> = {
  round: "Redondo",
  square: "Cuadrado suave",
  bean: "Frijol",
};
const eyeNames: Record<AvatarConfig["eyes"], string> = {
  normal: "Normales",
  wide: "Grandes",
  closed: "Cerrados",
};
const mouthNames: Record<AvatarConfig["mouth"], string> = {
  happy: "Feliz",
  smile: "Sonrisa",
  surprised: "Sorpresa",
};

export function Avatar({
  config,
  label,
  className = "",
}: {
  config: AvatarConfig;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={`avatar avatar-${config.color} avatar-body-${config.body} ${className}`}
      role="img"
      aria-label={label ?? "Personaje"}
      aria-hidden={label ? undefined : true}
    >
      <span className={`avatar-eyes eyes-${config.eyes}`}>
        <i />
        <i />
      </span>
      <span className={`avatar-mouth mouth-${config.mouth}`} />
    </span>
  );
}

export function AvatarEditor({
  initial,
  onApply,
  error,
}: {
  initial: AvatarConfig;
  onApply: (value: AvatarConfig) => void;
  error?: string;
}) {
  const [draft, setDraft] = useState(initial);
  const set = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) =>
    setDraft((old) => ({ ...old, [key]: value }));
  return (
    <section className="avatar-editor" aria-label="Personaliza tu personaje">
      <Avatar
        config={draft}
        label="Vista previa de tu personaje"
        className="avatar-preview"
      />
      <div className="avatar-options">
        <fieldset>
          <legend>Color</legend>
          <div className="avatar-choice-row">
            {AVATAR_COLORS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.color === value}
                aria-label={colorNames[value]}
                className={`avatar-color-choice avatar-${value}`}
                onClick={() => set("color", value)}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Forma</legend>
          <div className="avatar-choice-row">
            {AVATAR_BODIES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.body === value}
                onClick={() => set("body", value)}
              >
                {bodyNames[value]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Ojos</legend>
          <div className="avatar-choice-row">
            {AVATAR_EYES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.eyes === value}
                onClick={() => set("eyes", value)}
              >
                {eyeNames[value]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Boca</legend>
          <div className="avatar-choice-row">
            {AVATAR_MOUTHS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.mouth === value}
                onClick={() => set("mouth", value)}
              >
                {mouthNames[value]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      {error && (
        <p role="alert" className="join-error">
          {error}
        </p>
      )}
      <button
        type="button"
        className="party-button avatar-apply"
        onClick={() => onApply(draft)}
      >
        Aplicar personaje
      </button>
    </section>
  );
}
