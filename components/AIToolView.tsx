
import React, { useState } from 'react';
import { editPokemonImage, generateHighResPokemon, animatePokemon } from '../services/gemini';
import { Pokemon } from '../types';

interface AIToolViewProps {
  party: Pokemon[];
  onClose: () => void;
}

const AIToolView: React.FC<AIToolViewProps> = ({ party, onClose }) => {
  const [selectedMon, setSelectedMon] = useState<Pokemon>(party[0]);
  const [prompt, setPrompt] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'edit' | 'generate' | 'animate'>('edit');
  const [resSize, setResSize] = useState<"1K" | "2K" | "4K">("1K");

  const toBase64 = async (url: string): Promise<string> => {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.readAsDataURL(blob);
    });
  };

  const handleAction = async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'edit') {
        const base64 = await toBase64(selectedMon.sprites.artwork);
        const res = await editPokemonImage(base64, prompt, 'image/png');
        setResult(res);
      } else if (mode === 'generate') {
        const res = await generateHighResPokemon(prompt, resSize);
        setResult(res);
      } else if (mode === 'animate') {
        const base64 = await toBase64(selectedMon.sprites.artwork);
        const res = await animatePokemon(base64, 'image/png', prompt);
        setResult(res);
      }
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-gray-900/95 z-50 flex flex-col p-8 backdrop-blur-xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="pixel-font text-2xl text-purple-400">RIFT LABS</h2>
          <p className="text-gray-400 text-sm mt-1">Harness the power of AI to transform your Pokémon</p>
        </div>
        <button onClick={onClose} className="bg-white text-black px-4 py-2 rounded pixel-font text-xs">EXIT LAB</button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-8 overflow-hidden">
        {/* Controls */}
        <div className="w-full lg:w-1/3 space-y-6">
          <div className="flex gap-2 bg-black/40 p-1 rounded-lg">
            {(['edit', 'generate', 'animate'] as const).map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setResult(null); }}
                className={`flex-1 py-2 rounded pixel-font text-[10px] transition ${mode === m ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>

          {mode !== 'generate' && (
            <div>
              <label className="block text-xs pixel-font text-gray-400 mb-2">SELECT POKÉMON</label>
              <div className="grid grid-cols-3 gap-2">
                {party.map(p => (
                  <button 
                    key={p.id} 
                    onClick={() => setSelectedMon(p)}
                    className={`p-2 rounded-lg border-2 transition ${selectedMon.id === p.id ? 'border-purple-500 bg-purple-500/20' : 'border-white/10 hover:border-white/30'}`}
                  >
                    <img src={p.sprites.front} className="w-full h-auto" alt={p.name} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'generate' && (
            <div>
              <label className="block text-xs pixel-font text-gray-400 mb-2">IMAGE SIZE</label>
              <div className="flex gap-2">
                {(['1K', '2K', '4K'] as const).map(s => (
                  <button 
                    key={s} 
                    onClick={() => setResSize(s)}
                    className={`flex-1 py-2 rounded border-2 transition text-xs font-bold ${resSize === s ? 'border-purple-500 bg-purple-500/20 text-white' : 'border-white/10 text-gray-500'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs pixel-font text-gray-400 mb-2">
              {mode === 'edit' ? 'EDIT PROMPT' : mode === 'generate' ? 'GENERATE PROMPT' : 'ANIMATION PROMPT'}
            </label>
            <textarea 
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder={mode === 'edit' ? "e.g. Give Pikachu a wizard hat and sunglasses" : "e.g. A legendary dragon with crystal wings"}
              className="w-full h-32 p-4 bg-black/40 border-2 border-white/10 rounded-xl text-white placeholder-gray-600 focus:border-purple-500 outline-none"
            />
          </div>

          <button 
            disabled={loading || !prompt}
            onClick={handleAction}
            className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white pixel-font rounded-xl shadow-lg transition transform active:scale-95"
          >
            {loading ? 'PROCESSING...' : 'ACTIVATE RIFT'}
          </button>
          
          {error && <div className="p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200 text-xs">{error}</div>}
        </div>

        {/* Display Area */}
        <div className="flex-1 bg-black/40 rounded-2xl border-2 border-white/10 flex flex-col items-center justify-center relative min-h-[400px]">
          {loading ? (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-24 w-24 border-t-4 border-purple-500 mb-4"></div>
              <p className="pixel-font text-sm text-purple-400 animate-pulse">WARPING REALITY...</p>
            </div>
          ) : result ? (
            <div className="w-full h-full flex items-center justify-center p-8">
              {mode === 'animate' ? (
                <video src={result} controls autoPlay loop className="max-h-full rounded-lg shadow-2xl" />
              ) : (
                <img src={result} className="max-h-full object-contain rounded-lg shadow-2xl" alt="AI result" />
              )}
              <button 
                onClick={() => setResult(null)}
                className="absolute top-4 right-4 bg-black/60 hover:bg-black p-2 rounded-full border border-white/20"
              >
                <img src="https://img.icons8.com/material-outlined/24/ffffff/refresh.png" alt="Reset" />
              </button>
            </div>
          ) : (
            <div className="text-center p-8">
              {mode === 'edit' && (
                <>
                  <img src={selectedMon.sprites.artwork} className="w-64 h-64 mx-auto mb-4 opacity-50" alt="base" />
                  <p className="text-gray-500 italic">Select a Pokémon and describe how to change it...</p>
                </>
              )}
              {mode === 'generate' && (
                <p className="text-gray-500 italic">Describe a custom Pokémon species to generate high-quality artwork...</p>
              )}
              {mode === 'animate' && (
                <p className="text-gray-500 italic">Watch your Pokémon come to life with Veo Animation...</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIToolView;
