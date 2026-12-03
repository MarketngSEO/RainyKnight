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
  GlassStreak,
  InteractionIcon,
  LightningBolt,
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
  blownUmbrellas: BlownUmbrella[];
  glassStreaks: GlassStreak[];
  leaves: FloatingLeaf[];
  smokePuffs: SmokePuff[];
  flashAlpha: number;
  thunderTimer: number;
  gustCooldown: number;
  clockMinutes: number;
}

export function createInitialRuntime(initialClockMinutes: number): SimRuntime {
  const raindrops: Raindrop[] = [];
  for (let i = 0; i < 410; i++) {
    raindrops.push(spawnRaindrop(true, 'steady', 24));
  }

  const glassStreaks: GlassStreak[] = [];
  for (let i = 0; i < 80; i++) {
    glassStreaks.push({
      x: 28 + Math.random() * (VIEW_WIDTH - 56),
      y: 28 + Math.random() * 288,
      vy: 20 + Math.random() * 38,
      len: 6 + Math.floor(Math.random() * 14),
      wobblePhase: Math.random() * 6.28,
      alpha: 0.45 + Math.random() * 0.42,
      size: i % 3 === 0 ? 2 : 1,
    });
  }

  const leaves: FloatingLeaf[] = [];
  for (let i = 0; i < 16; i++) {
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
    blownUmbrellas: [],
    glassStreaks,
    leaves,
    smokePuffs: [],
    flashAlpha: 0,
    thunderTimer: 3.5,
    gustCooldown: 4.5,
    clockMinutes: initialClockMinutes,
  };
}

function spawnRaindrop(randomY: boolean, weather: WeatherMode, windX: number): Raindrop {
  const preset = WEATHER_PRESETS[weather];
  const isFg = Math.random() > 0.36;
  return {
    x: Math.random() * (WORLD_WIDTH + 220) - 110,
    y: randomY ? Math.random() * LOGICAL_HEIGHT : -18 - Math.random() * 55,
    vx: windX * preset.windMultiplier * (isFg ? 1 : 0.72),
    vy: preset.fallSpeed * (isFg ? 0.95 + Math.random() * 0.2 : 0.72 + Math.random() * 0.15),
    length: isFg ? 11 + Math.random() * 10 : 7 + Math.random() * 6,
    alpha: isFg ? 0.54 + Math.random() * 0.28 : 0.35 + Math.random() * 0.2,
    layer: isFg ? 'fg' : 'bg',
  };
}

