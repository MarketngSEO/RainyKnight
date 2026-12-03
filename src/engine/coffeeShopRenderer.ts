import { LOGICAL_HEIGHT, TownConfig, VIEW_WIDTH, WEATHER_PRESETS } from '../data/townData';
import type {
  BlownUmbrella,
  Character,
  FlyingDebris,
  GlassStreak,
  LightningBolt,
  LightningImpact,
  Raindrop,
  SmokePuff,
  WeatherMode,
} from '../types/simulator';
import {
  drawBlownUmbrellas,
  drawCharacter,
  drawFlyingDebris,
  drawLightningImpacts,
  drawRainAndSplashes,
  drawSkyAndDistantSkyline,
  drawSmokePuffs,
} from './pixelSprites';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Dedicated Coffee Shop Hot Mug View (768x432):
 * Steaming ceramic coffee mug resting on a warm oak window sill while rain streaks
 * down the condensation-misted café glass wall overlooking the live stormy town street.
 */
export function renderCoffeeShopInterior(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  characters: Character[],
  raindrops: Raindrop[],
  blownUmbrellas: BlownUmbrella[],
  flyingDebris: FlyingDebris[],
  lightningImpacts: LightningImpact[],
  smokePuffs: SmokePuff[],
  glassStreaks: GlassStreak[],
  bolts: LightningBolt[],
  flashAlpha: number,
  windX: number,
  weather: WeatherMode,
  timeSec: number
) {
  const shopCamX = Math.max(0, town.coffeeShopX - VIEW_WIDTH / 2 + 90);

  // 1. Live rainy street & town-specific sky/skyline outside the café glass
  drawSkyAndDistantSkyline(ctx, town, shopCamX, timeSec, flashAlpha, bolts, -28);

  const backdropTint =
    town.id === 'junky_town'
      ? '#101622'
      : town.id === 'harbor_pier'
        ? '#0E1924'
        : town.id === 'metro_overpass'
          ? '#12151E'
          : '#0A101C';
  px(ctx, 0, 110, VIEW_WIDTH, 204, backdropTint);

  // Storefronts across the street matching the current map aesthetic
  for (let i = 0; i < 6; i++) {
    if (town.id === 'harbor_pier' && i === 3) {
      // Break in harbor warehouses showing misty harbor water & dock crane outside
      px(ctx, 18 + i * 126, 250, 118, 62, '#0A1420');
      px(ctx, 28 + i * 126, 266, 34, 2, '#2D4B66');
      px(ctx, 76 + i * 126, 274, 24, 2, '#FBBF24');
      continue;
    }
    const bx = 18 + i * 126;
    const topB = 82 + ((i * 29) % 34);
    const bW = 118;
    const bH = 230 - (topB - 82);
    const wallEven =
      town.id === 'metro_overpass'
        ? '#261816'
        : town.id === 'harbor_pier'
          ? '#182430'
          : '#18202D';
    const wallOdd =
      town.id === 'metro_overpass'
        ? '#1C151B'
        : town.id === 'harbor_pier'
          ? '#131D27'
          : '#141B26';

    px(ctx, bx - 1, topB - 1, bW + 2, bH + 2, '#090C11');
    px(ctx, bx, topB, bW, bH, i % 2 === 0 ? wallEven : wallOdd);
    px(ctx, bx, topB, bW, 4, '#334155');
    if (town.id === 'japan_town') {
      px(ctx, bx - 6, topB, bW + 12, 9, '#0B0F17');
      px(ctx, bx + 4, topB - 6, bW - 8, 6, '#1E293B');
    } else {
      for (let my = topB + 14; my < 228; my += 14) {
        px(ctx, bx + 4, my, bW - 8, 1, '#101621');
      }
    }

    // Upstairs warm curtained windows
    for (const wxOff of [18, 70]) {
      px(ctx, bx + wxOff - 1, topB + 42, 30, 36, '#090C11');
      px(ctx, bx + wxOff, topB + 43, 28, 34, i % 3 === 1 && wxOff === 70 ? '#111824' : '#D97706');
      if (!(i % 3 === 1 && wxOff === 70)) {
        px(ctx, bx + wxOff + 3, topB + 46, 22, 28, '#FBBF24');
        px(ctx, bx + wxOff + 13, topB + 43, 2, 34, '#18202D');
        px(ctx, bx + wxOff, topB + 59, 28, 2, '#18202D');
      }
    }

    // Ground storefronts with striped awnings & glowing glass
    px(ctx, bx + 12, 236, 94, 48, '#090C11');
    px(ctx, bx + 14, 238, 90, 44, '#451A03');
    px(ctx, bx + 17, 241, 84, 38, '#D97706');
    px(ctx, bx + 20, 244, 78, 32, '#F59E0B');

    px(ctx, bx + 8, 226, 102, 11, '#090C11');
    px(ctx, bx + 9, 227, 100, 9, i % 2 === 0 ? '#3B2318' : '#1E293B');
    for (let sx = bx + 14; sx < bx + 104; sx += 12) {
      px(ctx, sx, 227, 6, 9, '#0F141D');
    }
    px(ctx, bx + 24, 237, 1, 3, '#7DD3FC');
    px(ctx, bx + 78, 237, 1, 2, '#7DD3FC');
  }

  // Wet streetlamp halos outside
  for (const lx of [140, 410, 650]) {
    px(ctx, lx - 1, 158, 6, 154, '#090C11');
    px(ctx, lx, 160, 4, 152, '#161E2B');
    px(ctx, lx - 5, 154, 14, 10, '#090C11');
    px(ctx, lx - 4, 156, 12, 8, '#FBBF24');
    ctx.fillStyle = 'rgba(251, 191, 36, 0.1)';
    ctx.beginPath();
    ctx.moveTo(lx + 2, 164);
    ctx.lineTo(lx - 48, 332);
    ctx.lineTo(lx + 52, 332);
    ctx.closePath();
    ctx.fill();
  }

  // Wet cobblestone/asphalt street & bright puddle reflections outside glass
  px(ctx, 0, 310, VIEW_WIDTH, 122, '#0D131E');
  px(ctx, 0, 310, VIEW_WIDTH, 3, '#3B4C63');
  for (let rx = 28; rx < VIEW_WIDTH; rx += 125) {
    const shimmer = Math.round(Math.sin(timeSec * 3.2 + rx) * 2);
    px(ctx, rx + shimmer, 326, 52, 4, '#D97706');
    px(ctx, rx + 8 - shimmer, 334, 36, 3, '#92400E');
    px(ctx, rx + 14 + shimmer, 342, 22, 2, '#3B82F6');
  }

  // Live outside town characters passing by the café glass wall!
  const outdoorChars = characters.filter(
    (c) => !c.occupiedShelterId && c.x >= shopCamX - 40 && c.x <= shopCamX + VIEW_WIDTH + 40
  );
  for (const c of outdoorChars) {
    const clone: Character = { ...c, y: 318 };
    drawCharacter(ctx, clone, shopCamX, false);
  }
  drawSmokePuffs(ctx, smokePuffs, shopCamX);
  drawBlownUmbrellas(ctx, blownUmbrellas, shopCamX);
  drawFlyingDebris(ctx, flyingDebris, shopCamX);
  drawLightningImpacts(ctx, lightningImpacts, shopCamX);
  drawRainAndSplashes(ctx, raindrops, [], shopCamX, windX, weather, flashAlpha);

  // 2. Realistic Wet Glass Wall Layer: storm haze, specular diagonal sheen, lamp ghost glow, condensation mist
  ctx.fillStyle = flashAlpha > 0.15 ? 'rgba(186, 214, 255, 0.16)' : 'rgba(12, 20, 36, 0.2)';
  ctx.fillRect(0, 0, VIEW_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.04)';
  ctx.beginPath();
  ctx.moveTo(86, 0);
  ctx.lineTo(185, 0);
  ctx.lineTo(65, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(460, 0);
  ctx.lineTo(525, 0);
  ctx.lineTo(395, 320);
  ctx.lineTo(335, 320);
  ctx.closePath();
  ctx.fill();

  for (const gx of [126, 384, 642]) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.09)';
    ctx.fillRect(gx - 8, 62, 16, 12);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.045)';
    ctx.fillRect(gx - 20, 56, 40, 26);
  }

  const sillY = 286;
  for (let y = sillY - 38; y < sillY; y += 2) {
    const density = (y - (sillY - 38)) / 38;
    ctx.fillStyle = `rgba(203, 213, 225, ${(density * 0.18).toFixed(2)})`;
    ctx.fillRect(0, y, VIEW_WIDTH, 2);
  }

  // Fine static micro-beads clinging all over the cold glass
  for (let i = 0; i < 140; i++) {
    const bx = ((i * 73 + 19) % (VIEW_WIDTH - 40)) + 20;
    const by = ((i * 41 + 29) % (sillY - 34)) + 26;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.36)' : 'rgba(148, 163, 184, 0.24)';
    ctx.fillRect(bx, by, 1, 1);
  }

  // Dynamic heavy rain droplets & glistening clear wet rivulets sliding down the glass
  const dropletHighlight =
    WEATHER_PRESETS[weather].mistOpacity > 0.12
      ? 'rgba(224, 242, 254, 0.82)'
      : 'rgba(191, 219, 254, 0.66)';

  for (const s of glassStreaks) {
    const gx = Math.round(s.x + Math.sin(timeSec * 3.1 + s.wobblePhase) * 2);
    const gy = Math.round(s.y);
    if (gy > sillY) continue;
    ctx.fillStyle = `rgba(186, 220, 255, ${(s.alpha * 0.44).toFixed(2)})`;
    ctx.fillRect(gx, Math.max(24, gy - s.len), 1, Math.min(s.len, gy - 24));
    ctx.fillStyle = dropletHighlight;
    ctx.fillRect(gx, gy, s.size, s.size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(gx, gy, 1, 1);
  }

  // 3. Timber Window Mullions, Hanging Plants & Warm Pendant Lamps
  px(ctx, 0, 0, 24, LOGICAL_HEIGHT, '#120C09');
  px(ctx, 22, 24, 2, sillY - 24, '#2E1E15');
  px(ctx, VIEW_WIDTH - 24, 0, 24, LOGICAL_HEIGHT, '#120C09');
  px(ctx, VIEW_WIDTH - 24, 24, 2, sillY - 24, '#2E1E15');
  px(ctx, 0, 0, VIEW_WIDTH, 24, '#18100B');
  px(ctx, 252, 24, 8, sillY - 24, '#1C130E');
  px(ctx, 254, 24, 2, sillY - 24, '#36251B');
  px(ctx, 512, 24, 8, sillY - 24, '#1C130E');
  px(ctx, 514, 24, 2, sillY - 24, '#36251B');
  px(ctx, 24, 78, VIEW_WIDTH - 48, 5, '#1C130E');

  // Hanging trailing pothos plant by upper left mullion
  px(ctx, 198, 24, 1, 18, '#3F281A');
  px(ctx, 190, 42, 16, 10, '#78350F');
  px(ctx, 186, 48, 8, 18, '#15803D');
  px(ctx, 200, 46, 8, 22, '#166534');
  px(ctx, 193, 52, 6, 26, '#14532D');

  // Hanging warm Edison pendant lamps
  for (const lx of [126, 384, 642]) {
    px(ctx, lx, 24, 2, 30, '#291B12');
    px(ctx, lx - 7, 54, 16, 7, '#090C11');
    px(ctx, lx - 6, 55, 14, 5, '#451A03');
    px(ctx, lx - 3, 61, 8, 6, '#FDE047');
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(lx - 42, 67, 84, 98);
  }

  // 4. Warm Oak Window Sill & Large Steaming Hot Coffee Mug Close-Up
  px(ctx, 0, sillY, VIEW_WIDTH, LOGICAL_HEIGHT - sillY, '#261710');
  px(ctx, 0, sillY, VIEW_WIDTH, 8, '#5C3A21');
  px(ctx, 0, sillY, VIEW_WIDTH, 2, '#8C5E3B');
  for (let gx = 20; gx < VIEW_WIDTH; gx += 46) {
    px(ctx, gx, sillY + 24, 28, 2, '#1D110C');
    px(ctx, gx + 14, sillY + 60, 32, 2, '#332016');
  }

  drawCloseupHotCoffeeMug(ctx, 384, sillY + 42, timeSec);
}

