
import React, { useState } from 'react';
import { Pokemon, TYPE_COLORS, Move } from '../types';

interface PokemonDetailModalProps {
  pokemon: Pokemon;
  onClose: () => void;
  // Added optional modifier to support read-only viewing in Pokedex
  onUpdateMoves?: (newMoves: Move[]) => void;
}

const PokemonDetailModal: React.FC<PokemonDetailModalProps> = ({ pokemon, onClose, onUpdateMoves }) => {
  const [activeTab, setActiveTab] = useState<'stats' | 'moves' | 'rift'>('stats');

  const swapMove = (oldIndex: number, newMove: Move) => {
    // Safety check if onUpdateMoves is not provided
    if (!onUpdateMoves) return;
    const newMoves = [...pokemon.moves];
    newMoves[oldIndex] = newMove;
    onUpdateMoves(newMoves);
  };

  const StatHexagon = ({ stats, color }: { stats: Pokemon['stats'], color: string }) => {
    const statKeys = ['hp', 'attack', 'defense', 'speed', 'spDefense', 'spAttack'] as const;
    const labels = ['HP', 'ATK', 'DEF', 'SPD', 'S.DEF', 'S.ATK'];
    
    // Find max value to scale the chart dynamically (add padding)
    const values = statKeys.map(k => stats[k]);
    const maxVal = Math.max(...values, 1) * 1.1; 
    
    const center = 100;
    const radius = 70;
    
    const getPoint = (val: number, i: number, scale = 1) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2; // Start at -90deg (Top)
      const r = (val / maxVal) * radius * scale;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      return { x, y };
    };

    const points = values.map((val, i) => {
      const p = getPoint(val, i);
      return `${p.x},${p.y}`;
    }).join(' ');

    const axisLines = statKeys.map((_, i) => {
        const p = getPoint(maxVal, i);
        return { x1: center, y1: center, x2: p.x, y2: p.y };
    });

    const gridPolygons = [0.25, 0.5, 0.75, 1].map(scale => {
        return statKeys.map((_, i) => {
            const p = getPoint(maxVal, i, scale);
            return `${p.x},${p.y}`;
        }).join(' ');
    });

    const labelPos = statKeys.map((_, i) => {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const r = radius + 20;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        return { x, y, text: labels[i], value: values[i] };
    });

    return (
      <div className="flex justify-center my-4 relative">
         <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-full blur-3xl -z-10" style={{ backgroundColor: color + '20' }} />
         <svg width="240" height="240" viewBox="0 0 200 200" className="overflow-visible">
          {/* Grid */}
          {gridPolygons.map((pts, i) => (
             <polygon key={i} points={pts} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          ))}
          {/* Axes */}
          {axisLines.map((line, i) => (
             <line key={i} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          ))}
          {/* Data Polygon */}
          <polygon points={points} fill={color} fillOpacity="0.5" stroke={color} strokeWidth="2" />
          <circle cx={center} cy={center} r="2" fill="white" />
          
          {/* Labels */}
          {labelPos.map((l, i) => (
            <g key={i}>
                <text x={l.x} y={l.y - 5} textAnchor="middle" dominantBaseline="middle" fill="rgba(255,255,255,0.7)" className="text-[8px] pixel-font font-bold">
                    {l.text}
                </text>
                <text x={l.x} y={l.y + 5} textAnchor="middle" dominantBaseline="middle" fill="white" className="text-[9px] font-bold">
                    {l.value}
                </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in zoom-in-95 duration-200">
      <div className="bg-slate-950 border-4 border-white/20 rounded-[2.5rem] w-full max-w-5xl h-[85vh] overflow-hidden flex shadow-2xl relative">
        <button onClick={onClose} className="absolute top-8 right-8 z-10 bg-white text-black px-4 py-2 rounded-full pixel-font text-[10px] hover:bg-red-500 hover:text-white transition shadow-lg">CLOSE</button>

        {/* Sidebar */}
        <div className="w-1/3 p-10 bg-gradient-to-br from-slate-900 to-black border-r border-white/10 flex flex-col items-center">
           <div className="relative w-full aspect-square mb-8 flex items-center justify-center">
             <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent rounded-full blur-2xl" style={{ backgroundColor: TYPE_COLORS[pokemon.types[0]] + '30' }} />
             <img src={pokemon.sprites.artwork} className="w-full h-full object-contain drop-shadow-[0_0_40px_rgba(255,255,255,0.15)] relative z-10" alt={pokemon.name} />
           </div>
           
           <h2 className="pixel-font text-3xl text-white uppercase mb-4 tracking-tighter">{pokemon.name}</h2>
           <div className="flex gap-2 mb-10">
             {pokemon.types.map(t => (
               <span key={t} className="px-6 py-2 rounded-full text-[10px] pixel-font text-white border border-white/20 shadow-lg" style={{ backgroundColor: TYPE_COLORS[t] }}>{t.toUpperCase()}</span>
             ))}
           </div>
           
           <div className="w-full space-y-3">
             {(['stats', 'moves', 'rift'] as const).map(t => (
               <button 
                 key={t}
                 onClick={() => setActiveTab(t)}
                 className={`w-full py-4 px-6 rounded-2xl text-xs pixel-font text-left transition-all border ${activeTab === t ? 'bg-white text-black border-white scale-105 shadow-xl' : 'bg-transparent text-gray-500 border-transparent hover:bg-white/5 hover:text-gray-300'}`}
               >
                 {t.toUpperCase()}
               </button>
             ))}
           </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-12 overflow-y-auto custom-scrollbar bg-slate-900/50">
          {activeTab === 'stats' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 fade-in duration-300">
               {/* New Radar Chart */}
               <div>
                  <h3 className="pixel-font text-xs text-white/40 mb-2 uppercase tracking-[0.2em] text-center border-b border-white/5 pb-2">Total Performance</h3>
                  <StatHexagon stats={pokemon.stats} color={TYPE_COLORS[pokemon.types[0]]} />
               </div>

               <div className="grid grid-cols-2 gap-8">
                   <div className="bg-white/5 p-6 rounded-3xl border border-white/5">
                     <h3 className="pixel-font text-[10px] text-blue-400 mb-6 uppercase tracking-widest flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-400 rounded-full" /> Genetics (IVs)
                     </h3>
                     <div className="space-y-3">
                       {Object.entries(pokemon.ivs).map(([key, val]) => (
                         <div key={key} className="flex justify-between items-center text-xs border-b border-white/5 pb-1 last:border-0">
                            <span className="text-gray-500 uppercase font-medium">{key.replace('spAttack', 'Sp.Atk').replace('spDefense', 'Sp.Def')}</span>
                            <span className={`font-mono font-bold ${val === 31 ? 'text-yellow-400' : 'text-white'}`}>{val} <span className="text-[9px] text-gray-600">/ 31</span></span>
                         </div>
                       ))}
                     </div>
                   </div>
                   
                   <div className="bg-white/5 p-6 rounded-3xl border border-white/5">
                     <h3 className="pixel-font text-[10px] text-green-400 mb-6 uppercase tracking-widest flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-400 rounded-full" /> Effort (EVs)
                     </h3>
                     <div className="space-y-3">
                        {Object.entries(pokemon.evs).map(([key, val]) => (
                          <div key={key} className="flex items-center gap-3 text-xs">
                             <span className="w-14 text-gray-500 uppercase truncate font-medium">{key.replace('spAttack', 'Sp.Atk').replace('spDefense', 'Sp.Def')}</span>
                             <div className="flex-1 h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                                <div className="h-full bg-green-500 rounded-full" style={{ width: `${((val as number) / 252) * 100}%` }} />
                             </div>
                             <span className="w-8 text-right text-white font-mono font-bold">{val}</span>
                          </div>
                        ))}
                     </div>
                   </div>
               </div>
            </div>
          )}

          {activeTab === 'moves' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-4 fade-in duration-300">
               <h3 className="pixel-font text-xs text-red-400 uppercase tracking-widest border-b border-white/10 pb-4">
                 {onUpdateMoves ? 'Manage Active Moveset' : 'Known Moves'}
               </h3>
               <div className="grid grid-cols-1 gap-4">
                  {pokemon.moves.map((m, idx) => (
                    <div key={idx} className="bg-white/5 hover:bg-white/10 transition-colors p-6 rounded-3xl border border-white/10 flex justify-between items-center group">
                       <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-lg border border-white/10`} style={{ backgroundColor: TYPE_COLORS[m.type.toLowerCase()] || '#666' }}>
                            {/* Simple Type Icon placeholder */}
                            <span className="text-white font-bold">{m.type[0].toUpperCase()}</span>
                          </div>
                          <div>
                             <div className="pixel-font text-white uppercase text-sm mb-1">{m.name}</div>
                             <div className="flex gap-3 text-[9px] text-gray-400 font-mono">
                                <span className="bg-black/40 px-2 py-0.5 rounded">PWR: {m.power || '-'}</span>
                                <span className="bg-black/40 px-2 py-0.5 rounded">ACC: {m.accuracy || '-'}</span>
                                <span className="bg-black/40 px-2 py-0.5 rounded">PP: {m.pp}/{m.maxPp}</span>
                             </div>
                          </div>
                       </div>
                       {onUpdateMoves && (
                         <div className="relative">
                           <select 
                             onChange={(e) => {
                                const selected = pokemon.learnedMovePool.find(lp => lp.name === e.target.value);
                                if (selected) swapMove(idx, selected);
                             }}
                             className="bg-black/40 border border-white/10 text-[10px] pixel-font p-3 pr-8 rounded-xl text-white outline-none focus:border-white/40 appearance-none cursor-pointer hover:bg-black/60 transition-colors"
                             value={m.name}
                           >
                              {pokemon.learnedMovePool.map(lp => (
                                <option key={lp.name} value={lp.name}>{lp.name.toUpperCase()}</option>
                              ))}
                           </select>
                           <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">▼</span>
                         </div>
                       )}
                    </div>
                  ))}
               </div>
            </div>
          )}

          {activeTab === 'rift' && (
            <div className="flex flex-col items-center justify-center h-full text-center animate-in slide-in-from-bottom-4 fade-in duration-300">
               <div className="w-24 h-24 bg-purple-500/20 rounded-full flex items-center justify-center mb-6 animate-pulse">
                  <span className="text-4xl">🧬</span>
               </div>
               <h3 className="pixel-font text-xl text-purple-400 mb-2 uppercase">Rift Data Analysis</h3>
               <p className="text-gray-400 text-sm max-w-md leading-relaxed">
                 No anomalous dimensional data found for this specimen. Rift energy levels are stable.
               </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PokemonDetailModal;
