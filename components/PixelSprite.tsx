
import React from 'react';
import { EMOJI_MAP } from '../services/assetService';

export type PixelSpriteType = 
  | 'tree' | 'grass' | 'cactus' | 'lava' | 'snow_peak' | 'rock' | 'pokeball' | 'backpack' | 'potion' 
  | 'pokedex' | 'map' | 'radar' | 'ai' | 'sun' | 'moon' | 'star' | 'trainer_boy' | 'trainer_girl' | 'trainer_ace'
  | 'crystal' | 'flower' | 'mushroom' | 'lightning' | 'cloud' | 'grave' | 'building' | 'house';

// Added color property to fix TypeScript error in CharacterCreator.tsx
interface PixelSpriteProps {
  type: PixelSpriteType | string;
  size?: number;
  color?: string;
  className?: string;
}

const PixelSprite: React.FC<PixelSpriteProps> = ({ type, size = 48, color, className = "" }) => {
  const getEmoji = (t: string) => {
    const normalized = t.toLowerCase();
    for (const key in EMOJI_MAP) {
      if (normalized.includes(key)) return EMOJI_MAP[key];
    }
    return EMOJI_MAP[t] || '❓';
  };

  const emoji = getEmoji(type);

  return (
    <div 
      className={`inline-flex items-center justify-center select-none ${className}`} 
      style={{ 
        width: size, 
        height: size, 
        fontSize: size * 0.75,
        lineHeight: 1,
        color: color // Use color property to style the emoji text
      }}
    >
      {emoji}
    </div>
  );
};

export default PixelSprite;
