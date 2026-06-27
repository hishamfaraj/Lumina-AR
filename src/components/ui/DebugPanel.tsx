/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { useHandTracking } from "../../context/HandTrackingContext";
import { SandboxObject } from "../ar/ObjectManager";

interface DebugPanelProps {
  physicsCount: number;
  objects?: SandboxObject[];
  facingMode: string;
  handDepthOffset: number;
  isOpen: boolean;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  physicsCount,
  objects = [],
  facingMode,
  handDepthOffset,
  isOpen,
}) => {
  const { hands, fps, inferenceTime, isReady } = useHandTracking();

  if (!isOpen) return null;

  const sleepingCount = objects.filter((o) => o.isSleeping).length;
  const activeCount = physicsCount - sleepingCount;

  return (
    <motion.div
      id="ar-debug-panel"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="absolute top-24 right-6 w-80 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] text-xs font-mono text-neutral-400 z-50 pointer-events-auto"
    >
      <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
        <span className="text-xs uppercase tracking-widest font-semibold text-white/90">
          Telemetry Diagnostic
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${isReady ? "bg-emerald-500 animate-pulse" : "bg-neutral-500"}`} />
          <span className="text-[10px] text-neutral-500 uppercase">
            {isReady ? "Online" : "Loading"}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-neutral-500">Render Loop:</span>
          <span className="text-emerald-400 font-semibold">{fps} FPS</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-500">Inference Delay:</span>
          <span className="text-neutral-300">{isReady ? `${inferenceTime} ms` : "N/A"}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-500">Active Hand Count:</span>
          <span className="text-blue-400 font-semibold">{hands.length}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-500">Active Rigids:</span>
          <span className="text-neutral-300 font-medium">
            {activeCount} active / {sleepingCount} sleeping
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-500">Camera Source:</span>
          <span className="text-neutral-300 capitalize">{facingMode}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-500">AR Depth Calib:</span>
          <span className="text-neutral-300">{handDepthOffset.toFixed(2)}m</span>
        </div>

        {/* Sandbox Objects Sleep States Breakdown */}
        {objects.length > 0 && (
          <div className="border-t border-white/5 pt-3 mt-3 space-y-2">
            <span className="text-[10px] uppercase text-white/30 tracking-widest font-bold block">
              Physical Body sleep status
            </span>
            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {objects.map((obj) => (
                <div
                  key={obj.id}
                  className="bg-white/5 rounded-lg p-1.5 border border-white/5 flex items-center justify-between text-[10px]"
                >
                  <span className="text-neutral-300 capitalize truncate max-w-[70px]">
                    {obj.shape}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-bold uppercase tracking-wider ${
                      obj.isSleeping
                        ? "bg-neutral-800 text-neutral-400"
                        : "bg-emerald-950 text-emerald-400 border border-emerald-500/20"
                    }`}
                  >
                    {obj.isSleeping ? "Asleep" : "Active"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Individual Tracked Hands breakdown */}
        {hands.length > 0 && (
          <div className="border-t border-white/5 pt-3 mt-3 space-y-2">
            <span className="text-[10px] uppercase text-white/30 tracking-widest font-bold">
              Hand Tracking State
            </span>
            {hands.map((hand, idx) => (
              <div
                key={`telemetry-hand-${idx}`}
                className="bg-white/5 rounded-xl p-2.5 border border-white/10 space-y-1.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-neutral-300 font-medium text-[11px]">
                    {hand.handedness} Hand
                  </span>
                  <span className="text-neutral-500 text-[10px]">
                    {(hand.score * 100).toFixed(0)}% conf
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-neutral-500 text-[10px]">Gesture:</span>
                  <span className="text-amber-400 font-semibold uppercase text-[10px]">
                    {hand.gesture.replace("_", " ")}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-neutral-500 text-[10px]">Velocity:</span>
                  <span className="text-neutral-400 text-[10px]">
                    {hand.gestureVelocity.x.toFixed(1)}, {hand.gestureVelocity.y.toFixed(1)}, {hand.gestureVelocity.z.toFixed(1)} m/s
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
