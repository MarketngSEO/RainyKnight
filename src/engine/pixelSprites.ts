import type {
  ActiveWindowRef,
  BalconyDef,
  BlownUmbrella,
  BuildingDef,
  Character,
  FloatingLeaf,
  FlyingDebris,
  InteractionIcon,
  JunkProp,
  LightningBolt,
  LightningImpact,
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
  const cloudDark =
    town.id === 'junky_town'
      ? '#101928'
      : town.id === 'harbor_pier' || town.id === 'coastal_lighthouse'
        ? '#0E1926'
        : town.id === 'metro_overpass'
          ? '#111622'
          : town.id === 'old_market'
            ? '#131826'
            : town.id === 'hillside_station'
              ? '#0A1220'
              : town.id === 'iron_junction'
                ? '#0B0F18'
                : town.id === 'pinewood_depot' || town.id === 'botanical_greenhouse'
                  ? '#0D1C22'
                  : town.id === 'neon_chinatown'
                    ? '#170E16'
                    : town.id === 'abandoned_amusement'
                      ? '#131020'
                      : town.id === 'subterranean_terminal'
                        ? '#09101E'
                        : '#080F1D';
  const cloudMid =
    town.id === 'junky_town'
      ? '#172235'
      : town.id === 'harbor_pier' || town.id === 'coastal_lighthouse'
        ? '#172638'
        : town.id === 'metro_overpass'
          ? '#1A2132'
          : town.id === 'old_market'
            ? '#1B2234'
            : town.id === 'hillside_station'
              ? '#111C30'
              : town.id === 'iron_junction'
                ? '#151C2B'
                : town.id === 'pinewood_depot' || town.id === 'botanical_greenhouse'
                  ? '#162E32'
                  : town.id === 'neon_chinatown'
                    ? '#231622'
                    : town.id === 'abandoned_amusement'
                      ? '#1D1830'
                      : town.id === 'subterranean_terminal'
                        ? '#111B30'
                        : '#0E172A';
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
    ctx.fillStyle = `rgba(186, 214, 255, ${(flashAlpha * 0.48).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, skyBottom);
  }

  // Multi-layered pixel lightning bolts (sky-only or world-targeted)
  for (const bolt of bolts) {
    const alpha = Math.min(1, bolt.life / bolt.maxLife);
    const parallaxShift = bolt.isWorldSpace ? camX : camX * 0.3;
    for (let idx = 0; idx < bolt.segments.length; idx++) {
      const seg = bolt.segments[idx];
      const isMain = idx < 11;
      const sx1 = Math.round(seg.x1 - parallaxShift);
      const sy1 = Math.round(seg.y1);
      const sx2 = Math.round(seg.x2 - parallaxShift);
      const sy2 = Math.round(seg.y2);
      const steps = Math.max(Math.abs(sx2 - sx1), Math.abs(sy2 - sy1), 1);
      for (let s = 0; s <= steps; s++) {
        const bx = Math.round(sx1 + ((sx2 - sx1) * s) / steps);
        const by = Math.round(sy1 + ((sy2 - sy1) * s) / steps);
        if (bx < -20 || bx > VIEW_WIDTH + 20) continue;
        if (isMain) {
          ctx.fillStyle = `rgba(56, 189, 248, ${(alpha * 0.52).toFixed(2)})`;
          ctx.fillRect(bx - 1, by - 1, 4, 4);
        }
        ctx.fillStyle = `rgba(240, 249, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(bx, by, isMain ? 2 : 1, isMain ? 2 : 1);
      }
    }
  }

  // Far parallax skyline silhouettes with detailed rooftop structures & beacons
  const parallaxX = Math.floor(camX * 0.28);
  const farColor =
    flashAlpha > 0.25
      ? '#1B2538'
      : town.id === 'junky_town'
        ? '#121925'
        : town.id === 'harbor_pier' || town.id === 'coastal_lighthouse'
          ? '#0F1A27'
          : town.id === 'metro_overpass'
            ? '#121722'
            : town.id === 'old_market'
              ? '#151B28'
              : town.id === 'hillside_station'
                ? '#0D1524'
                : town.id === 'iron_junction'
                  ? '#121722'
                  : town.id === 'pinewood_depot' || town.id === 'botanical_greenhouse'
                    ? '#102123'
                    : town.id === 'neon_chinatown'
                      ? '#19101A'
                      : town.id === 'abandoned_amusement'
                        ? '#151224'
                        : town.id === 'subterranean_terminal'
                          ? '#0C1422'
                          : '#0A101B';

  if (town.hasHarborHorizon) {
    // Distant dark harbor bay, cargo cranes, lighthouse beacon & coastal mist
    const seaTop = skyBottom - 56;
    px(ctx, 0, seaTop, VIEW_WIDTH, 56, '#09131E');
    px(ctx, 0, seaTop, VIEW_WIDTH, 2, '#1E344A');
    for (let sx = 12; sx < VIEW_WIDTH; sx += 44) {
      const rippleShift = Math.round(Math.sin(timeSec * 2.1 + sx) * 2);
      px(ctx, sx + rippleShift, seaTop + 9, 18, 1, '#2D4B66');
      px(ctx, sx + 14 - rippleShift, seaTop + 18, 12, 1, '#1E364D');
    }

    // Distant harbor cranes & breakwater warehouse silhouettes
    for (let i = 0; i < 6; i++) {
      const cx = i * 180 - (parallaxX % 180) + 20;
      px(ctx, cx, seaTop - 44, 6, 44, '#0C1622');
      px(ctx, cx + 22, seaTop - 36, 5, 36, '#0C1622');
      px(ctx, cx - 10, seaTop - 46, 54, 4, '#0C1622');
      px(ctx, cx + 34, seaTop - 52, 24, 3, '#152436');
      px(ctx, cx + 10, seaTop - 20, 44, 20, '#0B141E');
    }

    // Coastal Lighthouse with sweeping fog-piercing amber beam
    const lhX = 560 - Math.floor(camX * 0.16);
    const lhY = seaTop - 78;
    px(ctx, lhX - 5, lhY + 26, 16, 52, '#0D1724');
    px(ctx, lhX - 3, lhY + 10, 12, 18, '#17283B');
    px(ctx, lhX - 1, lhY + 2, 8, 8, '#FDE68A');
    px(ctx, lhX - 4, lhY, 14, 3, '#0B121C');
    const sweep = Math.sin(timeSec * 0.9);
    if (sweep > -0.35) {
      const beamAlpha = (0.08 + Math.max(0, sweep) * 0.12).toFixed(2);
      const beamDir = sweep >= 0 ? 1 : -1;
      ctx.fillStyle = `rgba(253, 224, 71, ${beamAlpha})`;
      ctx.beginPath();
      ctx.moveTo(lhX + 3, lhY + 5);
      ctx.lineTo(lhX + beamDir * 240, lhY - 26);
      ctx.lineTo(lhX + beamDir * 240, lhY + 34);
      ctx.closePath();
      ctx.fill();
    }

    // Sea mist band
    ctx.fillStyle = 'rgba(148, 178, 204, 0.16)';
    ctx.fillRect(0, skyBottom - 44, VIEW_WIDTH, 44);
  } else if (town.hasForestHorizon) {
    // Layered misty evergreen pine ridges & timber watchtower silhouette
    const fShift = Math.floor(camX * 0.16);
    for (let i = -1; i < 16; i++) {
      const tx = i * 56 - (fShift % 56);
      const th = 72 + ((i * 23) % 44);
      for (let tier = 0; tier < 4; tier++) {
        const ty = skyBottom - th + tier * 15;
        const tw = 16 + tier * 11;
        px(ctx, tx + 24 - Math.floor(tw / 2), ty, tw, 15, '#0B1720');
      }
      px(ctx, tx + 22, skyBottom - 18, 4, 18, '#081016');
    }
    const nearPineShift = Math.floor(camX * 0.28);
    for (let i = -1; i < 14; i++) {
      const tx = i * 68 - (nearPineShift % 68) + 18;
      const th = 54 + ((i * 17) % 30);
      for (let tier = 0; tier < 3; tier++) {
        const ty = skyBottom - th + tier * 14;
        const tw = 14 + tier * 10;
        px(ctx, tx + 20 - Math.floor(tw / 2), ty, tw, 14, '#0F212D');
      }
    }
    ctx.fillStyle = 'rgba(167, 201, 219, 0.17)';
    ctx.fillRect(0, skyBottom - 40, VIEW_WIDTH, 40);
  } else if (town.hasMountainHorizon) {
    const mShift = Math.floor(camX * 0.16);
    for (let i = -1; i < 6; i++) {
      const mx = i * 210 - (mShift % 210);
      const peakH = 128 + ((i * 31) % 44);
      for (let row = 0; row < peakH; row += 3) {
        const w = Math.floor((row / peakH) * 230);
        px(ctx, mx + 105 - Math.floor(w / 2), skyBottom - peakH + row, w, 3, '#0A1220');
      }
      px(ctx, mx + 99, skyBottom - peakH, 12, 3, flashAlpha > 0.2 ? '#475569' : '#18263D');
    }
    for (let i = -1; i < 7; i++) {
      const hx = i * 165 - (parallaxX % 165);
      const hh = 78 + ((i * 19) % 30);
      for (let row = 0; row < hh; row += 3) {
        const w = Math.floor((row / hh) * 185);
        px(ctx, hx + 90 - Math.floor(w / 2), skyBottom - hh + row, w, 3, '#0D1728');
      }
      px(ctx, hx + 64, skyBottom - 36, 4, 5, '#F59E0B');
      px(ctx, hx + 72, skyBottom - 36, 4, 5, '#FBBF24');
      px(ctx, hx + 112, skyBottom - 44, 4, 5, '#D97706');
    }
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillRect(0, skyBottom - 42, VIEW_WIDTH, 42);
  } else if (town.hasCanalHorizon) {
    // Dark canal water basin, arched iron canal bridge & distant waterfront spires
    const canalTop = skyBottom - 48;
    for (let i = 0; i < 12; i++) {
      const bx = i * 140 - (parallaxX % 140) - 30;
      const bh = 88 + ((i * 29) % 58);
      px(ctx, bx, canalTop - bh, 92, bh, farColor);
      px(ctx, bx + 18, canalTop - bh + 18, 5, 7, '#B4761A');
      px(ctx, bx + 54, canalTop - bh + 32, 5, 7, '#9A5B13');
    }
    px(ctx, 0, canalTop, VIEW_WIDTH, 48, '#07111D');
    px(ctx, 0, canalTop, VIEW_WIDTH, 2, '#1D334D');
    for (let rx = 18; rx < VIEW_WIDTH; rx += 54) {
      const shimmer = Math.round(Math.sin(timeSec * 2.5 + rx) * 2);
      px(ctx, rx + shimmer, canalTop + 10, 22, 1, '#D97706');
      px(ctx, rx + 12 - shimmer, canalTop + 22, 16, 1, '#38BDF8');
    }
    // Arched iron canal bridge silhouette
    for (let bx = 80; bx < VIEW_WIDTH; bx += 360) {
      const sx = bx - (Math.floor(camX * 0.32) % 360);
      px(ctx, sx, canalTop - 16, 140, 6, '#0A101A');
      px(ctx, sx + 12, canalTop - 10, 12, 16, '#0A101A');
      px(ctx, sx + 116, canalTop - 10, 12, 16, '#0A101A');
      px(ctx, sx + 4, canalTop - 20, 132, 2, '#24344D');
    }
  } else if (town.hasOceanHorizon) {
    // Crashing gale ocean surf, rocky breakwater bluff & rotating cliffside lighthouse beam
    const seaTop = skyBottom - 54;
    px(ctx, 0, seaTop, VIEW_WIDTH, 54, '#07131E');
    px(ctx, 0, seaTop, VIEW_WIDTH, 2, '#2B4C6B');
    for (let sx = 0; sx < VIEW_WIDTH; sx += 38) {
      const surge = Math.round(Math.sin(timeSec * 2.8 + sx * 0.08) * 3);
      px(ctx, sx + surge, seaTop + 10, 20, 2, '#3B6487');
      px(ctx, sx + 8 - surge, seaTop + 22, 24, 2, '#94A3B8');
      px(ctx, sx + 4 + surge, seaTop + 34, 28, 2, '#CBD5E1');
    }
    // Jagged headland cliff & towering striped lighthouse
    const lhX = 590 - Math.floor(camX * 0.14);
    const lhY = seaTop - 94;
    px(ctx, lhX - 54, seaTop - 16, 120, 22, '#0B131C');
    px(ctx, lhX - 10, lhY + 26, 22, 72, '#1E293B');
    px(ctx, lhX - 10, lhY + 42, 22, 12, '#7F1D1D');
    px(ctx, lhX - 10, lhY + 66, 22, 12, '#7F1D1D');
    px(ctx, lhX - 6, lhY + 8, 14, 18, '#FDE68A');
    px(ctx, lhX - 8, lhY + 4, 18, 4, '#0F172A');
    const sweep = Math.sin(timeSec * 1.15);
    if (sweep > -0.3) {
      const beamAlpha = (0.1 + Math.max(0, sweep) * 0.15).toFixed(2);
      const beamDir = sweep >= 0 ? 1 : -1;
      ctx.fillStyle = `rgba(253, 224, 71, ${beamAlpha})`;
      ctx.beginPath();
      ctx.moveTo(lhX + 1, lhY + 14);
      ctx.lineTo(lhX + beamDir * 320, lhY - 34);
      ctx.lineTo(lhX + beamDir * 320, lhY + 52);
      ctx.closePath();
      ctx.fill();
    }
  } else if (town.hasGreenhouseHorizon) {
    // Misty Victorian glass conservatory domes & weeping park trees in background
    for (let i = -1; i < 6; i++) {
      const gx = i * 240 - (parallaxX % 240);
      px(ctx, gx + 18, skyBottom - 78, 142, 78, '#0D211D');
      px(ctx, gx + 36, skyBottom - 104, 106, 26, '#12322B');
      px(ctx, gx + 62, skyBottom - 122, 54, 18, '#174238');
      for (let pane = 0; pane < 6; pane++) {
        px(ctx, gx + 28 + pane * 21, skyBottom - 70, 14, 52, '#225949');
        if (pane % 2 === 0) {
          px(ctx, gx + 30 + pane * 21, skyBottom - 54, 10, 28, '#34D399');
        }
      }
    }
    ctx.fillStyle = 'rgba(134, 239, 172, 0.1)';
    ctx.fillRect(0, skyBottom - 44, VIEW_WIDTH, 44);
  } else if (town.hasFerrisHorizon) {
    // Giant misty boardwalk Ferris wheel & distant roller coaster crest
    const fwX = 520 - Math.floor(camX * 0.18);
    const fwY = skyBottom - 118;
    const radius = 78;
    // Steel A-frame support legs
    for (let step = 0; step < 96; step += 2) {
      px(ctx, fwX - Math.floor(step * 0.35), fwY + step, 3, 2, '#1E293B');
      px(ctx, fwX + Math.floor(step * 0.35), fwY + step, 3, 2, '#1E293B');
    }
    // Rotating wheel rim, spokes & gondolas
    for (let a = 0; a < 36; a++) {
      const ang = (a / 36) * Math.PI * 2 + timeSec * 0.16;
      const rx = fwX + Math.round(Math.cos(ang) * radius);
      const ry = fwY + Math.round(Math.sin(ang) * radius);
      px(ctx, rx - 1, ry - 1, 3, 3, a % 3 === 0 ? '#EC4899' : '#334155');
      if (a % 3 === 0) {
        // Spoke & gondola cab
        for (let r = 10; r < radius; r += 8) {
          px(ctx, fwX + Math.round(Math.cos(ang) * r), fwY + Math.round(Math.sin(ang) * r), 1, 1, '#334155');
        }
        px(ctx, rx - 4, ry + 1, 8, 6, a % 6 === 0 ? '#FBBF24' : '#4C1D95');
      }
    }
    // Distant boardwalk pier trestle crest
    for (let x = 0; x < VIEW_WIDTH; x += 26) {
      const crest = Math.round(Math.sin((x + parallaxX) * 0.025) * 18);
      px(ctx, x, skyBottom - 48 + crest, 26, 48 - crest, '#0E121D');
      px(ctx, x, skyBottom - 50 + crest, 26, 2, '#334155');
    }
  } else if (town.hasRailYardHorizon) {
    // Industrial ironworks smokestacks, freight cranes & signal gantries
    for (let i = 0; i < 12; i++) {
      const fx = i * 145 - (parallaxX % 145) - 20;
      const fh = 84 + ((i * 31) % 60);
      px(ctx, fx, skyBottom - fh, 86, fh, farColor);
      px(ctx, fx + 12, skyBottom - fh - 38, 9, 38, '#0D1119');
      px(ctx, fx + 34, skyBottom - fh - 48, 8, 48, '#0D1119');
      if (Math.sin(timeSec * 2.0 + i) > 0) {
        px(ctx, fx + 36, skyBottom - fh - 51, 4, 2, '#EF4444');
      }
      for (let wy = skyBottom - fh + 16; wy < skyBottom - 24; wy += 20) {
        px(ctx, fx + 14, wy, 10, 6, '#9A5B13');
        px(ctx, fx + 52, wy, 10, 6, '#B45309');
      }
    }
  } else {
    for (let i = 0; i < 16; i++) {
      const bx = i * 130 - (parallaxX % 130) - 60;
      const bh = 95 + ((i * 37) % 85);
      const bw = 88 + ((i * 23) % 34);
      const by = skyBottom - bh - 16;
      px(ctx, bx, by, bw, bh + 16, farColor);

      if (town.id === 'japan_town') {
        px(ctx, bx - 6, by, bw + 12, 7, farColor);
        px(ctx, bx + 6, by - 7, bw - 12, 7, farColor);
      } else if (town.hasClocktowerHorizon && i % 4 === 2) {
        const tx = bx + Math.floor(bw / 2) - 16;
        const ty = by - 58;
        px(ctx, tx, ty, 32, 58, farColor);
        px(ctx, tx + 6, ty - 22, 20, 22, farColor);
        px(ctx, tx + 13, ty - 38, 6, 16, farColor);
        px(ctx, tx + 7, ty + 10, 18, 18, '#090C11');
        px(ctx, tx + 9, ty + 12, 14, 14, '#FDE68A');
        px(ctx, tx + 15, ty + 14, 2, 6, '#1E293B');
        px(ctx, tx + 15, ty + 19, 5, 2, '#1E293B');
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
  }

  // Elevated Steel Metro Overpass & Passing Illuminated Commuter Train
  if (town.hasOverpass) {
    const railY = Math.round(skyBottom * 0.56);
    const overpassParallax = Math.floor(camX * 0.55);

    for (let pxWorld = 40; pxWorld < 2200; pxWorld += 210) {
      const sx = pxWorld - overpassParallax;
      if (sx < -40 || sx > VIEW_WIDTH + 40) continue;
      px(ctx, sx, railY + 14, 18, skyBottom - railY, '#0B1018');
      px(ctx, sx + 2, railY + 14, 4, skyBottom - railY, '#1C2636');
      px(ctx, sx - 6, railY + 12, 30, 6, '#151D2B');
    }

    const trainCycle = (timeSec * 125) % (VIEW_WIDTH + 540);
    const trainX = Math.round(trainCycle - 320);
    for (let car = 0; car < 3; car++) {
      const cx = trainX + car * 96;
      if (cx > VIEW_WIDTH + 20 || cx + 92 < -20) continue;
      px(ctx, cx, railY - 19, 90, 21, '#080B10');
      px(ctx, cx + 1, railY - 18, 88, 19, '#1F2937');
      px(ctx, cx + 1, railY - 18, 88, 2, '#475569');
      px(ctx, cx + 1, railY - 4, 88, 2, '#B45309');
      for (let w = 0; w < 5; w++) {
        px(ctx, cx + 8 + w * 16, railY - 14, 10, 8, '#FBBF24');
        px(ctx, cx + 10 + w * 16, railY - 13, 6, 5, '#FEF3C7');
      }
    }

    px(ctx, 0, railY + 2, VIEW_WIDTH, 12, '#090D14');
    px(ctx, 0, railY + 3, VIEW_WIDTH, 2, '#334155');
    px(ctx, 0, railY + 12, VIEW_WIDTH, 2, '#1E293B');
    for (let tx = -(overpassParallax % 24); tx < VIEW_WIDTH + 24; tx += 24) {
      px(ctx, tx, railY + 4, 2, 8, '#1B2536');
      px(ctx, tx + 10, railY + 5, 3, 6, '#0E141F');
    }
  } else if (town.hasPassingTrain) {
    // Low railway embankment behind background buildings for ground rail station districts
    const railY = skyBottom - 26;
    px(ctx, 0, railY + 2, VIEW_WIDTH, 24, '#090D14');
    px(ctx, 0, railY + 2, VIEW_WIDTH, 2, '#2B3A4D');
    const trainCycle = (timeSec * 105) % (VIEW_WIDTH + 640);
    const trainX = Math.round(trainCycle - 380);
    for (let car = 0; car < 4; car++) {
      const cx = trainX + car * 92;
      if (cx > VIEW_WIDTH + 20 || cx + 88 < -20) continue;
      px(ctx, cx, railY - 18, 86, 20, '#080B10');
      px(ctx, cx + 1, railY - 17, 84, 18, '#1B2432');
      px(ctx, cx + 1, railY - 17, 84, 2, '#475569');
      for (let w = 0; w < 4; w++) {
        px(ctx, cx + 10 + w * 18, railY - 13, 11, 7, '#F59E0B');
        px(ctx, cx + 12 + w * 18, railY - 12, 7, 5, '#FEF3C7');
      }
    }
  }

  ctx.fillStyle = town.hasHarborHorizon ? 'rgba(24, 38, 56, 0.28)' : 'rgba(20, 30, 48, 0.24)';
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
    } else if (b.isTrainStation) {
      drawTrainStationFacade(ctx, screenX, b, timeSec, coffeeShopHovered);
    } else {
      if (b.hasAwning && b.awningColor) {
        const ay = GROUND_Y - 84;
        px(ctx, screenX + 8, ay - 1, b.width - 16, 15, '#090C11');
        px(ctx, screenX + 9, ay, b.width - 18, 12, b.awningColor);
        for (let sx = screenX + 15; sx < screenX + b.width - 18; sx += 12) {
          px(ctx, sx, ay, 6, 12, '#131A26');
        }
        px(ctx, screenX + 9, ay, b.width - 18, 2, '#475569');
        px(ctx, screenX + 9, ay + 12, b.width - 18, 3, '#090D14');
        // Hanging wet rain droplets off awning edge
        for (let dx = screenX + 18; dx < screenX + b.width - 20; dx += 28) {
          const dropLen = 2 + ((Math.floor(timeSec * 3) + dx) % 3);
          px(ctx, dx, ay + 15, 1, dropLen, '#7DD3FC');
        }
      }
      px(ctx, screenX + b.width - 55, GROUND_Y - 52, 32, 52, '#07090E');
      px(ctx, screenX + b.width - 54, GROUND_Y - 51, 30, 51, '#0B0F16');
      px(ctx, screenX + b.width - 51, GROUND_Y - 48, 24, 48, '#131A24');
      px(ctx, screenX + b.width - 33, GROUND_Y - 26, 2, 4, '#94A3B8');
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

  if (town.hasLanternWires) {
    // Swaying overhead crimson lantern festoon strings across Chinatown alley
    for (let spanIdx = 0; spanIdx < 7; spanIdx++) {
      const x1 = spanIdx * 290 - Math.round(camX * 0.85);
      const x2 = x1 + 290;
      if (x2 < -20 || x1 > VIEW_WIDTH + 20) continue;
      for (let x = x1; x <= x2; x += 4) {
        if (x < -10 || x > VIEW_WIDTH + 10) continue;
        const t = (x - x1) / 290;
        const sag = Math.sin(t * Math.PI) * 26;
        px(ctx, x, 76 + sag, 4, 1, '#090C11');
        if ((x - x1) % 36 === 0) {
          const sway = Math.round(Math.sin(timeSec * 2.3 + x * 0.05) * 1.5);
          const ly = 78 + sag;
          px(ctx, x - 3 + sway, ly, 7, 10, '#991B1B');
          px(ctx, x - 2 + sway, ly + 2, 5, 6, '#FBBF24');
          px(ctx, x - 2 + sway, ly, 5, 2, '#090C11');
          px(ctx, x - 2 + sway, ly + 9, 5, 2, '#090C11');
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
  const gx = screenX + 34;
  const gw = b.width - 68;
  const gy = GROUND_Y - 84;

  // Rich cast-iron & dark mahogany architectural storefront frame (replaces flat orange box)
  px(ctx, gx - 4, gy - 3, gw + 8, 87, hovered ? '#FBBF24' : '#090C11');
  px(ctx, gx - 2, gy, gw + 4, 84, '#1B110C');
  // Base wooden wainscot stall-riser panels under the café glass
  px(ctx, gx + 4, gy + 64, gw - 8, 20, '#2B1B12');
  px(ctx, gx + 8, gy + 67, Math.floor(gw * 0.28), 13, '#170E09');
  px(ctx, gx + Math.floor(gw * 0.65), gy + 67, Math.floor(gw * 0.27), 13, '#170E09');

  // Atmospheric shadowed espresso room interior seen behind plate glass
  const winW = gw - 12;
  px(ctx, gx + 6, gy + 4, winW, 60, '#24140B');
  px(ctx, gx + 8, gy + 6, winW - 4, 56, '#3B2010');
  // Soft amber ceiling light pool on back espresso wall (not overpowering!)
  px(ctx, gx + 14, gy + 10, winW - 16, 36, '#6B3614');
  // Chalkboard menu on back cafe wall
  px(ctx, gx + Math.floor(gw * 0.44), gy + 12, 34, 18, '#0F1714');
  px(ctx, gx + Math.floor(gw * 0.44) + 2, gy + 14, 30, 2, '#94A3B8');
  px(ctx, gx + Math.floor(gw * 0.44) + 2, gy + 19, 22, 2, '#CBD5E1');
  px(ctx, gx + Math.floor(gw * 0.44) + 2, gy + 24, 26, 2, '#FDE68A');

  // Back espresso counter + brass & chrome espresso machine + ceramic cups
  px(ctx, gx + 12, gy + 42, Math.floor(gw * 0.52), 20, '#23130A');
  px(ctx, gx + 12, gy + 42, Math.floor(gw * 0.52), 2, '#78482A');
  px(ctx, gx + 20, gy + 31, 18, 11, '#334155');
  px(ctx, gx + 22, gy + 32, 14, 4, '#CBD5E1');
  px(ctx, gx + 24, gy + 38, 3, 3, '#FEF3C7');
  px(ctx, gx + 31, gy + 38, 3, 3, '#FEF3C7');

  // Warm Edison filament pendants casting gentle pools inside
  for (const lx of [gx + 34, gx + Math.floor(gw * 0.46), gx + gw - 34]) {
    px(ctx, lx, gy + 4, 1, 11, '#1A110C');
    px(ctx, lx - 3, gy + 15, 7, 4, '#090C11');
    px(ctx, lx - 2, gy + 17, 5, 4, '#FDE68A');
  }

  // Subtle rim-lit seated coffee drinkers by the glass window
  px(ctx, gx + 48, gy + 35, 6, 6, '#3B2316');
  px(ctx, gx + 46, gy + 41, 10, 12, '#22140C');
  px(ctx, gx + 57, gy + 46, 5, 4, '#E7E5E4');

  // Mahogany & iron entrance door on right third with glowing window pane & brass handle
  const doorX = gx + Math.floor(gw * 0.68);
  const doorW = 30;
  px(ctx, doorX, gy + 6, doorW, 78, '#090C11');
  px(ctx, doorX + 2, gy + 8, doorW - 4, 76, '#2D1B11');
  px(ctx, doorX + 5, gy + 12, doorW - 10, 36, '#B45309');
  px(ctx, doorX + 7, gy + 14, doorW - 14, 32, '#F59E0B');
  px(ctx, doorX + doorW - 7, gy + 48, 3, 5, '#FBBF24');

  // Crisp window mullions & diagonal rain glass specular reflection
  px(ctx, gx + Math.floor(gw * 0.34), gy + 2, 4, 82, '#1A110C');
  px(ctx, gx + Math.floor(gw * 0.66), gy + 2, 4, 82, '#1A110C');
  ctx.fillStyle = 'rgba(186, 230, 253, 0.12)';
  ctx.beginPath();
  ctx.moveTo(gx + 14, gy + 6);
  ctx.lineTo(gx + 36, gy + 6);
  ctx.lineTo(gx + 18, gy + 62);
  ctx.lineTo(gx + 8, gy + 62);
  ctx.closePath();
  ctx.fill();

  // Heavy ribbed striped café canopy awning + wet dripping droplets
  const ay = gy - 16;
  px(ctx, gx - 10, ay - 1, gw + 20, 18, '#090C11');
  px(ctx, gx - 9, ay, gw + 18, 14, '#3B180E');
  for (let sx = gx - 6; sx < gx + gw + 8; sx += 14) {
    px(ctx, sx, ay, 7, 14, '#5E2414');
  }
  px(ctx, gx - 9, ay, gw + 18, 2, '#92400E');
  px(ctx, gx - 9, ay + 14, gw + 18, 3, '#090D14');
  for (let dx = gx - 2; dx < gx + gw + 4; dx += 18) {
    const bead = 2 + ((Math.floor(timeSec * 4) + dx) % 3);
    px(ctx, dx, ay + 17, 1, bead, '#93C5FD');
  }

  // Carved illuminated coffee shop marquee plaque
  const signW = 92;
  const signX = gx + Math.floor(gw / 2) - Math.floor(signW / 2);
  const signY = ay - 22;
  px(ctx, signX - 1, signY - 1, signW + 2, 20, '#090C11');
  px(ctx, signX, signY, signW, 18, hovered ? '#FBBF24' : '#24140B');
  px(ctx, signX + 2, signY + 2, signW - 4, 14, hovered ? '#92400E' : '#3E1F0D');
  ctx.fillStyle = hovered ? '#FFFBEB' : '#FDE68A';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(b.signText ?? 'COFFEE', signX + 12, signY + 12);

  // Subtle warm light wash onto wet sidewalk
  ctx.fillStyle = hovered ? 'rgba(251, 191, 36, 0.2)' : 'rgba(217, 119, 6, 0.11)';
  ctx.fillRect(gx - 10, GROUND_Y - 12, gw + 20, 18);

  const steamY = gy + 39 - Math.floor((timeSec * 7) % 8);
  px(ctx, gx + 58, steamY, 2, 3, '#FEF3C7');
}

function drawTrainStationFacade(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  b: BuildingDef,
  timeSec: number,
  hovered: boolean
) {
  const gx = screenX + 34;
  const gw = b.width - 68;
  const gy = GROUND_Y - 94;

  // Cast-iron & stone concourse surround
  px(ctx, gx - 4, gy - 3, gw + 8, 97, hovered ? '#FBBF24' : '#090C11');
  px(ctx, gx - 2, gy, gw + 4, 94, '#161E2B');

  // Glowing tall arched concourse windows & ticket hall interior
  for (let i = 0; i < 3; i++) {
    const wx = gx + 10 + i * Math.floor((gw - 18) / 3);
    const ww = Math.floor((gw - 34) / 3);
    px(ctx, wx, gy + 8, ww, 58, '#090C11');
    px(ctx, wx + 2, gy + 10, ww - 4, 54, '#92400E');
    px(ctx, wx + 4, gy + 12, ww - 8, 48, '#D97706');
    // Subtle waiting passenger silhouette inside ticket hall
    if (i !== 1) {
      px(ctx, wx + 14, gy + 38, 6, 6, '#1C140E');
      px(ctx, wx + 12, gy + 44, 10, 14, '#151B26');
    }
    px(ctx, wx + Math.floor(ww / 2), gy + 10, 2, 54, '#18202C');
    px(ctx, wx + 2, gy + 36, ww - 4, 2, '#18202C');
  }

  // Double heavy station entrance doors at center
  const dx = gx + Math.floor(gw / 2) - 22;
  px(ctx, dx, gy + 40, 44, 54, '#090C11');
  px(ctx, dx + 2, gy + 42, 18, 52, '#243042');
  px(ctx, dx + 24, gy + 42, 18, 52, '#243042');
  px(ctx, dx + 6, gy + 48, 10, 20, '#F59E0B');
  px(ctx, dx + 28, gy + 48, 10, 20, '#F59E0B');

  // Illuminated analog station clock centered above station canopy
  const clockX = gx + Math.floor(gw / 2) - 14;
  const clockY = gy - 44;
  px(ctx, clockX - 2, clockY - 2, 32, 32, '#090C11');
  px(ctx, clockX, clockY, 28, 28, '#1E293B');
  px(ctx, clockX + 3, clockY + 3, 22, 22, '#FEF08A');
  px(ctx, clockX + 13, clockY + 6, 2, 9, '#0F172A');
  px(ctx, clockX + 13, clockY + 13, 7, 2, '#0F172A');

  // Heavy riveted steel station canopy awning + dripping water beads
  const ay = gy - 14;
  px(ctx, gx - 12, ay, gw + 24, 15, '#090C11');
  px(ctx, gx - 10, ay + 2, gw + 20, 10, '#1E293B');
  px(ctx, gx - 10, ay + 2, gw + 20, 2, '#64748B');
  for (let sx = gx - 4; sx < gx + gw + 8; sx += 16) {
    const bead = 2 + ((Math.floor(timeSec * 4) + sx) % 3);
    px(ctx, sx, ay + 15, 1, bead, '#93C5FD');
  }

  // Station Marquee Signboard
  const signW = 104;
  const signX = gx + Math.floor(gw / 2) - Math.floor(signW / 2);
  const signY = gy - 72;
  px(ctx, signX - 1, signY - 1, signW + 2, 20, '#090C11');
  px(ctx, signX, signY, signW, 18, hovered ? '#FBBF24' : '#182232');
  px(ctx, signX + 2, signY + 2, signW - 4, 14, hovered ? '#92400E' : '#0F172A');
  ctx.fillStyle = hovered ? '#FFFBEB' : '#FDE68A';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(b.signText ?? 'STATION', signX + 10, signY + 12);

  ctx.fillStyle = hovered ? 'rgba(251, 191, 36, 0.2)' : 'rgba(245, 158, 11, 0.1)';
  ctx.fillRect(gx - 12, GROUND_Y - 12, gw + 24, 18);
}

export function drawGroundAndPuddles(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  camX: number,
  ripples: PuddleRipple[],
  timeSec: number,
  flashAlpha: number,
  weather: WeatherMode = 'steady',
  electrifiedPuddleX: number | null = null,
  electrifiedPuddleTimer = 0
) {
  const wetStreet = weather === 'heavy' || weather === 'thunderstorm' || weather === 'deluge';
  px(ctx, 0, 315, VIEW_WIDTH, 24, wetStreet ? '#131C29' : '#18212E');
  px(ctx, 0, 315, VIEW_WIDTH, 2, flashAlpha > 0.2 ? '#475569' : '#2A384D');
  px(ctx, 0, GROUND_Y, VIEW_WIDTH, 3, flashAlpha > 0.2 ? '#64748B' : wetStreet ? '#4E6582' : town.curbHighlight);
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

  // Flowing rainwater sheets & wet specular streaks across road during heavy storms
  if (wetStreet) {
    const flowCount = weather === 'deluge' ? 26 : 14;
    const flowShift = Math.floor(timeSec * (weather === 'deluge' ? 110 : 70));
    for (let i = 0; i < flowCount; i++) {
      const fx = ((i * 63 - (flowShift % 63) - Math.floor(camX % 63) + VIEW_WIDTH) % VIEW_WIDTH);
      const fy = GROUND_Y + 9 + ((i * 19) % 74);
      const fw = 18 + (i % 4) * 10;
      px(ctx, fx, fy, fw, 1, flashAlpha > 0.2 ? '#7DD3FC' : '#324863');
    }
  }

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
  } else if (town.stoneStyle === 'dock_stone') {
    // Timber wharf curb planks + granite harbor quay blocks
    const startPlank = Math.floor(camX / 36) * 36;
    for (let wx = startPlank; wx < camX + VIEW_WIDTH + 36; wx += 36) {
      const sx = Math.round(wx - camX);
      px(ctx, sx, 316, 34, 22, '#1A1614');
      px(ctx, sx + 1, 317, 32, 3, '#332924');
      px(ctx, sx + 2, 324, 30, 1, '#0D0B0A');
      px(ctx, sx + 2, 331, 30, 1, '#0D0B0A');
      px(ctx, sx + 4, 335, 3, 2, '#64748B');
    }
    const startStone = Math.floor(camX / 44) * 44;
    for (let row = 0; row < 6; row++) {
      const ry = GROUND_Y + 8 + row * 14;
      const stagger = (row % 2) * 22;
      for (let wx = startStone - 44; wx < camX + VIEW_WIDTH + 44; wx += 44) {
        const sx = Math.round(wx + stagger - camX);
        px(ctx, sx, ry, 42, 1, '#0B111A');
        px(ctx, sx, ry, 1, 13, '#0B111A');
        px(ctx, sx + 5, ry + 3, 14, 2, flashAlpha > 0.2 ? '#526A85' : '#26374A');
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

  // Shimmering wet vertical pavement reflections under streetlamps & glowing shopfronts
  for (const prop of town.props) {
    if (prop.kind !== 'streetlamp' && prop.kind !== 'neon_totem') continue;
    const lx = Math.round(prop.x - camX + 10);
    if (lx < -50 || lx > VIEW_WIDTH + 50) continue;
    const shimmer = Math.round(Math.sin(timeSec * 3.1 + prop.x * 0.08) * 1.5);
    const colA = prop.kind === 'neon_totem' ? '#EF4444' : '#D97706';
    const colB = prop.kind === 'neon_totem' ? '#38BDF8' : '#92400E';
    for (let row = 0; row < 5; row++) {
      const rw = Math.max(8, 28 - row * 4);
      px(ctx, lx - Math.floor(rw / 2) + (row % 2 === 0 ? shimmer : -shimmer), GROUND_Y + 11 + row * 8, rw, 2, row < 2 ? colA : colB);
    }
  }

  for (const pud of town.puddles) {
    const isElectrified =
      electrifiedPuddleTimer > 0 &&
      electrifiedPuddleX !== null &&
      Math.abs(pud.x - electrifiedPuddleX) < 12;
    drawPuddle(ctx, pud, camX, timeSec, flashAlpha, isElectrified);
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
  flashAlpha: number,
  isElectrified = false
) {
  const cx = Math.round(pud.x - camX);
  const cy = Math.round(pud.y);
  if (cx + pud.rx < -15 || cx - pud.rx > VIEW_WIDTH + 15) return;

  const waterFill = isElectrified ? '#1E3A5F' : flashAlpha > 0.2 ? '#2B4263' : '#0E1726';
  const waterMid = isElectrified ? '#38BDF8' : flashAlpha > 0.2 ? '#3B567E' : '#18253A';
  for (let dy = -pud.ry; dy <= pud.ry; dy++) {
    const normY = dy / pud.ry;
    const halfW = Math.floor(pud.rx * Math.sqrt(Math.max(0, 1 - normY * normY)));
    if (halfW <= 0) continue;
    px(ctx, cx - halfW - 3, cy + dy, halfW * 2 + 6, 1, '#090C11');
    px(ctx, cx - halfW - 1, cy + dy, halfW * 2 + 2, 1, isElectrified ? '#7DD3FC' : '#33465F');
    px(ctx, cx - halfW, cy + dy, halfW * 2, 1, dy < 0 ? waterMid : waterFill);
  }

  if (isElectrified) {
    for (let a = 0; a < 5; a++) {
      const arcX = cx - Math.floor(pud.rx * 0.6) + Math.floor(((timeSec * 90 + a * 23) % (pud.rx * 1.2)));
      const arcY = cy + (((a * 5 + Math.floor(timeSec * 30)) % (pud.ry)) - Math.floor(pud.ry / 2));
      px(ctx, arcX, arcY, 7, 2, '#E0F2FE');
      px(ctx, arcX + 3, arcY - 2, 4, 2, '#38BDF8');
    }
  } else if (pud.reflectionColor) {
    const shimmer = Math.round(Math.sin(timeSec * 3.8 + pud.x * 0.1) * 1.5);
    const rw = Math.max(12, Math.floor(pud.rx * 0.54));
    px(ctx, cx - Math.floor(rw / 2) + shimmer, cy - 3, rw, 2, pud.reflectionColor);
    px(ctx, cx - Math.floor(rw / 3) - shimmer, cy + 2, Math.floor(rw * 0.7), 1, pud.reflectionColor);
    px(ctx, cx - 5 + shimmer, cy + 5, 10, 1, '#92400E');
  }

  px(
    ctx,
    cx - Math.floor(pud.rx * 0.6),
    cy - pud.ry + 2,
    Math.floor(pud.rx * 0.55),
    1,
    flashAlpha > 0.2 || isElectrified ? '#BAE6FD' : '#6482A8'
  );
}

export function drawProps(
  ctx: CanvasRenderingContext2D,
  props: JunkProp[],
  camX: number,
  timeSec: number,
  shortedLampX: number | null = null,
  shortedLampTimer = 0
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
        drawTire(ctx, sx, CHAR_GROUND_Y - 12, 25, 12);
        drawTire(ctx, sx + 3, CHAR_GROUND_Y - 21, 23, 10);
        px(ctx, sx + 26, CHAR_GROUND_Y - 23, 12, 23, '#090C11');
        px(ctx, sx + 27, CHAR_GROUND_Y - 22, 10, 22, '#151B26');
        px(ctx, sx + 29, CHAR_GROUND_Y - 20, 7, 19, '#232C3C');
        px(ctx, sx + 32, CHAR_GROUND_Y - 14, 3, 9, '#090D14');
        break;
      }
      case 'pipes': {
        px(ctx, sx - 1, CHAR_GROUND_Y - 58, 8, 58, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 57, 6, 57, '#3B2B26');
        px(ctx, sx + 2, CHAR_GROUND_Y - 57, 2, 57, '#6B483A');
        px(ctx, sx + 6, CHAR_GROUND_Y - 37, 25, 7, '#090C11');
        px(ctx, sx + 6, CHAR_GROUND_Y - 36, 24, 5, '#3B2B26');
        px(ctx, sx + 6, CHAR_GROUND_Y - 36, 24, 2, '#785142');
        if (p.dripping) {
          const dropPhase = (timeSec * 2.4 + p.x) % 1;
          const dy = CHAR_GROUND_Y - 31 + Math.floor(dropPhase * 31);
          px(ctx, sx + 27, dy, 2, 4, '#7DD3FC');
        }
        break;
      }
      case 'cardboard': {
        px(ctx, sx - 1, CHAR_GROUND_Y - 16, 26, 16, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 15, 24, 15, '#4A3828');
        px(ctx, sx + 2, CHAR_GROUND_Y - 13, 20, 3, '#6D523A');
        px(ctx, sx + 14, CHAR_GROUND_Y - 10, 23, 10, '#090C11');
        px(ctx, sx + 15, CHAR_GROUND_Y - 9, 21, 9, '#3B2C1F');
        break;
      }
      case 'drain_grate': {
        px(ctx, sx - 1, GROUND_Y + 4, 32, 8, '#070A0F');
        for (let gx = sx + 3; gx < sx + 28; gx += 4) {
          px(ctx, gx, GROUND_Y + 6, 2, 3, '#3B495E');
        }
        break;
      }
      case 'utility_pole': {
        px(ctx, sx - 1, 19, 11, CHAR_GROUND_Y - 19, '#090C11');
        px(ctx, sx, 20, 9, CHAR_GROUND_Y - 20, '#131926');
        px(ctx, sx + 2, 20, 3, CHAR_GROUND_Y - 20, '#273347');
        px(ctx, sx - 16, 47, 41, 6, '#090C11');
        px(ctx, sx - 15, 48, 39, 4, '#1B2333');
        px(ctx, sx - 12, 62, 33, 3, '#171E2C');
        px(ctx, sx - 13, 45, 3, 3, '#64748B');
        px(ctx, sx + 20, 45, 3, 3, '#64748B');
        px(ctx, sx + 9, 72, 12, 18, '#1E293B');
        px(ctx, sx + 11, 74, 3, 14, '#3B4B61');
        break;
      }
      case 'steam_vent': {
        px(ctx, sx - 1, GROUND_Y + 4, 28, 7, '#070A0F');
        px(ctx, sx, GROUND_Y + 5, 26, 5, '#1E293B');
        for (let gx = sx + 3; gx < sx + 24; gx += 4) {
          px(ctx, gx, GROUND_Y + 6, 2, 3, '#475569');
        }
        // Rising street steam wisps
        for (let w = 0; w < 6; w++) {
          const rise = (timeSec * 22 + w * 9 + p.x * 0.1) % 44;
          const drift = Math.round(Math.sin(timeSec * 2.4 + w + rise * 0.12) * 5);
          const alpha = Math.max(0, 0.36 - rise * 0.008);
          ctx.fillStyle = `rgba(203, 213, 225, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(sx + 6 + w * 2 + drift), Math.round(GROUND_Y + 2 - rise), 4, 3);
        }
        break;
      }
      case 'dock_bollard': {
        px(ctx, sx - 1, CHAR_GROUND_Y - 22, 16, 22, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 20, 14, 20, '#27313F');
        px(ctx, sx + 2, CHAR_GROUND_Y - 19, 4, 18, '#475569');
        px(ctx, sx - 2, CHAR_GROUND_Y - 24, 18, 5, '#090C11');
        px(ctx, sx - 1, CHAR_GROUND_Y - 23, 16, 3, '#64748B');
        // Wet coiled hemp mooring rope
        px(ctx, sx - 2, CHAR_GROUND_Y - 12, 18, 4, '#5C432D');
        px(ctx, sx - 1, CHAR_GROUND_Y - 11, 16, 2, '#8C6645');
        px(ctx, sx + 12, CHAR_GROUND_Y - 8, 5, 8, '#5C432D');
        break;
      }
      case 'rail_signal': {
        px(ctx, sx - 1, CHAR_GROUND_Y - 104, 6, 104, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 103, 4, 103, '#2B3546');
        px(ctx, sx - 6, CHAR_GROUND_Y - 10, 16, 10, '#18202C');
        // Semaphore signal head + colored aspect lamp
        px(ctx, sx - 5, CHAR_GROUND_Y - 110, 14, 24, '#090C11');
        px(ctx, sx - 3, CHAR_GROUND_Y - 108, 10, 20, '#1E293B');
        const goSignal = Math.sin(timeSec * 0.45 + p.x) > -0.2;
        px(ctx, sx - 1, CHAR_GROUND_Y - 105, 6, 6, goSignal ? '#14532D' : '#EF4444');
        px(ctx, sx - 1, CHAR_GROUND_Y - 96, 6, 6, goSignal ? '#22C55E' : '#7F1D1D');
        px(ctx, sx + 8, CHAR_GROUND_Y - 98, 14, 4, '#CBD5E1');
        break;
      }
      case 'pine_tree': {
        const sway = Math.round(Math.sin(timeSec * 1.9 + p.x) * 1.5);
        px(ctx, sx + 8, CHAR_GROUND_Y - 36, 9, 36, '#090C11');
        px(ctx, sx + 9, CHAR_GROUND_Y - 35, 7, 35, '#2E1F16');
        // Multi-tiered swaying dark evergreen boughs
        const tiers = [
          { y: -44, w: 38 },
          { y: -62, w: 32 },
          { y: -78, w: 24 },
          { y: -92, w: 16 },
        ];
        for (const t of tiers) {
          px(ctx, sx + 12 - Math.floor(t.w / 2) + sway, CHAR_GROUND_Y + t.y, t.w, 16, '#090C11');
          px(ctx, sx + 13 - Math.floor(t.w / 2) + sway, CHAR_GROUND_Y + t.y + 1, t.w - 2, 13, '#112B24');
          px(ctx, sx + 14 - Math.floor(t.w / 2) + sway, CHAR_GROUND_Y + t.y + 2, t.w - 4, 4, '#1B4338');
        }
        break;
      }
      case 'coal_cart': {
        px(ctx, sx - 2, CHAR_GROUND_Y - 2, 42, 2, '#334155');
        px(ctx, sx + 3, CHAR_GROUND_Y - 26, 32, 20, '#090C11');
        px(ctx, sx + 5, CHAR_GROUND_Y - 24, 28, 16, '#27303F');
        px(ctx, sx + 5, CHAR_GROUND_Y - 24, 28, 3, '#475569');
        // Heaped glistening wet coal mound
        px(ctx, sx + 7, CHAR_GROUND_Y - 30, 24, 6, '#0D1117');
        px(ctx, sx + 11, CHAR_GROUND_Y - 33, 16, 4, '#1E293B');
        // Iron wheels
        px(ctx, sx + 6, CHAR_GROUND_Y - 7, 7, 7, '#090C11');
        px(ctx, sx + 8, CHAR_GROUND_Y - 5, 3, 3, '#64748B');
        px(ctx, sx + 25, CHAR_GROUND_Y - 7, 7, 7, '#090C11');
        px(ctx, sx + 27, CHAR_GROUND_Y - 5, 3, 3, '#64748B');
        break;
      }
      case 'iron_hydrant': {
        px(ctx, sx - 1, CHAR_GROUND_Y - 24, 14, 24, '#090C11');
        px(ctx, sx + 1, CHAR_GROUND_Y - 21, 10, 21, '#7F1D1D');
        px(ctx, sx + 3, CHAR_GROUND_Y - 20, 3, 18, '#B91C1C');
        px(ctx, sx - 2, CHAR_GROUND_Y - 17, 16, 5, '#450A0A');
        px(ctx, sx + 2, CHAR_GROUND_Y - 26, 8, 4, '#991B1B');
        break;
      }
      case 'neon_totem': {
        px(ctx, sx - 2, CHAR_GROUND_Y - 102, 22, 102, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 100, 18, 98, '#1E1B2E');
        const pulse = Math.sin(timeSec * 3.4 + p.x) > -0.3;
        px(ctx, sx + 3, CHAR_GROUND_Y - 94, 12, 74, pulse ? '#991B1B' : '#450A0A');
        for (let gy = CHAR_GROUND_Y - 88; gy < CHAR_GROUND_Y - 26; gy += 14) {
          px(ctx, sx + 5, gy, 8, 8, pulse ? '#FDE047' : '#92400E');
        }
        px(ctx, sx + 2, CHAR_GROUND_Y - 12, 14, 12, '#334155');
        break;
      }
      case 'park_fountain': {
        px(ctx, sx - 2, CHAR_GROUND_Y - 14, 52, 14, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 12, 48, 12, '#273447');
        px(ctx, sx + 4, CHAR_GROUND_Y - 10, 40, 4, '#0C4A6E');
        px(ctx, sx + 18, CHAR_GROUND_Y - 38, 12, 26, '#334155');
        px(ctx, sx + 10, CHAR_GROUND_Y - 36, 28, 6, '#475569');
        const spray = Math.floor((timeSec * 12) % 8);
        px(ctx, sx + 22, CHAR_GROUND_Y - 46 - spray, 4, 8, '#BAE6FD');
        px(ctx, sx + 14, CHAR_GROUND_Y - 28 + spray, 2, 6, '#7DD3FC');
        px(ctx, sx + 32, CHAR_GROUND_Y - 28 + spray, 2, 6, '#7DD3FC');
        break;
      }
      case 'lifebuoy_post': {
        px(ctx, sx + 4, CHAR_GROUND_Y - 42, 6, 42, '#090C11');
        px(ctx, sx + 5, CHAR_GROUND_Y - 41, 4, 41, '#334155');
        px(ctx, sx - 4, CHAR_GROUND_Y - 38, 22, 22, '#090C11');
        px(ctx, sx - 2, CHAR_GROUND_Y - 36, 18, 18, '#DC2626');
        px(ctx, sx + 3, CHAR_GROUND_Y - 31, 8, 8, '#090C11');
        px(ctx, sx - 2, CHAR_GROUND_Y - 29, 4, 4, '#F8FAFC');
        px(ctx, sx + 12, CHAR_GROUND_Y - 29, 4, 4, '#F8FAFC');
        break;
      }
      case 'ticket_turnstile': {
        px(ctx, sx - 2, CHAR_GROUND_Y - 30, 38, 30, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 28, 12, 28, '#334155');
        px(ctx, sx + 22, CHAR_GROUND_Y - 28, 12, 28, '#334155');
        px(ctx, sx + 2, CHAR_GROUND_Y - 24, 6, 4, '#22C55E');
        px(ctx, sx + 10, CHAR_GROUND_Y - 18, 14, 3, '#94A3B8');
        px(ctx, sx + 12, CHAR_GROUND_Y - 24, 3, 14, '#CBD5E1');
        break;
      }
      case 'streetlamp': {
        const isShorted =
          shortedLampTimer > 0 && shortedLampX !== null && Math.abs(p.x - shortedLampX) < 16;
        const lampFlicker = isShorted ? Math.sin(timeSec * 38) > 0.45 : true;
        px(ctx, sx - 1, CHAR_GROUND_Y - 115, 6, 115, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 114, 4, 114, '#18202C');
        px(ctx, sx - 3, CHAR_GROUND_Y - 9, 10, 9, '#232F42');
        px(ctx, sx, CHAR_GROUND_Y - 118, 13, 4, '#090C11');
        px(ctx, sx, CHAR_GROUND_Y - 117, 12, 3, '#29374A');
        px(ctx, sx + 8, CHAR_GROUND_Y - 114, 9, 11, '#0F172A');
        px(
          ctx,
          sx + 9,
          CHAR_GROUND_Y - 112,
          6,
          7,
          isShorted ? (lampFlicker ? '#7DD3FC' : '#1E293B') : '#FBBF24'
        );
        if (isShorted && Math.sin(timeSec * 24) > 0.2) {
          px(ctx, sx + 14, CHAR_GROUND_Y - 110, 3, 2, '#E0F2FE');
          px(ctx, sx + 7, CHAR_GROUND_Y - 104, 2, 3, '#38BDF8');
        }
        const drip = 2 + (Math.floor(timeSec * 3 + sx) % 3);
        px(ctx, sx + 12, CHAR_GROUND_Y - 103, 1, drip, '#7DD3FC');
        if (lampFlicker) {
          ctx.fillStyle = isShorted ? 'rgba(56, 189, 248, 0.14)' : 'rgba(251, 191, 36, 0.08)';
          ctx.beginPath();
          ctx.moveTo(sx + 12, CHAR_GROUND_Y - 105);
          ctx.lineTo(sx - 30, CHAR_GROUND_Y + 28);
          ctx.lineTo(sx + 54, CHAR_GROUND_Y + 28);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
    }
  }
}

function drawCrate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x - 1, y - 1, w + 2, h + 2, '#090C11');
  px(ctx, x, y, w, h, '#2E231B');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#493628');
  px(ctx, x + 2, y + 2, w - 4, 2, '#694F3B');
  px(ctx, x + 3, y + h - 5, w - 6, 3, '#5E4634');
  for (let i = 3; i < Math.min(w, h) - 4; i += 2) {
    px(ctx, x + i, y + i, 2, 2, '#3D2D21');
    px(ctx, x + w - 3 - i, y + i, 2, 2, '#3D2D21');
  }
}

function drawTire(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x - 1, y - 1, w + 2, h + 2, '#070A0F');
  px(ctx, x, y, w, h, '#0B0E14');
  px(ctx, x + 2, y + 2, w - 4, h - 4, '#1B222E');
  px(ctx, x + 6, y + 3, w - 12, h - 6, '#090C11');
  px(ctx, x + 3, y + 2, w - 6, 1, '#3B485E');
  for (let tx = x + 4; tx < x + w - 4; tx += 4) {
    px(ctx, tx, y + h - 2, 2, 1, '#070A0F');
  }
}

export function drawShelterBack(
  ctx: CanvasRenderingContext2D,
  shelter: Shelter,
  camX: number,
  isSelected: boolean,
  trashRattleX = 0
) {
  const jitter = shelter.kind === 'trash_can' ? trashRattleX : 0;
  const sx = Math.round(shelter.x - camX + jitter);
  if (sx + shelter.width < -45 || sx > VIEW_WIDTH + 45) return;
  const gy = CHAR_GROUND_Y;

  switch (shelter.kind) {
    case 'trash_can': {
      px(ctx, sx + 4, gy - 39, 34, 39, '#07090D');
      px(ctx, sx + 5, gy - 38, 32, 38, '#070A0F');
      px(ctx, sx + 6, gy - 36, 30, 6, '#111824');
      px(ctx, sx - 1, gy - 46, 35, 5, '#090C11');
      px(ctx, sx, gy - 45, 33, 4, '#526175');
      px(ctx, sx + 3, gy - 48, 27, 3, '#64748B');
      px(ctx, sx + 12, gy - 51, 9, 3, '#94A3B8');
      break;
    }

    case 'garbage_mound': {
      px(ctx, sx + 11, gy - 40, 8, 40, '#090C11');
      px(ctx, sx + 12, gy - 39, 6, 39, '#4A3828');
      px(ctx, sx + 24, gy - 44, 6, 44, '#36291D');
      px(ctx, sx + 15, gy - 24, 48, 24, '#05070B');
      drawTrashBag(ctx, sx + 3, gy - 27, 24, 27);
      drawTrashBag(ctx, sx + 51, gy - 30, 24, 30);
      drawTrashBag(ctx, sx + 27, gy - 39, 27, 24);
      break;
    }

    case 'wooden_bench': {
      px(ctx, sx + 6, gy - 16, shelter.width - 12, 16, '#05070B');
      px(ctx, sx + 8, gy - 39, 7, 39, '#090C11');
      px(ctx, sx + 9, gy - 38, 5, 38, '#1B222D');
      px(ctx, sx + shelter.width - 15, gy - 39, 7, 39, '#090C11');
      px(ctx, shelter.width + sx - 14, gy - 38, 5, 38, '#1B222D');
      px(ctx, sx + 2, gy - 37, shelter.width - 4, 8, '#090C11');
      px(ctx, sx + 3, gy - 36, shelter.width - 6, 6, '#4B3728');
      px(ctx, sx + 3, gy - 36, shelter.width - 6, 2, '#735742');
      px(ctx, sx + 2, gy - 28, shelter.width - 4, 8, '#090C11');
      px(ctx, sx + 3, gy - 27, shelter.width - 6, 6, '#3F2E21');
      px(ctx, sx + 3, gy - 27, shelter.width - 6, 2, '#624936');
      px(ctx, sx - 1, gy - 17, shelter.width + 2, 6, '#090C11');
      px(ctx, sx, gy - 16, shelter.width, 4, '#543E2D');
      px(ctx, sx, gy - 16, shelter.width, 2, '#7A5D46');
      break;
    }

    case 'wooden_table': {
      px(ctx, sx + 6, gy - 30, shelter.width - 12, 30, '#05070B');
      px(ctx, sx + 7, gy - 31, 6, 31, '#090C11');
      px(ctx, sx + 8, gy - 30, 4, 30, '#2C2118');
      px(ctx, sx + shelter.width - 13, gy - 31, 6, 31, '#090C11');
      px(ctx, sx + shelter.width - 12, gy - 30, 4, 30, '#2C2118');
      break;
    }

    case 'canvas_tent': {
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 0; row < shelter.height; row++) {
        const t = row / shelter.height;
        const halfW = Math.max(3, Math.floor((shelter.width / 2) * t));
        px(ctx, mid - halfW - 1, gy - shelter.height + row, halfW * 2 + 2, 1, '#090C11');
        px(ctx, mid - halfW, gy - shelter.height + row, halfW * 2, 1, '#2D3830');
        // Shaded vertical fabric creases
        if (halfW > 14) {
          px(ctx, mid - Math.floor(halfW * 0.65), gy - shelter.height + row, 2, 1, '#1E2620');
          px(ctx, mid + Math.floor(halfW * 0.55), gy - shelter.height + row, 2, 1, '#1E2620');
        }
        px(ctx, mid - 2, gy - shelter.height + row, 4, 1, '#435449');
      }
      // Square stitched patch on left slope
      px(ctx, mid - 26, gy - 44, 14, 12, '#090C11');
      px(ctx, mid - 25, gy - 43, 12, 10, '#3D4B41');
      // Pitch-black unlit entrance
      for (let row = 15; row < shelter.height; row++) {
        const t = (row - 15) / (shelter.height - 15);
        const halfOpen = Math.max(2, Math.floor(26 * t));
        px(ctx, mid - halfOpen, gy - shelter.height + row, halfOpen * 2, 1, '#05070B');
      }
      break;
    }

    case 'bus_stop': {
      px(ctx, sx + 6, gy - 81, shelter.width - 12, 81, '#070A0F');
      px(ctx, sx + 9, gy - 75, shelter.width - 18, 69, '#0D131C');
      px(ctx, sx + 48, gy - 75, 3, 69, '#1B2432');
      px(ctx, sx + 96, gy - 75, 3, 69, '#1B2432');
      px(ctx, sx + 18, gy - 58, 18, 2, '#3B4F6B');
      px(ctx, sx + 21, gy - 56, 2, 14, '#2B384A');
      px(ctx, sx + 36, gy - 55, 8, 2, '#3B4F6B');
      px(ctx, sx + 69, gy - 42, 18, 2, '#3B4F6B');
      px(ctx, sx + 74, gy - 40, 2, 10, '#2B384A');
      px(ctx, sx + 14, gy - 16, Math.max(82, shelter.width - 54), 6, '#090C11');
      px(ctx, sx + 15, gy - 15, Math.max(80, shelter.width - 56), 4, '#543E2D');
      px(ctx, sx + 15, gy - 15, Math.max(80, shelter.width - 56), 2, '#755841');
      px(ctx, sx + 21, gy - 11, 5, 11, '#222A36');
      px(ctx, sx + Math.max(74, shelter.width - 48), gy - 11, 5, 11, '#222A36');
      break;
    }

    case 'big_umbrella': {
      // Heavy cast-iron base, central steel mast, and dark unlit resting bench underneath
      const mid = sx + Math.floor(shelter.width / 2);
      px(ctx, sx + 14, gy - 14, shelter.width - 28, 14, '#05070B');
      px(ctx, mid - 12, gy - 8, 24, 8, '#090C11');
      px(ctx, mid - 10, gy - 6, 20, 6, '#1E293B');
      px(ctx, mid - 3, gy - 84, 6, 84, '#090C11');
      px(ctx, mid - 2, gy - 84, 4, 84, '#334155');
      // Cozy unlit street stool/bench under left canopy
      px(ctx, sx + 16, gy - 15, 42, 5, '#090C11');
      px(ctx, sx + 17, gy - 14, 40, 3, '#4A3628');
      px(ctx, sx + 20, gy - 11, 4, 11, '#1B222D');
      px(ctx, sx + 48, gy - 11, 4, 11, '#1B222D');
      break;
    }

    case 'building_alcove': {
      // Deep unlit recessed building arcade / stone overhang with shadowed doorway
      px(ctx, sx + 4, gy - shelter.height + 16, shelter.width - 8, shelter.height - 16, '#05070B');
      px(ctx, sx + 8, gy - shelter.height + 20, shelter.width - 16, shelter.height - 20, '#090D14');
      // Recessed unlit stone masonry doorway inside the shadow
      px(ctx, sx + 48, gy - 62, 40, 62, '#040609');
      px(ctx, sx + 50, gy - 60, 36, 60, '#0B1018');
      px(ctx, sx + 78, gy - 32, 2, 5, '#475569');
      // Dry stone bench tucked under the overhang
      px(ctx, sx + 95, gy - 16, 40, 6, '#090C11');
      px(ctx, sx + 96, gy - 15, 38, 4, '#3B485B');
      px(ctx, sx + 100, gy - 11, 5, 11, '#1E2736');
      px(ctx, sx + 124, gy - 11, 5, 11, '#1E2736');
      break;
    }

    case 'coffee_canopy': {
      // Unlit café porch back wall shadow + dry wooden sidewalk bench & stools
      px(ctx, sx + 8, gy - 72, shelter.width - 16, 72, '#06080C');
      px(ctx, sx + 12, gy - 68, shelter.width - 24, 68, '#0B0F17');
      px(ctx, sx + 18, gy - 16, 46, 5, '#090C11');
      px(ctx, sx + 19, gy - 15, 44, 3, '#543E2D');
      px(ctx, sx + 22, gy - 12, 4, 12, '#1E2530');
      px(ctx, sx + 54, gy - 12, 4, 12, '#1E2530');
      px(ctx, sx + 84, gy - 16, 44, 5, '#090C11');
      px(ctx, sx + 85, gy - 15, 42, 3, '#543E2D');
      px(ctx, sx + 88, gy - 12, 4, 12, '#1E2530');
      px(ctx, sx + 118, gy - 12, 4, 12, '#1E2530');
      break;
    }

    case 'pier_pavilion': {
      // Heavy weathered wharf pilings, unlit dark shelter bay & wooden dock bench
      px(ctx, sx + 8, gy - 78, shelter.width - 16, 78, '#06090E');
      px(ctx, sx + 14, gy - 74, shelter.width - 28, 70, '#0B121B');
      px(ctx, sx + Math.floor(shelter.width / 2) - 4, gy - 76, 8, 76, '#1E1A17');
      px(ctx, sx + 16, gy - 16, 54, 6, '#090C11');
      px(ctx, sx + 17, gy - 15, 52, 4, '#4B392C');
      px(ctx, sx + 22, gy - 11, 5, 11, '#221C18');
      px(ctx, sx + 58, gy - 11, 5, 11, '#221C18');
      break;
    }

    case 'shrine_gate': {
      // Unlit interior beneath wooden Japanese shrine gate + stone plinths
      px(ctx, sx + 16, gy - 76, shelter.width - 32, 76, '#05070B');
      px(ctx, sx + 12, gy - 74, 12, 74, '#090C11');
      px(ctx, sx + 14, gy - 74, 8, 74, '#2B1B14');
      px(ctx, sx + shelter.width - 24, gy - 74, 12, 74, '#090C11');
      px(ctx, sx + shelter.width - 22, gy - 74, 8, 74, '#2B1B14');
      // Stone base blocks
      px(ctx, sx + 10, gy - 10, 16, 10, '#1E293B');
      px(ctx, sx + shelter.width - 26, gy - 10, 16, 10, '#1E293B');
      break;
    }

    case 'boxcar_hideout': {
      // Derelict dark rail boxcar with deep pitch-black open cargo interior
      px(ctx, sx + 2, gy - shelter.height, shelter.width - 4, shelter.height - 6, '#070A0F');
      px(ctx, sx + 5, gy - shelter.height + 6, shelter.width - 10, shelter.height - 14, '#2C1D1B');
      // Pitch-black open cargo door bay
      px(ctx, sx + 48, gy - 68, 66, 62, '#04060A');
      px(ctx, sx + 52, gy - 64, 58, 58, '#080C14');
      // Undercarriage rail bogies
      px(ctx, sx + 10, gy - 8, 22, 8, '#0F172A');
      px(ctx, sx + shelter.width - 32, gy - 8, 22, 8, '#0F172A');
      break;
    }

    case 'viaduct_arch': {
      // Deep unlit stone railway viaduct vault with dry stone bench
      px(ctx, sx + 6, gy - shelter.height + 12, shelter.width - 12, shelter.height - 12, '#04060A');
      px(ctx, sx + 12, gy - shelter.height + 18, shelter.width - 24, shelter.height - 18, '#0A0E16');
      px(ctx, sx + 18, gy - 16, 48, 6, '#090C11');
      px(ctx, sx + 19, gy - 15, 46, 4, '#334155');
      px(ctx, sx + 22, gy - 11, 5, 11, '#1E293B');
      px(ctx, sx + 56, gy - 11, 5, 11, '#1E293B');
      break;
    }

    case 'signal_shack': {
      // Unlit trackside iron signal shed interior
      px(ctx, sx + 6, gy - shelter.height + 14, shelter.width - 12, shelter.height - 14, '#05070B');
      px(ctx, sx + 18, gy - 58, 38, 58, '#040609');
      px(ctx, sx + 4, gy - shelter.height + 16, 16, shelter.height - 16, '#1E2633');
      px(ctx, sx + shelter.width - 20, gy - shelter.height + 16, 16, shelter.height - 16, '#1E2633');
      break;
    }

    case 'freight_container': {
      // Deep unlit corrugated shipping container interior
      px(ctx, sx + 4, gy - shelter.height, shelter.width - 8, shelter.height, '#07090E');
      px(ctx, sx + 8, gy - shelter.height + 6, shelter.width - 16, shelter.height - 8, '#1B2838');
      px(ctx, sx + 38, gy - 68, shelter.width - 76, 68, '#04060A');
      break;
    }

    case 'platform_canopy': {
      // Dark unlit waiting zone + slatted wooden railway platform benches
      px(ctx, sx + 10, gy - 78, shelter.width - 20, 78, '#06080D');
      px(ctx, sx + 14, gy - 72, shelter.width - 28, 72, '#0A0E16');
      px(ctx, sx + 18, gy - 16, 54, 5, '#090C11');
      px(ctx, sx + 19, gy - 15, 52, 3, '#543E2D');
      px(ctx, sx + 24, gy - 12, 4, 12, '#1E293B');
      px(ctx, sx + 62, gy - 12, 4, 12, '#1E293B');
      px(ctx, sx + 96, gy - 16, 54, 5, '#090C11');
      px(ctx, sx + 97, gy - 15, 52, 3, '#543E2D');
      px(ctx, sx + 102, gy - 12, 4, 12, '#1E293B');
      px(ctx, sx + 140, gy - 12, 4, 12, '#1E293B');
      break;
    }

    case 'log_woodshed': {
      // Unlit timber woodshed bay + stacked split logs
      px(ctx, sx + 6, gy - shelter.height + 16, shelter.width - 12, shelter.height - 16, '#05070B');
      px(ctx, sx + 10, gy - shelter.height + 20, shelter.width - 20, shelter.height - 20, '#0C0F14');
      for (let ly = gy - 28; ly < gy - 4; ly += 6) {
        px(ctx, sx + 82, ly, 24, 5, '#4A3222');
        px(ctx, sx + 84, ly + 1, 20, 2, '#6E4C34');
      }
      break;
    }

    case 'hollow_tree': {
      // Wide gnarled ancient cedar base + pitch-dark hollow tree interior
      px(ctx, sx + 10, gy - shelter.height + 24, shelter.width - 20, shelter.height - 24, '#090C11');
      px(ctx, sx + 14, gy - shelter.height + 26, shelter.width - 28, shelter.height - 26, '#261B15');
      // Dark unlit carved tree hollow entrance
      px(ctx, sx + 30, gy - 54, 38, 54, '#04060A');
      px(ctx, sx + 34, gy - 58, 30, 8, '#04060A');
      break;
    }

    case 'subway_kiosk': {
      // Deep unlit concrete subway stairwell pocket
      px(ctx, sx + 6, gy - 74, shelter.width - 12, 74, '#05070A');
      px(ctx, sx + 12, gy - 68, shelter.width - 24, 68, '#080C12');
      // Descending stair steps silhouette
      for (let step = 0; step < 5; step++) {
        px(ctx, sx + 18 + step * 10, gy - 20 + step * 4, 24, 3, '#1E293B');
      }
      break;
    }

    case 'bridge_underpass': {
      // Deep shadowed concrete & steel girder underpass pocket
      px(ctx, sx + 4, gy - shelter.height + 18, shelter.width - 8, shelter.height - 18, '#040609');
      px(ctx, sx + 10, gy - shelter.height + 22, shelter.width - 20, shelter.height - 22, '#0A0E16');
      px(ctx, sx + 22, gy - 16, 46, 5, '#090C11');
      px(ctx, sx + 23, gy - 15, 44, 3, '#3B485B');
      break;
    }

    case 'street_stall': {
      // Shuttered unlit night market stall cart & timber counter
      px(ctx, sx + 6, gy - shelter.height + 16, shelter.width - 12, shelter.height - 16, '#05070B');
      px(ctx, sx + 10, gy - shelter.height + 20, shelter.width - 20, shelter.height - 20, '#0C1018');
      px(ctx, sx + 12, gy - 26, shelter.width - 24, 26, '#2D1B14');
      px(ctx, sx + 10, gy - 28, shelter.width - 20, 4, '#5C3828');
      break;
    }

    case 'park_gazebo': {
      // Unlit cast-iron botanical gazebo bay with curved iron bench
      px(ctx, sx + 8, gy - shelter.height + 18, shelter.width - 16, shelter.height - 18, '#05080C');
      px(ctx, sx + 14, gy - shelter.height + 22, shelter.width - 28, shelter.height - 22, '#091214');
      px(ctx, sx + 20, gy - 16, shelter.width - 40, 5, '#090C11');
      px(ctx, sx + 22, gy - 15, shelter.width - 44, 3, '#3F5249');
      break;
    }

    case 'boat_hull': {
      // Overturned dry-docked wooden skiff propped on driftwood blocks (unlit crawl pocket!)
      px(ctx, sx + 8, gy - 44, shelter.width - 16, 44, '#05070B');
      px(ctx, sx + 16, gy - 40, shelter.width - 32, 40, '#0B1018');
      px(ctx, sx + 18, gy - 10, 18, 10, '#3D2B1F');
      px(ctx, sx + shelter.width - 36, gy - 10, 18, 10, '#3D2B1F');
      break;
    }

    case 'seawall_bunker': {
      // Thick shadowed concrete storm bunker cave cut into coastal seawall
      px(ctx, sx + 4, gy - shelter.height + 14, shelter.width - 8, shelter.height - 14, '#04060A');
      px(ctx, sx + 10, gy - shelter.height + 18, shelter.width - 20, shelter.height - 18, '#090F17');
      px(ctx, sx + 20, gy - 16, 48, 6, '#1E293B');
      break;
    }

    case 'ticket_booth': {
      // Dark unlit shuttered boardwalk ticket kiosk awning pocket
      px(ctx, sx + 8, gy - shelter.height + 16, shelter.width - 16, shelter.height - 16, '#05070B');
      px(ctx, sx + 14, gy - shelter.height + 20, shelter.width - 28, shelter.height - 20, '#0C101A');
      px(ctx, sx + 20, gy - 34, shelter.width - 40, 14, '#181426');
      break;
    }

    case 'carnival_tent': {
      // Wide darkened striped circus tent entrance alcove
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 0; row < shelter.height; row++) {
        const t = row / shelter.height;
        const halfW = Math.max(4, Math.floor((shelter.width / 2) * t));
        px(ctx, mid - halfW - 1, gy - shelter.height + row, halfW * 2 + 2, 1, '#090C11');
        px(ctx, mid - halfW, gy - shelter.height + row, halfW * 2, 1, row % 12 < 6 ? '#3D1520' : '#1E2233');
      }
      for (let row = 18; row < shelter.height; row++) {
        const t = (row - 18) / (shelter.height - 18);
        const halfOpen = Math.max(3, Math.floor(34 * t));
        px(ctx, mid - halfOpen, gy - shelter.height + row, halfOpen * 2, 1, '#04060A');
      }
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

export function drawShelterFront(
  ctx: CanvasRenderingContext2D,
  shelter: Shelter,
  camX: number,
  trashRattleX = 0
) {
  const jitter = shelter.kind === 'trash_can' ? trashRattleX : 0;
  const sx = Math.round(shelter.x - camX + jitter);
  if (sx + shelter.width < -45 || sx > VIEW_WIDTH + 45) return;
  const gy = CHAR_GROUND_Y;

  switch (shelter.kind) {
    case 'trash_can': {
      px(ctx, sx + 2, gy - 25, 38, 25, '#090C11');
      px(ctx, sx + 3, gy - 24, 36, 24, '#2A3340');
      px(ctx, sx + 6, gy - 22, 9, 21, '#526175');
      px(ctx, sx + 28, gy - 22, 8, 21, '#1E2530');
      px(ctx, sx + 1, gy - 27, 40, 4, '#090C11');
      px(ctx, sx + 2, gy - 26, 38, 3, '#64748B');
      px(ctx, sx + 11, gy - 21, 2, 18, '#141B24');
      px(ctx, sx + 20, gy - 21, 2, 18, '#3B485B');
      px(ctx, sx + 29, gy - 21, 2, 18, '#141B24');
      px(ctx, sx + 16, gy - 13, 6, 3, '#121821');
      break;
    }

    case 'garbage_mound': {
      drawTrashBag(ctx, sx + 2, gy - 20, 21, 20);
      drawTrashBag(ctx, sx + 55, gy - 21, 21, 21);
      px(ctx, sx + 63, gy - 19, 11, 19, '#090C11');
      px(ctx, sx + 64, gy - 18, 9, 18, '#0F141D');
      px(ctx, sx + 66, gy - 16, 6, 15, '#1E2736');
      break;
    }

    case 'wooden_bench': {
      px(ctx, sx - 1, gy - 15, shelter.width + 2, 5, '#090C11');
      px(ctx, sx, gy - 14, shelter.width, 3, '#4A3628');
      px(ctx, sx + 4, gy - 11, 6, 11, '#090C11');
      px(ctx, sx + 5, gy - 11, 4, 11, '#1A222E');
      px(ctx, sx + shelter.width - 10, gy - 11, 6, 11, '#090C11');
      px(ctx, sx + shelter.width - 9, gy - 11, 4, 11, '#1A222E');
      break;
    }

    case 'wooden_table': {
      px(ctx, sx - 1, gy - 37, shelter.width + 2, 8, '#090C11');
      px(ctx, sx, gy - 36, shelter.width, 6, '#543F2F');
      px(ctx, sx, gy - 36, shelter.width, 2, '#785B45');
      px(ctx, sx, gy - 31, shelter.width, 2, '#312319');
      px(ctx, sx + 4, gy - 30, 6, 30, '#090C11');
      px(ctx, sx + 5, gy - 30, 4, 30, '#443326');
      px(ctx, sx + shelter.width - 10, gy - 30, 6, 30, '#090C11');
      px(ctx, sx + shelter.width - 9, gy - 30, 4, 30, '#443326');
      break;
    }

    case 'canvas_tent': {
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 15; row < shelter.height; row++) {
        const t = (row - 15) / (shelter.height - 15);
        const flapEdge = Math.floor(26 * t);
        px(ctx, mid - flapEdge - 7, gy - shelter.height + row, 8, 1, '#090C11');
        px(ctx, mid - flapEdge - 6, gy - shelter.height + row, 7, 1, '#3B4B40');
        px(ctx, mid + flapEdge - 1, gy - shelter.height + row, 8, 1, '#090C11');
        px(ctx, mid + flapEdge, gy - shelter.height + row, 6, 1, '#202923');
      }
      // Guy-ropes and wooden tent pegs
      for (let i = 0; i < 6; i++) {
        px(ctx, sx - 5 + i, gy - 6 + i, 1, 1, '#475569');
        px(ctx, sx + shelter.width + 4 - i, gy - 6 + i, 1, 1, '#475569');
      }
      px(ctx, sx - 6, gy - 3, 5, 3, '#5C432D');
      px(ctx, sx + shelter.width + 1, gy - 3, 5, 3, '#5C432D');
      break;
    }

    case 'bus_stop': {
      px(ctx, sx + 2, gy - 83, 6, 83, '#090C11');
      px(ctx, sx + 3, gy - 82, 4, 82, '#2A3546');
      px(ctx, sx + 4, gy - 82, 2, 82, '#475569');
      px(ctx, sx + shelter.width - 8, gy - 83, 6, 83, '#090C11');
      px(ctx, sx + shelter.width - 7, gy - 82, 4, 82, '#2A3546');
      px(ctx, sx + shelter.width - 6, gy - 82, 2, 82, '#475569');

      const gapStart = shelter.roofGap ? shelter.roofGap[0] : 63;
      const gapEnd = shelter.roofGap ? shelter.roofGap[1] : 90;
      // Exposed broken rafters bridging the missing roof gap
      px(ctx, sx + gapStart - 2, gy - 89, gapEnd - gapStart + 4, 2, '#3D2D21');
      px(ctx, sx + gapStart + 6, gy - 94, 3, 7, '#4B3728');
      px(ctx, sx + gapEnd - 9, gy - 94, 3, 7, '#4B3728');

      // Shingled pitched bus-stop roof halves with dark outline
      px(ctx, sx - 5, gy - 96, gapStart + 6, 16, '#090C11');
      px(ctx, sx - 4, gy - 93, gapStart + 4, 12, '#1E2633');
      px(ctx, sx - 3, gy - 95, gapStart + 2, 3, '#475569');

      px(ctx, sx + gapEnd - 1, gy - 96, shelter.width - gapEnd + 6, 16, '#090C11');
      px(ctx, sx + gapEnd, gy - 93, shelter.width - gapEnd + 4, 12, '#1E2633');
      px(ctx, sx + gapEnd, gy - 95, shelter.width - gapEnd + 3, 3, '#475569');

      px(ctx, sx + gapStart, gy - 87, gapEnd - gapStart, 3, '#141A24');
      px(ctx, sx + gapStart, gy - 93, 6, 4, '#2D394B');
      px(ctx, sx + gapEnd - 6, gy - 92, 6, 6, '#2D394B');

      for (let rx = sx; rx < sx + shelter.width; rx += 10) {
        if (rx - sx >= gapStart - 3 && rx - sx <= gapEnd) continue;
        px(ctx, rx, gy - 90, 2, 9, '#121821');
      }
      // Dripping water beads from roof eaves
      px(ctx, sx + 12, gy - 80, 1, 3, '#7DD3FC');
      px(ctx, sx + shelter.width - 14, gy - 80, 1, 4, '#7DD3FC');
      break;
    }

    case 'big_umbrella': {
      // Huge ribbed octagonal street market umbrella canopy
      const mid = sx + Math.floor(shelter.width / 2);
      const topY = gy - shelter.height;
      // Finial spike
      px(ctx, mid - 2, topY - 4, 4, 6, '#94A3B8');
      // Stepped arched waterproof canvas dome
      for (let row = 0; row < 28; row++) {
        const t = row / 27;
        const halfW = Math.max(8, Math.floor((shelter.width / 2) * Math.sin(t * Math.PI * 0.52)));
        px(ctx, mid - halfW - 1, topY + row, halfW * 2 + 2, 1, '#090C11');
        const col = row < 5 ? '#64748B' : row < 14 ? '#3B4D63' : '#263447';
        px(ctx, mid - halfW, topY + row, halfW * 2, 1, col);
      }
      // Scalloped dark-trimmed valance + alternating amber market ribs
      px(ctx, sx - 1, topY + 26, shelter.width + 2, 6, '#090C11');
      for (let rx = sx; rx < sx + shelter.width; rx += 16) {
        px(ctx, rx, topY + 14, 7, 16, '#78350F');
        px(ctx, rx + 7, topY + 27, 9, 4, '#1E293B');
      }
      // Vertical rain drips off outer umbrella tips
      px(ctx, sx + 2, topY + 32, 1, 4, '#7DD3FC');
      px(ctx, sx + shelter.width - 3, topY + 32, 1, 5, '#7DD3FC');
      break;
    }

    case 'building_alcove': {
      // Heavy stone/brick foreground columns & concrete lintel overhang
      px(ctx, sx - 2, gy - shelter.height, shelter.width + 4, 22, '#090C11');
      px(ctx, sx, gy - shelter.height + 2, shelter.width, 18, '#1E2736');
      px(ctx, sx, gy - shelter.height + 2, shelter.width, 3, '#475569');
      // Left & right thick stone pillars
      px(ctx, sx, gy - shelter.height + 20, 14, shelter.height - 20, '#090C11');
      px(ctx, sx + 2, gy - shelter.height + 20, 10, shelter.height - 20, '#273345');
      px(ctx, sx + 4, gy - shelter.height + 20, 3, shelter.height - 20, '#3B4B62');
      px(ctx, sx + shelter.width - 14, gy - shelter.height + 20, 14, shelter.height - 20, '#090C11');
      px(ctx, sx + shelter.width - 12, gy - shelter.height + 20, 10, shelter.height - 20, '#273345');
      px(ctx, sx + shelter.width - 10, gy - shelter.height + 20, 3, shelter.height - 20, '#3B4B62');
      // Dripping overhang edge
      px(ctx, sx + 28, gy - shelter.height + 22, 1, 4, '#7DD3FC');
      px(ctx, sx + shelter.width - 34, gy - shelter.height + 22, 1, 3, '#7DD3FC');
      break;
    }

    case 'coffee_canopy': {
      // Wide timber-posted coffee shop porch canopy with striped café awning
      const topY = gy - shelter.height;
      px(ctx, sx + 3, topY + 18, 6, shelter.height - 18, '#090C11');
      px(ctx, sx + 4, topY + 18, 4, shelter.height - 18, '#4A3222');
      px(ctx, sx + shelter.width - 9, topY + 18, 6, shelter.height - 18, '#090C11');
      px(ctx, sx + shelter.width - 8, topY + 18, 4, shelter.height - 18, '#4A3222');

      px(ctx, sx - 4, topY, shelter.width + 8, 20, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 15, '#451A03');
      for (let rx = sx; rx < sx + shelter.width; rx += 16) {
        px(ctx, rx, topY + 2, 8, 15, '#7C2D12');
      }
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 2, '#92400E');
      px(ctx, sx + 18, topY + 20, 1, 4, '#93C5FD');
      px(ctx, sx + shelter.width - 22, topY + 20, 1, 3, '#93C5FD');
      break;
    }

    case 'pier_pavilion': {
      // Heavy wharf timber posts + sloped shingled harbor pavilion roof
      const topY = gy - shelter.height;
      px(ctx, sx + 3, topY + 20, 8, shelter.height - 20, '#090C11');
      px(ctx, sx + 5, topY + 20, 4, shelter.height - 20, '#3D2E24');
      px(ctx, sx + shelter.width - 11, topY + 20, 8, shelter.height - 20, '#090C11');
      px(ctx, sx + shelter.width - 9, topY + 20, 4, shelter.height - 20, '#3D2E24');

      px(ctx, sx + 12, topY, shelter.width - 24, 9, '#090C11');
      px(ctx, sx + 14, topY + 2, shelter.width - 28, 6, '#334155');
      px(ctx, sx - 5, topY + 8, shelter.width + 10, 14, '#090C11');
      px(ctx, sx - 3, topY + 10, shelter.width + 6, 10, '#1B2533');
      px(ctx, sx - 3, topY + 10, shelter.width + 6, 2, '#475569');
      px(ctx, sx + 16, topY + 22, 1, 4, '#7DD3FC');
      px(ctx, sx + shelter.width - 20, topY + 22, 1, 4, '#7DD3FC');
      break;
    }

    case 'shrine_gate': {
      // Classic dark-tiled curved kawara temple gate roof & heavy tie beam
      const topY = gy - shelter.height;
      px(ctx, sx + 6, topY + 26, shelter.width - 12, 7, '#090C11');
      px(ctx, sx + 8, topY + 27, shelter.width - 16, 5, '#4A2B1D');
      // Upper stepped kawara tiles
      px(ctx, sx + 18, topY, shelter.width - 36, 9, '#090C11');
      px(ctx, sx + 20, topY + 2, shelter.width - 40, 6, '#273449');
      px(ctx, sx + 4, topY + 8, shelter.width - 8, 10, '#090C11');
      px(ctx, sx + 6, topY + 10, shelter.width - 12, 7, '#1B2538');
      px(ctx, sx - 6, topY + 16, shelter.width + 12, 11, '#090C11');
      px(ctx, sx - 4, topY + 18, shelter.width + 8, 8, '#141D2C');
      px(ctx, sx - 4, topY + 18, shelter.width + 8, 2, '#475569');
      for (let tx = sx; tx < sx + shelter.width; tx += 11) {
        px(ctx, tx, topY + 10, 2, 16, '#2B3A52');
      }
      px(ctx, sx + 6, topY + 27, 1, 4, '#7DD3FC');
      px(ctx, sx + shelter.width - 8, topY + 27, 1, 4, '#7DD3FC');
      break;
    }

    case 'boxcar_hideout': {
      const topY = gy - shelter.height;
      // Boxcar corrugated left & right wall flanks + sliding door rolled aside
      px(ctx, sx, topY, shelter.width, 10, '#090C11');
      px(ctx, sx + 2, topY + 2, shelter.width - 4, 6, '#3B485B');
      px(ctx, sx + 4, topY + 10, 44, shelter.height - 16, '#3F2722');
      px(ctx, sx + shelter.width - 48, topY + 10, 44, shelter.height - 16, '#3F2722');
      for (let rx = sx + 8; rx < sx + 44; rx += 8) {
        px(ctx, rx, topY + 14, 2, shelter.height - 24, '#241614');
      }
      // Rolled-open sliding steel door on right flank
      px(ctx, sx + shelter.width - 52, topY + 12, 42, shelter.height - 20, '#090C11');
      px(ctx, sx + shelter.width - 50, topY + 14, 38, shelter.height - 24, '#52342E');
      break;
    }

    case 'viaduct_arch': {
      const topY = gy - shelter.height;
      // Heavy arched masonry bridge pillars & keystone arch ring
      px(ctx, sx - 2, topY, shelter.width + 4, 18, '#090C11');
      px(ctx, sx, topY + 2, shelter.width, 14, '#263242');
      px(ctx, sx, topY + 2, shelter.width, 3, '#475569');
      px(ctx, sx, topY + 16, 16, shelter.height - 16, '#090C11');
      px(ctx, sx + 2, topY + 16, 12, shelter.height - 16, '#2E3C4F');
      px(ctx, sx + shelter.width - 16, topY + 16, 16, shelter.height - 16, '#090C11');
      px(ctx, sx + shelter.width - 14, topY + 16, 12, shelter.height - 16, '#2E3C4F');
      break;
    }

    case 'signal_shack': {
      const topY = gy - shelter.height;
      // Corrugated tin sloped roof + timber frame doorway
      px(ctx, sx - 4, topY, shelter.width + 8, 14, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 10, '#273447');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 3, '#64748B');
      px(ctx, sx + 2, topY + 14, 14, shelter.height - 14, '#2A211B');
      px(ctx, sx + shelter.width - 16, topY + 14, 14, shelter.height - 14, '#2A211B');
      break;
    }

    case 'freight_container': {
      const topY = gy - shelter.height;
      // Corrugated ribbed steel container walls & propped cargo door edges
      px(ctx, sx, topY, shelter.width, 8, '#090C11');
      px(ctx, sx + 2, topY + 2, shelter.width - 4, 4, '#384B63');
      px(ctx, sx + 2, topY + 8, 34, shelter.height - 8, '#1E2D3D');
      px(ctx, sx + shelter.width - 36, topY + 8, 34, shelter.height - 8, '#1E2D3D');
      for (let rx = sx + 6; rx < sx + 34; rx += 6) {
        px(ctx, rx, topY + 10, 2, shelter.height - 12, '#0F1824');
      }
      for (let rx = sx + shelter.width - 32; rx < sx + shelter.width - 4; rx += 6) {
        px(ctx, rx, topY + 10, 2, shelter.height - 12, '#0F1824');
      }
      break;
    }

    case 'platform_canopy': {
      const topY = gy - shelter.height;
      // Riveted railway platform pillars & pitched galvanized steel roof
      px(ctx, sx + 4, topY + 16, 6, shelter.height - 16, '#090C11');
      px(ctx, sx + 5, topY + 16, 4, shelter.height - 16, '#334155');
      px(ctx, sx + shelter.width - 10, topY + 16, 6, shelter.height - 16, '#090C11');
      px(ctx, sx + shelter.width - 9, topY + 16, 4, shelter.height - 16, '#334155');
      px(ctx, sx - 6, topY, shelter.width + 12, 16, '#090C11');
      px(ctx, sx - 4, topY + 2, shelter.width + 8, 12, '#1E293B');
      px(ctx, sx - 4, topY + 2, shelter.width + 8, 3, '#64748B');
      px(ctx, sx + 12, topY + 16, 1, 4, '#7DD3FC');
      px(ctx, sx + shelter.width - 16, topY + 16, 1, 4, '#7DD3FC');
      break;
    }

    case 'log_woodshed': {
      const topY = gy - shelter.height;
      // Sloped cedar shingle shed roof & rough timber corner posts
      px(ctx, sx - 4, topY, shelter.width + 8, 16, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 12, '#3D2B1F');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 3, '#614634');
      px(ctx, sx + 2, topY + 16, 8, shelter.height - 16, '#090C11');
      px(ctx, sx + 3, topY + 16, 6, shelter.height - 16, '#4A3222');
      px(ctx, sx + shelter.width - 10, topY + 16, 8, shelter.height - 16, '#090C11');
      px(ctx, sx + shelter.width - 9, topY + 16, 6, shelter.height - 16, '#4A3222');
      break;
    }

    case 'hollow_tree': {
      const topY = gy - shelter.height;
      // Wide overhanging dense mossy cedar canopy sheltering the hollow below
      px(ctx, sx - 12, topY, shelter.width + 24, 32, '#090C11');
      px(ctx, sx - 10, topY + 2, shelter.width + 20, 26, '#122E25');
      px(ctx, sx - 6, topY + 4, shelter.width + 12, 10, '#1D4A3B');
      px(ctx, sx + 6, topY + 28, 22, shelter.height - 28, '#2C1E17');
      px(ctx, sx + shelter.width - 28, topY + 28, 22, shelter.height - 28, '#2C1E17');
      break;
    }

    case 'subway_kiosk': {
      const topY = gy - shelter.height;
      // Wrought-iron rail kiosk frame & dark slate arched hood
      px(ctx, sx - 4, topY, shelter.width + 8, 16, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 12, '#1A2433');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 2, '#475569');
      px(ctx, sx + 2, topY + 16, 8, shelter.height - 16, '#090C11');
      px(ctx, sx + 4, topY + 16, 4, shelter.height - 16, '#334155');
      px(ctx, sx + shelter.width - 10, topY + 16, 8, shelter.height - 16, '#090C11');
      px(ctx, sx + shelter.width - 8, topY + 16, 4, shelter.height - 16, '#334155');
      // Subtle weathered iron railing crossbar (unlit!)
      px(ctx, sx + 6, gy - 28, shelter.width - 12, 4, '#1E293B');
      break;
    }

    case 'bridge_underpass': {
      const topY = gy - shelter.height;
      // Riveted steel highway/rail girder beam & reinforced concrete piers
      px(ctx, sx - 4, topY, shelter.width + 8, 20, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 16, '#1E2736');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 3, '#475569');
      for (let rx = sx + 6; rx < sx + shelter.width; rx += 16) {
        px(ctx, rx, topY + 6, 3, 10, '#334155');
      }
      px(ctx, sx, topY + 20, 12, shelter.height - 20, '#090C11');
      px(ctx, sx + 2, topY + 20, 8, shelter.height - 20, '#2A3648');
      px(ctx, sx + shelter.width - 12, topY + 20, 12, shelter.height - 20, '#090C11');
      px(ctx, sx + shelter.width - 10, topY + 20, 8, shelter.height - 20, '#2A3648');
      break;
    }

    case 'street_stall': {
      const topY = gy - shelter.height;
      px(ctx, sx + 3, topY + 18, 5, shelter.height - 18, '#090C11');
      px(ctx, sx + 4, topY + 18, 3, shelter.height - 18, '#5C3828');
      px(ctx, sx + shelter.width - 8, topY + 18, 5, shelter.height - 18, '#090C11');
      px(ctx, sx + shelter.width - 7, topY + 18, 3, shelter.height - 18, '#5C3828');
      px(ctx, sx - 4, topY, shelter.width + 8, 18, '#090C11');
      for (let rx = sx - 2; rx < sx + shelter.width + 2; rx += 14) {
        px(ctx, rx, topY + 2, 7, 14, '#7F1D1D');
        px(ctx, rx + 7, topY + 2, 7, 14, '#1F2937');
      }
      break;
    }

    case 'park_gazebo': {
      const topY = gy - shelter.height;
      // Ornate dark wrought-iron Victorian conservatory cupola & pillars
      px(ctx, sx + Math.floor(shelter.width / 2) - 4, topY - 6, 8, 8, '#475569');
      px(ctx, sx + 14, topY, shelter.width - 28, 10, '#090C11');
      px(ctx, sx + 16, topY + 2, shelter.width - 32, 6, '#1E3A34');
      px(ctx, sx - 4, topY + 9, shelter.width + 8, 12, '#090C11');
      px(ctx, sx - 2, topY + 11, shelter.width + 4, 8, '#16302B');
      px(ctx, sx - 2, topY + 11, shelter.width + 4, 2, '#34D399');
      px(ctx, sx + 4, topY + 21, 5, shelter.height - 21, '#1E293B');
      px(ctx, sx + shelter.width - 9, topY + 21, 5, shelter.height - 21, '#1E293B');
      break;
    }

    case 'boat_hull': {
      // Overturned wooden rowboat keel & plank ribs creating a dry crawl hollow below
      const topY = gy - shelter.height;
      for (let row = 0; row < 28; row++) {
        const t = row / 27;
        const inset = Math.floor((1 - Math.sin(t * Math.PI * 0.5)) * 22);
        px(ctx, sx + inset - 1, topY + row, shelter.width - inset * 2 + 2, 1, '#090C11');
        px(
          ctx,
          sx + inset,
          topY + row,
          shelter.width - inset * 2,
          1,
          row < 6 ? '#64748B' : row < 15 ? '#4A3222' : '#322116'
        );
      }
      px(ctx, sx, topY + 26, shelter.width, 4, '#7F1D1D');
      break;
    }

    case 'seawall_bunker': {
      const topY = gy - shelter.height;
      // Heavy sloped concrete coastal storm bunker roof & flanking masonry walls
      px(ctx, sx - 4, topY, shelter.width + 8, 22, '#090C11');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 18, '#283546');
      px(ctx, sx - 2, topY + 2, shelter.width + 4, 3, '#64748B');
      px(ctx, sx, topY + 22, 14, shelter.height - 22, '#1E293B');
      px(ctx, sx + shelter.width - 14, topY + 22, 14, shelter.height - 22, '#1E293B');
      break;
    }

    case 'ticket_booth': {
      const topY = gy - shelter.height;
      // Striped carnival ticket booth roof & counter frame
      px(ctx, sx - 4, topY, shelter.width + 8, 18, '#090C11');
      for (let rx = sx - 2; rx < sx + shelter.width + 2; rx += 12) {
        px(ctx, rx, topY + 2, 6, 14, '#7C2D12');
        px(ctx, rx + 6, topY + 2, 6, 14, '#334155');
      }
      px(ctx, sx + 2, topY + 18, 12, shelter.height - 18, '#262038');
      px(ctx, sx + shelter.width - 14, topY + 18, 12, shelter.height - 18, '#262038');
      break;
    }

    case 'carnival_tent': {
      const mid = sx + Math.floor(shelter.width / 2);
      for (let row = 18; row < shelter.height; row++) {
        const t = (row - 18) / (shelter.height - 18);
        const flap = Math.floor(34 * t);
        px(ctx, mid - flap - 8, gy - shelter.height + row, 9, 1, '#090C11');
        px(ctx, mid - flap - 7, gy - shelter.height + row, 8, 1, '#5B1E2E');
        px(ctx, mid + flap - 1, gy - shelter.height + row, 9, 1, '#090C11');
        px(ctx, mid + flap, gy - shelter.height + row, 7, 1, '#262B40');
      }
      break;
    }
  }
}

function drawTrashBag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  px(ctx, x - 1, y + 6, w + 2, h - 5, '#07090D');
  px(ctx, x + 3, y + 3, w - 6, h - 3, '#0D1219');
  px(ctx, x, y + 7, w, h - 7, '#0D1219');
  px(ctx, x + Math.floor(w / 2) - 3, y, 6, 4, '#1B2533');
  px(ctx, x + 4, y + 7, Math.max(3, Math.floor(w * 0.34)), 3, '#394A63');
  px(ctx, x + 3, y + 12, 3, 6, '#263447');
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  char: Character,
  camX: number,
  isSelected: boolean
) {
  if (char.insideBuilding) return;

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
  if (
    char.isSmoking &&
    char.pose !== 'sleeping' &&
    (char.kind.startsWith('human') || char.kind === 'sleeper' || char.kind === 'couple')
  ) {
    const cigY = char.pose === 'resting' ? -35 : char.pose === 'laying' ? -10 : -40;
    const cigX = char.pose === 'laying' ? -22 : 6;
    px(ctx, cigX, cigY, 4, 1, '#E2E8F0');
    const puffGlow = Math.sin(char.animTime * 3.5) > 0.3;
    px(ctx, cigX + (char.pose === 'laying' ? -1 : 4), cigY, 2, 1, puffGlow ? '#FB923C' : '#EA580C');
  }

  // Glistening storm water droplets clinging to damp or spray-dusted characters (even inside shelters!)
  if (char.dryness < 88 && char.pose !== 'sleeping') {
    const isHuman = char.kind.startsWith('human') || char.kind === 'couple' || char.kind === 'sleeper';
    const dripPhase = Math.floor(char.animTime * 5) % 4;
    if (isHuman) {
      sp(ctx, -3, -27, 1, 1, '#BAE6FD');
      sp(ctx, 2, -20 + dripPhase, 1, 1, '#7DD3FC');
      if (char.dryness < 72) {
        sp(ctx, -4, -14, 1, 2, '#93C5FD');
      }
    } else if (char.kind !== 'bird') {
      sp(ctx, -4, -11 + (dripPhase % 2), 1, 1, '#93C5FD');
      sp(ctx, 3, -9, 1, 1, '#BAE6FD');
    }
  }

  ctx.restore();

  if ((char.interactionIcon || char.chatText) && (char.interactionTimer ?? 0) > 0) {
    const baseY =
      cy -
      (char.kind === 'bird'
        ? 27
        : char.kind.startsWith('human') || char.kind === 'couple' || char.kind === 'sleeper'
          ? 58
          : 36);
    if (char.chatText) {
      const staggerY = char.facing === 1 ? -16 : 0;
      const offsetX = char.facing === 1 ? -16 : 16;
      drawChatBubble(ctx, cx + offsetX, baseY + staggerY, char.chatText, char.facing);
    } else if (char.interactionIcon) {
      drawInteractionBubble(ctx, cx, baseY, char.interactionIcon);
    }
  }

  if (isSelected) {
    const markerY =
      cy -
      (char.kind.startsWith('human') || char.kind === 'couple' || char.kind === 'sleeper'
        ? 64
        : char.kind === 'bird'
          ? 24
          : 34);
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

function drawChatBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  text: string,
  facing: number
) {
  ctx.font = 'bold 9px monospace';
  const metrics = ctx.measureText(text);
  const bw = Math.min(144, Math.max(46, Math.ceil(metrics.width) + 12));
  const bh = 15;
  const bx = Math.max(6, Math.min(VIEW_WIDTH - bw - 6, Math.round(cx - bw / 2)));
  const topY = Math.max(6, by - bh);

  px(ctx, bx - 1, topY - 1, bw + 2, bh + 2, '#070A0F');
  px(ctx, bx, topY, bw, bh, '#111927');
  px(ctx, bx + 1, topY + 1, bw - 2, 1, '#334155');
  const tailX = Math.max(bx + 6, Math.min(bx + bw - 8, Math.round(cx + (facing === 1 ? 6 : -6))));
  px(ctx, tailX, topY + bh, 3, 3, '#070A0F');
  px(ctx, tailX + 1, topY + bh, 1, 2, '#111927');

  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(text, bx + 6, topY + 11, bw - 10);
}

function drawInteractionBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  icon: InteractionIcon
) {
  px(ctx, cx - 7, by - 13, 15, 11, '#090C11');
  px(ctx, cx - 6, by - 12, 13, 9, '#1E293B');
  px(ctx, cx - 1, by - 2, 3, 3, '#090C11');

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
  const outline = '#090C11';
  const bagMain = '#2E4034';
  const bagDark = '#1A261E';
  const bagRim = '#516B59';
  const coat = char.wearingRaincoat ? '#EAB308' : '#3F322A';
  const skin = '#C99676';
  const beard = '#94A3B8';
  const beanie = '#7C2D12';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.5) > 0.2 ? -1 : 0;
    sp(ctx, -16, -9, 31, 9, outline);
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
    sp(ctx, -6, -25, 12, 24, outline);
    sp(ctx, -5, -16, 10, 14, bagMain);
    sp(ctx, -5, -16, 3, 14, bagDark);
    sp(ctx, -3, -22, 6, 6, skin);
    sp(ctx, -4, -24, 6, 3, beanie);
    sp(ctx, 0, -18, 4, 3, beard);
    sp(ctx, 1, -20, 1, 1, '#111827');
    if (char.hasUmbrella) drawOpenUmbrella(ctx, 0, -29, 'slate');
    return;
  }

  const panicking = (char.panicTimer ?? 0) > 0;
  const chatting = (char.chatPauseTimer ?? 0) > 0 && !panicking && !char.runningForShelter;
  const frame = chatting ? 1 : Math.floor(char.animTime * (panicking ? 14 : 5.8)) % 4;
  const bob = chatting ? (Math.sin(char.animTime * 4) > 0.6 ? -1 : 0) : frame === 1 || frame === 3 ? -1 : 0;
  const legA = chatting ? 0 : frame === 0 ? -(panicking ? 4 : 2) : frame === 2 ? (panicking ? 4 : 2) : 0;
  sp(ctx, -5, -29 + bob, 11, 29, outline);
  sp(ctx, -1 - legA, -8, 3, 7, '#1E293B');
  sp(ctx, -1 + legA, -8, 3, 7, '#334155');
  sp(ctx, -1 + legA, -2, 4, 2, '#0F131A');
  sp(ctx, -4, -20 + bob, 8, 12, coat);
  sp(ctx, -7, -19 + bob, 4, 8, bagMain);
  sp(ctx, -7, -19 + bob, 4, 2, bagRim);
  sp(ctx, -3, -26 + bob, 6, 6, skin);
  sp(ctx, -4, -28 + bob, 6, 3, beanie);
  sp(ctx, 0, -22 + bob, 3, 2, beard);
  if (panicking && !char.hasUmbrella) {
    sp(ctx, 3, -27 + bob, 2, 7, coat);
    sp(ctx, 3, -29 + bob, 2, 2, skin);
  }
  if (char.hasUmbrella) drawOpenUmbrella(ctx, 1, -31 + bob, 'slate');
}

function drawCoupleSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const outline = '#090C11';
  const coatA = char.wearingRaincoat ? '#EAB308' : '#283244';
  const coatALight = char.wearingRaincoat ? '#FDE047' : '#3E4B5E';
  const coatB = '#7A2E39';
  const coatBLight = '#9F3D4B';
  const skin = '#D6A382';
  const pants = '#1E293B';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.7) > 0.2 ? -1 : 0;
    sp(ctx, -18, -11, 29, 10, outline);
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
    sp(ctx, -8, -26, 16, 26, outline);
    sp(ctx, -6, -24, 5, 5, skin);
    sp(ctx, -7, -25, 5, 2, '#1F1612');
    sp(ctx, -7, -19, 7, 10, coatA);
    sp(ctx, 1, -23, 5, 5, skin);
    sp(ctx, 0, -24, 6, 3, '#3B2318');
    sp(ctx, 0, -18, 7, 9, coatB);
    sp(ctx, -4, -9, 11, 4, pants);
    sp(ctx, 3, -7, 3, 6, pants);
    if (char.hasUmbrella) drawWideSharedUmbrella(ctx, -1, -30);
    return;
  }

  const panicking = (char.panicTimer ?? 0) > 0;
  const chatting = (char.chatPauseTimer ?? 0) > 0 && !panicking && !char.runningForShelter;
  const frame = chatting ? 1 : Math.floor(char.animTime * (panicking ? 14.5 : 6.0)) % 4;
  const bob = chatting ? 0 : frame === 1 || frame === 3 ? -1 : 0;
  const legA = chatting ? 0 : frame === 0 ? -(panicking ? 4 : 2) : frame === 2 ? (panicking ? 4 : 2) : 0;

  // Crisp dark silhouettes
  sp(ctx, -9, -27 + bob, 9, 27, outline);
  sp(ctx, -2, -29 + bob, 9, 29, outline);

  sp(ctx, -5 - legA, -8, 3, 7, '#131B28');
  sp(ctx, -5 + legA, -8, 3, 7, pants);
  sp(ctx, -8, -19 + bob, 7, 11, coatB);
  sp(ctx, -4, -19 + bob, 2, 10, coatBLight);
  sp(ctx, -7, -25 + bob, 5, 5, skin);
  sp(ctx, -8, -26 + bob, 6, 3, '#3B2318');

  sp(ctx, 1 - legA, -9, 3, 8, '#131B28');
  sp(ctx, 1 + legA, -9, 3, 8, pants);
  sp(ctx, -1, -21 + bob, 7, 12, coatA);
  sp(ctx, 3, -21 + bob, 2, 11, coatALight);
  sp(ctx, 0, -27 + bob, 5, 5, skin);
  sp(ctx, -1, -28 + bob, 6, 3, '#1F1612');

  if (panicking && !char.hasUmbrella) {
    sp(ctx, 6, -26 + bob, 2, 6, coatALight);
    sp(ctx, 6, -28 + bob, 2, 2, skin);
  }

  if (char.hasUmbrella) drawWideSharedUmbrella(ctx, -1, -31 + bob);
}

function drawWideSharedUmbrella(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  sp(ctx, ox + 2, oy + 4, 1, 13, '#64748B');
  sp(ctx, ox + 1, oy + 16, 2, 2, '#92400E');
  sp(ctx, ox + 2, oy - 3, 1, 2, '#94A3B8');
  sp(ctx, ox - 8, oy - 3, 21, 3, '#090C11');
  sp(ctx, ox - 15, oy, 35, 5, '#090C11');
  sp(ctx, ox - 7, oy - 2, 19, 2, '#B45309');
  sp(ctx, ox - 12, oy, 29, 2, '#F59E0B');
  sp(ctx, ox - 15, oy + 2, 35, 2, '#B45309');
  sp(ctx, ox - 16, oy + 4, 37, 1, '#451A03');
}

function drawHumanSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const outline = '#090C11';
  const yellowCoat = char.wearingRaincoat;
  const coatMain = yellowCoat ? '#EAB308' : '#2D3748';
  const coatDark = yellowCoat ? '#A16207' : '#1A202C';
  const coatLight = yellowCoat ? '#FEF08A' : '#4A5568';
  const shirt = yellowCoat ? '#B45309' : '#94A3B8';
  const pants = '#243447';
  const pantsDark = '#151F2B';
  const skin = '#D6A382';
  const skinShadow = '#B27D5E';
  const hair = '#2E1F18';
  const hairHighlight = '#4E372B';
  const boot = '#0F131A';

  if (char.pose === 'laying' || char.pose === 'sleeping') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.8) > 0.2 ? -1 : 0;
    if (char.pose === 'laying') {
      sp(ctx, -21, -10, 37, 10, outline);
      sp(ctx, -14, -6, 26, 5, coatMain);
      sp(ctx, -14, -3, 26, 2, coatDark);
      sp(ctx, 11, -6, 4, 5, boot);
      sp(ctx, -19, -8, 6, 6, skin);
      sp(ctx, -20, -9, 6, 3, hair);
      sp(ctx, -15, -6, 1, 1, '#111827');
      if (char.hasUmbrella) sp(ctx, -12, -1, 20, 1, '#475569');
    } else {
      sp(ctx, -18, -8 + breath, 32, 8, outline);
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
    sp(ctx, -5, -26, 11, 26, outline);
    sp(ctx, -3, -24, 6, 6, skin);
    sp(ctx, -3, -20, 2, 2, skinShadow);
    sp(ctx, -4, -25, 6, 3, hair);
    sp(ctx, -3, -25, 3, 1, hairHighlight);
    sp(ctx, 1, -22, 1, 1, '#111827');
    sp(ctx, -4, -18, 8, 10, coatMain);
    sp(ctx, -4, -18, 2, 10, coatDark);
    sp(ctx, 2, -18, 2, 9, coatLight);
    sp(ctx, 1, -18, 2, 3, shirt);
    if (yellowCoat) sp(ctx, -5, -19, 3, 4, coatDark);
    sp(ctx, -2, -9, 8, 4, pants);
    sp(ctx, 4, -7, 3, 6, pantsDark);
    sp(ctx, 4, -2, 4, 2, boot);
    if (char.hasUmbrella) drawOpenUmbrella(ctx, 0, -29, char.wearingRaincoat ? 'amber' : 'slate');
    return;
  }

  const panicking = (char.panicTimer ?? 0) > 0;
  const chatting = (char.chatPauseTimer ?? 0) > 0 && !char.runningForShelter && !panicking;
  const running = Boolean(char.runningForShelter) || panicking;
  const lean = chatting ? 0 : running ? 3 : char.strugglingInWind ? 2 : 0;
  const frameRate = panicking ? 16 : running ? 13 : char.strugglingInWind ? 9 : 6.5;
  const frame = chatting ? 1 : Math.floor(char.animTime * frameRate) % 4;
  const bob = chatting
    ? Math.sin(char.animTime * 4.5) > 0.7
      ? -1
      : 0
    : frame === 1 || frame === 3
      ? -1
      : 0;
  const stride = panicking ? 5 : running ? 4 : 3;
  const legA = chatting ? 0 : frame === 0 ? -stride : frame === 2 ? stride : 0;
  const legB = -legA;

  // Crisp outer pixel silhouette
  sp(ctx, -5 + Math.floor(lean / 2), -29 + bob, 10, 21, outline);
  sp(ctx, -2 + Math.min(legA, legB), -10, 6 + Math.abs(legA), 10, outline);

  // Articulated legs + dark boots
  sp(ctx, -1 + legB, -9, 3, 8, pantsDark);
  sp(ctx, -1 + legB, -2, 4, 2, boot);
  sp(ctx, -1 + legA, -9, 3, 8, pants);
  sp(ctx, -1 + legA, -2, 4, 2, boot);

  // Coat torso with dark outline, lapel, fold shading, & collar
  sp(ctx, -4 + Math.floor(lean / 2), -21 + bob, 8, 13, coatMain);
  sp(ctx, -4 + Math.floor(lean / 2), -21 + bob, 2, 13, coatDark);
  sp(ctx, 2 + Math.floor(lean / 2), -21 + bob, 2, 12, coatLight);
  sp(ctx, 1 + Math.floor(lean / 2), -21 + bob, 2, 4, shirt);
  if (yellowCoat) sp(ctx, -5 + Math.floor(lean / 2), -22 + bob, 3, 4, coatDark);

  // Detailed head: hair highlight, jawline shadow, eye
  sp(ctx, -3 + lean, -27 + bob, 6, 6, skin);
  sp(ctx, -3 + lean, -23 + bob, 2, 2, skinShadow);
  sp(ctx, -4 + lean, -28 + bob, 6, 3, hair);
  sp(ctx, -3 + lean, -28 + bob, 3, 1, hairHighlight);
  sp(ctx, 1 + lean, -25 + bob, 1, 1, '#111827');

  // Expressive arm & hand (frantic raised arms in panic, shielding face while running, or gesturing while chatting!)
  if (panicking && !char.hasUmbrella) {
    const flail = frame % 2 === 0 ? -1 : 1;
    sp(ctx, 4 + Math.floor(lean / 2), -27 + bob + flail, 2, 7, coatLight);
    sp(ctx, 4 + Math.floor(lean / 2), -29 + bob + flail, 2, 2, skin);
    sp(ctx, -6 + Math.floor(lean / 2), -25 + bob - flail, 2, 6, coatDark);
    sp(ctx, -6 + Math.floor(lean / 2), -27 + bob - flail, 2, 2, skin);
  } else {
    const armSwing = running
      ? 3
      : chatting
        ? Math.sin(char.animTime * 6) > 0
          ? 3
          : 1
        : frame === 0
          ? 2
          : frame === 2
            ? -2
            : 0;
    const armX = -1 + (char.hasUmbrella ? 2 : armSwing) + Math.floor(lean / 2);
    sp(ctx, armX, running ? -23 + bob : -19 + bob, 2, 7, coatLight);
    sp(ctx, armX, running ? -17 + bob : -12 + bob, 2, 2, skin);
  }

  if (char.hasUmbrella) {
    drawOpenUmbrella(ctx, 1 + lean, -31 + bob, char.wearingRaincoat ? 'amber' : 'slate');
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

  const cTop = palette === 'amber' ? '#F59E0B' : '#334155';
  const cMid = palette === 'amber' ? '#FDE047' : '#64748B';
  const cBot = palette === 'amber' ? '#B45309' : '#1E293B';
  const cRim = '#090C11';

  sp(ctx, ox - 6, oy - 3, 15, 3, cRim);
  sp(ctx, ox - 12, oy, 27, 5, cRim);
  sp(ctx, ox - 5, oy - 2, 13, 2, cTop);
  sp(ctx, ox - 9, oy, 21, 2, cMid);
  sp(ctx, ox - 11, oy + 2, 25, 2, cBot);
  sp(ctx, ox - 12, oy + 4, 27, 1, cRim);
}

function drawDogSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const outline = '#090C11';
  const fur = '#A87C4F';
  const furDark = '#6B4C2E';
  const furLight = '#C89B6C';
  const ear = '#4A331D';

  if (char.pose === 'sleeping' || char.pose === 'laying') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 1.9) > 0.2 ? -1 : 0;
    sp(ctx, -9, -8 + breath, 21, 8, outline);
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
    sp(ctx, -7, -15, 16, 15, outline);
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

  sp(ctx, -9, -15 + bob, 22, 12, outline);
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
  const outline = '#090C11';
  const grey = '#64748B';
  const dark = '#334155';
  const light = '#94A3B8';

  if (char.pose === 'sleeping' || char.pose === 'laying') {
    const breath = char.pose === 'sleeping' && Math.sin(char.animTime * 2.1) > 0.2 ? -1 : 0;
    sp(ctx, -8, -9 + breath, 16, 9, outline);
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
    sp(ctx, -5, -16, 10, 16, outline);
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
  sp(ctx, -7, -14, 16, 11, outline);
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
  sp(ctx, ox - 5, oy - 1, 11, 4, '#090C11');
  sp(ctx, ox - 4, oy, 9, 2, '#F59E0B');
  sp(ctx, ox - 6, oy + 2, 13, 1, '#B45309');
}

function drawBirdSprite(ctx: CanvasRenderingContext2D, char: Character) {
  const outline = '#090C11';
  const feather = char.wearingRaincoat ? '#D97706' : '#786250';
  const chest = char.wearingRaincoat ? '#FDE047' : '#C4B5A3';
  const wing = '#4D3D30';
  const beak = '#F59E0B';

  if (char.pose === 'sleeping') {
    const breath = Math.sin(char.animTime * 2.5) > 0.3 ? -1 : 0;
    sp(ctx, -5, -6 + breath, 9, 6, outline);
    sp(ctx, -4, -4 + breath, 7, 4, feather);
    sp(ctx, -2, -5 + breath, 4, 2, wing);
    sp(ctx, 1, -3, 2, 1, chest);
    return;
  }

  if (char.pose === 'laying') {
    sp(ctx, -5, -7, 10, 7, outline);
    sp(ctx, -4, -4, 7, 4, feather);
    sp(ctx, -1, -6, 4, 3, feather);
    sp(ctx, 3, -5, 2, 1, beak);
    sp(ctx, 1, -5, 1, 1, '#090C11');
    return;
  }

  if (char.pose === 'resting') {
    sp(ctx, -6, -10, 12, 9, outline);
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
  sp(ctx, -6, -10 + hop, 12, 9, outline);
  sp(ctx, -5, -4 + hop, 3, 2, wing);
  sp(ctx, -3, -6 + hop, 5, 4, feather);
  sp(ctx, -1, -5 + hop, 3, 2, chest);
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

export function drawFlyingDebris(
  ctx: CanvasRenderingContext2D,
  debris: FlyingDebris[],
  camX: number
) {
  for (const d of debris) {
    const sx = Math.round(d.x - camX);
    const sy = Math.round(d.y);
    if (sx < -45 || sx > VIEW_WIDTH + 45) continue;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(d.angle);

    if (d.kind === 'tin_can') {
      px(ctx, -5, -4, 10, 8, '#090C11');
      px(ctx, -4, -3, 8, 6, d.color);
      px(ctx, -2, -3, 4, 2, '#E2E8F0');
    } else if (d.kind === 'trash_lid') {
      px(ctx, -11, -3, 22, 6, '#090C11');
      px(ctx, -10, -2, 20, 4, '#64748B');
      px(ctx, -7, -2, 14, 1, '#CBD5E1');
      px(ctx, -3, -4, 6, 2, '#94A3B8');
    } else if (d.kind === 'trash_bin') {
      px(ctx, -14, -12, 28, 24, '#090C11');
      px(ctx, -13, -11, 26, 22, '#334155');
      px(ctx, -11, -9, 22, 6, '#64748B');
      px(ctx, -11, -1, 22, 2, '#1E293B');
      px(ctx, -11, 4, 22, 2, '#1E293B');
    } else if (d.kind === 'newspaper') {
      px(ctx, -7, -5, 14, 10, '#090C11');
      px(ctx, -6, -4, 12, 8, '#CBD5E1');
      px(ctx, -4, -2, 8, 1, '#475569');
      px(ctx, -4, 1, 6, 1, '#475569');
    } else {
      // swirling dark plastic bag
      px(ctx, -6, -5, 12, 9, '#090C11');
      px(ctx, -5, -4, 10, 7, '#1E293B');
      px(ctx, -4, -6, 3, 2, '#334155');
      px(ctx, 2, -6, 3, 2, '#334155');
    }

    ctx.restore();
  }
}

export function drawLightningImpacts(
  ctx: CanvasRenderingContext2D,
  impacts: LightningImpact[],
  camX: number
) {
  for (const imp of impacts) {
    const sx = Math.round(imp.x - camX);
    const sy = Math.round(imp.y);
    if (sx < -60 || sx > VIEW_WIDTH + 60) continue;
    const t = Math.max(0, imp.life / imp.maxLife);

    if (t > 0.45) {
      const haloAlpha = ((t - 0.45) / 0.55) * 0.72;
      ctx.fillStyle = `rgba(125, 211, 252, ${haloAlpha.toFixed(2)})`;
      ctx.fillRect(sx - 12, sy - 12, 24, 24);
      ctx.fillStyle = `rgba(255, 255, 255, ${haloAlpha.toFixed(2)})`;
      ctx.fillRect(sx - 5, sy - 5, 10, 10);
    }

    for (const sp of imp.sparks) {
      const spx = Math.round(sp.x - camX);
      const spy = Math.round(sp.y);
      ctx.fillStyle = sp.color;
      ctx.fillRect(spx, spy, 2, 2);
    }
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
    ctx.fillRect(0, GROUND_Y - 36, VIEW_WIDTH, 68);
    if (weather === 'thunderstorm' || weather === 'deluge') {
      ctx.fillStyle = `rgba(186, 214, 248, ${(mistAlpha * 0.35).toFixed(2)})`;
      ctx.fillRect(0, GROUND_Y + 2, VIEW_WIDTH, 32);
    }
  }

  for (const d of raindrops) {
    const sx = Math.round(d.x - camX);
    if (sx < -32 || sx > VIEW_WIDTH + 32) continue;
    const sy = Math.round(d.y);
    const dx = Math.round((windX * d.length) / 260);

    const flashBoost = flashAlpha * 0.34;
    ctx.strokeStyle =
      d.layer === 'fg'
        ? `rgba(196, 224, 255, ${Math.min(0.98, d.alpha + flashBoost).toFixed(2)})`
        : d.layer === 'mid'
          ? `rgba(148, 184, 226, ${Math.min(0.82, d.alpha * 0.72 + flashBoost * 0.6).toFixed(2)})`
          : `rgba(110, 142, 184, ${Math.min(0.68, d.alpha * 0.5 + flashBoost * 0.4).toFixed(2)})`;
    ctx.lineWidth = d.layer === 'fg' && (weather === 'deluge' || weather === 'thunderstorm') ? 1.5 : 1;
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
    ctx.fillRect(sx, sy, weather === 'deluge' ? 2 : 1, 1);
  }
}
