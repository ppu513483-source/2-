import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../store';
import { TreeState } from '../types';
import { generateInstancedData } from '../utils/geometry';
import { easing } from 'maath';

const COUNT = 3500;
const COLOR_EMERALD = new THREE.Color("#042e1f");
const COLOR_GOLD = new THREE.Color("#d4af37");

export const InstancedTree: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { treeState } = useStore();
  
  // Memoize data generation
  const data = useMemo(() => generateInstancedData(COUNT), []);
  
  // Dummy object for matrix calculations
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Current positions array to store interpolated values between frames
  // This allows us to track state without full React re-renders of the mesh
  const currentPositions = useRef(
    data.map(d => d.scatterPosition.clone())
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const isTree = treeState === TreeState.TREE_SHAPE;
    
    // Iterate through all instances
    for (let i = 0; i < COUNT; i++) {
      const d = data[i];
      const currentPos = currentPositions.current[i];
      const targetPos = isTree ? d.treePosition : d.scatterPosition;
      
      // Smooth interpolation using maath/easing
      // Damping time: 0.8s to match the "luxury" feel
      easing.damp3(currentPos, targetPos, 0.8, delta);
      
      // Add a gentle floating motion when scattered, or a subtle sway when tree
      const time = state.clock.elapsedTime;
      const noise = Math.sin(time * 0.5 + i) * 0.1;
      
      dummy.position.copy(currentPos);
      if (!isTree) {
         dummy.position.y += Math.sin(time + i) * 0.05; // Float
         dummy.rotation.set(
            d.rotation.x + time * 0.1, 
            d.rotation.y + time * 0.1, 
            d.rotation.z
         );
      } else {
         // Subtle wind sway in tree form
         dummy.position.x += Math.cos(time + currentPos.y) * 0.02;
         dummy.rotation.copy(d.rotation);
      }
      
      dummy.scale.setScalar(d.scale);
      dummy.updateMatrix();
      
      meshRef.current.setMatrixAt(i, dummy.matrix);
      
      // Dynamic coloring: Gold highlights randomly, otherwise Emerald
      // We can also color mix based on position distance to center
      if (i % 15 === 0) {
          meshRef.current.setColorAt(i, COLOR_GOLD);
      } else {
          meshRef.current.setColorAt(i, COLOR_EMERALD);
      }
    }
    
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, COUNT]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[0.08, 0]} />
      <meshStandardMaterial 
        roughness={0.4} 
        metalness={0.6}
        envMapIntensity={2}
      />
    </instancedMesh>
  );
};
