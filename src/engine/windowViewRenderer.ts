import { LOGICAL_HEIGHT, TownConfig, VIEW_WIDTH, WORLD_WIDTH } from '../data/townData';
import type {
  ActiveWindowRef,
  BlownUmbrella,
  Character,
  FloatingLeaf,
  FlyingDebris,
  GlassStreak,
  LightningBolt,
  LightningImpact,
  PuddleRipple,
  Raindrop,
  SmokePuff,
  SplashParticle,
  WeatherMode,
} from '../types/simulator';
import {
  drawBlownUmbrellas,
  drawBuildings,
  drawCharacter,
  drawFloatingLeaves,
  drawFlyingDebris,
  drawGroundAndPuddles,
  drawLightningImpacts,
  drawProps,
  drawRainAndSplashes,
  drawShelterBack,
  drawShelterFront,
  drawSkyAndDistantSkyline,
  drawSmokePuffs,
} from './pixelSprites';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Dedicated Apartment Window View:
 * Shows ONLY the dark room wall, hanging curtains, and window frame—
 * while looking OUT of the window reveals EVERYTHING outside across the rainy town!
 */
export function renderWindowView(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  windowRef: ActiveWindowRef,
  characters: Character[],
  raindrops: Raindrop[],
  ripples: PuddleRipple[],
  splashes: SplashParticle[],
  blownUmbrellas: BlownUmbrella[],
  flyingDebris: FlyingDebris[],
  lightningImpacts: LightningImpact[],
  leaves: FloatingLeaf[],
  smokePuffs: SmokePuff[],
  glassStreaks: GlassStreak[],
  bolts: LightningBolt[],
  flashAlpha: number,
  windX: number,
  weather: WeatherMode,
  timeSec: number,
  shortedLampX: number | null,
  shortedLampTimer: number,
  electrifiedPuddleX: number | null,
  electrifiedPuddleTimer: number
) {
  // Center the outdoor camera on the tapped window's street coordinate so you look out over everything!
  const outdoorCamX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, windowRef.worldX - VIEW_WIDTH / 2));

  // 1. Render EVERYTHING outside the window (sky, lightning, skyline, buildings, balconies, street, puddles, shelters, people!)
  drawSkyAndDistantSkyline(ctx, town, outdoorCamX, timeSec, flashAlpha, bolts);
  drawBuildings(ctx, town, outdoorCamX, timeSec, flashAlpha, false, null);
  drawGroundAndPuddles(
    ctx,
    town,
    outdoorCamX,
    ripples,
    timeSec,
    flashAlpha,
    weather,
    electrifiedPuddleX,
    electrifiedPuddleTimer
  );
  drawProps(ctx, town.props, outdoorCamX, timeSec, shortedLampX, shortedLampTimer);

  for (const shelter of town.shelters) {
    drawShelterBack(ctx, shelter, outdoorCamX, false);
  }
  const sortedChars = [...characters]
    .filter((c) => !c.insideBuilding)
    .sort((a, b) => a.y - b.y);
  for (const char of sortedChars) {
    drawCharacter(ctx, char, outdoorCamX, false);
  }
  for (const shelter of town.shelters) {
    drawShelterFront(ctx, shelter, outdoorCamX);
  }
  drawSmokePuffs(ctx, smokePuffs, outdoorCamX);
  drawBlownUmbrellas(ctx, blownUmbrellas, outdoorCamX);
  drawFlyingDebris(ctx, flyingDebris, outdoorCamX);
  drawFloatingLeaves(ctx, leaves, outdoorCamX);
  drawLightningImpacts(ctx, lightningImpacts, outdoorCamX);
  drawRainAndSplashes(ctx, raindrops, splashes, outdoorCamX, windX, weather, flashAlpha);

  // Subtle raindrops sliding down the apartment window pane
  const winLeft = 88;
  const winTop = 34;
  const winRight = VIEW_WIDTH - 88;
  const winBottom = LOGICAL_HEIGHT - 68;
  const winW = winRight - winLeft;
  const winH = winBottom - winTop;

  for (const s of glassStreaks) {
    if (s.x < winLeft || s.x > winRight || s.y < winTop || s.y > winBottom) continue;
    const gx = Math.round(s.x);
    const gy = Math.round(s.y);
    ctx.fillStyle = 'rgba(186, 220, 255, 0.35)';
    ctx.fillRect(gx, Math.max(winTop, gy - s.len), 1, Math.min(s.len, gy - winTop));
    ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.fillRect(gx, gy, s.size, s.size);
  }

  // 2. Interior Room Wall framing ONLY the window and wall!
  const wallDark =
    town.id === 'japan_town'
      ? '#120E0C'
      : town.id === 'harbor_pier'
        ? '#0E151D'
        : town.id === 'metro_overpass'
          ? '#161113'
          : town.id === 'old_market'
            ? '#151216'
            : town.id === 'hillside_station' || town.id === 'pinewood_depot'
              ? '#0E131A'
              : town.id === 'iron_junction'
                ? '#141114'
                : town.id === 'subterranean_terminal'
                  ? '#0B1018'
                  : '#11141B';
  const wallMid =
    town.id === 'japan_town'
      ? '#1C1511'
      : town.id === 'harbor_pier'
        ? '#15202B'
        : town.id === 'metro_overpass'
          ? '#21191C'
          : town.id === 'old_market'
            ? '#201B21'
            : town.id === 'hillside_station' || town.id === 'pinewood_depot'
              ? '#151D26'
              : town.id === 'iron_junction'
                ? '#1E1A20'
                : town.id === 'subterranean_terminal'
                  ? '#121926'
                  : '#1A1F29';
  const trimWood =
    town.id === 'japan_town'
      ? '#362216'
      : town.id === 'harbor_pier'
        ? '#222F3A'
        : town.id === 'metro_overpass'
          ? '#30211D'
          : town.id === 'old_market'
            ? '#332520'
            : town.id === 'hillside_station' || town.id === 'pinewood_depot'
              ? '#2B221A'
              : town.id === 'iron_junction'
                ? '#2B2428'
                : town.id === 'subterranean_terminal'
                  ? '#1D293A'
                  : '#2A211B';
  const trimLight =
    town.id === 'japan_town'
      ? '#523522'
      : town.id === 'harbor_pier'
        ? '#354859'
        : town.id === 'metro_overpass'
          ? '#4A332C'
          : town.id === 'old_market'
            ? '#4D3931'
            : town.id === 'hillside_station' || town.id === 'pinewood_depot'
              ? '#453527'
              : town.id === 'iron_junction'
                ? '#42363C'
                : town.id === 'subterranean_terminal'
                  ? '#2D3F57'
                  : '#42342A';

  // Top, Left, Right, Bottom interior walls
  px(ctx, 0, 0, VIEW_WIDTH, winTop, wallDark);
  px(ctx, 0, winBottom, VIEW_WIDTH, LOGICAL_HEIGHT - winBottom, wallDark);
  px(ctx, 0, winTop, winLeft, winH, wallMid);
  px(ctx, winRight, winTop, VIEW_WIDTH - winRight, winH, wallMid);

  // Subtle wallpaper / timber paneling texture on left & right walls
  for (let wx = 12; wx < winLeft - 8; wx += 18) {
    px(ctx, wx, winTop, 2, winH, wallDark);
  }
  for (let wx = winRight + 12; wx < VIEW_WIDTH - 8; wx += 18) {
    px(ctx, wx, winTop, 2, winH, wallDark);
  }

  // Wooden window frame & cross mullions (slim enough so you can see everything outside!)
  px(ctx, winLeft - 8, winTop - 8, winW + 16, 8, trimWood);
  px(ctx, winLeft - 8, winTop, 8, winH, trimWood);
  px(ctx, winRight, winTop, 8, winH, trimWood);
  // Thin crisp window sash bars
  px(ctx, winLeft + Math.floor(winW / 2) - 2, winTop, 4, winH, trimWood);
  px(ctx, winLeft, winTop + Math.floor(winH * 0.42), winW, 3, trimWood);

  // Draped fabric curtains framing left & right edges of window
  for (let y = winTop; y < winBottom; y += 2) {
    const fold = Math.round(Math.sin(y * 0.08 + timeSec * 0.9) * 2);
    px(ctx, winLeft, y, 22 + fold, 2, '#2B1F22');
    px(ctx, winLeft + 6, y, 6, 2, '#3D2C30');
    px(ctx, winRight - (22 + fold), y, 22 + fold, 2, '#2B1F22');
    px(ctx, winRight - 12, y, 6, 2, '#3D2C30');
  }

  // Deep wooden window sill at bottom with warm tea cup & small succulent
  px(ctx, winLeft - 14, winBottom, winW + 28, 10, trimLight);
  px(ctx, winLeft - 14, winBottom + 10, winW + 28, 6, trimWood);

  // Warm steaming tea mug on the sill
  const mugX = winLeft + 44;
  const mugY = winBottom - 10;
  px(ctx, mugX, mugY, 10, 10, '#E7E5E4');
  px(ctx, mugX + 10, mugY + 2, 3, 5, '#D6D3D1');
  const st = Math.floor((timeSec * 6) % 10);
  px(ctx, mugX + 4, mugY - 4 - st, 2, 3, 'rgba(254, 243, 199, 0.5)');

  // Small potted plant on right sill
  const plX = winRight - 64;
  px(ctx, plX, winBottom - 10, 12, 10, '#78350F');
  px(ctx, plX - 2, winBottom - 18, 16, 8, '#15803D');
  px(ctx, plX + 2, winBottom - 23, 8, 6, '#16A34A');
}
