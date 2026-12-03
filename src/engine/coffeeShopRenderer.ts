import { LOGICAL_HEIGHT, TownConfig, VIEW_WIDTH, WEATHER_PRESETS } from '../data/townData';
import type {
  BlownUmbrella,
  Character,
  CoffeeShopCameraMode,
  GlassStreak,
  LightningBolt,
  Raindrop,
  WeatherMode,
} from '../types/simulator';
import {
  drawBlownUmbrellas,
  drawCharacter,
  drawRainAndSplashes,
  drawSkyAndDistantSkyline,
} from './pixelSprites';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Ultra-detailed Coffee Shop Glass Wall View + Hot Coffee Mug Close-Up View (768x432).
 * Features multi-layered rain-streaked glass, condensation mist, interior lamp ghost reflections,
 * live outdoor town characters passing by, and a steaming ceramic coffee mug.
 */
export function renderCoffeeShopInterior(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  characters: Character[],
  raindrops: Raindrop[],
  blownUmbrellas: BlownUmbrella[],
  glassStreaks: GlassStreak[],
  bolts: LightningBolt[],
  flashAlpha: number,
  windX: number,
  weather: WeatherMode,
  timeSec: number,
  cameraMode: CoffeeShopCameraMode
) {
  const shopCamX = Math.max(0, town.coffeeShopX - VIEW_WIDTH / 2 + 90);

  // 1. Live rainy street outside the massive glass wall
  drawSkyAndDistantSkyline(ctx, town, shopCamX, timeSec, flashAlpha, bolts, -28);

  // Detailed storefronts & buildings across the street
  px(ctx, 0, 110, VIEW_WIDTH, 202, town.id === 'junky_town' ? '#121926' : '#0C1320');
  for (let bx = 22; bx < VIEW_WIDTH; bx += 126) {
    const topB = 88 + ((bx * 3) % 36);
    px(ctx, bx, topB, 114, 224 - (topB - 88), '#151D2B');
    if (town.id === 'japan_town') {
      px(ctx, bx - 6, topB, 126, 9, '#0C111B');
      px(ctx, bx + 4, topB - 6, 106, 6, '#1B2538');
    }
    // Warm amber upstairs windows
    px(ctx, bx + 20, topB + 46, 26, 32, '#D97706');
    px(ctx, bx + 23, topB + 49, 20, 26, '#FBBF24');
    px(ctx, bx + 68, topB + 46, 26, 32, '#92400E');
    px(ctx, bx + 71, topB + 49, 20, 26, '#F59E0B');
    // Glowing ground shopfronts across the street
    px(ctx, bx + 16, 240, 82, 42, '#451A03');
    px(ctx, bx + 19, 243, 76, 36, '#D97706');
    px(ctx, bx + 22, 246, 70, 30, '#F59E0B');
  }

  // Wet streetlamp halos outside
  for (const lx of [140, 410, 650]) {
    px(ctx, lx, 160, 4, 152, '#0F1520');
    px(ctx, lx - 4, 156, 12, 8, '#FBBF24');
    ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
    ctx.beginPath();
    ctx.moveTo(lx + 2, 164);
    ctx.lineTo(lx - 44, 330);
    ctx.lineTo(lx + 48, 330);
    ctx.closePath();
    ctx.fill();
  }

  // Wet cobblestone/asphalt street & warm puddle reflections outside glass
  px(ctx, 0, 310, VIEW_WIDTH, 122, '#0F1622');
  px(ctx, 0, 310, VIEW_WIDTH, 3, '#334155');
  for (let rx = 32; rx < VIEW_WIDTH; rx += 135) {
    const shimmer = Math.round(Math.sin(timeSec * 3.2 + rx) * 2);
    px(ctx, rx + shimmer, 330, 46, 4, '#D97706');
    px(ctx, rx + 8 - shimmer, 338, 32, 3, '#92400E');
  }

  // Live outside town characters passing by the café glass wall!
  const outdoorChars = characters.filter(
    (c) => !c.occupiedShelterId && c.x >= shopCamX - 40 && c.x <= shopCamX + VIEW_WIDTH + 40
  );
  for (const c of outdoorChars) {
    const clone: Character = { ...c, y: 318 };
    drawCharacter(ctx, clone, shopCamX, false);
  }
  drawBlownUmbrellas(ctx, blownUmbrellas, shopCamX);

  drawRainAndSplashes(ctx, raindrops, [], shopCamX, windX, weather, flashAlpha);

  // 2. Realistic Glass Pane Layer: subtle cool reflection, diagonal glass sheen, & condensation mist
  ctx.fillStyle = flashAlpha > 0.15 ? 'rgba(186, 214, 255, 0.16)' : 'rgba(14, 24, 42, 0.22)';
  ctx.fillRect(0, 0, VIEW_WIDTH, LOGICAL_HEIGHT);

  // Diagonal soft specular glass reflection bands
  ctx.fillStyle = 'rgba(226, 232, 240, 0.035)';
  ctx.beginPath();
  ctx.moveTo(90, 0);
  ctx.lineTo(185, 0);
  ctx.lineTo(65, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(460, 0);
  ctx.lineTo(520, 0);
  ctx.lineTo(395, 320);
  ctx.lineTo(335, 320);
  ctx.closePath();
  ctx.fill();

  // Warm ghost reflections of interior Edison lamps mirrored on the glass pane!
  for (const gx of [126, 384, 642]) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
    ctx.fillRect(gx - 8, 62, 16, 12);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.04)';
    ctx.fillRect(gx - 18, 56, 36, 24);
  }

  // Pixel-dithered condensation fog along cold window mullions and bottom glass sill
  const sillY = cameraMode === 'mug_closeup' ? 286 : 316;
  for (let y = sillY - 36; y < sillY; y += 2) {
    const density = (y - (sillY - 36)) / 36;
    ctx.fillStyle = `rgba(203, 213, 225, ${(density * 0.16).toFixed(2)})`;
    ctx.fillRect(0, y, VIEW_WIDTH, 2);
  }

  // Fine static micro-beads clinging all over the cold glass
  for (let i = 0; i < 110; i++) {
    const bx = ((i * 73 + 19) % (VIEW_WIDTH - 40)) + 20;
    const by = ((i * 41 + 29) % (sillY - 34)) + 26;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(224, 242, 254, 0.34)' : 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(bx, by, 1, 1);
  }

  // Dynamic heavy rain droplets & glistening clear wet rivulets sliding down the glass!
  const dropletHighlight =
    WEATHER_PRESETS[weather].mistOpacity > 0.12
      ? 'rgba(224, 242, 254, 0.78)'
      : 'rgba(191, 219, 254, 0.62)';

  for (const s of glassStreaks) {
    const gx = Math.round(s.x + Math.sin(timeSec * 3.1 + s.wobblePhase) * 2);
    const gy = Math.round(s.y);
    if (gy > sillY) continue;
    // Wet glistening trail behind droplet
    ctx.fillStyle = `rgba(186, 220, 255, ${(s.alpha * 0.42).toFixed(2)})`;
    ctx.fillRect(gx, Math.max(24, gy - s.len), 1, Math.min(s.len, gy - 24));
    // Refracted bright bead
    ctx.fillStyle = dropletHighlight;
    ctx.fillRect(gx, gy, s.size, s.size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(gx, gy, 1, 1);
  }

  // 3. Window Mullions & Timber Frame
  px(ctx, 0, 0, 24, LOGICAL_HEIGHT, '#140E0B');
  px(ctx, VIEW_WIDTH - 24, 0, 24, LOGICAL_HEIGHT, '#140E0B');
  px(ctx, 0, 0, VIEW_WIDTH, 24, '#1A110C');
  px(ctx, 252, 24, 8, sillY - 24, '#1C130E');
  px(ctx, 512, 24, 8, sillY - 24, '#1C130E');
  px(ctx, 24, 78, VIEW_WIDTH - 48, 5, '#1C130E');

  // Hanging warm Edison pendant lamps
  for (const lx of [126, 384, 642]) {
    px(ctx, lx, 24, 2, 30, '#291B12');
    px(ctx, lx - 6, 54, 14, 6, '#451A03');
    px(ctx, lx - 3, 60, 8, 6, '#FDE047');
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(lx - 40, 66, 80, 96);
  }

  if (cameraMode === 'mug_closeup') {
    // 4A. CLOSE-UP HOT COFFEE MUG VIEW ON WINDOW SILL!
    px(ctx, 0, sillY, VIEW_WIDTH, LOGICAL_HEIGHT - sillY, '#261710');
    px(ctx, 0, sillY, VIEW_WIDTH, 8, '#5C3A21');
    px(ctx, 0, sillY, VIEW_WIDTH, 2, '#8C5E3B');
    // Subtle wood grain lines on close-up oak counter
    for (let gx = 20; gx < VIEW_WIDTH; gx += 46) {
      px(ctx, gx, sillY + 24, 28, 2, '#1D110C');
      px(ctx, gx + 14, sillY + 60, 32, 2, '#332016');
    }

    drawCloseupHotCoffeeMug(ctx, 384, sillY + 42, timeSec);
    return;
  }

  // 4B. WIDE COFFEE SHOP BAR VIEW (with espresso machine, patrons, & foreground steaming mug!)
  px(ctx, 0, 318, VIEW_WIDTH, 114, '#24160F');
  px(ctx, 0, 316, VIEW_WIDTH, 7, '#5C3A21');
  px(ctx, 0, 316, VIEW_WIDTH, 2, '#855836');

  // Espresso bar at left
  px(ctx, 30, 260, 102, 56, '#332016');
  px(ctx, 33, 263, 96, 50, '#472D1E');
  px(ctx, 48, 268, 48, 38, '#334155');
  px(ctx, 51, 271, 42, 18, '#64748B');
  px(ctx, 60, 294, 6, 9, '#94A3B8');
  px(ctx, 75, 294, 6, 9, '#94A3B8');
  px(ctx, 57, 306, 9, 7, '#F5F5F4');
  px(ctx, 74, 306, 9, 7, '#F5F5F4');
  const st1 = Math.floor((timeSec * 9) % 12);
  px(ctx, 62, 262 - st1, 2, 4, 'rgba(255,255,255,0.48)');
  px(ctx, 78, 260 - ((st1 + 5) % 12), 2, 4, 'rgba(255,255,255,0.42)');

  // Glass pastry cloche
  px(ctx, 106, 302, 18, 14, '#78350F');
  px(ctx, 109, 294, 12, 8, 'rgba(226, 232, 240, 0.35)');

  // Steaming hot coffee mugs along the window counter
  for (const mx of [320, 456, 588]) {
    px(ctx, mx, 302, 12, 14, '#E7E5E4');
    px(ctx, mx + 2, 304, 8, 2, '#451A03');
    px(ctx, mx + 12, 305, 4, 6, '#D6D3D1');
    const steam = Math.floor((timeSec * 8 + mx) % 14);
    px(ctx, mx + 5, 298 - steam, 2, 4, 'rgba(254, 243, 199, 0.6)');
    px(ctx, mx + 7, 292 - ((steam + 6) % 14), 1, 3, 'rgba(254, 243, 199, 0.4)');
  }

  // Quiet café patrons watching rain
  drawInteriorPatron(ctx, 290, 316, '#334155', timeSec, false);
  drawInteriorPatron(ctx, 548, 316, '#451A03', timeSec + 1, true);
  drawInteriorPatron(ctx, 612, 316, '#1E293B', timeSec + 2, false);

  // Monstera plant at right corner
  px(ctx, 696, 286, 24, 30, '#5C3A21');
  px(ctx, 690, 258, 16, 28, '#14532D');
  px(ctx, 708, 252, 18, 34, '#166534');
  px(ctx, 698, 244, 12, 20, '#15803D');
}

