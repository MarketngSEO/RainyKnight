import type {
  ActiveWindowRef,
  BalconyDef,
  BlownUmbrella,
  BuildingDef,
  Character,
  FloatingLeaf,
  InteractionIcon,
  JunkProp,
  LightningBolt,
  PuddleDef,
  PuddleRipple,
  Raindrop,
  Shelter,
  SmokePuff,
  SplashParticle,
  WeatherMode,
  WindowDef,
} from '../types/simulator';
import {
  CHAR_GROUND_Y,
  GROUND_Y,
  LOGICAL_HEIGHT,
  TownConfig,
  VIEW_WIDTH,
  WEATHER_PRESETS,
} from '../data/townData';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Integer-snapped 1.5x sprite pixel helper so high-res 768x432 stays 100% crisp
function sp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  const rx = Math.round(x * 1.5);
  const ry = Math.round(y * 1.5);
  const rx2 = Math.round((x + w) * 1.5);
  const ry2 = Math.round((y + h) * 1.5);
  ctx.fillRect(rx, ry, Math.max(1, rx2 - rx), Math.max(1, ry2 - ry));
}

export function drawSkyAndDistantSkyline(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  camX: number,
  timeSec: number,
  flashAlpha: number,
  bolts: LightningBolt[],
  horizonShiftY = 0
) {
  const skyBottom = GROUND_Y + horizonShiftY;
  const bands = [
    { y: 0, h: Math.round(skyBottom * 0.28), color: town.skyTop },
    { y: Math.round(skyBottom * 0.28), h: Math.round(skyBottom * 0.32), color: town.skyMid },
    { y: Math.round(skyBottom * 0.6), h: skyBottom - Math.round(skyBottom * 0.6), color: town.skyHorizon },
  ];
  for (const band of bands) {
    px(ctx, 0, band.y, VIEW_WIDTH, band.h, band.color);
  }

  // Pixel dithered sky transitions
  const seam1 = Math.round(skyBottom * 0.28);
  const seam2 = Math.round(skyBottom * 0.6);
  for (let x = 0; x < VIEW_WIDTH; x += 2) {
    px(ctx, x, seam1 - 1, 1, 1, town.skyMid);
    px(ctx, x + 1, seam1, 1, 1, town.skyTop);
    px(ctx, x, seam2 - 1, 1, 1, town.skyHorizon);
    px(ctx, x + 1, seam2, 1, 1, town.skyMid);
  }

  // Layered volumetric storm clouds
  const cloudShift = Math.floor(timeSec * 4.5) % VIEW_WIDTH;
  const cloudDark = town.id === 'junky_town' ? '#101928' : '#080F1D';
  const cloudMid = town.id === 'junky_town' ? '#172235' : '#0E172A';
  const cloudRim = flashAlpha > 0.15 ? '#94A3B8' : '#293B54';
  for (let i = -1; i < 5; i++) {
    const cx = i * 220 - (cloudShift % 220) - (Math.floor(camX * 0.12) % 220);
    px(ctx, cx + 10, 16, 132, 20, cloudDark);
    px(ctx, cx + 32, 8, 84, 14, cloudMid);
    px(ctx, cx + 28, 25, 92, 2, cloudRim);
    px(ctx, cx + 120, 32, 102, 16, cloudDark);
    px(ctx, cx + 136, 26, 66, 9, cloudMid);
  }

  if (flashAlpha > 0.02) {
    ctx.fillStyle = `rgba(186, 214, 255, ${(flashAlpha * 0.44).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, skyBottom);
  }

  // Lightning bolts
  for (const bolt of bolts) {
    const alpha = Math.min(1, bolt.life / bolt.maxLife);
    for (const seg of bolt.segments) {
      const sx1 = Math.round(seg.x1 - camX * 0.3);
      const sy1 = Math.round(seg.y1);
      const sx2 = Math.round(seg.x2 - camX * 0.3);
      const sy2 = Math.round(seg.y2);
      const steps = Math.max(Math.abs(sx2 - sx1), Math.abs(sy2 - sy1), 1);
      for (let s = 0; s <= steps; s++) {
        const bx = Math.round(sx1 + ((sx2 - sx1) * s) / steps);
        const by = Math.round(sy1 + ((sy2 - sy1) * s) / steps);
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
        ctx.fillRect(bx, by, 2, 2);
      }
    }
  }

  // Far parallax skyline silhouettes with detailed rooftop structures & beacons
  const parallaxX = Math.floor(camX * 0.28);
  const farColor = flashAlpha > 0.25 ? '#1B2538' : town.id === 'junky_town' ? '#121925' : '#0A101B';
  for (let i = 0; i < 16; i++) {
    const bx = i * 130 - (parallaxX % 130) - 60;
    const bh = 95 + ((i * 37) % 85);
    const bw = 88 + ((i * 23) % 34);
    const by = skyBottom - bh - 16;
    px(ctx, bx, by, bw, bh + 16, farColor);

    if (town.id === 'japan_town') {
      px(ctx, bx - 6, by, bw + 12, 7, farColor);
      px(ctx, bx + 6, by - 7, bw - 12, 7, farColor);
    } else if (i % 3 === 0) {
      px(ctx, bx + Math.floor(bw / 2), by - 20, 2, 20, farColor);
      if (Math.sin(timeSec * 2.2 + i) > 0.2) {
        px(ctx, bx + Math.floor(bw / 2), by - 22, 3, 2, '#EF4444');
      }
    }

    for (let wy = by + 14; wy < skyBottom - 44; wy += 22) {
      for (let wx = bx + 14; wx < bx + bw - 16; wx += 18) {
        if ((wx + wy + i) % 5 === 0) {
          px(ctx, wx, wy, 5, 7, town.id === 'junky_town' ? '#9A5B13' : '#B4761A');
        }
      }
    }
  }

  ctx.fillStyle = 'rgba(20, 30, 48, 0.24)';
  ctx.fillRect(0, skyBottom - 68, VIEW_WIDTH, 68);
}

export function drawBuildings(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  camX: number,
  timeSec: number,
  flashAlpha: number,
  coffeeShopHovered: boolean,
  hoveredWindow: ActiveWindowRef | null
) {
  const parallaxBg = camX * 0.85;

  for (const b of town.buildings) {
    const screenX = Math.round(b.x - parallaxBg);
    if (screenX + b.width < -50 || screenX > VIEW_WIDTH + 50) continue;

    const topY = GROUND_Y - b.height;

    // Main facade with multi-tone pixel masonry & rain streaks
    px(ctx, screenX, topY, b.width, b.height, b.wallColor);
    px(ctx, screenX + b.width - 7, topY, 7, b.height, '#0A0E16');
    px(ctx, screenX, topY, 3, b.height, flashAlpha > 0.25 ? '#475569' : b.trimColor);
    px(ctx, screenX, topY + 8, b.width, 5, '#0D121B');

    // Vertical dark rain-weathered facade streaks
    for (let sx = screenX + 18; sx < screenX + b.width - 18; sx += 38) {
      px(ctx, sx, topY + 14, 2, b.height - 40, 'rgba(7, 10, 16, 0.35)');
    }

    if (b.style === 'brick') {
      for (let y = topY + 18; y < GROUND_Y - 16; y += 11) {
        const stagger = ((y / 11) % 2) * 10;
        for (let x = screenX + 8 + stagger; x < screenX + b.width - 14; x += 22) {
          if ((x + y) % 3 !== 0) {
            px(ctx, x, y, 10, 3, b.trimColor);
            px(ctx, x, y + 3, 10, 1, '#121721');
          }
        }
      }
    } else if (b.style === 'machiyawood' || b.style === 'storefront') {
      for (let x = screenX + 6; x < screenX + b.width - 6; x += 48) {
        px(ctx, x, topY + 20, 4, b.height - 20, '#0D121B');
        px(ctx, x + 4, topY + 20, 1, b.height - 20, '#1E293B');
      }
      px(ctx, screenX, GROUND_Y - 94, b.width, 6, b.trimColor);
    } else {
      // Concrete slab horizontal seams
      for (let y = topY + 42; y < GROUND_Y - 30; y += 44) {
        px(ctx, screenX + 3, y, b.width - 10, 1, '#111824');
      }
    }

    // Roofs
    const wetRim = flashAlpha > 0.2 ? '#94A3B8' : '#3B4A62';
    if (b.roofStyle === 'kawara') {
      px(ctx, screenX - 9, topY + 12, b.width + 18, 10, b.roofColor);
      px(ctx, screenX - 3, topY + 3, b.width + 6, 10, b.roofColor);
      px(ctx, screenX + 9, topY - 6, b.width - 18, 9, '#1B2538');
      px(ctx, screenX + 12, topY - 8, b.width - 24, 3, wetRim);
      for (let tx = screenX; tx < screenX + b.width; tx += 10) {
        px(ctx, tx, topY + 3, 2, 18, '#263348');
      }
    } else if (b.roofStyle === 'gabled') {
      px(ctx, screenX - 6, topY, b.width + 12, 9, b.roofColor);
      px(ctx, screenX + 18, topY - 15, b.width - 36, 15, b.roofColor);
      px(ctx, screenX + 54, topY - 27, b.width - 108, 12, b.roofColor);
      px(ctx, screenX - 6, topY, b.width + 12, 3, wetRim);
    } else {
      px(ctx, screenX - 3, topY, b.width + 6, 8, b.roofColor);
      px(ctx, screenX - 3, topY, b.width + 6, 3, wetRim);
    }

    if (b.hasWaterTower) {
      const wtX = screenX + b.width - 66;
      const wtY = topY - 39;
      px(ctx, wtX + 6, wtY + 21, 3, 18, '#2A3342');
      px(ctx, wtX + 27, wtY + 21, 3, 18, '#2A3342');
      px(ctx, wtX + 3, wtY + 6, 30, 18, '#262F3D');
      px(ctx, wtX + 5, wtY + 11, 26, 2, '#171E29');
      px(ctx, wtX + 5, wtY + 17, 26, 2, '#171E29');
      px(ctx, wtX + 1, wtY + 3, 34, 4, '#171E29');
      px(ctx, wtX + 9, wtY - 3, 18, 6, '#171E29');
    }

    if (b.hasAcUnits) {
      const ax = screenX + b.width - 51;
      const ay = topY + 68;
      px(ctx, ax, ay, 26, 18, '#263244');
      px(ctx, ax + 2, ay + 2, 22, 14, '#334155');
      px(ctx, ax + 4, ay + 4, 10, 10, '#141B26');
      px(ctx, ax + 17, ay + 4, 5, 9, '#1E293B');
      const dripY = ay + 18 + Math.floor((timeSec * 46 + b.x) % 28);
      px(ctx, ax + 3, dripY, 1, 3, '#7DD3FC');
    }

    if (b.hasDownspout) {
      const dx = screenX + 9;
      px(ctx, dx, topY + 9, 4, b.height - 9, '#18202C');
      px(ctx, dx + 1, topY + 9, 2, b.height - 9, '#334155');
      const stream = Math.floor((timeSec * 52) % 8);
      px(ctx, dx + 1, GROUND_Y - 7 + stream, 2, 4, '#93C5FD');
    }

    b.windows.forEach((w, idx) => {
      const isHovered =
        hoveredWindow?.buildingId === b.id && hoveredWindow?.windowIndex === idx;
      drawWindowWithWatcher(ctx, screenX, w, timeSec, isHovered);
    });

    if (b.balconies) {
      for (const bal of b.balconies) {
        drawBalconyWithPeople(ctx, screenX, bal, timeSec);
      }
    }

    if (b.isCoffeeShop) {
      drawCoffeeShopStorefront(ctx, screenX, b, timeSec, coffeeShopHovered);
    } else {
      if (b.hasAwning && b.awningColor) {
        const ay = GROUND_Y - 84;
        px(ctx, screenX + 9, ay, b.width - 18, 12, b.awningColor);
        for (let sx = screenX + 15; sx < screenX + b.width - 18; sx += 12) {
          px(ctx, sx, ay, 6, 12, '#131A26');
        }
        px(ctx, screenX + 9, ay + 12, b.width - 18, 3, '#090D14');
      }
      px(ctx, screenX + b.width - 54, GROUND_Y - 51, 30, 51, '#0B0F16');
      px(ctx, screenX + b.width - 51, GROUND_Y - 48, 24, 48, '#131A24');
    }

    if (b.hasLantern) {
      const sway = Math.round(Math.sin(timeSec * 2.2 + b.x) * 1.5);
      const lx = screenX + 27 + sway;
      const ly = GROUND_Y - 69;
      px(ctx, lx + 3, ly - 5, 1, 5, '#0B0F17');
      px(ctx, lx, ly, 7, 12, '#DC2626');
      px(ctx, lx + 1, ly + 3, 5, 6, '#FBBF24');
      px(ctx, lx + 1, ly, 5, 2, '#111827');
      px(ctx, lx + 1, ly + 10, 5, 2, '#111827');
    }

    if (b.hasFireEscape) {
      const fx = screenX + 21;
      for (let fy = topY + 51; fy < GROUND_Y - 54; fy += 57) {
        px(ctx, fx, fy, 63, 3, '#111620');
        px(ctx, fx, fy - 10, 2, 10, '#111620');
        px(ctx, fx + 30, fy - 10, 2, 10, '#111620');
        px(ctx, fx + 61, fy - 10, 2, 10, '#111620');
        px(ctx, fx, fy - 10, 63, 2, '#2B3546');
        for (let step = 0; step < 18; step++) {
          px(ctx, fx + 39 + step, fy + step * 2, 4, 1, '#19212E');
        }
      }
    }
  }

  if (town.hasUtilityWires) {
    const poles = town.props.filter((p) => p.kind === 'utility_pole');
    for (let i = 0; i < poles.length - 1; i++) {
      const x1 = Math.round(poles[i].x - camX + 4);
      const x2 = Math.round(poles[i + 1].x - camX + 4);
      if (x2 < -30 || x1 > VIEW_WIDTH + 30) continue;

      for (const wy of [48, 60, 78]) {
        const span = Math.max(1, x2 - x1);
        for (let x = x1; x <= x2; x += 2) {
          if (x < -4 || x > VIEW_WIDTH + 4) continue;
          const t = (x - x1) / span;
          const sag = Math.sin(t * Math.PI) * 21;
          px(ctx, x, wy + sag, 2, 1, '#090D14');
        }
      }
    }
  }
}

function drawWindowWithWatcher(
  ctx: CanvasRenderingContext2D,
  buildingScreenX: number,
  w: WindowDef,
  timeSec: number,
  isHovered: boolean
) {
  const wx = buildingScreenX + w.rx;
  const wy = GROUND_Y - w.ry;
  px(ctx, wx - 2, wy - 2, w.w + 4, w.h + 4, isHovered ? '#FBBF24' : '#0B0F17');

  if (w.lit) {
    const flicker = Math.sin(timeSec * 3.1 + wx) > 0.94 ? 1 : 0;
    const fillMain =
      w.warmth === 'gold' ? (flicker ? '#F59E0B' : '#FBBF24') : flicker ? '#D97706' : '#F59E0B';
    const fillCore = w.warmth === 'gold' ? '#FDE68A' : '#FCD34D';

    px(ctx, wx, wy, w.w, w.h, fillMain);
    px(ctx, wx + 3, wy + 3, w.w - 6, w.h - 6, fillCore);

    // Subtle interior curtains on left & right edges
    px(ctx, wx, wy, 3, w.h - 2, '#92400E');
    px(ctx, wx + w.w - 3, wy, 3, w.h - 2, '#92400E');

    if (w.hasWatcher) {
      const sway = Math.sin(timeSec * 1.4 + wx) > 0.5 ? 1 : 0;
      const px0 = wx + Math.floor(w.w / 2) - 4;
      const py0 = wy + w.h - 16;
      px(ctx, px0 + 2, py0, 5, 6, '#2D1A10');
      px(ctx, px0, py0 + 6, 9, 10, '#22130B');
      if (w.watcherPose === 'tea') {
        px(ctx, px0 + 8, py0 + 8, 3, 3, '#78350F');
        const steamOffset = Math.floor((timeSec * 5) % 4);
        px(ctx, px0 + 9, py0 + 4 - steamOffset, 1, 3, '#FFFBEB');
      } else if (w.watcherPose === 'leaning') {
        px(ctx, px0 + 6 + sway, py0 + 6, 3, 4, '#2D1A10');
      }
    }

    if (w.shoji) {
      px(ctx, wx + Math.floor(w.w / 2), wy, 2, w.h, '#451A03');
      px(ctx, wx, wy + Math.floor(w.h / 2), w.w, 2, '#451A03');
      px(ctx, wx + Math.floor(w.w / 4), wy, 1, w.h, '#78350F');
      px(ctx, wx + Math.floor((w.w * 3) / 4), wy, 1, w.h, '#78350F');
    } else {
      px(ctx, wx + Math.floor(w.w / 2), wy, 2, w.h, '#291808');
      px(ctx, wx, wy + Math.floor(w.h / 2), w.w, 2, '#291808');
    }

    px(ctx, wx - 2, wy + w.h + 2, w.w + 4, 3, '#92400E');
    if (w.ry < 90) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.09)';
      ctx.fillRect(wx - 6, wy + w.h + 3, w.w + 12, GROUND_Y - (wy + w.h + 3));
    }
  } else {
    px(ctx, wx, wy, w.w, w.h, '#0D131D');
    px(ctx, wx + 2, wy + 2, 3, w.h - 4, '#1A2433');
  }
}

function drawBalconyWithPeople(
  ctx: CanvasRenderingContext2D,
  buildingScreenX: number,
  bal: BalconyDef,
  timeSec: number
) {
  const bx = buildingScreenX + bal.rx;
  const by = GROUND_Y - bal.ry;

  px(ctx, bx + 12, by - 39, 24, 39, '#92400E');
  px(ctx, bx + 15, by - 36, 18, 36, '#F59E0B');

  for (let i = 0; i < bal.personCount; i++) {
    const pxX = bx + 39 + i * 16;
    const bob = Math.sin(timeSec * 1.8 + i + bx) > 0.6 ? -1 : 0;
    px(ctx, pxX, by - 20 + bob, 6, 6, '#D6A382');
    px(ctx, pxX, by - 21 + bob, 6, 3, '#1E293B');
    px(ctx, pxX - 2, by - 14 + bob, 9, 14, i === 0 ? '#334155' : '#7C2D12');

    if (bal.holdingUmbrella && i === 0) {
      px(ctx, pxX + 6, by - 26, 1, 15, '#64748B');
      px(ctx, pxX - 3, by - 29, 20, 3, '#D97706');
      px(ctx, pxX - 6, by - 26, 26, 2, '#92400E');
    }
  }

  if (bal.hasPlant) {
    px(ctx, bx + 4, by - 6, 8, 6, '#78350F');
    px(ctx, bx + 3, by - 12, 10, 6, '#166534');
    px(ctx, bx + 6, by - 15, 5, 4, '#15803D');
  }

  px(ctx, bx - 3, by, bal.w + 6, 4, '#0B0F17');
  px(ctx, bx, by - 15, bal.w, 2, '#334155');
  for (let rx = bx; rx <= bx + bal.w; rx += 7) {
    px(ctx, rx, by - 15, 2, 15, '#1E293B');
  }
}

function drawCoffeeShopStorefront(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  b: BuildingDef,
  timeSec: number,
  hovered: boolean
) {
  const gx = screenX + 39;
  const gw = b.width - 78;
  const gy = GROUND_Y - 78;

  px(ctx, gx - 3, gy - 3, gw + 6, 81, hovered ? '#FBBF24' : '#090D14');
  px(ctx, gx, gy, gw, 78, '#78350F');
  px(ctx, gx + 3, gy + 3, gw - 6, 72, '#D97706');
  px(ctx, gx + 6, gy + 6, gw - 12, 66, '#F59E0B');

  for (let lx = gx + 33; lx < gx + gw - 24; lx += 50) {
    px(ctx, lx, gy + 3, 2, 12, '#291808');
    px(ctx, lx - 3, gy + 15, 8, 4, '#FEF08A');
  }
  px(ctx, gx + 15, gy + 51, gw - 30, 27, '#451A03');
  px(ctx, gx + 42, gy + 36, 7, 7, '#291509');
  px(ctx, gx + 40, gy + 43, 11, 10, '#1C0E06');
  px(ctx, gx + 132, gy + 34, 7, 7, '#291509');
  px(ctx, gx + 130, gy + 41, 11, 11, '#1C0E06');
  px(ctx, gx + Math.floor(gw * 0.35), gy, 3, 78, '#1E140E');
  px(ctx, gx + Math.floor(gw * 0.7), gy, 3, 78, '#1E140E');

  const ay = gy - 15;
  px(ctx, gx - 9, ay, gw + 18, 13, '#451A03');
  for (let sx = gx - 6; sx < gx + gw + 9; sx += 15) {
    px(ctx, sx, ay, 7, 13, '#7C2D12');
  }
  px(ctx, gx - 9, ay + 13, gw + 18, 3, '#090D14');

  const signW = 82;
  const signX = gx + Math.floor(gw / 2) - Math.floor(signW / 2);
  const signY = ay - 21;
  px(ctx, signX, signY, signW, 18, hovered ? '#FBBF24' : '#291808');
  px(ctx, signX + 2, signY + 2, signW - 4, 14, hovered ? '#92400E' : '#451A03');
  ctx.fillStyle = hovered ? '#FFFBEB' : '#FDE68A';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(b.signText ?? 'COFFEE', signX + 12, signY + 12);

  ctx.fillStyle = hovered ? 'rgba(251, 191, 36, 0.24)' : 'rgba(245, 158, 11, 0.14)';
  ctx.fillRect(gx - 12, GROUND_Y - 18, gw + 24, 24);

  const steamY = gy + 30 - Math.floor((timeSec * 8) % 9);
  px(ctx, gx + 63, steamY, 2, 3, '#FEF3C7');
}

export function drawGroundAndPuddles(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  camX: number,
  ripples: PuddleRipple[],
  timeSec: number,
  flashAlpha: number
) {
  px(ctx, 0, 315, VIEW_WIDTH, 24, '#18212E');
  px(ctx, 0, 315, VIEW_WIDTH, 2, flashAlpha > 0.2 ? '#475569' : '#2A384D');
  px(ctx, 0, GROUND_Y, VIEW_WIDTH, 3, flashAlpha > 0.2 ? '#64748B' : town.curbHighlight);
  px(ctx, 0, GROUND_Y + 3, VIEW_WIDTH, 3, town.curbShadow);

  const startJoint = Math.floor(camX / 54) * 54;
  for (let wx = startJoint; wx < camX + VIEW_WIDTH + 54; wx += 54) {
    const sx = Math.round(wx - camX);
    px(ctx, sx, 317, 2, 22, '#101620');
    px(ctx, sx + 12, 326, 20, 2, '#233145');
  }

  px(ctx, 0, GROUND_Y + 6, VIEW_WIDTH, 28, town.pavementTop);
  px(ctx, 0, GROUND_Y + 34, VIEW_WIDTH, 28, town.pavementMid);
  px(ctx, 0, GROUND_Y + 62, VIEW_WIDTH, LOGICAL_HEIGHT - (GROUND_Y + 62), town.pavementBottom);

  if (town.stoneStyle === 'cobble_stone') {
    const startCol = Math.floor(camX / 28) * 28;
    for (let row = 0; row < 7; row++) {
      const ry = GROUND_Y + 8 + row * 12;
      const stagger = (row % 2) * 14;
      for (let wx = startCol - 28; wx < camX + VIEW_WIDTH + 28; wx += 28) {
        const sx = Math.round(wx + stagger - camX);
        px(ctx, sx, ry, 26, 1, '#0C111A');
        px(ctx, sx, ry, 1, 11, '#0C111A');
        px(ctx, sx + 3, ry + 3, 9, 2, flashAlpha > 0.2 ? '#475569' : '#263348');
      }
    }
  } else {
    const startCrack = Math.floor(camX / 96) * 96;
    for (let wx = startCrack; wx < camX + VIEW_WIDTH + 96; wx += 96) {
      const sx = Math.round(wx - camX);
      px(ctx, sx + 15, GROUND_Y + 18, 24, 1, '#0B0F17');
      px(ctx, sx + 39, GROUND_Y + 19, 12, 1, '#0B0F17');
      px(ctx, sx + 51, GROUND_Y + 20, 1, 8, '#0B0F17');
      px(ctx, sx + 6, GROUND_Y + 42, 12, 1, '#2D3A4F');
      px(ctx, sx + 63, GROUND_Y + 60, 14, 2, '#242F40');
    }
  }

  for (const pud of town.puddles) {
    drawPuddle(ctx, pud, camX, timeSec, flashAlpha);
  }

  for (const r of ripples) {
    const sx = Math.round(r.x - camX);
    const sy = Math.round(r.y);
    if (sx < -40 || sx > VIEW_WIDTH + 40) continue;

    const rx = Math.max(3, Math.round(r.radius));
    const ry = Math.max(1, Math.round(r.radius * 0.34));
    ctx.fillStyle = `rgba(173, 212, 255, ${r.alpha.toFixed(2)})`;

    const steps = Math.max(16, rx * 4);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.fillRect(Math.round(sx + Math.cos(a) * rx), Math.round(sy + Math.sin(a) * ry), 1, 1);
    }
  }
}

function drawPuddle(
  ctx: CanvasRenderingContext2D,
  pud: PuddleDef,
  camX: number,
  timeSec: number,
  flashAlpha: number
) {
  const cx = Math.round(pud.x - camX);
  const cy = Math.round(pud.y);
  if (cx + pud.rx < -15 || cx - pud.rx > VIEW_WIDTH + 15) return;

  const waterFill = flashAlpha > 0.2 ? '#2B4263' : '#0F1826';
  for (let dy = -pud.ry; dy <= pud.ry; dy++) {
    const normY = dy / pud.ry;
    const halfW = Math.floor(pud.rx * Math.sqrt(Math.max(0, 1 - normY * normY)));
    if (halfW <= 0) continue;
    px(ctx, cx - halfW - 2, cy + dy, halfW * 2 + 4, 1, '#2A3A4F');
    px(ctx, cx - halfW, cy + dy, halfW * 2, 1, waterFill);
  }

  if (pud.reflectionColor) {
    const shimmer = Math.round(Math.sin(timeSec * 3.8 + pud.x * 0.1) * 1.5);
    const rw = Math.max(10, Math.floor(pud.rx * 0.5));
    px(ctx, cx - Math.floor(rw / 2) + shimmer, cy - 3, rw, 2, pud.reflectionColor);
    px(ctx, cx - Math.floor(rw / 3) - shimmer, cy + 2, Math.floor(rw * 0.7), 1, pud.reflectionColor);
    px(ctx, cx - 4 + shimmer, cy + 5, 9, 1, '#92400E');
  }

  px(
    ctx,
    cx - Math.floor(pud.rx * 0.55),
    cy - pud.ry + 2,
    Math.floor(pud.rx * 0.5),
    1,
    flashAlpha > 0.2 ? '#93C5FD' : '#475E7A'
  );
}

export function drawProps(
  ctx: CanvasRenderingContext2D,
  props: JunkProp[],
  camX: number,
  timeSec: number
) {
  for (const p of props) {
    const sx = Math.round(p.x - camX);
    if (sx < -60 || sx > VIEW_WIDTH + 60) continue;

    switch (p.kind) {
      case 'crates': {
        drawCrate(ctx, sx, CHAR_GROUND_Y - 24, 27, 24);
        drawCrate(ctx, sx + 24, CHAR_GROUND_Y - 18, 21, 18);
        drawCrate(ctx, sx + 6, CHAR_GROUND_Y - 42, 21, 18);
        break;
      }
      case 'tires': {
        drawTire(ctx, sx, CHAR_GROUND_Y - 12, 24, 12);
        drawTire(ctx, sx + 3, CHAR_GROUND_Y - 21, 22, 10);
        px(ctx, sx + 27, CHAR_GROUND_Y - 22, 10, 22, '#11161F');
        px(ctx, sx + 29, CHAR_GROUND_Y - 20, 7, 19, '#1D2430');
        px(ctx, sx + 32, CHAR_GROUND_Y - 14, 3, 9, '#090D14');
        break;
      }
      case 'pipes': {
        px(ctx, sx, CHAR_GROUND_Y - 57, 6, 57, '#3B2B26');
        px(ctx, sx + 2, CHAR_GROUND_Y - 57, 2, 57, '#5C3D31');
        px(ctx, sx + 6, CHAR_GROUND_Y - 36, 24, 5, '#3B2B26');
        px(ctx, sx + 6, CHAR_GROUND_Y - 36, 24, 2, '#6B483A');
        if (p.dripping) {
          const dropPhase = (timeSec * 2.4 + p.x) % 1;
          const dy = CHAR_GROUND_Y - 31 + Math.floor(dropPhase * 31);
          px(ctx, sx + 27, dy, 2, 4, '#7DD3FC');
        }
        break;
      }
      case 'cardboard': {
        px(ctx, sx, CHAR_GROUND_Y - 15, 24, 15, '#4A3828');
        px(ctx, sx + 2, CHAR_GROUND_Y - 13, 20, 3, '#634B35');
        px(ctx, sx + 15, CHAR_GROUND_Y - 9, 21, 9, '#3B2C1F');
        break;
      }
      case 'drain_grate': {
        px(ctx, sx, GROUND_Y + 5, 30, 6, '#090C12');
        for (let gx = sx + 3; gx < sx + 28; gx += 4) {
          px(ctx, gx, GROUND_Y + 6, 2, 3, '#2B3647');
        }
        break;
      }
      case 'utility_pole': {
        px(ctx, sx, 20, 9, CHAR_GROUND_Y - 20, '#111621');
        px(ctx, sx + 2, 20, 3, CHAR_GROUND_Y - 20, '#222C3D');
        px(ctx, sx - 15, 48, 39, 4, '#171E2C');
        px(ctx, sx - 12, 62, 33, 3, '#171E2C');
        px(ctx, sx - 13, 45, 3, 3, '#475569');
        px(ctx, sx + 20, 45, 3, 3, '#475569');
        px(ctx, sx + 9, 72, 12, 18, '#1E293B');
        px(ctx, sx + 11, 74, 3, 14, '#334155');
        break;
      }
      case 'streetlamp': {
        px(ctx, sx, CHAR_GROUND_Y - 114, 4, 114, '#131922');
        px(ctx, sx - 3, CHAR_GROUND_Y - 9, 10, 9, '#1E293B');
        px(ctx, sx, CHAR_GROUND_Y - 117, 12, 3, '#1E293B');
        px(ctx, sx + 8, CHAR_GROUND_Y - 114, 9, 11, '#0F172A');
        px(ctx, sx + 9, CHAR_GROUND_Y - 112, 6, 7, '#FBBF24');
        ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
        ctx.beginPath();
        ctx.moveTo(sx + 12, CHAR_GROUND_Y - 105);
        ctx.lineTo(sx - 30, CHAR_GROUND_Y + 28);
        ctx.lineTo(sx + 54, CHAR_GROUND_Y + 28);
        ctx.closePath();
        ctx.fill();
        break;
      }
    }
  }
}

function drawCrate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x, y, w, h, '#2E231B');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#493628');
  px(ctx, x + 3, y + 3, w - 6, 3, '#5E4634');
  px(ctx, x + 3, y + h - 6, w - 6, 3, '#5E4634');
  for (let i = 3; i < Math.min(w, h) - 3; i += 2) {
    px(ctx, x + i, y + i, 3, 2, '#3D2D21');
  }
}

function drawTire(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x, y, w, h, '#0B0E14');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#1B222E');
  px(ctx, x + 6, y + 3, w - 12, h - 6, '#090C11');
  px(ctx, x + 3, y + 2, w - 6, 1, '#2D3748');
}

export function drawShelterBack(
  ctx: CanvasRenderingContext2D,
  shelter: Shelter,
  camX: number,
  isSelected: boolean
) {
  const sx = Math.round(shelter.x - camX);
  if (sx + shelter.width < -45 || sx > VIEW_WIDTH + 45) return;
  const gy = CHAR_GROUND_Y;

  switch (shelter.kind) {
    case 'trash_can': {
      px(ctx, sx + 5, gy - 38, 32, 38, '#070A0F');
      px(ctx, sx + 6, gy - 36, 30, 6, '#111824');
      px(ctx, sx, gy - 45, 33, 4, '#526175');
      px(ctx, sx + 3, gy - 48, 27, 3, '#3D4B5E');
      px(ctx, sx + 12, gy - 51, 9, 3, '#64748B');
      break;
    }

    case 'garbage_mound': {
      px(ctx, sx + 12, gy - 39, 6, 39, '#3D2E22');
      px(ctx, sx + 24, gy - 44, 6, 44, '#2D2219');
      px(ctx, sx + 15, gy - 24, 48, 24, '#070A0F');
      drawTrashBag(ctx, sx + 3, gy - 27, 24, 27);
      drawTrashBag(ctx, sx + 51, gy - 30, 24, 30);
      drawTrashBag(ctx, sx + 27, gy - 39, 27, 24);
      break;
    }

    case 'wooden_bench': {
      px(ctx, sx + 6, gy - 16, shelter.width - 12, 16, '#070A0F');
      px(ctx, sx + 9, gy - 38, 5, 38, '#1B222D');
      px(ctx, sx + shelter.width - 14, gy - 38, 5, 38, '#1B222D');
      px(ctx, sx + 3, gy - 36, shelter.width - 6, 6, '#4B3728');
      px(ctx, sx + 3, gy - 36, shelter.width - 6, 2, '#634A37');
      px(ctx, sx + 3, gy - 27, shelter.width - 6, 6, '#3F2E21');
      px(ctx, sx + 3, gy - 27, shelter.width - 6, 2, '#584130');
      px(ctx, sx, gy - 16, shelter.width, 4, '#543E2D');
      px(ctx, sx, gy - 16, shelter.width, 2, '#6D523D');
      break;
    }

    case 'wooden_table': {
      px(ctx, sx + 6, gy - 30, shelter.width - 12, 30, '#070A0F');
      px(ctx, sx + 8, gy - 30, 4, 30, '#2C2118');
      px(ctx, sx + shelter.width - 12, gy - 30, 4, 30, '#2C2118');
      break;
    }

    case 'canvas_tent': {
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 0; row < shelter.height; row++) {
        const t = row / shelter.height;
        const halfW = Math.max(3, Math.floor((shelter.width / 2) * t));
        px(ctx, mid - halfW, gy - shelter.height + row, halfW * 2, 1, '#26302A');
        px(ctx, mid - 2, gy - shelter.height + row, 3, 1, '#344239');
      }
      for (let row = 15; row < shelter.height; row++) {
        const t = (row - 15) / (shelter.height - 15);
        const halfOpen = Math.max(2, Math.floor(26 * t));
        px(ctx, mid - halfOpen, gy - shelter.height + row, halfOpen * 2, 1, '#05070B');
      }
      break;
    }

    case 'bus_stop': {
      px(ctx, sx + 6, gy - 81, shelter.width - 12, 81, '#080C12');
      px(ctx, sx + 9, gy - 75, shelter.width - 18, 69, '#0E141D');
      px(ctx, sx + 48, gy - 75, 3, 69, '#1B2432');
      px(ctx, sx + 96, gy - 75, 3, 69, '#1B2432');
      px(ctx, sx + 21, gy - 57, 15, 2, '#2B384A');
      px(ctx, sx + 36, gy - 55, 8, 2, '#2B384A');
      px(ctx, sx + 69, gy - 42, 18, 2, '#2B384A');
      px(ctx, sx + 15, gy - 15, 81, 4, '#4B3829');
      px(ctx, sx + 15, gy - 15, 81, 2, '#614A38');
      px(ctx, sx + 21, gy - 11, 5, 11, '#222A36');
      px(ctx, sx + 84, gy - 11, 5, 11, '#222A36');
      break;
    }
  }

  if (isSelected) {
    const bx = sx - 4;
    const by = gy - shelter.height - 6;
    const bw = shelter.width + 8;
    const bh = shelter.height + 9;
    px(ctx, bx, by, 7, 2, '#F59E0B');
    px(ctx, bx, by, 2, 7, '#F59E0B');
    px(ctx, bx + bw - 7, by, 7, 2, '#F59E0B');
    px(ctx, bx + bw - 2, by, 2, 7, '#F59E0B');
    px(ctx, bx, by + bh - 2, 7, 2, '#F59E0B');
    px(ctx, bx, by + bh - 7, 2, 7, '#F59E0B');
    px(ctx, bx + bw - 7, by + bh - 2, 7, 2, '#F59E0B');
    px(ctx, bx + bw - 2, by + bh - 7, 2, 7, '#F59E0B');
  }
}

export function drawShelterFront(ctx: CanvasRenderingContext2D, shelter: Shelter, camX: number) {
  const sx = Math.round(shelter.x - camX);
  if (sx + shelter.width < -45 || sx > VIEW_WIDTH + 45) return;
  const gy = CHAR_GROUND_Y;

  switch (shelter.kind) {
    case 'trash_can': {
      px(ctx, sx + 3, gy - 24, 36, 24, '#2A3340');
      px(ctx, sx + 6, gy - 22, 9, 21, '#475569');
      px(ctx, sx + 28, gy - 22, 8, 21, '#1E2530');
      px(ctx, sx + 2, gy - 26, 38, 3, '#64748B');
      px(ctx, sx + 11, gy - 21, 2, 18, '#18202B');
      px(ctx, sx + 20, gy - 21, 2, 18, '#364152');
      px(ctx, sx + 29, gy - 21, 2, 18, '#18202B');
      px(ctx, sx + 16, gy - 13, 6, 3, '#121821');
      break;
    }

    case 'garbage_mound': {
      drawTrashBag(ctx, sx + 2, gy - 20, 21, 20);
      drawTrashBag(ctx, sx + 55, gy - 21, 21, 21);
      px(ctx, sx + 64, gy - 18, 9, 18, '#0F141D');
      px(ctx, sx + 66, gy - 16, 6, 15, '#1E2736');
      break;
    }

    case 'wooden_bench': {
      px(ctx, sx, gy - 14, shelter.width, 3, '#3C2B1F');
      px(ctx, sx + 5, gy - 11, 4, 11, '#151B24');
      px(ctx, sx + shelter.width - 9, gy - 11, 4, 11, '#151B24');
      break;
    }

    case 'wooden_table': {
      px(ctx, sx, gy - 36, shelter.width, 6, '#543F2F');
      px(ctx, sx, gy - 36, shelter.width, 2, '#6E533E');
      px(ctx, sx, gy - 31, shelter.width, 2, '#312319');
      px(ctx, sx + 5, gy - 30, 4, 30, '#443326');
      px(ctx, sx + shelter.width - 9, gy - 30, 4, 30, '#443326');
      break;
    }

    case 'canvas_tent': {
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 15; row < shelter.height; row++) {
        const t = (row - 15) / (shelter.height - 15);
        const flapEdge = Math.floor(26 * t);
        px(ctx, mid - flapEdge - 6, gy - shelter.height + row, 7, 1, '#35433A');
        px(ctx, mid + flapEdge - 1, gy - shelter.height + row, 7, 1, '#1D2520');
      }
      px(ctx, sx - 3, gy - 3, 6, 3, '#475569');
      px(ctx, sx + shelter.width - 3, gy - 3, 6, 3, '#475569');
      break;
    }

    case 'bus_stop': {
      px(ctx, sx + 3, gy - 82, 4, 82, '#2A3546');
      px(ctx, sx + 4, gy - 82, 2, 82, '#475569');
      px(ctx, sx + shelter.width - 7, gy - 82, 4, 82, '#2A3546');
      px(ctx, sx + shelter.width - 6, gy - 82, 2, 82, '#475569');

      const gapStart = shelter.roofGap ? shelter.roofGap[0] : 63;
      const gapEnd = shelter.roofGap ? shelter.roofGap[1] : 90;
      px(ctx, sx - 4, gy - 93, gapStart + 4, 12, '#1E2633');
      px(ctx, sx - 3, gy - 95, gapStart + 2, 3, '#334155');
      px(ctx, sx + gapEnd, gy - 93, shelter.width - gapEnd + 4, 12, '#1E2633');
      px(ctx, sx + gapEnd, gy - 95, shelter.width - gapEnd + 3, 3, '#334155');
      px(ctx, sx + gapStart, gy - 87, gapEnd - gapStart, 3, '#141A24');
      px(ctx, sx + gapStart, gy - 93, 6, 4, '#2D394B');
      px(ctx, sx + gapEnd - 6, gy - 92, 6, 6, '#2D394B');

      for (let rx = sx; rx < sx + shelter.width; rx += 10) {
        if (rx - sx >= gapStart - 3 && rx - sx <= gapEnd) continue;
        px(ctx, rx, gy - 90, 2, 9, '#121821');
      }
      break;
    }
  }
}

function drawTrashBag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x + 3, y + 3, w - 6, h - 3, '#0D1219');
  px(ctx, x, y + 7, w, h - 7, '#0D1219');
  px(ctx, x + Math.floor(w / 2) - 3, y, 6, 4, '#17202B');
  px(ctx, x + 4, y + 7, Math.max(3, Math.floor(w * 0.3)), 3, '#2B384B');
  px(ctx, x + 3, y + 12, 3, 6, '#1F2A3A');
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  char: Character,
  camX: number,
  isSelected: boolean
) {
  const cx = Math.round(char.x - camX);
  const cy = Math.round(char.y);
  if (cx < -64 || cx > VIEW_WIDTH + 64) return;

  ctx.save();
  ctx.translate(cx, cy);
  if (char.facing === -1) {
    ctx.scale(-1, 1);
  }

  switch (char.kind) {
    case 'human_dark':
    case 'human_yellow':
      drawHumanSprite(ctx, char);
      break;
    case 'sleeper':
      drawSleeperSprite(ctx, char);
      break;
    case 'couple':
      drawCoupleSprite(ctx, char);
      break;
    case 'dog':
      drawDogSprite(ctx, char);
      break;
    case 'cat':
      drawCatSprite(ctx, char);
      break;
    case 'bird':
      drawBirdSprite(ctx, char);
      break;
  }

  // Cigarette & pulsing orange ember when smoking!
  if (char.isSmoking && char.pose !== 'sleeping' && (char.kind.startsWith('human') || char.kind === 'sleeper' || char.kind === 'couple')) {
    const cigY = char.pose === 'resting' ? -33 : char.pose === 'laying' ? -9 : -37;
    const cigX = char.pose === 'laying' ? -22 : 5;
    px(ctx, cigX, cigY, 4, 1, '#E2E8F0');
    const puffGlow = Math.sin(char.animTime * 3.5) > 0.3;
    px(ctx, cigX + (char.pose === 'laying' ? -1 : 4), cigY, 2, 1, puffGlow ? '#FB923C' : '#EA580C');
  }

  ctx.restore();

  if (char.interactionIcon && (char.interactionTimer ?? 0) > 0) {
    const bubbleY =
      cy -
      (char.kind === 'bird'
        ? 27
        : char.kind.startsWith('human') || char.kind === 'couple' || char.kind === 'sleeper'
          ? 57
          : 36);
    drawInteractionBubble(ctx, cx, bubbleY, char.interactionIcon);
  }

  if (isSelected) {
    const markerY =
      cy -
      (char.kind.startsWith('human') || char.kind === 'couple' || char.kind === 'sleeper'
        ? 60
        : char.kind === 'bird'
          ? 24
          : 33);
    px(ctx, cx - 3, markerY - 5, 7, 2, '#FBBF24');
    px(ctx, cx - 2, markerY - 3, 5, 2, '#FBBF24');
    px(ctx, cx, markerY - 1, 2, 1, '#FBBF24');
    if (char.stayPut) {
      px(ctx, cx + 6, markerY - 5, 3, 3, '#38BDF8');
    }
  }
}

export function drawSmokePuffs(
  ctx: CanvasRenderingContext2D,
  puffs: SmokePuff[],
  camX: number
) {
  for (const p of puffs) {
    const sx = Math.round(p.x - camX);
    const sy = Math.round(p.y);
    if (sx < -12 || sx > VIEW_WIDTH + 12) continue;
    const alpha = Math.max(0, (p.life / p.maxLife) * 0.52);
    ctx.fillStyle = `rgba(203, 213, 225, ${alpha.toFixed(2)})`;
    ctx.fillRect(sx, sy, Math.round(p.size), Math.round(p.size));
  }
}

function drawInteractionBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  icon: InteractionIcon
) {
  px(ctx, cx - 7, by - 13, 15, 11, '#0F172A');
  px(ctx, cx - 6, by - 12, 13, 9, '#1E293B');
  px(ctx, cx - 1, by - 2, 3, 3, '#0F172A');

  if (icon === 'coffee') {
    px(ctx, cx - 3, by - 9, 6, 4, '#FDE68A');
    px(ctx, cx + 3, by - 9, 2, 3, '#F59E0B');
  } else if (icon === 'chat') {
    px(ctx, cx - 4, by - 8, 2, 2, '#E2E8F0');
    px(ctx, cx, by - 8, 2, 2, '#E2E8F0');
    px(ctx, cx + 4, by - 8, 2, 2, '#E2E8F0');
  } else if (icon === 'shiver') {
    px(ctx, cx - 3, by - 9, 3, 3, '#7DD3FC');
    px(ctx, cx + 1, by - 9, 3, 3, '#7DD3FC');
  } else if (icon === 'umbrella') {
    px(ctx, cx - 4, by - 10, 9, 3, '#F59E0B');
    px(ctx, cx, by - 7, 1, 3, '#94A3B8');
  } else if (icon === 'sleep_z') {
    px(ctx, cx - 3, by - 10, 4, 1, '#94A3B8');
    px(ctx, cx - 1, by - 9, 2, 2, '#94A3B8');
    px(ctx, cx - 3, by - 7, 4, 1, '#94A3B8');
  }
}

function drawSleeperSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const bagMain = '#2E4034';
  const bagDark = '#1C2820';
  const bagRim = '#4C6453';
  const coat = char.wearingRaincoat ? '#EAB308' : '#3F322A';
  const skin = '#C99676';
  const beard = '#94A3B8';
  const beanie = '#7C2D12';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.5) > 0.2 ? -1 : 0;
    sp(ctx, -14, -1, 29, 1, '#3B2C1F');
    sp(ctx, -10, -7 + breath, 24, 6, bagMain);
    sp(ctx, -9, -8 + breath, 20, 2, bagRim);
    sp(ctx, -10, -3, 24, 2, bagDark);
    sp(ctx, -2, -7 + breath, 1, 5, bagDark);
    sp(ctx, 5, -7 + breath, 1, 5, bagDark);
    sp(ctx, -15, -7, 6, 5, skin);
    sp(ctx, -16, -8, 5, 3, beanie);
    sp(ctx, -14, -3, 4, 2, beard);
    if (char.pose === 'sleeping') sp(ctx, -13, -5, 2, 1, '#473024');
    else sp(ctx, -12, -6, 1, 1, '#0F172A');
    return;
  }

  if (char.pose === 'resting') {
    sp(ctx, -5, -16, 10, 14, bagMain);
    sp(ctx, -5, -16, 3, 14, bagDark);
    sp(ctx, -3, -22, 6, 6, skin);
    sp(ctx, -4, -24, 6, 3, beanie);
    sp(ctx, 0, -18, 4, 3, beard);
    sp(ctx, 1, -20, 1, 1, '#111827');
    if (char.hasUmbrella) drawOpenUmbrella(ctx, 0, -28, 'slate');
    return;
  }

  const frame = Math.floor(char.animTime * 5.8) % 4;
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const legA = frame === 0 ? -2 : frame === 2 ? 2 : 0;
  sp(ctx, -1 - legA, -8, 3, 7, '#1E293B');
  sp(ctx, -1 + legA, -8, 3, 7, '#334155');
  sp(ctx, -1 + legA, -2, 4, 2, '#0F131A');
  sp(ctx, -4, -20 + bob, 8, 12, coat);
  sp(ctx, -7, -19 + bob, 4, 8, bagMain);
  sp(ctx, -7, -19 + bob, 4, 2, bagRim);
  sp(ctx, -3, -26 + bob, 6, 6, skin);
  sp(ctx, -4, -28 + bob, 6, 3, beanie);
  sp(ctx, 0, -22 + bob, 3, 2, beard);
  if (char.hasUmbrella) drawOpenUmbrella(ctx, 1, -30 + bob, 'slate');
}

function drawCoupleSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const coatA = char.wearingRaincoat ? '#EAB308' : '#283244';
  const coatB = '#6D2832';
  const skin = '#D6A382';
  const pants = '#1E293B';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.7) > 0.2 ? -1 : 0;
    sp(ctx, -12, -7 + breath, 22, 6, coatA);
    sp(ctx, -9, -9 + breath, 18, 4, coatB);
    sp(ctx, -16, -7, 5, 5, skin);
    sp(ctx, -11, -9, 5, 4, skin);
    sp(ctx, -17, -8, 5, 2, '#1F1612');
    sp(ctx, -12, -10, 5, 2, '#3B2318');
    if (char.hasUmbrella) sp(ctx, -10, -1, 20, 1, '#475569');
    return;
  }

  if (char.pose === 'resting') {
    sp(ctx, -6, -24, 5, 5, skin);
    sp(ctx, -7, -25, 5, 2, '#1F1612');
    sp(ctx, -7, -19, 7, 10, coatA);
    sp(ctx, 1, -23, 5, 5, skin);
    sp(ctx, 0, -24, 6, 3, '#3B2318');
    sp(ctx, 0, -18, 7, 9, coatB);
    sp(ctx, -4, -9, 11, 4, pants);
    sp(ctx, 3, -7, 3, 6, pants);
    if (char.hasUmbrella) drawWideSharedUmbrella(ctx, -1, -29);
    return;
  }

  const frame = Math.floor(char.animTime * 6.0) % 4;
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const legA = frame === 0 ? -2 : frame === 2 ? 2 : 0;

  sp(ctx, -5 - legA, -8, 3, 7, '#131B28');
  sp(ctx, -5 + legA, -8, 3, 7, pants);
  sp(ctx, -8, -19 + bob, 7, 11, coatB);
  sp(ctx, -7, -25 + bob, 5, 5, skin);
  sp(ctx, -8, -26 + bob, 6, 3, '#3B2318');

  sp(ctx, 1 - legA, -9, 3, 8, '#131B28');
  sp(ctx, 1 + legA, -9, 3, 8, pants);
  sp(ctx, -1, -21 + bob, 7, 12, coatA);
  sp(ctx, 0, -27 + bob, 5, 5, skin);
  sp(ctx, -1, -28 + bob, 6, 3, '#1F1612');

  if (char.hasUmbrella) drawWideSharedUmbrella(ctx, -1, -30 + bob);
}

function drawWideSharedUmbrella(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  sp(ctx, ox + 2, oy + 4, 1, 13, '#64748B');
  sp(ctx, ox + 1, oy + 16, 2, 2, '#92400E');
  sp(ctx, ox + 2, oy - 3, 1, 2, '#94A3B8');
  sp(ctx, ox - 7, oy - 2, 19, 2, '#B45309');
  sp(ctx, ox - 12, oy, 29, 2, '#D97706');
  sp(ctx, ox - 15, oy + 2, 35, 2, '#92400E');
  sp(ctx, ox - 16, oy + 4, 37, 1, '#451A03');
}

function drawHumanSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const yellowCoat = char.wearingRaincoat;
  const coatMain = yellowCoat ? '#EAB308' : '#2A3342';
  const coatDark = yellowCoat ? '#A16207' : '#181E28';
  const coatLight = yellowCoat ? '#FDE047' : '#3E4B5E';
  const pants = '#1E293B';
  const skin = '#D6A382';
  const hair = '#291D18';
  const boot = '#0F131A';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.8) > 0.2 ? -1 : 0;
    if (char.pose === 'laying') {
      sp(ctx, -14, -6, 26, 5, coatMain);
      sp(ctx, -14, -3, 26, 2, coatDark);
      sp(ctx, 11, -6, 4, 5, boot);
      sp(ctx, -19, -8, 6, 6, skin);
      sp(ctx, -20, -9, 6, 3, hair);
      sp(ctx, -15, -6, 1, 1, '#111827');
      if (char.hasUmbrella) sp(ctx, -12, -1, 20, 1, '#475569');
    } else {
      sp(ctx, -11, -7 + breath, 18, 6, coatMain);
      sp(ctx, -10, -4, 17, 3, coatDark);
      sp(ctx, 5, -5, 6, 4, pants);
      sp(ctx, 10, -5, 3, 4, boot);
      sp(ctx, -16, -6, 6, 5, skin);
      sp(ctx, -17, -7, 5, 3, hair);
      sp(ctx, -13, -4, 2, 1, '#573B2E');
      if (char.hasUmbrella) {
        sp(ctx, -12, -1, 20, 1, '#475569');
        sp(ctx, 8, -2, 2, 2, '#92400E');
      }
    }
    return;
  }

  if (char.pose === 'resting') {
    sp(ctx, -3, -24, 6, 6, skin);
    sp(ctx, -4, -25, 6, 3, hair);
    sp(ctx, 1, -22, 1, 1, '#111827');
    sp(ctx, -4, -18, 8, 10, coatMain);
    sp(ctx, -4, -18, 2, 10, coatDark);
    sp(ctx, 2, -18, 2, 9, coatLight);
    if (yellowCoat) sp(ctx, -5, -19, 3, 4, coatDark);
    sp(ctx, -2, -9, 8, 4, pants);
    sp(ctx, 4, -7, 3, 6, pants);
    sp(ctx, 4, -2, 4, 2, boot);
    if (char.hasUmbrella) drawOpenUmbrella(ctx, 0, -28, char.wearingRaincoat ? 'amber' : 'slate');
    return;
  }

  const lean = char.strugglingInWind ? 2 : 0;
  const frame = Math.floor(char.animTime * (char.strugglingInWind ? 9 : 6.5)) % 4;
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const legA = frame === 0 ? -3 : frame === 2 ? 3 : 0;
  const legB = -legA;

  sp(ctx, -1 + legB, -9, 3, 8, '#131B28');
  sp(ctx, -1 + legB, -2, 4, 2, boot);
  sp(ctx, -1 + legA, -9, 3, 8, pants);
  sp(ctx, -1 + legA, -2, 4, 2, boot);

  sp(ctx, -4 + Math.floor(lean / 2), -21 + bob, 8, 13, coatMain);
  sp(ctx, -4 + Math.floor(lean / 2), -21 + bob, 2, 13, coatDark);
  sp(ctx, 2 + Math.floor(lean / 2), -21 + bob, 2, 12, coatLight);
  if (yellowCoat) sp(ctx, -5 + Math.floor(lean / 2), -22 + bob, 3, 4, coatDark);

  sp(ctx, -3 + lean, -27 + bob, 6, 6, skin);
  sp(ctx, -4 + lean, -28 + bob, 6, 3, hair);
  sp(ctx, 1 + lean, -25 + bob, 1, 1, '#111827');

  const armSwing = frame === 0 ? 2 : frame === 2 ? -2 : 0;
  sp(ctx, -1 + (char.hasUmbrella ? 2 : armSwing) + Math.floor(lean / 2), -19 + bob, 2, 7, coatLight);

  if (char.hasUmbrella) {
    drawOpenUmbrella(ctx, 1 + lean, -30 + bob, char.wearingRaincoat ? 'amber' : 'slate');
  }
}

function drawOpenUmbrella(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  palette: 'amber' | 'slate'
) {
  sp(ctx, ox + 1, oy + 4, 1, 12, '#64748B');
  sp(ctx, ox, oy + 15, 2, 2, '#92400E');
  sp(ctx, ox + 1, oy - 3, 1, 2, '#94A3B8');

  const cTop = palette === 'amber' ? '#D97706' : '#334155';
  const cMid = palette === 'amber' ? '#F59E0B' : '#475569';
  const cBot = palette === 'amber' ? '#B45309' : '#1E293B';
  const cRim = palette === 'amber' ? '#451A03' : '#0F172A';

  sp(ctx, ox - 5, oy - 2, 13, 2, cTop);
  sp(ctx, ox - 9, oy, 21, 2, cMid);
  sp(ctx, ox - 11, oy + 2, 25, 2, cBot);
  sp(ctx, ox - 12, oy + 4, 27, 1, cRim);
}

function drawDogSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const fur = '#9C7248';
  const furDark = '#6B4C2E';
  const furLight = '#BD8E5E';
  const ear = '#4A331D';

  if (char.pose === 'sleeping' || char.pose === 'laying') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.9) > 0.2 ? -1 : 0;
    sp(ctx, -8, -6 + breath, 14, 6, char.wearingRaincoat ? '#EAB308' : fur);
    sp(ctx, -6, -7 + breath, 10, 2, char.wearingRaincoat ? '#FDE047' : furLight);
    sp(ctx, -8, -2, 14, 2, furDark);
    sp(ctx, 3, -6, 6, 5, fur);
    sp(ctx, 8, -4, 3, 3, furDark);
    sp(ctx, 10, -4, 1, 1, '#090C11');
    sp(ctx, 4, -6, 2, 3, ear);
    if (char.pose === 'laying') sp(ctx, 7, -5, 1, 1, '#090C11');
    else sp(ctx, 6, -4, 2, 1, '#3B2816');
    return;
  }

  if (char.pose === 'resting') {
    const tailWag = Math.sin(char.animTime * 5) > 0 ? -1 : 0;
    sp(ctx, -6, -7, 7, 7, char.wearingRaincoat ? '#EAB308' : fur);
    sp(ctx, -3, -10, 7, 7, char.wearingRaincoat ? '#EAB308' : fur);
    sp(ctx, 0, -14, 6, 5, furLight);
    sp(ctx, 5, -12, 3, 3, furDark);
    sp(ctx, 7, -12, 1, 1, '#090C11');
    sp(ctx, 1, -14, 2, 4, ear);
    sp(ctx, 4, -13, 1, 1, '#090C11');
    sp(ctx, 2, -5, 2, 5, furDark);
    sp(ctx, 4, -5, 2, 5, fur);
    sp(ctx, -8, -4 + tailWag, 3, 2, furDark);
    if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 0, -19);
    return;
  }

  const frame = Math.floor(char.animTime * 8) % 4;
  const stepA = frame === 0 ? -2 : frame === 2 ? 2 : 0;
  const stepB = -stepA;
  const bob = frame % 2 === 1 ? -1 : 0;

  sp(ctx, -11, -10 + bob, 4, 2, furDark);
  sp(ctx, -8, -10 + bob, 14, 6, char.wearingRaincoat ? '#EAB308' : fur);
  sp(ctx, -7, -11 + bob, 11, 2, char.wearingRaincoat ? '#FDE047' : furLight);
  sp(ctx, 4, -14 + bob, 6, 5, fur);
  sp(ctx, 9, -12 + bob, 3, 3, furDark);
  sp(ctx, 11, -12 + bob, 1, 1, '#090C11');
  sp(ctx, 5, -14 + bob, 2, 4, ear);
  sp(ctx, 8, -13 + bob, 1, 1, '#090C11');
  sp(ctx, -7 + stepA, -4, 2, 4, furDark);
  sp(ctx, -4 + stepB, -4, 2, 4, fur);
  sp(ctx, 2 + stepB, -4, 2, 4, furDark);
  sp(ctx, 4 + stepA, -4, 2, 4, fur);
  if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 1, -19 + bob);
}

function drawCatSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const grey = '#64748B';
  const dark = '#334155';
  const light = '#94A3B8';

  if (char.pose === 'sleeping' || char.pose === 'laying') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 2.1) > 0.2 ? -1 : 0;
    sp(ctx, -6, -5 + breath, 11, 5, char.wearingRaincoat ? '#EAB308' : grey);
    sp(ctx, -4, -6 + breath, 7, 2, char.wearingRaincoat ? '#FDE047' : light);
    sp(ctx, -7, -2, 8, 2, dark);
    sp(ctx, 2, -6, 5, 4, grey);
    sp(ctx, 2, -8, 1, 2, dark);
    sp(ctx, 5, -8, 1, 2, dark);
    if (char.pose === 'laying') sp(ctx, 5, -5, 1, 1, '#FDE047');
    else sp(ctx, 4, -4, 2, 1, '#1E293B');
    return;
  }

  if (char.pose === 'resting') {
    const tailTip = Math.sin(char.animTime * 2.4) > 0.4 ? 1 : 0;
    sp(ctx, -4, -6, 6, 6, char.wearingRaincoat ? '#EAB308' : grey);
    sp(ctx, -2, -9, 5, 6, char.wearingRaincoat ? '#EAB308' : grey);
    sp(ctx, -1, -13, 5, 4, light);
    sp(ctx, -1, -15, 1, 2, dark);
    sp(ctx, 3, -15, 1, 2, dark);
    sp(ctx, 2, -12, 1, 1, '#FDE047');
    sp(ctx, 1, -5, 2, 5, light);
    sp(ctx, -6, -2 + tailTip, 3, 2, dark);
    if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 0, -19);
    return;
  }

  const frame = Math.floor(char.animTime * 7.5) % 4;
  const sA = frame === 0 ? -2 : frame === 2 ? 2 : 0;
  const sB = -sA;
  sp(ctx, -8, -10, 2, 5, dark);
  sp(ctx, -9, -12, 2, 2, grey);
  sp(ctx, -6, -8, 10, 4, char.wearingRaincoat ? '#EAB308' : grey);
  sp(ctx, -5, -9, 8, 2, char.wearingRaincoat ? '#FDE047' : light);
  sp(ctx, 3, -11, 5, 4, grey);
  sp(ctx, 3, -13, 1, 2, dark);
  sp(ctx, 6, -13, 1, 2, dark);
  sp(ctx, 6, -10, 1, 1, '#FDE047');
  sp(ctx, -5 + sA, -4, 1, 4, dark);
  sp(ctx, -3 + sB, -4, 1, 4, grey);
  sp(ctx, 1 + sB, -4, 1, 4, dark);
  sp(ctx, 3 + sA, -4, 1, 4, grey);
  if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 0, -17);
}

function drawMiniPetUmbrella(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  sp(ctx, ox, oy + 2, 1, 9, '#64748B');
  sp(ctx, ox - 4, oy, 9, 2, '#F59E0B');
  sp(ctx, ox - 6, oy + 2, 13, 1, '#B45309');
}

function drawBirdSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const feather = char.wearingRaincoat ? '#D97706' : '#786250';
  const chest = char.wearingRaincoat ? '#FDE047' : '#A89684';
  const wing = '#4D3D30';
  const beak = '#D97706';

  if (char.pose === 'sleeping') {
    const breath = Math.sin(char.animTime * 2.5) > 0.3 ? -1 : 0;
    sp(ctx, -4, -4 + breath, 7, 4, feather);
    sp(ctx, -2, -5 + breath, 4, 2, wing);
    sp(ctx, 1, -3, 2, 1, chest);
    return;
  }

  if (char.pose === 'laying') {
    sp(ctx, -4, -4, 7, 4, feather);
    sp(ctx, -1, -6, 4, 3, feather);
    sp(ctx, 3, -5, 2, 1, beak);
    sp(ctx, 1, -5, 1, 1, '#090C11');
    return;
  }

  if (char.pose === 'resting') {
    sp(ctx, -5, -4, 3, 2, wing);
    sp(ctx, -3, -6, 5, 4, feather);
    sp(ctx, -1, -5, 3, 3, chest);
    sp(ctx, 0, -9, 4, 4, feather);
    sp(ctx, 4, -8, 2, 1, beak);
    sp(ctx, 2, -8, 1, 1, '#090C11');
    sp(ctx, -1, -2, 1, 2, '#334155');
    sp(ctx, 1, -2, 1, 2, '#334155');
    if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 0, -14);
    return;
  }

  const hop = Math.abs(Math.sin(char.animTime * 10)) > 0.55 ? -2 : 0;
  sp(ctx, -5, -4 + hop, 3, 2, wing);
  sp(ctx, -3, -6 + hop, 5, 4, feather);
  sp(ctx, 0, -9 + hop, 4, 4, feather);
  sp(ctx, 4, -8 + hop, 2, 1, beak);
  sp(ctx, 2, -8 + hop, 1, 1, '#090C11');
  sp(ctx, -1, -2, 1, 2, '#334155');
  sp(ctx, 1, -2, 1, 2, '#334155');
  if (char.hasUmbrella) drawMiniPetUmbrella(ctx, 0, -14 + hop);
}

export function drawBlownUmbrellas(
  ctx: CanvasRenderingContext2D,
  umbrellas: BlownUmbrella[],
  camX: number
) {
  for (const u of umbrellas) {
    const sx = Math.round(u.x - camX);
    const sy = Math.round(u.y);
    if (sx < -30 || sx > VIEW_WIDTH + 30) continue;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(u.angle);
    const col = u.palette === 'amber' ? '#F59E0B' : '#475569';
    px(ctx, -10, -3, 20, 3, col);
    px(ctx, -13, -6, 4, 3, col);
    px(ctx, 9, -6, 4, 3, col);
    px(ctx, 0, -1, 2, 13, '#94A3B8');
    ctx.restore();
  }
}

export function drawFloatingLeaves(
  ctx: CanvasRenderingContext2D,
  leaves: FloatingLeaf[],
  camX: number
) {
  for (const l of leaves) {
    const sx = Math.round(l.x - camX);
    const sy = Math.round(l.y);
    if (sx < -15 || sx > VIEW_WIDTH + 15) continue;
    px(ctx, sx, sy, 3, 2, l.color);
  }
}

export function drawRainAndSplashes(
  ctx: CanvasRenderingContext2D,
  raindrops: Raindrop[],
  splashes: SplashParticle[],
  camX: number,
  windX: number,
  weather: WeatherMode,
  flashAlpha: number
) {
  const mistAlpha = WEATHER_PRESETS[weather].mistOpacity;
  if (mistAlpha > 0.03) {
    ctx.fillStyle = `rgba(148, 163, 184, ${mistAlpha.toFixed(2)})`;
    ctx.fillRect(0, GROUND_Y - 28, VIEW_WIDTH, 52);
  }

  for (const d of raindrops) {
    const sx = Math.round(d.x - camX);
    if (sx < -25 || sx > VIEW_WIDTH + 25) continue;
    const sy = Math.round(d.y);
    const dx = Math.round((windX * d.length) / 280);

    const flashBoost = flashAlpha * 0.3;
    ctx.strokeStyle =
      d.layer === 'fg'
        ? `rgba(186, 214, 248, ${Math.min(0.95, d.alpha + flashBoost).toFixed(2)})`
        : `rgba(122, 152, 194, ${Math.min(0.75, d.alpha * 0.55 + flashBoost * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + 0.5, sy + 0.5);
    ctx.lineTo(sx + dx + 0.5, sy + d.length + 0.5);
    ctx.stroke();
  }

  for (const s of splashes) {
    const sx = Math.round(s.x - camX);
    const sy = Math.round(s.y);
    if (sx < -6 || sx > VIEW_WIDTH + 6) continue;
    ctx.fillStyle = s.color;
    ctx.fillRect(sx, sy, 1, 1);
  }
}
