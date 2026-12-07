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
import { renderOppositeStreet } from './oppositeStreetRenderer';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Train Station Waiting Hall Glass Panorama (768x432):
 * For maps without a coffee shop, looks out through tall rain-streaked station concourse glass
 * across at the 180-degree opposite side of the tracks, passing night express train, seawall/piers,
 * and live travelers outside in the storm.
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
  const stationFocusX = (town.trainStationX ?? 740) + Math.round((town.trainStationWidth ?? 220) / 2);
  const sillY = 304;

  // 1. Live 180-degree opposite-side streetscape + opposite-direction night train
  renderOppositeStreet({
    ctx,
    town,
    focusWorldX: stationFocusX,
    skyHorizonShiftY: -36,
    elevationOffsetY: 0,
    groundY: 306,
    characters,
    raindrops,
    ripples: [],
    blownUmbrellas,
    flyingDebris,
    lightningImpacts,
    smokePuffs,
    bolts,
    flashAlpha,
    windX,
    weather,
    timeSec,
    showPassingTrain: true,
    includeSidewalkCharacters: false,
  });

  // 2. Cold Concourse Glass Mist & Sliding Raindrops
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

  px(ctx, 366, 4, 36, 36, '#090C11');
  px(ctx, 369, 7, 30, 30, '#FEF08A');
  px(ctx, 383, 12, 2, 11, '#0F172A');
  px(ctx, 383, 21, 9, 2, '#0F172A');

  // 4. Waiting Hall Hardwood Bench Foreground Sill (no coffee mug)
  px(ctx, 0, sillY, VIEW_WIDTH, LOGICAL_HEIGHT - sillY, '#1C1410');
  px(ctx, 0, sillY, VIEW_WIDTH, 9, '#4A3425');
  px(ctx, 0, sillY, VIEW_WIDTH, 2, '#75543D');
  for (let bx = 24; bx < VIEW_WIDTH; bx += 64) {
    px(ctx, bx, sillY + 26, 42, 2, '#140E0B');
    px(ctx, bx + 18, sillY + 62, 38, 2, '#2B1E16');
  }
}
