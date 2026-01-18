
export enum GameState {
  START = 'START',
  CHARACTER_CREATOR = 'CHARACTER_CREATOR',
  STARTER_SELECT = 'STARTER_SELECT',
  WORLD = 'WORLD',
  BATTLE = 'BATTLE',
  POKEDEX = 'POKEDEX',
  AI_TOOLS = 'AI_TOOLS',
  PARTY = 'PARTY',
  BAG = 'BAG',
  SHOP = 'SHOP',
  EVOLUTION = 'EVOLUTION',
  MOVE_LEARN = 'MOVE_LEARN',
  MAP = 'MAP',
  RADAR = 'RADAR'
}

export enum TimeOfDay {
  DAWN = 'DAWN',
  DAY = 'DAY',
  DUSK = 'DUSK',
  NIGHT = 'NIGHT'
}

export enum Season {
  SPRING = 'SPRING',
  SUMMER = 'SUMMER',
  AUTUMN = 'AUTUMN',
  WINTER = 'WINTER'
}

export type BiomeType = 
  | 'GRASSLAND' | 'FOREST' | 'DESERT' | 'WATER' | 'CAVE' | 'TOWN' | 'CITY' 
  | 'JUNGLE' | 'SNOWY_MOUNTAIN' | 'VOLCANO' | 'SWAMP' | 'SKY' | 'GRAVEYARD' 
  | 'INDUSTRIAL' | 'BEACH' | 'CORAL_REEF' | 'DEEP_SEA' | 'FLOWER_FIELD' 
  | 'BAMBOO_GROVE' | 'WASTELAND' | 'SAVANNA' | 'GLACIER' | 'CRYSTAL_CAVE' 
  | 'METEOR_CRATER' | 'ANCIENT_RUINS' | 'MAGICAL_LAKE' | 'DRAGON_NEST' 
  | 'RIFT_ZONE' | 'MUSHROOM_FOREST' | 'STORM_PEAK' | 'INTERIOR' | 'GYM' | 'SECRET_GROVE';

export enum TileType {
  GRASS = 0, PATH = 1, WATER = 2, WALL = 3, DOOR = 4, FLOOR = 5, OBJECT = 6, NPC = 7, SECRET_PATH = 8, SAND = 9, CLIFF = 10
}

export interface Stats {
  hp: number; attack: number; defense: number; spAttack: number; spDefense: number; speed: number;
}

export type StatKey = 'attack' | 'defense' | 'spAttack' | 'spDefense' | 'speed';
export type StatusCondition = 'NONE' | 'BURN' | 'PARALYSIS' | 'POISON' | 'SLEEP' | 'FREEZE';

export interface Move {
  name: string; power: number; accuracy: number; type: string; pp: number; maxPp: number; category: 'physical' | 'special' | 'status';
  effect?: { chance: number; status?: StatusCondition; stats?: Partial<Record<StatKey, number>>; target: 'self' | 'opponent'; };
}

export interface Pokemon {
  id: number; name: string; types: string[]; level: number; exp: number; nextLevelExp: number; hp: number; maxHp: number; status: StatusCondition;
  sleepTurns?: number; stats: Stats; baseStats: Stats; ivs: Stats; evs: Stats; statStages: Record<StatKey, number>;
  moves: Move[]; learnedMovePool: Move[]; sprites: { front: string; back: string; artwork: string; }; cries?: { latest: string; legacy: string; };
  height: number;
}

export interface OverworldEntity {
    instanceId: string;
    pokemon: Pokemon;
    position: { x: number; z: number };
    targetPosition: { x: number; z: number };
    speed: number;
    state: 'IDLE' | 'WALK' | 'CHASE' | 'FLEE';
}

export interface TrainerAppearance {
  base: 'boy' | 'girl' | 'ace'; color: string; headImage?: string; hair?: string; accessory?: 'none' | 'hat' | 'headphones' | 'bandana';
}

export interface Player {
  name: string;
  appearance: TrainerAppearance;
  party: Pokemon[];
  inventory: Record<string, number>;
  materials: Record<string, number>;
  tms: string[];
  defeatedLords: string[];
  currentRegion: string;
  routeX: number;
  routeY: number;
  visitedRoutes: string[];
  // Updated collectedLoots to track respawn logic
  collectedLoots: { id: string; routeKey: string; x: number; y: number; collectedAt: number; respawnTime: number }[];
  defeatedTrainers: string[];
  position: { x: number; y: number; direction: string; isInterior: boolean };
  pokedex: number[];
  money: number;
  isUnderground: boolean; // New field to track if player is in a cave
}

export enum NPCType { VILLAGER = 'VILLAGER', MERCHANT = 'MERCHANT', HEALER = 'HEALER', TRAINER = 'TRAINER' }

export interface NPC {
  id: string; name: string; type: NPCType; appearance: TrainerAppearance; party: Pokemon[]; dialogue: string[]; moneyReward?: number;
}

export interface Item { id: string; name: string; description: string; category: 'medicine' | 'pokeball' | 'battle' | 'misc' | 'material' | 'hold'; price: number; }

