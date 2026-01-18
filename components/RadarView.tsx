
import React, { useMemo } from 'react';
import { BiomeType, SPAWN_RATES, BIOMES, Player } from '../types';

interface RadarViewProps {
  biome: BiomeType;
  player: Player;
  onClose: () => void;
}

const RadarView: React.FC<RadarViewProps> = ({ biome, player, onClose }) => {
  const spawnTable = SPAWN_RATES[biome] || { common: [], uncommon: [], rare: [], legendary: [] };
  const biomeInfo = BIOMES[biome];

  const rarityConfig = [
    { label: 'Common', rate: 60, color: '#94a3b8', pool: spawnTable.common },
    { label: 'Uncommon', rate: 25, color: '#22c55e', pool: spawnTable.uncommon },
    { label: 'Rare', rate: 14, color: '#3b82f6', pool: spawnTable.rare },
    { label: 'Legendary', rate: 1, color: '#f59e0b', pool: spawnTable.legendary }
  ];

  return (
    <div className="absolute inset-0 bg-slate-950/95 z-[220] flex flex-col p-8 backdrop-blur-3xl animate-in zoom-in-95 duration-300 overflow-hidden">
      <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
        <div>
          <h2 className="pixel-font text-4xl text-cyan-400 italic tracking-tighter uppercase">Rift Radar v2.0</h2>
          <div className="flex items-center gap-4 mt-2">
             <span className="bg-cyan-900/50 text-cyan-300 px-3 py-1 rounded-lg text-[10px] pixel-font uppercase border border-cyan-500/30">
               SCANNING: {biome.replace('_', ' ')}
             </span>
             <p className="text-white/40 text-[10px] tracking-widest uppercase">ZÓNA: {player.routeX}, {player.routeY}</p>
          </div>
        </div>
        <button onClick={onClose} className="bg-white text-black px-10 py-4 rounded-full pixel-font text-xs hover:bg-cyan-500 hover:text-white transition-all shadow-xl">RADAR KIKAPCSOLÁSA</button>
      </div>

      <div className="flex-1 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-4">
        {rarityConfig.map((rarity) => (
          <div key={rarity.label} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-4 h-4 rounded-full animate-pulse" style={{ backgroundColor: rarity.color }} />
                <h3 className="pixel-font text-xl uppercase italic tracking-tighter" style={{ color: rarity.color }}>{rarity.label}</h3>
              </div>
              <span className="pixel-font text-xs text-white/40">{rarity.rate}% SPAWN CHANCE</span>
            </div>

            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden mb-2">
               <div className="h-full transition-all duration-1000" style={{ width: `${rarity.rate}%`, backgroundColor: rarity.color }} />
            </div>

            {rarity.pool.length > 0 ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-4 mt-2">
                {rarity.pool.map((id) => {
                  const isCaught = player.pokedex.includes(id);
                  return (
                    <div key={id} className={`aspect-square rounded-2xl border flex flex-col items-center justify-center p-2 transition-all ${isCaught ? 'bg-white/10 border-white/20' : 'bg-black/40 border-white/5 grayscale opacity-50'}`}>
                      <img 
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`} 
                        className="w-full h-full object-contain"
                        alt="pokemon"
                      />
                      <div className="text-[6px] pixel-font text-white/40 mt-1">#{id.toString().padStart(4, '0')}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[10px] pixel-font text-white/20 italic uppercase py-4">Nincs észlelt példány ebben a kategóriában</div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 bg-cyan-900/20 border border-cyan-500/30 p-4 rounded-2xl flex items-center gap-4">
         <span className="text-2xl animate-spin-slow">📡</span>
         <p className="text-[10px] text-cyan-300 pixel-font uppercase leading-relaxed">
           A radar a Rift környezeti rezgéseit elemzi. A 'Legendary' észlelésekhez maradj a fűben vagy mély vizek közelében. Minél messzebb vagy a (0,0) koordinátától, annál erősebb Pokémonok bukkannak fel.
         </p>
      </div>
    </div>
  );
};

export default RadarView;
