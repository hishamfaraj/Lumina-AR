/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { CAMERA_CONFIG } from "../config/arConfig";

export interface CameraDevice {
  deviceId: string;
  label: string;
}

export function useWebcam() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [permissionState, setPermissionState] = useState<"prompt" | "granted" | "denied">("prompt");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Enumerate webcam devices
  const updateDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices
        .filter(device => device.kind === "videoinput")
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${allDevices.indexOf(device) + 1}`,
        }));
      setDevices(videoDevices);
    } catch (err) {
      console.warn("Failed to enumerate media devices:", err);
    }
  }, []);

  // Stop current video stream
  const stopStream = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [stream]);

  // Start video stream with chosen constraints
  const startStream = useCallback(async (deviceId?: string, preferredFacing?: "user" | "environment") => {
    setIsLoading(true);
    setError(null);
    stopStream();

    const targetFacing = preferredFacing || facingMode;
    const constraints: MediaStreamConstraints = {
      audio: false,
      video: deviceId
        ? { deviceId: { exact: deviceId } }
        : {
            facingMode: targetFacing,
            width: { ideal: CAMERA_CONFIG.resolutions.high.width },
            height: { ideal: CAMERA_CONFIG.resolutions.high.height },
          },
    };

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setPermissionState("granted");

      // Bind to the video element
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => {
            console.error("Video play interrupted:", e);
          });
        };
      }

      // Read active tracks to find which camera is being used
      const activeTrack = mediaStream.getVideoTracks()[0];
      if (activeTrack) {
        const settings = activeTrack.getSettings();
        if (settings.deviceId) {
          setActiveDeviceId(settings.deviceId);
        }
        if (settings.facingMode) {
          setFacingMode(settings.facingMode as "user" | "environment");
        }
      }

      await updateDevices();
    } catch (err: any) {
      console.error("Camera access error:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setPermissionState("denied");
        setError("Camera permission denied. Please allow camera access in your browser settings.");
      } else {
        setError(`Failed to open camera: ${err.message || "Unknown error"}`);
      }
    } finally {
      setIsLoading(false);
    }
  }, [facingMode, stopStream, updateDevices]);

  // Handle switching cameras
  const switchCamera = useCallback(async (deviceId: string) => {
    setActiveDeviceId(deviceId);
    await startStream(deviceId);
  }, [startStream]);

  // Toggle front/back facing camera
  const toggleFacingMode = useCallback(async () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    await startStream(undefined, nextFacing);
  }, [facingMode, startStream]);

  // Request initial stream on mount
  useEffect(() => {
    startStream();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return {
    videoRef,
    stream,
    devices,
    activeDeviceId,
    facingMode,
    permissionState,
    isLoading,
    error,
    startStream,
    switchCamera,
    toggleFacingMode,
    refreshDevices: updateDevices,
  };
}
