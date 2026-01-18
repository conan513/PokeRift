
import React, { useState } from 'react';
import { Player, ITEMS, Item } from '../types';
import PixelSprite from './PixelSprite';

interface BagViewProps {
  player: Player;
  onClose: () => void;
  onUseItem?: (itemId: string) => void;
}

const BagView: React.FC<BagViewProps> = ({ player, onClose, onUseItem }) => {
  const [activeCategory, setActiveCategory] = useState<'medicine' | 'pokeball' | 'battle' | 'misc' | 'material'>('medicine');
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  const categories = [
    { id: 'medicine', name: 'Gyógyszerek', sprite: 'potion' },
    { id: 'pokeball', name: 'Labdák', sprite: 'pokeball' },
    { id: 'material', name: 'Anyagok', sprite: 'crystal' },
    { id: 'misc', name: 'Egyéb', sprite: 'backpack' }
  ];

  // Fix: Explicitly cast 'count' to number as Object.entries(Record<string, number>) values are sometimes inferred as 'unknown'
  const inventoryItems = activeCategory === 'material' 
    ? Object.entries(player.materials)
        .filter(([_, count]) => (count as number) > 0)
        .map(([id, count]) => ({ ...ITEMS[id], id, count: count as number }))
    : Object.entries(player.inventory)
        .filter(([id, count]) => (count as number) > 0 && ITEMS[id]?.category === activeCategory)
        .map(([id, count]) => ({ ...ITEMS[id], id, count: count as number }));

  const currentItem = selectedItem ? ITEMS[selectedItem] : null;

  return (
    <div className="absolute inset-0 bg-slate-950/95 z-[210] flex flex-col p-8 backdrop-blur-3xl animate-in slide-in-from-bottom-10 duration-300 overflow-hidden">
      <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
        <div>
          <h2 className="pixel-font text-4xl text-blue-400 italic tracking-tighter uppercase">Táska</h2>
          <p className="text-white/40 text-[10px] mt-1 tracking-widest">PÉNZ: {player.money} ₽</p>
        </div>
        <button onClick={onClose} className="bg-white text-black px-10 py-4 rounded-full pixel-font text-xs hover:bg-blue-500 hover:text-white transition-all shadow-xl">VISSZA</button>
      </div>

      <div className="flex-1 flex gap-8 overflow-hidden">
        <div className="w-64 space-y-3">
           {categories.map(cat => (
             <button
               key={cat.id}
               onClick={() => { setActiveCategory(cat.id as any); setSelectedItem(null); }}
               className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all border-2 ${activeCategory === cat.id ? 'bg-blue-600 border-white text-white shadow-lg scale-105' : 'bg-white/5 border-white/5 text-white/50 hover:bg-white/10'}`}
             >
               <PixelSprite type={cat.sprite} size={32} />
               <span className="pixel-font text-[10px] uppercase tracking-tighter">{cat.name}</span>
             </button>
           ))}
        </div>

        <div className="flex-1 bg-black/40 rounded-3xl border border-white/10 overflow-y-auto p-6 custom-scrollbar">
           {inventoryItems.length === 0 ? (
             <div className="h-full flex items-center justify-center flex-col opacity-20">
                <PixelSprite type="backpack" size={80} className="mb-4" />
                <p className="pixel-font text-sm uppercase">Üres rekesz</p>
             </div>
           ) : (
             <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
               {inventoryItems.map(item => (
                 <button
                   key={item.id}
                   onClick={() => setSelectedItem(item.id)}
                   className={`p-6 rounded-2xl border-2 flex flex-col items-start transition-all ${selectedItem === item.id ? 'bg-blue-500/20 border-blue-400' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
                 >
                   <div className="w-full flex justify-between items-start mb-4">
                      <PixelSprite type={item.category === 'pokeball' ? 'pokeball' : 'potion'} size={40} />
                      <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-bold">x{item.count}</span>
                   </div>
                   <div className="pixel-font text-white text-left uppercase text-xs w-full truncate">{item.name || item.id}</div>
                 </button>
               ))}
             </div>
           )}
        </div>

        <div className="w-80 bg-slate-900 border border-white/10 rounded-3xl p-8 flex flex-col">
           {currentItem ? (
             <div className="flex-1 flex flex-col items-center animate-in fade-in zoom-in-95">
                <div className="w-40 h-40 bg-white/5 rounded-full flex items-center justify-center mb-8 shadow-inner border border-white/5">
                   <PixelSprite type={currentItem.category === 'pokeball' ? 'pokeball' : 'potion'} size={100} />
                </div>
                <h3 className="pixel-font text-2xl text-white uppercase text-center mb-4">{currentItem.name}</h3>
                <div className="bg-black/40 p-6 rounded-2xl border border-white/5 w-full mb-8">
                   <p className="text-gray-400 text-xs italic leading-relaxed text-center">{currentItem.description}</p>
                </div>
                {onUseItem && currentItem.category !== 'material' && (
                   <button 
                    onClick={() => onUseItem(currentItem.id)}
                    className="w-full py-4 bg-white text-black rounded-full pixel-font text-xs hover:bg-blue-500 hover:text-white transition-all shadow-xl uppercase font-black"
                   >
                     HASZNÁLAT
                   </button>
                )}
             </div>
           ) : (
             <div className="flex-1 flex flex-col items-center justify-center text-center opacity-30">
                <PixelSprite type="star" size={40} className="mb-4" />
                <p className="pixel-font text-[10px] uppercase">Válassz ki egy tárgyat</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default BagView;
