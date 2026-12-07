import {
  CHAR_GROUND_Y,
  GROUND_Y,
  LOGICAL_HEIGHT,
  TownConfig,
  VIEW_WIDTH,
  WEATHER_PRESETS,
  WORLD_WIDTH,
} from '../data/townData';
import type {
  BlownUmbrella,
  Character,
  CharacterPose,
  FloatingLeaf,
  FlyingDebris,
  FlyingDebrisKind,
  GlassStreak,
  InteractionIcon,
  LightningBolt,
  LightningImpact,
  PuddleRipple,
  Raindrop,
  Shelter,
  SmokePuff,
  SplashParticle,
  WeatherMode,
} from '../types/simulator';

export interface SimRuntime {
  raindrops: Raindrop[];
  ripples: PuddleRipple[];
  splashes: SplashParticle[];
  bolts: LightningBolt[];
  lightningImpacts: LightningImpact[];
  blownUmbrellas: BlownUmbrella[];
  flyingDebris: FlyingDebris[];
  glassStreaks: GlassStreak[];
  leaves: FloatingLeaf[];
  smokePuffs: SmokePuff[];
  flashAlpha: number;
  cameraShake: number;
  thunderTimer: number;
  gustCooldown: number;
  debrisCooldown: number;
  clockMinutes: number;
  shortedLampX: number | null;
  shortedLampTimer: number;
  electrifiedPuddleX: number | null;
  electrifiedPuddleTimer: number;
  trashCanRattleTimer: number;
  lastStrikeLabel: string | null;
  lastStrikeBannerTimer: number;
}

export function createInitialRuntime(initialClockMinutes: number): SimRuntime {
  const raindrops: Raindrop[] = [];
  for (let i = 0; i < 460; i++) {
    raindrops.push(spawnRaindrop(true, 'steady', 24));
  }

  const glassStreaks: GlassStreak[] = [];
  for (let i = 0; i < 110; i++) {
    glassStreaks.push({
      x: 28 + Math.random() * (VIEW_WIDTH - 56),
      y: 28 + Math.random() * 288,
      vy: 20 + Math.random() * 44,
      len: 7 + Math.floor(Math.random() * 16),
      wobblePhase: Math.random() * 6.28,
      alpha: 0.45 + Math.random() * 0.45,
      size: i % 3 === 0 ? 2 : 1,
    });
  }

  const leaves: FloatingLeaf[] = [];
  for (let i = 0; i < 20; i++) {
    leaves.push({
      x: Math.random() * WORLD_WIDTH,
      y: 120 + Math.random() * 180,
      vx: 36 + Math.random() * 34,
      vy: 18 + Math.random() * 16,
      phase: Math.random() * 6.28,
      color: i % 2 === 0 ? '#92400E' : '#4D3D30',
    });
  }

  return {
    raindrops,
    ripples: [
      { x: 312, y: 387, radius: 6, maxRadius: 22, alpha: 0.55, speed: 22 },
      { x: 804, y: 384, radius: 12, maxRadius: 26, alpha: 0.45, speed: 21 },
      { x: 1365, y: 389, radius: 3, maxRadius: 20, alpha: 0.65, speed: 24 },
    ],
    splashes: [],
    bolts: [],
    lightningImpacts: [],
    blownUmbrellas: [],
    flyingDebris: [],
    glassStreaks,
    leaves,
    smokePuffs: [],
    flashAlpha: 0,
    cameraShake: 0,
    thunderTimer: 3.2,
    gustCooldown: 3.5,
    debrisCooldown: 2.2,
    clockMinutes: initialClockMinutes,
    shortedLampX: null,
    shortedLampTimer: 0,
    electrifiedPuddleX: null,
    electrifiedPuddleTimer: 0,
    trashCanRattleTimer: 0,
    lastStrikeLabel: null,
    lastStrikeBannerTimer: 0,
  };
}

function spawnRaindrop(randomY: boolean, weather: WeatherMode, windX: number): Raindrop {
  const preset = WEATHER_PRESETS[weather];
  const r = Math.random();
  const layer: Raindrop['layer'] = r > 0.52 ? 'fg' : r > 0.22 ? 'mid' : 'bg';
  const layerScale = layer === 'fg' ? 1.05 : layer === 'mid' ? 0.85 : 0.66;
  return {
    x: Math.random() * (WORLD_WIDTH + 320) - 160,
    y: randomY ? Math.random() * LOGICAL_HEIGHT : -24 - Math.random() * 65,
    vx: windX * preset.windMultiplier * layerScale,
    vy: preset.fallSpeed * (layerScale * (0.9 + Math.random() * 0.22)),
    length:
      layer === 'fg'
        ? (weather === 'deluge' ? 16 : 12) + Math.random() * 12
        : layer === 'mid'
          ? 9 + Math.random() * 8
          : 6 + Math.random() * 5,
    alpha:
      layer === 'fg'
        ? 0.56 + Math.random() * 0.34
        : layer === 'mid'
          ? 0.42 + Math.random() * 0.24
          : 0.28 + Math.random() * 0.18,
    layer,
  };
}

function spawnDebris(
  runtime: SimRuntime,
  camX: number,
  windX: number,
  weather: WeatherMode
) {
  const effectiveWind = Math.abs(windX) >= 12 ? windX : 34;
  const dir = effectiveWind >= 0 ? 1 : -1;
  const speedBase = Math.max(45, Math.abs(effectiveWind) * (weather === 'deluge' ? 2.4 : 1.75));
  const pool: FlyingDebrisKind[] =
    weather === 'deluge' || weather === 'thunderstorm'
      ? ['tin_can', 'tin_can', 'trash_lid', 'trash_bin', 'newspaper', 'plastic_bag']
      : ['tin_can', 'newspaper', 'plastic_bag', 'trash_lid'];
  const kind = pool[Math.floor(Math.random() * pool.length)];

  const spawnX =
    dir > 0
      ? Math.max(20, camX - 28 + Math.random() * (VIEW_WIDTH * 0.5))
      : Math.min(WORLD_WIDTH - 20, camX + VIEW_WIDTH + 28 - Math.random() * (VIEW_WIDTH * 0.5));
  const groundRollY = GROUND_Y + 8 + Math.random() * 34;

  const isAirborne = kind === 'plastic_bag' || kind === 'newspaper';
  runtime.flyingDebris.push({
    kind,
    x: spawnX,
    y: isAirborne ? CHAR_GROUND_Y - 35 - Math.random() * 85 : groundRollY,
    vx: dir * (speedBase * (kind === 'trash_bin' ? 0.65 : isAirborne ? 1.15 : 0.95) + Math.random() * 35),
    vy: isAirborne ? -18 - Math.random() * 25 : -24 - Math.random() * 22,
    angle: Math.random() * Math.PI * 2,
    spin: dir * (kind === 'trash_bin' ? 3.5 : kind === 'trash_lid' ? 7.5 : 9.0),
    life: 4.5 + Math.random() * 2.5,
    color:
      kind === 'tin_can'
        ? Math.random() > 0.45
          ? '#94A3B8'
          : '#DC2626'
        : kind === 'trash_lid' || kind === 'trash_bin'
          ? '#64748B'
          : kind === 'newspaper'
            ? '#CBD5E1'
            : '#1E293B',
  });
}

