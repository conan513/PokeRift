
import React, { useState } from 'react';
import { Pokemon, TYPE_COLORS, Move } from '../types';
import PokemonDetailModal from './PokemonDetailModal';

interface PartyViewProps {
  party: Pokemon[];
  onClose: () => void;
  // Added onUpdateMoves to match App.tsx usage
  onUpdateMoves: (index: number, newMoves: Move[]) => void;
}

const PartyView: React.FC<PartyViewProps> = ({ party, onClose, onUpdateMoves }) => {
  // Use index to track selection to facilitate updating the correct party member
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedMon = selectedIndex !== null ? party[selectedIndex] : null;

  return (
    <div className="absolute inset-0 bg-slate-950/95 z-50 flex flex-col p-8 backdrop-blur-xl animate-in fade-in slide-in-from-right duration-300">
      <div className="flex justify-between items-center mb-12">
        <div>
          <h2 className="pixel-font text-3xl text-white">YOUR SQUAD</h2>
          <p className="text-gray-400 text-sm mt-1">Manage your active Rift companions</p>
        </div>
        <button onClick={onClose} className="bg-white text-black px-6 py-2 rounded-full border-b-4 border-gray-400 pixel-font text-xs hover:bg-red-500 hover:text-white transition-all active:translate-y-1 active:border-b-0">BACK</button>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 overflow-y-auto custom-scrollbar p-2">
        {party.map((mon, i) => (
          <div 
            key={i} 
            className="group relative bg-white/5 p-8 rounded-3xl border-2 border-white/10 flex flex-col items-center hover:bg-white/10 hover:border-white/30 transition shadow-2xl overflow-hidden"
          >
            {/* Background Accent */}
            <div 
              className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-[80px] opacity-30 group-hover:opacity-60 transition-opacity"
              style={{ backgroundColor: TYPE_COLORS[mon.types[0]] }}
            />

            <img 
              src={mon.sprites.artwork} 
              className="w-48 h-48 drop-shadow-[0_0_30px_rgba(255,255,255,0.15)] mb-6 transform group-hover:scale-105 transition-transform" 
              alt={mon.name} 
            />
            
            <div className="text-center mb-6">
              <h3 className="pixel-font text-xl text-white uppercase mb-2 tracking-tighter">{mon.name}</h3>
              <div className="flex gap-2 justify-center">
                {mon.types.map(t => (
                  <span 
                    key={t} 
                    className="px-4 py-1 rounded-full text-[8px] pixel-font text-white border border-white/10 shadow-md"
                    style={{ backgroundColor: TYPE_COLORS[t] }}
                  >
                    {t.toUpperCase()}
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full space-y-4">
              <div>
                <div className="flex justify-between text-[10px] pixel-font text-gray-400 mb-2">
                  <span>HP</span>
                  <span className={mon.hp / mon.maxHp < 0.2 ? 'text-red-500 animate-pulse' : 'text-green-400'}>{Math.ceil(mon.hp)} / {mon.maxHp}</span>
                </div>
                <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className={`h-full transition-all duration-500 rounded-full ${mon.hp / mon.maxHp < 0.2 ? 'bg-red-500' : 'bg-green-500'}`} 
                    style={{ width: `${(mon.hp/mon.maxHp)*100}%` }} 
                  />
                </div>
              </div>
              
              <div className="flex justify-between items-center py-2 border-y border-white/5">
                <span className="text-[10px] pixel-font text-gray-500">LEVEL</span>
                <span className="text-sm font-bold text-white">{mon.level}</span>
              </div>

              <button 
                onClick={() => setSelectedIndex(i)}
                className="w-full py-3 bg-white/10 hover:bg-white text-white hover:text-black rounded-xl pixel-font text-[10px] transition-all border border-white/10"
              >
                VIEW FULL INFO
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: 6 - party.length }).map((_, i) => (
          <div key={i} className="bg-black/20 rounded-3xl border-2 border-dashed border-white/5 flex flex-col items-center justify-center p-8 opacity-40">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-3xl mb-4">＋</div>
            <span className="text-white/20 pixel-font text-[10px]">EMPTY SLOT</span>
          </div>
        ))}
      </div>

      {selectedMon && (
        <PokemonDetailModal 
          pokemon={selectedMon} 
          onClose={() => setSelectedIndex(null)} 
          onUpdateMoves={(newMoves) => onUpdateMoves(selectedIndex!, newMoves)}
        />
      )}
    </div>
  );
};

export default PartyView;