export const ITEMS: Record<string, Item> = {
  // --- POKÉBALLS ---
  'pokeball': { id: 'pokeball', name: 'Poké Ball', description: 'Alapvető eszköz vad Pokémonok elfogására.', category: 'pokeball', price: 200 },
  'great-ball': { id: 'great-ball', name: 'Great Ball', description: 'Nagyobb esélyt ad az elfogásra, mint a Poké Ball.', category: 'pokeball', price: 600 },
  'ultra-ball': { id: 'ultra-ball', name: 'Ultra Ball', description: 'Kiváló teljesítményű labda, magas elfogási aránnyal.', category: 'pokeball', price: 1200 },
  'master-ball': { id: 'master-ball', name: 'Master Ball', description: 'A végső labda. Bármilyen Pokémont garantáltan elfog.', category: 'pokeball', price: 0 },
  'net-ball': { id: 'net-ball', name: 'Net Ball', description: 'Különösen hatékony Víz és Bogár típusú Pokémonok ellen.', category: 'pokeball', price: 1000 },
  'dive-ball': { id: 'dive-ball', name: 'Dive Ball', description: 'Hatékonyabb a víz alatt vagy víz felszínén élő Pokémonoknál.', category: 'pokeball', price: 1000 },
  'dusk-ball': { id: 'dusk-ball', name: 'Dusk Ball', description: 'Éjszaka vagy barlangokban sokkal hatékonyabb.', category: 'pokeball', price: 1000 },
  'timer-ball': { id: 'timer-ball', name: 'Timer Ball', description: 'Minél tovább tart a harc, annál hatékonyabb.', category: 'pokeball', price: 1000 },
  'quick-ball': { id: 'quick-ball', name: 'Quick Ball', description: 'Ha a harc elején használod, nagyon sikeres.', category: 'pokeball', price: 1000 },
  'luxury-ball': { id: 'luxury-ball', name: 'Luxury Ball', description: 'Az elfogott Pokémon gyorsabban barátkozik meg veled.', category: 'pokeball', price: 3000 },

  // --- MEDICINE ---
  'potion': { id: 'potion', name: 'Potion', description: 'Helyreállít 20 HP-t egy Pokémonnak.', category: 'medicine', price: 300 },
  'super-potion': { id: 'super-potion', name: 'Super Potion', description: 'Helyreállít 60 HP-t egy Pokémonnak.', category: 'medicine', price: 700 },
  'hyper-potion': { id: 'hyper-potion', name: 'Hyper Potion', description: 'Helyreállít 120 HP-t egy Pokémonnak.', category: 'medicine', price: 1200 },
  'max-potion': { id: 'max-potion', name: 'Max Potion', description: 'Teljesen helyreállítja egy Pokémon HP-ját.', category: 'medicine', price: 2500 },
  'full-restore': { id: 'full-restore', name: 'Full Restore', description: 'Teljes HP és minden státuszhiba gyógyítása.', category: 'medicine', price: 3000 },
  'antidote': { id: 'antidote', name: 'Antidote', description: 'Kigyógyítja a Pokémont a mérgezésből.', category: 'medicine', price: 100 },
  'paralyze-heal': { id: 'paralyze-heal', name: 'Paralyze Heal', description: 'Megszünteti a bénulást.', category: 'medicine', price: 200 },
  'burn-heal': { id: 'burn-heal', name: 'Burn Heal', description: 'Meggyógyítja az égési sérüléseket.', category: 'medicine', price: 250 },
  'ice-heal': { id: 'ice-heal', name: 'Ice Heal', description: 'Felolvasztja a fagyott Pokémont.', category: 'medicine', price: 250 },
  'awakening': { id: 'awakening', name: 'Awakening', description: 'Felébreszti az alvó Pokémont.', category: 'medicine', price: 250 },
  'full-heal': { id: 'full-heal', name: 'Full Heal', description: 'Bármilyen státuszproblémát orvosol.', category: 'medicine', price: 600 },
  'revive': { id: 'revive', name: 'Revive', description: 'Feléleszt egy elájult Pokémont fél HP-val.', category: 'medicine', price: 1500 },
  'max-revive': { id: 'max-revive', name: 'Max Revive', description: 'Feléleszt egy elájult Pokémont teljes HP-val.', category: 'medicine', price: 4000 },
  'ether': { id: 'ether', name: 'Ether', description: 'Visszatölt 10 PP-t egy kiválasztott támadáshoz.', category: 'medicine', price: 1200 },
  'max-ether': { id: 'max-ether', name: 'Max Ether', description: 'Teljesen visszatölti egy támadás PP-jét.', category: 'medicine', price: 2000 },
  'elixir': { id: 'elixir', name: 'Elixir', description: 'Visszatölt 10 PP-t az összes támadáshoz.', category: 'medicine', price: 3000 },

  // --- BATTLE ITEMS ---
  'x-attack': { id: 'x-attack', name: 'X Attack', description: 'Növeli az Attack statot a harc idejére.', category: 'battle', price: 500 },
  'x-defense': { id: 'x-defense', name: 'X Defense', description: 'Növeli a Defense statot a harc idejére.', category: 'battle', price: 500 },
  'x-speed': { id: 'x-speed', name: 'X Speed', description: 'Növeli a Speed statot a harc idejére.', category: 'battle', price: 350 },
  'x-sp-atk': { id: 'x-sp-atk', name: 'X Sp. Atk', description: 'Növeli a Special Attack statot.', category: 'battle', price: 500 },
  'dire-hit': { id: 'dire-hit', name: 'Dire Hit', description: 'Növeli a kritikus találat esélyét.', category: 'battle', price: 650 },
  'guard-spec': { id: 'guard-spec', name: 'Guard Spec.', description: 'Megvédi a csapatot a stat csökkenéstől.', category: 'battle', price: 700 },

  // --- VITAMINS / EVOLUTION ---
  'rare-candy': { id: 'rare-candy', name: 'Rare Candy', description: 'Azonnal megnöveli a Pokémon szintjét 1-gyel.', category: 'misc', price: 10000 },
  'pp-up': { id: 'pp-up', name: 'PP Up', description: 'Növeli egy támadás maximális PP-jét.', category: 'misc', price: 10000 },
  'hp-up': { id: 'hp-up', name: 'HP Up', description: 'Növeli a Pokémon HP EV-jét.', category: 'misc', price: 9800 },
  'protein': { id: 'protein', name: 'Protein', description: 'Növeli a Pokémon Attack EV-jét.', category: 'misc', price: 9800 },
  'iron': { id: 'iron', name: 'Iron', description: 'Növeli a Pokémon Defense EV-jét.', category: 'misc', price: 9800 },
  'calcium': { id: 'calcium', name: 'Calcium', description: 'Növeli a Pokémon Sp. Atk EV-jét.', category: 'misc', price: 9800 },
  'zinc': { id: 'zinc', name: 'Zinc', description: 'Növeli a Pokémon Sp. Def EV-jét.', category: 'misc', price: 9800 },
  'carbos': { id: 'carbos', name: 'Carbos', description: 'Növeli a Pokémon Speed EV-jét.', category: 'misc', price: 9800 },
  'bottle-cap': { id: 'bottle-cap', name: 'Bottle Cap', description: 'Ezüst kupak. Maximalizál egy véletlenszerű IV-t.', category: 'misc', price: 20000 },
  'gold-bottle-cap': { id: 'gold-bottle-cap', name: 'Gold Bottle Cap', description: 'Arany kupak. Maximalizálja az összes IV-t!', category: 'misc', price: 50000 },
  
  'fire-stone': { id: 'fire-stone', name: 'Fire Stone', description: 'Egyes Tűz típusú Pokémonok fejlesztésére.', category: 'material', price: 2100 },
  'water-stone': { id: 'water-stone', name: 'Water Stone', description: 'Egyes Víz típusú Pokémonok fejlesztésére.', category: 'material', price: 2100 },
  'thunder-stone': { id: 'thunder-stone', name: 'Thunder Stone', description: 'Egyes Elektromos típusú Pokémonok fejlesztésére.', category: 'material', price: 2100 },
  'leaf-stone': { id: 'leaf-stone', name: 'Leaf Stone', description: 'Egyes Fű típusú Pokémonok fejlesztésére.', category: 'material', price: 2100 },
  'moon-stone': { id: 'moon-stone', name: 'Moon Stone', description: 'Titokzatos kő, mely egyes Pokémonokat fejleszt.', category: 'material', price: 10000 }, // Ritkább
  'sun-stone': { id: 'sun-stone', name: 'Sun Stone', description: 'Napfényben izzó kő fejlesztéshez.', category: 'material', price: 2100 },
  'dusk-stone': { id: 'dusk-stone', name: 'Dusk Stone', description: 'Sötét energiát sugárzó kő fejlesztéshez.', category: 'material', price: 3000 },
  'dawn-stone': { id: 'dawn-stone', name: 'Dawn Stone', description: 'Hajnali fényben csillogó kő fejlesztéshez.', category: 'material', price: 3000 },
  'shiny-stone': { id: 'shiny-stone', name: 'Shiny Stone', description: 'Ragyogó kő fejlesztéshez.', category: 'material', price: 3000 },
  'ice-stone': { id: 'ice-stone', name: 'Ice Stone', description: 'Fagyos kő fejlesztéshez.', category: 'material', price: 3000 },

  // --- VALUABLES & MISC ---
  'nugget': { id: 'nugget', name: 'Nugget', description: 'Tiszta aranyrög. Magas áron eladható.', category: 'misc', price: 5000 },
  'big-nugget': { id: 'big-nugget', name: 'Big Nugget', description: 'Hatalmas aranyrög. Rendkívül értékes.', category: 'misc', price: 20000 },
  'stardust': { id: 'stardust', name: 'Stardust', description: 'Gyönyörű vörös homok. Eladható.', category: 'misc', price: 1500 },
  'star-piece': { id: 'star-piece', name: 'Star Piece', description: 'Egy ragyogó drágakő szilánkja. Magas áron eladható.', category: 'misc', price: 6000 },
  'pearl': { id: 'pearl', name: 'Pearl', description: 'Egy szép gyöngy. Eladható.', category: 'misc', price: 1000 },
  'big-pearl': { id: 'big-pearl', name: 'Big Pearl', description: 'Egy hatalmas gyöngy. Nagyon értékes.', category: 'misc', price: 4000 },
  'repel': { id: 'repel', name: 'Repel', description: '100 lépésig távol tartja a gyenge vad Pokémonokat.', category: 'misc', price: 400 },
  'super-repel': { id: 'super-repel', name: 'Super Repel', description: '200 lépésig távol tartja a gyenge vad Pokémonokat.', category: 'misc', price: 700 },
  'max-repel': { id: 'max-repel', name: 'Max Repel', description: '250 lépésig távol tartja a gyenge vad Pokémonokat.', category: 'misc', price: 900 },
  'escape-rope': { id: 'escape-rope', name: 'Escape Rope', description: 'Azonnali kijutás barlangokból vagy dungeonokból.', category: 'misc', price: 550 },
  'heart-scale': { id: 'heart-scale', name: 'Heart Scale', description: 'Egyes gyűjtők keresik ezt a ritka pikkelyt.', category: 'misc', price: 500 },

  // --- HELD ITEMS (Flavor only mostly) ---
  'leftovers': { id: 'leftovers', name: 'Leftovers', description: 'A Pokémon minden körben gyógyul egy kicsit.', category: 'hold', price: 4000 },
  'choice-band': { id: 'choice-band', name: 'Choice Band', description: 'Növeli az Attack-ot, de csak egy lépés használható.', category: 'hold', price: 4000 },
  'life-orb': { id: 'life-orb', name: 'Life Orb', description: 'Növeli a sebzést, de minden támadás HP-ba kerül.', category: 'hold', price: 4000 },
  'rocky-helmet': { id: 'rocky-helmet', name: 'Rocky Helmet', description: 'Sebzi a támadót, ha fizikai kontaktus történik.', category: 'hold', price: 4000 },
  'soothe-bell': { id: 'soothe-bell', name: 'Soothe Bell', description: 'A viselője gyorsabban megbarátkozik meg veled.', category: 'hold', price: 1000 },
};

