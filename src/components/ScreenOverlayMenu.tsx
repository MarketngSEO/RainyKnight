import React from 'react';
import {
  CloudDrizzle,
  CloudHail,
  CloudLightning,
  CloudRain,
  CloudRainWind,
  Coffee,
  Eye,
  Flame,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Shirt,
  Train,
  Trash2,
  Umbrella,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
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

interface ScreenOverlayMenuProps {
  open: boolean;
  onClose: () => void;
  townId: TownId;
  town: TownConfig;
  weather: WeatherMode;
  windX: number;
  rainDensityScale: number;
  crowdMode: CrowdDensityMode;
  interiorView: InteriorViewMode;
  coffeeCamMode: CoffeeShopCameraMode;
  isPaused: boolean;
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
  onTogglePause: () => void;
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

export const ScreenOverlayMenu: React.FC<ScreenOverlayMenuProps> = ({
  open,
  onClose,
  townId,
  town,
  weather,
  windX,
  rainDensityScale,
  crowdMode,
  interiorView,
  coffeeCamMode: _coffeeCamMode,
  isPaused,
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
  onTogglePause,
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
  if (!open) return null;

  const selectedChar = characters.find((c) => c.id === selectedCharId) ?? characters[0] ?? null;
  const stayingCount = characters.filter((c) => c.stayPut).length;
  const canSmoke =
    selectedChar !== null &&
    (selectedChar.kind === 'human_dark' ||
      selectedChar.kind === 'human_yellow' ||
      selectedChar.kind === 'couple' ||
      selectedChar.kind === 'sleeper');

  const trashCanShelter = town.shelters.find((s) => s.kind === 'trash_can') ?? town.shelters[0] ?? null;

  return (
    <aside
      aria-label="On-screen simulation controls"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className="absolute left-3 top-14 bottom-12 z-30 w-[min(92vw,390px)] overflow-y-auto touch-pan-y rounded-xl border border-white/25 bg-black/40 p-3.5 sm:p-4 text-white backdrop-blur-[3px] [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
    >
      <div className="flex items-center justify-between border-b border-white/20 pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-white">Rainy Town Controls</h2>
          <p className="font-mono-tabular text-[11px] text-white/80">
            {formatClock(clockMinutes)} · {WEATHER_PRESETS[weather].rainRateMm}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close control menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-black/25 text-white transition-colors hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-4 text-xs text-white">
        {/* Playback & Sound */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 whitespace-nowrap"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              audioEnabled
                ? 'border-white bg-white/25 text-white'
                : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
            }`}
          >
            {audioEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <div className="flex items-center gap-1 rounded-lg border border-white/25 bg-black/20 p-0.5">
            <button
              type="button"
              onClick={() => onSpeedChange(1)}
              className={`rounded px-2 py-1 font-mono-tabular text-xs ${
                simSpeed === 1 ? 'bg-white/25 text-white font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              1x
            </button>
            <button
              type="button"
              onClick={() => onSpeedChange(2)}
              className={`rounded px-2 py-1 font-mono-tabular text-xs ${
                simSpeed === 2 ? 'bg-white/25 text-white font-semibold' : 'text-white/80 hover:text-white'
              }`}
            >
              2x
            </button>
          </div>

          <button
            type="button"
            onClick={onResetSimulation}
            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/25 bg-black/20 px-2.5 py-1.5 text-xs text-white hover:bg-white/15 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* Town & Interior Camera Views */}
        <div className="space-y-2 border-t border-white/15 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-white">Maps & Camera Views</span>
            <button
              type="button"
              onClick={onOpenMapsTab}
              className="inline-flex items-center gap-1 rounded-md border border-white/30 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/20 whitespace-nowrap"
            >
              <MapPin className="h-3 w-3 shrink-0" />
              <span>Maps Tab</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-wider text-white/65">
              Coffee Shop Towns
            </div>
            <div className="grid grid-cols-2 gap-1.5">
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
                  className={`min-h-[34px] rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap ${
                    townId === opt.id
                      ? 'border-white bg-white/25 text-white font-semibold'
                      : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-wider text-white/65">
              Train Station Districts · No Coffee
            </div>
            <div className="grid grid-cols-2 gap-1.5">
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
                  className={`min-h-[34px] rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap ${
                    opt.id === 'abandoned_amusement' ? 'col-span-2' : ''
                  } ${
                    townId === opt.id
                      ? 'border-white bg-white/25 text-white font-semibold'
                      : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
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
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  interiorView === 'coffee_shop'
                    ? 'border-white bg-white/25 text-white font-semibold'
                    : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                }`}
              >
                <Coffee className="h-3.5 w-3.5 shrink-0" />
                <span>{interiorView === 'coffee_shop' ? 'Coffee Mug View · Step Outside' : 'Hot Coffee Mug View'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onInteriorViewChange(interiorView === 'train_station' ? 'street' : 'train_station')
                }
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  interiorView === 'train_station'
                    ? 'border-white bg-white/25 text-white font-semibold'
                    : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                }`}
              >
                <Train className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {interiorView === 'train_station' ? 'Station Hall · Step Outside' : 'Train Station Hall View'}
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
              className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                interiorView === 'window'
                  ? 'border-white bg-white/25 text-white font-semibold'
                  : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
              }`}
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span>{interiorView === 'window' ? 'Back Out to Street' : 'Look Out Apartment Window'}</span>
            </button>
          </div>
        </div>

        {/* Rain, Storm & Creative Lightning Strike */}
        <div className="space-y-2 border-t border-white/15 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-white">Rain & Storm Mode</span>
            <button
              type="button"
              onClick={onTriggerLightning}
              className="inline-flex items-center gap-1 rounded-md border border-white/40 bg-white/20 px-2 py-1 text-xs font-semibold text-white hover:bg-white/30 whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Strike Lightning</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
                  id === 'deluge' ? 'col-span-2' : ''
                } ${
                  weather === id
                    ? 'border-white bg-white/25 text-white font-semibold'
                    : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <label className="block space-y-1 pt-0.5">
            <div className="flex items-center justify-between text-white">
              <span>Rainfall Density</span>
              <span className="font-mono-tabular">{Math.round(rainDensityScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.1}
              value={rainDensityScale}
              onChange={(e) => onRainDensityChange(Number(e.target.value))}
              className="w-full accent-white cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-white">
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3.5 w-3.5" />
                Wind Speed & Gusts
              </span>
              <span className="font-mono-tabular">{windX} px/s</span>
            </div>
            <input
              type="range"
              min={-110}
              max={110}
              step={5}
              value={windX}
              onChange={(e) => onWindChange(Number(e.target.value))}
              className="w-full accent-white cursor-pointer"
            />
          </label>

          {audioEnabled && (
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-white">
                <span>Sound Volume</span>
                <span className="font-mono-tabular">{Math.round(audioVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(e) => onAudioVolumeChange(Number(e.target.value))}
                className="w-full accent-white cursor-pointer"
              />
            </label>
          )}

          <div className="space-y-1 pt-0.5">
            <div className="inline-flex items-center gap-1 text-white">
              <Users className="h-3.5 w-3.5" />
              <span>City Crowd Density</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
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
                  className={`rounded-md border py-1 text-xs font-medium ${
                    crowdMode === opt.id
                      ? 'border-white bg-white/25 text-white'
                      : 'border-white/25 bg-black/20 text-white hover:bg-white/15'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Characters, Gear, Smoking, Pose & Stay/Free */}
        <div className="space-y-2 border-t border-white/15 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-white">Town Characters</div>
              <div className="font-mono-tabular text-[11px] text-white/80">
                {characters.length} active · {stayingCount} staying
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {stayingCount > 0 && (
                <button
                  type="button"
                  onClick={onFreeAll}
                  className="inline-flex items-center gap-1 rounded-md border border-white/30 bg-black/25 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/20 whitespace-nowrap"
                >
                  <Unlock className="h-3 w-3" />
                  <span>Free All</span>
                </button>
              )}
              <select
                aria-label="Spawn character"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    onSpawnCharacter(e.target.value as CharacterKind);
                    e.target.value = '';
                  }
                }}
                className="rounded-md border border-white/30 bg-black/60 px-2 py-1 text-[11px] text-white focus:outline-none"
              >
                <option value="" disabled>
                  + Add
                </option>
                {(Object.keys(CHARACTER_TEMPLATES) as CharacterKind[]).map((kind) => (
                  <option key={kind} value={kind} className="bg-slate-900 text-white">
                    {CHARACTER_TEMPLATES[kind].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-32 space-y-1 overflow-y-auto pr-1">
            {characters.map((char) => {
              const isSelected = selectedChar?.id === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectCharacter(char.id)}
                  className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-white ${
                    isSelected
                      ? 'border-white bg-white/25'
                      : 'border-white/20 bg-black/20 hover:bg-white/15'
                  }`}
                >
                  <span className="truncate text-xs font-medium">
                    {char.name} ·{' '}
                    <span className="capitalize">
                      {char.insideBuilding === 'coffee_shop'
                        ? 'Inside Café'
                        : char.insideBuilding === 'train_station'
                          ? 'Inside Station'
                          : char.pose}
                    </span>
                    {char.isSmoking ? ' · Smoke' : ''}
                    {(char.panicTimer ?? 0) > 0
                      ? ' · Panicking'
                      : char.runningForShelter
                        ? ' · Running'
                        : ''}
                  </span>
                  <span className="font-mono-tabular shrink-0 pl-2 text-[11px] text-white/85">
                    {Math.round(char.dryness)}% dry
                  </span>
                </button>
              );
            })}
          </div>

          {selectedChar && (
            <div className="space-y-2 pt-1">
              <div className={`grid gap-1.5 ${canSmoke ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={() => onToggleRaincoat(selectedChar.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium text-white whitespace-nowrap ${
                    selectedChar.wearingRaincoat
                      ? 'border-white bg-white/25'
                      : 'border-white/25 bg-black/20 hover:bg-white/15'
                  }`}
                >
                  <Shirt className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedChar.wearingRaincoat ? 'Coat On' : 'Raincoat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleUmbrella(selectedChar.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium text-white whitespace-nowrap ${
                    selectedChar.hasUmbrella
                      ? 'border-white bg-white/25'
                      : 'border-white/25 bg-black/20 hover:bg-white/15'
                  }`}
                >
                  <Umbrella className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedChar.hasUmbrella ? 'Umbrella' : 'Give Umbrella'}</span>
                </button>
                {canSmoke && (
                  <button
                    type="button"
                    onClick={() => onToggleSmoke(selectedChar.id)}
                    className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium text-white whitespace-nowrap ${
                      selectedChar.isSmoking
                        ? 'border-white bg-white/25'
                        : 'border-white/25 bg-black/20 hover:bg-white/15'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                    <span>{selectedChar.isSmoking ? 'Smoking' : 'Smoke'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1">
                {POSE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetCharacterPose(selectedChar.id, opt.id)}
                    className={`rounded-md border py-1 text-xs font-medium text-white ${
                      selectedChar.pose === opt.id
                        ? 'border-white bg-white/25 font-semibold'
                        : 'border-white/25 bg-black/20 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {trashCanShelter && (
                  <button
                    type="button"
                    onClick={() => onSendSelectedToShelter(trashCanShelter.id)}
                    className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-md border border-white/25 bg-black/20 px-2 py-1.5 text-xs font-medium text-white hover:bg-white/15 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Go Inside Trash Can</span>
                  </button>
                )}
                {selectedChar.stayPut && (
                  <button
                    type="button"
                    onClick={() => onMakeFree(selectedChar.id)}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-md border border-white bg-white/25 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/35 whitespace-nowrap"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span>Make Free</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Map Shelters */}
        <div className="space-y-1.5 border-t border-white/15 pt-3">
          <div className="font-medium text-white">Map Unlit Shelters ({town.shelters.length})</div>
          <div className="space-y-1.5">
            {town.shelters.map((shelter) => {
              const occupants = characters.filter((c) => c.occupiedShelterId === shelter.id);
              const isSelected = selectedShelterId === shelter.id;
              return (
                <div
                  key={shelter.id}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-white ${
                    isSelected ? 'border-white bg-white/20' : 'border-white/20 bg-black/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onFocusShelter(shelter.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-medium text-white">
                      {shelter.name}{' '}
                      <span className="font-mono-tabular text-white/80">
                        ({occupants.length}/{shelter.capacity})
                      </span>
                    </div>
                  </button>
                  {selectedChar && (
                    <button
                      type="button"
                      onClick={() => onSendSelectedToShelter(shelter.id)}
                      className="shrink-0 rounded border border-white/35 bg-white/15 px-2 py-1 text-[11px] font-medium text-white hover:bg-white/25 whitespace-nowrap"
                    >
                      Stay Here
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
