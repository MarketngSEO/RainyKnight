import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  DoorOpen,
  Eye,
  Maximize2,
  Menu,
  Minimize2,
  Train,
  X,
  Zap,
} from 'lucide-react';
import {
  CHAR_GROUND_Y,
  GROUND_Y,
  LOGICAL_HEIGHT,
  TownConfig,
  VIEW_WIDTH,
  WORLD_WIDTH,
} from '../data/townData';
import { renderCoffeeShopInterior } from '../engine/coffeeShopRenderer';
import { renderTrainStationInterior } from '../engine/trainStationRenderer';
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
} from '../engine/pixelSprites';
import {
  leaveShelter,
  sendCharacterToShelter,
  SimRuntime,
  spawnManualRipple,
  stepSimulation,
} from '../engine/simulationStep';
import { renderWindowView } from '../engine/windowViewRenderer';
import type {
  ActiveWindowRef,
  Character,
  CharacterKind,
  CharacterPose,
  CoffeeShopCameraMode,
  CrowdDensityMode,
  InteriorViewMode,
  Shelter,
  TownId,
  WeatherMode,
} from '../types/simulator';
import { ScreenOverlayMenu } from './ScreenOverlayMenu';

interface TownCanvasProps {
  townId: TownId;
  town: TownConfig;
  weather: WeatherMode;
  windX: number;
  rainDensityScale: number;
  crowdMode: CrowdDensityMode;
  interiorView: InteriorViewMode;
  coffeeCamMode: CoffeeShopCameraMode;
  activeWindow: ActiveWindowRef | null;
  isPaused: boolean;
  simSpeed: 1 | 2;
  audioEnabled: boolean;
  audioVolume: number;
  characters: Character[];
  runtimeRef: React.MutableRefObject<SimRuntime>;
  slurpTimerRef: React.MutableRefObject<number>;
  camX: number;
  onCamXChange: (nextCamX: number) => void;
  onTownChange: (townId: TownId) => void;
  onOpenMapsTab: () => void;
  onWeatherChange: (weather: WeatherMode) => void;
  onWindChange: (windX: number) => void;
  onRainDensityChange: (scale: number) => void;
  onCrowdModeChange: (mode: CrowdDensityMode) => void;
  onInteriorViewChange: (view: InteriorViewMode) => void;
  onCoffeeCamModeChange: (mode: CoffeeShopCameraMode) => void;
  onCoffeeSip: () => void;
  onOpenWindow: (win: ActiveWindowRef) => void;
  onOpenFeaturedWindow: () => void;
  onTogglePause: () => void;
  onSpeedChange: (speed: 1 | 2) => void;
  onToggleAudio: () => void;
  onAudioVolumeChange: (vol: number) => void;
  onTriggerLightning: () => void;
  selectedCharId: string | null;
  selectedShelterId: string | null;
  onSelectCharacter: (id: string | null) => void;
  onSelectShelter: (id: string | null) => void;
  onFocusShelter: (shelterId: string) => void;
  onSendSelectedToShelter: (shelterId: string) => void;
  onSetCharacterPose: (charId: string, pose: CharacterPose) => void;
  onToggleUmbrella: (charId: string) => void;
  onToggleRaincoat: (charId: string) => void;
  onToggleSmoke: (charId: string) => void;
  onMakeFree: (charId: string) => void;
  onFreeAll: () => void;
  onSpawnCharacter: (kind: CharacterKind) => void;
  onResetSimulation: () => void;
  onBackgroundThunder: (distanceFactor: number) => void;
  onSyncHud: () => void;
}

