
import { Pokemon, Move, Stats, StatKey } from '../types';

const BASE_URL = 'https://pokeapi.co/api/v2';

const randomIV = () => Math.floor(Math.random() * 32);

// Precise stat calculation formula (Gen 3+)
export function calculateStat(base: number, iv: number, ev: number, level: number, isHp = false): number {
  if (isHp) {
    return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
  }
  // Assuming Neutral Nature (1.0) for now
  return Math.floor((Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5) * 1.0);
}

export async function getPokemonList(limit: number = 151): Promise<{name: string, url: string}[]> {
  const response = await fetch(`${BASE_URL}/pokemon?limit=${limit}`);
  const data = await response.json();
  return data.results;
}

export async function fetchPokemon(idOrName: number | string, level: number = 5, isOverworld: boolean = false): Promise<Pokemon> {
  const response = await fetch(`${BASE_URL}/pokemon/${idOrName}`);
  const data = await response.json();

  const ivs: Stats = {
    hp: randomIV(), attack: randomIV(), defense: randomIV(),
    spAttack: randomIV(), spDefense: randomIV(), speed: randomIV()
  };
  
  const evs: Stats = { hp: 0, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 };
  const baseStats: Stats = {
    hp: data.stats[0].base_stat,
    attack: data.stats[1].base_stat,
    defense: data.stats[2].base_stat,
    spAttack: data.stats[3].base_stat,
    spDefense: data.stats[4].base_stat,
    speed: data.stats[5].base_stat,
  };

  const learnedMovePool: Move[] = [];
  
  // OPTIMIZATION: Skip fetching moves for overworld spawns to prevent lag/throttling
  if (!isOverworld) {
      const movesToFetch = data.moves.slice(0, 15);
      for (const m of movesToFetch) {
        try {
          const moveRes = await fetch(m.move.url);
          const moveData = await moveRes.json();
          
          let effect: any = undefined;
          const mName = moveData.name.toLowerCase();
          if (mName.includes('growl')) effect = { chance: 1, stats: { attack: -1 }, target: 'opponent' };
          if (mName.includes('tail-whip')) effect = { chance: 1, stats: { defense: -1 }, target: 'opponent' };
          if (mName.includes('thunder-wave')) effect = { chance: 1, status: 'PARALYSIS', target: 'opponent' };
          if (mName.includes('ember')) effect = { chance: 0.1, status: 'BURN', target: 'opponent' };
          if (mName.includes('hypnosis')) effect = { chance: 1, status: 'SLEEP', target: 'opponent' };

          learnedMovePool.push({
            name: moveData.name,
            power: moveData.power || 0,
            accuracy: moveData.accuracy || 100,
            type: moveData.type.name,
            pp: moveData.pp || 20,
            maxPp: moveData.pp || 20,
            category: moveData.damage_class.name as any,
            effect
          });
        } catch (e) {
          console.warn("Could not fetch move data", e);
        }
      }
  } else {
      // Add a dummy tackle move for overworld entities so they are valid objects
      learnedMovePool.push({
          name: 'tackle',
          power: 40,
          accuracy: 100,
          type: 'normal',
          pp: 35,
          maxPp: 35,
          category: 'physical'
      });
  }

  const hp = calculateStat(baseStats.hp, ivs.hp, evs.hp, level, true);

  return {
    id: data.id,
    name: data.name,
    types: data.types.map((t: any) => t.type.name),
    level,
    exp: Math.pow(level, 3),
    nextLevelExp: Math.pow(level + 1, 3),
    hp,
    maxHp: hp,
    status: 'NONE',
    stats: {
      hp,
      attack: calculateStat(baseStats.attack, ivs.attack, evs.attack, level),
      defense: calculateStat(baseStats.defense, ivs.defense, evs.defense, level),
      spAttack: calculateStat(baseStats.spAttack, ivs.spAttack, evs.spAttack, level),
      spDefense: calculateStat(baseStats.spDefense, ivs.spDefense, evs.spDefense, level),
      speed: calculateStat(baseStats.speed, ivs.speed, evs.speed, level),
    },
    baseStats,
    ivs,
    evs,
    statStages: { attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 },
    moves: learnedMovePool.filter(m => m.power > 0 || m.effect).slice(0, 4),
    learnedMovePool: learnedMovePool,
    sprites: {
      front: data.sprites.other?.showdown?.front_default || data.sprites.front_default,
      back: data.sprites.other?.showdown?.back_default || data.sprites.back_default,
      artwork: data.sprites.other['official-artwork'].front_default,
    },
    cries: data.cries,
    height: data.height,
  };
}

export function checkLevelUp(pokemon: Pokemon): Pokemon {
  let updated = { ...pokemon };
  while (updated.exp >= updated.nextLevelExp && updated.level < 100) {
    updated.level += 1;
    updated.nextLevelExp = Math.pow(updated.level + 1, 3);
    
    updated.maxHp = calculateStat(updated.baseStats.hp, updated.ivs.hp, updated.evs.hp, updated.level, true);
    updated.hp = updated.maxHp; // Heal on level up
    updated.stats = {
      hp: updated.maxHp,
      attack: calculateStat(updated.baseStats.attack, updated.ivs.attack, updated.evs.attack, updated.level),
      defense: calculateStat(updated.baseStats.defense, updated.ivs.defense, updated.evs.defense, updated.level),
      spAttack: calculateStat(updated.baseStats.spAttack, updated.ivs.spAttack, updated.evs.spAttack, updated.level),
      spDefense: calculateStat(updated.baseStats.spDefense, updated.ivs.spDefense, updated.evs.spDefense, updated.level),
      speed: calculateStat(updated.baseStats.speed, updated.ivs.speed, updated.evs.speed, updated.level),
    };
  }
  return updated;
}