export function triggerLightningStrike(
  runtime: SimRuntime,
  camX: number,
  onThunder?: (distanceFactor: number) => void
) {
  const startX = camX * 0.3 + 90 + Math.random() * 580;
  let cx = startX;
  let cy = 0;
  const segments: LightningBolt['segments'] = [];
  const targetY = 150 + Math.random() * 65;

  while (cy < targetY) {
    const nx = cx + (Math.random() - 0.5) * 36;
    const ny = cy + 18 + Math.random() * 20;
    segments.push({ x1: cx, y1: cy, x2: nx, y2: ny });
    if (Math.random() < 0.38) {
      segments.push({
        x1: nx,
        y1: ny,
        x2: nx + (Math.random() - 0.5) * 40,
        y2: ny + 20 + Math.random() * 20,
      });
    }
    cx = nx;
    cy = ny;
  }

  runtime.bolts.push({ segments, life: 0.24, maxLife: 0.24 });
  runtime.flashAlpha = 0.96;
  onThunder?.(0.75 + Math.random() * 0.25);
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
  for (let i = 0; i < 5; i++) {
    runtime.splashes.push({
      x: worldX,
      y: worldY,
      vx: (Math.random() - 0.5) * 36,
      vy: -24 - Math.random() * 28,
      life: 0.28,
      maxLife: 0.28,
      color: '#93C5FD',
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
  onThunderStrike?: (distanceFactor: number) => void
) {
  const preset = WEATHER_PRESETS[weather];
  runtime.clockMinutes = (runtime.clockMinutes + dt * 0.4) % 1440;

  runtime.flashAlpha = Math.max(0, runtime.flashAlpha - dt * 3.8);
  for (let i = runtime.bolts.length - 1; i >= 0; i--) {
    runtime.bolts[i].life -= dt;
    if (runtime.bolts[i].life <= 0) {
      runtime.bolts.splice(i, 1);
    }
  }

  if (weather === 'thunderstorm') {
    runtime.thunderTimer -= dt;
    if (runtime.thunderTimer <= 0) {
      triggerLightningStrike(runtime, camX, onThunderStrike);
      runtime.thunderTimer = 4.2 + Math.random() * 6.5;
    }
  }

  // Heavy thunderstorm wind gust blows some umbrellas away & stops casual walkers
  const strongStormWind = weather === 'thunderstorm' || (weather === 'heavy' && Math.abs(windX) >= 40);
  if (strongStormWind) {
    runtime.gustCooldown -= dt;
    if (runtime.gustCooldown <= 0) {
      runtime.gustCooldown = weather === 'thunderstorm' ? 4.5 + Math.random() * 5 : 8 + Math.random() * 6;
      const openUmbrellaTargets = characters.filter(
        (c) =>
          c.hasUmbrella &&
          !c.occupiedShelterId &&
          (c.pose === 'walking' || c.pose === 'resting') &&
          (c.kind === 'human_dark' || c.kind === 'human_yellow' || c.kind === 'couple')
      );
      if (openUmbrellaTargets.length > 0) {
        const victim = openUmbrellaTargets[Math.floor(Math.random() * openUmbrellaTargets.length)];
        victim.hasUmbrella = false;
        victim.interactionIcon = 'shiver';
        victim.interactionTimer = 2.6;
        const dir = windX >= 0 ? 1 : -1;
        runtime.blownUmbrellas.push({
          x: victim.x,
          y: victim.y - 38,
          vx: dir * (95 + Math.abs(windX) * 1.8),
          vy: -42 - Math.random() * 24,
          angle: 0,
          spin: dir * (5 + Math.random() * 4),
          palette: victim.wearingRaincoat || victim.kind === 'couple' ? 'amber' : 'slate',
          life: 4.5,
        });
        if (!victim.stayPut) {
          assignAutonomousTarget(victim, town, characters, weather);
        }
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
      u.vy = -Math.abs(u.vy) * 0.42;
      u.vx *= 0.85;
    }
    u.life -= dt;
    if (u.life <= 0 || u.x < -60 || u.x > WORLD_WIDTH + 60) {
      runtime.blownUmbrellas.splice(i, 1);
    }
  }

  // Update glass window rain streaks for inside coffee shop & apartment window views
  for (const s of runtime.glassStreaks) {
    s.y += s.vy * (weather === 'thunderstorm' ? 1.55 : weather === 'heavy' ? 1.25 : 0.88) * dt;
    s.x += (windX * 0.18 + Math.sin(s.wobblePhase + s.y * 0.08) * 3) * dt;
    if (s.y > 316) {
      s.y = 26 + Math.random() * 34;
      s.x = 28 + Math.random() * (VIEW_WIDTH - 56);
    }
  }

  // Update wind-blown leaves
  for (const l of runtime.leaves) {
    l.x += (l.vx + windX * 1.15) * dt;
    l.y += (l.vy + Math.sin(l.phase) * 11) * dt;
    l.phase += dt * 4;
    if (l.y > CHAR_GROUND_Y + 38 || l.x < -45 || l.x > WORLD_WIDTH + 45) {
      l.x = windX >= 0 ? Math.random() * (WORLD_WIDTH * 0.7) : 250 + Math.random() * WORLD_WIDTH;
      l.y = 60 + Math.random() * 90;
    }
  }

  // Spawn and animate cigarette smoke puffs
  for (const char of characters) {
    if (
      char.isSmoking &&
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

  // Update raindrops
  const targetDrops = Math.max(40, Math.round(preset.dropCount * rainDensityScale));
  while (runtime.raindrops.length < targetDrops) {
    runtime.raindrops.push(spawnRaindrop(true, weather, windX));
  }
  if (runtime.raindrops.length > targetDrops) {
    runtime.raindrops.length = targetDrops;
  }

  const umbrellaBearers = characters.filter(
    (c) => c.hasUmbrella && (c.pose === 'walking' || c.pose === 'resting')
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
      const targetGround = d.layer === 'fg' ? GROUND_Y + 6 + (i % 75) : CHAR_GROUND_Y;
      if (d.y >= targetGround) {
        hitY = targetGround;
        if (d.layer === 'fg' && Math.random() < preset.splashChance * 0.38) {
          for (const pud of town.puddles) {
            const dx = (d.x - pud.x) / pud.rx;
            const dy = (d.y - pud.y) / pud.ry;
            if (dx * dx + dy * dy <= 1) {
              if (runtime.ripples.length < 80) {
                runtime.ripples.push({
                  x: d.x,
                  y: d.y,
                  radius: 2,
                  maxRadius: 13 + Math.random() * 12,
                  alpha: 0.78,
                  speed: 20 + Math.random() * 8,
                });
              }
              break;
            }
          }
        }
      }
    }

    if (hitY !== null || d.y > LOGICAL_HEIGHT) {
      if (hitY !== null && d.layer === 'fg' && Math.random() < preset.splashChance * 0.3) {
        if (runtime.splashes.length < 125) {
          runtime.splashes.push({
            x: d.x,
            y: hitY,
            vx: (Math.random() - 0.5) * 32,
            vy: -18 - Math.random() * 20,
            life: 0.2,
            maxLife: 0.2,
            color: '#93C5FD',
          });
        }
      }
      runtime.raindrops[i] = spawnRaindrop(false, weather, windX);
    }
  }

  for (let i = runtime.ripples.length - 1; i >= 0; i--) {
    const r = runtime.ripples[i];
    r.radius += r.speed * dt;
    r.alpha = Math.max(0, 0.78 * (1 - r.radius / r.maxRadius));
    if (r.radius >= r.maxRadius) runtime.ripples.splice(i, 1);
  }

  for (let i = runtime.splashes.length - 1; i >= 0; i--) {
    const s = runtime.splashes[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 125 * dt;
    s.life -= dt;
    if (s.life <= 0) runtime.splashes.splice(i, 1);
  }

  // Random social interactions when characters pass close to one another
  for (let i = 0; i < characters.length; i++) {
    const a = characters[i];
    a.interactionTimer = Math.max(0, (a.interactionTimer ?? 0) - dt);
    a.interactionCooldown = Math.max(0, (a.interactionCooldown ?? 0) - dt);

    if (a.pose === 'sleeping' && a.interactionCooldown <= 0 && Math.random() < dt * 0.22) {
      a.interactionIcon = 'sleep_z';
      a.interactionTimer = 2.4;
      a.interactionCooldown = 7;
      continue;
    }

    if (a.interactionCooldown > 0) continue;

    for (let j = i + 1; j < characters.length; j++) {
      const b = characters[j];
      if ((b.interactionCooldown ?? 0) > 0) continue;
      if (Math.abs(a.x - b.x) < 32 && Math.abs(a.y - b.y) < 26) {
        if (Math.random() < 0.35) {
          const nearCoffee = Math.abs(a.x - town.coffeeShopX) < 165;
          const iconA: InteractionIcon = nearCoffee
            ? 'coffee'
            : weather === 'thunderstorm'
              ? 'shiver'
              : a.hasUmbrella || b.hasUmbrella
                ? 'umbrella'
                : 'chat';
          a.interactionIcon = iconA;
          a.interactionTimer = 2.6;
          a.interactionCooldown = 11;
          b.interactionIcon = iconA === 'coffee' ? 'chat' : iconA;
          b.interactionTimer = 2.6;
          b.interactionCooldown = 11;
          break;
        }
      }
    }
  }

  // Update characters AI, storm struggle, movement & poses
  for (const char of characters) {
    char.animTime += dt;
    char.poseTimer -= dt;

    const sheltered = char.occupiedShelterId !== null;
    if (sheltered) {
      char.strugglingInWind = false;
      const shelter = town.shelters.find((s) => s.id === char.occupiedShelterId);
      const leaking = shelter ? !isUnderShelterRoof(char.x, shelter) : false;
      if (leaking && !char.hasUmbrella && !char.wearingRaincoat) {
        char.dryness = Math.max(18, char.dryness - dt * 1.4);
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
        weather === 'thunderstorm' ? 4.4 : weather === 'heavy' ? 3.1 : weather === 'steady' ? 1.8 : 0.8;
      const gearProtection = (char.hasUmbrella ? 0.12 : 1) * (char.wearingRaincoat ? 0.28 : 1);
      if (gearProtection < 0.35) {
        char.dryness = Math.min(100, Math.max(char.dryness, 84) - dt * baseWet * gearProtection);
      } else {
        char.dryness = Math.max(10, char.dryness - dt * baseWet * gearProtection);
      }

      const cannotWalkCasually =
        weather === 'thunderstorm' && !char.hasUmbrella && !char.wearingRaincoat && !char.stayPut;
      char.strugglingInWind = weather === 'thunderstorm' && char.pose === 'walking';

      if (cannotWalkCasually && char.targetShelterId === null && Math.random() < dt * 0.45) {
        assignAutonomousTarget(char, town, characters, weather);
      }

      if (char.pose === 'walking') {
        char.restfulness = Math.max(12, char.restfulness - dt * 1.4);
      }
    }

    if (char.pose === 'walking' && char.targetX !== null) {
      const diff = char.targetX - char.x;
      if (Math.abs(diff) <= 2.2) {
        char.x = char.targetX;
        char.targetX = null;

        if (char.targetShelterId !== null && char.targetSpotIndex !== null) {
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
          if (weather === 'thunderstorm' && !char.hasUmbrella && !char.wearingRaincoat) {
            char.pose = 'resting';
            char.interactionIcon = 'shiver';
            char.interactionTimer = 2.5;
            char.poseTimer = 4 + Math.random() * 4;
          } else if (char.hasUmbrella && Math.random() < 0.45) {
            char.pose = 'resting';
            char.poseTimer = 3.5 + Math.random() * 3;
          } else {
            assignAutonomousTarget(char, town, characters, weather);
          }
        }
      } else {
        char.facing = diff > 0 ? 1 : -1;
        const speedMod = char.strugglingInWind ? 0.72 : 1;
        char.x += char.facing * char.speed * speedMod * dt;
        if (Math.random() < dt * 1.1 && runtime.ripples.length < 80) {
          runtime.ripples.push({
            x: char.x,
            y: GROUND_Y + 7,
            radius: 2,
            maxRadius: 10,
            alpha: 0.45,
            speed: 20,
          });
        }
      }
    } else if (!char.stayPut && !char.manualPoseLock && char.poseTimer <= 0) {
      if (char.occupiedShelterId) {
        if (weather === 'thunderstorm' && !char.hasUmbrella) {
          char.pose = char.restfulness < 86 ? 'sleeping' : 'resting';
          char.poseTimer = 7;
        } else if (char.pose === 'resting' && char.restfulness < 82) {
          char.pose = 'laying';
          char.poseTimer = 6 + Math.random() * 5;
        } else if (char.pose === 'laying' && char.restfulness < 88) {
          char.pose = 'sleeping';
          char.poseTimer = 9 + Math.random() * 7;
        } else if (char.restfulness >= 88 && char.dryness >= 80) {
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
  char.y = CHAR_GROUND_Y;
}

export function sendCharacterToShelter(
  char: Character,
  shelter: Shelter,
  characters: Character[],
  options?: { preferredPose?: CharacterPose; stayPut?: boolean }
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
  char.targetX = shelter.x + spot.dx;
  char.pose = 'walking';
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

  const needsShelter =
    (!char.hasUmbrella && !char.wearingRaincoat && (char.dryness < 68 || weather === 'thunderstorm')) ||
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
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      sendCharacterToShelter(char, chosen, characters, { stayPut: false });
      return;
    }
  }

  // Crowd NPCs prefer the lively Coffee Shop plaza (615..1245); strays/quiet wanderers explore all street
  char.targetShelterId = null;
  char.targetSpotIndex = null;
  if (char.isCrowdNpc) {
    char.targetX = 615 + Math.random() * 630;
  } else {
    char.targetX = 75 + Math.random() * (WORLD_WIDTH - 150);
  }
  char.poseTimer = 7 + Math.random() * 6;
}
