import Phaser from "phaser";
import { loadSounds } from "../sounds.ts";
import { makeTextures } from "../textures.ts";

export function fadeTo(
  scene: Phaser.Scene,
  target: string,
  data?: object,
  duration = 450,
): void {
  const cam = scene.cameras.main;
  if (cam.fadeEffect.isRunning) return;
  cam.fadeOut(duration, 4, 2, 12);
  cam.once("camerafadeoutcomplete", () => {
    scene.scene.start(target, data);
  });
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  create(): void {
    if (!this.textures.exists("player")) {
      makeTextures(this);
      loadSounds(this);
    }
    this.scene.start("title");
  }
}
