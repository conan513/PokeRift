
export const EMOJI_MAP: Record<string, string> = {
  // Világ elemek
  'grass': '🌿',
  'tree': '🌳',
  'rock': '🪨',
  'path': '', // Üres, csak háttérszín
  'water': '🌊',
  'sand': '🏖️',
  'pokeball': '🔴',
  
  // Karakterek
  'player_boy': '👦',
  'player_girl': '👧',
  'trainer_boy': '👦',
  'trainer_girl': '👧',
  'trainer_ace': '🧑‍🎤',
  
  // UI Ikonok
  'backpack': '🎒',
  'potion': '🧪',
  'pokedex': '📖',
  'map': '🗺️',
  'radar': '📡',
  'ai': '🤖',
  'sun': '☀️',
  'moon': '🌙',
  'star': '⭐',
  'crystal': '💎',
  
  // Biome specifikus elemek
  'cactus': '🌵',
  'lava': '🔥',
  'snow_peak': '🏔️',
  'flower': '🌸',
  'mushroom': '🍄',
  'lightning': '⚡',
  'cloud': '☁️',
  'grave': '🪦',
  'building': '🏢',
  'house': '🏠',
  'fence': '🚧'
};

export async function generatePixelArt(subject: string, type: 'tile' | 'object' | 'sprite' = 'object'): Promise<string> {
  // Kompatibilitási wrapper az emojihoz
  const normalized = subject.toLowerCase();
  for (const key in EMOJI_MAP) {
    if (normalized.includes(key)) return EMOJI_MAP[key];
  }
  return '❓';
}

export const PRESET_ASSETS = {
  player_boy: 'player_boy',
  player_girl: 'player_girl',
  grass: 'grass',
  sand: 'sand',
  water: 'water',
  tree: 'tree',
  rock: 'rock',
  path: 'path',
  pokeball: 'pokeball'
};
