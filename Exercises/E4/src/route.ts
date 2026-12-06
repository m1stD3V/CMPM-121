import type { PlayScene } from "./scenes/play.ts";
import { Enemy } from "./actors.ts";

export type EnemyKind = "drone" | "dart" | "turret" | "lancer";
export type WavePattern = "line" | "vee" | "column" | "pincer";

export interface WaveSpec {
  at: number | ((index: number, count: number) => number);
  kind: EnemyKind;
  count: number;
  pattern: WavePattern;
  x: number | ((index: number, count: number) => number);
  y: number | ((index: number, count: number) => number);
  dropChance?: number;
}

export interface SectorSpec {
  name: string;
  subtitle: string;
  advanceAt: number;
  forceAdvanceAt: number;
  waves: readonly WaveSpec[];
}

export const SECTORS: readonly SectorSpec[] = [
  {
    name: "Outer Drift",
    subtitle: "Scouts ahead",
    advanceAt: 1560,
    forceAdvanceAt: 1800,
    waves: [
      {
        at: 60,
        kind: "drone",
        count: 4,
        pattern: "line",
        x: (i) => 240 + (i - 1.5) * 64,
        y: -30,
      },
      {
        at: (i) => 360 + Math.abs(i - 2) * 10,
        kind: "drone",
        count: 5,
        pattern: "vee",
        x: (i) => 168 + (i - 2) * 44,
        y: -30,
      },
      {
        at: (i) => 660 + Math.abs(i - 2) * 10,
        kind: "drone",
        count: 5,
        pattern: "vee",
        x: (i) => 312 + (i - 2) * 44,
        y: -30,
      },
      {
        at: 960,
        kind: "drone",
        count: 6,
        pattern: "line",
        x: (i) => 240 + (i - 2.5) * 64,
        y: -30,
      },
      {
        at: (i) => 1200 + i * 24,
        kind: "drone",
        count: 4,
        pattern: "column",
        x: 120,
        y: -30,
      },
      {
        at: (i) => 1260 + i * 24,
        kind: "drone",
        count: 4,
        pattern: "column",
        x: 360,
        y: -30,
      },
    ],
  },
  {
    name: "Shatter Belt",
    subtitle: "Divers incoming",
    advanceAt: 1800,
    forceAdvanceAt: 2040,
    waves: [
      {
        at: (i) => 60 + Math.abs(i - 2.5) * 10,
        kind: "drone",
        count: 6,
        pattern: "vee",
        x: (i) => 240 + (i - 2.5) * 44,
        y: -30,
      },
      {
        at: 300,
        kind: "dart",
        count: 4,
        pattern: "line",
        x: (i) => 240 + (i - 1.5) * 64,
        y: -30,
        dropChance: 0.015,
      },
      {
        at: (i) => 600 + i * 24,
        kind: "dart",
        count: 5,
        pattern: "column",
        x: 144,
        y: -30,
        dropChance: 0.015,
      },
      {
        at: (i) => 720 + i * 24,
        kind: "dart",
        count: 5,
        pattern: "column",
        x: 336,
        y: -30,
        dropChance: 0.015,
      },
      {
        at: 1020,
        kind: "drone",
        count: 7,
        pattern: "line",
        x: (i) => 240 + (i - 3) * 64,
        y: -30,
      },
      {
        at: (i) => 1140 + Math.abs(i - 2) * 10,
        kind: "dart",
        count: 5,
        pattern: "vee",
        x: (i) => 240 + (i - 2) * 44,
        y: -30,
      },
      {
        at: 1440,
        kind: "dart",
        count: 6,
        pattern: "line",
        x: (i) => 240 + (i - 2.5) * 64,
        y: -30,
      },
    ],
  },
  {
    name: "Gun Lanes",
    subtitle: "Turrets online",
    advanceAt: 1920,
    forceAdvanceAt: 2160,
    waves: [
      {
        at: 60,
        kind: "turret",
        count: 1,
        pattern: "line",
        x: (i) => 240 + (i - 0) * 64,
        y: -30,
      },
      {
        at: (i) => 240 + Math.abs(i - 2.5) * 10,
        kind: "drone",
        count: 6,
        pattern: "vee",
        x: (i) => 240 + (i - 2.5) * 44,
        y: -30,
      },
      {
        at: 540,
        kind: "turret",
        count: 2,
        pattern: "line",
        x: (i) => 240 + (i - 0.5) * 64,
        y: -30,
      },
      {
        at: (i) => 840 + i * 24,
        kind: "dart",
        count: 6,
        pattern: "column",
        x: 240,
        y: -30,
      },
      {
        at: 1080,
        kind: "turret",
        count: 2,
        pattern: "line",
        x: (i) => 240 + (i - 0.5) * 64,
        y: -30,
      },
      {
        at: 1140,
        kind: "drone",
        count: 6,
        pattern: "line",
        x: (i) => 240 + (i - 2.5) * 64,
        y: -30,
      },
      {
        at: 1500,
        kind: "turret",
        count: 3,
        pattern: "line",
        x: (i) => 240 + (i - 1) * 64,
        y: -30,
      },
    ],
  },
  {
    name: "Lancer Gate",
    subtitle: "Crossfire",
    advanceAt: 1920,
    forceAdvanceAt: 2160,
    waves: [
      {
        at: (i) => 60 + Math.floor(i / 2) * 30,
        kind: "lancer",
        count: 4,
        pattern: "pincer",
        x: (i) => (i % 2 === 0 ? -30 : 510),
        y: (i) => 70 + Math.floor(i / 2) * 50,
      },
      {
        at: (i) => 360 + Math.abs(i - 2.5) * 10,
        kind: "dart",
        count: 6,
        pattern: "vee",
        x: (i) => 240 + (i - 2.5) * 44,
        y: -30,
      },
      {
        at: (i) => 600 + Math.floor(i / 2) * 30,
        kind: "lancer",
        count: 6,
        pattern: "pincer",
        x: (i) => (i % 2 === 0 ? -30 : 510),
        y: (i) => 70 + Math.floor(i / 2) * 50,
      },
      {
        at: 780,
        kind: "turret",
        count: 2,
        pattern: "line",
        x: (i) => 240 + (i - 0.5) * 64,
        y: -30,
      },
      {
        at: (i) => 1140 + Math.floor(i / 2) * 30,
        kind: "lancer",
        count: 6,
        pattern: "pincer",
        x: (i) => (i % 2 === 0 ? -30 : 510),
        y: (i) => 70 + Math.floor(i / 2) * 50,
      },
      {
        at: (i) => 1260 + Math.abs(i - 3.5) * 10,
        kind: "drone",
        count: 8,
        pattern: "vee",
        x: (i) => 240 + (i - 3.5) * 44,
        y: -30,
      },
      {
        at: 1560,
        kind: "dart",
        count: 8,
        pattern: "line",
        x: (i) => 240 + (i - 3.5) * 64,
        y: -30,
      },
    ],
  },
  {
    name: "Last Approach",
    subtitle: "Everything they have",
    advanceAt: 2040,
    forceAdvanceAt: 2280,
    waves: [
      {
        at: 60,
        kind: "turret",
        count: 3,
        pattern: "line",
        x: (i) => 240 + (i - 1) * 64,
        y: -30,
      },
      {
        at: (i) => 180 + Math.floor(i / 2) * 30,
        kind: "lancer",
        count: 6,
        pattern: "pincer",
        x: (i) => (i % 2 === 0 ? -30 : 510),
        y: (i) => 70 + Math.floor(i / 2) * 50,
      },
      {
        at: (i) => 540 + i * 24,
        kind: "dart",
        count: 6,
        pattern: "column",
        x: 120,
        y: -30,
      },
      {
        at: (i) => 540 + i * 24,
        kind: "dart",
        count: 6,
        pattern: "column",
        x: 360,
        y: -30,
      },
      {
        at: (i) => 900 + Math.abs(i - 4) * 10,
        kind: "drone",
        count: 9,
        pattern: "vee",
        x: (i) => 240 + (i - 4) * 44,
        y: -30,
      },
      {
        at: 1020,
        kind: "turret",
        count: 2,
        pattern: "line",
        x: (i) => 240 + (i - 0.5) * 64,
        y: -30,
      },
      {
        at: (i) => 1320 + Math.floor(i / 2) * 30,
        kind: "lancer",
        count: 8,
        pattern: "pincer",
        x: (i) => (i % 2 === 0 ? -30 : 510),
        y: (i) => 70 + Math.floor(i / 2) * 50,
      },
      {
        at: (i) => 1560 + Math.abs(i - 3.5) * 10,
        kind: "dart",
        count: 8,
        pattern: "vee",
        x: (i) => 240 + (i - 3.5) * 44,
        y: -30,
      },
    ],
  },
];

export function routeNames(): string[] {
  return [...SECTORS.map((s) => s.name), "The Warden"];
}

export function spawnWaveEnemies(
  scene: PlayScene,
  sectorIndex: number,
  t: number,
): Enemy[] {
  const sector = SECTORS[sectorIndex];
  if (!sector) return [];
  const spawned: Enemy[] = [];
  for (const wave of sector.waves) {
    for (let i = 0; i < wave.count; i++) {
      const tick = typeof wave.at === "function"
        ? wave.at(i, wave.count)
        : wave.at;
      if (t !== tick) continue;
      const x = typeof wave.x === "function" ? wave.x(i, wave.count) : wave.x;
      const y = typeof wave.y === "function" ? wave.y(i, wave.count) : wave.y;
      spawned.push(
        new Enemy(scene, x, y, wave.kind, {
          homeX: x,
          side: i % 2 === 0 ? 1 : -1,
          dropChance: wave.dropChance,
        }),
      );
    }
  }
  return spawned;
}
