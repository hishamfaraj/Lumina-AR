/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MaterialConfig {
  id: string;
  name: string;
  type: "standard" | "transmission" | "shader";
  color: string;
  roughness: number;
  metalness: number;
  transmission?: number;
  ior?: number;
  thickness?: number;
  glowColor?: string;
  pulseSpeed?: number;
}

export interface ShapeConfig {
  id: string;
  name: string;
  mass: number;
  restitution: number;
  friction: number;
  damping: number;
}

export const CAMERA_CONFIG = {
  aspectRatio: 16 / 9,
  defaultFacingMode: "user" as const,
  resolutions: {
    high: { width: 1280, height: 720 },
    standard: { width: 640, height: 480 },
  }
};

export const PHYSICS_CONFIG = {
  gravity: [0, -9.81, 0] as [number, number, number],
  substeps: 4, // higher values mean more accurate kinematic finger collision
  restitution: 0.6, // overall global bounce factor
  friction: 0.2,
  boundaries: {
    x: 8,  // Left/Right limit before resetting
    y: 6,  // Top limit
    yFloor: -6, // Reset if fell through floor
    z: 5,  // Front/Back limit
  }
};

export const HAND_TRACKING_CONFIG = {
  oneEuroMinCutoff: 1.5,
  oneEuroBeta: 0.05,
  inferenceFrequency: 30, // limit to 30 frames/sec for CPU breathing room, interpolate to 60fps
  fingerColliderRadius: 0.12, // size of Rapier ball colliders on knuckles
  palmColliderRadius: 0.25, // size of Rapier palm box/sphere
  predictionStrength: 0.5,  // interpolates velocity to project hand position
};

export const INTERACTIVE_SHAPES: Record<string, ShapeConfig> = {
  sphere: { id: "sphere", name: "Sphere", mass: 1.0, restitution: 0.85, friction: 0.2, damping: 0.2 },
  cube: { id: "cube", name: "Cube", mass: 1.2, restitution: 0.4, friction: 0.4, damping: 0.3 },
  capsule: { id: "capsule", name: "Capsule", mass: 1.1, restitution: 0.6, friction: 0.3, damping: 0.25 },
  torus: { id: "torus", name: "Torus", mass: 0.8, restitution: 0.7, friction: 0.25, damping: 0.2 },
  dice: { id: "dice", name: "Quantum Dice", mass: 1.5, restitution: 0.5, friction: 0.5, damping: 0.35 },
  cylinder: { id: "cylinder", name: "Cylinder", mass: 1.3, restitution: 0.55, friction: 0.35, damping: 0.25 },
};

export const OBJECT_MATERIALS: Record<string, MaterialConfig> = {
  glass: {
    id: "glass",
    name: "Liquid Glass",
    type: "transmission",
    color: "#ffffff",
    roughness: 0.05,
    metalness: 0.1,
    transmission: 0.95,
    ior: 1.5,
    thickness: 1.2,
  },
  chrome: {
    id: "chrome",
    name: "Liquid Chrome",
    type: "standard",
    color: "#e2e8f0",
    roughness: 0.0,
    metalness: 1.0,
  },
  gold: {
    id: "gold",
    name: "Polished Gold",
    type: "standard",
    color: "#eab308",
    roughness: 0.1,
    metalness: 0.95,
  },
  glow: {
    id: "glow",
    name: "Ethereal Glow",
    type: "shader",
    color: "#3b82f6",
    roughness: 0.2,
    metalness: 0.0,
    glowColor: "#60a5fa",
    pulseSpeed: 1.5,
  },
  coral: {
    id: "coral",
    name: "Neon Coral",
    type: "standard",
    color: "#ff4b4b",
    roughness: 0.2,
    metalness: 0.1,
  },
  hologram: {
    id: "hologram",
    name: "Digital Grid",
    type: "shader",
    color: "#10b981",
    roughness: 0.4,
    metalness: 0.2,
    glowColor: "#34d399",
    pulseSpeed: 3.0,
  }
};
