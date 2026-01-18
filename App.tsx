
import React, { useState, useCallback, useEffect } from 'react';
import { GameState, Player, Pokemon, BiomeType, TimeOfDay, Season, ITEMS, SPAWN_RATES, LOOT_TABLES } from './types';
import { fetchPokemon, checkLevelUp, calculateStat } from './services/pokeApi';
import { audio } from './services/audioService';
import WorldView from './components/WorldView';
import BattleView from './components/BattleView';
import PokedexView from './components/PokedexView';
import PartyView from './components/PartyView';
import MapView from './components/MapView';
import CharacterCreator from './components/CharacterCreator';
import StarterSelect from './components/StarterSelect';
import BagView from './components/BagView';
import RadarView from './components/RadarView';
import PixelSprite from './components/PixelSprite';

export const MAP_DIM = 60;

// Biome Logic duplicated from WorldView to ensure UI/Radar sync without prop drilling complex objects
const SURFACE_BIOMES: BiomeType[] = [
  'FOREST', 'DESERT', 'JUNGLE', 'SWAMP', 'SNOWY_MOUNTAIN', 'WASTELAND', 
  'BAMBOO_GROVE', 'SAVANNA', 'MUSHROOM_FOREST', 'FLOWER_FIELD', 
  'INDUSTRIAL', 'GRAVEYARD', 'GRASSLAND', 'BEACH'
];

