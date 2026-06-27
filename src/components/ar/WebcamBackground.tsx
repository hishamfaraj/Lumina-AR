/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { RefObject } from "react";

interface WebcamBackgroundProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  facingMode: "user" | "environment";
  isLoaded: boolean;
}

export const WebcamBackground: React.FC<WebcamBackgroundProps> = ({
  videoRef,
  facingMode,
  isLoaded,
}) => {
  const isMirrored = facingMode === "user";

  return (
    <div
      id="ar-webcam-container"
      className="absolute inset-0 w-full h-full overflow-hidden bg-[#050505] z-0 pointer-events-none"
    >
      {/* Elegant Dark Background Gradients */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#050505] via-[#121214] to-[#050505] opacity-95 z-0" />
      
      {/* High-Fidelity Spatial Grid Dots Matrix */}
      <div 
        className="absolute inset-0 opacity-30 mix-blend-overlay z-0" 
        style={{
          backgroundImage: "radial-gradient(circle at 50% 50%, #555 1px, transparent 1px)",
          backgroundSize: "40px 40px"
        }}
      />

      <video
        id="ar-webcam-video"
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover transition-opacity duration-700 relative z-10 ${
          isLoaded ? "opacity-60 mix-blend-screen" : "opacity-0"
        } ${isMirrored ? "scale-x-[-1]" : ""}`}
        style={{
          transformOrigin: "center center",
        }}
      />
      
      {/* Dynamic ambient color matching overlay (extremely subtle vignette to ground the 3D scene) */}
      <div 
        id="ar-vignette-overlay"
        className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-[#050505]/70 pointer-events-none mix-blend-multiply z-20"
      />
    </div>
  );
};
