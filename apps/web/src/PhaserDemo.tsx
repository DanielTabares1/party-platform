import Phaser from "phaser";
import { PhaserHost } from "./PhaserHost";

class DemoScene extends Phaser.Scene {
  create() {
    this.cameras.main.setBackgroundColor(0x101832);
    const circle = this.add.circle(160, 360, 80, 0x49e3c6);
    const square = this.add.rectangle(640, 360, 144, 144, 0xffb554);
    const triangle = this.add.triangle(
      1120,
      360,
      0,
      144,
      80,
      0,
      160,
      144,
      0xb597ff,
    );

    this.tweens.add({
      targets: [circle, square, triangle],
      y: { from: 160, to: 560 },
      duration: 1400,
      delay: this.tweens.stagger(350, {}),
      ease: "Sine.inOut",
      yoyo: true,
      repeat: -1,
    });
    this.tweens.add({
      targets: [square, triangle],
      angle: 360,
      duration: 4800,
      repeat: -1,
    });
  }
}

export default function PhaserDemo() {
  return (
    <section>
      <h2>Phaser rendering test</h2>
      <PhaserHost scene={DemoScene} />
    </section>
  );
}
