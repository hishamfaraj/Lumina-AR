/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { HandData } from "../../context/HandTrackingContext";
import { Vector3, Mesh } from "three";

// Index connections matching MediaPipe skeleton structure
export const SKELETON_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17],                               // Palm Bottom
];

interface HandVisualizerProps {
  hand: HandData;
  isMirrored: boolean;
  handDepthOffset: number;
}

export const HandVisualizer: React.FC<HandVisualizerProps> = ({
  hand,
  isMirrored,
  handDepthOffset,
}) => {
  const { viewport } = useThree();
  const jointsRef = useRef<(Mesh | null)[]>([]);
  const bonesRef = useRef<(Mesh | null)[]>([]);

  // Map gesture to ambient glow colors
  const getGestureColor = (gesture: string) => {
    switch (gesture) {
      case "closed_fist":
        return "#f97316"; // Fiery Orange
      case "pinch":
        return "#06b6d4"; // Cyan
      case "grab":
        return "#ec4899"; // Pink
      case "thumbs_up":
        return "#eab308"; // Gold
      case "peace":
        return "#a855f7"; // Violet
      case "point":
        return "#3b82f6"; // Blue
      case "open_hand":
        return "#10b981"; // Emerald
      default:
        return "#ffffff"; // Warm White
    }
  };

  const glowColor = getGestureColor(hand.gesture);

  // Projection helper: transforms MediaPipe normalized coordinates to R3F world space
  const projectLandmark = (
    lm: { x: number; y: number; z: number },
    target: Vector3
  ) => {
    const x = isMirrored ? (0.5 - lm.x) * viewport.width : (lm.x - 0.5) * viewport.width;
    const y = (0.5 - lm.y) * viewport.height;
    // Map relative depth z (usually -0.15 to 0.15) to realistic interactive world space
    const z = -lm.z * viewport.width * 0.7 + handDepthOffset;
    target.set(x, y, z);
  };

  useFrame(() => {
    const points = hand.smoothedLandmarks;
    if (!points || points.length < 21) return;

    const tempV1 = new Vector3();
    const tempV2 = new Vector3();

    // 1. Position joint meshes
    points.forEach((lm, idx) => {
      const mesh = jointsRef.current[idx];
      if (mesh) {
        projectLandmark(lm, tempV1);
        mesh.position.copy(tempV1);
      }
    });

    // 2. Position and orient cylindrical bone connections
    SKELETON_CONNECTIONS.forEach((conn, idx) => {
      const boneMesh = bonesRef.current[idx];
      if (boneMesh) {
        const p1 = points[conn[0]];
        const p2 = points[conn[1]];

        if (p1 && p2) {
          projectLandmark(p1, tempV1);
          projectLandmark(p2, tempV2);

          // Find midpoint
          const midPoint = new Vector3().addVectors(tempV1, tempV2).multiplyScalar(0.5);
          boneMesh.position.copy(midPoint);

          // Calculate height and rotation to connect the two points
          const dir = new Vector3().subVectors(tempV2, tempV1);
          const height = dir.length();
          boneMesh.scale.set(1, height, 1);

          dir.normalize();
          // Align default Cylinder (upwards Y-axis) to our direction vector
          const up = new Vector3(0, 1, 0);
          boneMesh.quaternion.setFromUnitVectors(up, dir);
        }
      }
    });
  });

  return (
    <group>
      {/* 21 Joint Spheres */}
      {Array.from({ length: 21 }).map((_, idx) => (
        <mesh
          key={`joint-${idx}`}
          ref={(el) => {
            jointsRef.current[idx] = el;
          }}
          castShadow
        >
          <sphereGeometry args={[idx === 0 || idx % 4 === 0 ? 0.09 : 0.065, 16, 16]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={idx % 4 === 0 ? 1.5 : 0.6}
            roughness={0.1}
            metalness={0.8}
          />
        </mesh>
      ))}

      {/* Connection Bones */}
      {SKELETON_CONNECTIONS.map((_, idx) => (
        <mesh
          key={`bone-${idx}`}
          ref={(el) => {
            bonesRef.current[idx] = el;
          }}
        >
          {/* Base height of cylinder is 1, scaled dynamically on Y inside useFrame */}
          <cylinderGeometry args={[0.025, 0.025, 1.0, 8, 1]} />
          <meshStandardMaterial
            color={glowColor}
            emissive={glowColor}
            emissiveIntensity={0.3}
            roughness={0.2}
            metalness={0.9}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
    </group>
  );
};
