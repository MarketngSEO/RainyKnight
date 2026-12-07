import { LOGICAL_HEIGHT, TownConfig, VIEW_WIDTH } from '../data/townData';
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
import { renderOppositeStreet } from './oppositeStreetRenderer';
import { drawFloatingLeaves } from './pixelSprites';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Dedicated Apartment Window View:
 * Looks OUT across the 180-degree opposite side of the rainy town street.
 * - Dark windows (`!windowRef.lit`) render a genuinely dark unlit room interior.
 * - Windows with people (`windowRef.hasWatcher`) render the person standing inside looking out.
 */
export function renderWindowView(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  windowRef: ActiveWindowRef,
  characters: Character[],
  raindrops: Raindrop[],
  ripples: PuddleRipple[],
  _splashes: SplashParticle[],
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
  _shortedLampX: number | null,
  _shortedLampTimer: number,
  _electrifiedPuddleX: number | null,
  _electrifiedPuddleTimer: number
) {
  const isLit = windowRef.lit !== false;
  const elevationOffsetY = Math.max(0, Math.round((windowRef.ry - 70) * 0.25));
  const streetGroundY = 304 + Math.min(22, Math.round(elevationOffsetY * 0.35));

  // 1. Render 180-degree opposite side of the town street outside the window!
  renderOppositeStreet({
    ctx,
    town,
    focusWorldX: windowRef.worldX,
    skyHorizonShiftY: -36 + Math.round(elevationOffsetY * 0.25),
    elevationOffsetY,
    groundY: streetGroundY,
    characters,
    raindrops,
    ripples,
    blownUmbrellas,
    flyingDebris,
    lightningImpacts,
    smokePuffs,
    bolts,
    flashAlpha,
    windX,
    weather,
    timeSec,
  });

  // Drift floating leaves mirrored in wind across view
  const oppCam = Math.max(0, 2040 - windowRef.worldX - VIEW_WIDTH / 2);
  drawFloatingLeaves(ctx, leaves, oppCam);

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
    ctx.fillStyle = 'rgba(186, 220, 255, 0.38)';
    ctx.fillRect(gx, Math.max(winTop, gy - s.len), 1, Math.min(s.len, gy - winTop));
    ctx.fillStyle = 'rgba(224, 242, 254, 0.68)';
    ctx.fillRect(gx, gy, s.size, s.size);
  }

  // Faint glass pane edge sheen (subtler when room is pitch dark)
  ctx.fillStyle = flashAlpha > 0.2 ? 'rgba(186, 214, 255, 0.14)' : 'rgba(148, 163, 184, 0.04)';
  ctx.beginPath();
  ctx.moveTo(winLeft + 28, winTop);
  ctx.lineTo(winLeft + 92, winTop);
  ctx.lineTo(winLeft + 18, winBottom);
  ctx.lineTo(winLeft, winBottom);
  ctx.closePath();
  ctx.fill();

  // 2. Interior Room Wall — genuinely pitch-dark if dark window (`!isLit`), warm cozy if lit!
  const wallDark = !isLit
    ? '#04060A'
    : town.id === 'japan_town' || town.id === 'neon_chinatown'
      ? '#140E0C'
      : town.id === 'harbor_pier' || town.id === 'coastal_lighthouse'
        ? '#0E151D'
        : '#13161E';

  const wallMid = !isLit
    ? flashAlpha > 0.25
      ? '#0D131E'
      : '#070A10'
    : town.id === 'japan_town' || town.id === 'neon_chinatown'
      ? '#211813'
      : town.id === 'harbor_pier' || town.id === 'coastal_lighthouse'
        ? '#16212D'
        : '#1B202B';

  const trimWood = !isLit
    ? flashAlpha > 0.25
      ? '#1E293B'
      : '#0B0F17'
    : town.id === 'japan_town' || town.id === 'neon_chinatown'
      ? '#3B2518'
      : '#2C221C';

  const trimLight = !isLit
    ? flashAlpha > 0.25
      ? '#334155'
      : '#131924'
    : town.id === 'japan_town' || town.id === 'neon_chinatown'
      ? '#593A24'
      : '#47372C';

  // Top, Left, Right, Bottom interior walls
  px(ctx, 0, 0, VIEW_WIDTH, winTop, wallDark);
  px(ctx, 0, winBottom, VIEW_WIDTH, LOGICAL_HEIGHT - winBottom, wallDark);
  px(ctx, 0, winTop, winLeft, winH, wallMid);
  px(ctx, winRight, winTop, VIEW_WIDTH - winRight, winH, wallMid);

  // Subtle wallpaper / timber paneling stripes
  for (let wx = 12; wx < winLeft - 8; wx += 18) {
    px(ctx, wx, winTop, 2, winH, wallDark);
  }
  for (let wx = winRight + 12; wx < VIEW_WIDTH - 8; wx += 18) {
    px(ctx, wx, winTop, 2, winH, wallDark);
  }

  // Warm ambient interior lamp glow on walls ONLY when the room window is lit
  if (isLit) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.fillRect(0, winTop, winLeft, winH);
    ctx.fillRect(winRight, winTop, VIEW_WIDTH - winRight, winH);
    ctx.fillRect(0, winBottom, VIEW_WIDTH, LOGICAL_HEIGHT - winBottom);
  }

  // Window frame & cross mullions
  px(ctx, winLeft - 8, winTop - 8, winW + 16, 8, trimWood);
  px(ctx, winLeft - 8, winTop, 8, winH, trimWood);
  px(ctx, winRight, winTop, 8, winH, trimWood);
  px(ctx, winLeft + Math.floor(winW / 2) - 2, winTop, 4, winH, trimWood);
  px(ctx, winLeft, winTop + Math.floor(winH * 0.42), winW, 3, trimWood);

  if (windowRef.shoji && isLit) {
    px(ctx, winLeft + Math.floor(winW * 0.25), winTop, 2, winH, trimWood);
    px(ctx, winLeft + Math.floor(winW * 0.75), winTop, 2, winH, trimWood);
  }

  // Draped fabric curtains framing left & right edges
  const curtainMain = isLit ? '#2F2024' : '#090C12';
  const curtainHighlight = isLit ? '#463036' : flashAlpha > 0.25 ? '#1B2536' : '#101621';
  for (let y = winTop; y < winBottom; y += 2) {
    const fold = Math.round(Math.sin(y * 0.08 + timeSec * 0.9) * 2);
    px(ctx, winLeft, y, 22 + fold, 2, curtainMain);
    px(ctx, winLeft + 6, y, 6, 2, curtainHighlight);
    px(ctx, winRight - (22 + fold), y, 22 + fold, 2, curtainMain);
    px(ctx, winRight - 12, y, 6, 2, curtainHighlight);
  }

  // Deep window sill at bottom (dim cold shadow in dark room, warm tungsten rim in lit room)
  px(ctx, winLeft - 14, winBottom, winW + 28, 10, trimLight);
  px(ctx, winLeft - 14, winBottom + 10, winW + 28, 6, trimWood);

  if (isLit) {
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
  } else {
    // Dark unlit room: faint cool exterior streetlamp gleam on sill edge & dark glass coaster only
    px(ctx, winLeft - 14, winBottom, winW + 28, 1, flashAlpha > 0.2 ? '#94A3B8' : '#243247');
    px(ctx, winRight - 64, winBottom - 9, 12, 9, '#070A0F');
    px(ctx, winRight - 66, winBottom - 16, 16, 7, '#0B1612');
  }

  // 3. Standing Human Watcher Inside the Room Beside the Window (when present!)
  if (windowRef.hasWatcher) {
    drawWindowInteriorWatcher(
      ctx,
      winLeft,
      winRight,
      winBottom,
      windowRef.watcherPose ?? 'tea',
      isLit,
      timeSec,
      flashAlpha
    );
  }
}

