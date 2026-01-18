
import React, { useState, useRef } from 'react';
import { TrainerAppearance } from '../types';
import PixelSprite from './PixelSprite';

interface CharacterCreatorProps {
  onFinish: (name: string, appearance: TrainerAppearance) => void;
}

const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onFinish }) => {
  const [name, setName] = useState('');
  const [appearance, setAppearance] = useState<TrainerAppearance>({
    base: 'boy',
    hair: 'spiky',
    accessory: 'none',
    color: '#3b82f6',
    headImage: undefined
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const baseModels: TrainerAppearance['base'][] = ['boy', 'girl', 'ace'];
  const accessories: TrainerAppearance['accessory'][] = ['none', 'hat', 'headphones', 'bandana'];
  const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#ffffff'];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAppearance(prev => ({ ...prev, headImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const getSpriteType = () => {
    if (appearance.base === 'boy') return 'trainer_boy';
    if (appearance.base === 'girl') return 'trainer_girl';
    return 'trainer_ace';
  };

  return (
    <div className="absolute inset-0 bg-slate-900 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 to-black">
      <div className="flex flex-col lg:flex-row gap-12 max-w-6xl w-full items-center">
        
        <div className="w-full lg:w-1/2 flex justify-center">
          <div className="relative w-80 h-[480px] bg-slate-100 rounded-[2rem] border-8 border-slate-300 shadow-2xl overflow-hidden flex flex-col p-6 animate-in zoom-in duration-500">
            <div className="flex justify-between items-center mb-6">
              <div className="w-12 h-1 bg-slate-300 rounded-full" />
              <div className="text-[10px] pixel-font text-slate-400 uppercase">IDENTITÁS</div>
            </div>

            <div className="flex-1 bg-white rounded-2xl border-2 border-slate-200 shadow-inner flex flex-col items-center justify-center relative overflow-hidden group">
               <div className="relative w-48 h-48 flex items-center justify-center">
                 {appearance.headImage ? (
                   <img src={appearance.headImage} className="w-32 h-32 rounded-full object-cover border-4 border-slate-200 shadow-lg transform group-hover:scale-110 transition-transform duration-500" alt="custom" />
                 ) : (
                   <PixelSprite type={getSpriteType()} size={160} color={appearance.color} className="transform group-hover:scale-110 transition-transform" />
                 )}
               </div>
               <div className="mt-4 w-24 h-4 rounded-full" style={{ backgroundColor: appearance.color }} />
            </div>

            <div className="mt-6 space-y-3">
               <div className="border-b-2 border-slate-200 pb-1">
                 <div className="text-[8px] pixel-font text-slate-400 uppercase">EDZŐ NEVE</div>
                 <div className="text-xl pixel-font text-slate-800 uppercase truncate">{name || '---'}</div>
               </div>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-1/2 bg-white/5 p-8 rounded-3xl border-2 border-white/10 backdrop-blur-xl shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar">
          <h2 className="pixel-font text-2xl mb-8 text-white uppercase italic">Karakter Alkotás</h2>
          
          <div className="space-y-8">
            <div>
              <label className="block text-[10px] pixel-font text-gray-400 mb-4 tracking-widest uppercase">NÉV</label>
              <input 
                type="text" maxLength={12} value={name} onChange={e => setName(e.target.value)} placeholder="NEVED..."
                className="w-full bg-black/40 border-2 border-white/10 p-4 rounded-xl text-white outline-none focus:border-blue-500 pixel-font text-sm tracking-widest"
              />
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div>
                <label className="block text-[10px] pixel-font text-gray-400 mb-4 tracking-widest uppercase">MODELL</label>
                <div className="grid grid-cols-3 gap-2">
                  {baseModels.map(b => (
                    <button 
                      key={b} onClick={() => setAppearance(prev => ({ ...prev, base: b }))}
                      className={`p-3 rounded-xl border-2 transition capitalize text-[10px] pixel-font ${appearance.base === b ? 'border-blue-500 bg-blue-500/20 text-white' : 'border-white/5 text-gray-500 hover:border-white/20'}`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] pixel-font text-gray-400 mb-4 tracking-widest uppercase">RUHA SZÍN</label>
              <div className="flex gap-3 flex-wrap">
                {colors.map(c => (
                  <button 
                    key={c} onClick={() => setAppearance(prev => ({ ...prev, color: c }))}
                    className={`w-10 h-10 rounded-full border-4 transition transform hover:scale-110 ${appearance.color === c ? 'border-white shadow-[0_0_15px_white]' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <button 
              disabled={!name} onClick={() => onFinish(name, appearance)}
              className="w-full py-5 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white pixel-font text-sm rounded-2xl shadow-2xl transition transform active:scale-95 mt-4"
            >
              KALAND KEZDÉSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharacterCreator;
