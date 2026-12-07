import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ArtAtlasView } from './components/ArtAtlasView';
import { MapsTabView } from './components/MapsTabView';
import { SimulatorDeck } from './components/SimulatorDeck';
import { TownCanvas } from './components/TownCanvas';
import {
  CHARACTER_TEMPLATES,
  CHAR_GROUND_Y,
  createCharactersForTown,
  TOWNS,
  VIEW_WIDTH,
  WORLD_WIDTH,
} from './data/townData';
import { RainAudioEngine } from './engine/rainAudio';
import {
  assignAutonomousTarget,
  createInitialRuntime,
  leaveShelter,
  sendCharacterToShelter,
  SimRuntime,
  triggerLightningStrike,
} from './engine/simulationStep';
import type {
  ActiveWindowRef,
  Character,
  CharacterKind,
  CharacterPose,
  CoffeeShopCameraMode,
  CrowdDensityMode,
  InteriorViewMode,
  TownId,
  WeatherMode,
} from './types/simulator';

type ActiveView = 'simulator' | 'maps' | 'atlas';

interface SavedMapState {
  characters: Character[];
  runtime: SimRuntime;
  camX: number;
  selectedCharId: string | null;
  selectedShelterId: string | null;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('simulator');
  const [townId, setTownId] = useState<TownId>('junky_town');
  const [weather, setWeather] = useState<WeatherMode>('steady');
  const [windX, setWindX] = useState<number>(22);
  const [rainDensityScale, setRainDensityScale] = useState<number>(1.0);
  const [crowdMode, setCrowdMode] = useState<CrowdDensityMode>('balanced');
  const [interiorView, setInteriorView] = useState<InteriorViewMode>('street');
  const [coffeeCamMode, setCoffeeCamMode] = useState<CoffeeShopCameraMode>('mug_closeup');
  const [activeWindow, setActiveWindow] = useState<ActiveWindowRef | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2>(1);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [audioVolume, setAudioVolume] = useState<number>(0.85);
  const [camX, setCamX] = useState<number>(390);

  const initialTownChars = createCharactersForTown('junky_town', 'balanced');
  const initialTownRuntime = createInitialRuntime(TOWNS.junky_town.initialClockMinutes);

  const mapStatesRef = useRef<Partial<Record<TownId, SavedMapState>>>({
    junky_town: {
      characters: initialTownChars,
      runtime: initialTownRuntime,
      camX: 390,
      selectedCharId: initialTownChars[0]?.id ?? null,
      selectedShelterId: null,
    },
  });

  const charactersRef = useRef<Character[]>(initialTownChars);
  const runtimeRef = useRef<SimRuntime>(initialTownRuntime);
  const audioRef = useRef<RainAudioEngine>(new RainAudioEngine());
  const slurpTimerRef = useRef<number>(0);

  const [selectedCharId, setSelectedCharId] = useState<string | null>(
    initialTownChars[0]?.id ?? null
  );
  const [selectedShelterId, setSelectedShelterId] = useState<string | null>(null);
  const [, setHudVersion] = useState<number>(0);

  const town = TOWNS[townId];

  const syncHud = useCallback(() => {
    setHudVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    const engine = audioRef.current;
    return () => {
      engine.stop();
    };
  }, []);

  useEffect(() => {
    if (audioEnabled) {
      audioRef.current.updateAtmosphere(
        weather,
        windX,
        audioVolume,
        interiorView !== 'street',
        rainDensityScale
      );
    }
  }, [weather, windX, audioVolume, audioEnabled, interiorView, rainDensityScale]);

  // Periodic gentle coffee slurp inside the Coffee Shop table & glass wall view
  useEffect(() => {
    if (interiorView !== 'coffee_shop' || isPaused) return;
    slurpTimerRef.current = 1.0;
    if (audioEnabled) {
      audioRef.current.playCoffeeSlurp();
    }
    const id = window.setInterval(() => {
      slurpTimerRef.current = 1.0;
      if (audioEnabled) {
        audioRef.current.playCoffeeSlurp();
      }
    }, 6500);
    return () => window.clearInterval(id);
  }, [interiorView, isPaused, audioEnabled]);

