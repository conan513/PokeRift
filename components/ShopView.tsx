
import React from 'react';
import { Player, ITEMS } from '../types';

interface ShopViewProps {
  player: Player;
  onBuy: (itemId: string, price: number) => void;
  onClose: () => void;
}

const ShopView: React.FC<ShopViewProps> = ({ player, onBuy, onClose }) => {
  const shopItems = Object.values(ITEMS).filter(i => i.category === 'pokeball' || i.category === 'medicine');

  return (
    <div className="absolute inset-0 bg-slate-950/95 z-[210] flex flex-col p-8 backdrop-blur-3xl animate-in slide-in-from-bottom-10 duration-300">
      <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
        <div>
          <h2 className="pixel-font text-4xl text-yellow-400 italic uppercase">Mart</h2>
          <p className="text-white/40 text-[10px] mt-1 tracking-widest uppercase">Egyenleged: {player.money} ₽</p>
        </div>
        <button onClick={onClose} className="bg-white text-black px-10 py-4 rounded-full pixel-font text-xs hover:bg-blue-500 hover:text-white transition-all shadow-xl">KILÉPÉS</button>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
        {shopItems.map(item => (
          <div key={item.id} className="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col justify-between hover:bg-white/10 transition-all">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-4xl">{item.category === 'pokeball' ? '🔴' : '💊'}</span>
                <span className="bg-yellow-500 text-black font-black px-3 py-1 rounded-lg text-xs">{item.price} ₽</span>
              </div>
              <h3 className="pixel-font text-white text-sm uppercase mb-2">{item.name}</h3>
              <p className="text-white/40 text-[10px] italic leading-relaxed mb-6">{item.description}</p>
            </div>
            <button 
              onClick={() => onBuy(item.id, item.price)}
              className="w-full py-4 bg-white text-black rounded-xl pixel-font text-[10px] hover:bg-yellow-500 transition-all font-black uppercase"
            >
              VÁSÁRLÁS
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShopView;
