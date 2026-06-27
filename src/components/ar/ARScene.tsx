/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Physics } from "@react-three/rapier";
import { Environment, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useHandTracking } from "../../context/HandTrackingContext";
import { HandVisualizer } from "../handtracking/HandVisualizer";
import { FingerColliders } from "../physics/FingerColliders";
import { ObjectManager, SandboxObject } from "./ObjectManager";
import { ParticleSystem } from "./ParticleSystem";
import { PHYSICS_CONFIG } from "../../config/arConfig";

interface ARSceneProps {
  objects: SandboxObject[];
  onRemoveObject: (id: string) => void;
  handDepthOffset: number;
  isMirrored: boolean;
  debugMode: boolean;
  onSleepChange?: (id: string, isSleeping: boolean) => void;
}

export const ARScene: React.FC<ARSceneProps> = ({
  objects,
  onRemoveObject,
  handDepthOffset,
  isMirrored,
  debugMode,
  onSleepChange,
}) => {
  const { hands } = useHandTracking();

  // Active particle explosions state
  const [bursts, setBursts] = useState<
    { id: string; position: { x: number; y: number; z: number }; normal: { x: number; y: number; z: number }; color: string }[]
  >([]);

  // Callback to trigger collision explosion effects
  const handleCollisionExplosion = (
    position: { x: number; y: number; z: number },
    normal: { x: number; y: number; z: number },
    color: string
  ) => {
    const newBurstId = Math.random().toString(36).substring(2, 9);
    setBursts((prev) => [
      ...prev,
      { id: newBurstId, position, normal, color },
    ]);

    // Cleanup particle burst after 1 second to conserve GPU memory
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== newBurstId));
    }, 1000);
  };

  // Extract Left and Right hand data safely from the context
  const leftHand = hands.find((h) => h.handedness === "Left");
  const rightHand = hands.find((h) => h.handedness === "Right");

  return (
    <group>
      {/* 1. Environment & Studio Lighting preset for realistic chrome, gold and glass PBR shaders */}
      <Environment preset="sunset" />
      
      {/* 2. Soft direction lighting to cast volumetric shadows */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[4, 10, 4]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
      />
      <directionalLight position={[-4, 2, -4]} intensity={0.4} />

      {/* 3. Contact shadows underneath floating objects to ground them visually */}
      <ContactShadows
        position={[0, -5.5, 0]}
        opacity={0.65}
        scale={20}
        blur={2.0}
        far={10}
        color="#0a0a0a"
      />

      {/* 4. High-performance Rapier Physics Simulation */}
      <Physics
        gravity={PHYSICS_CONFIG.gravity}
        maxCcdSubsteps={PHYSICS_CONFIG.substeps}
        debug={debugMode}
      >
        {/* Real-time Interactive Dynamic Shapes */}
        <ObjectManager
          objects={objects}
          onRemoveObject={onRemoveObject}
          onSleepChange={onSleepChange}
          onCollisionExplosion={handleCollisionExplosion}
        />

        {/* Kinematic Finger Colliders synchronized with physical hands */}
        <FingerColliders
          hand={leftHand}
          isMirrored={isMirrored}
          handDepthOffset={handDepthOffset}
        />
        <FingerColliders
          hand={rightHand}
          isMirrored={isMirrored}
          handDepthOffset={handDepthOffset}
        />
      </Physics>

      {/* 5. Skeletal Visual Hand Mesh Overlays (Rendering outside Physics loop for max smoothness) */}
      {leftHand && (
        <HandVisualizer
          hand={leftHand}
          isMirrored={isMirrored}
          handDepthOffset={handDepthOffset}
        />
      )}
      {rightHand && (
        <HandVisualizer
          hand={rightHand}
          isMirrored={isMirrored}
          handDepthOffset={handDepthOffset}
        />
      )}

      {/* 6. Dynamic collision-triggered 3D Particle explosion overlay */}
      <ParticleSystem bursts={bursts} />

      {/* 7. Postprocessing with a high-quality Bloom layer reacting to ambient shaders and emissive glow */}
      <EffectComposer>
        <Bloom
          intensity={1.8}
          luminanceThreshold={0.15}
          luminanceSmoothing={0.8}
          mipmapBlur={true}
        />
      </EffectComposer>
    </group>
  );
};