function drawCloseupHotCoffeeMug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number
) {
  px(ctx, cx - 58, baseY + 40, 116, 8, '#D6D3D1');
  px(ctx, cx - 52, baseY + 46, 104, 5, '#A8A29E');
  px(ctx, cx - 36, baseY + 51, 72, 4, '#140E0B');

  px(ctx, cx - 35, baseY - 23, 70, 64, '#090C11');
  px(ctx, cx - 34, baseY - 22, 68, 62, '#E7E5E4');
  px(ctx, cx - 34, baseY - 22, 14, 62, '#F5F5F4');
  px(ctx, cx + 18, baseY - 22, 16, 62, '#A8A29E');
  px(ctx, cx - 30, baseY + 38, 60, 5, '#78716C');

  px(ctx, cx + 34, baseY - 12, 20, 7, '#D6D3D1');
  px(ctx, cx + 48, baseY - 10, 8, 32, '#A8A29E');
  px(ctx, cx + 34, baseY + 18, 20, 7, '#A8A29E');

  px(ctx, cx - 32, baseY - 27, 64, 10, '#F5F5F4');
  px(ctx, cx - 28, baseY - 24, 56, 7, '#3E1F0D');
  px(ctx, cx - 20, baseY - 23, 36, 4, '#78350F');
  px(ctx, cx - 8, baseY - 22, 14, 2, '#D97706');

  px(ctx, cx + 22, baseY + 40, 32, 3, '#92400E');
  px(ctx, cx + 48, baseY + 39, 8, 4, '#B45309');

  for (let i = 0; i < 4; i++) {
    const phase = (timeSec * 1.4 + i * 0.7) % 1;
    const baseSteamX = cx - 18 + i * 12;
    for (let step = 0; step < 26; step++) {
      const sy = baseY - 32 - step * 4 - Math.floor(phase * 14);
      const sx = baseSteamX + Math.round(Math.sin(timeSec * 2.5 + step * 0.35 + i) * 5);
      const fade = Math.max(0, 0.55 - step * 0.02);
      ctx.fillStyle = `rgba(254, 243, 199, ${fade.toFixed(2)})`;
      ctx.fillRect(sx, sy, step < 10 ? 3 : 2, 3);
    }
  }
}
