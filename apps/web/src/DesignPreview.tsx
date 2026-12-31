import { Button, ConnectionStatus, Panel, TextInput } from "./ui";

export default function DesignPreview() {
  return (
    <section aria-labelledby="preview-title">
      <h2 className="sr-only" id="preview-title">
        Muestras de interfaz
      </h2>
      <div className="preview-grid">
        <section
          className="host-stage"
          aria-label="Vista de pantalla compartida"
        >
          <p className="stage-label">Pantalla compartida · Host</p>
          <div className="host-layout">
            <ConnectionStatus state="connected" label="Sala" />
            <h2>
              ¡Que empiece
              <br />
              la fiesta!
            </h2>
            <p>Una experiencia arcade para jugar en grupo.</p>
            <Button>Empezar a jugar</Button>
          </div>
        </section>
        <section
          className="controller-stage"
          aria-label="Vista del control móvil"
        >
          <p className="stage-label">Control móvil · Jugador</p>
          <div className="controller-layout">
            <h2>Únete a la fiesta</h2>
            <ConnectionStatus state="connecting" label="Control" />
            <div className="preview-stack">
              <TextInput label="Tu nombre" placeholder="Ej. Chispa" />
              <TextInput
                label="Código de sala"
                defaultValue="ABCD"
                error="Revisa el código de 4 letras."
              />
            </div>
            <Panel title="Jugador 1">
              <p>Listo para jugar cuando tú quieras.</p>
            </Panel>
            <Button type="button">¡Estoy listo!</Button>
            <Button type="button" disabled>
              Esperando a la sala
            </Button>
          </div>
        </section>
      </div>
      <p className="preview-note">
        Preview de desarrollo. Prueba foco con Tab, estado pulsado y tamaños de
        pantalla.
      </p>
    </section>
  );
}