export const TownCanvas: React.FC<TownCanvasProps> = ({
  townId,
  town,
  weather,
  windX,
  rainDensityScale,
  crowdMode,
  interiorView,
  coffeeCamMode,
  activeWindow,
  isPaused,
  simSpeed,
  audioEnabled,
  audioVolume,
  characters,
  runtimeRef,
  slurpTimerRef,
  camX,
  onCamXChange,
  onTownChange,
  onOpenMapsTab,
  onWeatherChange,
  onWindChange,
  onRainDensityChange,
  onCrowdModeChange,
  onInteriorViewChange,
  onCoffeeCamModeChange,
  onCoffeeSip,
  onOpenWindow,
  onOpenFeaturedWindow,
  onTogglePause,
  onSpeedChange,
  onToggleAudio,
  onAudioVolumeChange,
  onTriggerLightning,
  selectedCharId,
  selectedShelterId,
  onSelectCharacter,
  onSelectShelter,
  onFocusShelter,
  onSendSelectedToShelter,
  onSetCharacterPose,
  onToggleUmbrella,
  onToggleRaincoat,
  onToggleSmoke,
  onMakeFree,
  onFreeAll,
  onSpawnCharacter,
  onResetSimulation,
  onBackgroundThunder,
  onSyncHud,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camXRef = useRef(camX);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const dragStateRef = useRef<{ active: boolean; startClientX: number; startCamX: number; moved: boolean }>({
    active: false,
    startClientX: 0,
    startCamX: 0,
    moved: false,
  });
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [coffeeShopHovered, setCoffeeShopHovered] = useState<boolean>(false);
  const [hoveredWindow, setHoveredWindow] = useState<ActiveWindowRef | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [theaterFullscreen, setTheaterFullscreen] = useState<boolean>(false);

  useEffect(() => {
    camXRef.current = camX;
  }, [camX]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.add('left');
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.add('right');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysPressedRef.current.delete('left');
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysPressedRef.current.delete('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;
    let totalTimeSec = 0;

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (interiorView === 'street') {
        const panSpeed = 360;
        let nextCam = camXRef.current;
        if (keysPressedRef.current.has('left')) nextCam -= panSpeed * rawDt;
        if (keysPressedRef.current.has('right')) nextCam += panSpeed * rawDt;
        nextCam = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, nextCam));
        if (Math.abs(nextCam - camXRef.current) > 0.2) {
          camXRef.current = nextCam;
          onCamXChange(nextCam);
        }
      }

      if (!isPaused) {
        const dt = rawDt * simSpeed;
        totalTimeSec += dt;
        slurpTimerRef.current = Math.max(0, slurpTimerRef.current - rawDt * 1.35);
        stepSimulation(
          dt,
          town,
          characters,
          runtimeRef.current,
          weather,
          windX,
          rainDensityScale,
          camXRef.current,
          onBackgroundThunder
        );
        hudTimer += rawDt;
        if (hudTimer >= 0.25) {
          hudTimer = 0;
          onSyncHud();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          const shake = runtimeRef.current.cameraShake;
          const shakeX = shake > 0.15 ? Math.round((Math.random() - 0.5) * shake) : 0;
          const shakeY = shake > 0.15 ? Math.round((Math.random() - 0.5) * shake) : 0;

          ctx.save();
          if (shakeX !== 0 || shakeY !== 0) {
            ctx.translate(shakeX, shakeY);
          }

          if (interiorView === 'coffee_shop' && town.hasCoffeeShop) {
            renderCoffeeShopInterior(
              ctx,
              town,
              characters,
              runtimeRef.current.raindrops,
              runtimeRef.current.blownUmbrellas,
              runtimeRef.current.flyingDebris,
              runtimeRef.current.lightningImpacts,
              runtimeRef.current.smokePuffs,
              runtimeRef.current.glassStreaks,
              runtimeRef.current.bolts,
              runtimeRef.current.flashAlpha,
              windX,
              weather,
              totalTimeSec,
              slurpTimerRef.current
            );
          } else if (interiorView === 'train_station' && town.hasTrainStation) {
            renderTrainStationInterior(
              ctx,
              town,
              characters,
              runtimeRef.current.raindrops,
              runtimeRef.current.blownUmbrellas,
              runtimeRef.current.flyingDebris,
              runtimeRef.current.lightningImpacts,
              runtimeRef.current.smokePuffs,
              runtimeRef.current.glassStreaks,
              runtimeRef.current.bolts,
              runtimeRef.current.flashAlpha,
              windX,
              weather,
              totalTimeSec
            );
          } else if (interiorView === 'window' && activeWindow) {
            renderWindowView(
              ctx,
              town,
              activeWindow,
              characters,
              runtimeRef.current.raindrops,
              runtimeRef.current.ripples,
              runtimeRef.current.splashes,
              runtimeRef.current.blownUmbrellas,
              runtimeRef.current.flyingDebris,
              runtimeRef.current.lightningImpacts,
              runtimeRef.current.leaves,
              runtimeRef.current.smokePuffs,
              runtimeRef.current.glassStreaks,
              runtimeRef.current.bolts,
              runtimeRef.current.flashAlpha,
              windX,
              weather,
              totalTimeSec,
              runtimeRef.current.shortedLampX,
              runtimeRef.current.shortedLampTimer,
              runtimeRef.current.electrifiedPuddleX,
              runtimeRef.current.electrifiedPuddleTimer
            );
          } else {
            renderScene(
              ctx,
              town,
              characters,
              runtimeRef.current,
              camXRef.current,
              windX,
              weather,
              totalTimeSec,
              selectedCharId,
              selectedShelterId,
              coffeeShopHovered,
              hoveredWindow
            );
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    town,
    weather,
    windX,
    rainDensityScale,
    interiorView,
    coffeeCamMode,
    activeWindow,
    isPaused,
    simSpeed,
    characters,
    runtimeRef,
    selectedCharId,
    selectedShelterId,
    coffeeShopHovered,
    hoveredWindow,
    onCamXChange,
    onBackgroundThunder,
    onSyncHud,
  ]);

  const toWorldCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0, lx: 0 };
    const rect = canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const ly = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return { wx: lx + camXRef.current, wy: ly, lx };
  };

  const isPointInCoffeeShop = (lx: number, wy: number): boolean => {
    if (!town.hasCoffeeShop) return false;
    const coffeeBuilding = town.buildings.find((b) => b.isCoffeeShop);
    if (!coffeeBuilding) return false;
    const screenX = coffeeBuilding.x - camXRef.current * 0.85;
    const gx = screenX + 34;
    const gw = coffeeBuilding.width - 68;
    return lx >= gx - 8 && lx <= gx + gw + 8 && wy >= CHAR_GROUND_Y - 120 && wy <= CHAR_GROUND_Y - 3;
  };

  const isPointInTrainStation = (lx: number, wy: number): boolean => {
    if (!town.hasTrainStation) return false;
    const stationBuilding = town.buildings.find((b) => b.isTrainStation);
    if (!stationBuilding) return false;
    const screenX = stationBuilding.x - camXRef.current * 0.85;
    const gx = screenX + 34;
    const gw = stationBuilding.width - 68;
    return lx >= gx - 8 && lx <= gx + gw + 8 && wy >= CHAR_GROUND_Y - 135 && wy <= CHAR_GROUND_Y - 3;
  };

  const findWindowAt = (lx: number, wy: number): ActiveWindowRef | null => {
    const parallaxBg = camXRef.current * 0.85;
    for (const b of town.buildings) {
      const screenX = b.x - parallaxBg;
      for (let i = 0; i < b.windows.length; i++) {
        const w = b.windows[i];
        const wx = screenX + w.rx;
        const winY = GROUND_Y - w.ry;
        if (lx >= wx - 4 && lx <= wx + w.w + 4 && wy >= winY - 4 && wy <= winY + w.h + 4) {
          const floorLabel = w.ry > 175 ? 'Upper Floor Window' : '2nd Floor Window';
          return {
            buildingId: b.id,
            windowIndex: i,
            worldX: b.x + w.rx + w.w / 2,
            ry: w.ry,
            shoji: w.shoji,
            lit: w.lit,
            hasWatcher: w.hasWatcher,
            watcherPose: w.watcherPose,
            label: b.signText ? `${b.signText} · ${floorLabel}` : `${town.name} · ${floorLabel}`,
          };
        }
      }
    }
    return null;
  };

  const findCharAt = (wx: number, wy: number): Character | undefined => {
    for (let i = characters.length - 1; i >= 0; i--) {
      const c = characters[i];
      const halfW = c.kind === 'couple' ? 27 : c.kind.startsWith('human') || c.kind === 'sleeper' ? 21 : 18;
      const height =
        c.kind.startsWith('human') || c.kind === 'couple' || c.kind === 'sleeper'
          ? 48
          : c.kind === 'bird'
            ? 21
            : 27;
      if (Math.abs(wx - c.x) <= halfW && wy >= c.y - height && wy <= c.y + 9) {
        return c;
      }
    }
    return undefined;
  };

  const findShelterAt = (wx: number, wy: number): Shelter | undefined => {
    return town.shelters.find(
      (s) => wx >= s.x - 6 && wx <= s.x + s.width + 6 && wy >= CHAR_GROUND_Y - s.height - 6 && wy <= CHAR_GROUND_Y + 9
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (interiorView !== 'street') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore on unsupported pointer types
    }
    dragStateRef.current = {
      active: true,
      startClientX: e.clientX,
      startCamX: camXRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (interiorView === 'coffee_shop') {
      setHoverLabel(`Tap mug to sip/slurp · Rain dripping down ${town.coffeeShopName}'s glass`);
      return;
    }
    if (interiorView === 'train_station') {
      setHoverLabel(`${town.trainStationName ?? 'Train Station'} · Rain-streaked concourse panorama`);
      return;
    }
    if (interiorView === 'window' && activeWindow) {
      setHoverLabel(`${activeWindow.label} · Looking out over the rainy street`);
      return;
    }

    if (dragStateRef.current.active) {
      const dx = e.clientX - dragStateRef.current.startClientX;
      if (Math.abs(dx) > 4) {
        dragStateRef.current.moved = true;
      }
      const canvas = canvasRef.current;
      const scale = canvas ? VIEW_WIDTH / canvas.getBoundingClientRect().width : 0.6;
      const next = Math.max(
        0,
        Math.min(WORLD_WIDTH - VIEW_WIDTH, dragStateRef.current.startCamX - dx * scale)
      );
      camXRef.current = next;
      onCamXChange(next);
      return;
    }

    const { wx, wy, lx } = toWorldCoords(e.clientX, e.clientY);
    const char = findCharAt(wx, wy);
    if (char && !char.insideBuilding) {
      setCoffeeShopHovered(false);
      setHoveredWindow(null);
      setHoverLabel(
        `${char.name} · ${char.pose}${(char.panicTimer ?? 0) > 0 ? ' · Panicking' : char.runningForShelter ? ' · Running for shelter' : ''}${char.isSmoking ? ' · Smoking' : ''}${char.stayPut ? ' · Staying' : ''}`
      );
      return;
    }
    const shelter = findShelterAt(wx, wy);
    if (shelter) {
      setCoffeeShopHovered(false);
      setHoveredWindow(null);
      setHoverLabel(`Send selected character to ${shelter.name}`);
      return;
    }
    if (isPointInCoffeeShop(lx, wy)) {
      setCoffeeShopHovered(true);
      setHoveredWindow(null);
      setHoverLabel(`Tap ${town.coffeeShopName} for table mug & rain-dripping glass view`);
      return;
    }
    if (isPointInTrainStation(lx, wy)) {
      setCoffeeShopHovered(true);
      setHoveredWindow(null);
      setHoverLabel(`Tap ${town.trainStationName ?? 'Train Station'} to watch passing trains in the rain`);
      return;
    }
    const win = findWindowAt(lx, wy);
    if (win) {
      setCoffeeShopHovered(false);
      setHoveredWindow(win);
      if (win.hasWatcher) {
        setHoverLabel(`Tap window (${win.label}) to stand inside with person & look across street`);
      } else if (!win.lit) {
        setHoverLabel(`Tap dark window (${win.label}) to look across street from dark room`);
      } else {
        setHoverLabel(`Tap window (${win.label}) to look across the opposite side of the street`);
      }
      return;
    }
    setCoffeeShopHovered(false);
    setHoveredWindow(null);
    if (wy > CHAR_GROUND_Y) {
      setHoverLabel('Click wet street to ripple · Or place selected character');
      return;
    }
    setHoverLabel(null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    if (interiorView === 'coffee_shop') {
      onCoffeeSip();
      return;
    }
    if (interiorView !== 'street') return;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    if (wasMoved) return;

    const { wx, wy, lx } = toWorldCoords(e.clientX, e.clientY);

    const clickedChar = findCharAt(wx, wy);
    if (clickedChar && !clickedChar.insideBuilding) {
      onSelectCharacter(clickedChar.id);
      onSelectShelter(null);
      return;
    }

    const clickedShelter = findShelterAt(wx, wy);
    if (clickedShelter) {
      onSelectShelter(clickedShelter.id);
      if (selectedCharId) {
        const selectedChar = characters.find((c) => c.id === selectedCharId);
        if (selectedChar) {
          sendCharacterToShelter(selectedChar, clickedShelter, characters, { stayPut: true });
          onSyncHud();
        }
      }
      return;
    }

    if (isPointInCoffeeShop(lx, wy)) {
      setCoffeeShopHovered(false);
      setHoveredWindow(null);
      onInteriorViewChange('coffee_shop');
      return;
    }

    if (isPointInTrainStation(lx, wy)) {
      setCoffeeShopHovered(false);
      setHoveredWindow(null);
      onInteriorViewChange('train_station');
      return;
    }

    const clickedWindow = findWindowAt(lx, wy);
    if (clickedWindow) {
      setHoveredWindow(null);
      onOpenWindow(clickedWindow);
      return;
    }

    if (wy >= CHAR_GROUND_Y - 18) {
      spawnManualRipple(runtimeRef.current, wx, Math.max(CHAR_GROUND_Y + 8, Math.min(LOGICAL_HEIGHT - 12, wy)));
      if (selectedCharId && wy <= CHAR_GROUND_Y + 20) {
        const selectedChar = characters.find((c) => c.id === selectedCharId);
        if (selectedChar) {
          leaveShelter(selectedChar);
          selectedChar.targetShelterId = null;
          selectedChar.targetSpotIndex = null;
          selectedChar.targetX = Math.max(36, Math.min(WORLD_WIDTH - 36, wx));
          selectedChar.pose = 'walking';
          selectedChar.stayPut = true;
          selectedChar.manualPoseLock = false;
          onSyncHud();
        }
      }
    }
  };

  const panBy = (delta: number) => {
    const next = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, camXRef.current + delta));
    camXRef.current = next;
    onCamXChange(next);
  };

  const activeFullscreen = isFullscreen || theaterFullscreen;

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
      setTheaterFullscreen(false);
      return;
    }

    if (theaterFullscreen) {
      setTheaterFullscreen(false);
      return;
    }

    if (el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        const orientation = (screen as Screen & { orientation?: { lock?: (mode: string) => Promise<void> } }).orientation;
        if (orientation?.lock) {
          orientation.lock('landscape').catch(() => {});
        }
        return;
      } catch {
        // Fallback cleanly to full-viewport stage mode (iOS Safari / embedded mobile frames)
      }
    }
    setTheaterFullscreen(true);
  };

  const isInteractiveHover = coffeeShopHovered || hoveredWindow !== null;
  const strikeMessage = runtimeRef.current.lastStrikeLabel;

  return (
    <div
      ref={stageRef}
      className={`w-full overflow-hidden border border-slate-800 bg-[#070B12] shadow-2xl ${
        activeFullscreen
          ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between rounded-none border-0'
          : 'relative rounded-xl'
      }`}
    >
      <div className={`relative w-full ${activeFullscreen ? 'flex-1 min-h-0 flex items-center justify-center bg-[#070B12]' : ''}`}>
        <canvas
          ref={canvasRef}
          width={VIEW_WIDTH}
          height={LOGICAL_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStateRef.current.active = false;
          }}
          onPointerLeave={() => {
            if (!dragStateRef.current.active) {
              setCoffeeShopHovered(false);
              setHoveredWindow(null);
              setHoverLabel(null);
            }
          }}
          className={`pixelated block select-none touch-none ${
            activeFullscreen ? 'h-full w-full object-contain' : 'w-full aspect-video'
          } ${
            isInteractiveHover ? 'cursor-pointer' : interiorView !== 'street' ? 'cursor-default' : 'cursor-crosshair'
          }`}
        />

        {/* Top-Left Transparent Screen Controls (Hamburger Menu, Lightning Strike, Fullscreen/Landscape) */}
        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close on-screen controls' : 'Open on-screen controls'}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-[2px] transition-colors hover:bg-black/55 whitespace-nowrap"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>Controls</span>
          </button>

          <button
            type="button"
            onClick={onTriggerLightning}
            title="Strike a random target with lightning"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-[2px] transition-colors hover:bg-white/20 whitespace-nowrap"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Strike Lightning</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={activeFullscreen ? 'Exit fullscreen' : 'Fullscreen / Landscape Play'}
            title={activeFullscreen ? 'Exit fullscreen' : 'Fullscreen / Horizontal Phone Mode'}
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1 rounded-lg border border-white/25 bg-black/35 px-2.5 text-xs font-medium text-white backdrop-blur-[2px] transition-colors hover:bg-black/55 whitespace-nowrap"
          >
            {activeFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{activeFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>
        </div>

        {/* Transparent Lightning Impact Banner */}
        {strikeMessage && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-lg border border-white/30 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-[2px] whitespace-nowrap">
            {strikeMessage}
          </div>
        )}

        {/* Transparent White-Text Hamburger Control Drawer */}
        <ScreenOverlayMenu
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          townId={townId}
          town={town}
          weather={weather}
          windX={windX}
          rainDensityScale={rainDensityScale}
          crowdMode={crowdMode}
          interiorView={interiorView}
          coffeeCamMode={coffeeCamMode}
          isPaused={isPaused}
          simSpeed={simSpeed}
          audioEnabled={audioEnabled}
          audioVolume={audioVolume}
          clockMinutes={runtimeRef.current.clockMinutes}
          characters={characters}
          selectedCharId={selectedCharId}
          selectedShelterId={selectedShelterId}
          onTownChange={onTownChange}
          onOpenMapsTab={() => {
            setMenuOpen(false);
            onOpenMapsTab();
          }}
          onWeatherChange={onWeatherChange}
          onWindChange={onWindChange}
          onRainDensityChange={onRainDensityChange}
          onCrowdModeChange={onCrowdModeChange}
          onInteriorViewChange={onInteriorViewChange}
          onCoffeeCamModeChange={onCoffeeCamModeChange}
          onOpenFeaturedWindow={onOpenFeaturedWindow}
          onTogglePause={onTogglePause}
          onSpeedChange={onSpeedChange}
          onToggleAudio={onToggleAudio}
          onAudioVolumeChange={onAudioVolumeChange}
          onTriggerLightning={onTriggerLightning}
          onSelectCharacter={(id) => onSelectCharacter(id)}
          onFocusShelter={onFocusShelter}
          onSendSelectedToShelter={onSendSelectedToShelter}
          onSetCharacterPose={onSetCharacterPose}
          onToggleUmbrella={onToggleUmbrella}
          onToggleRaincoat={onToggleRaincoat}
          onToggleSmoke={onToggleSmoke}
          onMakeFree={onMakeFree}
          onFreeAll={onFreeAll}
          onSpawnCharacter={onSpawnCharacter}
          onResetSimulation={onResetSimulation}
        />

        {interiorView === 'street' ? (
          <>
            <button
              type="button"
              onClick={() => panBy(-260)}
              disabled={camX <= 1}
              aria-label="Pan street left"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0B1018]/85 text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-25 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => panBy(260)}
              disabled={camX >= WORLD_WIDTH - VIEW_WIDTH - 1}
              aria-label="Pan street right"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#0B1018]/85 text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-25 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : (
          <div className="absolute right-4 top-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onInteriorViewChange('street')}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/50 bg-[#0B1018]/92 px-3.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500 hover:text-slate-950 whitespace-nowrap"
            >
              <DoorOpen className="h-4 w-4" />
              <span>Step Outside to Street</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-slate-800/90 bg-[#0D131D] px-4 py-2 text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-medium text-slate-200 whitespace-nowrap">
            {interiorView === 'coffee_shop'
              ? town.coffeeShopName
              : interiorView === 'train_station'
                ? (town.trainStationName ?? 'Train Station')
                : interiorView === 'window' && activeWindow
                  ? activeWindow.label
                  : town.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate text-slate-400">
            {strikeMessage ??
              hoverLabel ??
              (town.hasCoffeeShop
                ? 'Tap Coffee Shop or any window · Overflow storm-seekers step inside the café'
                : 'Tap Train Station or any window · Overflow storm-seekers shelter inside station')}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {interiorView === 'window' ? (
            <button
              type="button"
              onClick={() => onInteriorViewChange('street')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Back to Street</span>
            </button>
          ) : town.hasCoffeeShop ? (
            <button
              type="button"
              onClick={() => onInteriorViewChange(interiorView === 'coffee_shop' ? 'street' : 'coffee_shop')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>{interiorView === 'coffee_shop' ? 'Back to Street' : 'Enter Coffee Shop'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onInteriorViewChange(interiorView === 'train_station' ? 'street' : 'train_station')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap"
            >
              <Train className="h-3.5 w-3.5" />
              <span>{interiorView === 'train_station' ? 'Back to Street' : 'Enter Train Station'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

function renderScene(
  ctx: CanvasRenderingContext2D,
  town: TownConfig,
  characters: Character[],
  runtime: SimRuntime,
  camX: number,
  windX: number,
  weather: WeatherMode,
  timeSec: number,
  selectedCharId: string | null,
  selectedShelterId: string | null,
  coffeeShopHovered: boolean,
  hoveredWindow: ActiveWindowRef | null
) {
  drawSkyAndDistantSkyline(ctx, town, camX, timeSec, runtime.flashAlpha, runtime.bolts);
  drawBuildings(ctx, town, camX, timeSec, runtime.flashAlpha, coffeeShopHovered, hoveredWindow);
  drawGroundAndPuddles(
    ctx,
    town,
    camX,
    runtime.ripples,
    timeSec,
    runtime.flashAlpha,
    weather,
    runtime.electrifiedPuddleX,
    runtime.electrifiedPuddleTimer
  );
  drawProps(
    ctx,
    town.props,
    camX,
    timeSec,
    runtime.shortedLampX,
    runtime.shortedLampTimer
  );

  const trashRattleX =
    runtime.trashCanRattleTimer > 0 ? Math.round(Math.sin(timeSec * 55) * 2) : 0;

  for (const shelter of town.shelters) {
    drawShelterBack(ctx, shelter, camX, shelter.id === selectedShelterId, trashRattleX);
  }

  const sortedChars = [...characters].sort((a, b) => {
    const aIn = a.occupiedShelterId ? 0 : 1;
    const bIn = b.occupiedShelterId ? 0 : 1;
    return aIn - bIn || a.y - b.y;
  });
  for (const char of sortedChars) {
    drawCharacter(ctx, char, camX, char.id === selectedCharId);
  }

  for (const shelter of town.shelters) {
    drawShelterFront(ctx, shelter, camX, trashRattleX);
  }

  drawSmokePuffs(ctx, runtime.smokePuffs, camX);
  drawBlownUmbrellas(ctx, runtime.blownUmbrellas, camX);
  drawFlyingDebris(ctx, runtime.flyingDebris, camX);
  drawFloatingLeaves(ctx, runtime.leaves, camX);
  drawLightningImpacts(ctx, runtime.lightningImpacts, camX);

  drawRainAndSplashes(
    ctx,
    runtime.raindrops,
    runtime.splashes,
    camX,
    windX,
    weather,
    runtime.flashAlpha
  );
}
