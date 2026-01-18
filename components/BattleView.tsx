
import React, { useState, useEffect, useRef } from 'react';
import { Player, Pokemon, Move, BiomeType, TimeOfDay, ITEMS, TYPE_COLORS } from '../types';
import { audio } from '../services/audioService';
import { calculateDamage } from '../services/battleLogic';
import BagView from './BagView';
import PartyView from './PartyView';

interface BattleViewProps {
  player: Player;
  wildPokemon: Pokemon;
  biome: BiomeType;
  onBattleEnd: (caught: boolean, updatedMon?: Pokemon) => void;
  inventory: Record<string, number>;
  useItem: (itemId: string, target?: Pokemon) => void;
  time: TimeOfDay;
}

// Advanced Biome Styling Configuration
const BIOME_STYLES: Record<string, { sky: string, ground: string, platform: string }> = {
  GRASSLAND: { sky: 'bg-gradient-to-b from-cyan-300 to-blue-200', ground: 'bg-gradient-to-b from-green-400 to-green-600', platform: 'bg-green-800/60' },
  FOREST: { sky: 'bg-gradient-to-b from-emerald-800 to-emerald-600', ground: 'bg-gradient-to-b from-green-800 to-green-950', platform: 'bg-black/60' },
  DESERT: { sky: 'bg-gradient-to-b from-blue-300 to-yellow-100', ground: 'bg-gradient-to-b from-yellow-200 to-orange-300', platform: 'bg-yellow-800/40' },
  WATER: { sky: 'bg-gradient-to-b from-blue-400 to-blue-200', ground: 'bg-gradient-to-b from-blue-500 to-blue-700', platform: 'bg-blue-900/50' },
  CAVE: { sky: 'bg-gradient-to-b from-gray-800 to-gray-700', ground: 'bg-gradient-to-b from-gray-700 to-gray-900', platform: 'bg-black/70' },
  SNOWY_MOUNTAIN: { sky: 'bg-gradient-to-b from-slate-300 to-white', ground: 'bg-gradient-to-b from-slate-100 to-slate-300', platform: 'bg-slate-500/30' },
  VOLCANO: { sky: 'bg-gradient-to-b from-red-900 to-orange-800', ground: 'bg-gradient-to-b from-orange-900 to-red-950', platform: 'bg-red-950/70' },
  CITY: { sky: 'bg-gradient-to-b from-slate-600 to-slate-400', ground: 'bg-gradient-to-b from-gray-400 to-gray-500', platform: 'bg-gray-800/50' },
  TOWN: { sky: 'bg-gradient-to-b from-blue-300 to-white', ground: 'bg-gradient-to-b from-green-300 to-green-500', platform: 'bg-green-900/40' },
  INDUSTRIAL: { sky: 'bg-gradient-to-b from-gray-600 to-gray-400', ground: 'bg-gradient-to-b from-slate-600 to-slate-800', platform: 'bg-black/50' },
  // Fallbacks
  DEFAULT: { sky: 'bg-gradient-to-b from-sky-300 to-sky-100', ground: 'bg-gradient-to-b from-green-300 to-green-500', platform: 'bg-green-900/40' }
};

type BattlePhase = 'INTRO_ZOOM' | 'WILD_APPEAR' | 'PLAYER_THROW' | 'BATTLE_ACTIVE' | 'VICTORY' | 'DEFEAT';
type VfxType = 'PHYSICAL' | 'BEAM' | 'PROJECTILE' | 'AREA' | 'STATUS_UP' | 'STATUS_DOWN' | 'HEAL' | 'THUNDER' | 'POWDER' | 'CATCH';

interface ActiveVFX {
    type: VfxType;
    color: string;
    source: 'player' | 'enemy';
}

