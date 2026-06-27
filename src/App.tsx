/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { HandTrackingProvider, useHandTracking } from "./context/HandTrackingContext";
import { useWebcam } from "./hooks/useWebcam";
import { WebcamBackground } from "./components/ar/WebcamBackground";
import { ARScene } from "./components/ar/ARScene";
import { OverlayUI } from "./components/ui/OverlayUI";
import { DebugPanel } from "./components/ui/DebugPanel";
import { SandboxObject } from "./components/ar/ObjectManager";
import { INTERACTIVE_SHAPES, OBJECT_MATERIALS } from "./config/arConfig";
import { collisionAudio } from "./utils/audioSynth";
import { AlertCircle, Camera, HelpCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

function ARAppContent() {
  const {
    videoRef,
    facingMode,
    permissionState,
    error: webcamError,
    toggleFacingMode,
  } = useWebcam();

  const {
    initialize,
    isLoading: trackingLoading,
    isReady: trackingReady,
    error: trackingError,
    hands,
  } = useHandTracking();

  // Core Physical Sandbox State
  const [objects, setObjects] = useState<SandboxObject[]>([]);
  const [handDepthOffset, setHandDepthOffset] = useState<number>(0.0);
  const [debugMode, setDebugMode] = useState<boolean>(false);

  // Gesture Trigger Throttling (cooldown prevents spawning hundreds of objects per frame)
  const lastGestureSpawnTimeRef = useRef<number>(0);

  // Auto-initialize Hand tracking when video stream is active
  useEffect(() => {
    if (videoRef.current) {
      // Small timeout ensures video pipeline has fully buffered raw dimensions before ML model registers
      const timer = setTimeout(() => {
        if (videoRef.current) {
          initialize(videoRef.current).catch((err) => {
            console.error("ML landmarker initialize failed:", err);
          });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [videoRef, initialize]);

  // Spawn an individual 3D physics body
  const spawnObject = (shape: string, material: string, presetPos?: [number, number, number]) => {
    const id = Math.random().toString(36).substring(2, 11);
    const shapeConfig = INTERACTIVE_SHAPES[shape] || INTERACTIVE_SHAPES.sphere;
    const matConfig = OBJECT_MATERIALS[material] || OBJECT_MATERIALS.coral;

    const finalPos: [number, number, number] = presetPos || [
      (Math.random() - 0.5) * 4.0, // spread across X
      4.0,                         // high up, to fall onto fingers
      (Math.random() - 0.5) * 1.0  // slight Z variation
    ];

    const newObj: SandboxObject = {
      id,
      shape,
      materialId: material,
      position: finalPos,
      size: 0.5 + Math.random() * 0.4,
      mass: shapeConfig.mass,
      restitution: matConfig.type === "transmission" ? 0.85 : shapeConfig.restitution,
    };

    setObjects((prev) => [...prev, newObj]);
    
    // Play a gentle spawning hum
    collisionAudio.playCollisionSound("glow", 3, 0.5, finalPos[0] / 4.0);
  };

  // Clear all physical items
  const clearObjects = () => {
    setObjects([]);
  };

  // Handle sleeping state from Rapier rigid body events
  const handleSleepChange = (id: string, isSleeping: boolean) => {
    setObjects((prev) =>
      prev.map((o) => (o.id === id ? { ...o, isSleeping } : o))
    );
  };

  // Spawn a continuous cascading fountain of items
  const triggerFountain = () => {
    const shapes = Object.keys(INTERACTIVE_SHAPES);
    const mats = Object.keys(OBJECT_MATERIALS);
    
    for (let i = 0; i < 10; i++) {
      setTimeout(() => {
        const randShape = shapes[Math.floor(Math.random() * shapes.length)];
        const randMat = mats[Math.floor(Math.random() * mats.length)];
        const posX = (Math.random() - 0.5) * 5.0;
        const posY = 3.5 + Math.random() * 2.0;
        const posZ = (Math.random() - 0.5) * 0.8;
        spawnObject(randShape, randMat, [posX, posY, posZ]);
      }, i * 150);
    }
  };

  // gesture loop (Detects Thumbs Up to dynamically spawn items from finger tip!)
  useEffect(() => {
    const now = Date.now();
    if (now - lastGestureSpawnTimeRef.current < 900) return; // 900ms spawning cooldown

    const thumbsUpHand = hands.find((h) => h.gesture === "thumbs_up");
    if (thumbsUpHand && thumbsUpHand.smoothedLandmarks && thumbsUpHand.smoothedLandmarks.length >= 21) {
      // Retrieve coordinate of active Thumb TIP (landmark 4)
      const lm = thumbsUpHand.smoothedLandmarks[4];
      if (lm) {
        lastGestureSpawnTimeRef.current = now;

        // Perform rough coordinate projection to spawn exactly from physical thumb tip in space
        // Standard perspective camera field projection: 8.0 horizontal width, 6.0 height
        const isMirrored = facingMode === "user";
        const x = isMirrored ? (0.5 - lm.x) * 8.0 : (lm.x - 0.5) * 8.0;
        const y = (0.5 - lm.y) * 6.0;
        const z = -lm.z * 4.0 + handDepthOffset;

        const shapes = Object.keys(INTERACTIVE_SHAPES);
        const mats = Object.keys(OBJECT_MATERIALS);
        const randShape = shapes[Math.floor(Math.random() * shapes.length)];
        const randMat = mats[Math.floor(Math.random() * mats.length)];

        spawnObject(randShape, randMat, [x, y, z]);
      }
    }
  }, [hands, facingMode, handDepthOffset]);

  const activeError = webcamError || trackingError;

  return (
    <div id="ar-application-wrapper" className="relative w-full h-full overflow-hidden select-none bg-neutral-950">
      
      {/* 1. Hardware Accelerated Camera Stream Underlay */}
      <WebcamBackground
        videoRef={videoRef}
        facingMode={facingMode}
        isLoaded={permissionState === "granted"}
      />

      {/* 2. Glassmorphic ML/WASM Model Loading Card */}
      <AnimatePresence>
        {trackingLoading && !activeError && (
          <motion.div
            id="ar-loader-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 w-full h-full bg-neutral-950/80 backdrop-blur-xl flex flex-col items-center justify-center z-50 p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="bg-neutral-900 border border-white/5 rounded-2xl p-8 max-w-sm w-full flex flex-col items-center text-center shadow-2xl gap-5"
            >
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold tracking-wide text-neutral-100">
                  Bootstrapping Computer Vision
                </h2>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Downloading neural hand models and compiling MediaPipe WASM libraries. Please stand by...
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Camera Permissions Block / Error Card */}
      <AnimatePresence>
        {activeError && (
          <motion.div
            id="ar-error-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 w-full h-full bg-neutral-950/90 backdrop-blur-xl flex flex-col items-center justify-center z-50 p-6"
          >
            <div className="bg-neutral-900 border border-red-500/20 rounded-2xl p-8 max-w-md w-full flex flex-col items-center text-center shadow-2xl gap-5">
              <div className="w-12 h-12 rounded-full bg-red-950/40 border border-red-500/30 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold tracking-wide text-red-400">
                  Hardware Pipeline Blocked
                </h2>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {activeError}
                </p>
              </div>
              <button
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-xl bg-white text-neutral-950 text-xs font-semibold hover:bg-neutral-200 transition-all shadow-lg"
              >
                Retry Calibration
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Three.js Overlay WebGL Canvas */}
      <div id="ar-canvas-container" className="absolute inset-0 w-full h-full z-10 pointer-events-none">
        <Canvas
          shadows
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
          camera={{ fov: 50, near: 0.1, far: 50, position: [0, 0, 5] }}
          className="w-full h-full bg-transparent pointer-events-auto"
        >
          <ARScene
            objects={objects}
            onRemoveObject={(id) => setObjects((prev) => prev.filter((o) => o.id !== id))}
            handDepthOffset={handDepthOffset}
            isMirrored={facingMode === "user"}
            debugMode={debugMode}
            onSleepChange={handleSleepChange}
          />
        </Canvas>
      </div>

      {/* 5. HUD Dashboard Menu Panel */}
      <OverlayUI
        onSpawnObject={spawnObject}
        onClearObjects={clearObjects}
        onTriggerFountain={triggerFountain}
        handDepthOffset={handDepthOffset}
        onDepthOffsetChange={setHandDepthOffset}
        facingMode={facingMode}
        onToggleCamera={toggleFacingMode}
        debugMode={debugMode}
        onToggleDebug={() => setDebugMode(!debugMode)}
      />

      {/* 6. Diagnostic Diagnostic Overlay */}
      <AnimatePresence>
        {debugMode && (
          <DebugPanel
            physicsCount={objects.length}
            objects={objects}
            facingMode={facingMode}
            handDepthOffset={handDepthOffset}
            isOpen={debugMode}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

export default function App() {
  return (
    <HandTrackingProvider>
      <ARAppContent />
    </HandTrackingProvider>
  );
}