  const handleCoffeeSip = useCallback(() => {
    slurpTimerRef.current = 1.0;
    if (audioEnabled) {
      audioRef.current.playCoffeeSlurp();
    }
  }, [audioEnabled]);

  const handleToggleAudio = () => {
    if (audioEnabled) {
      audioRef.current.stop();
      setAudioEnabled(false);
    } else {
      audioRef.current.start(weather, windX, audioVolume, interiorView !== 'street', rainDensityScale);
      setAudioEnabled(true);
    }
  };

  const handleThunderStrike = useCallback(
    (distanceFactor: number) => {
      if (audioEnabled) {
        audioRef.current.playThunder(distanceFactor);
      }
    },
    [audioEnabled]
  );

  const handleBackgroundThunder = useCallback(
    (distanceFactor: number) => {
      if (audioEnabled) {
        audioRef.current.playBackgroundThunder(distanceFactor);
      }
    },
    [audioEnabled]
  );

  const handleTriggerLightning = () => {
    triggerLightningStrike(
      runtimeRef.current,
      camX,
      handleThunderStrike,
      town,
      charactersRef.current,
      windX
    );
    syncHud();
  };

  const handleWeatherChange = (nextWeather: WeatherMode) => {
    setWeather(nextWeather);
    const storming =
      nextWeather === 'heavy' || nextWeather === 'thunderstorm' || nextWeather === 'deluge';
    if (storming) {
      for (const char of charactersRef.current) {
        if (
          !char.stayPut &&
          !char.manualPoseLock &&
          !char.occupiedShelterId &&
          !char.insideBuilding &&
          !char.bravesStorm
        ) {
          assignAutonomousTarget(char, town, charactersRef.current, nextWeather);
        }
      }
    } else {
      for (const char of charactersRef.current) {
        char.runningForShelter = false;
      }
    }
    syncHud();
  };

  const handleTownChange = (nextTownId: TownId) => {
    // Save outgoing map state completely separately before switching
    mapStatesRef.current[townId] = {
      characters: charactersRef.current,
      runtime: runtimeRef.current,
      camX,
      selectedCharId,
      selectedShelterId,
    };

    let nextState = mapStatesRef.current[nextTownId];
    if (!nextState) {
      const freshChars = createCharactersForTown(nextTownId, crowdMode);
      const freshRuntime = createInitialRuntime(TOWNS[nextTownId].initialClockMinutes);
      nextState = {
        characters: freshChars,
        runtime: freshRuntime,
        camX: 390,
        selectedCharId: freshChars[0]?.id ?? null,
        selectedShelterId: null,
      };
      mapStatesRef.current[nextTownId] = nextState;
    }

    charactersRef.current = nextState.characters;
    runtimeRef.current = nextState.runtime;
    setTownId(nextTownId);
    setCamX(nextState.camX);
    setSelectedCharId(nextState.selectedCharId);
    setSelectedShelterId(nextState.selectedShelterId);
    setActiveWindow(null);
    setInteriorView('street');
    if (activeView === 'maps') {
      setActiveView('simulator');
    }
    syncHud();
  };

  const handleOpenWindow = useCallback((win: ActiveWindowRef) => {
    setActiveWindow(win);
    setInteriorView('window');
  }, []);

  const handleOpenFeaturedWindow = useCallback(() => {
    for (const b of town.buildings) {
      const idx = b.windows.findIndex((w) => w.lit && w.hasWatcher);
      if (idx !== -1) {
        const w = b.windows[idx];
        handleOpenWindow({
          buildingId: b.id,
          windowIndex: idx,
          worldX: b.x + w.rx + w.w / 2,
          ry: w.ry,
          shoji: w.shoji,
          lit: w.lit,
          hasWatcher: w.hasWatcher,
          watcherPose: w.watcherPose,
          label: b.signText ? `${b.signText} · Upper Window` : `${town.name} · Upper Window`,
        });
        return;
      }
    }
    const fallbackBuilding = town.buildings[0];
    const w = fallbackBuilding.windows[0];
    if (w) {
      handleOpenWindow({
        buildingId: fallbackBuilding.id,
        windowIndex: 0,
        worldX: fallbackBuilding.x + w.rx + w.w / 2,
        ry: w.ry,
        shoji: w.shoji,
        lit: w.lit,
        hasWatcher: w.hasWatcher,
        watcherPose: w.watcherPose,
        label: `${town.name} · Apartment Window`,
      });
    }
  }, [town, handleOpenWindow]);

