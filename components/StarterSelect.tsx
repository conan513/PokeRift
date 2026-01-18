
import React, { useState, useEffect } from 'react';
import { REGIONS, Pokemon } from '../types';
import { fetchPokemon } from '../services/pokeApi';
import { audio } from '../services/audioService';

interface StarterSelectProps {
  onSelect: (pokemon: Pokemon) => void;
}

const StarterSelect: React.FC<StarterSelectProps> = ({ onSelect }) => {
  const [activeRegion, setActiveRegion] = useState(0);
  const [startersData, setStartersData] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadStarters = async () => {
      setLoading(true);
      setError(false);
      try {
        const data = await Promise.all(
          REGIONS[activeRegion].starters.map(id => fetchPokemon(id, 5))
        );
        if (isMounted) {
          setStartersData(data);
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to load starters:", err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };
    loadStarters();
    return () => { isMounted = false; };
  }, [activeRegion]);

  const handleSelect = (p: Pokemon) => {
    audio.playSFX('catch');
    onSelect(p);
  };

  return (
    <div className="absolute inset-0 bg-blue-950 flex flex-col p-8 overflow-hidden bg-gradient-to-b from-blue-900 to-black">
      <div className="text-center mb-8 animate-in slide-in-from-top duration-700">
        <h2 className="pixel-font text-3xl text-white mb-2 drop-shadow-lg uppercase">Válaszd ki az első társad!</h2>
        <p className="text-blue-300 italic text-sm opacity-60">Mind a 9 generáció elérhető. Válassz egy régiót.</p>
      </div>

      <div className="flex gap-4 justify-start lg:justify-center overflow-x-auto pb-6 no-scrollbar z-10 px-4">
        {REGIONS.map((r, i) => (
          <button 
            key={r.name}
            disabled={loading}
            onClick={() => { audio.playSFX('click'); setActiveRegion(i); }}
            className={`px-8 py-4 rounded-2xl pixel-font text-[10px] whitespace-nowrap transition-all border-2 flex-shrink-0 ${activeRegion === i ? 'bg-white text-blue-900 border-white scale-105 shadow-[0_0_30px_rgba(255,255,255,0.2)]' : 'bg-blue-900/40 text-blue-300 border-blue-800 hover:bg-blue-800'}`}
          >
            {r.name.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="flex-1 flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center gap-6">
            <div className="w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
            <div className="pixel-font text-blue-300 text-[10px] animate-pulse uppercase tracking-widest">Szinkronizáció a Rift-tel...</div>
          </div>
        ) : error ? (
          <div className="text-center">
             <p className="pixel-font text-red-500 mb-4">CSATLAKOZÁSI HIBA</p>
             <button onClick={() => window.location.reload()} className="bg-white text-black px-6 py-2 rounded-full pixel-font text-[8px]">ÚJRAPRÓBÁLÁS</button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-12 max-w-6xl w-full">
            {startersData.map((p, idx) => (
              <div 
                key={p.id}
                className="group flex flex-col items-center p-10 bg-white/5 hover:bg-white/10 border-2 border-white/10 hover:border-white/40 rounded-[3rem] transition-all cursor-pointer w-80 transform hover:-translate-y-6 shadow-2xl animate-in fade-in slide-in-from-bottom duration-700 backdrop-blur-sm"
                style={{ animationDelay: `${idx * 200}ms` }}
                onClick={() => handleSelect(p)}
              >
                <img src={p.sprites.artwork} className="w-56 h-56 relative drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)] group-hover:scale-110 transition-transform duration-700" alt={p.name} />
                <h3 className="pixel-font text-3xl text-white uppercase tracking-tighter mt-4">{p.name}</h3>
                <div className="flex gap-2 mt-4">
                  {p.types.map(t => (
                    <span key={t} className="px-4 py-1.5 rounded-full bg-black/60 text-[8px] text-white pixel-font border border-white/10 uppercase tracking-widest">{t}</span>
                  ))}
                </div>
                <div className="mt-8 text-[10px] pixel-font text-blue-400 opacity-60 uppercase">KIVÁLASZTÁS</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StarterSelect;