// Updated Loot pools with new items
export const LOOT_TABLES: Record<string, string[]> = {
  // Generic pools based on level/distance
  COMMON: ['pokeball', 'potion', 'antidote', 'paralyze-heal', 'repel', 'escape-rope', 'fresh-water'],
  UNCOMMON: ['great-ball', 'super-potion', 'revive', 'super-repel', 'full-heal', 'ether', 'guard-spec', 'dire-hit'],
  RARE: ['ultra-ball', 'hyper-potion', 'max-repel', 'max-ether', 'nugget', 'star-piece', 'rare-candy', 'pp-up', 'full-restore', 'bottle-cap'],
  LEGENDARY: ['master-ball', 'max-revive', 'big-nugget', 'elixir', 'sacred-ash', 'leftovers', 'life-orb', 'gold-bottle-cap'],

  // Specific Biome Overrides
  CITY: ['potion', 'super-potion', 'pokeball', 'great-ball', 'x-speed', 'x-attack'],
  TOWN: ['potion', 'pokeball', 'antidote', 'paralyze-heal'],
  CAVE: ['escape-rope', 'super-repel', 'dusk-ball', 'moon-stone', 'stardust', 'star-piece', 'iron'],
  FOREST: ['antidote', 'paralyze-heal', 'net-ball', 'leaf-stone', 'big-mushroom', 'tiny-mushroom'],
  WATER: ['net-ball', 'dive-ball', 'water-stone', 'pearl', 'big-pearl', 'scale', 'heart-scale'],
  BEACH: ['pearl', 'stardust', 'fresh-water', 'soda-pop', 'pokeball'],
  DESERT: ['stardust', 'soft-sand', 'sun-stone', 'fire-stone', 'calcium'],
  VOLCANO: ['fire-stone', 'charcoal', 'full-heal', 'burn-heal', 'nugget'],
  SNOWY_MOUNTAIN: ['ice-heal', 'ice-stone', 'zinc', 'revive'],
  INDUSTRIAL: ['magnet', 'thunder-stone', 'up-grade', 'iron', 'x-defense'],
  GRAVEYARD: ['spell-tag', 'dusk-stone', 'cleanse-tag', 'revive'],
  RIFT_ZONE: ['dawn-stone', 'shiny-stone', 'dusk-stone', 'max-revive', 'full-restore', 'ultra-ball', 'bottle-cap'],
  ANCIENT_RUINS: ['nugget', 'rare-candy', 'old-amber', 'helix-fossil', 'dome-fossil', 'gold-bottle-cap'],
  MAGICAL_LAKE: ['moon-stone', 'mystic-water', 'full-heal', 'max-ether'],
};

