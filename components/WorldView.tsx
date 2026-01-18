
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Player, BiomeType, TimeOfDay, Season, NPC, SPAWN_RATES, Pokemon } from '../types';
import { BIOMES } from '../types';
import { MAP_DIM } from '../App';
import { fetchPokemon } from '../services/pokeApi';

interface WorldViewProps {
  player: Player;
  setPlayer: React.Dispatch<React.SetStateAction<Player>>;
  onEncounter: (pokemon: Pokemon, biome: BiomeType) => void;
  onTrainerBattle: (npc: NPC) => void;
  onInteractNPC: (npc: NPC) => void;
  onCollectItem: (x: number, y: number, biome: BiomeType) => void;
  onCaveTransition: (entering: boolean) => void;
  gameTime: number; 
  season: Season;
  isWarping?: boolean;
}

const TILE_SIZE = 2;
const STEP_DURATION = 150; 

// --- IDŐJÁRÁS RENDSZER KONFIGURÁCIÓ ---
type WeatherType = 'NONE' | 'RAIN' | 'SNOW' | 'ASH' | 'FIREFLIES';

const getWeatherForBiome = (biome: BiomeType): WeatherType => {
  switch (biome) {
    case 'SWAMP':
    case 'JUNGLE':
    case 'STORM_PEAK':
      return 'RAIN';
    case 'SNOWY_MOUNTAIN':
    case 'GLACIER':
      return 'SNOW';
    case 'VOLCANO':
    case 'WASTELAND':
    case 'INDUSTRIAL':
    case 'DRAGON_NEST':
      return 'ASH';
    case 'FOREST':
    case 'MUSHROOM_FOREST':
    case 'MAGICAL_LAKE':
    case 'SECRET_GROVE':
      return 'FIREFLIES';
    default:
      return 'NONE';
  }
};

