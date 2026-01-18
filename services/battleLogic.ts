
import { Move, Pokemon, StatKey, TYPE_COLORS } from '../types';

export const TYPE_CHART: Record<string, Record<string, number>> = {
  fire: { grass: 2, ice: 2, bug: 2, steel: 2, fire: 0.5, water: 0.5, rock: 0.5, dragon: 0.5 },
  water: { fire: 2, ground: 2, rock: 2, water: 0.5, grass: 0.5, dragon: 0.5 },
  grass: { water: 2, ground: 2, rock: 2, fire: 0.5, grass: 0.5, poison: 0.5, flying: 0.5, bug: 0.5, dragon: 0.5, steel: 0.5 },
  electric: { water: 2, flying: 2, electric: 0.5, grass: 0.5, dragon: 0.5, ground: 0 },
  ice: { grass: 2, ground: 2, flying: 2, dragon: 2, fire: 0.5, water: 0.5, ice: 0.5, steel: 0.5 },
  fighting: { normal: 2, ice: 2, rock: 2, dark: 2, steel: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, fairy: 0.5, ghost: 0 },
  poison: { grass: 2, fairy: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground: { fire: 2, electric: 2, poison: 2, rock: 2, steel: 2, grass: 0.5, bug: 0.5, flying: 0 },
  flying: { grass: 2, fighting: 2, bug: 2, electric: 0.5, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, steel: 0.5, dark: 0 },
  bug: { grass: 2, psychic: 2, dark: 2, fire: 0.5, fighting: 0.5, poison: 0.5, flying: 0.5, ghost: 0.5, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, flying: 2, bug: 2, fighting: 0.5, ground: 0.5, steel: 0.5 },
  ghost: { psychic: 2, ghost: 2, normal: 0, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { psychic: 2, ghost: 2, fighting: 0.5, dark: 0.5, fairy: 0.5 },
  steel: { ice: 2, rock: 2, fairy: 2, fire: 0.5, water: 0.5, electric: 0.5, steel: 0.5 },
  fairy: { fighting: 2, dragon: 2, dark: 2, fire: 0.5, poison: 0.5, steel: 0.5 },
  normal: { rock: 0.5, steel: 0.5, ghost: 0 }
};

const STAGE_MULTIPLIERS: Record<number, number> = {
  '-6': 2/8, '-5': 2/7, '-4': 2/6, '-3': 2/5, '-2': 2/4, '-1': 2/3,
  '0': 1,
  '1': 3/2, '2': 4/2, '3': 5/2, '4': 6/2, '5': 7/2, '6': 8/2
};

export function getEffectiveness(moveType: string, targetTypes: string[]): number {
  let multiplier = 1;
  const attackRelations = TYPE_CHART[moveType.toLowerCase()] || {};
  for (const targetType of targetTypes) {
    const effectiveness = attackRelations[targetType.toLowerCase()];
    if (effectiveness !== undefined) multiplier *= effectiveness;
  }
  return multiplier;
}

export function calculateDamage(attacker: Pokemon, defender: Pokemon, move: Move): { 
  damage: number, 
  multiplier: number, 
  isCrit: boolean,
  messages: string[]
} {
  const messages: string[] = [];
  if (move.category === 'status') return { damage: 0, multiplier: 1, isCrit: false, messages };

  const multiplier = getEffectiveness(move.type, defender.types);
  const stab = attacker.types.includes(move.type.toLowerCase()) ? 1.5 : 1;
  const isCrit = Math.random() < 0.0625; // standard 1/16 crit chance
  const critMultiplier = isCrit ? 1.5 : 1;
  const randomFactor = 0.85 + Math.random() * 0.15;

  // Stat calculation including Stages
  const atkKey: StatKey = move.category === 'special' ? 'spAttack' : 'attack';
  const defKey: StatKey = move.category === 'special' ? 'spDefense' : 'defense';
  
  let atk = attacker.stats[atkKey] * STAGE_MULTIPLIERS[attacker.statStages[atkKey]];
  let def = defender.stats[defKey] * STAGE_MULTIPLIERS[defender.statStages[defKey]];

  // Burn halves attack
  if (attacker.status === 'BURN' && move.category === 'physical') atk *= 0.5;

  // Official Gen 9 Formula
  const baseDamage = ((((2 * attacker.level / 5) + 2) * move.power * (atk / def)) / 50) + 2;
  const finalDamage = Math.floor(baseDamage * critMultiplier * randomFactor * stab * multiplier);

  if (isCrit) messages.push("A critical hit!");
  if (multiplier > 1) messages.push("It's super effective!");
  else if (multiplier > 0 && multiplier < 1) messages.push("It's not very effective...");
  else if (multiplier === 0) messages.push("It had no effect...");

  return { damage: Math.max(1, finalDamage), multiplier, isCrit, messages };
}
