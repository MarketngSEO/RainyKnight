import { LOGICAL_HEIGHT, TownConfig, VIEW_WIDTH } from '../data/townData';
import type {
  BlownUmbrella,
  Character,
  FlyingDebris,
  LightningBolt,
  LightningImpact,
  PuddleRipple,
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

export interface OppositeStreetRenderParams {
  ctx: CanvasRenderingContext2D;
  town: TownConfig;
  focusWorldX: number;
  skyHorizonShiftY: number;
  elevationOffsetY: number;
  groundY: number;
  characters: Character[];
  raindrops: Raindrop[];
  ripples: PuddleRipple[];
  blownUmbrellas: BlownUmbrella[];
  flyingDebris: FlyingDebris[];
  lightningImpacts: LightningImpact[];
  smokePuffs: SmokePuff[];
  bolts: LightningBolt[];
  flashAlpha: number;
  windX: number;
  weather: WeatherMode;
  timeSec: number;
  showPassingTrain?: boolean;
  includeSidewalkCharacters?: boolean;
}

/**
 * Renders the 180-degree opposite (South-facing) side of the street when looking OUT
 * from inside a North-side Apartment Window, Coffee Shop glass wall, or Train Station Hall.
 * Horizontal screen position, character walking direction, and rain slant are flipped 180°
 * relative to `focusWorldX`, and the streetscape depicts distinct opposite-side storefronts,
 * waterfronts, parks, piers, or rail platforms rather than the North facade.
 */
export function renderOppositeStreet({
  ctx,
  town,
  focusWorldX,
  skyHorizonShiftY,
  elevationOffsetY,
  groundY,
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
  showPassingTrain = false,
  includeSidewalkCharacters = true,
}: OppositeStreetRenderParams) {
  // Flip camera X anchor so parallax shifts consistently with opposite street orientation
  const oppCamX = Math.max(0, 2040 - focusWorldX - VIEW_WIDTH / 2);

  // 1. Stormy Sky & South-side Distant Horizon
  drawSkyAndDistantSkyline(ctx, town, oppCamX, timeSec, flashAlpha, bolts, skyHorizonShiftY);

  // Base atmospheric fog backdrop below horizon
  const backdropTint = getOppositeBackdropTint(town.id);
  px(ctx, 0, Math.max(96, groundY - 210), VIEW_WIDTH, LOGICAL_HEIGHT - Math.max(96, groundY - 210), backdropTint);

  // 2. Completely distinct Opposite-Side Streetscape per town
  drawOppositeSideArchitecture(ctx, town, focusWorldX, groundY, elevationOffsetY, flashAlpha, timeSec);

  // Optional Train Station Track & Passing Night Train on opposite platform side
  if (showPassingTrain) {
    drawOppositeStationTrackAndTrain(ctx, groundY, timeSec);
  }

  // 3. Opposite Wet Curb, Rain-Slicked Road & Vertical Reflections
  drawOppositeWetStreet(ctx, town, focusWorldX, groundY, ripples, flashAlpha, weather, timeSec);

  // 4. Mirror live outdoor characters 180° across `focusWorldX`
  // In opposite view: a person walking right in North camera is seen moving left when facing South.
  const oppOriginCam = focusWorldX - VIEW_WIDTH / 2;
  const toOppX = (worldX: number) => VIEW_WIDTH / 2 - (worldX - focusWorldX);

  const visibleChars = characters
    .filter((c) => {
      if (c.insideBuilding) return false;
      if (!includeSidewalkCharacters && c.occupiedShelterId) return false;
      const ox = toOppX(c.x);
      return ox >= -48 && ox <= VIEW_WIDTH + 48;
    })
    .sort((a, b) => a.y - b.y);

  for (const c of visibleChars) {
    const ox = toOppX(c.x);
    const charClone: Character = {
      ...c,
      // drawCharacter renders at char.x - camX; setting camX=0 places it directly at `ox`
      x: ox,
      y: groundY + 4 + (c.y % 5),
      facing: (c.facing === 1 ? -1 : 1) as 1 | -1,
    };
    drawCharacter(ctx, charClone, 0, false);
  }

  // Mirror smoke puffs, blown umbrellas, debris, and lightning impacts 180°
  const oppSmoke: SmokePuff[] = smokePuffs.map((p) => ({
    ...p,
    x: toOppX(p.x),
    y: groundY - 24 + (p.y - 310),
    vx: -p.vx,
  }));
  drawSmokePuffs(ctx, oppSmoke, 0);

  const oppUmbrellas: BlownUmbrella[] = blownUmbrellas.map((u) => ({
    ...u,
    x: toOppX(u.x),
    y: Math.min(groundY + 12, u.y - 26 + elevationOffsetY),
    vx: -u.vx,
  }));
  drawBlownUmbrellas(ctx, oppUmbrellas, 0);

  const oppDebris: FlyingDebris[] = flyingDebris.map((d) => ({
    ...d,
    x: toOppX(d.x),
    y: Math.min(groundY + 16, d.y - 22 + elevationOffsetY),
    vx: -d.vx,
  }));
  drawFlyingDebris(ctx, oppDebris, 0);

  const oppImpacts: LightningImpact[] = lightningImpacts.map((imp) => ({
    ...imp,
    x: toOppX(imp.x),
    y: groundY - 4,
  }));
  drawLightningImpacts(ctx, oppImpacts, 0);

  // Flip raindrop horizontal slant for opposite viewing direction
  const oppDrops: Raindrop[] = raindrops.map((d) => ({
    ...d,
    x: VIEW_WIDTH - (((d.x - oppOriginCam) % VIEW_WIDTH + VIEW_WIDTH) % VIEW_WIDTH),
  }));
  drawRainAndSplashes(ctx, oppDrops, [], 0, -windX, weather, flashAlpha);
}

function getOppositeBackdropTint(townId: TownConfig['id']): string {
  switch (townId) {
    case 'junky_town':
      return '#0F1521';
    case 'japan_town':
      return '#0A0F1A';
    case 'harbor_pier':
      return '#0B1622';
    case 'metro_overpass':
      return '#11141E';
    case 'old_market':
      return '#131724';
    case 'hillside_station':
      return '#0A111D';
    case 'iron_junction':
      return '#11151E';
    case 'pinewood_depot':
      return '#0C1720';
    case 'subterranean_terminal':
      return '#08101C';
    case 'neon_chinatown':
      return '#140C14';
    case 'botanical_greenhouse':
      return '#0B1716';
    case 'coastal_lighthouse':
      return '#091521';
    case 'abandoned_amusement':
      return '#11101C';
  }
}

function drawOppositeSideArchitecture(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  focusWorldX: number,
  groundY: number,
  elevationOffsetY: number,
  flashAlpha: number,
  timeSec: number
) {
  // Subtle camera shift as user taps windows along different X coordinates
  const scrollShift = Math.floor(focusWorldX * 0.35);

  if (town.id === 'coastal_lighthouse') {
    // Looking South over the storm-churned open Atlantic seawall & distant rocks
    const wallY = groundY - 22;
    const seaTop = wallY - 58 + Math.round(elevationOffsetY * 0.25);
    px(ctx, 0, seaTop, VIEW_WIDTH, 60, '#071420');
    px(ctx, 0, seaTop, VIEW_WIDTH, 2, '#294866');
    // Rolling seafoam wave crests crashing toward the granite seawall
    for (let wx = 0; wx < VIEW_WIDTH; wx += 48) {
      const surge = Math.round(Math.sin(timeSec * 2.7 + wx * 0.08) * 3);
      px(ctx, wx + surge, seaTop + 14, 24, 2, '#3B6487');
      px(ctx, wx + 10 - surge, seaTop + 28, 30, 2, '#94A3B8');
      px(ctx, wx + 4 + surge, seaTop + 42, 38, 3, '#CBD5E1');
    }
    // Granite stone sea parapet & iron storm railings along opposite curb
    px(ctx, 0, wallY, VIEW_WIDTH, 22, '#1A2430');
    px(ctx, 0, wallY, VIEW_WIDTH, 3, '#475569');
    for (let pxX = -(scrollShift % 44); pxX < VIEW_WIDTH + 44; pxX += 44) {
      px(ctx, pxX, wallY - 14, 4, 14, '#090C11');
      px(ctx, pxX + 1, wallY - 14, 2, 14, '#334155');
      px(ctx, pxX, wallY - 14, 44, 2, '#475569');
      // Yellow storm harbor warning beacon every 3rd post
      if (Math.abs(Math.floor((pxX + scrollShift) / 44)) % 4 === 0) {
        px(ctx, pxX - 2, wallY - 24, 8, 10, '#090C11');
        px(ctx, pxX, wallY - 22, 4, 6, Math.sin(timeSec * 3.5) > 0 ? '#FBBF24' : '#92400E');
      }
    }
    return;
  }

  if (town.id === 'harbor_pier') {
    // Looking South across open foggy harbor slip & bobbing fishing trawlers
    const quayY = groundY - 16;
    const waterTop = quayY - 64;
    px(ctx, 0, waterTop, VIEW_WIDTH, 66, '#07111C');
    for (let bx = 0; bx < 3; bx++) {
      const boatX = ((bx * 260 + 90 - (scrollShift % 260) + VIEW_WIDTH) % (VIEW_WIDTH + 140)) - 70;
      const bob = Math.round(Math.sin(timeSec * 1.9 + bx * 2) * 2);
      // Trawler hull + wheelhouse cabin light + mast beacon
      px(ctx, boatX, waterTop + 24 + bob, 94, 18, '#0D131D');
      px(ctx, boatX + 6, waterTop + 28 + bob, 82, 4, '#7F1D1D');
      px(ctx, boatX + 24, waterTop + 6 + bob, 32, 18, '#1E293B');
      px(ctx, boatX + 30, waterTop + 10 + bob, 14, 7, '#F59E0B');
      px(ctx, boatX + 64, waterTop - 16 + bob, 3, 40, '#334155');
      px(ctx, boatX + 63, waterTop - 18 + bob, 5, 4, '#FDE68A');
    }
    // Quay timber bollards & iron chain railing
    px(ctx, 0, quayY, VIEW_WIDTH, 16, '#1E2631');
    px(ctx, 0, quayY, VIEW_WIDTH, 3, '#475569');
    for (let rx = -(scrollShift % 68); rx < VIEW_WIDTH + 68; rx += 68) {
      px(ctx, rx, quayY - 11, 8, 11, '#090C11');
      px(ctx, rx + 2, quayY - 10, 4, 9, '#334155');
    }
    return;
  }

  if (town.id === 'botanical_greenhouse') {
    // Looking South across cast-iron park promenade & glowing emerald glasshouse conservatory
    const parkBaseY = groundY;
    // Misty weeping willow & ornamental park hedge silhouette behind wrought-iron fence
    for (let tx = -(scrollShift % 130); tx < VIEW_WIDTH + 130; tx += 130) {
      px(ctx, tx + 44, parkBaseY - 82, 12, 82, '#1A130F');
      px(ctx, tx + 16, parkBaseY - 122, 68, 48, '#0E2922');
      px(ctx, tx + 24, parkBaseY - 134, 52, 22, '#153B30');
    }
    // Illuminated arched glasshouse wing on opposite park border
    for (let gx = 48; gx < VIEW_WIDTH - 48; gx += 250) {
      const sx = gx - (scrollShift % 250);
      px(ctx, sx, parkBaseY - 108, 146, 108, '#0D1C19');
      px(ctx, sx + 8, parkBaseY - 100, 130, 92, '#13382F');
      for (let pane = 0; pane < 5; pane++) {
        px(ctx, sx + 14 + pane * 24, parkBaseY - 92, 18, 78, '#1B4D3E');
        px(ctx, sx + 16 + pane * 24, parkBaseY - 56, 14, 34, '#34D399');
        px(ctx, sx + 16 + pane * 24, parkBaseY - 86, 14, 24, '#FDE68A');
      }
      px(ctx, sx + 2, parkBaseY - 114, 142, 6, '#1E293B');
    }
    // Wrought-iron park railing + stone gateposts
    px(ctx, 0, parkBaseY - 20, VIEW_WIDTH, 2, '#334155');
    for (let fx = -(scrollShift % 14); fx < VIEW_WIDTH + 14; fx += 14) {
      px(ctx, fx, parkBaseY - 22, 2, 22, '#090C11');
      px(ctx, fx, parkBaseY - 23, 2, 2, '#64748B');
    }
    return;
  }

  if (town.id === 'abandoned_amusement') {
    // Looking South across boardwalk pier railings toward lit carnival arcade & boardwalk stalls
    const railY = groundY - 20;
    for (let i = 0; i < 6; i++) {
      const bx = i * 140 - (scrollShift % 140);
      const isMidwayBooth = i % 2 === 0;
      if (isMidwayBooth) {
        px(ctx, bx + 8, groundY - 112, 118, 112, '#1A1324');
        // Striped carnival booth awning
        for (let sx = bx + 4; sx < bx + 128; sx += 14) {
          px(ctx, sx, groundY - 82, 7, 14, '#991B1B');
          px(ctx, sx + 7, groundY - 82, 7, 14, '#E2E8F0');
        }
        // Flickering neon arcade shutter counter
        px(ctx, bx + 20, groundY - 64, 92, 46, '#090C11');
        const bulbOn = Math.sin(timeSec * 4.5 + i) > -0.4;
        px(ctx, bx + 24, groundY - 60, 84, 38, bulbOn ? '#4C1D95' : '#1E1B4B');
        px(ctx, bx + 32, groundY - 52, 24, 18, '#F43F5E');
        px(ctx, bx + 68, groundY - 52, 28, 18, '#38BDF8');
      } else {
        // Open boardwalk pier gap revealing moonlit dark water & carnival garland lights
        px(ctx, bx + 10, railY - 46, 116, 46, '#07111C');
        for (let lx = bx + 16; lx < bx + 122; lx += 16) {
          const drop = Math.round(Math.sin(((lx - bx) / 110) * Math.PI) * 14);
          px(ctx, lx, groundY - 96 + drop, 4, 4, lx % 32 === 0 ? '#FBBF24' : '#EC4899');
        }
      }
    }
    px(ctx, 0, railY, VIEW_WIDTH, 4, '#5C432D');
    for (let rx = -(scrollShift % 32); rx < VIEW_WIDTH + 32; rx += 32) {
      px(ctx, rx, railY, 4, 20, '#3D2B1F');
    }
    return;
  }

  // Opposite-side architectural row for urban / station towns (distinct south-side shops & corners!)
  const slotCount = 6;
  const slotW = 138;
  for (let i = -1; i <= slotCount; i++) {
    const bx = i * slotW - (scrollShift % slotW);
    const kindIdx = Math.abs(Math.floor((focusWorldX * 0.35) / slotW) + i) % 5;
    const roofOffset = Math.round(elevationOffsetY * 0.15);
    const bH = 128 + ((kindIdx * 23) % 44) - roofOffset;
    const topY = groundY - bH;

    // Distinct opposite-side South facade colors
    const wallColor =
      town.id === 'neon_chinatown'
        ? kindIdx % 2 === 0
          ? '#261419'
          : '#181E24'
        : town.id === 'japan_town' || town.id === 'hillside_station'
          ? kindIdx % 2 === 0
            ? '#161A22'
            : '#1C1815'
          : kindIdx % 2 === 0
            ? '#1D222D'
            : '#251D1B';

    px(ctx, bx - 1, topY - 1, slotW - 4, bH + 1, '#080B10');
    px(ctx, bx, topY, slotW - 6, bH, wallColor);
    px(ctx, bx, topY, slotW - 6, 4, flashAlpha > 0.25 ? '#64748B' : '#334155');

    if (town.id === 'japan_town' || town.id === 'neon_chinatown' || town.id === 'hillside_station') {
      // Sloped tiled opp roof eaves
      px(ctx, bx - 4, topY, slotW + 2, 10, '#0B0F17');
      px(ctx, bx + 4, topY - 7, slotW - 14, 7, '#1B2538');
    }

    // Upper opposite-side apartment windows (alternating dark & lit opposite flats!)
    for (let wy = topY + 20; wy < groundY - 64; wy += 34) {
      for (const wxOff of [18, 62, 96]) {
        if (wxOff + 22 > slotW - 10) continue;
        const isLit = (kindIdx + wxOff + wy) % 3 !== 0;
        px(ctx, bx + wxOff - 1, wy - 1, 22, 26, '#080B10');
        px(ctx, bx + wxOff, wy, 20, 24, isLit ? '#B45309' : '#0D131D');
        if (isLit) {
          px(ctx, bx + wxOff + 2, wy + 2, 16, 20, '#FBBF24');
          px(ctx, bx + wxOff + 9, wy, 2, 24, '#1C1612');
          px(ctx, bx + wxOff, wy + 11, 20, 2, '#1C1612');
        }
      }
    }

    // Ground-floor opposite-side specialty shops (never matching the north facade!)
    const shopTop = groundY - 56;
    if (kindIdx === 0) {
      // Glowing 24H Laundromat / Late Night Convenience Store with washer portholes
      px(ctx, bx + 8, shopTop, 114, 56, '#090C11');
      px(ctx, bx + 11, shopTop + 3, 108, 48, '#0E2433');
      px(ctx, bx + 16, shopTop + 8, 98, 22, '#BAE6FD');
      for (let d = 0; d < 4; d++) {
        px(ctx, bx + 18 + d * 24, shopTop + 33, 18, 16, '#1E293B');
        px(ctx, bx + 22 + d * 24, shopTop + 36, 10, 10, '#38BDF8');
      }
      px(ctx, bx + 26, shopTop - 14, 78, 12, '#090C11');
      px(ctx, bx + 28, shopTop - 12, 74, 8, town.id === 'neon_chinatown' ? '#DC2626' : '#0284C7');
    } else if (kindIdx === 1) {
      // Glowing Street Vending Machines & Shuttered Bookshop
      px(ctx, bx + 10, shopTop + 4, 62, 52, '#161C26');
      for (let ry = shopTop + 8; ry < groundY - 4; ry += 7) {
        px(ctx, bx + 14, ry, 54, 4, '#273245');
      }
      // Two bright vending machines humming in the rain
      px(ctx, bx + 78, groundY - 44, 22, 44, '#090C11');
      px(ctx, bx + 80, groundY - 42, 18, 24, '#F0F9FF');
      px(ctx, bx + 82, groundY - 38, 14, 4, '#EF4444');
      px(ctx, bx + 82, groundY - 30, 14, 4, '#22C55E');
      px(ctx, bx + 104, groundY - 44, 20, 44, '#090C11');
      px(ctx, bx + 106, groundY - 42, 16, 24, '#FEF08A');
    } else if (kindIdx === 2) {
      // Opposite Corner Noodle / Diner / Apothecary Window with warm stools
      px(ctx, bx + 10, shopTop, 110, 56, '#090C11');
      px(ctx, bx + 13, shopTop + 3, 104, 42, '#92400E');
      px(ctx, bx + 16, shopTop + 6, 98, 34, town.id === 'neon_chinatown' ? '#F59E0B' : '#FBBF24');
      // Noren curtains or neon marquee sign
      px(ctx, bx + 6, shopTop - 12, 118, 13, '#090C11');
      px(ctx, bx + 8, shopTop - 10, 114, 9, town.id === 'neon_chinatown' ? '#B91C1C' : '#1E293B');
      if (town.id === 'japan_town' || town.id === 'neon_chinatown') {
        for (let n = bx + 16; n < bx + 112; n += 22) {
          px(ctx, n, shopTop + 3, 18, 12, town.id === 'neon_chinatown' ? '#991B1B' : '#1E3A8A');
        }
      }
    } else if (kindIdx === 3) {
      // Dark Stone Subway / Sunken Alleyway Entrance or Rail Crossing Signal
      px(ctx, bx + 20, shopTop - 8, 92, 64, '#090C11');
      px(ctx, bx + 26, shopTop + 4, 80, 52, '#05080E');
      px(ctx, bx + 36, shopTop - 12, 60, 10, '#1E293B');
      px(ctx, bx + 42, shopTop - 10, 10, 6, '#22C55E');
    } else {
      // Opposite Flower & Antiques Corner with Striped Rain Awning
      px(ctx, bx + 12, shopTop + 6, 108, 50, '#131A24');
      px(ctx, bx + 18, shopTop + 16, 96, 32, '#B45309');
      px(ctx, bx + 6, shopTop - 2, 120, 12, '#090C11');
      for (let ax = bx + 8; ax < bx + 122; ax += 14) {
        px(ctx, ax, shopTop, 7, 10, '#14532D');
        px(ctx, ax + 7, shopTop, 7, 10, '#451A03');
      }
    }
  }

  // Opposite-side streetlamps casting downward cones onto wet South sidewalk
  for (let lx = 96; lx < VIEW_WIDTH; lx += 240) {
    const sx = lx - (scrollShift % 240);
    px(ctx, sx, groundY - 98, 4, 98, '#090C11');
    px(ctx, sx + 1, groundY - 97, 2, 97, '#273345');
    px(ctx, sx - 6, groundY - 104, 14, 9, '#090C11');
    px(ctx, sx - 4, groundY - 102, 10, 5, '#FBBF24');
    ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
    ctx.beginPath();
    ctx.moveTo(sx + 1, groundY - 97);
    ctx.lineTo(sx - 38, groundY + 12);
    ctx.lineTo(sx + 40, groundY + 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawOppositeStationTrackAndTrain(
  ctx: CanvasRenderingContext2D,
  groundY: number,
  timeSec: number
) {
  const railY = groundY - 46;
  px(ctx, 0, railY + 22, VIEW_WIDTH, 3, '#64748B');
  px(ctx, 0, railY + 28, VIEW_WIDTH, 2, '#475569');

  // Opposite-direction passing illuminated express train (moving Right -> Left!)
  const trainCycle = (timeSec * 150) % (VIEW_WIDTH + 680);
  const trainX = Math.round(VIEW_WIDTH + 320 - trainCycle);
  for (let car = 0; car < 4; car++) {
    const cx = trainX + car * 102;
    if (cx > VIEW_WIDTH + 20 || cx + 98 < -20) continue;
    px(ctx, cx, railY - 4, 96, 26, '#080B10');
    px(ctx, cx + 1, railY - 3, 94, 24, '#1E293B');
    px(ctx, cx + 1, railY - 3, 94, 2, '#64748B');
    px(ctx, cx + 1, railY + 15, 94, 2, '#D97706');
    for (let w = 0; w < 5; w++) {
      px(ctx, cx + 8 + w * 17, railY + 2, 11, 9, '#FBBF24');
      px(ctx, cx + 10 + w * 17, railY + 3, 7, 6, '#FEF3C7');
    }
    if (car === 0) {
      px(ctx, cx + 2, railY + 8, 4, 4, '#FEF9C3');
      ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, railY + 10);
      ctx.lineTo(cx - 110, railY - 10);
      ctx.lineTo(cx - 110, railY + 30);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawOppositeWetStreet(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  focusWorldX: number,
  groundY: number,
  ripples: PuddleRipple[],
  flashAlpha: number,
  weather: WeatherMode,
  timeSec: number
) {
  const wetStreet = weather === 'heavy' || weather === 'thunderstorm' || weather === 'deluge';
  px(ctx, 0, groundY, VIEW_WIDTH, 3, flashAlpha > 0.2 ? '#64748B' : town.curbHighlight);
  px(ctx, 0, groundY + 3, VIEW_WIDTH, LOGICAL_HEIGHT - (groundY + 3), town.pavementBottom);
  px(ctx, 0, groundY + 3, VIEW_WIDTH, 26, town.pavementTop);
  px(ctx, 0, groundY + 29, VIEW_WIDTH, 28, town.pavementMid);

  // Realistic vertical shimmering reflections on wet street pavement
  for (let rx = 34; rx < VIEW_WIDTH; rx += 116) {
    const shimmer = Math.round(Math.sin(timeSec * 3.4 + rx) * 2);
    const col =
      town.id === 'neon_chinatown'
        ? '#EF4444'
        : town.id === 'botanical_greenhouse'
          ? '#34D399'
          : town.id === 'abandoned_amusement'
            ? '#EC4899'
            : '#D97706';
    px(ctx, rx + shimmer, groundY + 8, 46, 3, col);
    px(ctx, rx + 8 - shimmer, groundY + 15, 32, 2, '#92400E');
    px(ctx, rx + 14 + shimmer, groundY + 22, 20, 2, wetStreet ? '#38BDF8' : '#3B82F6');
  }

  // Opposite road rainwater ripples
  for (const r of ripples) {
    const ox = VIEW_WIDTH / 2 - (r.x - focusWorldX);
    if (ox < -25 || ox > VIEW_WIDTH + 25) continue;
    const ry = groundY + 12 + ((r.y - 345) % 40);
    const rad = Math.max(3, Math.round(r.radius));
    ctx.fillStyle = `rgba(173, 212, 255, ${r.alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(ox - rad), Math.round(ry), rad * 2, 1);
  }
}
