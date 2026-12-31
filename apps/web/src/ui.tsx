import type { InputHTMLAttributes, ReactNode } from "react";

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={
        props.className ? `party-button ${props.className}` : "party-button"
      }
    />
  );
}

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function TextInput({ label, error, id, ...props }: TextInputProps) {
  const inputId =
    id ?? `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const errorId = `${inputId}-error`;
  return (
    <label className="field" htmlFor={inputId}>
      {label}
      <input
        {...props}
        id={inputId}
        className={`party-input ${props.className ?? ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : props["aria-describedby"]}
      />
      {error && (
        <span className="field-error" id={errorId}>
          {error}
        </span>
      )}
    </label>
  );
}

export function Panel({
  children,
  title,
  className,
}: {
  children?: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <section className={className ? `party-panel ${className}` : "party-panel"}>
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}

export type ConnectionState = "connected" | "connecting" | "disconnected";
const connectionLabels: Record<ConnectionState, string> = {
  connected: "Conectado",
  connecting: "Conectando",
  disconnected: "Desconectado",
};

export function ConnectionStatus({
  state,
  label = "Conexión",
}: {
  state: ConnectionState;
  label?: string;
}) {
  return (
    <span
      className="connection"
      data-state={state}
      role="status"
      aria-label={`${label}: ${connectionLabels[state]}`}
    >
      <span className="connection-dot" aria-hidden="true" />
      <span className="connection-label">
        {label}: {connectionLabels[state]}
      </span>
    </span>
  );
}