const BattleView: React.FC<BattleViewProps> = ({ player, wildPokemon, biome, onBattleEnd, inventory, useItem, time }) => {
  const [playerMon, setPlayerMon] = useState<Pokemon>(JSON.parse(JSON.stringify(player.party[0])));
  const [wildMon, setWildMon] = useState<Pokemon>(JSON.parse(JSON.stringify(wildPokemon)));
  const [log, setLog] = useState<string[]>(['']);
  const [isTurn, setIsTurn] = useState(false);
  const [view, setView] = useState<'main' | 'fight' | 'other' | 'bag' | 'party'>('main');
  
  // Animation States
  const [battlePhase, setBattlePhase] = useState<BattlePhase>('INTRO_ZOOM');
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'attack' | 'hit' | 'throw'>('idle');
  const [wildAnim, setWildAnim] = useState<'idle' | 'attack' | 'hit' | 'captured'>('idle');
  
  // VFX State
  const [activeVfx, setActiveVfx] = useState<ActiveVFX | null>(null);

  const theme = BIOME_STYLES[biome] || BIOME_STYLES.DEFAULT;

  // --- CINEMATIC INTRO SEQUENCE ---
  useEffect(() => {
    const sequence = async () => {
        setLog([""]);
        await new Promise(r => setTimeout(r, 1500));
        
        setBattlePhase('WILD_APPEAR');
        setLog([`Egy vad ${wildPokemon.name.toUpperCase()} előbukkant!`]);
        audio.playSFX('encounter');
        
        await new Promise(r => setTimeout(r, 1000));
        audio.playCry(wildPokemon.cries?.latest);
        setWildAnim('attack');
        await new Promise(r => setTimeout(r, 500));
        setWildAnim('idle');

        await new Promise(r => setTimeout(r, 1000));

        setBattlePhase('PLAYER_THROW');
        setLog([`Menj, ${playerMon.name.toUpperCase()}!`]);
        
        await new Promise(r => setTimeout(r, 600));
        setActiveVfx({ type: 'CATCH', color: '#fff', source: 'player' }); // Spawn flash
        audio.playSFX('catch');
        
        await new Promise(r => setTimeout(r, 200));
        audio.playCry(playerMon.cries?.latest);
        
        await new Promise(r => setTimeout(r, 1500));
        setActiveVfx(null);

        setBattlePhase('BATTLE_ACTIVE');
        setIsTurn(true);
        setLog([`Mit tesz ${playerMon.name}?`]);
    };

    sequence();
  }, []);

  // --- ANIMATION LOGIC ENGINE ---
  const determineVfxType = (move: Move): VfxType => {
      const name = move.name.toLowerCase();
      
      if (move.category === 'status') {
          if (name.includes('heal') || name.includes('recover') || name.includes('synthesis')) return 'HEAL';
          if (move.effect?.target === 'self') return 'STATUS_UP';
          if (name.includes('powder') || name.includes('spore')) return 'POWDER';
          return 'STATUS_DOWN';
      }

      // Keyword matching for Special/Physical variations
      if (name.includes('beam') || name.includes('ray') || name.includes('blast') || name.includes('pump') || name.includes('thrower')) return 'BEAM';
      if (name.includes('ball') || name.includes('pulse') || name.includes('star') || name.includes('shot') || name.includes('bomb')) return 'PROJECTILE';
      if (name.includes('thunder') || name.includes('bolt') || name.includes('shock')) return 'THUNDER';
      if (name.includes('wave') || name.includes('surf') || name.includes('quake') || name.includes('storm') || name.includes('wind')) return 'AREA';
      if (name.includes('punch') || name.includes('kick') || name.includes('claw') || name.includes('scratch') || name.includes('bite') || name.includes('tackle')) return 'PHYSICAL';

      // Fallback based on category
      return move.category === 'special' ? 'PROJECTILE' : 'PHYSICAL';
  };

  const playMoveAnimation = async (attacker: 'player' | 'enemy', move: Move) => {
      const vfxType = determineVfxType(move);
      const color = TYPE_COLORS[move.type.toLowerCase()] || '#ffffff';
      
      // 1. Attacker Charge Up
      if (attacker === 'player') setPlayerAnim('attack');
      else setWildAnim('attack');
      
      await new Promise(r => setTimeout(r, 200));
      
      // 2. Launch VFX
      setActiveVfx({ type: vfxType, color, source: attacker });
      
      // SFX Trigger based on type
      if (vfxType === 'PHYSICAL') audio.playSFX('hit');
      else audio.playSFX('catch'); // Placeholder for beam sound
      
      // Duration depends on animation type
      const impactDelay = vfxType === 'BEAM' ? 400 : vfxType === 'PROJECTILE' ? 600 : 300;
      
      await new Promise(r => setTimeout(r, impactDelay));

      // 3. Target Hit Reaction
      if (attacker === 'player') setWildAnim('hit');
      else setPlayerAnim('hit');
      
      audio.playSFX('hit'); // Impact sound

      await new Promise(r => setTimeout(r, 500));
      
      // Cleanup
      setActiveVfx(null);
      setPlayerAnim('idle');
      setWildAnim('idle');
  };

  const handleMove = async (move: Move) => {
    if (!isTurn || battlePhase !== 'BATTLE_ACTIVE') return;
    setIsTurn(false); setView('main');
    
    // --- PLAYER TURN ---
    setLog([`${playerMon.name.toUpperCase()} használja: ${move.name.toUpperCase()}!`]);
    await playMoveAnimation('player', move);

    // Logic & HP Update
    const res = calculateDamage(playerMon, wildMon, move);
    setWildMon(prev => ({ ...prev, hp: Math.max(0, prev.hp - res.damage) }));
    
    if (res.messages.length > 0) {
        await new Promise(r => setTimeout(r, 400));
        setLog(res.messages);
    }

    // Check Faint
    if (wildMon.hp - res.damage <= 0) {
      await new Promise(r => setTimeout(r, 1000));
      setWildAnim('captured');
      setLog([`A vad ${wildMon.name.toUpperCase()} elájult!`]);
      audio.playSFX('faint');
      await new Promise(r => setTimeout(r, 1500));
      onBattleEnd(false, { ...playerMon, exp: playerMon.exp + 100 });
      return;
    }

    // --- ENEMY TURN ---
    await new Promise(r => setTimeout(r, 1000));
    const wildMove = wildMon.moves[Math.floor(Math.random() * wildMon.moves.length)];
    setLog([`Ellenség ${wildMon.name.toUpperCase()} használja: ${wildMove.name.toUpperCase()}!`]);
    
    await playMoveAnimation('enemy', wildMove);
    
    const wRes = calculateDamage(wildMon, playerMon, wildMove);
    setPlayerMon(prev => ({ ...prev, hp: Math.max(0, prev.hp - wRes.damage) }));
    
    if (playerMon.hp - wRes.damage <= 0) {
      await new Promise(r => setTimeout(r, 1000));
      setPlayerAnim('hit');
      setLog([`${playerMon.name.toUpperCase()} elájult...`]);
      audio.playSFX('faint');
      await new Promise(r => setTimeout(r, 1500));
      onBattleEnd(false); 
      return;
    }
    
    setIsTurn(true);
  };

  const attemptCatch = async (ballType: string) => {
      if (!isTurn || battlePhase !== 'BATTLE_ACTIVE') return;
      setIsTurn(false); setView('main');
      
      setLog([`${player.name} eldobott egy ${ITEMS[ballType].name}-t!`]);
      setPlayerAnim('throw');
      
      const ballEl = document.getElementById('thrown-ball');
      if (ballEl) {
          ballEl.style.display = 'block';
          ballEl.style.animation = 'throwBall 1s cubic-bezier(0,0,0.2,1) forwards';
      }

      await new Promise(r => setTimeout(r, 1000));
      if (ballEl) ballEl.style.display = 'none';
      setPlayerAnim('idle');

      setWildAnim('captured'); 
      setActiveVfx({ type: 'CATCH', color: '#fff', source: 'player' }); // Reuse catch flash
      audio.playSFX('catch');
      
      const catchRate = 0.5;
      const hpPercent = wildMon.hp / wildMon.maxHp;
      const chance = ((1 - hpPercent) * 0.5) + (catchRate * 0.5);
      
      await new Promise(r => setTimeout(r, 2000)); 
      setActiveVfx(null);

      if (Math.random() < chance) {
          audio.playSFX('click');
          setLog([`Sikerült! ${wildMon.name.toUpperCase()} elkapva!`]);
          await new Promise(r => setTimeout(r, 2000));
          onBattleEnd(true, playerMon);
      } else {
          setLog([`${wildMon.name.toUpperCase()} kiszabadult!`]);
          setWildAnim('idle'); 
          await new Promise(r => setTimeout(r, 1000));
          setIsTurn(true); 
      }
  };

  // --- VFX RENDERER COMPONENT ---
  const renderVFX = () => {
      if (!activeVfx) return null;
      const { type, color, source } = activeVfx;
      const isPlayer = source === 'player';
      
      // Coordinates for effects
      // Player Base: Left: 20%, Bottom: 20%
      // Enemy Base: Right: 20%, Top: 30%
      
      const targetStyle = isPlayer 
        ? { right: '20%', top: '25%' }  // Enemy Position
        : { left: '20%', bottom: '25%' }; // Player Position
        
      const sourceStyle = isPlayer
        ? { left: '25%', bottom: '30%' } // Player Position
        : { right: '25%', top: '25%' };  // Enemy Position

      switch (type) {
          case 'BEAM':
              return (
                  <div 
                      className="absolute h-16 origin-left bg-white blur-md z-[120]"
                      style={{
                          left: isPlayer ? '20%' : 'auto',
                          right: isPlayer ? 'auto' : '20%',
                          bottom: isPlayer ? '35%' : 'auto',
                          top: isPlayer ? 'auto' : '30%',
                          width: '0%',
                          backgroundColor: color,
                          boxShadow: `0 0 20px ${color}`,
                          transform: isPlayer ? 'rotate(-15deg)' : 'rotate(165deg)',
                          animation: 'beamShoot 0.4s ease-out forwards'
                      }}
                  />
              );
          case 'PROJECTILE':
              return (
                  <div 
                      className="absolute w-12 h-12 rounded-full z-[120] blur-sm"
                      style={{
                          backgroundColor: color,
                          boxShadow: `0 0 15px ${color}, inset 0 0 10px white`,
                          animation: isPlayer ? 'projectilePlayer 0.6s linear forwards' : 'projectileEnemy 0.6s linear forwards'
                      }}
                  />
              );
          case 'PHYSICAL':
              return (
                  <div 
                      className="absolute w-32 h-32 z-[120]"
                      style={{
                          ...targetStyle,
                          transform: 'translate(-50%, -50%)',
                      }}
                  >
                      <div className="w-full h-full bg-white opacity-0" style={{ 
                          animation: 'slash 0.3s ease-out forwards',
                          clipPath: 'polygon(0 0, 100% 0, 100% 10%, 0 100%)',
                          backgroundColor: color
                      }} />
                      <div className="absolute inset-0 bg-white opacity-0" style={{ 
                          animation: 'slash 0.3s ease-out 0.1s forwards',
                          clipPath: 'polygon(100% 0, 0 100%, 10% 100%, 100% 10%)',
                          backgroundColor: color,
                          transform: 'rotate(90deg)'
                      }} />
                  </div>
              );
          case 'THUNDER':
               return (
                  <div className="absolute w-24 h-96 z-[120]" style={{ ...targetStyle, transform: 'translate(-50%, -80%)' }}>
                       <div className="w-full h-full bg-yellow-400" style={{ 
                           clipPath: 'polygon(40% 0%, 60% 0%, 30% 40%, 70% 40%, 20% 100%, 80% 100%, 40% 60%, 90% 60%)',
                           animation: 'thunderStrike 0.4s ease-in-out',
                           boxShadow: `0 0 30px ${color}`
                       }} />
                  </div>
               );
          case 'AREA':
               return (
                   <div className="absolute inset-0 z-[110] opacity-50 mix-blend-overlay" style={{ backgroundColor: color, animation: 'pulseArea 0.8s ease-out' }} />
               );
          case 'POWDER':
              return (
                  <div className="absolute w-40 h-40 z-[120] flex flex-wrap gap-2 justify-center content-center" style={{ ...targetStyle, transform: 'translate(-50%, -50%)' }}>
                      {[...Array(8)].map((_, i) => (
                          <div key={i} className="w-4 h-4 rounded-full animate-ping" style={{ backgroundColor: color, animationDelay: `${i * 0.1}s` }} />
                      ))}
                  </div>
              );
          case 'STATUS_UP':
          case 'HEAL':
              return (
                  <div className="absolute w-20 h-40 z-[120] flex justify-center" style={{ ...sourceStyle, transform: 'translate(-50%, -50%)' }}>
                      <div className="w-full h-full flex flex-col items-center justify-end">
                          {[...Array(5)].map((_, i) => (
                              <div key={i} className="text-2xl font-bold animate-bounce" style={{ color: color, animationDelay: `${i * 0.1}s` }}>
                                  {type === 'HEAL' ? '💚' : '⬆️'}
                              </div>
                          ))}
                      </div>
                  </div>
              );
           case 'CATCH':
               return (
                   <div className="absolute w-[300px] h-[300px] bg-white rounded-full z-[150]" style={{ 
                       ...targetStyle, 
                       transform: 'translate(-50%, -50%)',
                       animation: 'flashPop 0.4s ease-out forwards'
                   }} />
               );
          default:
              return null;
      }
  };

  return (
    <div className="absolute inset-0 z-[100] bg-black flex flex-col font-mono select-none overflow-hidden animate-in fade-in duration-700">
      
      <style>{`
        @keyframes grassZoom {
          0% { transform: scale(1) translateY(0); opacity: 1; }
          100% { transform: scale(5) translateY(100%); opacity: 0; }
        }
        @keyframes playerSpawn {
          0% { transform: scale(0); opacity: 0; }
          60% { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(1.25); opacity: 1; }
        }
        @keyframes ballTossEnter {
          0% { bottom: -50px; left: -50px; transform: rotate(0deg) scale(1); }
          100% { bottom: 25%; left: 25%; transform: rotate(360deg) scale(0.5); }
        }
        @keyframes flashPop {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
          50% { transform: translate(-50%, -50%) scale(2); opacity: 0.8; }
          100% { transform: translate(-50%, -50%) scale(3); opacity: 0; }
        }
        @keyframes attackLunge {
          0% { transform: translate(0, 0) scale(1.25); }
          50% { transform: translate(60px, -20px) scale(1.4); }
          100% { transform: translate(0, 0) scale(1.25); }
        }
        @keyframes enemyAttackLunge {
          0% { transform: translate(0, 0); }
          50% { transform: translate(-60px, 20px); }
          100% { transform: translate(0, 0); }
        }
        @keyframes damageShake {
          0% { transform: translate(0, 0) scale(1.25); filter: brightness(1); }
          20% { transform: translate(-10px, 0) scale(1.25); filter: brightness(5) sepia(1) hue-rotate(-50deg) saturate(5); }
          40% { transform: translate(10px, 0) scale(1.25); filter: brightness(1); }
          60% { transform: translate(-10px, 0) scale(1.25); }
          80% { transform: translate(10px, 0) scale(1.25); }
          100% { transform: translate(0, 0) scale(1.25); }
        }
        @keyframes enemyDamageShake {
           0% { transform: translate(0, 0); filter: brightness(1); }
           20% { transform: translate(10px, 0); filter: brightness(10); }
           40% { transform: translate(-10px, 0); filter: brightness(1); }
           60% { transform: translate(10px, 0); }
           80% { transform: translate(-10px, 0); }
           100% { transform: translate(0, 0); }
        }
        @keyframes throwBall {
            0% { bottom: 20%; left: 20%; transform: scale(0.5); }
            50% { bottom: 60%; left: 50%; transform: scale(1.2); }
            100% { bottom: 45%; left: 75%; transform: scale(0.5); }
        }
        /* NEW VFX ANIMATIONS */
        @keyframes beamShoot {
            0% { width: 0%; opacity: 0; }
            20% { width: 20%; opacity: 1; }
            100% { width: 150%; opacity: 0; }
        }
        @keyframes projectilePlayer {
            0% { left: 25%; bottom: 30%; transform: scale(0.5); }
            100% { left: 80%; bottom: 75%; transform: scale(1.5); }
        }
        @keyframes projectileEnemy {
            0% { right: 25%; top: 25%; transform: scale(0.5); }
            100% { right: 80%; top: 60%; transform: scale(1.5); }
        }
        @keyframes slash {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
            50% { opacity: 1; transform: translate(-50%, -50%) scale(1.2); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(1.5); }
        }
        @keyframes thunderStrike {
            0% { height: 0%; opacity: 0; }
            10% { height: 100%; opacity: 1; }
            30% { opacity: 0; }
            40% { opacity: 1; }
            100% { opacity: 0; }
        }
        @keyframes pulseArea {
            0% { opacity: 0; transform: scale(0.8); }
            50% { opacity: 0.6; transform: scale(1); }
            100% { opacity: 0; transform: scale(1.2); }
        }
      `}</style>

      {/* Intro Overlay: Grass Zoom */}
      {battlePhase === 'INTRO_ZOOM' && (
        <div className="absolute inset-0 z-[130] pointer-events-none overflow-hidden flex items-end justify-center">
            <div className="w-[120%] h-[120%] bg-gradient-to-t from-green-900 via-green-600 to-transparent" style={{ animation: 'grassZoom 1.5s ease-in forwards' }} />
            <div className="absolute bottom-0 w-full h-full flex justify-between">
                <div className="w-1/3 h-full bg-green-800/80 transform -skew-x-12 origin-bottom" style={{ animation: 'grassZoom 1.4s ease-in forwards' }} />
                <div className="w-1/3 h-full bg-green-700/80 transform skew-x-12 origin-bottom" style={{ animation: 'grassZoom 1.6s ease-in forwards' }} />
            </div>
        </div>
      )}

      {/* VFX Layer */}
      {renderVFX()}

      {/* Intro Player Ball Toss (Visible during PLAYER_THROW phase) */}
      {battlePhase === 'PLAYER_THROW' && (
          <div className="absolute z-[105] text-4xl" style={{ animation: 'ballTossEnter 0.6s cubic-bezier(0,0,0.2,1) forwards' }}>
              🔴
          </div>
      )}

      {/* Thrown Ball (Used for Catching mechanic) */}
      <div id="thrown-ball" className="absolute z-[110] hidden text-4xl">🔴</div>

      {/* --- STAGE AREA --- */}
      <div className="relative h-[65%] w-full overflow-hidden">
         {/* Background Layer: Sky */}
         <div className={`absolute inset-0 h-[50%] ${theme.sky}`} />
         {/* Background Layer: Ground */}
         <div className={`absolute bottom-0 w-full h-[65%] ${theme.ground} transform origin-bottom skew-x-12 scale-125`} />
         
         {/* Horizon Line Blend */}
         <div className="absolute top-[35%] w-full h-[15%] bg-gradient-to-b from-transparent to-black/20 blur-md" />

         {/* --- ENEMY SIDE (Top Right) --- */}
         <div className={`absolute top-[12%] right-[10%] w-64 h-64 flex flex-col items-center justify-end transition-transform duration-1000 ${battlePhase === 'INTRO_ZOOM' ? 'translate-x-[200%] opacity-0' : 'translate-x-0 opacity-100'}`}>
            {/* Enemy Platform */}
            <div className={`absolute bottom-6 w-48 h-12 rounded-[100%] ${theme.platform} blur-sm transform scale-y-75`} />
            
            {/* Enemy Sprite */}
            <img 
               src={wildMon.sprites.front} 
               className={`w-48 h-48 object-contain drop-shadow-xl z-10 rendering-pixelated mb-6
                  ${wildAnim === 'captured' ? 'opacity-0 scale-0 transition-all duration-500' : ''}
                  ${wildAnim === 'idle' ? 'animate-float' : ''}
               `}
               style={{
                   animation: wildAnim === 'attack' ? 'enemyAttackLunge 0.3s forwards' : wildAnim === 'hit' ? 'enemyDamageShake 0.5s forwards' : undefined
               }}
               alt={wildMon.name}
            />
            
            {/* Enemy HUD */}
            <div className={`absolute -top-6 -left-64 bg-white/90 border-2 border-gray-700 rounded-lg p-3 w-56 shadow-lg z-20 transition-opacity duration-500 ${battlePhase === 'BATTLE_ACTIVE' ? 'opacity-100' : 'opacity-0'}`}>
               <div className="flex justify-between items-end mb-1">
                   <span className="font-bold text-gray-800 text-sm">{wildMon.name.toUpperCase()}</span>
                   <span className="text-xs text-gray-600">Lv{wildMon.level}</span>
               </div>
               <div className="w-full h-3 bg-gray-300 rounded-full overflow-hidden border border-gray-400">
                  <div 
                    className={`h-full transition-all duration-500 ${wildMon.hp / wildMon.maxHp < 0.2 ? 'bg-red-500' : (wildMon.hp / wildMon.maxHp < 0.5 ? 'bg-yellow-500' : 'bg-green-500')}`} 
                    style={{ width: `${(wildMon.hp/wildMon.maxHp)*100}%` }} 
                  />
               </div>
            </div>
         </div>

         {/* --- PLAYER SIDE (Bottom Left) --- */}
         <div className="absolute bottom-[2%] left-[10%] w-80 h-80 flex flex-col items-center justify-end">
            {/* Player Platform (Only visible after intro) */}
            <div className={`absolute bottom-8 w-64 h-16 rounded-[100%] ${theme.platform} blur-sm transform scale-y-75 transition-opacity duration-1000 ${battlePhase === 'BATTLE_ACTIVE' ? 'opacity-100' : 'opacity-0'}`} />
            
            {/* Player Sprite (Back) */}
            {battlePhase !== 'INTRO_ZOOM' && battlePhase !== 'WILD_APPEAR' && (
                <img 
                src={playerMon.sprites.back} 
                className={`w-64 h-64 object-contain drop-shadow-2xl z-20 rendering-pixelated mb-8 origin-bottom
                    ${playerAnim === 'throw' ? 'translate-x-10' : ''}
                `}
                style={{
                    transform: 'scale(1.25)', // Base scale
                    // Use playerSpawn animation during PLAYER_THROW phase
                    animation: battlePhase === 'PLAYER_THROW' 
                        ? 'playerSpawn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) 0.6s backwards' 
                        : playerAnim === 'attack' ? 'attackLunge 0.3s forwards' : playerAnim === 'hit' ? 'damageShake 0.5s forwards' : undefined
                }}
                alt={playerMon.name}
                />
            )}

            {/* Player HUD */}
            <div className={`absolute top-16 -right-64 bg-white/90 border-2 border-gray-700 rounded-lg p-4 w-64 shadow-xl z-30 transition-opacity duration-500 ${battlePhase === 'BATTLE_ACTIVE' ? 'opacity-100' : 'opacity-0'}`}>
               <div className="flex justify-between items-end mb-1">
                   <span className="font-bold text-gray-800">{playerMon.name.toUpperCase()}</span>
                   <span className="text-xs text-gray-600">Lv{playerMon.level}</span>
               </div>
               <div className="w-full h-4 bg-gray-300 rounded-full overflow-hidden border border-gray-400 mb-1">
                  <div 
                    className={`h-full transition-all duration-500 ${playerMon.hp / playerMon.maxHp < 0.2 ? 'bg-red-500' : 'bg-green-500'}`} 
                    style={{ width: `${(playerMon.hp/playerMon.maxHp)*100}%` }} 
                  />
               </div>
               <div className="text-right text-xs font-mono font-bold text-gray-700">{Math.ceil(playerMon.hp)}/ {playerMon.maxHp} HP</div>
               {/* Exp Bar */}
               <div className="w-full h-1 bg-gray-800 rounded-full mt-2 overflow-hidden">
                   <div className="h-full bg-blue-400" style={{ width: `${(playerMon.exp / playerMon.nextLevelExp) * 100}%` }} />
               </div>
            </div>
         </div>
      </div>

      {/* --- UI / TEXT BOX AREA --- */}
      <div className="flex-1 bg-gray-900 border-t-4 border-yellow-600 p-4 flex gap-4 shadow-[0_-10px_20px_rgba(0,0,0,0.5)] z-20 relative">
         {/* Message Box */}
         <div className="flex-1 bg-transparent rounded-xl border-4 border-white/20 p-6 relative bg-gradient-to-br from-gray-800 to-black">
            <p className="text-white text-xl pixel-font leading-relaxed tracking-wide drop-shadow-md">
               {log[0] || "..."}
            </p>
            {isTurn && battlePhase === 'BATTLE_ACTIVE' && view === 'main' && (
               <div className="absolute bottom-4 right-4 text-white/50 text-[10px] animate-pulse">VÁRAKOZÁS PARANCSRA...</div>
            )}
         </div>

         {/* Control Panel */}
         <div className={`w-1/3 bg-white/5 rounded-xl border-2 border-white/10 p-2 relative transition-opacity duration-500 ${battlePhase === 'BATTLE_ACTIVE' ? 'opacity-100 pointer-events-auto' : 'opacity-50 pointer-events-none'}`}>
            {view === 'main' ? (
              <div className="grid grid-cols-2 gap-2 h-full">
                <button disabled={!isTurn} onClick={() => setView('fight')} className="bg-red-600 hover:bg-red-500 text-white rounded-lg font-black text-xl border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg">HARC</button>
                <button disabled={!isTurn} onClick={() => setView('bag')} className="bg-yellow-500 hover:bg-yellow-400 text-black rounded-lg font-black text-xl border-b-4 border-yellow-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg">TÁSKA</button>
                <button disabled={!isTurn} onClick={() => setView('party')} className="bg-green-600 hover:bg-green-500 text-white rounded-lg font-black text-xl border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg">POKÉMON</button>
                <button disabled={!isTurn} onClick={() => onBattleEnd(false)} className="bg-blue-500 hover:bg-blue-400 text-white rounded-lg font-black text-xl border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 transition-all shadow-lg">FUTÁS</button>
              </div>
            ) : view === 'fight' ? (
              <div className="grid grid-cols-2 gap-2 h-full">
                {playerMon.moves.map(m => (
                  <button key={m.name} onClick={() => handleMove(m)} className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-lg flex flex-col items-center justify-center border-l-4 border-gray-500 active:scale-95 transition-all">
                    <span className="text-xs font-bold uppercase truncate w-full text-center">{m.name}</span>
                    <span className="text-[8px] text-gray-400" style={{ color: TYPE_COLORS[m.type.toLowerCase()] }}>{m.type} | PP {m.pp}/{m.maxPp}</span>
                  </button>
                ))}
                <button onClick={() => setView('main')} className="absolute -top-3 -right-3 bg-red-600 text-white w-6 h-6 rounded-full text-xs font-bold shadow-md border border-white">X</button>
              </div>
            ) : null}
         </div>
      </div>

      {view === 'bag' && (
          <BagView 
            player={player} 
            onClose={() => setView('main')} 
            onUseItem={(id) => {
                if(ITEMS[id].category === 'pokeball') {
                    attemptCatch(id);
                } else {
                    setView('main');
                    setLog([`${ITEMS[id].name} használata nem támogatott harc közben még.`]);
                    setTimeout(() => setIsTurn(true), 1000);
                }
            }} 
          />
      )}
      {view === 'party' && <PartyView party={player.party} onClose={() => setView('main')} onUpdateMoves={() => {}} />}
    </div>
  );
};

export default BattleView;
