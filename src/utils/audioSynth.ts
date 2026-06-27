/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  public init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API not supported in this browser.", e);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (!muted && this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public toggleMute(): boolean {
    this.setMute(!this.isMuted);
    return this.isMuted;
  }

  public getMuteState(): boolean {
    return this.isMuted;
  }

  /**
   * Plays a synthesized collision sound based on object material, impact velocity, and mass.
   * @param material Type of material (e.g. "glass", "metal", "hologram", "rubber")
   * @param velocity Relative velocity of the impact
   * @param mass Mass of the colliding object
   * @param xPosition Horizontal position of collision in viewport (-1 to +1) for stereo panning
   */
  public playCollisionSound(
    material: string,
    velocity: number,
    mass: number = 1.0,
    xPosition: number = 0
  ) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    // Resume AudioContext if it was suspended (browser security autoplay policies)
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
      return;
    }

    const now = this.ctx.currentTime;
    
    // Normalize impact intensity based on physics velocity and object mass
    // Range roughly scaled between 0.05 and 1.0
    const impulse = velocity * Math.sqrt(mass);
    const force = Math.min(Math.max(impulse * 0.15, 0.05), 1.0);

    // Create Audio Nodes
    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, now);

    // Create stereo panner for dynamic positional audio
    let lastNode: AudioNode = gainNode;
    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      const clampedX = Math.min(Math.max(xPosition, -1.0), 1.0);
      panner.pan.setValueAtTime(clampedX, now);
      gainNode.connect(panner);
      lastNode = panner;
    }
    lastNode.connect(this.ctx.destination);

    // Dynamic Sound Synthesis based on Material properties
    switch (material) {
      case "glass": {
        // Crystal-clear high frequency ring with quick primary decay and tiny sub-harmonic shimmer
        const osc1 = this.ctx.createOscillator();
        osc1.type = "sine";
        const pitchFreq = 900 + (1.0 / Math.max(0.1, mass)) * 150 + Math.random() * 100;
        osc1.frequency.setValueAtTime(pitchFreq, now);
        osc1.frequency.exponentialRampToValueAtTime(pitchFreq * 0.95, now + 0.1);

        osc1.connect(gainNode);
        gainNode.gain.linearRampToValueAtTime(force * 0.4, now + 0.003);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

        osc1.start(now);
        osc1.stop(now + 0.4);

        // Shimmer oscillator
        const osc2 = this.ctx.createOscillator();
        const shimGain = this.ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(pitchFreq * 1.618, now); // Golden ratio harmonic
        
        shimGain.gain.setValueAtTime(0, now);
        shimGain.gain.linearRampToValueAtTime(force * 0.15, now + 0.003);
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

        osc2.connect(shimGain);
        shimGain.connect(gainNode);
        
        osc2.start(now);
        osc2.stop(now + 0.2);
        break;
      }

      case "metal": {
        // High-quality multi-frequency ringing gong/chime
        // Thick low-freq strike, followed by non-harmonic high-freq bell rings
        const oscMain = this.ctx.createOscillator();
        oscMain.type = "triangle";
        const baseFreq = 220 + (1.0 / Math.max(0.1, mass)) * 60;
        oscMain.frequency.setValueAtTime(baseFreq, now);

        oscMain.connect(gainNode);
        gainNode.gain.linearRampToValueAtTime(force * 0.55, now + 0.002);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        oscMain.start(now);
        oscMain.stop(now + 0.45);

        // Ring 1 (metallic dissonance)
        const oscRing1 = this.ctx.createOscillator();
        const r1Gain = this.ctx.createGain();
        oscRing1.type = "sine";
        oscRing1.frequency.setValueAtTime(baseFreq * 2.76, now);
        r1Gain.gain.setValueAtTime(0, now);
        r1Gain.gain.linearRampToValueAtTime(force * 0.2, now + 0.005);
        r1Gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8); // Long ring decay

        oscRing1.connect(r1Gain);
        r1Gain.connect(gainNode);
        oscRing1.start(now);
        oscRing1.stop(now + 0.9);

        // Ring 2 (high sheen)
        const oscRing2 = this.ctx.createOscillator();
        const r2Gain = this.ctx.createGain();
        oscRing2.type = "sine";
        oscRing2.frequency.setValueAtTime(baseFreq * 5.4, now);
        r2Gain.gain.setValueAtTime(0, now);
        r2Gain.gain.linearRampToValueAtTime(force * 0.1, now + 0.004);
        r2Gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

        oscRing2.connect(r2Gain);
        r2Gain.connect(gainNode);
        oscRing2.start(now);
        oscRing2.stop(now + 0.25);
        break;
      }

      case "glow":
      case "hologram": {
        // Sci-Fi sweep chime, synth rise
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        const baseFreq = 500 + Math.random() * 50;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, now + 0.3);

        osc.connect(gainNode);
        gainNode.gain.linearRampToValueAtTime(force * 0.35, now + 0.04); // Slightly slower attack
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

        osc.start(now);
        osc.stop(now + 0.55);
        break;
      }

      case "rubber":
      default: {
        // Deep rubbery thump, quick downward frequency modulation
        const osc = this.ctx.createOscillator();
        osc.type = "sine";
        const baseFreq = 130 + (1.0 / Math.max(0.1, mass)) * 40;
        osc.frequency.setValueAtTime(baseFreq * 1.8, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, now + 0.08);

        osc.connect(gainNode);
        gainNode.gain.linearRampToValueAtTime(force * 0.7, now + 0.002);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }
    }
  }
}

export const collisionAudio = new AudioSynthEngine();