const WorldView: React.FC<WorldViewProps> = ({ player, setPlayer, onEncounter, onCollectItem, onCaveTransition, gameTime, season }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientRef = useRef<THREE.AmbientLight | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  
  const zoomRef = useRef(1.0);
  const processedLootCache = useRef<Set<string>>(new Set());

  // Player Animation Refs
  const playerLimbs = useRef<{
    leftArm?: THREE.Mesh;
    rightArm?: THREE.Mesh;
    leftLeg?: THREE.Mesh;
    rightLeg?: THREE.Mesh;
    head?: THREE.Group; // Changed to Group for head + hat
  }>({});

  // Follower Ref
  const followerRef = useRef<THREE.Mesh | null>(null);
  
  const keysPressed = useRef<Set<string>>(new Set());
  const isMoving = useRef(false);
  const moveStartTime = useRef(0);
  const moveStartPos = useRef({ x: player.position.x, z: player.position.y });
  const moveEndPos = useRef({ x: player.position.x, z: player.position.y });
  const visualPos = useRef({ x: player.position.x, z: player.position.y });
  
  // --- BIOME GENERATION ---
  const SURFACE_BIOMES: BiomeType[] = [
    'FOREST', 'DESERT', 'JUNGLE', 'SWAMP', 'SNOWY_MOUNTAIN', 'WASTELAND', 
    'BAMBOO_GROVE', 'SAVANNA', 'MUSHROOM_FOREST', 'FLOWER_FIELD', 
    'INDUSTRIAL', 'GRAVEYARD', 'GRASSLAND', 'BEACH'
  ];

  const getBiomeAt = (rx: number, rz: number): BiomeType => {
    if (rx === 0 && rz === 0) return 'TOWN';
    const seed = Math.abs(Math.floor(Math.sin(rx * 12.7 + rz * 93.3) * 10000));
    
    if (player.isUnderground) {
       const caveTypes: BiomeType[] = ['CAVE', 'CRYSTAL_CAVE', 'VOLCANO', 'ANCIENT_RUINS', 'RIFT_ZONE', 'MAGICAL_LAKE'];
       return caveTypes[seed % caveTypes.length];
    } else {
       return SURFACE_BIOMES[seed % SURFACE_BIOMES.length] as BiomeType;
    }
  };

  const getAreaName = (rx: number, rz: number, biome: BiomeType) => {
    const prefixes: Partial<Record<BiomeType, string[]>> = {
      FOREST: ['Suttogó', 'Smaragd', 'Ősi', 'Sötét', 'Árnyas'],
      DESERT: ['Végtelen', 'Arany', 'Perzselő', 'Kiszáradt', 'Néma'],
      TOWN: ['Békés', 'Kezdő', 'Rejtett', 'Hajnali', 'Csendes'],
      GRASSLAND: ['Vadvirágos', 'Szabad', 'Széles', 'Lankás', 'Zöldellő']
    };
    const suffixes: Partial<Record<BiomeType, string[]>> = {
      FOREST: ['Liget', 'Rengeteg', 'Erdő', 'Berek', 'Vadon'],
      GRASSLAND: ['Rét', 'Legelő', 'Síkság', 'Völgy', 'Mező']
    };
    const hash = Math.abs(rx * 31 + rz * 17);
    const prefList = prefixes[biome] || ['Ismeretlen'];
    const suffList = suffixes[biome] || ['Vidék'];
    return `${prefList[hash % prefList.length]} ${suffList[hash % suffList.length]}`;
  };

  const currentBiome = getBiomeAt(player.routeX, player.routeY);
  const currentAreaName = getAreaName(player.routeX, player.routeY, currentBiome);
  const currentWeather = player.isUnderground ? 'NONE' : getWeatherForBiome(currentBiome);

  // --- RANDOM ENCOUNTER LOGIC ---
  const checkRandomEncounter = async (x: number, z: number, isPath: boolean, isSidePath: boolean) => {
      const isSafe = (isPath || isSidePath) && !player.isUnderground;
      if (isSafe) return;

      if (Math.random() > 0.15) return;

      const biome = currentBiome;
      const table = SPAWN_RATES[biome] || SPAWN_RATES['GRASSLAND'];
      let selectedId = 16;
      
      const roll = Math.random() * 100;
      if (roll < 1 && table.legendary.length > 0) selectedId = table.legendary[Math.floor(Math.random() * table.legendary.length)];
      else if (roll < 15 && table.rare.length > 0) selectedId = table.rare[Math.floor(Math.random() * table.rare.length)];
      else if (roll < 40 && table.uncommon.length > 0) selectedId = table.uncommon[Math.floor(Math.random() * table.uncommon.length)];
      else selectedId = table.common[Math.floor(Math.random() * table.common.length)];

      const dist = Math.abs(player.routeX) + Math.abs(player.routeY);
      const level = Math.floor(Math.random() * 5) + (dist * 2) + 2;

      try {
          const pokemon = await fetchPokemon(selectedId, level, false); 
          onEncounter(pokemon, biome);
      } catch (e) {
          console.error("Failed to generate encounter", e);
      }
  };

  // --- CONNECTIVITY LOGIC ---
  const getEdgeConnection = (x: number, y: number, isVertical: boolean) => {
    if (x === 0 && y === 0) return true;
    if (isVertical && x === 0 && y === -1) return true; 
    if (!isVertical && x === -1 && y === 0) return true; 
    const h = Math.abs(Math.sin(x * 437.12 + y * 931.44 + (isVertical ? 32.1 : 0)) * 100);
    return h < 60;
  };

  const getChunkExits = (rx: number, rz: number) => {
    return {
      north: getEdgeConnection(rx, rz - 1, true),
      south: getEdgeConnection(rx, rz, true),     
      east: getEdgeConnection(rx, rz, false),     
      west: getEdgeConnection(rx - 1, rz, false)  
    };
  };

  const getSecretPathData = (rx: number, rz: number) => {
    const chunkHash = Math.abs(rx * 67 + rz * 13);
    if (chunkHash % 2 !== 0) return null;
    const safeMargin = 3;
    const availableSpace = MAP_DIM - (safeMargin * 2);
    const randX = Math.abs(Math.sin(rx * 12.9898 + rz * 78.233 + chunkHash) * 43758.5453);
    const randZ = Math.abs(Math.cos(rx * 23.412 + rz * 11.232 + chunkHash) * 21932.1231);
    const targetLx = safeMargin + Math.floor((randX % 1) * availableSpace);
    const targetLz = safeMargin + Math.floor((randZ % 1) * availableSpace);
    const type = (chunkHash % 4 === 0) ? 'cave' : 'loot';
    return { x: targetLx, z: targetLz, type };
  };

  const updateAtmosphere = (time: number, scene: THREE.Scene, sun: THREE.DirectionalLight, ambient: THREE.AmbientLight) => {
    const dayProgress = (time / 1440);
    const angle = (dayProgress * Math.PI * 2) - Math.PI / 2;
    const radius = 70;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const z = 20; 
    
    sun.position.set(visualPos.current.x * TILE_SIZE + x, y, visualPos.current.z * TILE_SIZE + z);

    if (player.isUnderground) {
        scene.background = new THREE.Color(0x050505);
        scene.fog = new THREE.FogExp2(0x050505, 0.08);
        sun.intensity = 0.1;
        sun.color.setHex(0x334455);
        ambient.intensity = 0.6;
        return;
    }

    const nightSky = new THREE.Color(0x020617);
    const dawnSky = new THREE.Color(0xc084fc);
    const daySky = new THREE.Color(0x7dd3fc);
    const duskSky = new THREE.Color(0xfb923c);
    const sunsetGlow = new THREE.Color(0xff4500);
    
    let currentSky = new THREE.Color();
    let sunColor = new THREE.Color(0xffffff);
    let sunIntensity = 1.6;
    let ambIntensity = 0.5;

    if (time >= 300 && time < 480) { 
      const t = (time - 300) / 180;
      currentSky.lerpColors(nightSky, dawnSky, t);
      sunColor.lerpColors(new THREE.Color(0x94a3b8), new THREE.Color(0xfff4e0), t);
      sunIntensity = 0.4 + (t * 0.8);
      ambIntensity = 0.2 + (t * 0.3);
    } else if (time >= 480 && time < 1020) { 
      const t = (time - 480) / 540;
      currentSky.lerpColors(dawnSky, daySky, Math.min(1, t * 2));
      sunIntensity = 1.6;
      ambIntensity = 0.7;
    } else if (time >= 1020 && time < 1260) { 
      const t = (time - 1020) / 240;
      if (t < 0.5) {
        currentSky.lerpColors(daySky, duskSky, t * 2);
        sunColor.lerpColors(new THREE.Color(0xffffff), sunsetGlow, t * 2);
      } else {
        currentSky.lerpColors(duskSky, nightSky, (t - 0.5) * 2);
        sunColor.lerpColors(sunsetGlow, new THREE.Color(0x444466), (t - 0.5) * 2);
      }
      sunIntensity = 1.6 * (1 - t);
      ambIntensity = 0.7 * (1 - t * 0.8);
    } else { 
      currentSky.set(nightSky);
      sunColor.set(0x94a3b8);
      sunIntensity = 0.4;
      ambIntensity = 0.2;
    }
    
    scene.fog = new THREE.FogExp2(currentSky.getHex(), 0.02);
    scene.background = currentSky;
    sun.color.copy(sunColor);
    sun.intensity = Math.max(0.2, sunIntensity);
    ambient.intensity = ambIntensity;
  };

  const getTileData = (worldX: number, worldZ: number) => {
    const rx = Math.floor(worldX / MAP_DIM);
    const rz = Math.floor(worldZ / MAP_DIM);
    const lx = ((worldX % MAP_DIM) + MAP_DIM) % MAP_DIM;
    const lz = ((worldZ % MAP_DIM) + MAP_DIM) % MAP_DIM;
    const center = Math.floor(MAP_DIM / 2);
    const biome = getBiomeAt(rx, rz);
    const biomeCfg = BIOMES[biome];
    const tileHash = Math.abs((worldX * 73856093) ^ (worldZ * 19349663)) % 1000;
    
    if (player.isUnderground) {
        let asset = '';
        const secret = getSecretPathData(rx, rz); 
        const dx = lx - (secret ? secret.x : center);
        const dz = lz - (secret ? secret.z : center);
        const dist = Math.sqrt(dx*dx + dz*dz);
        const roomRadius = 15 + (tileHash % 10); 
        let isFloor = dist < roomRadius;
        const noise = Math.sin(lx * 0.5) + Math.cos(lz * 0.5);
        if (dist > roomRadius + noise * 2) isFloor = false;

        let color = new THREE.Color('#1e293b'); 
        const isBorder = !isFloor;

        if (secret && lx === secret.x && lz === secret.z) {
            asset = 'cave_exit'; 
        } else if (isFloor) {
            if (tileHash % 100 < 10) asset = 'major_asset'; 
        } 

        return { color, asset, biome, isPath: isFloor, isSidePath: false, isBorder };
    }

    let isPath = false;
    let isSidePath = false;
    let isBorder = lx === 0 || lx === MAP_DIM - 1 || lz === 0 || lz === MAP_DIM - 1;

    const distLx = Math.abs(lx - center);
    const distLz = Math.abs(lz - center);
    const exits = getChunkExits(rx, rz);

    if (distLx <= 1 && distLz <= 1) isPath = true;
    if (exits.north && distLx <= 1 && lz < center) isPath = true;
    if (exits.south && distLx <= 1 && lz > center) isPath = true;
    if (exits.east && distLz <= 1 && lx > center) isPath = true;
    if (exits.west && distLz <= 1 && lx < center) isPath = true;

    const secret = getSecretPathData(rx, rz);
    let asset = '';

    if (secret) {
        const pathWidth = 0; 
        const onHLeg = Math.abs(lz - center) <= pathWidth && ((lx >= Math.min(center, secret.x) && lx <= Math.max(center, secret.x)));
        const onVLeg = Math.abs(lx - secret.x) <= pathWidth && ((lz >= Math.min(center, secret.z) && lz <= Math.max(center, secret.z)));

        if ((onHLeg || onVLeg) && !isPath) isSidePath = true;

        if (lx === secret.x && lz === secret.z) {
             isPath = true; 
             isBorder = false; 

             if (secret.type === 'cave') asset = 'cave_entrance';
             else {
                 const lootUniqueKey = `${rx},${rz}_secret`;
                 const lootEntry = player.collectedLoots.find(l => l.id === lootUniqueKey);
                 const justCollected = processedLootCache.current.has(lootUniqueKey);
                 if ((!lootEntry || (Date.now() - lootEntry.collectedAt > lootEntry.respawnTime)) && !justCollected) {
                     asset = 'loot_ball';
                 }
             }
        }
    }

    const density = biomeCfg?.density ? Math.min(biomeCfg.density * 1.5, 60) : 15; 

    if (!isPath && !isSidePath && asset !== 'loot_ball' && asset !== 'cave_entrance') {
        if (!isBorder && biome !== 'WATER') {
            if (tileHash % 100 < 5) asset = 'high_grass'; 
            else if (tileHash % 100 > (100 - density)) asset = 'major_asset'; 
        }
    }

    let color = new THREE.Color(biomeCfg?.color || '#ffffff');
    if (isPath) {
        color = new THREE.Color(biome === 'TOWN' ? '#475569' : '#64748b'); 
    } else if (isSidePath) {
        if (biome === 'TOWN' || biome === 'CITY' || biome === 'INDUSTRIAL') {
            color = new THREE.Color('#334155'); 
        } else {
            color = new THREE.Color('#78350f'); 
        }
    }
    
    return { color, asset, biome, isPath, isSidePath, isBorder };
  };

  const addOutline = (mesh: THREE.Mesh, scale = 1.03) => {
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
    const outline = new THREE.Mesh(mesh.geometry, outlineMat);
    outline.scale.set(scale, scale, scale);
    mesh.add(outline);
  };

  const buildUniqueAsset = (type: string, biome: BiomeType, gradientTex: THREE.Texture, x?: number, z?: number) => {
    const group = new THREE.Group();
    const mat = (color: any) => new THREE.MeshToonMaterial({ color, gradientMap: gradientTex });

    if (type === 'cave_entrance') {
        const mound = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0x333333));
        addOutline(mound);
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
        hole.rotation.x = Math.PI / 2;
        hole.position.z = 0.5;
        hole.position.y = 0.5;
        group.add(mound, hole);
    } else if (type === 'cave_exit') {
        const side1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, 0.1), mat(0x8d6e63));
        side1.position.set(-0.4, 2, 0);
        addOutline(side1);
        const side2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, 0.1), mat(0x8d6e63));
        side2.position.set(0.4, 2, 0);
        addOutline(side2);
        group.add(side1, side2);
        for(let i=0; i<8; i++) {
            const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8), mat(0x8d6e63));
            rung.rotation.z = Math.PI / 2;
            rung.position.y = i * 0.5 + 0.2;
            group.add(rung);
        }
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide }));
        shaft.position.y = 5;
        group.add(shaft);
    } else if (type === 'loot_ball') {
        if (x !== undefined && z !== undefined) group.name = `loot_${x}_${z}`;
        const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xffffff));
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xef4444));
        addOutline(bottom); addOutline(top);
        const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 16), mat(0x111111));
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), mat(0xffffff));
        bottom.position.y = 0.3; top.position.y = 0.3; mid.position.y = 0.3;
        btn.position.y = 0.3; btn.rotation.x = Math.PI / 2; btn.position.z = 0.28;
        group.add(bottom, top, mid, btn);
        group.position.y = 0.2; group.scale.set(1.5, 1.5, 1.5);
        const light = new THREE.PointLight(0xffffff, 0.5, 2);
        light.position.y = 0.5; group.add(light);
    } else if (type === 'major_asset') {
        if (biome === 'TOWN' || biome === 'CITY') {
             const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8), mat(0xf8fafc));
             base.position.y = 0.75;
             addOutline(base);
             const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.0, 4), mat(0xea580c));
             roof.position.y = 2.0; roof.rotation.y = Math.PI / 4;
             addOutline(roof);
             group.add(base, roof);
             group.rotation.y = Math.round(Math.random() * 3) * (Math.PI / 2); 
        } else if (biome === 'INDUSTRIAL') {
             const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.5, 8), mat(0x64748b));
             pipe.position.y = 1.25;
             addOutline(pipe);
             const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 8), mat(0x334155));
             top.position.y = 2.4;
             addOutline(top);
             group.add(pipe, top);
        } else if (biome === 'ANCIENT_RUINS') {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.5 + Math.random(), 6), mat(0xd6d3d1));
            col.position.y = 0.8;
            addOutline(col);
            if (Math.random() > 0.5) col.rotation.z = Math.random() * 0.5; 
            group.add(col);
        }
    }
    
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true; 
        child.layers.set(0); 
      }
    });
    group.position.y -= 0.05; 
    return group;
  };

  const updateParticles = (type: WeatherType, position: { x: number, z: number }) => {
    if (!particlesRef.current) return;
    const count = type === 'NONE' ? 0 : (type === 'RAIN' ? 3000 : 1500);
    const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
    particlesRef.current.visible = type !== 'NONE';
    if (type === 'NONE') return;

    for (let i = 0; i < count; i++) {
      let py = positions[i * 3 + 1];
      if (type === 'RAIN') { py -= 0.4; if (py < 0) py = 20; } 
      else if (type === 'SNOW') { py -= 0.05; positions[i * 3] += Math.sin(Date.now() * 0.001 + i) * 0.02; if (py < 0) py = 20; } 
      else if (type === 'ASH') { py -= 0.02; positions[i * 3] += Math.cos(Date.now() * 0.001 + i) * 0.01; if (py < 0) py = 20; } 
      else if (type === 'FIREFLIES') { py += Math.sin(Date.now() * 0.002 + i) * 0.01; positions[i * 3] += Math.cos(Date.now() * 0.001 + i) * 0.02; if (py > 5) py = 0.5; if (py < 0.5) py = 5; }
      positions[i * 3 + 1] = py;
      const px = positions[i * 3]; const pz = positions[i * 3 + 2];
      const range = 25;
      const offsetX = px - (position.x * TILE_SIZE);
      const offsetZ = pz - (position.z * TILE_SIZE);
      if (offsetX > range) positions[i * 3] -= range * 2;
      if (offsetX < -range) positions[i * 3] += range * 2;
      if (offsetZ > range) positions[i * 3 + 2] -= range * 2;
      if (offsetZ < -range) positions[i * 3 + 2] += range * 2;
    }
    particlesRef.current.geometry.attributes.position.needsUpdate = true;
  };

  const buildPlayerCharacter = (colorHex: string, headImage?: string) => {
    const group = new THREE.Group();
    const color = new THREE.Color(colorHex);
    const skinColor = new THREE.Color(0xffccaa);

    // 1. Body (Torso)
    const bodyGeo = new THREE.BoxGeometry(0.4, 0.5, 0.25); 
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshToonMaterial({ color: color }));
    body.position.y = 0.75; // Center of body at 0.75 (Legs are ~0.5 high)
    body.castShadow = true;
    body.receiveShadow = true;
    addOutline(body);
    group.add(body);

    // Backpack
    const bagGeo = new THREE.BoxGeometry(0.3, 0.35, 0.15);
    const bagMat = new THREE.MeshToonMaterial({ color: 0x8B4513 }); // SaddleBrown
    const bag = new THREE.Mesh(bagGeo, bagMat);
    bag.position.set(0, 0.75, -0.2); // Attached to back
    bag.castShadow = true;
    addOutline(bag);
    group.add(bag);

    // 2. Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.15; // Neck position
    
    // Head Mesh
    const headGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
    const headMat = new THREE.MeshToonMaterial({ color: skinColor });
    const head = new THREE.Mesh(headGeo, headMat);
    head.castShadow = true;
    addOutline(head);
    headGroup.add(head);

    // Eyes
    const eyeGeo = new THREE.PlaneGeometry(0.06, 0.06);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.08, 0.05, 0.18); // Front left
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.08, 0.05, 0.18); // Front right
    headGroup.add(eyeL, eyeR);

    // Hat (Cap)
    const hatBaseGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 8); 
    const hatMat = new THREE.MeshToonMaterial({ color: 0xff0000 }); // Default Red Cap
    const hatBase = new THREE.Mesh(hatBaseGeo, hatMat);
    hatBase.position.y = 0.2;
    // Cap Brim
    const brimGeo = new THREE.BoxGeometry(0.3, 0.05, 0.2);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 0.15, 0.15); // Sticking out front
    
    headGroup.add(hatBase);
    headGroup.add(brim);

    group.add(headGroup);
    playerLimbs.current.head = headGroup;

    // 3. Limbs - Pivot Correction
    // Legs
    const legGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14);
    // Translate geometry so origin (0,0,0) is at the TOP of the leg
    legGeo.translate(0, -0.25, 0); 
    const legMat = new THREE.MeshToonMaterial({ color: 0x334155 }); // Dark blue pants

    const leftLeg = new THREE.Mesh(legGeo, legMat);
    // Position mesh at Hip height (Body Y - Body Height/2) = 0.75 - 0.25 = 0.5
    leftLeg.position.set(-0.1, 0.5, 0); 
    leftLeg.castShadow = true;
    addOutline(leftLeg);
    group.add(leftLeg);
    playerLimbs.current.leftLeg = leftLeg;

    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.1, 0.5, 0);
    rightLeg.castShadow = true;
    addOutline(rightLeg);
    group.add(rightLeg);
    playerLimbs.current.rightLeg = rightLeg;

    // Arms
    const armGeo = new THREE.BoxGeometry(0.12, 0.45, 0.12);
    // Translate geometry so origin is at the TOP (Shoulder)
    armGeo.translate(0, -0.225, 0);
    const armMat = new THREE.MeshToonMaterial({ color: color }); // Sleeves matching shirt

    const leftArm = new THREE.Mesh(armGeo, armMat);
    // Position at Shoulder (Body Y + Body Height/2 - offset) = 0.75 + 0.25 - 0.05 = 0.95
    leftArm.position.set(-0.28, 0.95, 0);
    leftArm.castShadow = true;
    addOutline(leftArm);
    group.add(leftArm);
    playerLimbs.current.leftArm = leftArm;

    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.28, 0.95, 0);
    rightArm.castShadow = true;
    addOutline(rightArm);
    group.add(rightArm);
    playerLimbs.current.rightArm = rightArm;

    if (headImage) {
      new THREE.TextureLoader().load(headImage, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        head.material = new THREE.MeshBasicMaterial({ map: tex });
      });
    }

    return group;
  };

  useEffect(() => {
    if (!mountRef.current) return;

    const rx = player.routeX;
    const rz = player.routeY;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 200);
    camera.name = "MainCamera";
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); 
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; 
    renderer.autoClear = false; 
    
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }
    mountRef.current.appendChild(renderer.domElement);

    const gradientCanvas = document.createElement('canvas');
    gradientCanvas.width = 3; gradientCanvas.height = 1;
    const gctx = gradientCanvas.getContext('2d')!;
    gctx.fillStyle = '#666'; gctx.fillRect(0,0,1,1); 
    gctx.fillStyle = '#bbb'; gctx.fillRect(1,0,1,1); 
    gctx.fillStyle = '#fff'; gctx.fillRect(2,0,1,1); 
    const gradientTex = new THREE.CanvasTexture(gradientCanvas);
    gradientTex.magFilter = THREE.NearestFilter;
    gradientTex.minFilter = THREE.NearestFilter;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    hemiLight.layers.enable(1); 
    scene.add(hemiLight);

    const ambient = new THREE.AmbientLight(0xffffff, 0.4); 
    ambient.layers.enable(1); 
    scene.add(ambient);
    ambientRef.current = ambient;

    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.castShadow = true;
    sun.shadow.camera.left = -40; sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 130;
    sun.shadow.mapSize.set(512, 512); 
    sun.shadow.bias = -0.001; 
    sun.layers.enable(1); 
    scene.add(sun);
    sunRef.current = sun;

    updateAtmosphere(gameTime, scene, sun, ambient);

    const floorMat = new THREE.MeshToonMaterial({ gradientMap: gradientTex });
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
    
    // Geometry definitions for Instanced Meshes
    const floorGeo = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE);
    floorGeo.rotateX(-Math.PI/2);
    const hillGeo = new THREE.CylinderGeometry(0.5, 1.2, 1.2, 5); 
    hillGeo.translate(0, 0.6, 0);

    // Asset Geometries
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.25, 1.2, 5);
    trunkGeo.translate(0, 0.6, 0);
    const foliageGeo = new THREE.IcosahedronGeometry(1.0, 0);
    foliageGeo.translate(0, 1.6, 0); 
    
    const pineFoliageGeo = new THREE.ConeGeometry(1.2, 2.0, 5);
    pineFoliageGeo.translate(0, 1.5, 0);

    const stoneGeo = new THREE.DodecahedronGeometry(0.8, 0);
    stoneGeo.translate(0, 0.4, 0);

    const detailGeo = new THREE.CylinderGeometry(0.08, 0.1, 3, 5); 
    detailGeo.translate(0, 1.5, 0);
    
    // Extra Geometry for Cactus Arm
    const armGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.8, 5);
    armGeo.translate(0, 0.4, 0); 

    // Instanced Meshes
    const maxCount = MAP_DIM * MAP_DIM;
    
    const floorIM = new THREE.InstancedMesh(floorGeo, floorMat, maxCount);
    floorIM.receiveShadow = true; floorIM.layers.set(0); scene.add(floorIM);

    const hillIM = new THREE.InstancedMesh(hillGeo, floorMat, MAP_DIM * 4);
    hillIM.castShadow = true; hillIM.receiveShadow = true; hillIM.layers.set(0); scene.add(hillIM);
    const hillOutlineIM = new THREE.InstancedMesh(hillGeo, outlineMat, MAP_DIM * 4);
    hillOutlineIM.layers.set(0); scene.add(hillOutlineIM);

    const trunkIM = new THREE.InstancedMesh(trunkGeo, floorMat, maxCount);
    trunkIM.castShadow = true; trunkIM.receiveShadow = true; scene.add(trunkIM);
    const trunkOutlineIM = new THREE.InstancedMesh(trunkGeo, outlineMat, maxCount);
    scene.add(trunkOutlineIM);

    const foliageIM = new THREE.InstancedMesh(foliageGeo, floorMat, maxCount);
    foliageIM.castShadow = true; foliageIM.receiveShadow = true; scene.add(foliageIM);
    const foliageOutlineIM = new THREE.InstancedMesh(foliageGeo, outlineMat, maxCount);
    scene.add(foliageOutlineIM);

    const pineIM = new THREE.InstancedMesh(pineFoliageGeo, floorMat, maxCount);
    pineIM.castShadow = true; pineIM.receiveShadow = true; scene.add(pineIM);
    const pineOutlineIM = new THREE.InstancedMesh(pineFoliageGeo, outlineMat, maxCount);
    scene.add(pineOutlineIM);

    const stoneIM = new THREE.InstancedMesh(stoneGeo, floorMat, maxCount);
    stoneIM.castShadow = true; stoneIM.receiveShadow = true; scene.add(stoneIM);
    const stoneOutlineIM = new THREE.InstancedMesh(stoneGeo, outlineMat, maxCount);
    scene.add(stoneOutlineIM);
    
    const detailIM = new THREE.InstancedMesh(detailGeo, floorMat, maxCount);
    detailIM.castShadow = true; detailIM.receiveShadow = true; scene.add(detailIM);
    
    const armIM = new THREE.InstancedMesh(armGeo, floorMat, maxCount);
    armIM.castShadow = true; armIM.receiveShadow = true; scene.add(armIM);
    const armOutlineIM = new THREE.InstancedMesh(armGeo, outlineMat, maxCount);
    scene.add(armOutlineIM);

    let idx = 0;
    let hillIdx = 0;
    let trunkIdx = 0;
    let foliageIdx = 0;
    let pineIdx = 0;
    let stoneIdx = 0;
    let detailIdx = 0;
    let armIdx = 0;

    const matrix = new THREE.Matrix4();
    const tempMatrix = new THREE.Matrix4();
    const outlineScaleMatrix = new THREE.Matrix4();
    const armMatrix = new THREE.Matrix4();
    const color = new THREE.Color();

    for (let x = 0; x < MAP_DIM; x++) {
      for (let z = 0; z < MAP_DIM; z++) {
        const globalX = rx * MAP_DIM + x;
        const globalZ = rz * MAP_DIM + z;
        const data = getTileData(globalX, globalZ);
        
        matrix.identity();
        matrix.setPosition(globalX * TILE_SIZE, 0, globalZ * TILE_SIZE);
        floorIM.setMatrixAt(idx, matrix);
        floorIM.setColorAt(idx, data.color);

        if (data.isBorder && !data.isPath) {
            matrix.identity();
            matrix.setPosition(globalX * TILE_SIZE, 0, globalZ * TILE_SIZE);
            const randY = Math.random() * Math.PI;
            const randScale = 0.8 + Math.random() * 0.6;
            tempMatrix.makeRotationY(randY); matrix.multiply(tempMatrix);
            tempMatrix.makeScale(randScale, randScale, randScale); matrix.multiply(tempMatrix);
            hillIM.setMatrixAt(hillIdx, matrix);
            hillIM.setColorAt(hillIdx, data.color);
            
            outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.03, 1.03, 1.03));
            hillOutlineIM.setMatrixAt(hillIdx, outlineScaleMatrix);
            hillIdx++;
        }

        if (data.asset === 'major_asset' && !data.isBorder) {
            const posX = globalX * TILE_SIZE;
            const posZ = globalZ * TILE_SIZE;
            const rndScale = 0.7 + Math.random() * 0.8;
            const rndRot = Math.random() * Math.PI * 2;

            matrix.identity();
            matrix.setPosition(posX, 0, posZ);
            tempMatrix.makeRotationY(rndRot); matrix.multiply(tempMatrix);
            tempMatrix.makeScale(rndScale, rndScale, rndScale); matrix.multiply(tempMatrix);

            if (['FOREST', 'JUNGLE', 'SWAMP', 'SECRET_GROVE', 'SAVANNA', 'MAGICAL_LAKE'].includes(data.biome)) {
                trunkIM.setMatrixAt(trunkIdx, matrix);
                trunkIM.setColorAt(trunkIdx, new THREE.Color(0x451a03));
                outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                trunkOutlineIM.setMatrixAt(trunkIdx, outlineScaleMatrix);
                trunkIdx++;

                foliageIM.setMatrixAt(foliageIdx, matrix);
                
                let leafHex = 0x166534; 
                if (data.biome === 'JUNGLE') leafHex = 0x15803d;
                else if (data.biome === 'SWAMP') leafHex = 0x3f6212;
                else if (data.biome === 'SAVANNA') leafHex = 0xa3e635; 
                else if (data.biome === 'MAGICAL_LAKE') leafHex = 0x60a5fa; 
                else if (data.biome === 'SECRET_GROVE') leafHex = 0x10b981; 

                color.setHex(leafHex).offsetHSL(0, 0, (Math.random()-0.5)*0.1);
                foliageIM.setColorAt(foliageIdx, color);
                outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.03, 1.03, 1.03));
                foliageOutlineIM.setMatrixAt(foliageIdx, outlineScaleMatrix);
                foliageIdx++;

            } else if (['SNOWY_MOUNTAIN', 'GLACIER'].includes(data.biome)) {
                trunkIM.setMatrixAt(trunkIdx, matrix);
                trunkIM.setColorAt(trunkIdx, new THREE.Color(0x3e2723));
                outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                trunkOutlineIM.setMatrixAt(trunkIdx, outlineScaleMatrix);
                trunkIdx++;

                pineIM.setMatrixAt(pineIdx, matrix);
                pineIM.setColorAt(pineIdx, new THREE.Color(0x1e293b));
                outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.03, 1.03, 1.03));
                pineOutlineIM.setMatrixAt(pineIdx, outlineScaleMatrix);
                pineIdx++;

            } else if (['DESERT', 'WASTELAND', 'VOLCANO', 'CAVE', 'CRYSTAL_CAVE', 'METEOR_CRATER', 'ANCIENT_RUINS', 'DRAGON_NEST', 'STORM_PEAK', 'BEACH', 'RIFT_ZONE', 'GRAVEYARD'].includes(data.biome)) {
                if (data.biome === 'DESERT' && Math.random() > 0.5) {
                    trunkIM.setMatrixAt(trunkIdx, matrix);
                    trunkIM.setColorAt(trunkIdx, new THREE.Color(0x4ade80));
                    outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                    trunkOutlineIM.setMatrixAt(trunkIdx, outlineScaleMatrix);
                    trunkIdx++;
                    
                    armMatrix.copy(matrix);
                    armMatrix.multiply(new THREE.Matrix4().makeTranslation(0, 0.6, 0));
                    armMatrix.multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 3));
                    
                    armIM.setMatrixAt(armIdx, armMatrix);
                    armIM.setColorAt(armIdx, new THREE.Color(0x4ade80));
                    outlineScaleMatrix.copy(armMatrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                    armOutlineIM.setMatrixAt(armIdx, outlineScaleMatrix);
                    armIdx++;

                    if (Math.random() > 0.5) {
                        armMatrix.copy(matrix);
                        armMatrix.multiply(new THREE.Matrix4().makeTranslation(0, 0.9, 0));
                        armMatrix.multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 3));
                        
                        armIM.setMatrixAt(armIdx, armMatrix);
                        armIM.setColorAt(armIdx, new THREE.Color(0x4ade80));
                        outlineScaleMatrix.copy(armMatrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                        armOutlineIM.setMatrixAt(armIdx, outlineScaleMatrix);
                        armIdx++;
                    }

                } else {
                    stoneIM.setMatrixAt(stoneIdx, matrix);
                    let rockColor = 0x78716c; 
                    if (data.biome === 'VOLCANO' || data.biome === 'DRAGON_NEST') rockColor = 0x3f1212;
                    else if (data.biome === 'CRYSTAL_CAVE' || data.biome === 'RIFT_ZONE') rockColor = 0xa5f3fc;
                    else if (data.biome === 'METEOR_CRATER') rockColor = 0x292524;
                    else if (data.biome === 'STORM_PEAK') rockColor = 0x475569;
                    else if (data.biome === 'BEACH') rockColor = 0xfef3c7;
                    else if (data.biome === 'GRAVEYARD') rockColor = 0x374151;

                    stoneIM.setColorAt(stoneIdx, new THREE.Color(rockColor));
                    outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.04, 1.04, 1.04));
                    stoneOutlineIM.setMatrixAt(stoneIdx, outlineScaleMatrix);
                    stoneIdx++;
                }

            } else if (['BAMBOO_GROVE', 'GRASSLAND', 'FLOWER_FIELD'].includes(data.biome)) {
                 const count = data.biome === 'BAMBOO_GROVE' ? 3 : 1;
                 for(let i=0; i<count; i++) {
                    matrix.identity();
                    const offX = (Math.random()-0.5)*1; 
                    const offZ = (Math.random()-0.5)*1;
                    matrix.setPosition(posX + offX, 0, posZ + offZ);
                    const scale = 0.5 + Math.random();
                    matrix.multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
                    
                    if (data.biome === 'BAMBOO_GROVE') {
                        detailIM.setMatrixAt(detailIdx, matrix);
                        detailIM.setColorAt(detailIdx, new THREE.Color(0x84cc16));
                        detailIdx++;
                    } else {
                        matrix.multiply(new THREE.Matrix4().makeScale(0.3, 0.3, 0.3));
                        matrix.setPosition(posX+offX, 0.2, posZ+offZ);
                        foliageIM.setMatrixAt(foliageIdx, matrix);
                        
                        let bushColor = 0x4ade80;
                        if (data.biome === 'FLOWER_FIELD') bushColor = Math.random() > 0.5 ? 0xf472b6 : 0xfacc15; 
                        
                        foliageIM.setColorAt(foliageIdx, new THREE.Color(bushColor));
                        foliageIdx++;
                    }
                 }
            } else if (['MUSHROOM_FOREST'].includes(data.biome)) {
                 trunkIM.setMatrixAt(trunkIdx, matrix);
                 trunkIM.setColorAt(trunkIdx, new THREE.Color(0xfef3c7));
                 outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.05, 1.02, 1.05));
                 trunkOutlineIM.setMatrixAt(trunkIdx, outlineScaleMatrix);
                 trunkIdx++;
                 
                 matrix.multiply(new THREE.Matrix4().makeScale(1.2, 0.5, 1.2));
                 matrix.setPosition(posX, 1.0, posZ);
                 foliageIM.setMatrixAt(foliageIdx, matrix);
                 foliageIM.setColorAt(foliageIdx, new THREE.Color(Math.random()>0.5 ? 0xd946ef : 0xef4444));
                 outlineScaleMatrix.copy(matrix).scale(new THREE.Vector3(1.03, 1.03, 1.03));
                 foliageOutlineIM.setMatrixAt(foliageIdx, outlineScaleMatrix);
                 foliageIdx++;
            }
        }

        if ((data.asset && data.asset !== 'major_asset' && data.asset !== 'high_grass') || (data.asset === 'major_asset' && ['TOWN', 'CITY', 'INDUSTRIAL'].includes(data.biome))) {
            const assetGroup = buildUniqueAsset(data.asset, data.biome, gradientTex, globalX, globalZ);
            assetGroup.position.set(globalX * TILE_SIZE, 0, globalZ * TILE_SIZE);
            scene.add(assetGroup);
        }
        idx++;
      }
    }
    
    floorIM.instanceMatrix.needsUpdate = true;
    if (floorIM.instanceColor) floorIM.instanceColor.needsUpdate = true;
    
    hillIM.count = hillIdx; hillIM.instanceMatrix.needsUpdate = true; if (hillIM.instanceColor) hillIM.instanceColor.needsUpdate = true;
    hillOutlineIM.count = hillIdx; hillOutlineIM.instanceMatrix.needsUpdate = true;

    trunkIM.count = trunkIdx; trunkIM.instanceMatrix.needsUpdate = true; if (trunkIM.instanceColor) trunkIM.instanceColor.needsUpdate = true;
    trunkOutlineIM.count = trunkIdx; trunkOutlineIM.instanceMatrix.needsUpdate = true;

    foliageIM.count = foliageIdx; foliageIM.instanceMatrix.needsUpdate = true; if (foliageIM.instanceColor) foliageIM.instanceColor.needsUpdate = true;
    foliageOutlineIM.count = foliageIdx; foliageOutlineIM.instanceMatrix.needsUpdate = true;

    pineIM.count = pineIdx; pineIM.instanceMatrix.needsUpdate = true; if (pineIM.instanceColor) pineIM.instanceColor.needsUpdate = true;
    pineOutlineIM.count = pineIdx; pineOutlineIM.instanceMatrix.needsUpdate = true;

    stoneIM.count = stoneIdx; stoneIM.instanceMatrix.needsUpdate = true; if (stoneIM.instanceColor) stoneIM.instanceColor.needsUpdate = true;
    stoneOutlineIM.count = stoneIdx; stoneOutlineIM.instanceMatrix.needsUpdate = true;

    detailIM.count = detailIdx; detailIM.instanceMatrix.needsUpdate = true; if (detailIM.instanceColor) detailIM.instanceColor.needsUpdate = true;
    
    armIM.count = armIdx; armIM.instanceMatrix.needsUpdate = true; if (armIM.instanceColor) armIM.instanceColor.needsUpdate = true;
    armOutlineIM.count = armIdx; armOutlineIM.instanceMatrix.needsUpdate = true;

    const particlesGeo = new THREE.BufferGeometry();
    const particleCount = 3000;
    const posArray = new Float32Array(particleCount * 3);
    for(let i=0; i<particleCount; i++) {
        posArray[i*3] = (Math.random() - 0.5) * 50;
        posArray[i*3+1] = Math.random() * 20;
        posArray[i*3+2] = (Math.random() - 0.5) * 50;
    }
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMat = new THREE.PointsMaterial({ size: 0.1, color: 0xffffff, transparent: true, opacity: 0 });
    const particlesMesh = new THREE.Points(particlesGeo, particlesMat);
    particlesMesh.layers.set(0); 
    scene.add(particlesMesh);
    particlesRef.current = particlesMesh;

    const playerGroup = new THREE.Group();
    const character = buildPlayerCharacter(player.appearance.color, player.appearance.headImage);
    playerGroup.add(character);
    scene.add(playerGroup);

    // --- FOLLOWER SPRITE SETUP ---
    const followerGeo = new THREE.PlaneGeometry(1, 1);
    followerGeo.translate(0, 0.5, 0); 
    
    const followerMat = new THREE.MeshToonMaterial({ 
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.5,
      gradientMap: gradientTex,
      side: THREE.DoubleSide
    });

    const followerMesh = new THREE.Mesh(followerGeo, followerMat);
    followerMesh.castShadow = true;
    followerMesh.receiveShadow = true;
    followerMesh.layers.set(0); 
    
    const pHeight = player.party[0]?.height ? player.party[0].height / 10 : 0.8; 
    const baseScale = Math.max(0.6, pHeight);
    followerMesh.scale.set(baseScale, baseScale, baseScale);

    followerMesh.position.set(visualPos.current.x * TILE_SIZE, 0, visualPos.current.z * TILE_SIZE);
    
    scene.add(followerMesh);
    followerRef.current = followerMesh;
    
    if (player.party[0]) {
      const texLoader = new THREE.TextureLoader();
      texLoader.load(player.party[0].sprites.front, (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        followerMat.map = tex;
        followerMat.needsUpdate = true;
        
        if (tex.image.width && tex.image.height) {
            const aspect = tex.image.width / tex.image.height;
            followerMesh.scale.set(baseScale * aspect, baseScale, 1);
        }
      });
    }

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let frameId: number;
    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);
      updateParticles(currentWeather, visualPos.current);

      const rotationY = playerGroup.rotation.y;
      const targetFollowerX = (visualPos.current.x * TILE_SIZE) - (Math.sin(rotationY) * 1.5);
      const targetFollowerZ = (visualPos.current.z * TILE_SIZE) - (Math.cos(rotationY) * 1.5);
      
      if (followerRef.current) {
          const mesh = followerRef.current;
          mesh.position.x += (targetFollowerX - mesh.position.x) * 0.08;
          mesh.position.z += (targetFollowerZ - mesh.position.z) * 0.08;
          
          mesh.lookAt(camera.position.x, mesh.position.y + 0.5, camera.position.z);
          
          // Bobbing animation
          mesh.position.y = Math.abs(Math.sin(now * 0.003)) * 0.1;
      }

      if (isMoving.current) {
        const elapsed = now - moveStartTime.current;
        const t = Math.min(elapsed / STEP_DURATION, 1);
        visualPos.current.x = moveStartPos.current.x + (moveEndPos.current.x - moveStartPos.current.x) * t;
        visualPos.current.z = moveStartPos.current.z + (moveEndPos.current.z - moveStartPos.current.z) * t;
        playerGroup.position.y = Math.sin(t * Math.PI) * 0.15;
        
        const walkSpeed = 0.012;
        // Adjusted Limb Swing Logic for new Pivot Points
        const limbAngle = Math.sin(now * walkSpeed) * 0.8; 
    
        if (playerLimbs.current.leftArm) playerLimbs.current.leftArm.rotation.x = limbAngle;
        if (playerLimbs.current.rightArm) playerLimbs.current.rightArm.rotation.x = -limbAngle;
        if (playerLimbs.current.leftLeg) playerLimbs.current.leftLeg.rotation.x = -limbAngle;
        if (playerLimbs.current.rightLeg) playerLimbs.current.rightLeg.rotation.x = limbAngle;

        if (t >= 1) {
          isMoving.current = false;
          setPlayer(prev => ({ ...prev, position: { ...prev.position, x: moveEndPos.current.x, y: moveEndPos.current.z } }));
          const tile = getTileData(moveEndPos.current.x, moveEndPos.current.z);
          
          // --- RANDOM ENCOUNTER CHECK ---
          // Check for wild encounter upon completing a step if not on a safe path
          checkRandomEncounter(moveEndPos.current.x, moveEndPos.current.z, tile.isPath, tile.isSidePath);

          const secret = getSecretPathData(Math.floor(moveEndPos.current.x / MAP_DIM), Math.floor(moveEndPos.current.z / MAP_DIM));
          const lx = ((moveEndPos.current.x % MAP_DIM) + MAP_DIM) % MAP_DIM;
          const lz = ((moveEndPos.current.z % MAP_DIM) + MAP_DIM) % MAP_DIM;
          
          if (secret && lx === secret.x && lz === secret.z) {
              if (secret.type === 'cave' && !player.isUnderground) onCaveTransition(true);
              else if (player.isUnderground) onCaveTransition(false);
              else if (secret.type === 'loot') {
                  const rx = Math.floor(moveEndPos.current.x / MAP_DIM);
                  const rz = Math.floor(moveEndPos.current.z / MAP_DIM);
                  const lootUniqueKey = `${rx},${rz}_secret`;
                  
                  if (!processedLootCache.current.has(lootUniqueKey)) {
                      const lootEntry = player.collectedLoots.find(l => l.id === lootUniqueKey);
                      if (!lootEntry || (Date.now() - lootEntry.collectedAt > lootEntry.respawnTime)) {
                          onCollectItem(moveEndPos.current.x, moveEndPos.current.z, tile.biome);
                          processedLootCache.current.add(lootUniqueKey);
                      }
                  }
              }
          }
        }
      } else {
        if (playerLimbs.current.leftArm) playerLimbs.current.leftArm.rotation.x = 0;
        if (playerLimbs.current.rightArm) playerLimbs.current.rightArm.rotation.x = 0;
        if (playerLimbs.current.leftLeg) playerLimbs.current.leftLeg.rotation.x = 0;
        if (playerLimbs.current.rightLeg) playerLimbs.current.rightLeg.rotation.x = 0;

        let dx = 0, dz = 0;
        if (keysPressed.current.has('w') || keysPressed.current.has('arrowup')) dz = -1;
        else if (keysPressed.current.has('s') || keysPressed.current.has('arrowdown')) dz = 1;
        else if (keysPressed.current.has('a') || keysPressed.current.has('arrowleft')) dx = -1;
        else if (keysPressed.current.has('d') || keysPressed.current.has('arrowright')) dx = 1;

        if (dx !== 0 || dz !== 0) {
          const tx = Math.floor(visualPos.current.x) + dx;
          const tz = Math.floor(visualPos.current.z) + dz;
          const tile = getTileData(tx, tz);
          const isBlocked = tile.isBorder && !tile.isPath; 
          const isAssetBlocked = tile.asset === 'major_asset';
          const isWaterBlocked = tile.biome === 'WATER' && !tile.isPath && !tile.isSidePath;

          if (!isBlocked && !isAssetBlocked && !isWaterBlocked) {
            isMoving.current = true;
            moveStartTime.current = now;
            moveStartPos.current = { x: Math.floor(visualPos.current.x), z: Math.floor(visualPos.current.z) };
            moveEndPos.current = { x: tx, z: tz };
            if (dx > 0) playerGroup.rotation.y = Math.PI/2;
            else if (dx < 0) playerGroup.rotation.y = -Math.PI/2;
            else if (dz > 0) playerGroup.rotation.y = 0;
            else if (dz < 0) playerGroup.rotation.y = Math.PI;
          }
        }
      }

      playerGroup.position.set(visualPos.current.x * TILE_SIZE, playerGroup.position.y, visualPos.current.z * TILE_SIZE);
      
      const currentZoom = zoomRef.current;
      camera.position.set(playerGroup.position.x, 15 * currentZoom, playerGroup.position.z + 13 * currentZoom);
      camera.lookAt(playerGroup.position.x, 0, playerGroup.position.z);
      
      sun.target = playerGroup;

      camera.layers.set(0);
      renderer.render(scene, camera);
      const savedBackground = scene.background;
      scene.background = null; 
      renderer.clearDepth(); 
      camera.layers.set(1);
      renderer.render(scene, camera);
      scene.background = savedBackground; 
    };
    frameId = requestAnimationFrame(animate);

    const handleKeyDown = (e: KeyboardEvent) => keysPressed.current.add(e.key.toLowerCase());
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current.delete(e.key.toLowerCase());
    
    const handleWheel = (e: WheelEvent) => {
        const zoomSpeed = 0.001 * e.deltaY;
        zoomRef.current = Math.min(Math.max(zoomRef.current + zoomSpeed, 0.4), 2.5);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('wheel', handleWheel);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', handleWheel);
      if (mountRef.current && renderer.domElement) mountRef.current.removeChild(renderer.domElement);
      renderer.dispose();
      gradientTex.dispose();
      scene.clear();
    };
  }, [player.routeX, player.routeY, player.party[0]?.id, player.isUnderground]);

  useEffect(() => {
    if (!sceneRef.current) return;
    player.collectedLoots.forEach(loot => {
      if (Date.now() - loot.collectedAt < loot.respawnTime) {
         const object = sceneRef.current?.getObjectByName(`loot_${loot.x}_${loot.y}`);
         if (object) object.visible = false;
      }
    });
  }, [player.collectedLoots]);

  useEffect(() => {
    if (sceneRef.current && sunRef.current && ambientRef.current) {
      updateAtmosphere(gameTime, sceneRef.current, sunRef.current, ambientRef.current);
    }
  }, [gameTime, player.isUnderground]);

  const getTimeDisplay = () => {
    const hours = Math.floor(gameTime / 60);
    const mins = Math.floor(gameTime % 60);
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const getTimeIcon = () => {
    if (gameTime >= 300 && gameTime < 480) return '🌅';
    if (gameTime >= 480 && gameTime < 1020) return '☀️';
    if (gameTime >= 1020 && gameTime < 1260) return '🌇';
    return '🌙';
  };

  return (
    <div className="w-full h-full relative bg-slate-950 overflow-hidden">
      <div ref={mountRef} className="absolute inset-0 z-0" />
      <div className="absolute inset-0 z-10 pointer-events-none p-8">
        <div className="absolute top-8 left-8 flex flex-col gap-2">
          <div className="glass-panel px-6 py-4 rounded-3xl border-l-4 border-amber-400 animate-hud-left">
             <div className="text-[10px] pixel-font text-white/40 uppercase tracking-widest mb-1">Helyszín</div>
             <div className="text-xl font-black text-white uppercase tracking-tighter mb-1">
                {player.isUnderground ? `${currentAreaName} (Mély)` : currentAreaName}
             </div>
             <div className="flex items-center gap-3">
                <span className="text-[9px] pixel-font px-2 py-1 rounded bg-white/10 text-white/60 uppercase">{currentBiome}</span>
                <span className="text-[9px] pixel-font text-white/40">Zóna: {player.routeX}, {player.routeY}</span>
             </div>
             {currentWeather !== 'NONE' && (
               <div className="mt-2 text-[8px] pixel-font text-blue-300 uppercase animate-pulse">
                 {currentWeather === 'RAIN' ? '⛈️ VIHARJELZÉS' : currentWeather === 'SNOW' ? '🌨️ ERŐS HAVAZÁS' : currentWeather === 'ASH' ? '🌋 VULKÁNI HAMU' : '✨ MÁGIKUS AKTIVITÁS'}
               </div>
             )}
          </div>
        </div>
        <div className="absolute top-8 right-8 flex flex-col gap-2 items-end">
          <div className="glass-panel px-6 py-4 rounded-3xl border-r-4 border-indigo-500 flex items-center gap-4 animate-hud-right">
             <div className="text-right">
                <div className="text-[10px] pixel-font text-white/40 uppercase tracking-widest mb-1">Játékidő</div>
                <div className="text-xl font-black uppercase text-white tracking-widest leading-none">{getTimeDisplay()}</div>
             </div>
             <div className="text-3xl">{getTimeIcon()}</div>
          </div>
          <div className="glass-panel px-4 py-2 rounded-2xl text-[9px] pixel-font text-white/40 uppercase tracking-widest border border-white/5 mt-2 animate-hud-right" style={{ animationDelay: '0.2s' }}>
             Évszak: {season}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorldView;
