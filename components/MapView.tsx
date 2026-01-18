
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Player, BIOMES, BiomeType } from '../types';
import PixelSprite from './PixelSprite';
import { MAP_DIM } from '../App';

interface MapViewProps {
  player: Player;
  onClose: () => void;
}

const MAP_RANGE = 20;

const MapView: React.FC<MapViewProps> = ({ player, onClose }) => {
  const [zoom, setZoom] = useState(0.6);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY < 0) setZoom(prev => Math.min(prev + 0.1, 3.0));
    else setZoom(prev => Math.max(prev - 0.1, 0.15));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mouseup', handleMouseUp);
      return () => window.removeEventListener('mouseup', handleMouseUp);
    }
  }, [isDragging]);

  // Updated to match WorldView logic
  const getEdgeConnection = (x: number, y: number, isVertical: boolean) => {
    if (x === 0 && y === 0) return true;
    if (isVertical && x === 0 && y === -1) return true;
    if (!isVertical && x === -1 && y === 0) return true;
    const h = Math.abs(Math.sin(x * 437.12 + y * 931.44 + (isVertical ? 32.1 : 0)) * 100);
    return h < 60;
  };

  const getBiomeAt = (rx: number, ry: number): BiomeType => {
    if (rx === 0 && ry === 0) return 'TOWN';
    const seed = Math.abs(Math.floor(Math.sin(rx * 12.7 + ry * 93.3) * 10000));
    const biomeList: BiomeType[] = ['FOREST', 'DESERT', 'CAVE', 'JUNGLE', 'SWAMP', 'SNOWY_MOUNTAIN', 'RIFT_ZONE', 'MAGICAL_LAKE', 'WASTELAND', 'BAMBOO_GROVE', 'SAVANNA', 'MUSHROOM_FOREST', 'FLOWER_FIELD', 'ANCIENT_RUINS', 'INDUSTRIAL', 'GRAVEYARD', 'GRASSLAND'];
    return biomeList[seed % biomeList.length] as BiomeType;
  };

  const getAreaName = (rx: number, ry: number, biome: BiomeType) => {
    const prefixes: Partial<Record<BiomeType, string[]>> = {
      FOREST: ['Suttogó', 'Smaragd', 'Ősi', 'Sötét', 'Árnyas'],
      DESERT: ['Végtelen', 'Arany', 'Perzselő', 'Kiszáradt', 'Néma'],
      TOWN: ['Békés', 'Kezdő', 'Rejtett', 'Hajnali', 'Csendes'],
      RIFT_ZONE: ['Anomália', 'Instabil', 'Időtlen', 'Zavaros', 'Kozmikus'],
      MAGICAL_LAKE: ['Tündöklő', 'Szent', 'Misztikus', 'Azúr', 'Holdfény'],
      CAVE: ['Mély', 'Visszhangzó', 'Sötét', 'Kristályos', 'Dohos'],
      JUNGLE: ['Sűrű', 'Trópusi', 'Esős', 'Vad', 'Burjánzó'],
      SWAMP: ['Ködös', 'Iszapos', 'Bűzös', 'Sötét', 'Lápos'],
      SNOWY_MOUNTAIN: ['Fagyos', 'Havas', 'Jeges', 'Rideg', 'Magas'],
      WASTELAND: ['Kietlen', 'Halott', 'Szeles', 'Puszta', 'Szürke'],
      BAMBOO_GROVE: ['Zöld', 'Csendes', 'Keleti', 'Szélfútta', 'Zen'],
      SAVANNA: ['Forró', 'Sárga', 'Nyílt', 'Vadon', 'Tüzes'],
      MUSHROOM_FOREST: ['Gombás', 'Színes', 'Pöttyös', 'Különös', 'Varázs'],
      FLOWER_FIELD: ['Illatos', 'Színpompás', 'Lágy', 'Békés', 'Tarka'],
      ANCIENT_RUINS: ['Elfeledett', 'Töredezett', 'Mágikus', 'Romos', 'Titkos'],
      INDUSTRIAL: ['Füstös', 'Acél', 'Olajos', 'Zajos', 'Kormos'],
      GRAVEYARD: ['Kísérteties', 'Néma', 'Hideg', 'Sötét', 'Végső'],
      GRASSLAND: ['Vadvirágos', 'Szabad', 'Széles', 'Lankás', 'Zöldellő']
    };
    const suffixes: Partial<Record<BiomeType, string[]>> = {
      FOREST: ['Liget', 'Rengeteg', 'Erdő', 'Berek', 'Vadon'],
      DESERT: ['Dűne', 'Sivatag', 'Homok', 'Pusztaság', 'Sík'],
      TOWN: ['Völgy', 'Falu', 'Telep', 'Központ', 'Közösség'],
      RIFT_ZONE: ['Zóna', 'Rift', 'Szakadás', 'Üreg', 'Tér'],
      MAGICAL_LAKE: ['Tó', 'Forrás', 'Medence', 'Öböl', 'Víz'],
      CAVE: ['Barlang', 'Kripta', 'Járat', 'Tárna', 'Üreg'],
      JUNGLE: ['Dzsungel', 'Őserdő', 'Bozótos', 'Liget', 'Vadon'],
      SWAMP: ['Mocsár', 'Láp', 'Ingovány', 'Dagonyázó', 'Vízenyő'],
      SNOWY_MOUNTAIN: ['Bérc', 'Hegycsúcs', 'Hágó', 'Fennsík', 'Gerinc'],
      WASTELAND: ['Pusztaság', 'Sivatag', 'Síkság', 'Üresség', 'Völgy'],
      BAMBOO_GROVE: ['Bambuszos', 'Liget', 'Kert', 'Vadon', 'Erdő'],
      SAVANNA: ['Szavanna', 'Puszta', 'Mező', 'Legelő', 'Hant'],
      MUSHROOM_FOREST: ['Gombás', 'Rengeteg', 'Telep', 'Erdő', 'Liget'],
      FLOWER_FIELD: ['Rét', 'Mező', 'Kert', 'Völgy', 'Lankás'],
      ANCIENT_RUINS: ['Romok', 'Templom', 'Emlékmű', 'Labirintus', 'Hely'],
      INDUSTRIAL: ['Zóna', 'Gyártelep', 'Raktár', 'Városrész', 'Műhely'],
      GRAVEYARD: ['Temető', 'Kripta', 'Sírhant', 'Nyughely', 'Ház'],
      GRASSLAND: ['Rét', 'Legelő', 'Síkság', 'Völgy', 'Mező']
    };
    const hash = Math.abs(rx * 31 + ry * 17);
    const prefList = prefixes[biome] || ['Ismeretlen'];
    const suffList = suffixes[biome] || ['Vidék'];
    return `${prefList[hash % prefList.length]} ${suffList[hash % suffList.length]}`;
  };

  const gridRange = useMemo(() => {
    const cells = [];
    for (let y = -MAP_RANGE; y <= MAP_RANGE; y++) {
      for (let x = -MAP_RANGE; x <= MAP_RANGE; x++) {
        const isVisited = player.visitedRoutes.includes(`${x},${y}`);
        const isCurrent = player.routeX === x && player.routeY === y;
        
        if (isVisited || isCurrent) {
          const biome = getBiomeAt(x, y);
          const name = getAreaName(x, y, biome);
          cells.push({ x, y, biome, name, isVisited, isCurrent, visible: true });
        } else {
          cells.push({ x, y, visible: false });
        }
      }
    }
    return cells;
  }, [player.visitedRoutes, player.routeX, player.routeY]);

  return (
    <div className="absolute inset-0 bg-slate-950 z-[200] flex flex-col p-8 backdrop-blur-3xl animate-in zoom-in-95 duration-300 select-none overflow-hidden" onWheel={handleWheel}>
      <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-6 z-10">
        <div>
          <h2 className="pixel-font text-4xl text-purple-400 italic tracking-tighter uppercase">Rift Atlas</h2>
          <p className="text-white/40 text-[10px] mt-1 tracking-widest uppercase">
            A térkép csak a már felfedezett Rift-régiókat mutatja.
          </p>
        </div>
        <div className="flex gap-4">
           <button 
             onClick={() => setOffset({ x: -player.routeX * 180, y: -player.routeY * 180 })} 
             className="bg-white/10 text-white px-6 py-4 rounded-full pixel-font text-[10px] hover:bg-white/20 transition-all"
           >
             SAJÁT POZÍCIÓ
           </button>
           <button onClick={onClose} className="bg-white text-black px-10 py-4 rounded-full pixel-font text-xs hover:bg-purple-500 hover:text-white transition-all shadow-xl">BEZÁRÁS</button>
        </div>
      </div>

      <div 
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing bg-black rounded-3xl border border-white/5"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        <div 
          className="absolute inset-0 flex items-center justify-center transition-transform duration-75" 
          style={{ transform: `scale(${zoom}) translate(${offset.x}px, ${offset.y}px)` }}
        >
          <div 
            className="relative" 
            style={{ 
              display: 'grid', 
              gridTemplateColumns: `repeat(${MAP_RANGE * 2 + 1}, 140px)`,
              gridTemplateRows: `repeat(${MAP_RANGE * 2 + 1}, 140px)`,
              gap: '40px' 
            }}
          >
            {gridRange.map((cell, idx) => {
              if (!cell.visible) return <div key={`empty-${idx}`} className="w-full h-full" />;

              const isVisited = (x: number, y: number) => player.visitedRoutes.includes(`${x},${y}`) || (player.routeX === x && player.routeY === y);
              
              // Edge Logic: Check if connection exists to the East or South
              // getEdgeConnection(x, y, false) -> connection to (x+1, y)
              // getEdgeConnection(x, y, true) -> connection to (x, y+1)
              const roadEast = getEdgeConnection(cell.x!, cell.y!, false) && isVisited(cell.x! + 1, cell.y!);
              const roadSouth = getEdgeConnection(cell.x!, cell.y!, true) && isVisited(cell.x!, cell.y! + 1);

              return (
                <div key={`${cell.x}-${cell.y}`} className="relative w-full h-full">
                  {roadEast && (
                    <div className="absolute top-1/2 left-[100%] w-[40px] h-4 -translate-y-1/2 z-0">
                      <div className="w-full h-1 mt-1.5 bg-purple-400/30" />
                    </div>
                  )}
                  {roadSouth && (
                    <div className="absolute left-1/2 top-[100%] w-4 h-[40px] -translate-x-1/2 z-0">
                      <div className="h-full w-1 ml-1.5 bg-purple-400/30" />
                    </div>
                  )}

                  <div 
                    className={`relative w-full h-full rounded-3xl border-2 p-4 flex flex-col items-center justify-between transition-all duration-500 overflow-hidden z-10 
                      ${cell.isCurrent ? 'border-purple-400 bg-purple-400/20 shadow-[0_0_40px_rgba(168,85,247,0.4)] scale-105' : 'border-white/20 bg-white/5'}`}
                  >
                    <div className="absolute inset-0 opacity-10" style={{ backgroundColor: BIOMES[cell.biome!]?.color }} />
                    <div className={`z-10 transition-all duration-300 ${zoom < 0.3 ? 'scale-0' : 'scale-100'}`}>
                      <PixelSprite type={BIOMES[cell.biome!]?.spriteType || 'star'} size={56} />
                    </div>
                    <div className={`text-center z-10 transition-all duration-300 ${zoom < 0.5 ? 'opacity-0' : 'opacity-100'}`}>
                       <div className="text-[8px] font-black uppercase truncate w-full text-white">
                         {cell.name}
                       </div>
                       <div className="text-[6px] pixel-font text-white/30 mt-1">{cell.x}, {cell.y}</div>
                    </div>
                    {cell.isCurrent && (
                      <div className="absolute inset-0 border-4 border-purple-400 rounded-3xl animate-pulse pointer-events-none" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-8 text-[10px] pixel-font text-white/30 uppercase tracking-widest bg-black/40 p-4 rounded-2xl border border-white/5">
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-purple-400 rounded-full" /> Jelenlegi tartózkodás</div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-white/40 rounded-sm" /> Felfedezett zóna</div>
      </div>
    </div>
  );
};

export default MapView;
