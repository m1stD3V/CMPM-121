import type { GameScene } from "./game.ts";
import { ShmupPrefabSprite } from "./prefab.ts";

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

interface EnemyStats {
  hp: number;
  score: number;
  radius: number;
  fireRate: number;
  aimed: boolean;
  dropChance: number;
}

const ENEMY_STATS: Record<EnemyKind, EnemyStats> = {
  drone: {
    hp: 2,
    score: 100,
    radius: 13,
    fireRate: 0.015,
    aimed: true,
    dropChance: 0,
  },
  dart: {
    hp: 1,
    score: 150,
    radius: 12,
    fireRate: 0.015,
    aimed: false,
    dropChance: 0,
  },
  turret: {
    hp: 12,
    score: 400,
    radius: 19,
    fireRate: 0.3,
    aimed: true,
    dropChance: 0,
  },
  lancer: {
    hp: 4,
    score: 250,
    radius: 15,
    fireRate: 0.06,
    aimed: true,
    dropChance: 0,
  },
};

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
  scene: GameScene,
  sectorIndex: number,
  t: number,
): ShmupPrefabSprite[] {
  const sector = SECTORS[sectorIndex];
  if (!sector) return [];
  const spawned: ShmupPrefabSprite[] = [];
  for (const wave of sector.waves) {
    const stats = ENEMY_STATS[wave.kind];
    for (let i = 0; i < wave.count; i++) {
      const tick = typeof wave.at === "function"
        ? wave.at(i, wave.count)
        : wave.at;
      if (t !== tick) continue;
      const x = typeof wave.x === "function" ? wave.x(i, wave.count) : wave.x;
      const y = typeof wave.y === "function" ? wave.y(i, wave.count) : wave.y;
      const enemy = new ShmupPrefabSprite(
        scene,
        x,
        y,
        wave.kind,
        stats.hp,
        stats.score,
        stats.radius,
        stats.fireRate,
        stats.aimed,
        false,
        x,
        i % 2 === 0 ? 1 : -1,
      );
      if (wave.dropChance !== undefined) {
        enemy.dropChance = wave.dropChance;
      }
      spawned.push(enemy);
    }
  }
  return spawned;
}