const getBiomeAt = (rx: number, rz: number, isUnderground: boolean): BiomeType => {
  if (rx === 0 && rz === 0) return 'TOWN';
  const seed = Math.abs(Math.floor(Math.sin(rx * 12.7 + rz * 93.3) * 10000));
  
  if (isUnderground) {
     const caveTypes: BiomeType[] = ['CAVE', 'CRYSTAL_CAVE', 'VOLCANO', 'ANCIENT_RUINS', 'RIFT_ZONE', 'MAGICAL_LAKE'];
     return caveTypes[seed % caveTypes.length];
  } else {
     return SURFACE_BIOMES[seed % SURFACE_BIOMES.length] as BiomeType;
  }
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  // Idő percekben: 0 - 1439 (24 óra)
  const [gameTime, setGameTime] = useState<number>(480); // Reggel 8:00 kezdés
  const [season, setSeason] = useState<Season>(Season.SUMMER);
  const [isWarping, setIsWarping] = useState(false);
  const [player, setPlayer] = useState<Player>({
    name: '',
    appearance: { base: 'boy', color: '#3b82f6' },
    party: [],
    inventory: { potion: 5, pokeball: 5 },
    materials: {},
    tms: [],
    defeatedLords: [],
    currentRegion: 'Kanto',
    routeX: 0,
    routeY: 0,
    visitedRoutes: ['0,0'],
    collectedLoots: [],
    defeatedTrainers: [],
    position: { x: 30, y: 30, direction: 'down', isInterior: false }, 
    pokedex: [],
    money: 1000,
    isUnderground: false
  });
  const [activeWildPokemon, setActiveWildPokemon] = useState<Pokemon | null>(null);
  const [currentBiome, setCurrentBiome] = useState<BiomeType>('TOWN');
  const [notification, setNotification] = useState<string | null>(null);

  // Folyamatos időmúlás: 1 valós másodperc = 2 játékperc
  useEffect(() => {
    const interval = setInterval(() => {
      setGameTime(prev => (prev + 1) % 1440);
    }, 500); 
    return () => clearInterval(interval);
  }, []);

  // Sync Current Biome with Player Location
  useEffect(() => {
    const newBiome = getBiomeAt(player.routeX, player.routeY, player.isUnderground);
    if (newBiome !== currentBiome) {
      setCurrentBiome(newBiome);
    }
  }, [player.routeX, player.routeY, player.isUnderground]);

  // Segédfüggvény a TimeOfDay enumhoz a kompatibilitás miatt
  const getTimeOfDay = (minutes: number): TimeOfDay => {
    if (minutes >= 300 && minutes < 480) return TimeOfDay.DAWN;
    if (minutes >= 480 && minutes < 1080) return TimeOfDay.DAY;
    if (minutes >= 1080 && minutes < 1260) return TimeOfDay.DUSK;
    return TimeOfDay.NIGHT;
  };

  useEffect(() => {
    if (gameState === GameState.START) audio.playMusic('title');
    else if (gameState === GameState.WORLD) audio.playMusic('world');
    else if (gameState === GameState.BATTLE) audio.playMusic('battle');
  }, [gameState]);

  useEffect(() => {
    if (gameState !== GameState.WORLD || isWarping) return;
    
    const currentRX = Math.floor(player.position.x / MAP_DIM);
    const currentRY = Math.floor(player.position.y / MAP_DIM);

    if (currentRX !== player.routeX || currentRY !== player.routeY) {
       setIsWarping(true);
       
       setPlayer(prev => {
         const routeId = `${currentRX},${currentRY}`;
         return {
           ...prev,
           routeX: currentRX,
           routeY: currentRY,
           visitedRoutes: prev.visitedRoutes.includes(routeId) ? prev.visitedRoutes : [...prev.visitedRoutes, routeId]
         };
       });

       setTimeout(() => {
         setIsWarping(false);
         showNotification(`Zóna: ${currentRX}, ${currentRY}`);
       }, 600);
    }
  }, [player.position.x, player.position.y, gameState, isWarping]);

  const showNotification = (msg: string) => { setNotification(msg); setTimeout(() => setNotification(null), 3000); };

  const handleEncounter = useCallback(async (incomingPokemon: Pokemon, biome: BiomeType) => {
    // biome is already updated via useEffect, but we set it here just in case of race conditions
    setCurrentBiome(biome);
    
    try {
        // Fetch full version (isOverworld = false default) to ensure moves are loaded
        // This fixes the issue where overworld pokemon have dummy moves
        const fullPokemon = await fetchPokemon(incomingPokemon.id, incomingPokemon.level);
        setActiveWildPokemon(fullPokemon);
        setGameState(GameState.BATTLE);
    } catch (e) {
        console.error("Failed to start battle", e);
        // Fallback to the incoming one if fetch fails (rare)
        setActiveWildPokemon(incomingPokemon);
        setGameState(GameState.BATTLE);
    }
  }, []);

  const onBattleEnd = (caught: boolean, updatedMon?: Pokemon) => {
    if (updatedMon) {
      setPlayer(prev => {
        // 1. Update the player's active pokemon (gained XP, took damage)
        const newParty = [...prev.party];
        newParty[0] = checkLevelUp(updatedMon);

        // 2. If caught, add the WILD pokemon to the party
        if (caught && activeWildPokemon) {
            // Create a deep copy of the wild pokemon to ensure it's a new instance
            const caughtPokemon = JSON.parse(JSON.stringify(activeWildPokemon));
            
            // Optional: Heal fully on catch? Or keep damage? Let's keep damage for realism.
            // But we ensure status is cleared or kept as is.
            caughtPokemon.status = activeWildPokemon.status;
            caughtPokemon.hp = activeWildPokemon.hp;

            newParty.push(caughtPokemon);
        }

        const newPokedex = caught && !prev.pokedex.includes(activeWildPokemon!.id) ? [...prev.pokedex, activeWildPokemon!.id] : prev.pokedex;
        
        return { ...prev, party: newParty, money: prev.money + 50, pokedex: newPokedex };
      });
      
      if (caught) {
          showNotification(`${activeWildPokemon?.name} hozzáadva a csapathoz!`);
      }
    }
    setActiveWildPokemon(null); setGameState(GameState.WORLD);
  };

  const handleAutoCollect = (x: number, y: number, biome: BiomeType) => {
    // Determine pool based on distance/level and biome
    const distance = Math.abs(player.routeX) + Math.abs(player.routeY);
    let pool = LOOT_TABLES.COMMON;

    if (distance > 15) pool = LOOT_TABLES.RARE;
    else if (distance > 5) pool = LOOT_TABLES.UNCOMMON;

    // Biome specific override chance (30%)
    if (Math.random() < 0.3 && LOOT_TABLES[biome]) {
        pool = LOOT_TABLES[biome];
    }

    const itemId = pool[Math.floor(Math.random() * pool.length)];
    const lootId = `${player.routeX},${player.routeY}_secret`; // Unique ID per chunk's secret

    // Random respawn time between 5 and 15 minutes
    const respawnTime = (Math.random() * 10 + 5) * 60 * 1000;

    setPlayer(prev => ({
        ...prev,
        inventory: { ...prev.inventory, [itemId]: (prev.inventory[itemId] || 0) + 1 },
        collectedLoots: [
            ...prev.collectedLoots.filter(l => l.id !== lootId), // Remove old entry if exists
            { 
                id: lootId,
                routeKey: `${prev.routeX},${prev.routeY}`, 
                x, 
                y, 
                collectedAt: Date.now(),
                respawnTime
            }
        ]
    }));

    audio.playSFX('click'); // Reuse click or find a generic pickup sound
    showNotification(`Megtaláltad: ${ITEMS[itemId]?.name || itemId.toUpperCase()}!`);
  };

  // Handle Cave Entry/Exit
  const handleCaveTransition = (entering: boolean) => {
    setIsWarping(true);
    setTimeout(() => {
        setPlayer(prev => ({ ...prev, isUnderground: entering }));
        setIsWarping(false);
        showNotification(entering ? "Beléptél a Barlangrendszerbe..." : "Visszatértél a Felszínre.");
    }, 1000);
  };

  const handleBagUseItem = (itemId: string) => {
      // Logic for using items from the bag outside of battle
      const item = ITEMS[itemId];
      if (!item) return;

      if (itemId === 'bottle-cap' || itemId === 'gold-bottle-cap') {
          if (player.party.length === 0) return;
          const leadMon = player.party[0]; // Apply to lead pokemon for simplicity

          if (itemId === 'gold-bottle-cap') {
              // Max All IVs
              const newIVs = { hp: 31, attack: 31, defense: 31, spAttack: 31, spDefense: 31, speed: 31 };
              const updatedMon = { ...leadMon, ivs: newIVs };
              // Re-calc stats
              updatedMon.maxHp = calculateStat(updatedMon.baseStats.hp, 31, updatedMon.evs.hp, updatedMon.level, true);
              updatedMon.stats.attack = calculateStat(updatedMon.baseStats.attack, 31, updatedMon.evs.attack, updatedMon.level);
              updatedMon.stats.defense = calculateStat(updatedMon.baseStats.defense, 31, updatedMon.evs.defense, updatedMon.level);
              updatedMon.stats.spAttack = calculateStat(updatedMon.baseStats.spAttack, 31, updatedMon.evs.spAttack, updatedMon.level);
              updatedMon.stats.spDefense = calculateStat(updatedMon.baseStats.spDefense, 31, updatedMon.evs.spDefense, updatedMon.level);
              updatedMon.stats.speed = calculateStat(updatedMon.baseStats.speed, 31, updatedMon.evs.speed, updatedMon.level);
              
              setPlayer(prev => ({
                  ...prev,
                  inventory: { ...prev.inventory, [itemId]: prev.inventory[itemId] - 1 },
                  party: [updatedMon, ...prev.party.slice(1)]
              }));
              showNotification(`${leadMon.name} ereje a maximumra nőtt!`);
              audio.playSFX('catch');
          } else {
              // Regular Bottle Cap - Boost one random non-maxed stat
              const keys = Object.keys(leadMon.ivs) as (keyof typeof leadMon.ivs)[];
              const nonMaxed = keys.filter(k => leadMon.ivs[k] < 31);
              
              if (nonMaxed.length === 0) {
                  showNotification(`${leadMon.name} már tökéletes!`);
                  return;
              }
              
              const randomKey = nonMaxed[Math.floor(Math.random() * nonMaxed.length)];
              const newIVs = { ...leadMon.ivs, [randomKey]: 31 };
              const updatedMon = { ...leadMon, ivs: newIVs };
              // Recalc specific stat
              if (randomKey === 'hp') {
                 updatedMon.maxHp = calculateStat(updatedMon.baseStats.hp, 31, updatedMon.evs.hp, updatedMon.level, true);
              } else {
                 updatedMon.stats[randomKey] = calculateStat(updatedMon.baseStats[randomKey], 31, updatedMon.evs[randomKey], updatedMon.level);
              }

              setPlayer(prev => ({
                  ...prev,
                  inventory: { ...prev.inventory, [itemId]: prev.inventory[itemId] - 1 },
                  party: [updatedMon, ...prev.party.slice(1)]
              }));
              showNotification(`${leadMon.name} ${(randomKey as string).toUpperCase()} IV-je maximalizálva!`);
              audio.playSFX('catch');
          }
      }
  };

  return (
    <div className="h-screen w-screen bg-black overflow-hidden relative text-white">
      {isWarping && (
        <div className="fixed inset-0 z-[1000] bg-black flex items-center justify-center animate-in fade-in duration-300">
           <div className="relative flex flex-col items-center">
              <div className="w-32 h-32 border-2 border-indigo-500/20 rounded-full animate-ping absolute" />
              <div className="pixel-font text-white text-[8px] animate-pulse tracking-[1em] uppercase">Belépés a Riftbe...</div>
           </div>
        </div>
      )}

      {notification && <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] bg-slate-900/90 backdrop-blur-xl border border-white/10 px-6 py-3 rounded-full shadow-2xl animate-in slide-in-from-top duration-300"><p className="pixel-font text-white text-[10px] uppercase tracking-tighter text-center">{notification}</p></div>}
      
      {gameState === GameState.START && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="glass-panel p-20 rounded-[4rem] text-center border-t-8 border-indigo-500">
            <h1 className="text-8xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-indigo-400 mb-4 uppercase text-center w-full">PokéRift 3D</h1>
            <div className="pixel-font text-[10px] text-indigo-300 tracking-[1em] uppercase mb-12 opacity-60">Infinite Horizons: Overworld Edition</div>
            <button onClick={() => { audio.unlock(); setGameState(GameState.CHARACTER_CREATOR); }} className="xy-button px-16 py-6 rounded-full font-black tracking-widest text-lg">KALAND KEZDÉSE</button>
          </div>
        </div>
      )}

      {gameState === GameState.CHARACTER_CREATOR && <CharacterCreator onFinish={(name, app) => { setPlayer(prev => ({ ...prev, name, appearance: app })); setGameState(GameState.STARTER_SELECT); }} />}
      {gameState === GameState.STARTER_SELECT && <StarterSelect onSelect={(p) => { setPlayer(prev => ({ ...prev, party: [p], pokedex: [p.id] })); setGameState(GameState.WORLD); }} />}
      
      {gameState === GameState.WORLD && (
        <WorldView 
          key={`world-${player.routeX}-${player.routeY}-${player.isUnderground}`}
          player={player} 
          setPlayer={setPlayer} 
          onEncounter={handleEncounter} 
          onTrainerBattle={() => {}} 
          onInteractNPC={() => {}} 
          onCollectItem={handleAutoCollect} 
          onCaveTransition={handleCaveTransition} // New Prop
          gameTime={gameTime} 
          season={season} 
          isWarping={isWarping}
        />
      )}

      {gameState === GameState.BATTLE && activeWildPokemon && <BattleView player={player} wildPokemon={activeWildPokemon} biome={currentBiome} onBattleEnd={onBattleEnd} inventory={player.inventory} useItem={() => {}} time={getTimeOfDay(gameTime)} />}
      {gameState === GameState.POKEDEX && <PokedexView caughtIds={player.pokedex} onClose={() => setGameState(GameState.WORLD)} />}
      {gameState === GameState.PARTY && <PartyView party={player.party} onClose={() => setGameState(GameState.WORLD)} onUpdateMoves={() => {}} />}
      {gameState === GameState.BAG && <BagView player={player} onClose={() => setGameState(GameState.WORLD)} onUseItem={handleBagUseItem} />}
      {gameState === GameState.MAP && <MapView player={player} onClose={() => setGameState(GameState.WORLD)} />}
      {gameState === GameState.RADAR && <RadarView biome={currentBiome} player={player} onClose={() => setGameState(GameState.WORLD)} />}

      {gameState === GameState.WORLD && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 flex gap-4 p-4 glass-panel rounded-full z-[100] shadow-2xl">
          <button onClick={() => setGameState(GameState.PARTY)} className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center hover:bg-blue-500 transition-all"><PixelSprite type="trainer_boy" size={32} /></button>
          <button onClick={() => setGameState(GameState.BAG)} className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center hover:bg-yellow-500 transition-all"><PixelSprite type="backpack" size={32} /></button>
          <button onClick={() => setGameState(GameState.POKEDEX)} className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center hover:bg-red-500 transition-all"><PixelSprite type="pokedex" size={32} /></button>
          <button onClick={() => setGameState(GameState.MAP)} className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center hover:bg-green-500 transition-all"><PixelSprite type="map" size={32} /></button>
          <button onClick={() => setGameState(GameState.RADAR)} className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center hover:bg-cyan-500 transition-all"><PixelSprite type="radar" size={32} /></button>
        </div>
      )}
    </div>
  );
};

export default App;
