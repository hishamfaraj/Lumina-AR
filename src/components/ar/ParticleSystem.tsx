/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, AdditiveBlending, Points, BufferAttribute } from "three";

interface ParticleBurstProps {
  position: { x: number; y: number; z: number };
  normal: { x: number; y: number; z: number };
  color: string;
}

export const ParticleBurstComponent: React.FC<ParticleBurstProps> = ({
  position,
  normal,
  color,
}) => {
  const pointsRef = useRef<Points>(null);
  const count = 35; // optimal high-performance particle count

  // Pre-calculate randomized positions and initial velocities
  const [positions, velocities] = useMemo(() => {
    const posArray = new Float32Array(count * 3);
    const velArray = new Float32Array(count * 3);

    // Compute base outbound velocity along the contact normal
    const nx = normal.x;
    const ny = normal.y;
    const nz = normal.z;

    // Normalize safety
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const dx = nx / len;
    const dy = ny / len;
    const dz = nz / len;

    for (let i = 0; i < count; i++) {
      // Slightly jitter starting positions around the collision contact point
      posArray[i * 3] = position.x + (Math.random() - 0.5) * 0.04;
      posArray[i * 3 + 1] = position.y + (Math.random() - 0.5) * 0.04;
      posArray[i * 3 + 2] = position.z + (Math.random() - 0.5) * 0.04;

      // Random dispersion vector
      const rx = (Math.random() - 0.5) * 2;
      const ry = (Math.random() - 0.5) * 2;
      const rz = (Math.random() - 0.5) * 2;
      const rLen = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;

      // Combination of directed velocity along normal + spherical dispersion
      const speed = 1.2 + Math.random() * 1.8;
      velArray[i * 3] = (dx * 0.7 + (rx / rLen) * 0.3) * speed;
      velArray[i * 3 + 1] = (dy * 0.7 + (ry / rLen) * 0.3) * speed;
      velArray[i * 3 + 2] = (dz * 0.7 + (rz / rLen) * 0.3) * speed;
    }

    return [posArray, velArray];
  }, [position, normal]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    const geo = pointsRef.current.geometry;
    const posAttr = geo.attributes.position as BufferAttribute;
    if (!posAttr) return;

    for (let i = 0; i < count; i++) {
      // Settle velocity over time + apply gravity downwards
      velocities[i * 3 + 1] -= 3.5 * delta; // standard gravitational pull

      // Apply velocity to positions
      posAttr.setX(i, posAttr.getX(i) + velocities[i * 3] * delta);
      posAttr.setY(i, posAttr.getY(i) + velocities[i * 3 + 1] * delta);
      posAttr.setZ(i, posAttr.getZ(i) + velocities[i * 3 + 2] * delta);
    }

    posAttr.needsUpdate = true;

    // Animate material fading and shrinking over time
    const mat = pointsRef.current.material as any;
    if (mat) {
      mat.opacity = Math.max(0, mat.opacity - delta * 1.3);
      mat.size = Math.max(0, mat.size - delta * 0.04);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color={new Color(color)}
        size={0.06}
        transparent={true}
        opacity={0.9}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
};

interface ParticleSystemProps {
  bursts: {
    id: string;
    position: { x: number; y: number; z: number };
    normal: { x: number; y: number; z: number };
    color: string;
  }[];
}

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ bursts }) => {
  return (
    <group>
      {bursts.map((burst) => (
        <ParticleBurstComponent
          key={burst.id}
          position={burst.position}
          normal={burst.normal}
          color={burst.color}
        />
      ))}
    </group>
  );
};
