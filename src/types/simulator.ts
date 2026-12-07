export type TownId =
  | 'junky_town'
  | 'japan_town'
  | 'harbor_pier'
  | 'metro_overpass'
  | 'old_market'
  | 'hillside_station'
  | 'neon_chinatown'
  | 'botanical_greenhouse'
  | 'iron_junction'
  | 'pinewood_depot'
  | 'subterranean_terminal'
  | 'coastal_lighthouse'
  | 'abandoned_amusement';

export type WeatherMode = 'drizzle' | 'steady' | 'heavy' | 'thunderstorm' | 'deluge';

export type InteriorViewMode = 'street' | 'coffee_shop' | 'train_station' | 'window';

export type CoffeeShopCameraMode = 'wide' | 'mug_closeup';

export type CrowdDensityMode = 'quiet' | 'balanced' | 'lively';

export type CharacterKind =
  | 'human_dark'
  | 'human_yellow'
  | 'sleeper'
  | 'couple'
  | 'dog'
  | 'cat'
  | 'bird';

export type CharacterPose = 'walking' | 'resting' | 'laying' | 'sleeping';

export type ShelterKind =
  | 'trash_can'
  | 'garbage_mound'
  | 'wooden_bench'
  | 'wooden_table'
  | 'canvas_tent'
  | 'bus_stop'
  | 'big_umbrella'
  | 'building_alcove'
  | 'coffee_canopy'
  | 'pier_pavilion'
  | 'shrine_gate'
  | 'boxcar_hideout'
  | 'viaduct_arch'
  | 'signal_shack'
  | 'freight_container'
  | 'platform_canopy'
  | 'log_woodshed'
  | 'hollow_tree'
  | 'subway_kiosk'
  | 'bridge_underpass'
  | 'street_stall'
  | 'park_gazebo'
  | 'boat_hull'
  | 'seawall_bunker'
  | 'ticket_booth'
  | 'carnival_tent';

export type Facing = 1 | -1;

export type InteractionIcon = 'chat' | 'coffee' | 'shiver' | 'umbrella' | 'sleep_z';

export interface ActiveWindowRef {
  buildingId: string;
  windowIndex: number;
  worldX: number;
  ry: number;
  lit: boolean;
  shoji?: boolean;
  hasWatcher?: boolean;
  watcherPose?: 'leaning' | 'tea' | 'silhouette';
  label: string;
}

export interface BalconyDef {
  rx: number;
  ry: number;
  w: number;
  personCount: number;
  hasPlant?: boolean;
  holdingUmbrella?: boolean;
}

export interface WindowDef {
  rx: number;
  ry: number;
  w: number;
  h: number;
  lit: boolean;
  warmth: 'amber' | 'gold' | 'dim';
  shoji?: boolean;
  hasWatcher?: boolean;
  watcherPose?: 'leaning' | 'tea' | 'silhouette';
}

export interface BuildingDef {
  id: string;
  x: number;
  width: number;
  height: number;
  style: 'brick' | 'concrete' | 'timber' | 'machiyawood' | 'storefront';
  roofStyle: 'flat' | 'gabled' | 'kawara' | 'sloped';
  wallColor: string;
  trimColor: string;
  roofColor: string;
  windows: WindowDef[];
  balconies?: BalconyDef[];
  hasAwning?: boolean;
  awningColor?: string;
  hasFireEscape?: boolean;
  hasWaterTower?: boolean;
  hasLantern?: boolean;
  hasAcUnits?: boolean;
  hasDownspout?: boolean;
  isCoffeeShop?: boolean;
  isTrainStation?: boolean;
  signText?: string;
}

export interface JunkProp {
  id: string;
  x: number;
  kind:
    | 'crates'
    | 'tires'
    | 'pipes'
    | 'cardboard'
    | 'drain_grate'
    | 'utility_pole'
    | 'streetlamp'
    | 'steam_vent'
    | 'dock_bollard'
    | 'rail_signal'
    | 'pine_tree'
    | 'coal_cart'
    | 'iron_hydrant'
    | 'neon_totem'
    | 'park_fountain'
    | 'lifebuoy_post'
    | 'ticket_turnstile';
  dripping?: boolean;
}

export interface Shelter {
  id: string;
  kind: ShelterKind;
  name: string;
  description: string;
  x: number;
  width: number;
  height: number;
  spotOffsets: Array<{
    dx: number;
    dy: number;
    allowedKinds: CharacterKind[];
    preferredPose: CharacterPose;
    layer: 'inside' | 'top' | 'beside';
  }>;
  roofGap?: [number, number];
  drynessProtection: number;
  capacity: number;
}

export interface PuddleDef {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  reflectionColor?: string;
}

export interface Character {
  id: string;
  kind: CharacterKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  facing: Facing;
  pose: CharacterPose;
  stayPut: boolean;
  manualPoseLock: boolean;
  isCrowdNpc?: boolean;
  targetX: number | null;
  targetShelterId: string | null;
  targetSpotIndex: number | null;
  occupiedShelterId: string | null;
  occupiedSpotIndex: number | null;
  targetIndoorRefuge?: 'coffee_shop' | 'train_station' | null;
  insideBuilding?: 'coffee_shop' | 'train_station' | null;
  animTime: number;
  poseTimer: number;
  dryness: number;
  restfulness: number;
  hasUmbrella: boolean;
  wearingRaincoat: boolean;
  hasSleepingBag?: boolean;
  isSmoking?: boolean;
  speed: number;
  strugglingInWind?: boolean;
  runningForShelter?: boolean;
  panicTimer?: number;
  bravesStorm?: boolean;
  interactionIcon?: InteractionIcon | null;
  interactionTimer?: number;
  interactionCooldown?: number;
  chatText?: string | null;
  chatPauseTimer?: number;
}

export interface BlownUmbrella {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  palette: 'amber' | 'slate';
  life: number;
}

export type FlyingDebrisKind = 'tin_can' | 'trash_lid' | 'trash_bin' | 'newspaper' | 'plastic_bag';

export interface FlyingDebris {
  kind: FlyingDebrisKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  life: number;
  color: string;
}

export interface LightningImpact {
  x: number;
  y: number;
  targetKind: 'streetlamp' | 'pole' | 'puddle' | 'trash_can' | 'rooftop' | 'umbrella';
  label: string;
  life: number;
  maxLife: number;
  sparks: Array<{ x: number; y: number; vx: number; vy: number; color: string }>;
}

export interface GlassStreak {
  x: number;
  y: number;
  vy: number;
  len: number;
  wobblePhase: number;
  alpha: number;
  size: number;
}

export interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface Raindrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
  layer: 'bg' | 'mid' | 'fg';
}

export interface PuddleRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

export interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface LightningBolt {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  life: number;
  maxLife: number;
  targetX?: number;
  targetY?: number;
  isWorldSpace?: boolean;
}

export interface FloatingLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
}
