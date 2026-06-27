# AuraAR - Browser AR Hand Physics Sandbox

AuraAR is a browser-based, high-performance Augmented Reality (AR) sandbox. It combines real-time computer vision, 3D graphics, and dynamic physics simulations to allow users to interact with realistic 3D objects using their bare hands—directly in any modern web browser without proprietary plugins, external SDKs, or app store downloads.

---

## 🎨 Visual Preview & Design Concept

The interface is modeled after high-fidelity design standards like **Apple**, **Stripe**, and **Linear**:
- **Sleek Glassmorphic Controls**: Transparent backdrops with subtle borders and rich saturation blurs overlay the active video stream beautifully.
- **Dynamic Gesture Lighting**: Visual skeletal hand models automatically change colors based on current gestures (e.g., gold for Thumbs Up, neon cyan for Pinch, fiery orange for Closed Fist).
- **Elegant Negative Space**: Content-dense elements are organized in clean card matrices with spacious padding to prioritize the viewport canvas.

---

## 🛠️ Architectural Foundations

```
src/
├── config/
│   └── arConfig.ts           # Centralised configuration, material definitions, physics parameters
├── context/
│   └── HandTrackingContext.tsx  # Asynchronous WASM initialization, MediaPipe pipeline and coordinates projection
├── gestures/
│   └── gestureRecognizer.ts  # 3D trigonometric pose classification and temporal movement analysis
├── hooks/
│   └── useWebcam.ts          # Camera enumeration, permission gating, constraint optimization
├── components/
│   ├── ar/
│   │   ├── ARScene.tsx       # R3F canvas mounting, lights, shadows, environment reflections, and physics triggers
│   │   ├── ObjectManager.tsx # Spawns PBR materials, maps collisions, manages offscreen recycling
│   │   └── WebcamBackground.tsx # Mirrored video canvas underlay
│   ├── handtracking/
│   │   └── HandVisualizer.tsx# Skeletal cylinder bones and neon joint rendering
│   ├── physics/
│   │   └── FingerColliders.tsx # Kinematic fingertip colliders with velocity interpolation
│   └── ui/
│       ├── OverlayUI.tsx     # Stripe-like HUD menu, materials configuration, depth sliders
│       └── DebugPanel.tsx    # Monospaced developer diagnostic stats panel
├── utils/
│   ├── audioSynth.ts         # Real-time Web Audio API procedural collision sound synthesizer
│   └── oneEuroFilter.ts      # Low-latency adaptive low-pass signal filter for 3D landmarks
├── App.tsx                   # Master App orchestrator and permissions barrier
├── main.tsx                  # Web mounting entry point
└── index.css                 # Global stylesheet with font injections
```

---

## ⚡ Engineering & Performance Optimizations

1. **One Euro Adaptive Filter**: Hand tracking landmarks suffer from micro-jitter caused by sensor noise. AuraAR implements a full 3D **One Euro Filter** class for all 21 joint nodes. It uses an adaptive cutoff frequency that filters high-frequency noise when stationary, while instantly opening the filter during fast actions to preserve reactivity.
2. **Velocity Interpolation**: MediaPipe's hand tracking model runs at ~30Hz to preserve CPU and battery life, while the physics/render loops execute at a solid 60+ FPS. AuraAR predicts joint positions between inference ticks using historical hand velocities to guarantee smooth kinematic collider movement.
3. **Allocation-Free Physics Recycling**: Instantiating and destroying rigid bodies in a running physics world causes garbage collection (GC) spikes, resulting in noticeable frame drops. AuraAR pre-allocates up to 12 kinematic bodies (6 per hand). When a hand is lost from the video feed, its colliders are teleported to safe coordinate offsets `[2000, 2000, 2000]` rather than destroyed, eliminating GC pauses.
4. **Procedural Audio Synthesis**: Instead of downloading, loading, and playing static `.mp3` audio files—which suffer from CORS issues and latency—AuraAR synthesizes physical collision sounds on-the-fly using the browser's **Web Audio API**. Impact sound types (metallic gong, crystal tinkle, rubber pop, hollow hum) are procedurally modeled, varying their volume, frequency, and panning dynamically based on collision velocity, mass, and viewport horizontal offset.

---

## 🔬 Mathematical Coordinate Projection

To project MediaPipe's 2D normalized camera coordinates $(x \in [0, 1], y \in [0, 1])$ to Three.js world coordinates $(X, Y)$ at a depth $Z$ using the active perspective camera:

$$X = (1.0 - 2.0 \cdot x) \cdot \frac{\text{ViewportWidth}}{2}$$

*(if the front camera is mirrored, otherwise $X = (2.0 \cdot x - 1.0) \cdot \frac{\text{ViewportWidth}}{2}$)*

$$Y = (1.0 - 2.0 \cdot y) \cdot \frac{\text{ViewportHeight}}{2}$$

$$Z = -z \cdot \text{ViewportWidth} \cdot 0.7 + \text{CalibrationOffset}$$

By querying React Three Fiber's responsive `viewport` parameters directly inside the render loop, coordinate conversion remains accurate during rapid browser resizing, device orientation flips, or screen aspect-ratio updates.

---

## 🕹️ Interaction Gesture Matrix

- ✋ **Open Hand**: Activates emerald neon indicators. Ideal for catching and carrying objects.
- ✊ **Closed Fist**: Hand turns fiery orange. Increases physical surface tension to smash and throw objects.
- 🤏 **Pinch**: Clamped cyan joints. Perfect for delicate precision interactions.
- 👍 **Thumbs Up**: Superpower trigger. Spawns dynamic objects directly from the physical tip of your thumb!

---

## 🚀 Execution & Setup Instructions

### 1. Installation

AuraAR relies on standard modern dependencies and does not require local native compilation.

```bash
# Clone the repository
git clone <repository-url>
cd <repository-folder>

# Install all node modules
npm install
```

### 2. Local Development

Run the Vite development server locally:

```bash
npm run dev
```

Open `http://localhost:3000` in your web browser. Ensure you grant camera permission when prompted.

### 3. Production Compilation

Build the highly optimized bundle:

```bash
npm run build
```

The output will be compiled into the `dist/` directory as highly-efficient static HTML, JS, and CSS files, ready to be hosted on Netlify, Vercel, Firebase Hosting, or Cloud Run.