export function triggerLightningStrike(
  runtime: SimRuntime,
  camX: number,
  onThunder?: (distanceFactor: number) => void,
  town?: TownConfig,
  characters?: Character[],
  windX = 25
) {
  interface StrikeCandidate {
    x: number;
    y: number;
    kind: LightningImpact['targetKind'];
    label: string;
    char?: Character;
  }

  const candidates: StrikeCandidate[] = [];
  const minX = camX + 35;
  const maxX = camX + VIEW_WIDTH - 35;

  if (town) {
    for (const p of town.props) {
      if (p.x >= minX && p.x <= maxX) {
        if (p.kind === 'streetlamp') {
          candidates.push({
            x: p.x + 12,
            y: CHAR_GROUND_Y - 114,
            kind: 'streetlamp',
            label: 'Lightning struck the Streetlamp!',
          });
        } else if (p.kind === 'utility_pole') {
          candidates.push({
            x: p.x + 4,
            y: 44,
            kind: 'pole',
            label: 'Lightning arced down the Utility Pole!',
          });
        }
      }
    }

    for (const s of town.shelters) {
      const sx = s.x + s.width / 2;
      if (
        sx >= minX &&
        sx <= maxX &&
        (s.kind === 'trash_can' ||
          s.kind === 'bus_stop' ||
          s.kind === 'big_umbrella' ||
          s.kind === 'building_alcove' ||
          s.kind === 'coffee_canopy' ||
          s.kind === 'pier_pavilion' ||
          s.kind === 'shrine_gate' ||
          s.kind === 'boxcar_hideout' ||
          s.kind === 'viaduct_arch' ||
          s.kind === 'signal_shack' ||
          s.kind === 'freight_container' ||
          s.kind === 'platform_canopy' ||
          s.kind === 'log_woodshed' ||
          s.kind === 'hollow_tree' ||
          s.kind === 'subway_kiosk' ||
          s.kind === 'bridge_underpass' ||
          s.kind === 'street_stall' ||
          s.kind === 'park_gazebo' ||
          s.kind === 'boat_hull' ||
          s.kind === 'seawall_bunker' ||
          s.kind === 'ticket_booth' ||
          s.kind === 'carnival_tent')
      ) {
        const label =
          s.kind === 'trash_can'
            ? 'Lightning zapped the Metal Trash Can!'
            : s.kind === 'big_umbrella'
              ? `Lightning struck ${s.name}!`
              : s.kind === 'hollow_tree'
                ? 'Lightning splintered the Ancient Cedar!'
                : `Lightning struck near ${s.name}!`;
        candidates.push({
          x: sx,
          y: CHAR_GROUND_Y - s.height,
          kind: s.kind === 'trash_can' ? 'trash_can' : 'rooftop',
          label,
        });
      }
    }

    for (const pud of town.puddles) {
      if (pud.x >= minX && pud.x <= maxX) {
        candidates.push({
          x: pud.x,
          y: pud.y,
          kind: 'puddle',
          label: 'Lightning electrified a Street Puddle!',
        });
      }
    }

    for (const b of town.buildings) {
      const towerX = b.x + b.width - 48;
      if (b.hasWaterTower && towerX >= minX && towerX <= maxX) {
        candidates.push({
          x: towerX,
          y: GROUND_Y - b.height - 38,
          kind: 'rooftop',
          label: 'Lightning hit the Rooftop Water Tower!',
        });
      }
    }
  }

  if (characters) {
    for (const c of characters) {
      if (c.hasUmbrella && !c.occupiedShelterId && !c.insideBuilding && c.x >= minX && c.x <= maxX) {
        candidates.push({
          x: c.x,
          y: c.y - 46,
          kind: 'umbrella',
          label: `Lightning zapped ${c.name}'s umbrella!`,
          char: c,
        });
      }
    }
  }

  const picked: StrikeCandidate =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : {
          x: camX + 90 + Math.random() * (VIEW_WIDTH - 180),
          y: GROUND_Y + 6 + Math.random() * 24,
          kind: 'puddle',
          label: 'Lightning struck the Wet Asphalt!',
        };

  let cx = picked.x + (Math.random() - 0.5) * 34;
  let cy = 0;
  const segments: LightningBolt['segments'] = [];
  const stepCount = 9;
  const dyStep = picked.y / stepCount;

  for (let s = 1; s <= stepCount; s++) {
    const t = s / stepCount;
    const ny = s === stepCount ? picked.y : s * dyStep + (Math.random() - 0.5) * 6;
    const nx =
      s === stepCount
        ? picked.x
        : cx + ((picked.x - cx) * (1 / (stepCount - s + 1))) + (Math.random() - 0.5) * (28 * (1 - t * 0.4));
    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny });

    if (s < stepCount - 1 && Math.random() < 0.52) {
      const bx = nx + (Math.random() - 0.5) * 44;
      const by = ny + 18 + Math.random() * 26;
      segments.push({ x1: nx, y1: ny, x2: bx, y2: by });
      if (Math.random() < 0.4) {
        segments.push({
          x1: bx,
          y1: by,
          x2: bx + (Math.random() - 0.5) * 28,
          y2: by + 14 + Math.random() * 14,
        });
      }
    }
    cx = nx;
    cy = ny;
  }

  runtime.bolts.push({
    segments,
    life: 0.3,
    maxLife: 0.3,
    targetX: picked.x,
    targetY: picked.y,
    isWorldSpace: true,
  });

  // Impact sparks + creative world reactions
  const sparks: LightningImpact['sparks'] = [];
  for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 130;
    sparks.push({
      x: picked.x,
      y: picked.y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 45,
      color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#7DD3FC' : '#FDE047',
    });
  }
  runtime.lightningImpacts.push({
    x: picked.x,
    y: picked.y,
    targetKind: picked.kind,
    label: picked.label,
    life: 0.85,
    maxLife: 0.85,
    sparks,
  });

  // Smoke & steam puff on impact
  for (let i = 0; i < 6; i++) {
    runtime.smokePuffs.push({
      x: picked.x + (Math.random() - 0.5) * 10,
      y: picked.y - 4,
      vx: windX * 0.25 + (Math.random() - 0.5) * 16,
      vy: -22 - Math.random() * 18,
      life: 1.2,
      maxLife: 1.2,
      size: 2.5,
    });
  }

  if (picked.kind === 'streetlamp') {
    runtime.shortedLampX = picked.x - 12;
    runtime.shortedLampTimer = 4.5;
  } else if (picked.kind === 'puddle') {
    runtime.electrifiedPuddleX = picked.x;
    runtime.electrifiedPuddleTimer = 2.6;
    spawnManualRipple(runtime, picked.x, picked.y);
  } else if (picked.kind === 'trash_can') {
    runtime.trashCanRattleTimer = 1.6;
    runtime.flyingDebris.push({
      kind: 'tin_can',
      x: picked.x,
      y: CHAR_GROUND_Y - 10,
      vx: (windX >= 0 ? 1 : -1) * 95,
      vy: -75,
      angle: 0,
      spin: 12,
      life: 3.5,
      color: '#CBD5E1',
    });
  } else if (picked.kind === 'umbrella' && picked.char) {
    picked.char.hasUmbrella = false;
    picked.char.interactionIcon = 'shiver';
    picked.char.interactionTimer = 2.8;
    const dir = windX >= 0 ? 1 : -1;
    runtime.blownUmbrellas.push({
      x: picked.char.x,
      y: picked.char.y - 40,
      vx: dir * 135,
      vy: -88,
      angle: 0,
      spin: dir * 11,
      palette: picked.char.wearingRaincoat ? 'amber' : 'slate',
      life: 4.5,
    });
  }

  runtime.flashAlpha = 1.0;
  runtime.cameraShake = 5.0;
  runtime.lastStrikeLabel = picked.label;
  runtime.lastStrikeBannerTimer = 3.2;
  onThunder?.(0.95);

  if (characters) {
    const panicLines = ['Lightning!', 'Run!', 'Take cover!', 'Whoa!'];
    const sortedByDist = [...characters]
      .filter((c) => !c.occupiedShelterId && !c.insideBuilding && !c.stayPut && !c.manualPoseLock)
      .sort((a, b) => Math.abs(a.x - picked.x) - Math.abs(b.x - picked.x));

    let shoutsGiven = 0;
    for (const c of sortedByDist) {
      c.panicTimer = 4.2 + Math.random() * 1.8;
      c.chatPauseTimer = 0;
      c.chatText = null;
      c.pose = 'walking';
      c.runningForShelter = true;

      const isHuman =
        c.kind === 'human_dark' || c.kind === 'human_yellow' || c.kind === 'couple' || c.kind === 'sleeper';
      if (isHuman && shoutsGiven < 2 && Math.abs(c.x - picked.x) < 320) {
        c.interactionIcon = 'shiver';
        c.chatText = panicLines[(shoutsGiven + Math.floor(Math.random() * panicLines.length)) % panicLines.length];
        c.interactionTimer = 2.6;
        c.interactionCooldown = 5.5;
        shoutsGiven++;
      } else {
        c.interactionIcon = 'shiver';
        c.chatText = null;
        c.interactionTimer = 2.4;
      }

      if (town) {
        const openShelters = town.shelters
          .filter((s) =>
            s.spotOffsets.some(
              (sp, idx) =>
                sp.allowedKinds.includes(c.kind) &&
                !characters.some((other) => other.id !== c.id && other.occupiedShelterId === s.id && other.occupiedSpotIndex === idx)
            )
          )
          .sort((a, b) => Math.abs(a.x + a.width / 2 - c.x) - Math.abs(b.x + b.width / 2 - c.x));

        const nearestShelter = openShelters[0];
        if (nearestShelter && Math.abs(nearestShelter.x + nearestShelter.width / 2 - c.x) < 420) {
          sendCharacterToShelter(c, nearestShelter, characters, { stayPut: false, rushing: true });
          continue;
        }
      }

      const awayDir = c.x >= picked.x ? 1 : -1;
      c.targetShelterId = null;
      c.targetSpotIndex = null;
      c.targetX = Math.max(48, Math.min(WORLD_WIDTH - 48, c.x + awayDir * (190 + Math.random() * 150)));
    }
  }
}