/**
 * Draws a detailed pixel-art standing person inside the room beside the window pane,
 * gazing out across the rainy street on the opposite side.
 */
function drawWindowInteriorWatcher(
  ctx: CanvasRenderingContext2D,
  winLeft: number,
  winRight: number,
  winBottom: number,
  pose: 'leaning' | 'tea' | 'silhouette',
  isLit: boolean,
  timeSec: number,
  flashAlpha: number
) {
  const baseX = pose === 'leaning' ? winLeft + 92 : winRight - 134;
  const floorY = LOGICAL_HEIGHT;
  const breathe = Math.round(Math.sin(timeSec * 1.6) * 0.8);
  const headY = winBottom - 108 + breathe;

  // Color palette adapts cleanly to lit warm room vs dark backlit room silhouette
  const rimCol = flashAlpha > 0.25 ? '#93C5FD' : isLit ? '#FBBF24' : '#334155';
  const skinCol = isLit ? '#D6A382' : '#1E2430';
  const hairCol = isLit ? '#1C1613' : '#080B10';
  const sweaterCol = isLit ? (pose === 'tea' ? '#7C2D12' : '#334155') : '#0C1119';
  const sweaterShade = isLit ? (pose === 'tea' ? '#581C0C' : '#1E293B') : '#06090E';
  const trouserCol = isLit ? '#18202E' : '#070A0F';

  // Crisp backlit rim silhouette along window-facing edge
  const facingLeft = pose !== 'leaning';
  const leanShift = pose === 'leaning' ? 5 : 0;

  // Legs standing on floor behind the sill
  px(ctx, baseX + 10, winBottom, 13, floorY - winBottom, trouserCol);
  px(ctx, baseX + 27, winBottom, 13, floorY - winBottom, sweaterShade);

  // Standing torso
  px(ctx, baseX + 4 + leanShift, headY + 28, 38, winBottom - (headY + 28), sweaterShade);
  px(ctx, baseX + 6 + leanShift, headY + 30, 32, winBottom - (headY + 30), sweaterCol);

  // Subtle rim highlight from rainy window light
  if (facingLeft) {
    px(ctx, baseX + 4 + leanShift, headY + 30, 3, winBottom - (headY + 30), rimCol);
  } else {
    px(ctx, baseX + 39 + leanShift, headY + 30, 3, winBottom - (headY + 30), rimCol);
  }

  // Head & hair in 3/4 profile gazing out the window
  px(ctx, baseX + 11 + leanShift, headY, 22, 26, hairCol);
  px(ctx, baseX + 13 + leanShift, headY + 6, 16, 18, skinCol);
  px(ctx, baseX + 12 + leanShift, headY + 2, 18, 7, hairCol);
  // Subtle nose & brow line looking outward
  if (facingLeft) {
    px(ctx, baseX + 12 + leanShift, headY + 13, 2, 4, rimCol);
    px(ctx, baseX + 18 + leanShift, headY, 16, 24, hairCol);
  } else {
    px(ctx, baseX + 28 + leanShift, headY + 13, 2, 4, rimCol);
    px(ctx, baseX + 10 + leanShift, headY, 16, 24, hairCol);
  }

  // Pose-specific arms & gesture
  if (pose === 'tea') {
    const sipLift = Math.sin(timeSec * 0.9) > 0.65 ? -4 : 0;
    // Arm raised holding steaming mug
    px(ctx, baseX - 4, headY + 46 + sipLift, 16, 10, sweaterCol);
    px(ctx, baseX - 10, headY + 42 + sipLift, 10, 11, isLit ? '#E7E5E4' : '#334155');
    px(ctx, baseX - 8, headY + 44 + sipLift, 6, 3, isLit ? '#78350F' : '#0F172A');
    const steamShift = Math.floor((timeSec * 5) % 8);
    px(
      ctx,
      baseX - 6,
      headY + 35 + sipLift - steamShift,
      2,
      4,
      isLit ? 'rgba(254, 243, 199, 0.6)' : 'rgba(148, 163, 184, 0.35)'
    );
  } else if (pose === 'leaning') {
    // Hand resting forward against window frame / sill
    px(ctx, baseX + 34 + leanShift, headY + 48, 14, 9, sweaterCol);
    px(ctx, baseX + 44 + leanShift, headY + 47, 7, 7, skinCol);
  } else {
    // Relaxed standing silhouette with hands folded by waist
    px(ctx, baseX + 2, headY + 52, 9, 26, sweaterCol);
    px(ctx, baseX + 32, headY + 52, 9, 26, sweaterShade);
  }
}
