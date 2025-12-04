import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../store';
import { TreeState, DualPosition } from '../types';
import { easing } from 'maath';

interface MemoryLocketProps {
  data: DualPosition;
}

export const MemoryLocket: React.FC<MemoryLocketProps> = ({ data }) => {
  const groupRef = useRef<THREE.Group>(null);
  const frameRef = useRef<THREE.Mesh>(null);
  const glassRef = useRef<THREE.Mesh>(null);
  
  const { treeState, activeLocketId, setActiveLocketId } = useStore();
  const { camera } = useThree();
  
  const [hovered, setHover] = useState(false);
  const isActive = activeLocketId === data.id;
  
  // Timer for auto-retract (3s ephemeral moment + 0.8s transition)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isActive) {
      timer = setTimeout(() => {
        setActiveLocketId(null);
      }, 3800); 
    }
    return () => clearTimeout(timer);
  }, [isActive, setActiveLocketId]);

  // Click handler
  const handleClick = (e: any) => {
    e.stopPropagation();
    // Only interactable if in Tree shape and no other locket is active (or this one is active)
    if (treeState === TreeState.TREE_SHAPE) {
       // If currently active, do nothing (wait for timer), if not, activate
       if (!isActive && !activeLocketId) {
         setActiveLocketId(data.id);
       }
    }
  };

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    // --- 1. Target Position Calculation ---
    
    const isTree = treeState === TreeState.TREE_SHAPE;
    let targetPos = new THREE.Vector3();
    let targetScale = new THREE.Vector3();
    let targetRot = new THREE.Euler();
    
    if (isActive) {
      // Focus Position Calculation (View Center)
      // Placed in front of camera to fill view appropriately
      const dist = 3.5; 
      const dir = new THREE.Vector3(0, 0, -1);
      dir.applyQuaternion(camera.quaternion);
      targetPos.copy(camera.position).add(dir.multiplyScalar(dist));
      
      // Active Scale: 1.0 (Magnified from 0.8)
      targetScale.setScalar(1.0); 
      targetRot.copy(camera.rotation); 
      
    } else if (isTree) {
      targetPos.copy(data.treePosition);
      // Initial Scale: 0.8 (from geometry data)
      targetScale.setScalar(data.scale); 
      targetRot.copy(data.rotation);
      
      // Idle animation when in tree
      targetPos.y += Math.sin(state.clock.elapsedTime * 2 + parseInt(data.id.slice(0, 4), 16)) * 0.02;
    } else {
      targetPos.copy(data.scatterPosition);
      targetScale.setScalar(data.scale);
      targetRot.copy(data.rotation);
      
      // Float animation when scattered
      targetPos.x += Math.sin(state.clock.elapsedTime * 0.5) * 0.5;
    }

    // --- 2. Interpolation (Animation) ---
    // Smooth dampening for "Peel off" effect
    easing.damp3(groupRef.current.position, targetPos, isActive ? 0.8 : 1.2, delta);
    easing.damp3(groupRef.current.scale, targetScale, 0.6, delta);
    
    if (isActive) {
        // Lock rotation to camera for HUD-like feel
        const targetQuaternion = camera.quaternion.clone();
        easing.dampQ(groupRef.current.quaternion, targetQuaternion, 0.8, delta);
    } else {
        const targetQuaternion = new THREE.Quaternion().setFromEuler(targetRot);
        easing.dampQ(groupRef.current.quaternion, targetQuaternion, 1.2, delta);
    }
    
    // --- 3. Material Effects (Breathing/Sheen) ---
    if (glassRef.current && glassRef.current.material) {
        const mat = glassRef.current.material as THREE.MeshPhysicalMaterial;
        
        // Intensity Logic: 
        // Active: Very bright (Explosion of light)
        // Hover: Bright
        // Idle: Relatively large glow (Breathing)
        
        const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.5 + 0.5; // 0 to 1
        const idlePulse = Math.sin(state.clock.elapsedTime * 1.5) * 0.2; // -0.2 to 0.2
        
        let targetIntensity = 1.5; // Default Idle base
        
        if (isActive) {
            targetIntensity = 4.0 + pulse;
        } else if (hovered) {
            targetIntensity = 2.5;
        } else {
            targetIntensity = 1.5 + idlePulse;
        }
        
        easing.damp(mat, 'emissiveIntensity', targetIntensity, 0.2, delta);
    }
  });

  return (
    <group 
        ref={groupRef} 
        onClick={handleClick} 
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
        cursor={hovered && treeState === TreeState.TREE_SHAPE ? 'pointer' : 'auto'}
    >
      {/* The Exquisite Polished Gold Frame */}
      {/* BoxGeometry is simple but effective with high-gloss material */}
      <mesh ref={frameRef} castShadow receiveShadow>
        {/* Adjusted Z-depth to 0.08 to feel sleeker at larger scale */}
        <boxGeometry args={[1, 1.2, 0.08]} />
        <meshStandardMaterial 
            color="#FFD700" 
            metalness={1} 
            roughness={0.05} // Very polished
            envMapIntensity={3} // High reflection of the city environment
        />
      </mesh>

      {/* The Frosted Emerald Jewel Glass (Screen) */}
      <mesh ref={glassRef} position={[0, 0, 0.02]}>
        <planeGeometry args={[0.85, 1.05]} />
        <meshPhysicalMaterial 
            color="#042e1f" // Deep Emerald Base
            emissive="#00ff88" // Glowing Emerald
            emissiveIntensity={1.5} // High baseline
            metalness={0.5} // Metallic glass
            roughness={0.2} // Frosted
            transmission={0.6} // Semi-transparent
            thickness={1.5} // Thick glass volume
            clearcoat={1} // Shiny top coat
            clearcoatRoughness={0}
        />
      </mesh>
      
      {/* Decorative floating light inside active locket */}
      {isActive && (
          <pointLight color="#00ff88" intensity={2} distance={3} />
      )}
    </group>
  );
};