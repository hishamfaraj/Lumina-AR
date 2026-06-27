/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GestureType =
  | "none"
  | "open_hand"
  | "closed_fist"
  | "pinch"
  | "grab"
  | "throw"
  | "swipe_left"
  | "swipe_right"
  | "point"
  | "thumbs_up"
  | "peace";

interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface HandStateHistory {
  landmarks: Landmark[];
  timestamp: number;
  gesture: GestureType;
}

export class GestureRecognizer {
  private history: HandStateHistory[] = [];
  private readonly HISTORY_LIMIT = 15; // Track ~250ms of movement at 60fps

  /**
   * Euclidean distance between two 3D landmarks
   */
  private dist(a: Landmark, b: Landmark): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
  }

  /**
   * Helper to check if a finger is extended
   */
  private isFingerExtended(
    tip: Landmark,
    dip: Landmark,
    pip: Landmark,
    mcp: Landmark
  ): boolean {
    // A finger is extended if the tip is further from the base MCP than the PIP/DIP joints
    const mcpToTip = this.dist(mcp, tip);
    const mcpToPip = this.dist(mcp, pip);
    return mcpToTip > mcpToPip * 1.2;
  }

  /**
   * Detects the active gesture based on 3D landmarks and historical motion
   */
  public analyze(landmarks: Landmark[], timestamp: number): {
    gesture: GestureType;
    velocity: { x: number; y: number; z: number };
    intensity: number;
  } {
    if (!landmarks || landmarks.length < 21) {
      return { gesture: "none", velocity: { x: 0, y: 0, z: 0 }, intensity: 0 };
    }

    // 1. Calculate current Hand velocity based on wrist position (index 0)
    let velocity = { x: 0, y: 0, z: 0 };
    if (this.history.length > 0) {
      const prev = this.history[this.history.length - 1];
      const dt = (timestamp - prev.timestamp) / 1000.0; // in seconds
      if (dt > 0.001) {
        velocity = {
          x: (landmarks[0].x - prev.landmarks[0].x) / dt,
          y: (landmarks[0].y - prev.landmarks[0].y) / dt,
          z: (landmarks[0].z - prev.landmarks[0].z) / dt,
        };
      }
    }

    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);

    // 2. Identify Extension of individual fingers
    const indexExtended = this.isFingerExtended(landmarks[8], landmarks[7], landmarks[6], landmarks[5]);
    const middleExtended = this.isFingerExtended(landmarks[12], landmarks[11], landmarks[10], landmarks[9]);
    const ringExtended = this.isFingerExtended(landmarks[16], landmarks[15], landmarks[14], landmarks[13]);
    const pinkyExtended = this.isFingerExtended(landmarks[20], landmarks[19], landmarks[18], landmarks[17]);

    // For thumb, check distance between thumb TIP (4) and index MCP (5)
    // MediaPipe coordinate space: standard normalized coords.
    const thumbTip = landmarks[4];
    const thumbIP = landmarks[3];
    const thumbBase = landmarks[1];
    
    // Thumb is extended if TIP is far from pinky base
    const thumbExtended = this.dist(thumbTip, landmarks[17]) > this.dist(thumbIP, landmarks[17]) * 1.15;

    // 3. Distance checks for Pinch and Grab
    const thumbIndexDist = this.dist(thumbTip, landmarks[8]);
    const thumbMiddleDist = this.dist(thumbTip, landmarks[12]);

    // 4. Determine static poses
    let detectedGesture: GestureType = "none";

    if (thumbExtended && indexExtended && middleExtended && ringExtended && pinkyExtended) {
      detectedGesture = "open_hand";
    } else if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended && !thumbExtended) {
      detectedGesture = "closed_fist";
    } else if (indexExtended && middleExtended && !ringExtended && !pinkyExtended && !thumbExtended) {
      detectedGesture = "peace";
    } else if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended && !thumbExtended) {
      detectedGesture = "point";
    } else if (thumbExtended && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
      // In MediaPipe: -y is UP. So thumb is UP if tip is above (less than) MCP
      if (thumbTip.y < landmarks[2].y) {
        detectedGesture = "thumbs_up";
      }
    } else if (thumbIndexDist < 0.04 && middleExtended && ringExtended && pinkyExtended) {
      detectedGesture = "pinch";
    } else if (thumbIndexDist < 0.05 && thumbMiddleDist < 0.05 && !ringExtended && !pinkyExtended) {
      detectedGesture = "grab";
    }

    // 5. Evaluate dynamic movements using history
    // THROW detection: Sudden transition from Closed/Grab to Open Hand with high speed
    if (detectedGesture === "open_hand" && speed > 1.2) {
      const recentGrab = this.history.slice(-6).some(h => h.gesture === "closed_fist" || h.gesture === "grab");
      if (recentGrab) {
        detectedGesture = "throw";
      }
    }

    // SWIPE detection: High speed in a predominantly horizontal direction with relatively flat Y
    if (speed > 2.0 && Math.abs(velocity.x) > Math.abs(velocity.y) * 2.0) {
      if (velocity.x > 0) {
        detectedGesture = "swipe_right";
      } else {
        detectedGesture = "swipe_left";
      }
    }

    // Append to history
    this.history.push({
      landmarks: JSON.parse(JSON.stringify(landmarks)),
      timestamp,
      gesture: detectedGesture,
    });

    if (this.history.length > this.HISTORY_LIMIT) {
      this.history.shift();
    }

    return {
      gesture: detectedGesture,
      velocity,
      intensity: speed,
    };
  }
}