function drawCloseupHotCoffeeMug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  timeSec: number
) {
  // Saucer on oak window sill
  px(ctx, cx - 58, baseY + 40, 116, 8, '#D6D3D1');
  px(ctx, cx - 52, baseY + 46, 104, 5, '#A8A29E');
  px(ctx, cx - 36, baseY + 51, 72, 4, '#140E0B'); // saucer shadow

  // Ceramic mug body (rich warm off-white glaze with dark rim shadow)
  px(ctx, cx - 34, baseY - 22, 68, 62, '#E7E5E4');
  px(ctx, cx - 34, baseY - 22, 14, 62, '#F5F5F4'); // warm lamp highlight strip
  px(ctx, cx + 18, baseY - 22, 16, 62, '#A8A29E'); // right shadow curve
  px(ctx, cx - 30, baseY + 38, 60, 5, '#78716C');

  // Mug handle on right
  px(ctx, cx + 34, baseY - 12, 20, 7, '#D6D3D1');
  px(ctx, cx + 48, baseY - 10, 8, 32, '#A8A29E');
  px(ctx, cx + 34, baseY + 18, 20, 7, '#A8A29E');

  // Dark roasted coffee + golden crema swirl visible inside mug rim
  px(ctx, cx - 32, baseY - 27, 64, 10, '#F5F5F4');
  px(ctx, cx - 28, baseY - 24, 56, 7, '#3E1F0D');
  px(ctx, cx - 20, baseY - 23, 36, 4, '#78350F');
  px(ctx, cx - 8, baseY - 22, 14, 2, '#D97706'); // crema highlight

  // Small brass/wooden spoon resting on saucer
  px(ctx, cx + 22, baseY + 40, 32, 3, '#92400E');
  px(ctx, cx + 48, baseY + 39, 8, 4, '#B45309');

  // Soothing multi-ribbon curling hot steam rising across the rainy glass!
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

function drawInteriorPatron(
  ctx: CanvasRenderingContext2D,
  x: number,
  counterY: number,
  coatColor: string,
  timeSec: number,
  facingRight: boolean
) {
  const bob = Math.sin(timeSec * 1.1) > 0.7 ? 1 : 0;
  px(ctx, x + 6, counterY + 3, 18, 6, '#3F281A');
  px(ctx, x + 12, counterY + 9, 4, 54, '#1C130E');
  px(ctx, x + 3, counterY - 33 + bob, 24, 36, coatColor);
  px(ctx, x + 7, counterY - 48 + bob, 15, 15, '#C99676');
  px(ctx, x + 6, counterY - 51 + bob, 18, 9, facingRight ? '#3B2318' : '#1E1B18');
}