  const handleCrowdModeChange = (mode: CrowdDensityMode) => {
    setCrowdMode(mode);
    const core = charactersRef.current.filter((c) => !c.isCrowdNpc);
    const nextCrowd = createCharactersForTown(townId, mode).filter((c) => c.isCrowdNpc);
    charactersRef.current = [...core, ...nextCrowd];
    if (!charactersRef.current.some((c) => c.id === selectedCharId)) {
      setSelectedCharId(charactersRef.current[0]?.id ?? null);
    }
    syncHud();
  };

  const handleSelectCharacter = (id: string | null) => {
    setSelectedCharId(id);
    if (id && interiorView === 'street') {
      const char = charactersRef.current.find((c) => c.id === id);
      if (char) {
        const targetCam = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, char.x - VIEW_WIDTH / 2));
        setCamX(targetCam);
      }
    }
  };

  const handleFocusShelter = (shelterId: string) => {
    setSelectedShelterId(shelterId);
    setInteriorView('street');
    const shelter = town.shelters.find((s) => s.id === shelterId);
    if (shelter) {
      const targetCam = Math.max(
        0,
        Math.min(WORLD_WIDTH - VIEW_WIDTH, shelter.x + shelter.width / 2 - VIEW_WIDTH / 2)
      );
      setCamX(targetCam);
    }
  };

  const handleSendSelectedToShelter = (shelterId: string) => {
    const char = charactersRef.current.find((c) => c.id === selectedCharId);
    const shelter = town.shelters.find((s) => s.id === shelterId);
    if (!char || !shelter) return;

    setSelectedShelterId(shelterId);
    setInteriorView('street');
    sendCharacterToShelter(char, shelter, charactersRef.current, { stayPut: true });
    const targetCam = Math.max(
      0,
      Math.min(WORLD_WIDTH - VIEW_WIDTH, shelter.x + shelter.width / 2 - VIEW_WIDTH / 2)
    );
    setCamX(targetCam);
    syncHud();
  };

  const handleSetCharacterPose = (charId: string, pose: CharacterPose) => {
    const char = charactersRef.current.find((c) => c.id === charId);
    if (!char) return;

    char.manualPoseLock = true;
    char.stayPut = pose !== 'walking';
    char.pose = pose;
    if (pose === 'walking') {
      leaveShelter(char);
      char.stayPut = false;
      char.manualPoseLock = false;
      char.targetShelterId = null;
      char.targetSpotIndex = null;
      char.targetX = Math.max(60, Math.min(WORLD_WIDTH - 60, char.x + char.facing * 240));
    } else {
      char.targetX = null;
    }
    syncHud();
  };

  const handleToggleUmbrella = (charId: string) => {
    const char = charactersRef.current.find((c) => c.id === charId);
    if (!char) return;
    char.hasUmbrella = !char.hasUmbrella;
    syncHud();
  };

  const handleToggleRaincoat = (charId: string) => {
    const char = charactersRef.current.find((c) => c.id === charId);
    if (!char) return;
    char.wearingRaincoat = !char.wearingRaincoat;
    syncHud();
  };

  const handleToggleSmoke = (charId: string) => {
    const char = charactersRef.current.find((c) => c.id === charId);
    if (!char) return;
    char.isSmoking = !char.isSmoking;
    syncHud();
  };

  const handleMakeFree = (charId: string) => {
    const char = charactersRef.current.find((c) => c.id === charId);
    if (!char) return;
    char.stayPut = false;
    char.manualPoseLock = false;
    leaveShelter(char);
    char.pose = 'walking';
    assignAutonomousTarget(char, town, charactersRef.current, weather);
    syncHud();
  };

  const handleFreeAll = () => {
    for (const char of charactersRef.current) {
      if (char.stayPut || char.manualPoseLock || char.insideBuilding) {
        char.stayPut = false;
        char.manualPoseLock = false;
        leaveShelter(char);
        char.pose = 'walking';
        assignAutonomousTarget(char, town, charactersRef.current, weather);
      }
    }
    syncHud();
  };

  const handleSpawnCharacter = (kind: CharacterKind) => {
    const tpl = CHARACTER_TEMPLATES[kind];
    const spawnX = Math.max(54, Math.min(WORLD_WIDTH - 54, camX + VIEW_WIDTH / 2));
    const newChar: Character = {
      id: `char_${kind}_${Date.now()}`,
      kind,
      name: tpl.name,
      subtitle: tpl.subtitle,
      x: spawnX,
      y: CHAR_GROUND_Y,
      facing: Math.random() > 0.5 ? 1 : -1,
      pose: 'walking',
      stayPut: false,
      manualPoseLock: false,
      targetX: Math.max(60, Math.min(WORLD_WIDTH - 60, spawnX + (Math.random() > 0.5 ? 180 : -180))),
      targetShelterId: null,
      targetSpotIndex: null,
      occupiedShelterId: null,
      occupiedSpotIndex: null,
      insideBuilding: null,
      targetIndoorRefuge: null,
      animTime: Math.random() * 2,
      poseTimer: 8,
      dryness: 88,
      restfulness: 80,
      hasUmbrella: tpl.hasUmbrella,
      wearingRaincoat: tpl.wearingRaincoat,
      hasSleepingBag: tpl.hasSleepingBag,
      isSmoking: false,
      bravesStorm: Math.random() < 0.22,
      speed: tpl.speed,
    };
    charactersRef.current.push(newChar);
    setSelectedCharId(newChar.id);
    syncHud();
  };

  const handleResetSimulation = () => {
    const freshChars = createCharactersForTown(townId, crowdMode);
    const freshRuntime = createInitialRuntime(town.initialClockMinutes);
    charactersRef.current = freshChars;
    runtimeRef.current = freshRuntime;
    mapStatesRef.current[townId] = {
      characters: freshChars,
      runtime: freshRuntime,
      camX: 390,
      selectedCharId: freshChars[0]?.id ?? null,
      selectedShelterId: null,
    };
    setSelectedCharId(freshChars[0]?.id ?? null);
    setSelectedShelterId(null);
    setInteriorView('street');
    setCoffeeCamMode('mug_closeup');
    setActiveWindow(null);
    setCamX(390);
    setIsPaused(false);
    syncHud();
  };

  return (
    <div className="min-h-screen bg-[#0B1018] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/90 bg-[#0B1018]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('simulator');
            }}
            className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            Duskwater
          </a>

          <nav aria-label="Primary" className="flex items-center gap-4 text-xs font-medium sm:gap-6 sm:text-sm">
            <button
              type="button"
              onClick={() => setActiveView('simulator')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeView === 'simulator'
                  ? 'border-b border-amber-400 text-amber-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Town Simulator
            </button>
            <button
              type="button"
              onClick={() => setActiveView('maps')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeView === 'maps'
                  ? 'border-b border-amber-400 text-amber-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Maps
            </button>
            <button
              type="button"
              onClick={() => setActiveView('atlas')}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                activeView === 'atlas'
                  ? 'border-b border-amber-400 text-amber-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Sprite Atlas
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 sm:px-4"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-2 py-3 sm:px-6 sm:py-6">
        {activeView === 'simulator' ? (
          <div className="space-y-4 sm:space-y-6">
            <TownCanvas
              townId={townId}
              town={town}
              weather={weather}
              windX={windX}
              rainDensityScale={rainDensityScale}
              crowdMode={crowdMode}
              interiorView={interiorView}
              coffeeCamMode={coffeeCamMode}
              activeWindow={activeWindow}
              isPaused={isPaused}
              simSpeed={simSpeed}
              audioEnabled={audioEnabled}
              audioVolume={audioVolume}
              characters={charactersRef.current}
              runtimeRef={runtimeRef}
              slurpTimerRef={slurpTimerRef}
              camX={camX}
              onCamXChange={setCamX}
              onTownChange={handleTownChange}
              onOpenMapsTab={() => setActiveView('maps')}
              onWeatherChange={handleWeatherChange}
              onWindChange={setWindX}
              onRainDensityChange={setRainDensityScale}
              onCrowdModeChange={handleCrowdModeChange}
              onInteriorViewChange={setInteriorView}
              onCoffeeCamModeChange={setCoffeeCamMode}
              onCoffeeSip={handleCoffeeSip}
              onOpenWindow={handleOpenWindow}
              onOpenFeaturedWindow={handleOpenFeaturedWindow}
              onTogglePause={() => setIsPaused((p) => !p)}
              onSpeedChange={setSimSpeed}
              onToggleAudio={handleToggleAudio}
              onAudioVolumeChange={setAudioVolume}
              onTriggerLightning={handleTriggerLightning}
              selectedCharId={selectedCharId}
              selectedShelterId={selectedShelterId}
              onSelectCharacter={handleSelectCharacter}
              onSelectShelter={setSelectedShelterId}
              onFocusShelter={handleFocusShelter}
              onSendSelectedToShelter={handleSendSelectedToShelter}
              onSetCharacterPose={handleSetCharacterPose}
              onToggleUmbrella={handleToggleUmbrella}
              onToggleRaincoat={handleToggleRaincoat}
              onToggleSmoke={handleToggleSmoke}
              onMakeFree={handleMakeFree}
              onFreeAll={handleFreeAll}
              onSpawnCharacter={handleSpawnCharacter}
              onResetSimulation={handleResetSimulation}
              onBackgroundThunder={handleBackgroundThunder}
              onSyncHud={syncHud}
            />

            <SimulatorDeck
              townId={townId}
              town={town}
              weather={weather}
              windX={windX}
              rainDensityScale={rainDensityScale}
              crowdMode={crowdMode}
              interiorView={interiorView}
              coffeeCamMode={coffeeCamMode}
              simSpeed={simSpeed}
              audioEnabled={audioEnabled}
              audioVolume={audioVolume}
              clockMinutes={runtimeRef.current.clockMinutes}
              characters={charactersRef.current}
              selectedCharId={selectedCharId}
              selectedShelterId={selectedShelterId}
              onTownChange={handleTownChange}
              onOpenMapsTab={() => setActiveView('maps')}
              onWeatherChange={handleWeatherChange}
              onWindChange={setWindX}
              onRainDensityChange={setRainDensityScale}
              onCrowdModeChange={handleCrowdModeChange}
              onInteriorViewChange={setInteriorView}
              onCoffeeCamModeChange={setCoffeeCamMode}
              onOpenFeaturedWindow={handleOpenFeaturedWindow}
              onSpeedChange={setSimSpeed}
              onToggleAudio={handleToggleAudio}
              onAudioVolumeChange={setAudioVolume}
              onTriggerLightning={handleTriggerLightning}
              onSelectCharacter={handleSelectCharacter}
              onFocusShelter={handleFocusShelter}
              onSendSelectedToShelter={handleSendSelectedToShelter}
              onSetCharacterPose={handleSetCharacterPose}
              onToggleUmbrella={handleToggleUmbrella}
              onToggleRaincoat={handleToggleRaincoat}
              onToggleSmoke={handleToggleSmoke}
              onMakeFree={handleMakeFree}
              onFreeAll={handleFreeAll}
              onSpawnCharacter={handleSpawnCharacter}
              onResetSimulation={handleResetSimulation}
            />
          </div>
        ) : activeView === 'maps' ? (
          <MapsTabView activeTownId={townId} onSelectMap={handleTownChange} />
        ) : (
          <ArtAtlasView />
        )}
      </main>
    </div>
  );
}
