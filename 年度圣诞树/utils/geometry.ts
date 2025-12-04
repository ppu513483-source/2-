import * as THREE from 'three';
import { DualPosition } from '../types';
import { v4 as uuidv4 } from 'uuid';

// Configuration for the tree shape
const TREE_HEIGHT = 12;
const MAX_RADIUS = 5;
const SCATTER_RADIUS = 25;

/**
 * Generates a random point inside a sphere
 */
export const getRandomSpherePoint = (radius: number): THREE.Vector3 => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  
  const sinPhi = Math.sin(phi);
  const x = r * sinPhi * Math.cos(theta);
  const y = r * sinPhi * Math.sin(theta);
  const z = r * Math.cos(phi);
  
  return new THREE.Vector3(x, y, z);
};

/**
 * Generates points for the "Particles/Needles"
 */
export const generateInstancedData = (count: number): DualPosition[] => {
  const data: DualPosition[] = [];
  
  for (let i = 0; i < count; i++) {
    // Tree Position (Cone)
    const y = (Math.random() * TREE_HEIGHT) - (TREE_HEIGHT / 2); // Center vertically roughly
    const normalizedY = (y + (TREE_HEIGHT / 2)) / TREE_HEIGHT; // 0 to 1
    const radiusAtY = (1 - normalizedY) * MAX_RADIUS;
    
    // Distribute spirally for better coverage
    const angle = Math.random() * Math.PI * 2;
    // Push out towards surface but keep some volume
    const r = radiusAtY * Math.sqrt(Math.random()); 
    
    const treeX = r * Math.cos(angle);
    const treeZ = r * Math.sin(angle);
    
    // Scatter Position
    const scatterPos = getRandomSpherePoint(SCATTER_RADIUS);
    
    data.push({
      id: uuidv4(),
      scatterPosition: scatterPos,
      treePosition: new THREE.Vector3(treeX, y, treeZ),
      rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
      scale: Math.random() * 0.5 + 0.5,
    });
  }
  
  return data;
};

/**
 * Generates exactly 6 positions for the Gallery Lockets
 * Placed strategically on the surface of the cone
 */
export const generateLocketData = (): DualPosition[] => {
  const data: DualPosition[] = [];
  const count = 6;
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  
  for (let i = 0; i < count; i++) {
    // Distribute vertically along the tree
    const t = i / (count - 1); // 0 to 1
    // Avoid very top and very bottom
    const effectiveT = 0.2 + (t * 0.6); 
    
    const y = (effectiveT * TREE_HEIGHT) - (TREE_HEIGHT / 2);
    const radiusAtY = (1 - effectiveT) * MAX_RADIUS;
    
    // Spiral distribution
    const angle = i * Math.PI * 2 * goldenRatio;
    
    // Place exactly on the surface (radiusAtY) plus a tiny offset
    const treeX = (radiusAtY + 0.2) * Math.cos(angle);
    const treeZ = (radiusAtY + 0.2) * Math.sin(angle);
    
    const scatterPos = getRandomSpherePoint(SCATTER_RADIUS);
    
    // Calculate rotation to face outwards from center
    const treePos = new THREE.Vector3(treeX, y, treeZ);
    const lookAtPos = new THREE.Vector3(treeX * 2, y, treeZ * 2); // Point outward
    const dummyObj = new THREE.Object3D();
    dummyObj.position.copy(treePos);
    dummyObj.lookAt(lookAtPos);
    
    // Add "Natural Droop": Rotate slightly on X axis to simulate weight
    dummyObj.rotateX((Math.random() * 0.2) + 0.1); 
    // Add "Random Swing": Slight Z axis variation
    dummyObj.rotateZ((Math.random() - 0.5) * 0.2);

    data.push({
      id: uuidv4(),
      scatterPosition: scatterPos,
      treePosition: treePos,
      rotation: dummyObj.rotation.clone(),
      scale: 0.8, // Updated to requested large gallery scale
    });
  }
  
  return data;
};