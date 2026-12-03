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
 * Minimal Coffee Shop Table + Rain-Dripping Glass Wall View (768x432):
 * Shows ONLY the textured oak café table with steaming coffee mug (and interactive slurp motion)
 * and the wide condensation-beaded rain-dripping glass wall looking out at the stormy town street.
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
  timeSec: number,
  slurpAnimTimer = 0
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
          : town.id === 'old_market'
            ? '#151926'
            : town.id === 'hillside_station'
              ? '#0B121F'
              : '#0A101C';
  px(ctx, 0, 110, VIEW_WIDTH, 204, backdropTint);

  // Across-the-street storefronts matching the active map
  for (let i = 0; i < 6; i++) {
    if (town.id === 'harbor_pier' && i === 3) {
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
          : town.id === 'old_market'
            ? '#231D22'
            : town.id === 'hillside_station'
              ? '#161E29'
              : '#18202D';
    const wallOdd =
      town.id === 'metro_overpass'
        ? '#1C151B'
        : town.id === 'harbor_pier'
          ? '#131D27'
          : town.id === 'old_market'
            ? '#1B1924'
            : town.id === 'hillside_station'
              ? '#111822'
              : '#141B26';

    px(ctx, bx - 1, topB - 1, bW + 2, bH + 2, '#090C11');
    px(ctx, bx, topB, bW, bH, i % 2 === 0 ? wallEven : wallOdd);
    px(ctx, bx, topB, bW, 4, '#334155');
    if (town.id === 'japan_town' || town.id === 'hillside_station') {
      px(ctx, bx - 6, topB, bW + 12, 9, '#0B0F17');
      px(ctx, bx + 4, topB - 6, bW - 8, 6, '#1E293B');
    } else {
      for (let my = topB + 14; my < 228; my += 14) {
        px(ctx, bx + 4, my, bW - 8, 1, '#101621');
      }
    }

    for (const wxOff of [18, 70]) {
      px(ctx, bx + wxOff - 1, topB + 42, 30, 36, '#090C11');
      px(ctx, bx + wxOff, topB + 43, 28, 34, i % 3 === 1 && wxOff === 70 ? '#111824' : '#D97706');
      if (!(i % 3 === 1 && wxOff === 70)) {
        px(ctx, bx + wxOff + 3, topB + 46, 22, 28, '#FBBF24');
        px(ctx, bx + wxOff + 13, topB + 43, 2, 34, '#18202D');
        px(ctx, bx + wxOff, topB + 59, 28, 2, '#18202D');
      }
    }

    px(ctx, bx + 12, 236, 94, 48, '#090C11');
    px(ctx, bx + 14, 238, 90, 44, '#451A03');
    px(ctx, bx + 17, 241, 84, 38, '#B45309');
    px(ctx, bx + 20, 244, 78, 32, '#D97706');

    px(ctx, bx + 8, 226, 102, 11, '#090C11');
    px(ctx, bx + 9, 227, 100, 9, i % 2 === 0 ? '#3B2318' : '#1E293B');
    for (let sx = bx + 14; sx < bx + 104; sx += 12) {
      px(ctx, sx, 227, 6, 9, '#0F141D');
    }
    px(ctx, bx + 24, 237, 1, 3, '#7DD3FC');
    px(ctx, bx + 78, 237, 1, 2, '#7DD3FC');
  }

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

  px(ctx, 0, 310, VIEW_WIDTH, 122, '#0D131E');
  px(ctx, 0, 310, VIEW_WIDTH, 3, '#3B4C63');
  for (let rx = 28; rx < VIEW_WIDTH; rx += 125) {
    const shimmer = Math.round(Math.sin(timeSec * 3.2 + rx) * 2);
    px(ctx, rx + shimmer, 326, 52, 4, '#D97706');
    px(ctx, rx + 8 - shimmer, 334, 36, 3, '#92400E');
    px(ctx, rx + 14 + shimmer, 342, 22, 2, '#3B82F6');
  }

  // Live outside pedestrians/characters passing by the café glass wall
  const outdoorChars = characters.filter(
    (c) =>
      !c.occupiedShelterId &&
      !c.insideBuilding &&
      c.x >= shopCamX - 40 &&
      c.x <= shopCamX + VIEW_WIDTH + 40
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

  // 2. Realistic Rain-Dripping Glass Wall with Condensation & Window Reflection
  ctx.fillStyle = flashAlpha > 0.15 ? 'rgba(186, 214, 255, 0.16)' : 'rgba(10, 18, 32, 0.22)';
  ctx.fillRect(0, 0, VIEW_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.045)';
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

  const tableY = 290;
  // Lower edge steam/cold condensation band along the glass bottom
  for (let y = tableY - 46; y < tableY; y += 2) {
    const density = (y - (tableY - 46)) / 46;
    ctx.fillStyle = `rgba(203, 213, 225, ${(density * 0.2).toFixed(2)})`;
    ctx.fillRect(0, y, VIEW_WIDTH, 2);
  }

  // Static fine mist beads clinging across the glass pane
  for (let i = 0; i < 190; i++) {
    const bx = ((i * 73 + 19) % (VIEW_WIDTH - 32)) + 16;
    const by = ((i * 41 + 29) % (tableY - 24)) + 16;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.42)' : 'rgba(148, 163, 184, 0.26)';
    ctx.fillRect(bx, by, 1, 1);
  }

  // Heavy sliding rain droplets & clear glistening trails dripping down the café glass
  const dropletHighlight =
    WEATHER_PRESETS[weather].mistOpacity > 0.12
      ? 'rgba(224, 242, 254, 0.88)'
      : 'rgba(191, 219, 254, 0.72)';

  for (const s of glassStreaks) {
    const gx = Math.round(s.x + Math.sin(timeSec * 3.1 + s.wobblePhase) * 2.2);
    const gy = Math.round(s.y);
    if (gy > tableY) continue;
    ctx.fillStyle = `rgba(186, 220, 255, ${(s.alpha * 0.5).toFixed(2)})`;
    ctx.fillRect(gx, Math.max(12, gy - s.len - 4), 1, Math.min(s.len + 4, gy - 12));
    ctx.fillStyle = dropletHighlight;
    ctx.fillRect(gx, gy, s.size, s.size + 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.fillRect(gx, gy, 1, 1);
  }

  // Clean slim dark wrought-iron & mahogany window frame mullions (no distracting clutter)
  px(ctx, 0, 0, 18, LOGICAL_HEIGHT, '#110B08');
  px(ctx, 16, 14, 2, tableY - 14, '#2E1E15');
  px(ctx, VIEW_WIDTH - 18, 0, 18, LOGICAL_HEIGHT, '#110B08');
  px(ctx, VIEW_WIDTH - 18, 14, 2, tableY - 14, '#2E1E15');
  px(ctx, 0, 0, VIEW_WIDTH, 14, '#140E0A');
  px(ctx, 254, 14, 6, tableY - 14, '#160F0B');
  px(ctx, 256, 14, 2, tableY - 14, '#36251B');
  px(ctx, 512, 14, 6, tableY - 14, '#160F0B');
  px(ctx, 514, 14, 2, tableY - 14, '#36251B');

  // 3. Textured Dark Oak Café Table & Steaming Mug (with interactive sip/slurp animation)
  px(ctx, 0, tableY, VIEW_WIDTH, LOGICAL_HEIGHT - tableY, '#23150E');
  px(ctx, 0, tableY, VIEW_WIDTH, 9, '#573620');
  px(ctx, 0, tableY, VIEW_WIDTH, 2, '#8F613F');
  px(ctx, 0, tableY + 9, VIEW_WIDTH, 2, '#140B07');
  // Subtle rainy neon/streetlamp specular sheen on the polished table wood
  ctx.fillStyle = 'rgba(251, 191, 36, 0.06)';
  ctx.fillRect(90, tableY + 12, 175, 42);
  ctx.fillRect(490, tableY + 14, 160, 38);
  for (let gx = 16; gx < VIEW_WIDTH; gx += 52) {
    px(ctx, gx, tableY + 26, 30, 2, '#190E09');
    px(ctx, gx + 18, tableY + 64, 34, 2, '#321E15');
    px(ctx, gx + 6, tableY + 102, 26, 2, '#190E09');
  }

  drawCloseupHotCoffeeMug(ctx, 384, tableY + 44, timeSec, slurpAnimTimer);
}

function drawCloseupHotCoffeeMug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number,
  slurpAnimTimer: number
) {
  // Gentle lift & tilt when slurping
  const isSlurping = slurpAnimTimer > 0;
  const slurpWave = isSlurping ? Math.sin(slurpAnimTimer * Math.PI) : 0;
  const liftY = Math.round(-slurpWave * 14);
  const mugBaseY = baseY + liftY;

  // Ceramic saucer resting steady on the oak table
  px(ctx, cx - 60, baseY + 40, 120, 8, '#D6D3D1');
  px(ctx, cx - 54, baseY + 46, 108, 5, '#A8A29E');
  px(ctx, cx - 38, baseY + 51, 76, 4, '#120C09');

  // Ceramic mug body (pixel-shaded silhouette + warm highlight left + shaded right)
  px(ctx, cx - 35, mugBaseY - 23, 70, 64, '#090C11');
  px(ctx, cx - 34, mugBaseY - 22, 68, 62, '#E7E5E4');
  px(ctx, cx - 34, mugBaseY - 22, 15, 62, '#F5F5F4');
  px(ctx, cx + 18, mugBaseY - 22, 16, 62, '#A8A29E');
  px(ctx, cx - 30, mugBaseY + 38, 60, 5, '#78716C');

  // Mug handle
  px(ctx, cx + 34, mugBaseY - 12, 20, 7, '#D6D3D1');
  px(ctx, cx + 48, mugBaseY - 10, 8, 32, '#A8A29E');
  px(ctx, cx + 34, mugBaseY + 18, 20, 7, '#A8A29E');

  // Rim & dark roast coffee surface (with liquid slurp ripple when sipping)
  px(ctx, cx - 32, mugBaseY - 27, 64, 10, '#F5F5F4');
  px(ctx, cx - 28, mugBaseY - 24, 56, 7, '#3E1F0D');
  const rippleShift = isSlurping ? Math.round(Math.sin(timeSec * 22) * 4) : 0;
  px(ctx, cx - 20 + rippleShift, mugBaseY - 23, 36, 4, '#78350F');
  px(ctx, cx - 8 - rippleShift, mugBaseY - 22, 14, 2, '#D97706');
  if (isSlurping) {
    px(ctx, cx - 16, mugBaseY - 23, 28, 1, '#FEF3C7');
  }

  // Silver spoon resting on saucer right edge
  px(ctx, cx + 22, baseY + 40, 34, 3, '#94A3B8');
  px(ctx, cx + 48, baseY + 39, 9, 4, '#CBD5E1');

  // Rising aromatic steam curls above mug (stronger & warmer curl while slurping)
  const steamCount = isSlurping ? 5 : 4;
  for (let i = 0; i < steamCount; i++) {
    const phase = (timeSec * (isSlurping ? 2.1 : 1.4) + i * 0.65) % 1;
    const baseSteamX = cx - 20 + i * 11;
    for (let step = 0; step < 28; step++) {
      const sy = mugBaseY - 32 - step * 4 - Math.floor(phase * 14);
      const sx = baseSteamX + Math.round(Math.sin(timeSec * 2.6 + step * 0.35 + i) * 5);
      const fade = Math.max(0, (isSlurping ? 0.68 : 0.55) - step * 0.019);
      ctx.fillStyle = `rgba(254, 243, 199, ${fade.toFixed(2)})`;
      ctx.fillRect(sx, sy, step < 10 ? 3 : 2, 3);
    }
  }
}