export interface SpawnTable { common: number[]; uncommon: number[]; rare: number[]; legendary: number[]; }

// FULL 1025 POKEMON DISTRIBUTED ACROSS BIOMES
export const SPAWN_RATES: Record<string, SpawnTable> = {
  // 1. BASIC STARTING AREAS
  GRASSLAND: { 
    common: [16, 19, 10, 13, 161, 261, 263, 396, 399, 504, 506, 659, 661, 731, 819, 821, 915], // Rodents, Birds, Basics
    uncommon: [29, 32, 43, 69, 128, 209, 210, 403, 404, 405, 417, 507, 508, 531, 663, 732, 733, 916, 921], // 2nd stage, distinct types
    rare: [1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912], // All Starters (Rare)
    legendary: [144, 145, 146, 243, 244, 245, 480, 481, 482, 638, 639, 640] // Minor Trios roaming
  },
  TOWN: { 
    common: [52, 58, 133, 209, 300, 431, 506, 531, 835, 924, 926], // Pets: Meowth, Growlithe, Eevee, etc
    uncommon: [53, 59, 134, 135, 136, 196, 197, 301, 432, 470, 471, 700, 925, 927], // Eeveelutions, evolved pets
    rare: [242, 468, 175, 176, 113, 137], // Blissey, Togetic, Porygon
    legendary: [] // No legends in towns
  },
  CITY: {
    common: [52, 88, 109, 137, 209, 352, 431, 506, 509, 572, 702, 931], // Urban dwellers
    uncommon: [63, 64, 65, 122, 210, 479, 573, 676, 744, 939, 942], // Rotom, Mr Mime, Furfrou
    rare: [132, 137, 233, 474, 801, 854, 855], // Porygon, Ditto, Magearna
    legendary: [150, 151, 801] // Mewtwo, Mew, Magearna
  },

  // 2. NATURE & WILDERNESS
  FOREST: {
    common: [10, 13, 43, 46, 48, 163, 165, 167, 265, 273, 285, 290, 401, 412, 540, 543, 664, 736, 824, 917, 919], // Bugs, Grass
    uncommon: [11, 14, 44, 47, 49, 164, 166, 168, 214, 266, 274, 286, 402, 413, 541, 544, 665, 666, 737, 738, 825, 826, 918],
    rare: [15, 123, 212, 414, 542, 545, 652, 666, 709, 764, 827, 920], // Scyther, Heracross, Pinsir
    legendary: [251, 492, 494, 648, 772, 893] // Celebi, Shaymin, Zarude
  },
  JUNGLE: {
    common: [23, 29, 69, 190, 193, 287, 311, 312, 399, 451, 511, 541, 731, 734, 765, 766, 946],
    uncommon: [24, 30, 70, 191, 194, 288, 289, 452, 512, 513, 514, 732, 735, 810, 811, 812],
    rare: [3, 154, 254, 272, 392, 455, 497, 516, 652, 724, 812, 908], // Grass Starter Final Evos
    legendary: [151, 1005, 1006, 1018] // Mew, Roaring Moon
  },
  SWAMP: {
    common: [43, 60, 69, 88, 194, 270, 316, 339, 451, 453, 535, 618, 688, 690, 751, 833, 980], // Poison, Water/Ground
    uncommon: [44, 45, 61, 62, 70, 89, 195, 271, 317, 340, 452, 454, 536, 537, 619, 689, 691, 752, 980],
    rare: [9, 160, 260, 395, 503, 658, 730, 818, 911, 914, 991, 1009], // Water Starter Final Evos (Swampert etc)
    legendary: [480, 641, 642, 645, 893] // Lake Guardians
  },
  
  // 3. AQUATIC
  WATER: {
    common: [72, 118, 129, 170, 223, 278, 318, 339, 366, 370, 418, 456, 535, 550, 592, 692, 746, 771, 833, 846, 977], // Fish
    uncommon: [73, 119, 130, 171, 224, 279, 319, 340, 367, 372, 419, 457, 536, 550, 593, 693, 747, 834, 847, 963],
    rare: [9, 160, 260, 395, 503, 658, 730, 818, 914, 131, 134, 382, 489, 490, 964, 978], // Gyarados, Lapras, Milotic
    legendary: [245, 382, 484, 490] // Suicune, Kyogre, Palkia, Manaphy
  },
  BEACH: {
    common: [79, 90, 98, 222, 278, 341, 418, 456, 564, 592, 686, 692, 751, 767, 771, 871, 960], // Crabs, Shells
    uncommon: [80, 91, 99, 222, 279, 342, 419, 457, 565, 593, 687, 693, 752, 768, 834, 872, 961],
    rare: [131, 199, 440, 976, 977], // Slowking, Kingler
    legendary: [144, 249, 1015] // Lugia
  },
  CORAL_REEF: {
    common: [222, 366, 370, 456, 594, 746, 747, 748, 779, 871, 872, 963], // Corsola, Luvdisc, Bruxish
    uncommon: [367, 368, 372, 457, 594, 747, 748, 834, 846, 847, 964],
    rare: [116, 117, 369, 489, 788, 978], // Kingdra, Gorebyss
    legendary: [382, 490, 788] // Tapu Fini
  },
  DEEP_SEA: {
    common: [170, 320, 366, 369, 564, 690, 746, 846, 904], // Wailmer, Chinchou
    uncommon: [171, 321, 367, 368, 565, 691, 693, 847, 976], // Wailord
    rare: [130, 369, 382, 490, 977, 978], // Relicanth
    legendary: [382, 249, 1015] // Kyogre, Lugia
  },

  // 4. ARID & HOT
  DESERT: {
    common: [27, 50, 104, 328, 343, 443, 449, 551, 554, 696, 749, 843, 942, 948, 953], // Sandshrew, Trapinch, Cacnea
    uncommon: [28, 51, 105, 329, 330, 344, 444, 450, 552, 555, 697, 750, 844, 943, 949, 954],
    rare: [248, 330, 445, 472, 553, 637, 949, 990, 992], // Flygon, Tyranitar
    legendary: [377, 378, 379, 383, 1014] // Regis, Groudon, Okidogi
  },
  SAVANNA: {
    common: [19, 29, 58, 77, 128, 231, 235, 309, 322, 403, 449, 506, 522, 667, 734, 879, 921], // Ponyta, Girafarig
    uncommon: [20, 30, 59, 78, 128, 232, 235, 310, 323, 404, 450, 507, 508, 523, 668, 735, 879, 922],
    rare: [115, 235, 323, 497, 508, 668, 981], // Kangaskhan, Tauros
    legendary: [243, 244, 245, 638, 639, 640] // Legendary Beasts & Swords
  },
  WASTELAND: {
    common: [19, 21, 88, 104, 109, 228, 304, 343, 449, 557, 559, 568, 629, 757, 843, 940, 946],
    uncommon: [20, 22, 89, 105, 110, 229, 305, 344, 450, 558, 560, 569, 630, 758, 844, 941, 947],
    rare: [205, 227, 248, 445, 450, 472, 630, 965, 966], // Skarmory, Steelix
    legendary: [377, 378, 379, 793, 794, 1002] // Ultra Beasts
  },
  VOLCANO: {
    common: [4, 37, 58, 77, 126, 218, 240, 322, 324, 390, 467, 498, 631, 653, 661, 741, 813, 838, 850, 909, 935], // Fire starters, Slugma
    uncommon: [5, 38, 59, 78, 126, 219, 323, 324, 391, 499, 631, 654, 662, 741, 814, 839, 851, 910, 936],
    rare: [6, 157, 257, 392, 500, 655, 727, 815, 911, 467, 485, 637, 1004], // Charizard etc.
    legendary: [146, 244, 250, 383, 485, 721, 1004] // Moltres, Entei, Ho-Oh, Groudon, Heatran, Volcanion, Chi-Yu
  },

  // 5. COLD ENVIRONMENTS
  SNOWY_MOUNTAIN: {
    common: [86, 220, 225, 238, 361, 459, 582, 613, 712, 872, 875, 974], // Seel, Swinub, Snover
    uncommon: [87, 221, 226, 238, 362, 460, 583, 614, 713, 873, 975],
    rare: [124, 131, 144, 471, 473, 478, 584, 996, 997, 998], // Jynx, Lapras, Glaceon
    legendary: [144, 245, 378, 482, 646, 896] // Articuno, Regice, Kyurem
  },
  GLACIER: {
    common: [220, 225, 361, 363, 364, 471, 582, 615, 698, 712, 875, 974],
    uncommon: [221, 362, 365, 473, 583, 615, 699, 713, 875, 975],
    rare: [131, 460, 461, 473, 584, 713, 873, 975],
    legendary: [144, 378, 482, 646, 896, 1002] // Chien-Pao
  },

  // 6. UNDERGROUND & ROCKY
  CAVE: {
    common: [41, 50, 74, 95, 104, 293, 304, 524, 529, 610, 703, 739, 878, 932], // Zubat, Geodude, Aron
    uncommon: [42, 51, 75, 95, 105, 294, 305, 525, 530, 611, 703, 740, 879, 933],
    rare: [169, 208, 248, 295, 306, 445, 464, 526, 530, 612, 714, 715, 934], // Steelix, Tyranitar
    legendary: [150, 377, 378, 379, 483, 484, 485, 487, 638, 639, 640, 719] // Mewtwo, Regis, Diancie
  },
  CRYSTAL_CAVE: {
    common: [27, 35, 120, 299, 302, 433, 524, 696, 703, 719, 774, 874, 930, 932, 955, 969], // Sableye, Carbink, Glimmet
    uncommon: [28, 36, 121, 303, 433, 525, 697, 703, 719, 774, 874, 933, 956, 970],
    rare: [208, 248, 295, 302, 476, 526, 703, 719, 885, 886, 887, 1000], // Garchomp line, Glimmora
    legendary: [483, 719, 800, 890, 1024] // Dialga, Diancie, Necrozma, Eternatus, Terapagos
  },
  
  // 7. MYSTICAL
  FLOWER_FIELD: {
    common: [1, 39, 43, 152, 179, 187, 252, 315, 387, 406, 415, 420, 495, 546, 548, 650, 669, 674, 722, 742, 764, 810, 829, 906, 928],
    uncommon: [2, 40, 44, 153, 180, 188, 253, 315, 388, 407, 416, 421, 496, 547, 549, 651, 670, 675, 723, 743, 764, 811, 830, 907, 929],
    rare: [3, 45, 154, 182, 189, 254, 282, 389, 407, 417, 468, 492, 497, 652, 671, 724, 812, 908, 1011], // Florges, Shaymin
    legendary: [251, 492, 648, 716, 1025] // Celebi, Shaymin, Meloetta, Xerneas
  },
  MUSHROOM_FOREST: {
    common: [46, 285, 590, 755, 761, 859, 944], // Paras, Shroomish, Foongus, Morelull, Impidimp
    uncommon: [47, 286, 591, 756, 762, 860, 945],
    rare: [47, 286, 591, 756, 763, 861, 985], // Breloom, Amoonguss, Shiinotic, Grimmsnarl
    legendary: [251, 717, 985, 1025] // Scream Tail
  },
  MAGICAL_LAKE: {
    common: [54, 118, 129, 147, 175, 183, 280, 350, 422, 592, 692, 728, 730, 816, 912],
    uncommon: [55, 119, 130, 148, 176, 184, 281, 350, 423, 593, 693, 729, 817, 913],
    rare: [131, 134, 149, 245, 282, 350, 480, 481, 482, 647, 648, 914], // Dragonair, Milotic
    legendary: [480, 481, 482, 647, 648, 1016] // Lake Trio, Keldeo, Meloetta
  },
  SECRET_GROVE: {
    common: [1, 4, 7, 25, 133, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912], // ALL STARTERS
    uncommon: [2, 5, 8, 26, 134, 135, 136, 153, 156, 159, 253, 256, 259, 388, 391, 394, 496, 499, 502, 651, 654, 657, 723, 726, 729, 811, 814, 817, 907, 910, 913],
    rare: [3, 6, 9, 154, 157, 160, 254, 257, 260, 389, 392, 395, 497, 500, 503, 652, 655, 658, 724, 727, 730, 812, 815, 818, 908, 911, 914, 802, 807, 893], // Mythicals
    legendary: [151, 251, 385, 492, 494, 647, 648, 719, 801, 802, 807, 893, 1025] // Mew, Celebi, Jirachi, etc.
  },

  // 8. RUGGED & INDUSTRIAL
  INDUSTRIAL: {
    common: [81, 88, 100, 109, 137, 209, 299, 316, 436, 462, 506, 559, 599, 632, 702, 777, 816, 856, 965], // Magnemite, Grimer, Porygon
    uncommon: [82, 89, 101, 110, 233, 300, 317, 437, 462, 507, 560, 600, 777, 817, 857, 966],
    rare: [462, 466, 474, 479, 601, 801, 891, 892, 966, 979], // Magnezone, Electivire
    legendary: [150, 377, 378, 379, 649, 801, 888, 894, 895] // Genesect, Magearna, Regieleki
  },
  STORM_PEAK: {
    common: [25, 81, 100, 125, 145, 179, 239, 309, 403, 417, 466, 522, 587, 602, 642, 694, 777, 835, 938, 940], // Electric/Flying
    uncommon: [26, 82, 101, 125, 180, 239, 310, 404, 417, 466, 523, 587, 603, 642, 695, 738, 836, 939, 941],
    rare: [145, 181, 462, 466, 604, 642, 738, 785, 894, 941, 1001], // Zapdos, Electivire
    legendary: [145, 243, 642, 785, 894, 1001] // Zapdos, Raikou, Thundurus, Tapu Koko, Regieleki, Miraidon
  },
  METEOR_CRATER: {
    common: [35, 37, 173, 204, 304, 337, 338, 436, 524, 557, 605, 606, 703, 774, 955, 969], // Clefairy, Solrock, Lunatone
    uncommon: [36, 38, 174, 205, 305, 337, 338, 437, 525, 558, 606, 703, 774, 956, 970],
    rare: [36, 464, 476, 526, 606, 774, 890, 1020, 1021, 1022, 1023], // Metagross, Minior, Paradoxes
    legendary: [385, 386, 483, 484, 487, 791, 792, 800, 890, 1024] // Deoxys, Jirachi, Solgaleo, Lunala
  },
  ANCIENT_RUINS: {
    common: [201, 203, 343, 360, 436, 449, 561, 562, 607, 622, 679, 703, 862, 865, 874, 932, 984], // Unown, Sigilyph, Yamask
    uncommon: [202, 344, 360, 437, 450, 563, 608, 623, 680, 703, 863, 866, 874, 933, 984],
    rare: [138, 140, 142, 345, 347, 374, 375, 376, 408, 410, 566, 696, 698, 808, 809, 984, 986, 987, 988, 989], // Fossils
    legendary: [377, 378, 379, 486, 494, 649, 785, 786, 787, 788, 800, 1001, 1002, 1003, 1004] // Regis, Tapus, Ruinous Quartet
  },
  GRAVEYARD: {
    common: [92, 104, 200, 302, 353, 355, 425, 429, 442, 562, 607, 708, 769, 778, 854, 946, 971], // Gastly, Cubone, Misdreavus
    uncommon: [93, 105, 302, 354, 356, 426, 429, 442, 563, 608, 709, 770, 778, 855, 947, 972],
    rare: [94, 429, 442, 477, 478, 563, 609, 709, 778, 802, 897, 979, 983, 1004], // Gengar, Spiritomb, Mimikyu
    legendary: [487, 491, 717, 792, 802, 892, 897, 898, 1004] // Giratina, Darkrai, Yveltal, Marshadow
  },

  // 9. HIGH ALTITUDE & SPECIAL
  SKY: {
    common: [12, 16, 17, 21, 41, 83, 84, 142, 163, 165, 169, 176, 187, 193, 227, 276, 278, 333, 357, 396, 397, 415, 425, 468, 519, 520, 527, 561, 580, 627, 661, 714, 731, 738, 744, 821, 822, 931, 940, 962, 973], // All flyers
    uncommon: [18, 22, 42, 85, 142, 164, 166, 169, 178, 188, 193, 227, 277, 279, 334, 357, 397, 398, 416, 426, 469, 520, 521, 528, 561, 581, 628, 662, 715, 732, 738, 745, 822, 823, 931, 941, 962, 973],
    rare: [142, 149, 249, 334, 373, 384, 398, 468, 469, 479, 641, 642, 645, 715, 738, 745, 931, 941, 962],
    legendary: [144, 145, 146, 249, 250, 380, 381, 384, 641, 642, 645, 717, 792, 1001] // Birds, Rayquaza, Yveltal
  },
  DRAGON_NEST: {
    common: [147, 333, 371, 443, 610, 633, 696, 704, 780, 782, 884, 885, 996], // Dratini, Bagon, Gible
    uncommon: [148, 334, 372, 444, 611, 634, 697, 705, 781, 783, 884, 886, 997],
    rare: [6, 149, 230, 330, 334, 373, 445, 612, 635, 706, 784, 887, 998], // Dragonite, Salamence
    legendary: [380, 381, 384, 483, 484, 487, 643, 644, 646, 718, 800, 890, 895, 1000, 1007, 1008] // All Dragon Legends
  },
  RIFT_ZONE: {
    common: [63, 64, 65, 132, 137, 201, 202, 280, 281, 282, 337, 338, 343, 344, 436, 437, 449, 450, 474, 479, 562, 563, 605, 606, 622, 623, 703, 746, 757, 758, 774, 789, 790, 800, 893, 935, 936, 937],
    uncommon: [791, 792, 803, 804, 805, 806, 984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995], // Ultra Beasts & Paradox
    rare: [150, 151, 386, 483, 484, 487, 491, 493, 646, 649, 718, 719, 789, 790, 791, 792, 800, 890, 891, 892, 898, 1024], // Heavy Legends
    legendary: [1007, 1008, 1009, 1010, 1011, 1012, 1013, 1014, 1015, 1016, 1017, 1018, 1019, 1020, 1021, 1022, 1023, 1024, 1025] // Koraidon/Miraidon & Terapagos
  },
  BAMBOO_GROVE: {
    common: [273, 274, 315, 325, 327, 401, 402, 447, 448, 511, 512, 619, 674, 675, 759, 760], // Seedot, Spinda, Pancham
    uncommon: [275, 402, 448, 512, 620, 675, 760],
    rare: [143, 275, 286, 461, 475, 675, 760, 763, 798, 892, 983, 1019], // Snorlax, Kartana
    legendary: [250, 251, 640, 798, 891, 892, 1019] // Kartana, Urshifu
  }
};

