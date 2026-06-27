/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RigidBody, BallCollider } from "@react-three/rapier";
import { HandData } from "../../context/HandTrackingContext";
import { Vector3, MathUtils } from "three";
import { HAND_TRACKING_CONFIG } from "../../config/arConfig";

interface FingerCollidersProps {
  hand: HandData | undefined;
  isMirrored: boolean;
  handDepthOffset: number;
}

export const FingerColliders: React.FC<FingerCollidersProps> = ({
  hand,
  isMirrored,
  handDepthOffset,
}) => {
  const { viewport } = useThree();

  // References to the Rapier Kinematic Rigid Bodies
  // 5 fingertips (Thumb, Index, Middle, Ring, Pinky) + 1 Palm Center = 6 total
  const thumbRef = useRef<any>(null);
  const indexRef = useRef<any>(null);
  const middleRef = useRef<any>(null);
  const ringRef = useRef<any>(null);
  const pinkyRef = useRef<any>(null);
  const palmRef = useRef<any>(null);

  const refs = [thumbRef, indexRef, middleRef, ringRef, pinkyRef, palmRef];
  const activeLandmarkIndices = [4, 8, 12, 16, 20]; // Thumb TIP, Index TIP, Middle TIP, Ring TIP, Pinky TIP

  // Temporary vectors for math performance (garbage-collection reduction)
  const tempPos = useRef(new Vector3());
  const targetPos = useRef(new Vector3());

  // Helper to project landmark from 2D normalized space to 3D world space
  const projectLandmark = (
    lm: { x: number; y: number; z: number },
    target: Vector3
  ) => {
    const x = isMirrored ? (0.5 - lm.x) * viewport.width : (lm.x - 0.5) * viewport.width;
    const y = (0.5 - lm.y) * viewport.height;
    const z = -lm.z * viewport.width * 0.7 + handDepthOffset;
    target.set(x, y, z);
  };

  useFrame(() => {
    // If the hand is currently tracked, update colliders to their active coordinates
    if (hand && hand.smoothedLandmarks && hand.smoothedLandmarks.length >= 21) {
      const points = hand.smoothedLandmarks;

      // 1. Position fingertips
      activeLandmarkIndices.forEach((lmIdx, i) => {
        const rigidBody = refs[i].current;
        if (rigidBody) {
          projectLandmark(points[lmIdx], targetPos.current);
          
          // Get current physics position
          const currentPos = rigidBody.translation();
          tempPos.current.set(currentPos.x, currentPos.y, currentPos.z);
          
          // Smooth interpolation towards target to minimize physical jitter
          tempPos.current.lerp(targetPos.current, 0.85);
          rigidBody.setNextKinematicTranslation(tempPos.current);
        }
      });

      // 2. Position the palm center collider
      const palmRigidBody = palmRef.current;
      if (palmRigidBody) {
        // Compute Palm centroid (average of Wrist (0), Index MCP (5), Pinky MCP (17))
        const w = points[0];
        const iMCP = points[5];
        const pMCP = points[17];

        const avgX = (w.x + iMCP.x + pMCP.x) / 3;
        const avgY = (w.y + iMCP.y + pMCP.y) / 3;
        const avgZ = (w.z + iMCP.z + pMCP.z) / 3;

        projectLandmark({ x: avgX, y: avgY, z: avgZ }, targetPos.current);

        const currentPos = palmRigidBody.translation();
        tempPos.current.set(currentPos.x, currentPos.y, currentPos.z);
        tempPos.current.lerp(targetPos.current, 0.85);

        palmRigidBody.setNextKinematicTranslation(tempPos.current);
      }
    } else {
      // If hand is NOT active, teleport kinematic bodies far away instantly so they don't collide
      const farAway = new Vector3(2000, 2000, 2000);
      refs.forEach((ref) => {
        if (ref.current) {
          ref.current.setNextKinematicTranslation(farAway);
        }
      });
    }
  });

  // Teleport to safety on unmount
  useEffect(() => {
    return () => {
      const farAway = new Vector3(2000, 2000, 2000);
      refs.forEach((ref) => {
        if (ref.current) {
          try {
            ref.current.setNextKinematicTranslation(farAway);
          } catch (e) {}
        }
      });
    };
  }, []);

  return (
    <group>
      {/* Fingertip Kinematic Rigid Bodies */}
      {activeLandmarkIndices.map((_, i) => (
        <RigidBody
          key={`finger-tip-collider-${i}`}
          ref={refs[i]}
          type="kinematicPosition"
          colliders={false}
        >
          <BallCollider args={[HAND_TRACKING_CONFIG.fingerColliderRadius]} />
        </RigidBody>
      ))}

      {/* Palm Kinematic Rigid Body */}
      <RigidBody
        ref={palmRef}
        type="kinematicPosition"
        colliders={false}
      >
        <BallCollider args={[HAND_TRACKING_CONFIG.palmColliderRadius]} />
      </RigidBody>
    </group>
  );
};
