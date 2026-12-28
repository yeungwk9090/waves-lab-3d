# Interactive 3D Waves Lab — High School Physics

An interactive 3D high school physics waves laboratory built with **Three.js**, **KaTeX**, and the **Web Audio API**, aligned with **HKDSE / A-Level / IB / AP Physics** (trilingual: **English / 繁體中文 / 简体中文**).

- **Live Website:** https://yeungwk9090.github.io/waves-lab-3d/
- **Companion Optics Lab:** https://yeungwk9090.github.io/optics-lab-3d/

## Features

- **24 Interactive 3D Experiments** across 4 thematic groups:
  - **Wave Fundamentals & Superposition (4):** Transverse & Longitudinal Waves, Wave Graphs ($y\text{–}x$ vs. $y\text{–}t$) & Phase, Wave Speed on a String & Boundary, Pulse Superposition & End Reflection.
  - **2D Wavefronts & Standing Waves (6):** Ripple Tank I (Reflection, Refraction & Curved Barriers), Ripple Tank II (Diffraction: Gaps, Obstacles & Harbours), Ripple Tank III (Two-Source Interference), Stationary Waves on a String (Melde's), Resonance in Air Columns (Open & Closed Pipes), Musical Harmonics & Fourier Timbre.
  - **Sound Waves & Acoustics (7):** Audible Range & Hearing Test, CRO Oscilloscope (with clickable 3D front-panel `TIME/DIV` & `VOLTS/DIV` buttons), Speed of Sound & Mediums (Echo, Dual-Mic, CRO Phase & Vacuum Bell Jar), Two-Loudspeaker Interference & Doorway Diffraction, Acoustic Beats & Tuning Forks, Doppler Effect / Mach Cone / Redshift, Sound Intensity & Decibel Scale.
  - **EM Waves & Real-World Applications (7):** EM Waves ($E \perp B$) & Spectrum Explorer, 3 cm Microwave Lab Bench, Ultrasound A-Scan (Pulse-Echo & Acoustic Impedance), Ultrasound B-Scan (2D Brightness Imaging), Atmospheric Sound Refraction (Day vs. Night), Active Noise Cancellation (ANC) Headphones, Seismic Waves (P & S Waves) & Shadow Zones.
- **Dual Camera View:** Smooth switch between **3D Lab Perspective** (orbit/zoom + draggable 3D handles) and **2D Orthographic Schematic** (`V`).
- **Animation Play Speed:** Adjustable `0.1×`–`2.5×` playback speed across all animated simulations.
- **Procedural Web Audio Sound Effects:** Muted by default (`M` or in-panel **Play Sound Effect** toggle) for audible tones, beats, sirens, sonic booms, claps/echoes, bells, foghorns, ANC cancellation, and ear-safe hearing tests.
- **Lab Graph & Data Export (`G`):** Live theoretical curves, `+ Point` logging with automatic OLS linear regression, data tables, and CSV / PNG export.
- **Learning Suite (`T` / `Q` / `C`):** Trilingual Theory & Walkthrough guides, 96 simulator-verifiable True/False concept questions, and 48 auto-gradable numerical calculation challenges.
- **Dark Lab & Classroom Projector Themes** + shareable parameter deep links.

## Running Locally

No build step required — serve the directory over any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.
