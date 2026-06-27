/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * First-order Low-Pass Filter
 */
class LowPassFilter {
  private s: number = 0;
  private initialized: boolean = false;

  constructor(private alpha: number) {}

  public filter(value: number): number {
    if (!this.initialized) {
      this.s = value;
      this.initialized = true;
      return value;
    }
    this.s = this.alpha * value + (1.0 - this.alpha) * this.s;
    return this.s;
  }

  public setAlpha(alpha: number) {
    this.alpha = alpha;
  }

  public lastValue(): number {
    return this.s;
  }
}

/**
 * One Euro Filter for adaptive signal smoothing (designed for human motion/hand-tracking)
 */
export class OneEuroFilter {
  private xFilter: LowPassFilter;
  private dxFilter: LowPassFilter;
  private lastTime: number = -1;

  constructor(
    private minCutoff: number = 1.0,
    private beta: number = 0.007,
    private dcutoff: number = 1.0
  ) {
    this.xFilter = new LowPassFilter(0.5);
    this.dxFilter = new LowPassFilter(0.5);
  }

  private alpha(cutoff: number, rate: number): number {
    const tau = 1.0 / (2.0 * Math.PI * cutoff);
    const te = 1.0 / rate;
    return 1.0 / (1.0 + tau / te);
  }

  public filter(value: number, timestamp: number): number {
    if (this.lastTime === -1) {
      this.lastTime = timestamp;
      this.xFilter.filter(value);
      this.dxFilter.filter(0);
      return value;
    }

    const dt = (timestamp - this.lastTime) / 1000.0;
    if (dt <= 0) return this.xFilter.lastValue();
    
    const rate = 1.0 / dt;
    this.lastTime = timestamp;

    const dx = (value - this.xFilter.lastValue()) * rate;
    const edx = this.dxFilter.filter(dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);

    this.xFilter.setAlpha(this.alpha(cutoff, rate));
    return this.xFilter.filter(value);
  }
}

/**
 * Filter manager for a single Hand (21 landmarks, x,y,z each)
 */
export class HandFilter {
  private filters: OneEuroFilter[][] = [];

  constructor(minCutoff: number = 1.5, beta: number = 0.05) {
    // 21 landmarks, each has x, y, z (3 components)
    for (let i = 0; i < 21; i++) {
      this.filters.push([
        new OneEuroFilter(minCutoff, beta),
        new OneEuroFilter(minCutoff, beta),
        new OneEuroFilter(minCutoff, beta),
      ]);
    }
  }

  public filterLandmarks(
    landmarks: { x: number; y: number; z: number }[],
    timestamp: number
  ): { x: number; y: number; z: number }[] {
    return landmarks.map((lm, index) => {
      if (index >= this.filters.length) return lm;
      const fx = this.filters[index][0].filter(lm.x, timestamp);
      const fy = this.filters[index][1].filter(lm.y, timestamp);
      const fz = this.filters[index][2].filter(lm.z, timestamp);
      return { x: fx, y: fy, z: fz };
    });
  }
}
