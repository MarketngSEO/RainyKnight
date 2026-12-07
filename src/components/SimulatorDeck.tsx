import React from 'react';
import {
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  CloudHail,
  CloudRainWind,
  Volume2,
  VolumeX,
  RotateCcw,
  Wind,
  Umbrella,
  Shirt,
  Unlock,
  Zap,
  Trash2,
  Users,
  Coffee,
  Eye,
  Flame,
  MapPin,
  Train,
} from 'lucide-react';
import { CHARACTER_TEMPLATES, TownConfig, WEATHER_PRESETS } from '../data/townData';
import type {
  Character,
  CharacterKind,
  CharacterPose,
  CoffeeShopCameraMode,
  CrowdDensityMode,
  InteriorViewMode,
  TownId,
  WeatherMode,
} from '../types/simulator';

interface SimulatorDeckProps {
  townId: TownId;
  town: TownConfig;
  weather: WeatherMode;
  windX: number;
  rainDensityScale: number;
  crowdMode: CrowdDensityMode;
  interiorView: InteriorViewMode;
  coffeeCamMode: CoffeeShopCameraMode;
  simSpeed: 1 | 2;
  audioEnabled: boolean;
  audioVolume: number;
  clockMinutes: number;
  characters: Character[];
  selectedCharId: string | null;
  selectedShelterId: string | null;
  onTownChange: (townId: TownId) => void;
  onOpenMapsTab: () => void;
  onWeatherChange: (weather: WeatherMode) => void;
  onWindChange: (windX: number) => void;
  onRainDensityChange: (scale: number) => void;
  onCrowdModeChange: (mode: CrowdDensityMode) => void;
  onInteriorViewChange: (view: InteriorViewMode) => void;
  onCoffeeCamModeChange: (mode: CoffeeShopCameraMode) => void;
  onOpenFeaturedWindow: () => void;
  onSpeedChange: (speed: 1 | 2) => void;
  onToggleAudio: () => void;
  onAudioVolumeChange: (vol: number) => void;
  onTriggerLightning: () => void;
  onSelectCharacter: (id: string) => void;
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
}

const POSE_OPTIONS: Array<{ id: CharacterPose; label: string }> = [
  { id: 'walking', label: 'Walk' },
  { id: 'resting', label: 'Rest' },
  { id: 'laying', label: 'Lay' },
  { id: 'sleeping', label: 'Sleep' },
];

