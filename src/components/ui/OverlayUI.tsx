/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  Camera,
  Compass,
  Sliders,
  Settings2,
  Activity,
  RotateCcw,
  Info,
  Dices,
  CircleDot,
  Square,
  Maximize2,
  Atom,
} from "lucide-react";
import { INTERACTIVE_SHAPES, OBJECT_MATERIALS } from "../../config/arConfig";
import { collisionAudio } from "../../utils/audioSynth";
import { useHandTracking } from "../../context/HandTrackingContext";

interface OverlayUIProps {
  onSpawnObject: (shape: string, material: string) => void;
  onClearObjects: () => void;
  onTriggerFountain: () => void;
  handDepthOffset: number;
  onDepthOffsetChange: (val: number) => void;
  facingMode: "user" | "environment";
  onToggleCamera: () => void;
  debugMode: boolean;
  onToggleDebug: () => void;
}

export const OverlayUI: React.FC<OverlayUIProps> = ({
  onSpawnObject,
  onClearObjects,
  onTriggerFountain,
  handDepthOffset,
  onDepthOffsetChange,
  facingMode,
  onToggleCamera,
  debugMode,
  onToggleDebug,
}) => {
  const { isReady, hands } = useHandTracking();
  const [selectedShape, setSelectedShape] = useState<string>("sphere");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("coral");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(true);

  // Audio Toggle
  const toggleMute = () => {
    const nextState = collisionAudio.toggleMute();
    setIsMuted(nextState);
  };

  const getShapeIcon = (id: string) => {
    switch (id) {
      case "cube":
        return <Square className="w-4 h-4" />;
      case "capsule":
        return <Maximize2 className="w-4 h-4 rotate-45" />;
      case "torus":
        return <Atom className="w-4 h-4" />;
      case "dice":
        return <Dices className="w-4 h-4" />;
      case "sphere":
      default:
        return <CircleDot className="w-4 h-4" />;
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col justify-between pointer-events-none z-30 select-none">
      
      {/* 1. Header Row (Elegant Dark Premium Nav Header) */}
      <header className="px-8 py-5 border-b border-white/5 backdrop-blur-md bg-black/20 flex items-center justify-between pointer-events-auto w-full z-10 shadow-[0_4px_30px_rgba(0,0,0,0.4)]">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-white flex items-center justify-center rounded-[4px] shadow-[0_0_15px_rgba(255,255,255,0.15)]">
            <div className="w-4 h-4 bg-black rounded-full" />
          </div>
          <h1 className="text-sm font-semibold tracking-widest uppercase text-white font-sans">
            Lumina AR
          </h1>
          <div className="flex gap-2 ml-4">
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all duration-300 ${
              isReady 
                ? "bg-green-500/10 text-green-400 border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.15)]" 
                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            }`}>
              {isReady ? "LIVE" : "CALIBRATING"}
            </span>
            <span className="px-2 py-0.5 rounded bg-white/5 text-white/50 text-[10px] font-mono border border-white/10 tracking-tighter">
              ACTIVE_RIGIDS: {hands.length > 0 ? "STABLE" : "IDLE"}
            </span>
          </div>
        </div>

        {/* Action controls (Top Bar right) */}
        <div className="flex items-center gap-3">
          {/* Sound toggle button */}
          <button
            onClick={toggleMute}
            className={`p-2.5 rounded-lg bg-white/5 border border-white/10 text-neutral-300 hover:bg-white/10 transition-all pointer-events-auto shadow-lg hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer`}
            title="Toggle Spatial Audio"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-neutral-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Camera switcher */}
          <button
            onClick={onToggleCamera}
            className="px-3.5 py-2 rounded-lg bg-white/5 border border-white/10 text-neutral-300 hover:bg-white/10 transition-all pointer-events-auto shadow-lg hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-mono cursor-pointer"
            title="Switch Camera source"
          >
            <Camera className="w-4 h-4 text-neutral-400" />
            <span className="hidden sm:inline capitalize text-[10px] tracking-widest text-neutral-300">
              {facingMode === "user" ? "Front" : "Rear"}
            </span>
          </button>

          {/* Debug panel toggle */}
          <button
            onClick={onToggleDebug}
            className={`px-3.5 py-2 rounded-lg bg-white/5 border transition-all pointer-events-auto shadow-lg hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-mono cursor-pointer ${
              debugMode ? "border-emerald-500/50 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.15)]" : "border-white/10 text-neutral-300 hover:bg-white/10"
            }`}
            title="Toggle Debug Telemetry"
          >
            <Activity className="w-4 h-4" />
            <span className="hidden sm:inline text-[10px] tracking-widest">
              Debug
            </span>
          </button>
        </div>
      </header>

      {/* 2. Interactive Controls Dashboard Container */}
      <div className="flex-1 w-full px-8 py-6 flex flex-col justify-end gap-6 overflow-y-auto">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          
          {/* Left column: Quick Actions / Calibration Panel */}
          <div className="lg:col-span-4 flex flex-col gap-4 pointer-events-auto max-w-sm w-full">
            
            {/* Spatial Hand Depth Calibration */}
            <div className="bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col gap-3">
              <div className="flex items-center gap-2 text-neutral-300 border-b border-white/5 pb-2">
                <Sliders className="w-4 h-4 text-neutral-400" />
                <span className="text-[10px] uppercase font-mono tracking-widest text-white/50 font-semibold">
                  AR Depth Alignment
                </span>
              </div>
              
              <p className="text-[11px] text-neutral-400 leading-relaxed font-sans">
                Adjust calibration offset so that physical hand visualizers align with dynamic interactive objects.
              </p>

              <div className="flex items-center gap-4 mt-1">
                <input
                  type="range"
                  min="-3.0"
                  max="3.0"
                  step="0.1"
                  value={handDepthOffset}
                  onChange={(e) => onDepthOffsetChange(parseFloat(e.target.value))}
                  className="w-full accent-white h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                />
                <span className="text-[11px] font-mono font-bold text-white min-w-[48px] text-right bg-white/5 px-2 py-0.5 rounded border border-white/5">
                  {handDepthOffset >= 0 ? "+" : ""}
                  {handDepthOffset.toFixed(1)}m
                </span>
              </div>
            </div>

            {/* Active Gestures list - Dynamically rendered like the Design HTML layout */}
            <div className="bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col gap-3">
              <div className="flex items-center gap-2 text-neutral-300 border-b border-white/5 pb-2">
                <Compass className="w-4 h-4 text-neutral-400" />
                <span className="text-[10px] uppercase font-mono tracking-widest text-white/50 font-semibold">
                  Active Gestures
                </span>
              </div>
              <div className="space-y-2">
                {hands.length > 0 ? (
                  hands.map((hand, idx) => (
                    <div 
                      key={`gesture-matrix-${idx}`} 
                      className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between shadow-inner"
                    >
                      <span className="text-xs text-white capitalize font-medium">
                        {hand.handedness === "Left" ? "✋ Left" : "🤚 Right"} {hand.gesture.replace("_", " ")}
                      </span>
                      <span className="text-[10px] font-mono text-green-400 font-semibold bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/20">
                        {hand.score.toFixed(2)}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between opacity-40">
                      <span className="text-xs text-white/70">✋ Open Hand (Catch)</span>
                      <span className="text-[10px] font-mono text-white/40">0.00</span>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between opacity-40">
                      <span className="text-xs text-white/70">✊ Closed Fist (Grab)</span>
                      <span className="text-[10px] font-mono text-white/40">0.00</span>
                    </div>
                    <div className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between opacity-40">
                      <span className="text-xs text-white/70">👍 Thumbs Up (Spawn)</span>
                      <span className="text-[10px] font-mono text-white/40">0.00</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Quick Help Guide */}
            <AnimatePresence>
              {showHelp && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl p-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)] relative"
                >
                  <button
                    onClick={() => setShowHelp(false)}
                    className="absolute top-3.5 right-3.5 text-neutral-500 hover:text-neutral-300 text-[11px] font-mono cursor-pointer"
                  >
                    ✕
                  </button>
                  <div className="flex items-center gap-2 text-neutral-300 pb-2 border-b border-white/5 mb-2">
                    <Info className="w-4 h-4 text-emerald-400" />
                    <span className="text-[10px] uppercase font-mono tracking-widest text-white/50 font-semibold">
                      Interaction Matrix
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-neutral-400">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      Hit, bounce, catch, and scoop items in 3D.
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      Perform <strong className="text-neutral-200 font-medium">Thumbs Up</strong> to spawn active objects.
                    </li>
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Center/Right column: Spawner Deck and Materials */}
          <div className="lg:col-span-8 flex flex-col gap-4 pointer-events-auto w-full">
            <div className="bg-black/40 backdrop-blur-md border border-white/5 rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col gap-5">
              
              {/* Shape Selectors */}
              <div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-white/30 font-bold block mb-3">
                  Primitive Library
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {Object.keys(INTERACTIVE_SHAPES).map((shapeId) => {
                    const active = selectedShape === shapeId;
                    return (
                      <button
                        key={`shape-select-${shapeId}`}
                        onClick={() => setSelectedShape(shapeId)}
                        className={`py-3 px-3.5 rounded-lg border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                          active
                            ? "bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.15)] scale-[1.02]"
                            : "bg-white/5 border-white/10 text-neutral-400 hover:bg-white/10 hover:text-neutral-200"
                        }`}
                      >
                        {getShapeIcon(shapeId)}
                        <span className="text-[10px] capitalize font-semibold tracking-wider">{shapeId}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Material Selectors */}
              <div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-white/30 font-bold block mb-3">
                  Physical Material Shader
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {Object.values(OBJECT_MATERIALS).map((mat) => {
                    const active = selectedMaterial === mat.id;
                    return (
                      <button
                        key={`mat-select-${mat.id}`}
                        onClick={() => setSelectedMaterial(mat.id)}
                        className={`py-2 px-3 rounded-lg border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? "bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.15)] scale-[1.02]"
                            : "bg-white/5 border-white/10 text-neutral-400 hover:bg-white/10 hover:text-neutral-200"
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full border shadow-inner ${active ? "border-black/40" : "border-white/10"}`}
                          style={{ backgroundColor: mat.color }}
                        />
                        <span className="text-[10px] font-mono tracking-wider whitespace-nowrap overflow-hidden text-ellipsis w-full text-center">
                          {mat.name.split(" ")[1]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spawn Deck actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-white/5 pt-5 gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onSpawnObject(selectedShape, selectedMaterial)}
                    className="px-6 py-3 rounded-xl bg-white text-black font-semibold text-xs flex items-center justify-center gap-2 hover:bg-neutral-200 transition-all shadow-[0_4px_20px_rgba(255,255,255,0.15)] active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Spawn Object
                  </button>

                  <button
                    onClick={onTriggerFountain}
                    className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-neutral-200 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-white/10 transition-all active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Spawn Fountain
                  </button>
                </div>

                <button
                  onClick={onClearObjects}
                  className="px-5 py-3 rounded-xl bg-red-950/20 hover:bg-red-900/20 border border-red-500/20 text-red-400 font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Sandbox
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* 3. Bottom Status Bar (Elegant Dark footer element matching the design spec perfectly) */}
      <footer className="px-8 py-3.5 bg-black/60 border-t border-white/5 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between pointer-events-auto w-full gap-2 text-[10px] font-mono uppercase tracking-widest select-none z-10 shadow-[0_-4px_30px_rgba(0,0,0,0.4)]">
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isReady ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-neutral-600 animate-pulse"}`} />
            <span className="text-white/60 font-medium">CAMERA: {facingMode === "user" ? "SONY IMX476 FRONT (4K)" : "ENVIRONMENT BACK"}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
            <span className="text-white/60 font-medium">OneEuroFilter: Smoothing Enabled</span>
          </div>
        </div>
        <div className="text-white/30 italic font-mono text-[9px] lowercase">
          v1.0.4-production // 0x48A2..F3
        </div>
      </footer>

    </div>
  );
};