export interface BiomeConfig {
  color: string;
  density: number; // Percent chance 0-100
  spriteType?: string;
}

// Adjusted densities for better 3D layout (less clutter)
export const BIOMES: Record<BiomeType, BiomeConfig> = {
  TOWN: { color: '#4ade80', density: 10, spriteType: 'house' },
  CITY: { color: '#94a3b8', density: 15, spriteType: 'building' },
  GRASSLAND: { color: '#4ade80', density: 8, spriteType: 'tree' },
  FOREST: { color: '#166534', density: 12, spriteType: 'tree' }, 
  DESERT: { color: '#d97706', density: 5, spriteType: 'cactus' },
  WATER: { color: '#3b82f6', density: 1, spriteType: 'water' }, 
  CAVE: { color: '#475569', density: 15, spriteType: 'rock' },
  JUNGLE: { color: '#15803d', density: 12, spriteType: 'tree' }, // Reduced from 35 to 12
  SNOWY_MOUNTAIN: { color: '#e2e8f0', density: 12, spriteType: 'snow_peak' },
  VOLCANO: { color: '#991b1b', density: 10, spriteType: 'rock' },
  SWAMP: { color: '#3f6212', density: 20, spriteType: 'tree' },
  SKY: { color: '#bae6fd', density: 2, spriteType: 'cloud' },
  GRAVEYARD: { color: '#1e293b', density: 15, spriteType: 'grave' },
  INDUSTRIAL: { color: '#64748b', density: 20, spriteType: 'building' },
  BEACH: { color: '#fde047', density: 5, spriteType: 'rock' },
  CORAL_REEF: { color: '#06b6d4', density: 15, spriteType: 'rock' },
  DEEP_SEA: { color: '#1e3a8a', density: 10, spriteType: 'rock' },
  FLOWER_FIELD: { color: '#f472b6', density: 25, spriteType: 'flower' },
  BAMBOO_GROVE: { color: '#84cc16', density: 15, spriteType: 'tree' }, // Reduced from 30 to 15
  WASTELAND: { color: '#78716c', density: 8, spriteType: 'rock' },
  SAVANNA: { color: '#facc15', density: 10, spriteType: 'tree' },
  GLACIER: { color: '#caf0f8', density: 10, spriteType: 'snow_peak' },
  CRYSTAL_CAVE: { color: '#a855f7', density: 15, spriteType: 'crystal' },
  METEOR_CRATER: { color: '#57534e', density: 8, spriteType: 'rock' },
  ANCIENT_RUINS: { color: '#f59e0b', density: 15, spriteType: 'rock' },
  MAGICAL_LAKE: { color: '#60a5fa', density: 10, spriteType: 'tree' },
  DRAGON_NEST: { color: '#b91c1c', density: 12, spriteType: 'rock' },
  RIFT_ZONE: { color: '#6366f1', density: 15, spriteType: 'crystal' },
  MUSHROOM_FOREST: { color: '#d946ef', density: 20, spriteType: 'mushroom' },
  STORM_PEAK: { color: '#334155', density: 8, spriteType: 'rock' },
  INTERIOR: { color: '#000000', density: 0 },
  GYM: { color: '#ef4444', density: 5, spriteType: 'building' },
  SECRET_GROVE: { color: '#22c55e', density: 40, spriteType: 'tree' }
};

export const REGIONS = [
  { name: 'Kanto', starters: [1, 4, 7] },
  { name: 'Johto', starters: [152, 155, 158] },
  { name: 'Hoenn', starters: [252, 255, 258] },
  { name: 'Sinnoh', starters: [387, 390, 393] },
  { name: 'Unova', starters: [495, 498, 501] },
  { name: 'Kalos', starters: [650, 653, 656] },
  { name: 'Alola', starters: [722, 725, 728] },
  { name: 'Galar', starters: [810, 813, 816] },
  { name: 'Paldea', starters: [906, 909, 912] }
];

export const TYPE_COLORS: Record<string, string> = {
  normal: '#A8A77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  fighting: '#C22E28',
  poison: '#A33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  psychic: '#F95587',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  dragon: '#6F35FC',
  dark: '#705746',
  steel: '#B7B7CE',
  fairy: '#D685AD',
  unknown: '#68A090',
  shadow: '#493963'
};