function formatClock(totalMinutes: number): string {
  const mins = Math.floor(totalMinutes) % 1440;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const SimulatorDeck: React.FC<SimulatorDeckProps> = ({
  townId,
  town,
  weather,
  windX,
  rainDensityScale,
  crowdMode,
  interiorView,
  coffeeCamMode: _coffeeCamMode,
  simSpeed,
  audioEnabled,
  audioVolume,
  clockMinutes,
  characters,
  selectedCharId,
  selectedShelterId,
  onTownChange,
  onOpenMapsTab,
  onWeatherChange,
  onWindChange,
  onRainDensityChange,
  onCrowdModeChange,
  onInteriorViewChange,
  onCoffeeCamModeChange,
  onOpenFeaturedWindow,
  onSpeedChange,
  onToggleAudio,
  onAudioVolumeChange,
  onTriggerLightning,
  onSelectCharacter,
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
}) => {
  const selectedChar = characters.find((c) => c.id === selectedCharId) ?? characters[0] ?? null;
  const selectedShelter = town.shelters.find((s) => s.id === selectedShelterId) ?? null;
  const stayingCount = characters.filter((c) => c.stayPut).length;

  const canSmoke =
    selectedChar !== null &&
    (selectedChar.kind === 'human_dark' ||
      selectedChar.kind === 'human_yellow' ||
      selectedChar.kind === 'couple' ||
      selectedChar.kind === 'sleeper');

  const trashCanShelter = town.shelters.find((s) => s.kind === 'trash_can') ?? town.shelters[0] ?? null;

  return (
    <section aria-label="Simulation Controls" className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
      {/* Left Column: Town, Rain, Crowd & Interior Views (4 cols) */}
      <div className="lg:col-span-4 flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#111824] p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Weather, Crowd & Views</h2>
            <p className="mt-0.5 text-xs text-slate-400 font-mono-tabular">
              {formatClock(clockMinutes)} · {WEATHER_PRESETS[weather].rainRateMm}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              audioEnabled
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:text-white'
            }`}
          >
            {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              {town.hasCoffeeShop ? 'Coffee Shop Towns' : 'Train Station Districts · No Coffee'}
            </span>
            <button
              type="button"
              onClick={onOpenMapsTab}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B1018] px-2 py-1 text-xs font-medium text-amber-300 hover:border-amber-500/60 whitespace-nowrap"
            >
              <MapPin className="h-3 w-3 shrink-0" />
              <span>Maps Tab</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0B1018] p-1 border border-slate-800 col-span-2">
            {(
              [
                { id: 'junky_town', label: 'Junky Town · Dusk' },
                { id: 'japan_town', label: 'Japan Town · Night' },
                { id: 'harbor_pier', label: 'Harbor Pier · Fog' },
                { id: 'metro_overpass', label: 'Metro Overpass · Rain' },
                { id: 'old_market', label: 'Old Market · Twilight' },
                { id: 'hillside_station', label: 'Hillside Rail · Night' },
                { id: 'neon_chinatown', label: 'Lantern Alley · Midnight' },
                { id: 'botanical_greenhouse', label: 'Conservatory · Dawn' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTownChange(opt.id)}
                className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  townId === opt.id
                    ? 'bg-slate-800 text-amber-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <div className="col-span-2 mt-1 border-t border-slate-800/80 pt-1 text-[10px] font-medium uppercase tracking-wider text-sky-300/80 px-1">
              Train Station Districts · No Coffee Shop
            </div>

            {(
              [
                { id: 'iron_junction', label: 'Iron Junction · Depot' },
                { id: 'pinewood_depot', label: 'Pinewood · Rail Shed' },
                { id: 'subterranean_terminal', label: 'Subterranean · Metro' },
                { id: 'coastal_lighthouse', label: 'Coastal Cove · Gale' },
                { id: 'abandoned_amusement', label: 'Ghost Pier · Boardwalk' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTownChange(opt.id)}
                className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  opt.id === 'abandoned_amusement' ? 'col-span-2' : ''
                } ${
                  townId === opt.id
                    ? 'bg-slate-800 text-sky-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {town.hasCoffeeShop ? (
            <button
              type="button"
              onClick={() => {
                if (interiorView === 'coffee_shop') {
                  onInteriorViewChange('street');
                } else {
                  onCoffeeCamModeChange('mug_closeup');
                  onInteriorViewChange('coffee_shop');
                }
              }}
              className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                interiorView === 'coffee_shop'
                  ? 'border-amber-500 bg-amber-500 text-slate-950 font-semibold'
                  : 'border-slate-700 bg-[#0B1018] text-amber-200 hover:border-amber-500/60'
              }`}
            >
              <Coffee className="h-3.5 w-3.5 shrink-0" />
              <span>
                {interiorView === 'coffee_shop'
                  ? 'Coffee Mug View · Step Outside'
                  : 'Hot Coffee Mug View (Coffee Shop)'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onInteriorViewChange(interiorView === 'train_station' ? 'street' : 'train_station')
              }
              className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                interiorView === 'train_station'
                  ? 'border-sky-400 bg-sky-400 text-slate-950 font-semibold'
                  : 'border-slate-700 bg-[#0B1018] text-sky-200 hover:border-sky-400/60'
              }`}
            >
              <Train className="h-3.5 w-3.5 shrink-0" />
              <span>
                {interiorView === 'train_station'
                  ? 'Station Hall View · Step Outside'
                  : `Train Station Hall View (${town.trainStationName ?? 'Station'})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (interiorView === 'window') {
                onInteriorViewChange('street');
              } else {
                onOpenFeaturedWindow();
              }
            }}
            className={`col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              interiorView === 'window'
                ? 'border-amber-500 bg-amber-500 text-slate-950 font-semibold'
                : 'border-slate-700 bg-[#0B1018] text-slate-200 hover:border-amber-500/60 hover:text-amber-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" />
            <span>
              {interiorView === 'window'
                ? 'Inside Room Window · Step Back Outside'
                : 'Look Out Apartment Window (or tap any window)'}
            </span>
          </button>
        </div>

        {/* 4 Rain Modes */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Rain & Storm Mode</span>
            <button
              type="button"
              onClick={onTriggerLightning}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Strike Lightning</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#0B1018] p-1 border border-slate-800">
            {(
              [
                { id: 'drizzle', label: 'Drizzle', Icon: CloudDrizzle },
                { id: 'steady', label: 'Steady', Icon: CloudRain },
                { id: 'heavy', label: 'Heavy Rain', Icon: CloudHail },
                { id: 'thunderstorm', label: 'Thunderstorm', Icon: CloudLightning },
                { id: 'deluge', label: 'Max Deluge', Icon: CloudRainWind },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onWeatherChange(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  id === 'deluge' ? 'col-span-2' : ''
                } ${
                  weather === id
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Street Crowd Density */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Users className="h-3.5 w-3.5" />
            <span>City Crowd Density (Soaking Plaza vs Quiet Alley)</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B1018] p-1 border border-slate-800">
            {(
              [
                { id: 'quiet', label: 'Quiet' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'lively', label: 'Lively' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onCrowdModeChange(opt.id)}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  crowdMode === opt.id
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-2.5 pt-1">
          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Rainfall Density</span>
              <span className="font-mono-tabular text-slate-200">
                {Math.round(rainDensityScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.1}
              value={rainDensityScale}
              onChange={(e) => onRainDensityChange(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Wind className="h-3.5 w-3.5" />
                Wind Speed & Gusts
              </span>
              <span className="font-mono-tabular text-slate-200">{windX} px/s</span>
            </div>
            <input
              type="range"
              min={-110}
              max={110}
              step={5}
              value={windX}
              onChange={(e) => onWindChange(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </label>

          {audioEnabled && (
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Sound Volume</span>
                <span className="font-mono-tabular text-slate-200">
                  {Math.round(audioVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(e) => onAudioVolumeChange(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </label>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1 rounded-lg bg-[#0B1018] p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => onSpeedChange(1)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium font-mono-tabular transition-colors ${
                simSpeed === 1 ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1x
            </button>
            <button
              type="button"
              onClick={() => onSpeedChange(2)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium font-mono-tabular transition-colors ${
                simSpeed === 2 ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2x
            </button>
          </div>

          <button
            type="button"
            onClick={onResetSimulation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Center Column: Character Gear, Smoking, Pose & Stay/Free Controls (4 cols) */}
      <div className="lg:col-span-4 flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#111824] p-5">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Town Characters</h2>
            <p className="mt-0.5 text-xs text-slate-400 font-mono-tabular">
              {characters.length} active · {stayingCount} staying put
            </p>
          </div>

          <div className="flex items-center gap-2">
            {stayingCount > 0 && (
              <button
                type="button"
                onClick={onFreeAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-200 whitespace-nowrap"
              >
                <Unlock className="h-3 w-3" />
                <span>Free All</span>
              </button>
            )}
            <select
              aria-label="Add character to street"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onSpawnCharacter(e.target.value as CharacterKind);
                  e.target.value = '';
                }
              }}
              className="rounded-lg border border-slate-700 bg-[#0B1018] px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="" disabled>
                + Add
              </option>
              {(Object.keys(CHARACTER_TEMPLATES) as CharacterKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {CHARACTER_TEMPLATES[kind].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
          {characters.map((char) => {
            const isSelected = selectedChar?.id === char.id;
            const shelterName = char.occupiedShelterId
              ? town.shelters.find((s) => s.id === char.occupiedShelterId)?.name
              : null;

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelectCharacter(char.id)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-amber-500/60 bg-slate-800/80'
                    : 'border-slate-800 bg-[#0B1018] hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-slate-100 truncate">{char.name}</span>
                    <span className="text-xs text-slate-400 truncate">
                      {char.stayPut ? '· Staying' : '· Free'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400 truncate">
                    <span className="capitalize text-amber-300/90">
                      {(char.panicTimer ?? 0) > 0
                        ? 'Panicking for cover'
                        : char.runningForShelter
                          ? 'Running for cover'
                          : char.pose}
                    </span>
                    {char.isSmoking && <span className="text-orange-300/90"> · Smoking</span>}
                    <span aria-hidden="true"> · </span>
                    <span>
                      {char.insideBuilding === 'coffee_shop'
                        ? `Inside ${town.coffeeShopName}`
                        : char.insideBuilding === 'train_station'
                          ? `Inside ${town.trainStationName ?? 'Train Station'}`
                          : shelterName
                            ? `In ${shelterName}`
                            : 'On street'}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 pl-2 text-right font-mono-tabular text-xs text-slate-300">
                  {Math.round(char.dryness)}% dry
                </div>
              </button>
            );
          })}
        </div>

        {selectedChar && (
          <div className="mt-auto space-y-3 border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200 truncate">
                {selectedChar.name} · {selectedChar.stayPut ? 'Staying where placed' : 'Roaming freely'}
              </span>
              <span className="font-mono-tabular text-slate-400 shrink-0">
                Rest {Math.round(selectedChar.restfulness)}%
              </span>
            </div>

            <div className={`grid gap-2 ${canSmoke ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <button
                type="button"
                onClick={() => onToggleRaincoat(selectedChar.id)}
                aria-pressed={selectedChar.wearingRaincoat}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedChar.wearingRaincoat
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-[#0B1018] text-slate-300 hover:border-slate-600'
                }`}
              >
                <Shirt className="h-3.5 w-3.5 shrink-0" />
                <span>{selectedChar.wearingRaincoat ? 'Coat On' : 'Raincoat'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleUmbrella(selectedChar.id)}
                aria-pressed={selectedChar.hasUmbrella}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedChar.hasUmbrella
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-[#0B1018] text-slate-300 hover:border-slate-600'
                }`}
              >
                <Umbrella className="h-3.5 w-3.5 shrink-0" />
                <span>{selectedChar.hasUmbrella ? 'Umbrella' : 'Give Umbrella'}</span>
              </button>

              {canSmoke && (
                <button
                  type="button"
                  onClick={() => onToggleSmoke(selectedChar.id)}
                  aria-pressed={Boolean(selectedChar.isSmoking)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedChar.isSmoking
                      ? 'border-orange-500/60 bg-orange-500/15 text-orange-200'
                      : 'border-slate-700 bg-[#0B1018] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedChar.isSmoking ? 'Smoking' : 'Smoke'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-[#0B1018] p-1 border border-slate-800">
              {POSE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetCharacterPose(selectedChar.id, opt.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedChar.pose === opt.id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {trashCanShelter && (
                <button
                  type="button"
                  onClick={() => onSendSelectedToShelter(trashCanShelter.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/50 hover:text-amber-200 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Go Inside Trash Can</span>
                </button>
              )}

              {selectedChar.stayPut && (
                <button
                  type="button"
                  onClick={() => onMakeFree(selectedChar.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Make Free</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Map Shelters Placement & Inspector (4 cols) */}
      <div className="lg:col-span-4 flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#111824] p-4 sm:p-5">
        <div className="border-b border-slate-800/80 pb-3">
          <h2 className="text-base font-semibold text-slate-100">Map Unlit Shelters</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Click a shelter to inspect or send {selectedChar ? selectedChar.name : 'character'} to stay
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto pr-1">
          {town.shelters.map((shelter) => {
            const occupants = characters.filter((c) => c.occupiedShelterId === shelter.id);
            const isSelected = selectedShelter?.id === shelter.id;

            return (
              <div
                key={shelter.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors ${
                  isSelected
                    ? 'border-amber-500/60 bg-slate-800/80'
                    : 'border-slate-800 bg-[#0B1018]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onFocusShelter(shelter.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-100 truncate">
                      {shelter.name}
                    </span>
                    <span className="shrink-0 font-mono-tabular text-xs text-slate-400">
                      {occupants.length}/{shelter.capacity}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400 truncate">
                    {occupants.length > 0
                      ? occupants.map((o) => `${o.name} (${o.pose})`).join(', ')
                      : shelter.description}
                  </p>
                </button>

                {selectedChar && (
                  <button
                    type="button"
                    onClick={() => onSendSelectedToShelter(shelter.id)}
                    className="shrink-0 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap"
                  >
                    Stay Here
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
