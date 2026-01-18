
import React, { useState, useEffect, useMemo } from 'react';
import { getPokemonList, fetchPokemon } from '../services/pokeApi';
import { Pokemon, REGIONS, TYPE_COLORS } from '../types';
import PokemonDetailModal from './PokemonDetailModal';
import { audio } from '../services/audioService';

interface PokedexViewProps {
  caughtIds: number[];
  onClose: () => void;
}

const PokedexView: React.FC<PokedexViewProps> = ({ caughtIds, onClose }) => {
  const [list, setList] = useState<{name: string, url: string}[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedMon, setSelectedMon] = useState<Pokemon | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'ALL' | string>('ALL');

  useEffect(() => {
    setLoading(true);
    // Fetching up to 1025 (Pecharunt is the last official National Dex entry)
    getPokemonList(1025).then(res => {
      setList(res);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSelect = async (id: number) => {
    if (!caughtIds.includes(id)) return;
    audio.playSFX('click');
    setDetailLoading(true);
    try {
      const data = await fetchPokemon(id);
      setSelectedMon(data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return list.filter((p, idx) => {
      const id = idx + 1;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || id.toString() === search;
      
      if (activeTab === 'ALL') return matchesSearch;
      
      const region = REGIONS.find(r => r.name === activeTab);
      if (region) {
        return matchesSearch && id >= region.starters[0] && id <= (REGIONS[REGIONS.indexOf(region)+1]?.starters[0] - 1 || 1025);
      }
      return matchesSearch;
    });
  }, [list, search, activeTab]);

  const completionRate = Math.round((caughtIds.length / 1025) * 100);

  return (
    <div className="absolute inset-0 bg-slate-950 z-50 flex flex-col overflow-hidden animate-in fade-in duration-500">
      {/* Header Area */}
      <div className="bg-red-600 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-white/20"></div>
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
          <div>
            <h2 className="pixel-font text-4xl text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">NATIONAL DEX</h2>
            <div className="flex items-center gap-4 mt-3">
              <div className="h-4 w-48 bg-black/30 rounded-full overflow-hidden border border-white/10">
                <div className="h-full bg-yellow-400 transition-all duration-1000" style={{ width: `${completionRate}%` }} />
              </div>
              <span className="pixel-font text-[8px] text-white/80">SYNC: {completionRate}% ({caughtIds.length}/1025)</span>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="relative group">
              <input 
                type="text" 
                placeholder="FIND SPECIMEN..."
                className="bg-black/40 border-2 border-white/10 p-4 pl-12 rounded-2xl text-white pixel-font text-[10px] w-64 focus:w-80 transition-all outline-none focus:border-white"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40">🔍</span>
            </div>
            <button 
              onClick={onClose} 
              className="bg-white text-black px-8 py-4 rounded-2xl pixel-font text-xs hover:bg-black hover:text-white transition-all transform active:scale-95 shadow-xl"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>

      {/* Region Selector Tabs */}
      <div className="bg-slate-900/50 border-b border-white/5 p-4 overflow-x-auto no-scrollbar flex gap-2">
        <button 
          onClick={() => setActiveTab('ALL')}
          className={`px-6 py-2 rounded-xl pixel-font text-[8px] whitespace-nowrap transition-all ${activeTab === 'ALL' ? 'bg-white text-black' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
        >
          ALL SPECIES
        </button>
        {REGIONS.map(r => (
          <button 
            key={r.name}
            onClick={() => setActiveTab(r.name)}
            className={`px-6 py-2 rounded-xl pixel-font text-[8px] whitespace-nowrap transition-all ${activeTab === r.name ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
          >
            {r.name.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Grid Content */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center">
            <div className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="pixel-font text-white/40 text-[10px] animate-pulse">RECONSTRUCTING POKÉMON DATABASE...</p>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
            {filtered.map((p, idx) => {
              const actualId = list.indexOf(p) + 1;
              const isCaught = caughtIds.includes(actualId);
              return (
                <div 
                  key={actualId} 
                  onClick={() => handleSelect(actualId)}
                  className={`relative group aspect-square rounded-3xl border-2 transition-all p-4 flex flex-col items-center justify-between cursor-pointer overflow-hidden ${isCaught ? 'bg-slate-900 border-white/10 hover:border-red-500/50 hover:bg-slate-800' : 'bg-black/40 border-white/5 opacity-40 grayscale'}`}
                >
                  <div className="absolute top-3 left-3 pixel-font text-[6px] text-white/20 group-hover:text-white/40">#{actualId.toString().padStart(4, '0')}</div>
                  
                  <div className="relative flex-1 flex items-center justify-center w-full">
                    {isCaught && (
                      <div className="absolute inset-0 bg-red-500/5 rounded-full blur-2xl group-hover:bg-red-500/10 transition-all" />
                    )}
                    <img 
                      src={isCaught ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${actualId}.png` : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${actualId}.png`} 
                      className={`w-full h-full object-contain transition-transform duration-500 ${isCaught ? 'group-hover:scale-110 drop-shadow-2xl' : 'opacity-20'}`}
                      alt={p.name}
                      loading="lazy"
                    />
                  </div>

                  <div className={`w-full text-center pixel-font text-[7px] truncate px-1 transition-colors ${isCaught ? 'text-white group-hover:text-yellow-400' : 'text-white/20'}`}>
                    {isCaught ? p.name.toUpperCase() : 'UNKNOWN'}
                  </div>

                  {isCaught && (
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Overlay */}
      {selectedMon && <PokemonDetailModal pokemon={selectedMon} onClose={() => setSelectedMon(null)} />}
      
      {detailLoading && (
        <div className="fixed inset-0 z-[110] bg-black/90 flex items-center justify-center backdrop-blur-xl animate-in fade-in">
          <div className="text-center">
            <div className="w-20 h-20 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <div className="pixel-font text-white text-[10px] animate-pulse tracking-widest">ANALYZING SPECIES DATA...</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PokedexView;
