/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RigidBody, MeshCollider } from "@react-three/rapier";
import { MeshTransmissionMaterial } from "@react-three/drei";
import { Color, Vector3, Mesh } from "three";
import { collisionAudio } from "../../utils/audioSynth";
import { ShapeConfig, MaterialConfig, INTERACTIVE_SHAPES, OBJECT_MATERIALS, PHYSICS_CONFIG } from "../../config/arConfig";

export interface SandboxObject {
  id: string;
  shape: string;
  materialId: string;
  position: [number, number, number];
  size: number;
  mass: number;
  restitution: number;
}

interface ObjectItemProps {
  data: SandboxObject;
  viewportWidth: number;
  onRemove: (id: string) => void;
}

const ObjectItem: React.FC<ObjectItemProps> = ({ data, viewportWidth, onRemove }) => {
  const rigidBodyRef = useRef<any>(null);
  const meshRef = useRef<Mesh | null>(null);

  const shapeConfig: ShapeConfig = INTERACTIVE_SHAPES[data.shape] || INTERACTIVE_SHAPES.sphere;
  const materialConfig: MaterialConfig = OBJECT_MATERIALS[data.materialId] || OBJECT_MATERIALS.coral;

  // Collision impact handler
  const handleCollision = (event: any) => {
    if (!rigidBodyRef.current) return;

    // Retrieve linear velocity of the object at the time of impact
    const velocity = rigidBodyRef.current.linvel();
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);

    // Get horizontal position to compute stereo panning (-1.0 left to 1.0 right)
    const xPos = rigidBodyRef.current.translation().x;
    const halfWidth = viewportWidth / 2;
    const pan = halfWidth > 0 ? xPos / halfWidth : 0;

    // Trigger synthesis of material-based procedural audio
    collisionAudio.playCollisionSound(data.materialId, speed, shapeConfig.mass, pan);
  };

  useFrame((state) => {
    if (!rigidBodyRef.current) return;

    const pos = rigidBodyRef.current.translation();

    // Recycle if object has fallen out of visual bounds
    if (pos.y < PHYSICS_CONFIG.boundaries.yFloor) {
      rigidBodyRef.current.setTranslation({
        x: (Math.random() - 0.5) * (viewportWidth * 0.7),
        y: PHYSICS_CONFIG.boundaries.y + Math.random() * 2,
        z: (Math.random() - 0.5) * 1.5,
      }, true);
      rigidBodyRef.current.setLinvel({ x: 0, y: -1, z: 0 }, true);
      rigidBodyRef.current.setAngvel({ x: Math.random() * 2, y: Math.random() * 2, z: Math.random() * 2 }, true);
    }

    // Gentle rotation/pulsing animation for "Ethereal Glow" and "Hologram" custom shaders
    if (materialConfig.id === "glow" && meshRef.current) {
      const pulse = 1.0 + Math.sin(state.clock.getElapsedTime() * (materialConfig.pulseSpeed || 1.5)) * 0.08;
      meshRef.current.scale.setScalar(pulse);
    }
  });

  // Render the corresponding 3D geometry
  const renderGeometry = () => {
    const s = data.size;
    switch (data.shape) {
      case "cube":
        return <boxGeometry args={[s, s, s]} />;
      case "capsule":
        return <capsuleGeometry args={[s * 0.4, s * 0.8, 8, 16]} />;
      case "cylinder":
        return <cylinderGeometry args={[s * 0.4, s * 0.4, s * 1.0, 16]} />;
      case "torus":
        return <torusGeometry args={[s * 0.4, s * 0.15, 12, 32]} />;
      case "dice":
        return <dodecahedronGeometry args={[s * 0.5]} />;
      case "sphere":
      default:
        return <sphereGeometry args={[s * 0.5, 32, 32]} />;
    }
  };

  // Render the premium PBR or Transmission material
  const renderMaterial = () => {
    const colorVal = materialConfig.color;

    if (materialConfig.type === "transmission") {
      return (
        <MeshTransmissionMaterial
          backside
          transmission={materialConfig.transmission || 0.95}
          thickness={materialConfig.thickness || 1.0}
          roughness={materialConfig.roughness}
          ior={materialConfig.ior || 1.5}
          chromaticAberration={0.06}
          anisotropy={0.1}
          distortion={0.15}
          distortionScale={0.3}
          temporalDistortion={0.05}
          color={new Color(colorVal)}
          metalness={materialConfig.metalness}
        />
      );
    }

    if (materialConfig.type === "shader" && materialConfig.id === "hologram") {
      return (
        <meshStandardMaterial
          color={colorVal}
          emissive={materialConfig.glowColor || colorVal}
          emissiveIntensity={1.2}
          wireframe
          roughness={0.5}
          metalness={0.1}
        />
      );
    }

    if (materialConfig.type === "shader" && materialConfig.id === "glow") {
      return (
        <meshStandardMaterial
          color={colorVal}
          emissive={materialConfig.glowColor || colorVal}
          emissiveIntensity={2.0}
          roughness={materialConfig.roughness}
          metalness={materialConfig.metalness}
        />
      );
    }

    // Fallback standard polished PBR material
    return (
      <meshStandardMaterial
        color={colorVal}
        roughness={materialConfig.roughness}
        metalness={materialConfig.metalness}
        envMapIntensity={1.2}
      />
    );
  };

  return (
    <RigidBody
      ref={rigidBodyRef}
      colliders={data.shape === "torus" || data.shape === "dice" ? "hull" : "cuboid"}
      ccd={true} // Enable Continuous Collision Detection to prevent fast objects clipping through fingers
      position={data.position}
      restitution={data.restitution}
      friction={shapeConfig.friction}
      linearDamping={0.15}
      angularDamping={0.2}
      onCollisionEnter={handleCollision}
    >
      <mesh ref={meshRef} castShadow receiveShadow>
        {renderGeometry()}
        {renderMaterial()}
      </mesh>
    </RigidBody>
  );
};

interface ObjectManagerProps {
  objects: SandboxObject[];
  onRemoveObject: (id: string) => void;
}

export const ObjectManager: React.FC<ObjectManagerProps> = ({ objects, onRemoveObject }) => {
  const { viewport } = useThree();

  return (
    <group>
      {objects.map((obj) => (
        <ObjectItem
          key={obj.id}
          data={obj}
          viewportWidth={viewport.width}
          onRemove={onRemoveObject}
        />
      ))}
    </group>
  );
};