export function spawnManualRipple(runtime: SimRuntime, worldX: number, worldY: number) {
  runtime.ripples.push({
    x: worldX,
    y: worldY,
    radius: 3,
    maxRadius: 21 + Math.random() * 10,
    alpha: 0.85,
    speed: 24,
  });
  for (let i = 0; i < 6; i++) {
    runtime.splashes.push({
      x: worldX,
      y: worldY,
      vx: (Math.random() - 0.5) * 42,
      vy: -26 - Math.random() * 30,
      life: 0.3,
      maxLife: 0.3,
      color: '#BAE6FD',
    });
  }
}

function isUnderShelterRoof(x: number, shelter: Shelter): boolean {
  if (x < shelter.x || x > shelter.x + shelter.width) return false;
  if (shelter.roofGap) {
    const relX = x - shelter.x;
    if (relX >= shelter.roofGap[0] && relX <= shelter.roofGap[1]) {
      return false;
    }
  }
  return true;
}

export function stepSimulation(
  dt: number,
  town: TownConfig,
  characters: Character[],
  runtime: SimRuntime,
  weather: WeatherMode,
  windX: number,
  rainDensityScale: number,
  camX: number,
  onBackgroundThunder?: (distanceFactor: number) => void
) {
  const preset = WEATHER_PRESETS[weather];
  runtime.clockMinutes = (runtime.clockMinutes + dt * 0.4) % 1440;

  runtime.flashAlpha = Math.max(0, runtime.flashAlpha - dt * 3.4);
  runtime.cameraShake = Math.max(0, runtime.cameraShake - dt * 14);
  runtime.shortedLampTimer = Math.max(0, runtime.shortedLampTimer - dt);
  if (runtime.shortedLampTimer <= 0) runtime.shortedLampX = null;
  runtime.electrifiedPuddleTimer = Math.max(0, runtime.electrifiedPuddleTimer - dt);
  if (runtime.electrifiedPuddleTimer <= 0) runtime.electrifiedPuddleX = null;
  runtime.trashCanRattleTimer = Math.max(0, runtime.trashCanRattleTimer - dt);
  runtime.lastStrikeBannerTimer = Math.max(0, runtime.lastStrikeBannerTimer - dt);
  if (runtime.lastStrikeBannerTimer <= 0) runtime.lastStrikeLabel = null;

  for (let i = runtime.bolts.length - 1; i >= 0; i--) {
    runtime.bolts[i].life -= dt;
    if (runtime.bolts[i].life <= 0) {
      runtime.bolts.splice(i, 1);
    }
  }

  for (let i = runtime.lightningImpacts.length - 1; i >= 0; i--) {
    const imp = runtime.lightningImpacts[i];
    imp.life -= dt;
    for (const sp of imp.sparks) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 240 * dt;
    }
    if (imp.life <= 0) {
      runtime.lightningImpacts.splice(i, 1);
    }
  }

  // Default thunderstorm / max deluge: long rolling background thunder & distant cloud glow ONLY.
  // Targeted ground lightning strikes occur exclusively when the user triggers Strike Lightning.
  if (weather === 'thunderstorm' || weather === 'deluge') {
    runtime.thunderTimer -= dt;
    if (runtime.thunderTimer <= 0) {
      const intensity = weather === 'deluge' ? 0.92 : 0.72 + Math.random() * 0.22;
      runtime.flashAlpha = Math.max(runtime.flashAlpha, 0.22 + Math.random() * 0.18);
      onBackgroundThunder?.(intensity);
      runtime.thunderTimer =
        weather === 'deluge' ? 3.8 + Math.random() * 3.2 : 5.2 + Math.random() * 4.5;
    }
  }

  // Heavy wind & downpour blows umbrellas away + flings cans, lids, bins, & street debris!
  const intenseStorm =
    weather === 'thunderstorm' ||
    weather === 'deluge' ||
    (weather === 'heavy' && Math.abs(windX) >= 35) ||
    Math.abs(windX) >= 75;

  if (intenseStorm) {
    runtime.gustCooldown -= dt;
    if (runtime.gustCooldown <= 0) {
      runtime.gustCooldown =
        weather === 'deluge' ? 2.8 + Math.random() * 3.5 : weather === 'thunderstorm' ? 4.2 + Math.random() * 4.5 : 7.5 + Math.random() * 5;
      const openUmbrellaTargets = characters.filter(
        (c) =>
          c.hasUmbrella &&
          !c.occupiedShelterId &&
          !c.insideBuilding &&
          (c.pose === 'walking' || c.pose === 'resting') &&
          (c.kind === 'human_dark' || c.kind === 'human_yellow' || c.kind === 'couple')
      );
      if (openUmbrellaTargets.length > 0) {
        const victim = openUmbrellaTargets[Math.floor(Math.random() * openUmbrellaTargets.length)];
        victim.hasUmbrella = false;
        victim.interactionIcon = 'shiver';
        victim.interactionTimer = 2.8;
        const dir = windX >= 0 ? 1 : -1;
        runtime.blownUmbrellas.push({
          x: victim.x,
          y: victim.y - 38,
          vx: dir * (110 + Math.abs(windX) * 2.0),
          vy: -48 - Math.random() * 28,
          angle: 0,
          spin: dir * (6 + Math.random() * 5),
          palette: victim.wearingRaincoat || victim.kind === 'couple' ? 'amber' : 'slate',
          life: 4.5,
        });
        if (!victim.stayPut) {
          assignAutonomousTarget(victim, town, characters, weather);
        }
      }
    }

    runtime.debrisCooldown -= dt;
    if (runtime.debrisCooldown <= 0) {
      runtime.debrisCooldown =
        weather === 'deluge'
          ? 0.9 + Math.random() * 1.1
          : weather === 'thunderstorm'
            ? 1.5 + Math.random() * 1.8
            : 2.6 + Math.random() * 2.4;
      if (runtime.flyingDebris.length < 18) {
        spawnDebris(runtime, camX, windX, weather);
      }
      if (weather === 'deluge' || Math.abs(windX) >= 70) {
        runtime.trashCanRattleTimer = 0.7;
      }
    }
  }

  // Update tumbling blown umbrellas
  for (let i = runtime.blownUmbrellas.length - 1; i >= 0; i--) {
    const u = runtime.blownUmbrellas[i];
    u.x += u.vx * dt;
    u.y += u.vy * dt;
    u.vy += 125 * dt;
    u.angle += u.spin * dt;
    if (u.y >= CHAR_GROUND_Y - 4) {
      u.y = CHAR_GROUND_Y - 4;
      u.vy = -Math.abs(u.vy) * 0.45;
      u.vx *= 0.88;
    }
    u.life -= dt;
    if (u.life <= 0 || u.x < -80 || u.x > WORLD_WIDTH + 80) {
      runtime.blownUmbrellas.splice(i, 1);
    }
  }

  // Update flying cans, trash bins/lids, newspapers & bags
  for (let i = runtime.flyingDebris.length - 1; i >= 0; i--) {
    const d = runtime.flyingDebris[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.angle += d.spin * dt;
    const isLightAir = d.kind === 'plastic_bag' || d.kind === 'newspaper';
    if (isLightAir) {
      d.vy += (Math.sin(d.life * 8) * 55 - 8) * dt;
      d.vx += windX * 0.45 * dt;
      if (d.y > GROUND_Y + 28) {
        d.y = GROUND_Y + 28;
        d.vy = -26 - Math.random() * 20;
      }
    } else {
      d.vy += 210 * dt;
      const groundTarget = GROUND_Y + 14 + ((i * 7) % 24);
      if (d.y >= groundTarget) {
        d.y = groundTarget;
        d.vy = -Math.max(18, Math.abs(d.vy) * 0.55);
        d.vx = d.vx * 0.94 + windX * 0.35 * dt;
        if (Math.random() < 0.35 && runtime.ripples.length < 150) {
          runtime.ripples.push({
            x: d.x,
            y: d.y,
            radius: 2,
            maxRadius: 12,
            alpha: 0.65,
            speed: 22,
          });
        }
      }
    }
    d.life -= dt;
    if (d.life <= 0 || d.x < -90 || d.x > WORLD_WIDTH + 90) {
      runtime.flyingDebris.splice(i, 1);
    }
  }

  // Update glass window rain streaks for inside coffee shop & apartment window views
  const glassMult =
    weather === 'deluge' ? 1.95 : weather === 'thunderstorm' ? 1.65 : weather === 'heavy' ? 1.35 : 0.9;
  for (const s of runtime.glassStreaks) {
    s.y += s.vy * glassMult * dt;
    s.x += (windX * 0.22 + Math.sin(s.wobblePhase + s.y * 0.08) * 3) * dt;
    if (s.y > 316) {
      s.y = 26 + Math.random() * 34;
      s.x = 28 + Math.random() * (VIEW_WIDTH - 56);
    }
  }

  // Update wind-blown leaves
  for (const l of runtime.leaves) {
    l.x += (l.vx + windX * 1.35) * dt;
    l.y += (l.vy + Math.sin(l.phase) * 14) * dt;
    l.phase += dt * 4.5;
    if (l.y > CHAR_GROUND_Y + 38 || l.x < -45 || l.x > WORLD_WIDTH + 45) {
      l.x = windX >= 0 ? Math.random() * (WORLD_WIDTH * 0.7) : 250 + Math.random() * WORLD_WIDTH;
      l.y = 60 + Math.random() * 90;
    }
  }

  // Spawn and animate cigarette smoke puffs
  for (const char of characters) {
    if (
      char.isSmoking &&
      !char.insideBuilding &&
      char.pose !== 'sleeping' &&
      (char.kind === 'human_dark' || char.kind === 'human_yellow' || char.kind === 'couple' || char.kind === 'sleeper')
    ) {
      if (runtime.smokePuffs.length < 110 && Math.random() < dt * 3.4) {
        const headOffsetY = char.pose === 'resting' ? 34 : char.pose === 'laying' ? 14 : 38;
        const maxLife = 1.4 + Math.random() * 0.7;
        runtime.smokePuffs.push({
          x: char.x + char.facing * 9 + (Math.random() - 0.5) * 2,
          y: char.y - headOffsetY,
          vx: windX * 0.42 + char.facing * 6 + (Math.random() - 0.5) * 8,
          vy: -16 - Math.random() * 11,
          life: maxLife,
          maxLife,
          size: 1.4,
        });
      }
    }
  }

  for (let i = runtime.smokePuffs.length - 1; i >= 0; i--) {
    const p = runtime.smokePuffs[i];
    p.x += (p.vx + windX * 0.14) * dt;
    p.y += p.vy * dt;
    p.vy *= 0.99;
    p.size = Math.min(4.2, p.size + dt * 1.4);
    p.life -= dt;
    if (p.life <= 0) {
      runtime.smokePuffs.splice(i, 1);
    }
  }

  // Update raindrops (supports dense heavy storms up to 2.5x)
  const targetDrops = Math.max(50, Math.round(preset.dropCount * rainDensityScale));
  while (runtime.raindrops.length < targetDrops) {
    runtime.raindrops.push(spawnRaindrop(true, weather, windX));
  }
  if (runtime.raindrops.length > targetDrops) {
    runtime.raindrops.length = targetDrops;
  }

  const umbrellaBearers = characters.filter(
    (c) => c.hasUmbrella && !c.insideBuilding && (c.pose === 'walking' || c.pose === 'resting')
  );

  for (let i = 0; i < runtime.raindrops.length; i++) {
    const d = runtime.raindrops[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;

    let hitY: number | null = null;

    if (d.layer === 'fg') {
      for (const bearer of umbrellaBearers) {
        const canopyRadius =
          bearer.kind === 'couple'
            ? 27
            : bearer.kind.startsWith('human') || bearer.kind === 'sleeper'
              ? 20
              : 11;
        const canopyTop =
          bearer.kind.startsWith('human') || bearer.kind === 'couple' || bearer.kind === 'sleeper'
            ? bearer.y - 46
            : bearer.y - 30;
        if (Math.abs(d.x - bearer.x) < canopyRadius && d.y >= canopyTop && d.y <= canopyTop + 9) {
          hitY = canopyTop + 1;
          break;
        }
      }
    }

    if (hitY === null && d.layer === 'fg') {
      for (const s of town.shelters) {
        const roofY = CHAR_GROUND_Y - s.height;
        if (d.y >= roofY && d.y <= roofY + 9 && isUnderShelterRoof(d.x, s)) {
          hitY = roofY;
          break;
        }
      }
    }

    if (hitY === null) {
      const targetGround =
        d.layer === 'fg'
          ? GROUND_Y + 6 + (i % 78)
          : d.layer === 'mid'
            ? GROUND_Y + 2 + (i % 34)
            : CHAR_GROUND_Y;
      if (d.y >= targetGround) {
        hitY = targetGround;
        if (d.layer !== 'bg' && Math.random() < preset.splashChance * 0.48) {
          for (const pud of town.puddles) {
            const dx = (d.x - pud.x) / pud.rx;
            const dy = (d.y - pud.y) / pud.ry;
            if (dx * dx + dy * dy <= 1) {
              if (runtime.ripples.length < 150) {
                runtime.ripples.push({
                  x: d.x,
                  y: d.y,
                  radius: 2,
                  maxRadius: 14 + Math.random() * 14,
                  alpha: 0.84,
                  speed: 22 + Math.random() * 10,
                });
              }
              break;
            }
          }
        }
      }
    }

    if (hitY !== null || d.y > LOGICAL_HEIGHT) {
      if (hitY !== null && d.layer !== 'bg' && Math.random() < preset.splashChance * 0.42) {
        if (runtime.splashes.length < 320) {
          runtime.splashes.push({
            x: d.x,
            y: hitY,
            vx: (Math.random() - 0.5) * 40,
            vy: -20 - Math.random() * 24,
            life: 0.22,
            maxLife: 0.22,
            color: Math.random() > 0.4 ? '#93C5FD' : '#E0F2FE',
          });
        }
      }
      runtime.raindrops[i] = spawnRaindrop(false, weather, windX);
    }
  }

  for (let i = runtime.ripples.length - 1; i >= 0; i--) {
    const r = runtime.ripples[i];
    r.radius += r.speed * dt;
    r.alpha = Math.max(0, 0.82 * (1 - r.radius / r.maxRadius));
    if (r.radius >= r.maxRadius) runtime.ripples.splice(i, 1);
  }

  for (let i = runtime.splashes.length - 1; i >= 0; i--) {
    const s = runtime.splashes[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 135 * dt;
    s.life -= dt;
    if (s.life <= 0) runtime.splashes.splice(i, 1);
  }

  const STREET_CHAT_PAIRS: ReadonlyArray<[string, string]> = [
    ['Heavy rain tonight...', 'Sure is!'],
    ['Heading to the café?', 'Warm coffee sounds good'],
    ['Watch that wind!', 'Holding my umbrella tight'],
    ['Nice coat for this', 'Keeps the chill out'],
    ['Did you hear thunder?', 'Storm is rolling in'],
    ['Quiet street tonight', 'Love the rain though'],
    ['Got caught without one?', 'Sprinting for shelter!'],
    ['Long shift today?', 'Ready to get home'],
    ['Careful of the puddles', 'Boots are soaked already'],
    ['Coffee smells great', 'Meet you inside?'],
  ];

  // Random social interactions & conversations
  for (let i = 0; i < characters.length; i++) {
    const a = characters[i];
    a.interactionTimer = Math.max(0, (a.interactionTimer ?? 0) - dt);
    a.interactionCooldown = Math.max(0, (a.interactionCooldown ?? 0) - dt);
    a.chatPauseTimer = Math.max(0, (a.chatPauseTimer ?? 0) - dt);
    if (a.interactionTimer <= 0) {
      a.chatText = null;
    }

    if (a.pose === 'sleeping' && a.interactionCooldown <= 0 && Math.random() < dt * 0.22) {
      a.interactionIcon = 'sleep_z';
      a.chatText = null;
      a.interactionTimer = 2.4;
      a.interactionCooldown = 7;
      continue;
    }

    if (a.insideBuilding || a.interactionCooldown > 0 || a.pose === 'sleeping' || a.pose === 'laying') continue;

    // Don't pause to chat while running from a fierce downpour or lightning panic!
    if (a.runningForShelter || (a.panicTimer ?? 0) > 0) continue;

    const aIsHuman =
      a.kind === 'human_dark' || a.kind === 'human_yellow' || a.kind === 'couple' || a.kind === 'sleeper';

    for (let j = i + 1; j < characters.length; j++) {
      const b = characters[j];
      if (
        b.insideBuilding ||
        (b.interactionCooldown ?? 0) > 0 ||
        b.pose === 'sleeping' ||
        b.pose === 'laying' ||
        b.runningForShelter ||
        (b.panicTimer ?? 0) > 0
      ) {
        continue;
      }

      const bIsHuman =
        b.kind === 'human_dark' || b.kind === 'human_yellow' || b.kind === 'couple' || b.kind === 'sleeper';

      if (Math.abs(a.x - b.x) < 44 && Math.abs(a.y - b.y) < 26) {
        if (Math.random() < 0.62) {
          const nearCoffee = town.hasCoffeeShop && Math.abs(a.x - town.coffeeShopX) < 175;
          if (aIsHuman && bIsHuman) {
            const pair = STREET_CHAT_PAIRS[Math.floor(Math.random() * STREET_CHAT_PAIRS.length)];
            a.facing = b.x >= a.x ? 1 : -1;
            b.facing = a.x >= b.x ? 1 : -1;
            if (!a.occupiedShelterId && !a.stayPut && !a.manualPoseLock) {
              a.chatPauseTimer = 3.2;
            }
            if (!b.occupiedShelterId && !b.stayPut && !b.manualPoseLock) {
              b.chatPauseTimer = 3.2;
            }
            a.interactionIcon = nearCoffee ? 'coffee' : 'chat';
            a.chatText = pair[0];
            a.interactionTimer = 3.2;
            a.interactionCooldown = 9 + Math.random() * 4;

            b.interactionIcon = 'chat';
            b.chatText = pair[1];
            b.interactionTimer = 3.2;
            b.interactionCooldown = 9 + Math.random() * 4;
          } else {
            const iconA: InteractionIcon =
              weather === 'thunderstorm' || weather === 'deluge'
                ? 'shiver'
                : a.hasUmbrella || b.hasUmbrella
                  ? 'umbrella'
                  : 'chat';
            a.interactionIcon = iconA;
            a.chatText = null;
            a.interactionTimer = 2.4;
            a.interactionCooldown = 10;
            b.interactionIcon = iconA;
            b.chatText = null;
            b.interactionTimer = 2.4;
            b.interactionCooldown = 10;
          }
          break;
        }
      }
    }
  }

  const isStorming = weather === 'heavy' || weather === 'thunderstorm' || weather === 'deluge';

  // Update characters AI, storm struggle, panic sprint, running for shelter, movement & poses
  for (const char of characters) {
    char.animTime += dt;
    char.poseTimer -= dt;
    char.panicTimer = Math.max(0, (char.panicTimer ?? 0) - dt);

    const insideRefuge = Boolean(char.insideBuilding);
    const sheltered = char.occupiedShelterId !== null;
    if (insideRefuge) {
      char.strugglingInWind = false;
      char.runningForShelter = false;
      char.panicTimer = 0;
      char.dryness = Math.min(100, char.dryness + dt * 6.8);
      char.restfulness = Math.min(100, char.restfulness + dt * 4.2);

      if (!isStorming && char.dryness >= 92 && !char.stayPut && !char.manualPoseLock && char.poseTimer <= 0) {
        char.insideBuilding = null;
        char.targetIndoorRefuge = null;
        char.pose = 'walking';
        assignAutonomousTarget(char, town, characters, weather);
      }
      continue;
    }

    if (sheltered) {
      char.strugglingInWind = false;
      char.runningForShelter = false;
      char.panicTimer = 0;
      const shelter = town.shelters.find((s) => s.id === char.occupiedShelterId);
      const leaking = shelter ? !isUnderShelterRoof(char.x, shelter) : false;
      const windBlownMist = isStorming || Math.abs(windX) >= 45;
      if (leaking && !char.hasUmbrella && !char.wearingRaincoat) {
        char.dryness = Math.max(18, char.dryness - dt * 1.8);
      } else if (windBlownMist) {
        // Heavy storms blow fine droplets & spray even inside outdoor shelters
        const rawPenalty =
          (weather === 'deluge' ? 24 : weather === 'thunderstorm' ? 17 : weather === 'heavy' ? 11 : 4) +
          (Math.abs(windX) >= 55 ? 6 : 0);
        const gearMult = char.hasUmbrella || char.wearingRaincoat ? 0.5 : 1;
        const maxDryCap = Math.max(46, (shelter?.drynessProtection ?? 90) - rawPenalty * gearMult);
        if (char.dryness > maxDryCap) {
          char.dryness = Math.max(maxDryCap, char.dryness - dt * 2.1);
        } else {
          char.dryness = Math.min(maxDryCap, char.dryness + dt * 3.6);
        }
        // Visual wind-blown mist droplets splashing near sheltered occupants
        if (Math.random() < dt * (weather === 'deluge' ? 4.8 : 2.6) && runtime.splashes.length < 320) {
          runtime.splashes.push({
            x: char.x + (Math.random() - 0.5) * 20,
            y: char.y - 6 - Math.random() * 18,
            vx: windX * 0.45 + (Math.random() - 0.5) * 18,
            vy: -12 + Math.random() * 14,
            life: 0.2,
            maxLife: 0.2,
            color: '#93C5FD',
          });
        }
      } else {
        char.dryness = Math.min(100, char.dryness + dt * 4.8);
      }
      if (char.pose === 'sleeping') {
        char.restfulness = Math.min(100, char.restfulness + dt * 5.4);
      } else if (char.pose === 'laying') {
        char.restfulness = Math.min(100, char.restfulness + dt * 3.5);
      } else {
        char.restfulness = Math.min(100, char.restfulness + dt * 1.8);
      }
    } else {
      const baseWet =
        weather === 'deluge'
          ? 6.4
          : weather === 'thunderstorm'
            ? 4.9
            : weather === 'heavy'
              ? 3.4
              : weather === 'steady'
                ? 1.8
                : 0.8;
      const gearProtection = (char.hasUmbrella ? 0.14 : 1) * (char.wearingRaincoat ? 0.28 : 1);
      if (gearProtection < 0.35) {
        char.dryness = Math.min(100, Math.max(char.dryness, 82) - dt * baseWet * gearProtection);
      } else {
        char.dryness = Math.max(8, char.dryness - dt * baseWet * gearProtection);
      }

      const windHard =
        weather === 'deluge' ||
        weather === 'thunderstorm' ||
        (weather === 'heavy' && Math.abs(windX) >= 35) ||
        Math.abs(windX) >= 65;

      char.strugglingInWind = windHard && char.pose === 'walking';

      if ((char.panicTimer ?? 0) > 0 && !char.stayPut && !char.manualPoseLock) {
        char.runningForShelter = true;
        char.chatPauseTimer = 0;
        if (char.pose !== 'walking') {
          char.pose = 'walking';
        }
        if (char.targetX === null) {
          assignAutonomousTarget(char, town, characters, weather);
        }
      }

      // Most people (not all! ~20% bravesStorm stay out) run for shelter during heavy/thunderstorm/deluge
      const shouldSeekShelterNow =
        isStorming &&
        !char.bravesStorm &&
        !char.stayPut &&
        !char.manualPoseLock &&
        (!char.hasUmbrella || weather === 'thunderstorm' || weather === 'deluge');

      if (
        shouldSeekShelterNow &&
        char.targetShelterId === null &&
        !char.targetIndoorRefuge &&
        !char.runningForShelter
      ) {
        if (Math.random() < dt * (weather === 'deluge' ? 2.4 : weather === 'thunderstorm' ? 1.6 : 0.9)) {
          char.chatPauseTimer = 0;
          char.pose = 'walking';
          assignAutonomousTarget(char, town, characters, weather);
        }
      }

      if (char.pose === 'walking') {
        char.restfulness = Math.max(12, char.restfulness - dt * (char.runningForShelter ? 2.3 : 1.4));
      }
    }

    if (char.pose === 'walking' && char.targetX !== null) {
      if ((char.chatPauseTimer ?? 0) > 0 && !char.runningForShelter && (char.panicTimer ?? 0) <= 0) {
        continue;
      }
      const diff = char.targetX - char.x;
      if (Math.abs(diff) <= 2.4) {
        char.x = char.targetX;
        char.targetX = null;
        char.runningForShelter = false;

        if (char.targetIndoorRefuge) {
          char.insideBuilding = char.targetIndoorRefuge;
          char.targetIndoorRefuge = null;
          char.pose = 'resting';
          char.poseTimer = 11 + Math.random() * 7;
          char.interactionTimer = 0;
          char.chatText = null;
        } else if (char.targetShelterId !== null && char.targetSpotIndex !== null) {
          const shelter = town.shelters.find((s) => s.id === char.targetShelterId);
          const spot = shelter?.spotOffsets[char.targetSpotIndex];
          if (shelter && spot) {
            char.occupiedShelterId = shelter.id;
            char.occupiedSpotIndex = char.targetSpotIndex;
            char.y = CHAR_GROUND_Y + spot.dy;
            char.pose = char.manualPoseLock ? char.pose : spot.preferredPose;
            char.poseTimer = 8 + Math.random() * 8;
          }
          char.targetShelterId = null;
          char.targetSpotIndex = null;
        } else if (char.stayPut) {
          if (!char.manualPoseLock) {
            char.pose = 'resting';
          }
          char.poseTimer = 9999;
        } else if (!char.manualPoseLock) {
          if (isStorming && !char.bravesStorm) {
            char.pose = 'resting';
            char.interactionIcon = 'shiver';
            char.interactionTimer = 2.8;
            char.poseTimer = 6 + Math.random() * 6;
          } else if (char.hasUmbrella && Math.random() < 0.45) {
            char.pose = 'resting';
            char.poseTimer = 3.5 + Math.random() * 3;
          } else {
            assignAutonomousTarget(char, town, characters, weather);
          }
        }
      } else {
        char.facing = diff > 0 ? 1 : -1;
        // Fighting headwind vs sprinting to shelter / lightning panic!
        const fightingHeadwind =
          (char.facing > 0 && windX < -22) || (char.facing < 0 && windX > 22);
        let speedMod = 1;
        if ((char.panicTimer ?? 0) > 0) {
          speedMod = fightingHeadwind ? 1.48 : 1.98;
        } else if (char.runningForShelter) {
          speedMod = fightingHeadwind ? 1.15 : 1.72;
        } else if (char.strugglingInWind) {
          speedMod = fightingHeadwind
            ? weather === 'deluge'
              ? 0.42
              : 0.56
            : weather === 'deluge'
              ? 0.72
              : 0.84;
        }
        char.x += char.facing * char.speed * speedMod * dt;
        if (Math.random() < dt * (char.runningForShelter ? 3.2 : 1.1) && runtime.ripples.length < 150) {
          runtime.ripples.push({
            x: char.x,
            y: GROUND_Y + 7,
            radius: 2,
            maxRadius: 11,
            alpha: 0.52,
            speed: 22,
          });
        }
      }
    } else if (!char.stayPut && !char.manualPoseLock && char.poseTimer <= 0) {
      if (char.occupiedShelterId) {
        if (isStorming && !char.bravesStorm) {
          char.pose = char.restfulness < 86 ? 'sleeping' : 'resting';
          char.poseTimer = 7;
        } else if (char.pose === 'resting' && char.restfulness < 82) {
          char.pose = 'laying';
          char.poseTimer = 6 + Math.random() * 5;
        } else if (char.pose === 'laying' && char.restfulness < 88) {
          char.pose = 'sleeping';
          char.poseTimer = 9 + Math.random() * 7;
        } else if (char.restfulness >= 88 && char.dryness >= 80 && !isStorming) {
          leaveShelter(char);
          char.pose = 'walking';
          assignAutonomousTarget(char, town, characters, weather);
        } else {
          char.poseTimer = 5;
        }
      } else {
        char.pose = 'walking';
        assignAutonomousTarget(char, town, characters, weather);
      }
    }
  }
}

export function leaveShelter(char: Character) {
  char.occupiedShelterId = null;
  char.occupiedSpotIndex = null;
  char.insideBuilding = null;
  char.targetIndoorRefuge = null;
  char.y = CHAR_GROUND_Y;
}

export function sendCharacterToShelter(
  char: Character,
  shelter: Shelter,
  characters: Character[],
  options?: { preferredPose?: CharacterPose; stayPut?: boolean; rushing?: boolean }
) {
  leaveShelter(char);
  let bestSpotIdx = shelter.spotOffsets.findIndex(
    (sp, idx) =>
      sp.allowedKinds.includes(char.kind) &&
      !characters.some(
        (c) => c.id !== char.id && c.occupiedShelterId === shelter.id && c.occupiedSpotIndex === idx
      )
  );
  if (bestSpotIdx === -1) {
    bestSpotIdx = shelter.spotOffsets.findIndex((sp) => sp.allowedKinds.includes(char.kind));
  }
  if (bestSpotIdx === -1) bestSpotIdx = 0;

  const spot = shelter.spotOffsets[bestSpotIdx];
  char.targetShelterId = shelter.id;
  char.targetSpotIndex = bestSpotIdx;
  char.targetIndoorRefuge = null;
  char.insideBuilding = null;
  char.targetX = shelter.x + spot.dx;
  char.pose = 'walking';
  char.runningForShelter = Boolean(options?.rushing);
  char.stayPut = options?.stayPut ?? char.stayPut;
  char.manualPoseLock = options?.preferredPose !== undefined;
  if (options?.preferredPose) {
    char.poseTimer = 10;
  }
}

export function assignAutonomousTarget(
  char: Character,
  town: TownConfig,
  characters: Character[],
  weather: WeatherMode = 'steady'
) {
  if (char.stayPut) return;

  const isStorming = weather === 'heavy' || weather === 'thunderstorm' || weather === 'deluge';
  const needsShelter =
    (!char.bravesStorm && isStorming && (!char.hasUmbrella || weather !== 'heavy')) ||
    (!char.hasUmbrella && !char.wearingRaincoat && char.dryness < 68) ||
    char.restfulness < 48;

  if (needsShelter) {
    const candidates = town.shelters.filter((s) =>
      s.spotOffsets.some(
        (sp, idx) =>
          sp.allowedKinds.includes(char.kind) &&
          !characters.some((c) => c.id !== char.id && c.occupiedShelterId === s.id && c.occupiedSpotIndex === idx)
      )
    );
    if (candidates.length > 0) {
      // Pick closest open street shelter to dash into!
      candidates.sort(
        (a, b) => Math.abs(a.x + a.width / 2 - char.x) - Math.abs(b.x + b.width / 2 - char.x)
      );
      const chosen = candidates[0];
      sendCharacterToShelter(char, chosen, characters, { stayPut: false, rushing: isStorming });
      return;
    }

    if (isStorming && !char.bravesStorm) {
      const isHuman =
        char.kind === 'human_dark' || char.kind === 'human_yellow' || char.kind === 'couple' || char.kind === 'sleeper';

      // Overflow people head INSIDE the Coffee Shop (or Train Station on rail maps) when street shelters are full!
      if (isHuman && town.hasCoffeeShop) {
        char.targetShelterId = null;
        char.targetSpotIndex = null;
        char.targetIndoorRefuge = 'coffee_shop';
        char.runningForShelter = true;
        char.targetX = town.coffeeShopX + 66 + (Math.random() - 0.5) * 36;
        char.poseTimer = 8;
        return;
      }
      if (isHuman && town.hasTrainStation && town.trainStationX !== undefined) {
        char.targetShelterId = null;
        char.targetSpotIndex = null;
        char.targetIndoorRefuge = 'train_station';
        char.runningForShelter = true;
        char.targetX = town.trainStationX + 95 + (Math.random() - 0.5) * 44;
        char.poseTimer = 8;
        return;
      }

      // Pets/birds take cover under the nearest awning
      const awningBuildings = town.buildings.filter((b) => b.hasAwning || b.isCoffeeShop || b.isTrainStation);
      if (awningBuildings.length > 0) {
        awningBuildings.sort(
          (a, b) => Math.abs(a.x + a.width / 2 - char.x) - Math.abs(b.x + b.width / 2 - char.x)
        );
        const targetB = awningBuildings[0];
        char.targetShelterId = null;
        char.targetSpotIndex = null;
        char.targetIndoorRefuge = null;
        char.runningForShelter = true;
        char.targetX = targetB.x + targetB.width * (0.35 + Math.random() * 0.3);
        char.poseTimer = 6 + Math.random() * 5;
        return;
      }
    }
  }

  char.runningForShelter = false;
  char.targetShelterId = null;
  char.targetSpotIndex = null;
  char.targetIndoorRefuge = null;
  if (char.isCrowdNpc) {
    char.targetX = 615 + Math.random() * 630;
  } else {
    char.targetX = 75 + Math.random() * (WORLD_WIDTH - 150);
  }
  char.poseTimer = 7 + Math.random() * 6;
}
