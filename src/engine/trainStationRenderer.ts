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
 * Train Station Waiting Hall Glass Panorama (768x432):
 * For maps without a coffee shop (`iron_junction`, `pinewood_depot`, `subterranean_terminal`),
 * looks out through tall rain-streaked station concourse glass over wet railway tracks,
 * passing illuminated night trains, track signals, and live travelers outside in the rain.
 */
export function renderTrainStationInterior(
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
  const stationBaseX = town.trainStationX ?? 740;
  const stationCamX = Math.max(0, stationBaseX - VIEW_WIDTH / 2 + 120);

  // 1. Live sky & railway/forest/canal horizon outside station glass
  drawSkyAndDistantSkyline(ctx, town, stationCamX, timeSec, flashAlpha, bolts, -34);

  const backdropTint =
    town.id === 'pinewood_depot'
      ? '#0E1922'
      : town.id === 'subterranean_terminal'
        ? '#0A1220'
        : '#101520';
  px(ctx, 0, 126, VIEW_WIDTH, 186, backdropTint);

  // Far railway embankment + trackside semaphore lamp
  px(ctx, 0, 224, VIEW_WIDTH, 22, '#0B1018');
  px(ctx, 0, 226, VIEW_WIDTH, 2, '#2B3A4D');

  // Trackside semaphore signal
  px(ctx, 624, 138, 4, 92, '#090C11');
  px(ctx, 625, 138, 2, 92, '#334155');
  px(ctx, 616, 146, 18, 5, '#090C11');
  const greenCycle = Math.sin(timeSec * 0.4) > -0.2;
  px(ctx, 621, 143, 8, 8, '#090C11');
  px(ctx, 623, 145, 4, 4, greenCycle ? '#22C55E' : '#EF4444');

  // Passing illuminated night passenger train gliding past the station platform!
  const trainCycle = (timeSec * 145) % (VIEW_WIDTH + 680);
  const trainX = Math.round(trainCycle - 420);
  for (let car = 0; car < 4; car++) {
    const cx = trainX + car * 102;
    if (cx > VIEW_WIDTH + 20 || cx + 98 < -20) continue;
    px(ctx, cx, 198, 96, 26, '#080B10');
    px(ctx, cx + 1, 199, 94, 24, '#1E293B');
    px(ctx, cx + 1, 199, 94, 2, '#64748B');
    px(ctx, cx + 1, 217, 94, 2, '#D97706');
    for (let w = 0; w < 5; w++) {
      px(ctx, cx + 8 + w * 17, 204, 11, 9, '#FBBF24');
      px(ctx, cx + 10 + w * 17, 205, 7, 6, '#FEF3C7');
    }
    if (car === 3) {
      // Locomotive warm headlight cone slicing through the rain
      px(ctx, cx + 92, 210, 4, 4, '#FEF9C3');
      ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx + 96, 212);
      ctx.lineTo(cx + 210, 190);
      ctx.lineTo(cx + 210, 232);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Iron station platform canopy overhang visible just outside the glass
  px(ctx, 0, 244, VIEW_WIDTH, 10, '#090D14');
  px(ctx, 0, 245, VIEW_WIDTH, 3, '#334155');
  for (let rx = 22; rx < VIEW_WIDTH; rx += 92) {
    px(ctx, rx, 254, 4, 58, '#141B26');
  }

  // Track rails & wet stone station platform outside
  px(ctx, 0, 306, VIEW_WIDTH, 126, '#0D131D');
  px(ctx, 0, 306, VIEW_WIDTH, 3, '#475569');
  px(ctx, 0, 234, VIEW_WIDTH, 2, '#64748B');
  px(ctx, 0, 239, VIEW_WIDTH, 2, '#475569');
  for (let rx = 38; rx < VIEW_WIDTH; rx += 135) {
    const shimmer = Math.round(Math.sin(timeSec * 3.0 + rx) * 2);
    px(ctx, rx + shimmer, 322, 46, 3, '#D97706');
    px(ctx, rx + 10 - shimmer, 332, 28, 2, '#38BDF8');
  }

  // Live outdoor travelers & animals outside in the rainy plaza
  const outdoorChars = characters.filter(
    (c) =>
      !c.occupiedShelterId &&
      !c.insideBuilding &&
      c.x >= stationCamX - 40 &&
      c.x <= stationCamX + VIEW_WIDTH + 40
  );
  for (const c of outdoorChars) {
    const clone: Character = { ...c, y: 316 };
    drawCharacter(ctx, clone, stationCamX, false);
  }
  drawSmokePuffs(ctx, smokePuffs, stationCamX);
  drawBlownUmbrellas(ctx, blownUmbrellas, stationCamX);
  drawFlyingDebris(ctx, flyingDebris, stationCamX);
  drawLightningImpacts(ctx, lightningImpacts, stationCamX);
  drawRainAndSplashes(ctx, raindrops, [], stationCamX, windX, weather, flashAlpha);

  // 2. Cold Concourse Glass Mist & Sliding Raindrops
  const sillY = 304;
  ctx.fillStyle = flashAlpha > 0.15 ? 'rgba(186, 214, 255, 0.16)' : 'rgba(9, 15, 26, 0.2)';
  ctx.fillRect(0, 0, VIEW_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.04)';
  ctx.beginPath();
  ctx.moveTo(110, 0);
  ctx.lineTo(220, 0);
  ctx.lineTo(95, sillY);
  ctx.lineTo(15, sillY);
  ctx.closePath();
  ctx.fill();

  for (let y = sillY - 36; y < sillY; y += 2) {
    const density = (y - (sillY - 36)) / 36;
    ctx.fillStyle = `rgba(191, 219, 254, ${(density * 0.16).toFixed(2)})`;
    ctx.fillRect(0, y, VIEW_WIDTH, 2);
  }

  const dropletHighlight =
    WEATHER_PRESETS[weather].mistOpacity > 0.12
      ? 'rgba(224, 242, 254, 0.85)'
      : 'rgba(191, 219, 254, 0.68)';

  for (const s of glassStreaks) {
    const gx = Math.round(s.x + Math.sin(timeSec * 2.9 + s.wobblePhase) * 2);
    const gy = Math.round(s.y);
    if (gy > sillY) continue;
    ctx.fillStyle = `rgba(186, 220, 255, ${(s.alpha * 0.45).toFixed(2)})`;
    ctx.fillRect(gx, Math.max(20, gy - s.len), 1, Math.min(s.len, gy - 20));
    ctx.fillStyle = dropletHighlight;
    ctx.fillRect(gx, gy, s.size, s.size + 1);
  }

  // 3. Riveted Cast-Iron Station Window Frame & Glowing Departure Clock Header
  px(ctx, 0, 0, 24, LOGICAL_HEIGHT, '#0E131D');
  px(ctx, VIEW_WIDTH - 24, 0, 24, LOGICAL_HEIGHT, '#0E131D');
  px(ctx, 0, 0, VIEW_WIDTH, 24, '#111724');
  px(ctx, 254, 24, 8, sillY - 24, '#131A28');
  px(ctx, 510, 24, 8, sillY - 24, '#131A28');
  px(ctx, 24, 72, VIEW_WIDTH - 48, 5, '#131A28');

  // Illuminated analog station clock centered at top frame
  px(ctx, 366, 4, 36, 36, '#090C11');
  px(ctx, 369, 7, 30, 30, '#FEF08A');
  px(ctx, 383, 12, 2, 11, '#0F172A');
  px(ctx, 383, 21, 9, 2, '#0F172A');

  // 4. Waiting Hall Hardwood Bench Foreground Sill (no coffee mug—station waiting bench!)
  px(ctx, 0, sillY, VIEW_WIDTH, LOGICAL_HEIGHT - sillY, '#1C1410');
  px(ctx, 0, sillY, VIEW_WIDTH, 9, '#4A3425');
  px(ctx, 0, sillY, VIEW_WIDTH, 2, '#75543D');
  for (let bx = 24; bx < VIEW_WIDTH; bx += 64) {
    px(ctx, bx, sillY + 26, 42, 2, '#140E0B');
    px(ctx, bx + 18, sillY + 62, 38, 2, '#2B1E16');
  }
}
