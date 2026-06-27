/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { HandFilter } from "../utils/oneEuroFilter";
import { GestureRecognizer, GestureType } from "../gestures/gestureRecognizer";
import { HAND_TRACKING_CONFIG } from "../config/arConfig";

export interface HandData {
  landmarks: { x: number; y: number; z: number }[];
  smoothedLandmarks: { x: number; y: number; z: number }[];
  gesture: GestureType;
  gestureVelocity: { x: number; y: number; z: number };
  gestureIntensity: number;
  handedness: "Left" | "Right";
  score: number;
}

interface HandTrackingContextProps {
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  hands: HandData[];
  fps: number;
  inferenceTime: number;
  initialize: (videoElement: HTMLVideoElement) => Promise<void>;
  stopTracking: () => void;
  isTrackingActive: boolean;
}

const HandTrackingContext = createContext<HandTrackingContextProps | undefined>(undefined);

export const useHandTracking = () => {
  const context = useContext(HandTrackingContext);
  if (!context) {
    throw new Error("useHandTracking must be used within a HandTrackingProvider");
  }
  return context;
};

export const HandTrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hands, setHands] = useState<HandData[]>([]);
  const [fps, setFps] = useState<number>(0);
  const [inferenceTime, setInferenceTime] = useState<number>(0);
  const [isTrackingActive, setIsTrackingActive] = useState<boolean>(false);

  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Smoothers and Recognizers per hand index (Left, Right)
  const filtersRef = useRef<Record<string, HandFilter>>({});
  const recognizersRef = useRef<Record<string, GestureRecognizer>>({});

  // Performance metrics tracking
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(0);

  // Cleanup helper
  const stopTracking = useCallback(() => {
    setIsTrackingActive(false);
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
    setHands([]);
  }, []);

  // Initialize MediaPipe HandLandmarker
  const initialize = useCallback(async (videoElement: HTMLVideoElement) => {
    if (landmarkerRef.current) {
      activeVideoRef.current = videoElement;
      setIsTrackingActive(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // Fetch vision tasks WASM bundle from CDN asynchronously
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm"
      );

      // Create Hand Landmarker instance
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      landmarkerRef.current = landmarker;
      activeVideoRef.current = videoElement;
      setIsReady(true);
      setIsTrackingActive(true);
    } catch (err: any) {
      console.error("Failed to initialize MediaPipe Hand Landmarker:", err);
      setError(`MediaPipe Hand Tracking failed to load: ${err.message || err}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Main high-performance tracking loop
  useEffect(() => {
    let lastVideoTime = -1;
    let isActive = true;

    const processFrame = () => {
      if (!isActive) return;

      const landmarker = landmarkerRef.current;
      const video = activeVideoRef.current;

      if (isTrackingActive && landmarker && video && video.readyState >= 3) {
        const currentTime = video.currentTime;
        
        // Only run inference if there's a new video frame to save CPU
        if (currentTime !== lastVideoTime) {
          lastVideoTime = currentTime;
          const startTime = performance.now();

          try {
            const result = landmarker.detectForVideo(video, startTime);
            const endTime = performance.now();
            setInferenceTime(Math.round(endTime - startTime));

            // Process tracking results
            if (result && result.landmarks) {
              const currentTimestamp = Date.now();
              const detectedHands: HandData[] = [];

              for (let i = 0; i < result.landmarks.length; i++) {
                const landmarks = result.landmarks[i];
                const handednessInfo = result.handedness[i]?.[0];
                const handedness = (handednessInfo?.categoryName === "Left" ? "Left" : "Right") as "Left" | "Right";
                const score = handednessInfo?.score || 0.0;

                // Unique ID based on handedness to maintain filter state continuity
                const handId = handedness;

                // Instantiate OneEuro filters dynamically if not present
                if (!filtersRef.current[handId]) {
                  filtersRef.current[handId] = new HandFilter(
                    HAND_TRACKING_CONFIG.oneEuroMinCutoff,
                    HAND_TRACKING_CONFIG.oneEuroBeta
                  );
                }
                if (!recognizersRef.current[handId]) {
                  recognizersRef.current[handId] = new GestureRecognizer();
                }

                const filter = filtersRef.current[handId];
                const recognizer = recognizersRef.current[handId];

                // Smooth coordinates using the adaptive One Euro Filter
                const smoothed = filter.filterLandmarks(landmarks, currentTimestamp);

                // Run gesture analysis
                const gestureResult = recognizer.analyze(smoothed, currentTimestamp);

                detectedHands.push({
                  landmarks,
                  smoothedLandmarks: smoothed,
                  gesture: gestureResult.gesture,
                  gestureVelocity: gestureResult.velocity,
                  gestureIntensity: gestureResult.intensity,
                  handedness,
                  score,
                });
              }

              setHands(detectedHands);
            }

            // Calculate active FPS
            frameCountRef.current += 1;
            const now = performance.now();
            if (now - lastFpsUpdateRef.current >= 1000) {
              setFps(Math.round((frameCountRef.current * 1000) / (now - lastFpsUpdateRef.current)));
              frameCountRef.current = 0;
              lastFpsUpdateRef.current = now;
            }
          } catch (err) {
            console.warn("Hand landmarker inference error:", err);
          }
        }
      }

      // Schedule next frame check
      animationFrameIdRef.current = requestAnimationFrame(processFrame);
    };

    if (isTrackingActive) {
      lastFpsUpdateRef.current = performance.now();
      animationFrameIdRef.current = requestAnimationFrame(processFrame);
    }

    return () => {
      isActive = false;
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [isTrackingActive]);

  return (
    <HandTrackingContext.Provider
      value={{
        isLoading,
        isReady,
        error,
        hands,
        fps,
        inferenceTime,
        initialize,
        stopTracking,
        isTrackingActive,
      }}
    >
      {children}
    </HandTrackingContext.Provider>
  );
};
