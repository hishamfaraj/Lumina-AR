/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Physics } from "@react-three/rapier";
import { Environment, ContactShadows } from "@react-three/drei";
import { useHandTracking } from "../../context/HandTrackingContext";
import { HandVisualizer } from "../handtracking/HandVisualizer";
import { FingerColliders } from "../physics/FingerColliders";
import { ObjectManager, SandboxObject } from "./ObjectManager";
import { PHYSICS_CONFIG } from "../../config/arConfig";

interface ARSceneProps {
  objects: SandboxObject[];
  onRemoveObject: (id: string) => void;
  handDepthOffset: number;
  isMirrored: boolean;
  debugMode: boolean;
}

export const ARScene: React.FC<ARSceneProps> = ({
  objects,
  onRemoveObject,
  handDepthOffset,
  isMirrored,
  debugMode,
}) => {
  const { hands } = useHandTracking();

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
        <ObjectManager objects={objects} onRemoveObject={onRemoveObject} />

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
    </group>
  );
};
