/**
 * Structured, student-friendly physics theory guides for all 24 Interactive 3D Waves Lab experiments.
 * Targeted at HKDSE / A-Level / IB / AP Physics standard with KaTeX-ready equations.
 */

export const THEORY_GUIDES = {
  // ─── Group 1: Wave Fundamentals & Superposition ──────────────────────

  transverseLongitudinal: {
    title: 'Transverse & Longitudinal Waves',
    category: 'Wave Fundamentals & Superposition',
    summary:
      'Contrasts transverse waves (particles oscillating perpendicular to energy propagation, such as waves on a rope or electromagnetic waves) with longitudinal waves (particles oscillating parallel to energy propagation, such as sound waves with alternating compressions and rarefactions). Demonstrates how progressive waves transfer energy without net transport of matter.',
    equations: [
      {
        label: 'Universal Wave Equation',
        latex: 'v = f\\lambda = \\frac{\\lambda}{T}',
        note: 'Links wave speed v, frequency f, period T, and wavelength λ for every periodic progressive wave.'
      },
      {
        label: 'Frequency & Period',
        latex: 'f = \\frac{1}{T}',
        note: 'Frequency (Hz) is the number of complete oscillations per second; period (s) is the time for one cycle.'
      },
      {
        label: 'Travelling Harmonic Wave',
        latex: 'y(x, t) = A\\sin\\!\\left(2\\pi\\left(\\frac{t}{T} - \\frac{x}{\\lambda}\\right)\\right)',
        note: 'Describes a sinusoidal wave of amplitude A travelling in the +x direction.'
      },
      {
        label: 'Maximum Particle Speed (SHM)',
        latex: 'v_{\\max} = 2\\pi f A',
        note: 'Peak oscillation speed of an individual medium particle passing through equilibrium—distinct from wave speed v.'
      }
    ],
    concepts: [
      'In a transverse wave, medium particles vibrate perpendicular to the direction of wave travel, forming alternating crests and troughs; in a longitudinal wave, particles vibrate parallel to wave travel, forming alternating compressions (high pressure/density) and rarefactions (low pressure/density).',
      'A progressive wave transfers energy and momentum from the source to distant points, yet there is ZERO net transport of the medium itself—each particle simply executes simple harmonic motion (SHM) about its own fixed equilibrium position.',
      'One wavelength λ is the shortest distance between two successive points vibrating strictly in phase: crest-to-crest, trough-to-trough, compression-to-compression, or rarefaction-to-rarefaction. Adjacent compression and rarefaction are separated by λ/2.',
      'Wave speed v is governed solely by the physical properties of the medium (tension, stiffness, density), whereas particle velocity v_p oscillates between ±2πfA and depends on both frequency and amplitude.',
      'In a longitudinal wave, pressure/density variation is 90° (π/2 rad) out of phase with particle displacement: the centres of compressions and rarefactions sit at points of ZERO displacement where surrounding particles crowd inward or pull outward.'
    ],
    walkthrough: [
      {
        step: 'Track a Single Transverse Particle',
        instruction:
          'Select Transverse mode and focus on a single highlighted bead. Observe that it moves strictly up and down along a vertical line while the wave crests travel steadily rightward across the bench.'
      },
      {
        step: 'Inspect Compressions & Rarefactions',
        instruction:
          'Switch to Longitudinal mode. Watch closely spaced compression bands and wide rarefaction bands travel horizontally while each individual particle oscillates purely left and right about its equilibrium mark.'
      },
      {
        step: 'Verify v = fλ at Fixed Wave Speed',
        instruction:
          'Double the driving frequency f while keeping wave speed v constant. Confirm from the ruler and Lab Graph that the wavelength λ drops to exactly half its previous value.'
      },
      {
        step: 'Separate Amplitude from Wave Speed',
        instruction:
          'Increase amplitude A at fixed f and v. Verify that the horizontal speed of the crests and the wavelength λ stay completely unchanged, while each particle’s peak oscillation speed v_max = 2πfA grows proportionally.'
      }
    ],
    examTips: [
      'Never confuse wave velocity with particle velocity: when a transverse wave travels to the right, a particle on the rope moves ONLY vertically (up and down), never to the right.',
      'On a longitudinal displacement–distance graph (taking rightward displacement as positive), a compression occurs at a zero-crossing with a NEGATIVE slope (particles on the left shift right; particles on the right shift left).',
      'Always state that wave energy/intensity is proportional to amplitude squared (E ∝ A²) and frequency squared for a mechanical oscillator.',
      'Remember that electromagnetic waves are purely transverse and require no material medium, whereas sound waves in gases and liquids are purely longitudinal mechanical waves.'
    ]
  },

  waveGraphs: {
    title: 'Wave Graphs (y–x vs. y–t) & Phase',
    category: 'Wave Fundamentals & Superposition',
    summary:
      'Bridges the two essential graphical representations of a travelling wave—the frozen spatial snapshot (displacement–distance, y–x) and the single-particle oscillation trace (displacement–time, y–t)—while building mastery of phase difference and instantaneous particle velocity.',
    equations: [
      {
        label: 'Spatial Phase Difference',
        latex: '\\Delta\\phi = \\frac{2\\pi\\,\\Delta x}{\\lambda}',
        note: 'Phase lag (in radians) between two points separated by distance Δx along a progressive wave.'
      },
      {
        label: 'Temporal Phase Difference',
        latex: '\\Delta\\phi = \\frac{2\\pi\\,\\Delta t}{T}',
        note: 'Phase change of one particle over time interval Δt; one full cycle corresponds to 2π rad (360°).'
      },
      {
        label: 'Wave Number & Angular Frequency',
        latex: 'k = \\frac{2\\pi}{\\lambda}, \\quad \\omega = 2\\pi f, \\quad v = \\frac{\\omega}{k}',
        note: 'Standard harmonic wave parameters used in y(x, t) = A sin(ωt − kx).'
      },
      {
        label: 'Slope–Velocity Relation',
        latex: 'v_y = \\frac{\\partial y}{\\partial t} = -v\\,\\frac{\\partial y}{\\partial x}',
        note: 'For a wave travelling in +x, positive slope (∂y/∂x > 0) means downward particle motion (v_y < 0).'
      }
    ],
    concepts: [
      'A displacement–distance (y–x) graph is an instant photograph of the entire wave at one moment t: it yields amplitude A and wavelength λ directly, but CANNOT reveal period T or frequency f on its own.',
      'A displacement–time (y–t) graph records the motion of ONE fixed particle at coordinate x₀ over time: it yields amplitude A and period T (hence f = 1/T) directly, but CANNOT reveal wavelength λ on its own.',
      'Combining both graphs gives the wave speed v = λ/T = fλ. Comparing two y–x snapshots taken Δt apart also yields wave speed via the horizontal shift Δx = vΔt (provided Δt < T/2 to avoid aliasing).',
      'To determine whether a particle on a y–x graph is moving upward or downward at the next instant, mentally nudge the entire waveform slightly in the direction of wave travel: wherever the nudged curve rises above the present curve, the particle is moving upward.',
      'Points separated by nλ (Δφ = 2nπ) oscillate strictly in phase; points separated by (n + ½)λ (Δφ = (2n + 1)π) oscillate in antiphase (180° out of phase); points separated by λ/4 are 90° (π/2 rad) out of phase.'
    ],
    walkthrough: [
      {
        step: 'Pair the y–x and y–t Graphs',
        instruction:
          'Observe the spatial y–x wave alongside the probe particle’s y–t trace in the Lab Graph. Read λ from the y–x crest spacing and T from the y–t peak interval, then confirm v = λ / T.'
      },
      {
        step: 'Predict Particle Motion via Future Shift',
        instruction:
          'Pause the wave when the probe sits on a downward-sloping segment of a rightward-travelling wave. Predict that it must move upward next, then resume or step forward to verify its velocity arrow.'
      },
      {
        step: 'Flip Wave Direction',
        instruction:
          'Reverse the propagation direction from +x to −x while inspecting the same frozen waveform shape. Notice every particle’s instantaneous velocity vector reverses sign immediately.'
      },
      {
        step: 'Explore Phase Probes',
        instruction:
          'Adjust the separation Δx between two probe particles to λ, λ/2, and λ/4. Confirm in-phase (0°), antiphase (180°), and quadrature (90°) motion in both the 3D view and the phase readout.'
      }
    ],
    examTips: [
      'ALWAYS check the horizontal axis label and unit FIRST: reading T off a distance axis or λ off a time axis is one of the most common exam mistakes.',
      'Use the "tiny shifted copy" method on y–x graphs to find particle motion direction—sketch a light dashed curve shifted slightly in the travel direction and compare heights at the target x.',
      'A particle at a crest or trough is momentarily at rest (v_y = 0) with maximum acceleration toward equilibrium; a particle crossing y = 0 has maximum speed and zero acceleration.',
      'Pay close attention to whether the question asks for phase difference in radians (π/2, π) or degrees (90°, 180°), and note that phase lag increases in the direction of wave travel.'
    ]
  },

  waveSpeedString: {
    title: 'Wave Speed on a String & Boundary',
    category: 'Wave Fundamentals & Superposition',
    summary:
      'Investigates how string tension T and linear mass density μ govern transverse wave speed (v = √(T/μ)), and reveals how wavelength, amplitude, and phase behave when a wave reflects and transmits across a junction between light and heavy strings.',
    equations: [
      {
        label: 'Transverse Wave Speed on a String',
        latex: 'v = \\sqrt{\\frac{T}{\\mu}}, \\quad \\mu = \\frac{m}{L}',
        note: 'Speed increases with tension T (stronger restoring force) and decreases with mass per unit length μ (greater inertia).'
      },
      {
        label: 'Boundary Wavelength Scaling',
        latex: 'f_1 = f_2 \\implies \\frac{\\lambda_1}{\\lambda_2} = \\frac{v_1}{v_2} = \\sqrt{\\frac{\\mu_2}{\\mu_1}}',
        note: 'Frequency stays strictly constant across the knot; wavelength shrinks in the heavier (slower) string.'
      },
      {
        label: 'Amplitude Reflection Coefficient',
        latex: 'r = \\frac{v_2 - v_1}{v_2 + v_1} = \\frac{\\sqrt{\\mu_1} - \\sqrt{\\mu_2}}{\\sqrt{\\mu_1} + \\sqrt{\\mu_2}}',
        note: 'Negative r (when μ₂ > μ₁, v₂ < v₁) signifies a π rad (180°) phase inversion upon reflection.'
      },
      {
        label: 'Amplitude Transmission Coefficient',
        latex: 't = \\frac{2v_2}{v_1 + v_2} = 1 + r',
        note: 'Always positive (t > 0): the transmitted pulse is NEVER inverted at any string junction.'
      }
    ],
    concepts: [
      'Transverse wave speed on a taut string depends ONLY on the string’s mechanical properties—tension T and linear mass density μ = m/L—never on the driving frequency f or wave amplitude A.',
      'Quadrupling tension T doubles wave speed v (v ∝ √T), while using a string four times heavier per metre halves wave speed (v ∝ 1/√μ).',
      'At a junction joining two strings under the same tension, the knot must oscillate at the single incident frequency (f₁ = f₂). Because speed changes across the knot, wavelength changes in direct proportion to speed (λ ∝ v).',
      'Light → Heavy boundary (v₂ < v₁, μ₂ > μ₁): the heavy string acts like a partial rigid wall, so the reflected wave returns INVERTED (180° phase flip), while the transmitted wave continues upright with a shorter wavelength and smaller amplitude.',
      'Heavy → Light boundary (v₂ > v₁, μ₂ < μ₁): the light string offers little resistance (partial free end), so BOTH reflected and transmitted waves stay UPRIGHT (0° phase shift), and the transmitted wave speeds up with a longer wavelength.'
    ],
    walkthrough: [
      {
        step: 'Verify the √T Scaling Law',
        instruction:
          'Use a uniform string and quadruple the hanging weight / tension T (e.g., 1× → 4×). Confirm from the wave speed readout and Lab Graph that v exactly doubles while μ remains constant.'
      },
      {
        step: 'Light-to-Heavy Boundary Inversion',
        instruction:
          'Switch to a Light → Heavy junction (μ₂ > μ₁) and launch a pulse or wave train. Observe the transmitted pulse slow down and compress (λ₂ < λ₁) upright, while the reflected pulse flips upside down.'
      },
      {
        step: 'Heavy-to-Light Boundary Transmission',
        instruction:
          'Reverse to a Heavy → Light junction (μ₂ < μ₁). Confirm the reflected pulse bounces back upright (zero phase flip) and the transmitted pulse stretches out (λ₂ > λ₁) and accelerates.'
      },
      {
        step: 'Impedance Matching Check',
        instruction:
          'Set μ₁ = μ₂ so v₁ = v₂. Verify that the reflected wave disappears completely (r = 0) and 100% of the wave energy transmits smoothly across the junction.'
      }
    ],
    examTips: [
      'Never say that increasing oscillator frequency makes the wave travel faster along a string: speed is locked by √(T/μ), so raising f simply shortens wavelength λ = v/f.',
      'Remember the universal boundary rule: the transmitted pulse is ALWAYS upright (never inverted); ONLY reflection from a denser/slower medium produces a 180° phase inversion.',
      'Watch units carefully: linear mass density μ is in kg m⁻¹ (not g cm⁻¹ and not volume density ρ in kg m⁻³). For a uniform wire of radius r and density ρ, μ = ρπr².',
      'When two strings of different μ are joined horizontally under a single hanging weight, both segments experience the SAME tension T, so v₁/v₂ = √(μ₂/μ₁).'
    ]
  },

  pulseSuperposition: {
    title: 'Pulse Superposition & End Reflection',
    category: 'Wave Fundamentals & Superposition',
    summary:
      'Visualises the principle of linear superposition when two travelling pulses collide and pass cleanly through each other, alongside fixed-end (phase-inverting) and free-end (non-inverting) boundary reflections.',
    equations: [
      {
        label: 'Principle of Superposition',
        latex: 'y_{\\text{net}}(x, t) = y_1(x, t) + y_2(x, t)',
        note: 'Resultant displacement at any point and instant is the algebraic (vector) sum of individual wave displacements.'
      },
      {
        label: 'Constructive Overlap Maximum',
        latex: 'y_{\\text{peak}} = A_1 + A_2',
        note: 'Two like-polarity pulses add to create a larger temporary displacement during overlap.'
      },
      {
        label: 'Destructive Cancellation',
        latex: 'y_{\\text{net}} = A_1 - A_2 \\quad (= 0 \\text{ when } A_1 = A_2)',
        note: 'Equal opposite pulses flatten the string momentarily while kinetic energy remains conserved.'
      },
      {
        label: 'End Reflection Phase Shifts',
        latex: '\\Delta\\phi_{\\text{fixed}} = \\pi\\text{ rad } (180^\\circ), \\quad \\Delta\\phi_{\\text{free}} = 0\\text{ rad}',
        note: 'A clamped end forces y = 0 (inverted echo); a sliding free ring allows y = 2A (upright echo).'
      }
    ],
    concepts: [
      'Principle of superposition: whenever two or more waves overlap in the same region of a linear medium, the total displacement at every point equals the algebraic sum of the displacements each wave would produce alone.',
      'Unlike colliding billiard balls, waves pass straight through one another without permanent distortion—once separated, each pulse resumes its original shape, amplitude, and velocity.',
      'When two identical opposite pulses (+A and −A) overlap completely, the resultant displacement is instantaneously zero everywhere (flat line), yet the wave energy has NOT disappeared: it is momentarily stored 100% as kinetic energy of the moving string particles.',
      'At a fixed (rigidly clamped) end, an incoming crest pulls upward on the wall; by Newton’s Third Law, the wall exerts a downward reaction force on the string, launching an inverted trough back (180° phase reversal).',
      'At a free end (a frictionless ring sliding on a vertical rod), the end cannot experience a vertical reaction force, so the ring whips upward to double amplitude (2A) and sends an upright crest back with 0° phase change.'
    ],
    walkthrough: [
      {
        step: 'Constructive Overlap',
        instruction:
          'Launch two positive pulses toward each other and pause at exact centre overlap. Confirm the combined peak reaches A₁ + A₂, then resume to see both pulses emerge completely unchanged.'
      },
      {
        step: 'Destructive Cancellation & Kinetic Energy',
        instruction:
          'Invert the second pulse so both have equal and opposite amplitudes (+A and −A). Pause at exact overlap: see the string flatten to y = 0 everywhere while the opposing slopes still carry upward/downward velocity.'
      },
      {
        step: 'Fixed-End Phase Inversion',
        instruction:
          'Send a single asymmetric pulse toward a Fixed End clamp. Notice that the reflected pulse is BOTH inverted vertically (crest → trough) and flipped front-to-back (its leading edge still leads on return).'
      },
      {
        step: 'Free-End Upright Reflection',
        instruction:
          'Switch the termination to a Free End ring and send a crest. Watch the ring shoot up to 2A at the moment of reflection and return an upright crest along the string.'
      }
    ],
    examTips: [
      'To sketch the resultant of two overlapping pulses on squared exam paper, add y₁ + y₂ at key x-coordinates (edges, corners, peaks, midpoints) and connect the summed points carefully.',
      'When asked "where has the energy gone when two opposite pulses cancel to a flat string?", state clearly: the elastic potential energy is momentarily zero, and ALL the wave energy is converted into kinetic energy of the string particles.',
      'For an asymmetric pulse reflecting from a fixed end, remember TWO transformations: invert vertically AND reflect horizontally (the steep front edge hits first, so it must lead the reflected pulse back!).',
      'Always define the principle of superposition using resultant displacement (a vector/signed sum)—do not say "add their amplitudes" without specifying signs or phase.'
    ]
  },

  // ─── Group 2: 2D Wavefronts & Standing Waves ─────────────────────────

  rippleTankWavefronts: {
    title: 'Ripple Tank I: Reflection, Refraction & Curved Barriers',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Simulates a laboratory ripple tank generating straight and circular water waves to demonstrate wavefront–ray geometry, plane and parabolic barrier reflection, and shallow-water refraction obeying Snell’s Law.',
    equations: [
      {
        label: 'Shallow-Water Wave Speed',
        latex: 'v = \\sqrt{gh}',
        note: 'Water waves slow down as depth h decreases (e.g., over a submerged perspex plate).'
      },
      {
        label: 'Law of Reflection',
        latex: '\\theta_i = \\theta_r',
        note: 'Angle of incidence equals angle of reflection; speed, frequency, and wavelength remain unchanged.'
      },
      {
        label: 'Snell’s Law for Wavefronts',
        latex: '\\frac{\\sin\\theta_1}{\\sin\\theta_2} = \\frac{v_1}{v_2} = \\frac{\\lambda_1}{\\lambda_2}',
        note: 'Angles are measured between ray and normal (equivalently between wavefront and boundary).'
      },
      {
        label: 'Curved Reflector Focus',
        latex: 'f = \\frac{R}{2}',
        note: 'A concave circular/parabolic barrier focuses incoming plane wavefronts to a focal point F.'
      }
    ],
    concepts: [
      'A wavefront is a continuous curve joining adjacent points oscillating in phase (such as consecutive wave crests); rays are arrows drawn strictly perpendicular to wavefronts indicating the direction of wave propagation.',
      'At a straight plane barrier, straight wavefronts reflect symmetrically with θ_r = θ_i; wave speed v, frequency f, and wavelength λ are completely unchanged by reflection.',
      'A concave barrier reflects straight wavefronts into converging circular wavefronts focusing at F (mirroring satellite dishes and acoustic shells), whereas a convex barrier reflects them into diverging circular wavefronts.',
      'Placing a shallow perspex block in the tank reduces water depth h, decreasing wave speed (v = √(gh)). Because the dipper drives the entire tank at one fixed frequency f, the wavelength MUST shorten in the shallow zone (λ₂ < λ₁).',
      'When wavefronts approach a deep→shallow boundary at an angle, the end entering shallow water first slows down while the end still in deep water moves faster—pivoting the wavefronts and bending the rays toward the normal.'
    ],
    walkthrough: [
      {
        step: 'Plane Barrier Reflection',
        instruction:
          'Select Plane Reflection with a tilted barrier. Verify that incident and reflected wavefronts keep the exact same crest spacing λ and meet the barrier at equal angles (θ_i = θ_r).'
      },
      {
        step: 'Oblique Deep → Shallow Refraction',
        instruction:
          'Switch to Refraction mode with an angled shallow region. Watch wavefronts compress (shorter λ) inside the shallow zone and pivot so the ray bends toward the normal, obeying sin θ₁ / sin θ₂ = λ₁ / λ₂.'
      },
      {
        step: 'Normal Incidence Check',
        instruction:
          'Align the shallow boundary parallel to the incoming wavefronts (θ₁ = 0°). Confirm that waves still slow down and shorten in wavelength without changing travel direction (θ₂ = 0°).'
      },
      {
        step: 'Curved Concave Focus',
        instruction:
          'Select the Concave Curved Barrier with incoming straight waves. Observe the reflected crests curving inward to converge brightly at the focal point F before spreading out again.'
      }
    ],
    examTips: [
      'Memorise the ripple-tank refraction mantra: Shallow → Slow → Short (h↓, v↓, λ↓), while frequency f NEVER changes across a boundary.',
      'When drawing refracted wavefronts on exam diagrams, ensure every single wavefront is continuous across the boundary (incident and refracted crests must meet cleanly on the dividing line!).',
      'The angle between a wavefront and the boundary is mathematically identical to the angle between the ray and the normal—check carefully which one a diagram labels.',
      'In a school ripple tank, a stroboscope flashing at the wave frequency f freezes the moving crests visually so λ can be measured accurately.'
    ]
  },

  rippleDiffraction: {
    title: 'Ripple Tank II: Diffraction (Gaps & Obstacles)',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Shows straight water waves bending around slit edges, single barriers, and solid obstacles in a ripple tank, demonstrating how the ratio of wavelength to opening width (λ/a) governs the degree of wavefront spreading.',
    equations: [
      {
        label: 'Strong Diffraction Criterion',
        latex: '\\frac{\\lambda}{a} \\gtrsim 1 \\quad (a \\lesssim \\lambda)',
        note: 'When gap width a is comparable to or smaller than λ, wavefronts emerge nearly semicircular.'
      },
      {
        label: 'Angular Spread (First Minimum)',
        latex: '\\sin\\theta \\approx \\frac{\\lambda}{a}',
        note: 'Larger wavelength λ or narrower aperture a produces a wider diffraction angle θ.'
      },
      {
        label: 'Wave Speed Relation',
        latex: '\\lambda = \\frac{v}{f}',
        note: 'Raising dipper frequency f at constant depth shortens λ and therefore reduces diffraction.'
      },
      {
        label: 'Obstacle Shadow Condition',
        latex: 'd_{\\text{obs}} \\gg \\lambda \\implies \\text{deep calm shadow}',
        note: 'Narrow obstacles (d ≲ λ) allow waves to curl around and quickly reform behind them.'
      }
    ],
    concepts: [
      'Diffraction is the spreading or bending of waves as they pass through a gap (aperture) or travel past the edge of an obstacle.',
      'In a uniform-depth ripple tank, diffraction changes ONLY the shape (curvature) of the wavefronts and the spatial distribution of wave amplitude—wave speed v, frequency f, and wavelength λ remain strictly UNCHANGED.',
      'The degree of diffraction is governed by the dimensionless ratio λ / a: a narrow gap (a ≤ λ) radiates nearly semicircular wavefronts across 180°, while a wide gap (a ≫ λ) passes mostly flat wavefronts with gentle curving only at the outer edges.',
      'Because λ = v/f, lowering the frequency increases wavelength and increases diffraction; conversely, high-frequency waves have short wavelengths and travel in straighter beams.',
      'Behind a solid obstacle (such as a harbour breakwater), waves bend inward from both edges. If the obstacle is narrower than ~λ, the waves rejoin quickly with almost no shadow; if much wider than λ, a broad calm shadow persists behind it.'
    ],
    walkthrough: [
      {
        step: 'Maximum Semicircular Diffraction',
        instruction:
          'Set the gap width a approximately equal to one wavelength (a ≈ λ). Confirm that straight incoming wavefronts emerge as nearly perfect semicircular arcs spreading into the entire region behind the barrier.'
      },
      {
        step: 'Widen the Gap (a ≫ λ)',
        instruction:
          'Increase gap width a to 3λ–5λ. Observe the central part of each emerging wavefront staying flat and straight, with curvature confined to the edges and clear calm shadow regions on both sides.'
      },
      {
        step: 'Vary Frequency at Fixed Gap Width',
        instruction:
          'Hold gap width a constant and double the wave frequency f. Notice λ halves and the spreading angle noticeably narrows, proving longer wavelengths diffract more strongly.'
      },
      {
        step: 'Diffraction Around an Obstacle',
        instruction:
          'Switch to Obstacle or Single-Edge mode and vary obstacle width relative to λ. Watch long-wavelength waves wrap smoothly around a narrow pillar while a wide wall leaves a calm shadow zone.'
      }
    ],
    examTips: [
      'When sketching diffracted wavefronts on exam paper, keep the crest-to-crest spacing λ strictly identical before and after the gap—changing λ during diffraction is a common mark-losing error!',
      'Never write "diffraction does not happen when a > λ": diffraction ALWAYS happens around edges, it simply becomes less pronounced (smaller bending angle) when a ≫ λ.',
      'Use diffraction to explain everyday phenomena: sound (λ ≈ 0.5–1 m) diffracts easily around doorways and corners, whereas visible light (λ ≈ 500 nm ≪ doorway) casts crisp shadows; similarly, long AM radio waves diffract over hills better than short FM/TV waves.',
      'Note that narrowing a slit increases the spreading angle, but decreases the transmitted wave amplitude/energy because less of the incoming wavefront gets through.'
    ]
  },

  rippleInterference: {
    title: 'Ripple Tank III: Two-Source Interference',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Models two coherent point dippers oscillating in a ripple tank to build a 2D hyperbolic pattern of constructive (antinodal) and destructive (nodal) interference lines determined directly by path difference.',
    equations: [
      {
        label: 'Path Difference',
        latex: '\\Delta r = |S_1P - S_2P|',
        note: 'Difference in distance from the two point sources S₁ and S₂ to observation point P.'
      },
      {
        label: 'Constructive Interference (In-Phase)',
        latex: '\\Delta r = n\\lambda \\quad (n = 0, 1, 2, \\dots)',
        note: 'Crest meets crest and trough meets trough along antinodal lines (amplitude = 2A).'
      },
      {
        label: 'Destructive Interference (In-Phase)',
        latex: '\\Delta r = \\left(n + \\tfrac{1}{2}\\right)\\lambda \\quad (n = 0, 1, 2, \\dots)',
        note: 'Crest continuously meets trough along calm nodal lines (resultant amplitude = 0).'
      },
      {
        label: 'Far-Field Fringe Separation',
        latex: '\\Delta y \\approx \\frac{\\lambda D}{d}',
        note: 'Approximate distance between adjacent antinodal lines at large distance D from sources spaced by d.'
      }
    ],
    concepts: [
      'A steady, observable interference pattern requires coherent sources: two sources oscillating with the exact same frequency and a constant phase difference.',
      'Along antinodal lines (constructive interference), waves from S₁ and S₂ always arrive in phase, superposing to oscillate between +2A and −2A (four times single-source intensity, since I ∝ A²).',
      'Along nodal lines (destructive interference), waves continuously arrive 180° out of phase and cancel completely, leaving calm, undisturbed water.',
      'Energy is strictly conserved—it is never destroyed at nodal lines, only redistributed from the calm nodal lines into the extra-energetic antinodal lines.',
      'Increasing wavelength λ (lowering f) or decreasing source separation d spreads the nodal and antinodal lines wider apart and reduces the total number of nodal lines in the tank; flipping the sources to antiphase (180°) swaps every nodal line and antinodal line!'
    ],
    walkthrough: [
      {
        step: 'Map Antinodal & Nodal Hyperbolas',
        instruction:
          'Run two in-phase dippers and identify the central antinodal line (n = 0, Δr = 0) running straight down the perpendicular bisector, flanked symmetrically by calm nodal lines (0.5λ, 1.5λ, …).'
      },
      {
        step: 'Measure Path Difference with the Probe',
        instruction:
          'Move the probe point P onto a bright antinodal band, then onto an adjacent calm nodal band. Confirm from the readout that |S₁P − S₂P| equals nλ on the antinode and (n + ½)λ on the node.'
      },
      {
        step: 'Vary Separation d and Frequency f',
        instruction:
          'Increase dipper separation d (or raise frequency f to shorten λ). Watch the interference lines crowd closer together and additional higher-order nodal lines appear near the tank edges.'
      },
      {
        step: 'Invert Source Phase (Antiphase)',
        instruction:
          'Set the relative phase between the two dippers to 180° (antiphase). Observe the entire pattern invert instantly: the central bisector (Δr = 0) turns into a calm nodal line!'
      }
    ],
    examTips: [
      'Define coherent sources with BOTH conditions for full credit: (1) same frequency AND (2) constant phase difference (not merely "in phase").',
      'Always read carefully whether the two sources vibrate in phase or in antiphase: for antiphase sources, constructive becomes Δr = (n + ½)λ and destructive becomes Δr = nλ!',
      'To find the maximum possible number of nodal lines, use the triangle inequality |S₁P − S₂P| < d: solve (n + ½)λ < d for the largest integer n, then double it (left + right sides).',
      'Remember that at an antinode the water is NOT permanently raised as a frozen crest—it oscillates rapidly between +2A (super-crest) and −2A (super-trough) at frequency f!'
    ]
  },

  standingString: {
    title: 'Stationary Waves on a String (Melde’s)',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Recreates Melde’s taut-string experiment where an incident wave and its fixed-end reflection superpose to form stationary (standing) wave harmonics with immovable nodes, maximum-swing antinodes, and quantised resonant frequencies.',
    equations: [
      {
        label: 'Stationary Wave Equation',
        latex: 'y(x, t) = 2A\\sin(kx)\\cos(\\omega t)',
        note: 'Spatial envelope 2A sin(kx) fixes node positions; cos(ωt) oscillates all points in a loop synchronously.'
      },
      {
        label: 'Harmonic Wavelengths (Fixed Ends)',
        latex: '\\lambda_n = \\frac{2L}{n} \\quad (n = 1, 2, 3, \\dots)',
        note: 'Exact integer number n of half-wavelength loops must fit between the two end nodes.'
      },
      {
        label: 'Harmonic Frequencies (Melde’s Law)',
        latex: 'f_n = n f_1 = \\frac{n}{2L}\\sqrt{\\frac{T}{\\mu}}',
        note: 'All integer harmonics (1st, 2nd, 3rd…) exist; pitch rises with √T and drops with L and √μ.'
      },
      {
        label: 'Node & Antinode Spacing',
        latex: '\\Delta x_{\\text{NN}} = \\Delta x_{\\text{AA}} = \\frac{\\lambda}{2}, \\quad \\Delta x_{\\text{NA}} = \\frac{\\lambda}{4}',
        note: 'Adjacent nodes are half a wavelength apart; antinodes sit midway between consecutive nodes.'
      }
    ],
    concepts: [
      'A stationary (standing) wave is produced by the superposition of two progressive waves of identical frequency, wavelength, and amplitude travelling in opposite directions along the same line.',
      'Nodes (N) are fixed points of permanently zero displacement spaced λ/2 apart; Antinodes (A) lie halfway between adjacent nodes and vibrate with maximum amplitude 2A.',
      'Unlike a progressive wave, a stationary wave produces ZERO net energy transfer along the string—energy stays trapped locally within each loop, alternating between elastic potential energy (at peak deflection) and kinetic energy (as the string snaps through flat equilibrium).',
      'All particles within the same loop (between two consecutive nodes) vibrate strictly in phase (Δφ = 0), reaching peaks and zero-crossings simultaneously; particles in adjacent loops vibrate strictly in antiphase (Δφ = π rad / 180°).',
      'Because both clamped ends must be nodes, string length L can hold only n half-wavelengths (L = nλ/2), quantising resonance to the harmonic series f₁, 2f₁, 3f₁, …—the physics behind every guitar, violin, and piano string.'
    ],
    walkthrough: [
      {
        step: 'Fundamental Mode (1st Harmonic)',
        instruction:
          'Tune the vibrator to n = 1 (fundamental frequency f₁). Confirm the string forms a single loop with 2 end nodes, 1 central antinode, and wavelength λ₁ = 2L.'
      },
      {
        step: 'Explore Higher Harmonics & Phase',
        instruction:
          'Step through n = 2, 3, and 4. Verify that resonant frequencies equal 2f₁, 3f₁, and 4f₁, count n antinodes and (n + 1) nodes, and observe adjacent loops swinging in exact antiphase.'
      },
      {
        step: 'Inspect Travelling Wave Superposition',
        instruction:
          'Enable the rightward and leftward component waves (if toggled) to see how two continuously moving waves cancel identically at the nodes at every instant while reinforcing at the antinodes.'
      },
      {
        step: 'Tune Tension T and Mass Density μ',
        instruction:
          'Quadruple the string tension T at fixed length L: verify f₁ doubles (f₁ ∝ √T). Then increase string thickness μ to see pitch drop (f₁ ∝ 1/√μ), matching bass versus treble guitar strings.'
      }
    ],
    examTips: [
      'Be ready to contrast stationary vs progressive waves on 4 exam criteria: (1) amplitude (varies 0 to 2A vs constant A), (2) phase (in phase within a loop / antiphase across a node vs continuous lag), (3) energy (trapped locally, no net transfer vs transported at speed v), (4) profile (stationary envelope vs travelling crests).',
      'The length of ONE loop (node to next node) is λ/2, NOT λ! Two loops equal one full wavelength λ.',
      'Watch harmonic vs overtone wording: n = 1 is the 1st harmonic (fundamental); n = 2 is the 2nd harmonic (1st overtone); n = 3 is the 3rd harmonic (2nd overtone).',
      'When a stationary wave passes through the flat straight-line position (y = 0), its particles (except nodes) are moving at maximum speed—never say the string is momentarily motionless when flat!'
    ]
  },

  airColumns: {
    title: 'Resonance in Air Columns (Open & Closed Pipes)',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Models longitudinal standing sound waves inside open–open and closed–open cylindrical air columns (including the resonance tube), contrasting displacement and pressure profiles, end correction, and allowed harmonic series.',
    equations: [
      {
        label: 'Open–Open Pipe (All Harmonics)',
        latex: 'f_n = \\frac{nv}{2L}, \\quad \\lambda_n = \\frac{2L}{n} \\quad (n = 1, 2, 3, \\dots)',
        note: 'Displacement antinodes at both open ends permit all integer harmonics (1st, 2nd, 3rd…).'
      },
      {
        label: 'Closed–Open Pipe (Odd Harmonics Only)',
        latex: 'f_n = \\frac{nv}{4L}, \\quad \\lambda_n = \\frac{4L}{n} \\quad (n = 1, 3, 5, \\dots)',
        note: 'One closed end (node) and one open end (antinode) allow ONLY odd harmonics (f₁, 3f₁, 5f₁…).'
      },
      {
        label: 'Resonance Tube Speed Measurement',
        latex: 'L_2 - L_1 = \\frac{\\lambda}{2} \\implies v = 2f(L_2 - L_1)',
        note: 'Subtracting two consecutive resonant air-column lengths eliminates the unknown end correction e.'
      },
      {
        label: 'End Correction e',
        latex: 'L_{\\text{eff}} = L + e \\; (\\text{closed}), \\quad e = \\frac{L_2 - 3L_1}{2} \\approx 0.3d',
        note: 'The true displacement antinode forms slightly outside the open rim of a pipe of diameter d.'
      }
    ],
    concepts: [
      'At a closed end, the rigid wall prevents air movement, creating a displacement node (N) and a pressure antinode (air slams into and pulls away from the barrier, creating maximum pressure swings).',
      'At an open end, air vibrates freely into the atmosphere, creating a displacement antinode (A) and a pressure node (pressure stays locked near ambient atmospheric pressure).',
      'An open–open pipe (e.g., flute, recorder) has displacement antinodes at both ends (L = nλ/2), supporting every integer harmonic (f₁, 2f₁, 3f₁, …).',
      'A closed–open pipe (e.g., clarinet, test tube blown across the top) requires a node at the base and an antinode at the mouth (L = (2k − 1)λ/4), so it supports ONLY odd harmonics (f₁, 3f₁, 5f₁, …) and sounds one full octave lower (half the frequency) than an open pipe of identical length!',
      'In a real pipe, air slightly beyond the open rim vibrates with the column, extending its effective acoustic length by the end correction e ≈ 0.3d. In a water-column resonance tube, subtracting consecutive resonant lengths (L₂ − L₁ = λ/2) cancels e cleanly.'
    ],
    walkthrough: [
      {
        step: 'Open–Open Pipe Harmonics',
        instruction:
          'Select Open–Open Pipe and step through modes n = 1, 2, 3. Confirm displacement antinodes sit at BOTH open ends and verify frequencies obey the full integer ratio 1 : 2 : 3.'
      },
      {
        step: 'Closed–Open Pipe & Odd Harmonics',
        instruction:
          'Switch to a Closed–Open Pipe of the exact same length L. Watch the fundamental frequency drop to half (v / 4L), see the displacement node pinned to the closed base, and verify only odd harmonics (1 : 3 : 5) resonate.'
      },
      {
        step: 'Displacement vs. Pressure Nodes',
        instruction:
          'Compare the air-particle displacement loops against the pressure/compression profile. Verify that every displacement node coincides with a pressure antinode (largest density pulsing) and vice versa.'
      },
      {
        step: 'Eliminate End Correction',
        instruction:
          'Sweep the column length at fixed tuning-fork frequency f to locate the first resonance L₁ ≈ λ/4 − e and second resonance L₂ ≈ 3λ/4 − e. Check that v = 2f(L₂ − L₁) recovers the exact speed of sound.'
      }
    ],
    examTips: [
      'ALWAYS check whether an exam pipe diagram plots displacement or pressure! Closed end = displacement NODE / pressure ANTINODE; open end = displacement ANTINODE / pressure NODE.',
      'For a closed pipe, the first overtone is 3f₁ (the 3rd harmonic)—NOT 2f₁! Even harmonics cannot satisfy both boundary conditions simultaneously.',
      'Remember that standing waves in air columns are longitudinal: the curved loops sketched inside a pipe diagram represent the amplitude of horizontal (along-axis) oscillation, NOT transverse up-and-down air motion.',
      'In a resonance-tube speed-of-sound experiment, explain clearly why measuring L₂ − L₁ = λ/2 is superior to using 4L₁ = λ: it eliminates systematic error from the end correction e.'
    ]
  },

  musicalHarmonics: {
    title: 'Musical Harmonics & Fourier Timbre',
    category: '2D Wavefronts & Standing Waves',
    summary:
      'Uses Fourier harmonic synthesis to demonstrate how adding integer multiples of a fundamental frequency sculpts complex periodic waveforms (sine, square, triangle, sawtooth) and creates the unmistakable timbre (tone quality) of different musical instruments.',
    equations: [
      {
        label: 'Fourier Harmonic Series',
        latex: 'y(t) = \\sum_{n=1}^{N} A_n \\sin(2\\pi n f_1 t + \\phi_n)',
        note: 'Any periodic waveform of period T = 1/f₁ can be built from weighted sine harmonics at nf₁.'
      },
      {
        label: 'Square Wave Expansion',
        latex: 'y_{\\text{sq}}(t) = \\frac{4A}{\\pi}\\left(\\sin\\omega t + \\frac{1}{3}\\sin 3\\omega t + \\frac{1}{5}\\sin 5\\omega t + \\cdots\\right)',
        note: 'Contains ONLY odd harmonics with amplitudes falling as 1/n (resembles a closed-pipe clarinet).'
      },
      {
        label: 'Sawtooth Wave Expansion',
        latex: 'y_{\\text{saw}}(t) = \\frac{2A}{\\pi}\\sum_{n=1}^{\\infty} \\frac{(-1)^{n+1}}{n}\\sin(n\\omega t)',
        note: 'Contains ALL integer harmonics (even and odd) falling as 1/n (resembles a bowed violin string).'
      },
      {
        label: 'Octave Frequency Relation',
        latex: 'f_{\\text{octave}} = 2 f_1',
        note: 'Raising a musical note by one octave doubles its fundamental frequency.'
      }
    ],
    concepts: [
      'By Fourier’s Theorem, every periodic musical sound wave of frequency f₁ is a superposition of pure sine waves at the fundamental f₁ and integer multiples f_n = nf₁ (harmonics or overtones).',
      'Pitch is determined by the fundamental frequency f₁ (the overall repetition rate of the waveform); loudness is governed primarily by overall wave amplitude/intensity.',
      'Timbre (tone quality) is determined by the waveform shape—that is, the specific mix and relative strengths of the harmonics present. A flute and a violin playing middle A (440 Hz) share the same period T, yet sound completely different because their harmonic spectra differ.',
      'A tuning fork or softly blown flute produces a nearly pure sine wave (mostly f₁); a closed-pipe clarinet suppresses even harmonics, giving a hollow, square-like tone; a bowed violin or brass horn excites rich even and odd harmonics, yielding a bright, sharp waveform.',
      'Where you excite a string shapes its timbre: plucking a guitar string right at its midpoint (L/2) forces an antinode there, completely suppressing ALL even harmonics (which have nodes at L/2), whereas plucking near the bridge produces a bright, twangy tone rich in high harmonics.'
    ],
    walkthrough: [
      {
        step: 'Pure Sine Fundamental',
        instruction:
          'Start with only the fundamental harmonic active (A₁ = 1, all higher A_n = 0). Observe the smooth sinusoidal trace, single spectrum bar at f₁, and pure tuning-fork tone.'
      },
      {
        step: 'Synthesise a Square Wave',
        instruction:
          'Add odd harmonics (n = 3, 5, 7) with decreasing weights (1/3, 1/5, 1/7). Watch the smooth sine wave flatten on top and steepen at the edges into a square wave while its overall period T = 1/f₁ stays identical.'
      },
      {
        step: 'Compare Instrument Timbres at Identical Pitch',
        instruction:
          'Cycle through instrument presets (e.g., Flute, Clarinet, Violin / Sawtooth) at the same fundamental frequency f₁. Confirm identical cycle width (same pitch) alongside dramatically different waveform shapes and harmonic bar charts.'
      },
      {
        step: 'Explore the Missing Fundamental',
        instruction:
          'Turn down A₁ to zero while keeping harmonics 2f₁, 3f₁, and 4f₁ active. Notice the combined waveform STILL repeats at period T = 1/f₁ (the greatest common divisor frequency), explaining why tiny phone speakers can still imply deep bass pitch.'
      }
    ],
    examTips: [
      'Map the three subjective characteristics of musical notes cleanly: Pitch ↔ fundamental frequency f₁, Loudness ↔ amplitude A (intensity), Quality / Timbre ↔ waveform shape (harmonic content).',
      'Adding higher harmonics changes the quality (waveform shape), NOT the pitch—because the resultant periodic waveform still repeats at the exact same fundamental period T = 1/f₁.',
      'Two notes an octave apart have a frequency ratio of 2 : 1; two octaves higher is 4 : 1 (2²), and three octaves higher is 8 : 1 (2³).',
      'On an exam CRO question comparing two instruments playing the same note equally loudly, pick the two traces with the same horizontal period and similar peak heights, but different shapes.'
    ]
  },

  // ─── Group 3: Sound Waves & Acoustics ────────────────────────────────

  audibleRange: {
    title: 'Audible Range & Hearing Test',
    category: 'Sound Waves & Acoustics',
    summary:
      'Explores the human audible frequency spectrum (20 Hz – 20 kHz) alongside infrasound (< 20 Hz) and ultrasound (> 20 kHz). Lets students measure their own lowest and highest audible frequencies with a calibrated tone generator, visualise age-related presbycusis and ear-canal peak sensitivity, and compare human hearing against dogs, elephants, and bats.',
    equations: [
      {
        label: 'Human Audible Frequency Range',
        latex: '20\\text{ Hz} \\le f \\le 20\\,000\\text{ Hz}',
        note: 'Below 20 Hz is infrasound; above 20 kHz is ultrasound—all travel at the same speed v in air.'
      },
      {
        label: 'Wavelength Across the Audio Band',
        latex: '\\lambda = \\frac{v}{f} \\approx \\frac{343\\text{ m s}^{-1}}{f}',
        note: 'At 20 °C, audible wavelengths span ~17.2 m (20 Hz) down to ~1.72 cm (20 kHz)—a 1000× ratio.'
      },
      {
        label: 'Ear Canal Quarter-Wave Resonance',
        latex: 'f_1 \\approx \\frac{v}{4L} \\approx \\frac{350}{4(0.025)} \\approx 3.5\\text{ kHz}',
        note: 'The ~2.5 cm closed-open ear canal resonates near 3–4 kHz, boosting human sensitivity there.'
      },
      {
        label: 'Octave Span of Hearing',
        latex: 'N_{\\text{octaves}} = \\log_2\\!\\left(\\frac{f_{\\max}}{f_{\\min}}\\right) \\approx \\log_2(1000) \\approx 10',
        note: 'Young human hearing spans nearly 10 musical octaves (doubling f ten times).'
      }
    ],
    concepts: [
      'A healthy young human ear detects longitudinal sound waves between approximately 20 Hz and 20,000 Hz (20 kHz). Sound below 20 Hz is infrasound; sound above 20 kHz is ultrasound.',
      'Regardless of whether a sound wave is infrasound, audible, or ultrasound, it travels through air at the SAME speed v (≈ 343 m/s at 20 °C), set by air temperature and properties—only its wavelength λ = v/f changes inversely with frequency.',
      'Age-related hearing loss (presbycusis) selectively degrades the high-frequency hair cells near the base of the cochlea first: a teenager may hear up to 18–20 kHz, a middle-aged adult around 14–16 kHz, and a senior around 8–12 kHz, while low-frequency sensitivity changes much less.',
      'Human hearing is NOT equally sensitive across 20 Hz – 20 kHz: the threshold of hearing dips lowest (~0 dB) around 2–5 kHz due to outer ear-canal quarter-wave resonance, whereas very low (< 100 Hz) and very high (> 15 kHz) notes require far greater intensity to sound equally loud.',
      'Animal hearing ranges evolve for survival: elephants communicate across kilometres using low-frequency infrasound (down to ~10–14 Hz) that diffracts easily and suffers minimal atmospheric absorption; dogs hear up to ~45 kHz (silent dog whistles); bats emit 20–120 kHz ultrasound whose millimetre wavelengths reflect sharply off tiny insects.'
    ],
    walkthrough: [
      {
        step: 'Run Your Own Hearing Limit Test',
        instruction:
          'Set Test Tone Volume to a comfortable moderate level and click 🔊 Play / Pause Test Tone. Use Manual Tune or Auto Sweep from low to high frequency, clicking Mark My Lowest Audible f and Mark My Highest Audible f to plot your personal hearing range.'
      },
      {
        step: 'Compare Youth, Adult & Senior Profiles',
        instruction:
          'Switch between Youth, Adult, and Senior listener presets while inspecting the audiogram threshold curve in the Lab Graph. Observe the sharp upward climb in high-frequency threshold with age (presbycusis).'
      },
      {
        step: 'Inspect the 1000× Wavelength Span',
        instruction:
          'Tune f to 20 Hz (λ ≈ 17 m), 1000 Hz (λ ≈ 34 cm), and 20,000 Hz (λ ≈ 1.7 cm). Notice that wave speed v stays fixed at 343 m/s while wavelength shrinks a thousand-fold.'
      },
      {
        step: 'Compare Animal Acoustic Worlds',
        instruction:
          'Select Elephant, Dog, and Bat presets to compare their hearing bars against human hearing. Relate elephants’ long-wavelength infrasound to long-range communication and bats’ short-wavelength ultrasound to high-resolution echolocation.'
      }
    ],
    examTips: [
      'Memorise the exact standard human audible range: 20 Hz to 20,000 Hz (20 kHz). Always name frequencies below 20 Hz as infrasound and above 20 kHz as ultrasound.',
      'Never say ultrasound travels faster than audible sound in air! Both are longitudinal mechanical waves in the same medium, so they share the exact same wave speed v (v = fλ means higher f gives shorter λ).',
      'Explain why bats and medical scanners use ultrasound rather than audible sound: shorter wavelengths diffract much less around small targets (insects or organ boundaries), providing crisp echoes and high spatial resolution.',
      'Safety reminder in practical hearing tests: keep playback volume modest—even when a 18 kHz tone sounds faint or inaudible to your ears, intense acoustic pressure can still fatigue cochlear hair cells.'
    ]
  },

  croWaveforms: {
    title: 'CRO Oscilloscope: Pitch, Loudness & Waveform',
    category: 'Sound Waves & Acoustics',
    summary:
      'Simulates a calibrated Cathode-Ray Oscilloscope (CRO) receiving a microphone’s voltage signal, allowing students to adjust Time-base (ms/div) and Y-gain (V/div) to measure period, frequency, and peak amplitude while distinguishing pitch, loudness, and timbre.',
    equations: [
      {
        label: 'Period from CRO Grid',
        latex: 'T = N_x \\times \\text{Time-base}',
        note: 'Multiply the horizontal grid divisions per full cycle (N_x) by the time-base calibration (s/div or ms/div).'
      },
      {
        label: 'Frequency from Period',
        latex: 'f = \\frac{1}{T}',
        note: 'Always convert T from milliseconds (10⁻³ s) or microseconds (10⁻⁶ s) to seconds first.'
      },
      {
        label: 'Peak Signal Amplitude',
        latex: 'V_0 = N_y \\times \\text{Y-gain} = \\frac{V_{\\text{pp}}}{2}',
        note: 'Vertical amplitude from centre axis to crest (half the peak-to-peak height).'
      },
      {
        label: 'Human Audible Frequency Range',
        latex: '20\\text{ Hz} \\le f \\le 20\\,000\\text{ Hz}',
        note: 'Below 20 Hz is infrasound; above 20 kHz is ultrasound.'
      }
    ],
    concepts: [
      'A microphone converts longitudinal air-pressure oscillations into a matching alternating voltage signal; the CRO sweeps an electron beam horizontally at a fixed rate to plot voltage versus time (V–t) as a transverse-looking trace.',
      'The Time-base sets the horizontal time scale (e.g., 1 ms/div), while the Y-gain (volts/div) sets the vertical sensitivity. Reading a signal properly requires multiplying grid counts by these calibration factors.',
      'Higher pitch (frequency) compresses more complete cycles across the screen (smaller N_x); louder volume (amplitude) stretches the trace taller vertically (larger N_y); different timbre (quality) alters the detailed wave shape within each cycle.',
      'Turning the CRO’s Time-base or Y-gain knobs changes ONLY the display magnification—it has ZERO physical effect on the sound wave’s real frequency or loudness!',
      'Although the CRO screen looks like a transverse wave, the sound wave in air is strictly longitudinal; the vertical axis represents electrical voltage (proportional to instantaneous pressure or displacement), not transverse motion of air.'
    ],
    walkthrough: [
      {
        step: 'Calibrated Frequency Measurement',
        instruction:
          'Display a sine wave, count the horizontal divisions across multiple full cycles (e.g., 4 cycles ÷ 4 = N_x per cycle), multiply by the Time-base (converting ms → s), and verify f = 1/T matches the source.'
      },
      {
        step: 'Change Pitch vs. Change Time-Base',
        instruction:
          'First double the sound frequency f at fixed Time-base: see twice as many cycles appear. Then reset f and double the Time-base (ms/div): twice as many cycles appear again, yet T = N_x × Time-base proves f never changed!'
      },
      {
        step: 'Measure Peak Amplitude & Loudness',
        instruction:
          'Increase sound loudness and measure centre-to-crest divisions N_y. Adjust Y-gain (V/div) so the trace fills 60–80% of the vertical screen without clipping for best measurement precision.'
      },
      {
        step: 'Compare Waveforms',
        instruction:
          'Switch between pure Sine, Square, Triangle, or instrument waveforms at fixed f and amplitude. Observe that period T and peak height remain steady while waveform shape changes the perceived quality.'
      }
    ],
    examTips: [
      'The #1 CRO exam error is forgetting unit prefixes on Time-base: 1 ms = 10⁻³ s and 1 μs = 10⁻⁶ s. Convert to seconds before taking f = 1/T!',
      'To reduce percentage uncertainty when reading a CRO screen, measure across as many complete cycles as fit cleanly on the grid (e.g., 5 cycles = 8.0 div → 1.60 div/cycle), rather than measuring just one cycle.',
      'Never confuse amplitude V₀ (equilibrium line to crest) with peak-to-peak height V_pp (trough to crest = 2V₀).',
      'Watch the knob-direction trick: halving the Time-base (e.g., 2 ms/div → 1 ms/div) zooms IN horizontally, showing HALF as many cycles on screen!'
    ]
  },

  speedOfSound: {
    title: 'Speed of Sound & Mediums',
    category: 'Sound Waves & Acoustics',
    summary:
      'Compares longitudinal sound-pulse speeds across gases (air at varying temperatures, helium), liquids (water), and solids (steel, aluminium, glass), while simulating two-microphone time-of-flight and echo measurements of v.',
    equations: [
      {
        label: 'Speed of Sound in Dry Air',
        latex: 'v \\approx 331.3 + 0.606\\,T_{\\text{C}} \\quad (\\text{m s}^{-1})',
        note: 'Increases linearly by ~0.6 m/s per °C; equals ~343 m/s at 20 °C.'
      },
      {
        label: 'Speed in an Ideal Gas',
        latex: 'v = \\sqrt{\\frac{\\gamma R T}{M}}',
        note: 'Depends on absolute temperature T (K) and molar mass M—independent of gas pressure at constant T.'
      },
      {
        label: 'Speed in Solids & Liquids',
        latex: 'v_{\\text{solid}} = \\sqrt{\\frac{E}{\\rho}}, \\quad v_{\\text{fluid}} = \\sqrt{\\frac{B}{\\rho}}',
        note: 'High elastic modulus (Young’s E or bulk modulus B) far outweighs higher density ρ in solids.'
      },
      {
        label: 'Direct vs. Echo Time-of-Flight',
        latex: 'v = \\frac{d}{\\Delta t} \\; (\\text{direct}), \\quad v = \\frac{2d}{\\Delta t} \\; (\\text{echo})',
        note: 'Remember the round-trip distance 2d whenever timing a reflected echo off a wall or seabed.'
      }
    ],
    concepts: [
      'Sound is a longitudinal mechanical wave that propagates via collisions and elastic forces between neighbouring particles; therefore sound cannot travel through a vacuum (classic electric-bell-in-vacuum-jar demonstration).',
      'Typically v_solid > v_liquid > v_gas (e.g., steel ≈ 5100–5900 m/s > water ≈ 1480 m/s > air ≈ 343 m/s at 20 °C). Although solids are much denser than air, their atomic bonds are millions of times stiffer (much larger elastic modulus), transmitting vibrations vastly faster.',
      'In a gas, sound speed rises with temperature (v ∝ √T_K) because hotter molecules move faster and collide more frequently, and rises sharply in lighter gases (v ∝ 1/√M, so helium at ~1007 m/s is nearly 3× faster than air).',
      'At constant temperature, changing atmospheric pressure has practically zero effect on sound speed in an ideal gas because density scales directly with pressure (P/ρ = RT/M remains constant).',
      'Measuring v with a stopwatch over a short distance suffers huge human reaction-time error (~0.2 s); laboratory benches instead use two electronic microphones linked to a millisecond counter (v = d/Δt) or a long-range echo method (v = 2d/Δt).'
    ],
    walkthrough: [
      {
        step: 'Two-Microphone Air Timing',
        instruction:
          'Set the medium to Air at 20 °C and fire a sharp pulse. Record the transit time Δt between the start and stop sensors separated by distance d, and verify v = d / Δt ≈ 343 m/s.'
      },
      {
        step: 'Temperature Dependence in Air',
        instruction:
          'Sweep air temperature from 0 °C to 40 °C while checking the Lab Graph. Confirm that speed increases linearly from ~331 m/s to ~356 m/s (+0.6 m/s per °C).'
      },
      {
        step: 'Compare Gas, Liquid & Solid Speeds',
        instruction:
          'Switch across Air, Helium, Water, and Steel/Aluminium. Compare pulse transit times and notice sound travels ~4.3× faster in water and ~15× faster in steel than in room-temperature air.'
      },
      {
        step: 'Echo Round-Trip & Vacuum Check',
        instruction:
          'Test Vacuum mode (if selectable) to see wave propagation cease completely without particles, and compare direct transit against a wall echo where the pulse covers distance 2d.'
      }
    ],
    examTips: [
      'Always check whether a problem gives one-way transit time (d = vt) or echo / sonar round-trip time (2d = vt)—missing the factor of 2 is the #1 calculation error in acoustics.',
      'When explaining why sound travels faster in solids than gases, NEVER write "because solids are denser" (larger ρ sits in the denominator!). Credit goes to much stronger intermolecular forces / higher stiffness (elastic modulus) outweighing the higher density.',
      'When sound enters water from air, its frequency stays unchanged, while its speed and wavelength both jump by a factor of ~4.3.',
      'In a real outdoor echo measurement using a stopwatch, clap in rhythm with the returning echo over 20–50 claps so total time is long and human reaction-time error is greatly reduced.'
    ]
  },

  twoSpeakers: {
    title: 'Two-Loudspeaker Interference & Diffraction',
    category: 'Sound Waves & Acoustics',
    summary:
      'Models two coherent loudspeakers driven by a single signal generator, allowing a microphone or listener to traverse alternating loud (constructive) and quiet (destructive) regions while observing how wavelength and speaker width control acoustic diffraction.',
    equations: [
      {
        label: 'Path Difference',
        latex: '\\Delta r = |S_1P - S_2P|',
        note: 'Exact geometric path difference from speakers S₁ and S₂ to detector P.'
      },
      {
        label: 'Constructive Maxima (Loud)',
        latex: '\\Delta r = n\\lambda \\quad (n = 0, 1, 2, \\dots)',
        note: 'For in-phase speakers, compressions reinforce compressions (pressure amplitude = 2p₀, intensity = 4I₀).'
      },
      {
        label: 'Destructive Minima (Quiet)',
        latex: '\\Delta r = \\left(n + \\tfrac{1}{2}\\right)\\lambda \\quad (n = 0, 1, 2, \\dots)',
        note: 'Compression from one speaker meets rarefaction from the other, cancelling pressure swings.'
      },
      {
        label: 'Small-Angle Fringe Spacing',
        latex: '\\Delta y \\approx \\frac{\\lambda D}{d} = \\frac{v D}{f d}',
        note: 'Spacing between adjacent loud spots at perpendicular distance D when d ≪ D and y ≪ D.'
      }
    ],
    concepts: [
      'Driving two identical loudspeakers from the same signal generator ensures they emit coherent sound waves with identical frequency and fixed phase relationship.',
      'Moving parallel to the line of the speakers passes through alternating loud maxima (Δr = nλ) and quiet minima (Δr = (n + ½)λ), providing a direct audible proof of the wave nature of sound.',
      'In a real classroom, quiet minima are never 100% silent because (1) sound reflects off walls, desks, and ceiling into the minima, and (2) off-axis distances S₁P ≠ S₂P give slightly unequal amplitudes (A ∝ 1/r), leaving partial residual sound.',
      'Increasing signal frequency f shortens wavelength λ = v/f, causing the loud and quiet bands to crowd closer together (Δy ∝ 1/f); increasing speaker spacing d likewise narrows Δy.',
      'Acoustic diffraction explains loudspeaker design: long-wavelength bass notes (λ ~ 1–3 m) diffract widely in all directions around rooms, whereas short-wavelength treble notes (λ ~ 3–10 cm) beam narrowly straight ahead—so hi-fi systems use small wide-dispersion tweeters aimed at the listener.'
    ],
    walkthrough: [
      {
        step: 'Sweep Across Loud & Quiet Fringes',
        instruction:
          'Slide the microphone along the observation line across the central bisector (y = 0). Confirm a strong central maximum at Δr = 0, followed symmetrically by quiet minima at Δr = 0.5λ, 1.5λ and loud maxima at Δr = 1.0λ, 2.0λ.'
      },
      {
        step: 'Test Frequency & Separation Dependence',
        instruction:
          'Double the audio frequency f (or double speaker separation d). Watch the fringe spacing Δy in the Lab Graph halve, packing twice as many loud/quiet zones into the same walk distance.'
      },
      {
        step: 'Compare Exact vs. Small-Angle Formula',
        instruction:
          'Move the microphone to wide off-axis angles (y comparable to D). Notice that outer fringe spacing stretches wider than the small-angle approximation λD/d predicts, matching exact Pythagoras path difference.'
      },
      {
        step: 'Reverse One Speaker’s Polarity',
        instruction:
          'Invert the phase of Speaker 2 by 180° (antiphase wiring). Confirm the central maximum immediately collapses into a quiet destructive minimum—showing why matching +/- speaker polarity matters in stereo setups.'
      }
    ],
    examTips: [
      'When asked why a single signal generator must power both speakers, state clearly: so the two sound waves are coherent (same frequency and constant phase difference).',
      'Watch out for the small-angle trap! Because sound wavelengths (0.2–1 m) are often NOT tiny compared to speaker spacing d, use exact Pythagoras |S₁P − S₂P| whenever y or d is comparable to D.',
      'State TWO reasons why minima are not completely silent in a laboratory: (1) reflections from walls/floor/ceiling, and (2) unequal wave amplitudes from the two speakers at off-centre positions.',
      'Remember inverse proportionality: higher frequency f → shorter λ → SMALLER spacing Δy between adjacent loud positions.'
    ]
  },

  acousticBeats: {
    title: 'Acoustic Beats & Frequency Tuning',
    category: 'Sound Waves & Acoustics',
    summary:
      'Superposes two sound waves of slightly different frequencies (f₁ and f₂) to generate periodic amplitude pulsations (beats), visualising the fast carrier pitch modulated by a slow beat envelope used for precision musical tuning.',
    equations: [
      {
        label: 'Trigonometric Superposition',
        latex: '\\cos(2\\pi f_1 t) + \\cos(2\\pi f_2 t) = 2\\cos\\!\\left(2\\pi\\frac{f_1 - f_2}{2}t\\right)\\cos\\!\\left(2\\pi\\frac{f_1 + f_2}{2}t\\right)',
        note: 'Product of a slow amplitude envelope at |f₁ − f₂|/2 and a fast carrier pitch at (f₁ + f₂)/2.'
      },
      {
        label: 'Beat Frequency',
        latex: 'f_{\\text{beat}} = |f_1 - f_2|',
        note: 'Number of loud intensity pulses heard per second (two pulses per full cosine envelope cycle).'
      },
      {
        label: 'Perceived Carrier Pitch',
        latex: 'f_{\\text{avg}} = \\frac{f_1 + f_2}{2}',
        note: 'The steady musical note heard pulsing louder and softer.'
      },
      {
        label: 'Beat Period',
        latex: 'T_{\\text{beat}} = \\frac{1}{f_{\\text{beat}}} = \\frac{1}{|f_1 - f_2|}',
        note: 'Time elapsed from one loudness maximum to the very next loudness maximum.'
      }
    ],
    concepts: [
      'Beats are interference in time: because f₁ and f₂ differ slightly, the two waves continuously drift in and out of phase, alternating regularly between constructive reinforcement (loud, ±2A) and destructive cancellation (silent, 0).',
      'The ear hears a single pitch equal to the average frequency f_avg = (f₁ + f₂)/2 whose loudness pulsates at the beat frequency f_beat = |f₁ − f₂|.',
      'Why is f_beat equal to |f₁ − f₂| instead of ½|f₁ − f₂|? Because the cosine envelope factor hits TWO amplitude extrema (+2A and −2A) during each full envelope cycle, and loudness depends on intensity (I ∝ A²), producing two loud maxima per envelope cycle!',
      'Humans distinctly count individual beats up to roughly 10–15 Hz; faster beat rates sound rough/dissonant and eventually separate into two distinct tones.',
      'Musicians tune strings and pipes by listening for beats against a standard reference (e.g., 440 Hz tuning fork) and adjusting tension or length until the beats slow down and vanish completely (f_beat = 0).'
    ],
    walkthrough: [
      {
        step: 'Count Slow 2 Hz Beats',
        instruction:
          'Set f₁ = 440 Hz and f₂ = 442 Hz (turn Audio On if desired). Count 2 loudness surges per second (T_beat = 0.50 s) and inspect the pinched envelope pattern in the Lab Graph.'
      },
      {
        step: 'Increase Detuning',
        instruction:
          'Raise f₂ to 445 Hz and then 448 Hz. Confirm the beat frequency climbs directly to 5 Hz and 8 Hz while the beat period shrinks (0.20 s, 0.125 s) and carrier pitch stays near 443–444 Hz.'
      },
      {
        step: 'Zero-Beat Tuning',
        instruction:
          'Bring f₂ smoothly back down toward 440 Hz. Watch the envelope nodes stretch further and further apart until a completely steady, smooth wave locks in at f₁ = f₂.'
      },
      {
        step: 'Verify the Sign Ambiguity',
        instruction:
          'Compare f₂ = 437 Hz versus f₂ = 443 Hz against f₁ = 440 Hz. Notice BOTH produce the exact same 3 Hz beat rate—illustrating why an extra test (loading wax or tightening a string) is needed to identify which pitch is higher.'
      }
    ],
    examTips: [
      'NEVER forget the absolute value in f_beat = |f₁ − f₂|: a 3 Hz beat against a 440 Hz fork means the unknown frequency could be EITHER 443 Hz OR 437 Hz!',
      'Master the plasticine / wax test: adding a tiny bit of wax to a tuning fork increases its inertia and lowers its frequency. If beats DECREASE, the fork was initially higher (443 → 441 Hz); if beats INCREASE, it was initially lower (437 → 435 Hz).',
      'Similarly, tightening a guitar string raises its frequency (f ∝ √T): if tightening makes beats slower, the string started flat (below reference).',
      'When reading a beat oscilloscope graph, 1 beat period T_beat is the width of ONE envelope bulge (node to next node, or max to next max)—NOT two bulges!'
    ]
  },

  dopplerEffect: {
    title: 'Doppler Effect, Mach Cone & Redshift',
    category: 'Sound Waves & Acoustics',
    summary:
      'Visualises bunched and stretched circular wavefronts from a moving source to explain the acoustic Doppler frequency shift, supersonic Mach shock cones (sonic booms), and the astronomical optical redshift/blueshift used in cosmology and Doppler radar.',
    equations: [
      {
        label: 'General Acoustic Doppler Shift',
        latex: 'f\' = f_0 \\left(\\frac{v \\pm v_o}{v \\mp v_s}\\right)',
        note: 'Upper signs (+v_o, −v_s) for motion TOWARD each other (higher pitch); lower signs for motion AWAY.'
      },
      {
        label: 'Shifted Wavelength (Moving Source)',
        latex: '\\lambda_{\\text{ahead}} = \\frac{v - v_s}{f_0}, \\quad \\lambda_{\\text{behind}} = \\frac{v + v_s}{f_0}',
        note: 'Wave speed v in air stays fixed; source motion compresses λ ahead and stretches λ behind.'
      },
      {
        label: 'Mach Number & Shock Cone Angle',
        latex: 'M = \\frac{v_s}{v}, \\quad \\sin\\theta_M = \\frac{v}{v_s} = \\frac{1}{M}',
        note: 'Valid for supersonic motion (v_s > v); larger Mach number makes a sharper, narrower V-cone.'
      },
      {
        label: 'Optical / EM Doppler Shift (v ≪ c)',
        latex: '\\frac{\\Delta\\lambda}{\\lambda_0} = -\\frac{\\Delta f}{f_0} \\approx \\frac{v_r}{c}',
        note: 'Positive radial velocity v_r (receding star/galaxy) gives +Δλ (redshift); approaching gives blueshift.'
      }
    ],
    concepts: [
      'When a sound source moves toward a stationary listener, each new wavefront is emitted closer to the previous one, compressing wavelength to (v − v_s)/f₀. Since wave speed v in air is unchanged, wavefronts arrive faster and perceived pitch rises (f\' > f₀).',
      'As an ambulance passes an observer at steady speed, the listener hears a steady high pitch while approaching, a sharp drop through f₀ right at closest approach, and a steady low pitch while receding—the pitch does NOT steadily climb as the siren gets nearer (only loudness increases).',
      'A moving observer encounters unchanged wavefronts at higher/lower relative speed (f\' = f₀(v ± v_o)/v), whereas a moving source physically alters wavelength in air (f\' = f₀ v/(v ∓ v_s)). Hence moving source and moving observer at the same speed give slightly different acoustic shifts!',
      'At Mach 1 (v_s = v), circular wavefronts pile onto the source nose into a dense pressure wall; above Mach 1 (v_s > v), the source outruns its own sound and constructive overlap forms a trailing Mach shock cone of half-angle sin θ_M = v/v_s, sweeping across the ground as a continuous sonic boom.',
      'For electromagnetic waves in vacuum (no medium), the shift depends purely on relative velocity: receding galaxies exhibit redshift (+Δλ, proving cosmic expansion), while medical Doppler ultrasound reflects off moving blood cells to measure flow velocity.'
    ],
    walkthrough: [
      {
        step: 'Subsonic Wavefront Compression',
        instruction:
          'Set a subsonic source speed (e.g., M = 0.4–0.6). Observe compressed wavefronts in front of the source and stretched wavefronts behind, and watch the listener’s detected frequency jump downward as the source passes.'
      },
      {
        step: 'Hit the Sound Barrier (Mach 1)',
        instruction:
          'Raise source speed to M = 1.0 (v_s = v). See all emitted circular crests pile directly on top of the source nose, creating a single intense constructive pressure front.'
      },
      {
        step: 'Form a Supersonic Mach Cone',
        instruction:
          'Push speed to M = 1.5 and then M = 2.0. Identify the sharp V-shaped shock envelope trailing the jet and verify that its half-angle θ_M narrows from 41.8° to 30.0° according to sin θ_M = 1/M.'
      },
      {
        step: 'Optical Redshift & Blueshift',
        instruction:
          'Switch to Optical / Redshift mode (or inspect the spectral lines). Compare receding (+v_r, lines shift toward red) versus approaching (−v_r, lines shift toward violet) motion.'
      }
    ],
    examTips: [
      'Lock in the Doppler sign rule so you never mix it up: TOWARD = higher pitch (+v_o in numerator, −v_s in denominator); AWAY = lower pitch (−v_o in numerator, +v_s in denominator).',
      'Never state that a moving source makes sound waves travel faster through the air! Wave speed v depends ONLY on the air—source motion changes wavelength λ\', which changes f\' = v/λ\'.',
      'Remember that a supersonic aircraft drags a continuous sonic boom behind it for its entire supersonic flight—not a single pop occurring only when it crosses Mach 1.',
      'In radar speed guns or Doppler blood-flow ultrasound, sound/EM waves reflect off a moving target and suffer a DOUBLE Doppler shift: Δf ≈ 2 f₀ (v_target cos θ) / v!'
    ]
  },

  soundIntensity: {
    title: 'Sound Intensity, Decibel Scale & Inverse-Square Law',
    category: 'Sound Waves & Acoustics',
    summary:
      'Connects acoustic source power to sound intensity (I = P / 4πr²), the logarithmic decibel scale (β = 10 log₁₀(I / I₀)), and the geometric inverse-square law governing how loudness falls with distance in open space.',
    equations: [
      {
        label: 'Sound Intensity',
        latex: 'I = \\frac{P}{A} \\propto A_{\\text{wave}}^2 \\quad (\\text{W m}^{-2})',
        note: 'Acoustic power passing perpendicularly per unit area; scales with wave amplitude squared.'
      },
      {
        label: 'Inverse-Square Law (Point Source)',
        latex: 'I = \\frac{P}{4\\pi r^2} \\implies \\frac{I_2}{I_1} = \\left(\\frac{r_1}{r_2}\\right)^2',
        note: 'Uniform 3D spherical spreading in open, non-absorbing space makes intensity drop as 1/r² (and amplitude as 1/r).'
      },
      {
        label: 'Sound Intensity Level (Decibels)',
        latex: '\\beta = 10\\log_{10}\\!\\left(\\frac{I}{I_0}\\right), \\quad I_0 = 1.0 \\times 10^{-12}\\text{ W m}^{-2}',
        note: 'Logarithmic scale referenced to the threshold of human hearing I₀ (0 dB) up to pain (~120 dB).'
      },
      {
        label: 'Decibel Change with Ratio & Distance',
        latex: '\\Delta\\beta = 10\\log_{10}\\!\\left(\\frac{I_2}{I_1}\\right) = 20\\log_{10}\\!\\left(\\frac{r_1}{r_2}\\right)',
        note: 'Doubling intensity adds +3.0 dB; multiplying intensity by 10 adds +10 dB; doubling distance subtracts 6.0 dB.'
      }
    ],
    concepts: [
      'Sound intensity I (W m⁻²) is an objective physical quantity equal to power per unit cross-sectional area; loudness is our subjective physiological perception, which tracks intensity roughly logarithmically.',
      'For an isotropic point source in an open free field (no reflections or absorption), constant power P spreads across spherical wavefronts of area 4πr², forcing intensity to fall as 1/r² and wave amplitude to fall as 1/r.',
      'Human ears detect intensities spanning 12 orders of magnitude—from 10⁻¹² W m⁻² (0 dB, faintest whisper at 1 kHz) to 1 W m⁻² (120 dB, threshold of pain). The decibel scale compresses this giant range into a manageable 0–140 dB number.',
      'Key logarithmic benchmarks: adding an identical incoherent source doubles intensity and adds only +3.0 dB; ten identical sources add +10 dB; doubling your distance from a point source quarters intensity and drops the level by −6.0 dB.',
      'Because loudness also depends on frequency, human ears are most sensitive between 2 kHz and 4 kHz (speech consonant clarity) and require higher physical intensity at very low bass frequencies to sound equally loud.'
    ],
    walkthrough: [
      {
        step: 'Verify the 1/r² Inverse-Square Law',
        instruction:
          'Place the sound-level meter at r = 1 m, then move it to 2 m, 4 m, and 8 m. Confirm that intensity I drops to ¼ each time distance doubles, while the dB level falls by a steady −6.0 dB per doubling.'
      },
      {
        step: 'Add Identical Incoherent Sources',
        instruction:
          'Increase source power (or number of identical sources) from 1× to 2×, then 4×, then 10×. Verify the decibel meter climbs by +3.0 dB, +6.0 dB, and +10.0 dB—NEVER doubling the dB reading!'
      },
      {
        step: 'Compare Linear Intensity vs. Decibel Curves',
        instruction:
          'Inspect both I(r) and β(r) in the Lab Graph. Contrast the steep 1/r² collapse of physical intensity against the smooth, gentle logarithmic decline of the decibel level.'
      },
      {
        step: 'Relate Wave Amplitude to Intensity',
        instruction:
          'Note that doubling distance halves the pressure wave amplitude (A ∝ 1/r) while quartering energy intensity (I ∝ A² ∝ 1/r²), consistent with energy conservation over the expanding 4πr² sphere.'
      }
    ],
    examTips: [
      'NEVER add decibels arithmetically! Two 70 dB motorcycles do NOT produce 140 dB—they double intensity I, giving 70 + 10 log₁₀(2) = 73.0 dB. Always convert dB → I, sum intensities, then convert back to dB.',
      'Memorise the exam triad: ×2 intensity = +3.0 dB, ×10 intensity = +10 dB, ×2 distance = −6.0 dB.',
      'Remember that 0 dB does NOT mean zero sound intensity—it corresponds to I = I₀ = 1.0 × 10⁻¹² W m⁻² (negative dB levels are physically possible for sounds quieter than human threshold!).',
      'State the assumptions behind I = P / 4πr² if asked why measured values deviate in a room: it assumes a point isotropic source, no reflections (open free field), and negligible air absorption.'
    ]
  },

  // ─── Group 4: EM Waves & Real-World Applications ─────────────────────

  emWaveSpectrum: {
    title: 'EM Waves (E ⊥ B) & Spectrum Explorer',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Visualises a 3D travelling electromagnetic wave with mutually perpendicular, in-phase electric (E) and magnetic (B) fields, paired with an interactive spectrum explorer covering radio waves to gamma rays, photon energies, and real-world uses.',
    equations: [
      {
        label: 'Vacuum Speed of All EM Waves',
        latex: 'c = f\\lambda = \\frac{1}{\\sqrt{\\mu_0\\varepsilon_0}} \\approx 3.00 \\times 10^8\\text{ m s}^{-1}',
        note: 'Every EM band—from radio to gamma—travels at the exact same speed c in vacuum.'
      },
      {
        label: 'Orthogonal Field Relation',
        latex: '\\frac{E_0}{B_0} = c, \\quad \\vec{E} \\perp \\vec{B} \\perp \\vec{v}',
        note: 'E and B oscillate perpendicular to each other and to propagation, yet strictly IN PHASE.'
      },
      {
        label: 'Photon Energy',
        latex: 'E = hf = \\frac{hc}{\\lambda}',
        note: 'Shorter wavelength (higher frequency) photons pack dramatically higher quantum energy.'
      },
      {
        label: 'Speed in a Transparent Medium',
        latex: 'v = \\frac{c}{n}',
        note: 'Inside glass or water (refractive index n > 1), speed and wavelength decrease by n while f stays constant.'
      }
    ],
    concepts: [
      'An electromagnetic wave consists of mutually perpendicular oscillating electric (E) and magnetic (B) fields that continually regenerate each other via Faraday’s and Maxwell–Ampère’s laws—requiring no material medium to propagate through space.',
      'Both E and B oscillate perpendicular to the direction of travel (E × B points along v), making ALL electromagnetic waves strictly transverse (and therefore polarisable), with E and B reaching their crests and zeros in phase.',
      'Ordered from longest wavelength / lowest frequency to shortest wavelength / highest frequency: Radio → Microwave → Infrared → Visible (700–400 nm) → Ultraviolet → X-rays → Gamma rays.',
      'As frequency climbs across the spectrum, photon energy E = hf increases by over 15 orders of magnitude: radio through visible light are non-ionising, whereas high-UV, X-rays, and gamma rays carry enough energy to strip electrons (ionising radiation) and damage biological DNA.',
      'Visible light is only a tiny slice (~400 nm violet to ~700 nm red) of one continuous physical family; all bands obey reflection, refraction, diffraction, interference, and polarisation.'
    ],
    walkthrough: [
      {
        step: 'Inspect the 3D E ⊥ B Geometry',
        instruction:
          'Orbit around the propagating 3D EM wave. Confirm that the E-field vectors and B-field vectors sit at 90° to each other AND at 90° to the wave’s velocity, while peaking at the exact same points (zero phase lag).'
      },
      {
        step: 'Traverse the Full EM Spectrum',
        instruction:
          'Step from Radio waves through Microwave, Infrared, Visible, UV, X-ray, and Gamma rays. Compare the scale of λ (from kilometres down to sub-nuclear femtometres) and notice f × λ stays locked at 3.00 × 10⁸ m/s.'
      },
      {
        step: 'Zoom into the Visible Band',
        instruction:
          'Sweep wavelength across 400–700 nm. Verify that Red (~700 nm) has the longest visible wavelength and lowest photon energy, while Violet (~400 nm) has the shortest wavelength and highest frequency.'
      },
      {
        step: 'Check Photon Energy & Penetration',
        instruction:
          'Observe the photon energy readout E = hf across bands in the Lab Graph to see why UV causes sunburn and X-rays/gamma rays require lead shielding, whereas radio and visible waves do not ionise atoms.'
      }
    ],
    examTips: [
      'Do NOT confuse spatial orientation with phase! E and B are 90° apart in direction (E ⊥ B), NOT in phase—they oscillate strictly in phase (Δφ = 0), reaching maxima and zeros simultaneously.',
      'Never say gamma rays or X-rays travel faster than radio waves in vacuum: ALL EM waves travel at c = 3.00 × 10⁸ m s⁻¹ in vacuum!',
      'Memorise the exact visible range (400 nm violet to 700 nm red) and the full 7-band sequence in both increasing-f and increasing-λ orders.',
      'Know the origin distinction between X-rays and gamma rays: X-rays originate from electron deceleration or inner-shell electron transitions, whereas gamma rays originate from transitions inside atomic nuclei.'
    ]
  },

  microwaveBench: {
    title: '3 cm Microwave Lab Bench',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Reconstructs the classic school 3 cm X-band microwave bench (f ≈ 10 GHz, λ ≈ 3 cm) for centimetre-scale investigations of electromagnetic standing waves, horn/metal-grille polarisation, reflection, and double-slit interference.',
    equations: [
      {
        label: 'X-Band Microwave Wavelength',
        latex: '\\lambda = \\frac{c}{f} \\approx \\frac{3.00 \\times 10^8}{1.0 \\times 10^{10}} = 0.030\\text{ m} = 3.0\\text{ cm}',
        note: 'Centimetre wavelength makes EM nodes and fringes directly measurable with a bench ruler.'
      },
      {
        label: 'Standing Wave Node Spacing',
        latex: '\\Delta x_{\\text{NN}} = \\frac{\\lambda}{2} \\approx 1.5\\text{ cm}',
        note: 'Distance between consecutive minima when sliding the probe in front of a flat metal reflector.'
      },
      {
        label: 'Double-Slit Interference Maxima',
        latex: 'd\\sin\\theta = n\\lambda \\quad (n = 0, 1, 2, \\dots)',
        note: 'Constructive angular maxima measured by swinging the receiver along an arc behind two metal slits.'
      },
      {
        label: 'Receiver Horn Polarisation',
        latex: 'I = I_0 \\cos^2\\theta',
        note: 'Rotating the receiver horn by angle θ from vertical follows Malus’s Law, hitting zero at 90°.'
      }
    ],
    concepts: [
      'Because 3 cm microwaves are ~50,000× longer than visible light, tabletop metal plates, slits, and probes reveal EM wave interference, polarisation, and standing waves at macroscopic centimetre scales.',
      'Aiming the microwave transmitter at a flat metal reflector creates a stationary EM wave: sliding the diode probe straight between transmitter and reflector detects sharp maxima and minima every λ/2 (1.5 cm).',
      'The transmitter horn emits plane-polarised microwaves (typically with vertical E-field). Rotating the receiver horn through 90° reduces the detected intensity smoothly to zero via Malus’s Law (I = I₀ cos² θ).',
      'Crucial metal-grille physics: when the conducting metal rods are aligned PARALLEL to the E-field, free electrons surge back and forth along the rods, absorbing and reflecting the wave—producing MINIMUM transmission (blocked)! When the rods are PERPENDICULAR to E, electrons cannot travel far across the thin wires, giving MAXIMUM transmission!',
      'Directing microwaves onto a metal double-slit barrier (d ~ 6–9 cm) creates distinct constructive and destructive lobes at wide angles satisfying d sin θ = nλ, directly confirming the wave nature of electromagnetic radiation.'
    ],
    walkthrough: [
      {
        step: 'Measure λ via Standing Waves',
        instruction:
          'Select Standing Wave mode with the flat metal reflector. Slide the probe slowly along the axis, record the distance across 4 consecutive minima (4 × λ/2 = 2λ), and verify λ ≈ 3.0 cm.'
      },
      {
        step: 'Test the Metal-Grille Polariser',
        instruction:
          'Switch to Metal Grille Polarisation mode with vertically polarised microwaves. Rotate the grille bars from vertical (0°, signal drops to near zero!) to horizontal (90°, maximum signal!), contrasting it with a mechanical rope fence.'
      },
      {
        step: 'Verify Horn Rotation & 45° Grille',
        instruction:
          'Rotate the receiver horn to 90° (crossed, zero reading), then insert the metal grille at 45° between transmitter and receiver. Observe a signal reappear as the grille transmits the orthogonal E-component at 45°.'
      },
      {
        step: 'Map Double-Slit Interference Lobes',
        instruction:
          'Select Double-Slit mode and sweep the receiver angle θ from −60° to +60°. Locate the central maximum (0°) and side maxima (n = ±1, ±2) in the Lab Graph, confirming d sin θ = nλ.'
      }
    ],
    examTips: [
      '#1 Exam Trap: Never confuse a microwave metal grille with a rope-and-slit fence! Metal bars PARALLEL to E absorb/reflect and BLOCK the microwaves; metal bars PERPENDICULAR to E TRANSMIT them!',
      'To determine λ accurately in the standing-wave experiment, measure the total distance D across N consecutive minima (not just one interval) and compute λ = 2D / N to minimise ruler uncertainty.',
      'Remember that I ∝ E², and many school diode probes measure current/voltage proportional to amplitude E (∝ |cos θ|) or intensity I (∝ cos² θ)—read the meter label in exam questions carefully!',
      'Why must students keep hands and metal objects away from the microwave bench? Because stray reflections interfere with the direct beam and distort the measured maxima and minima.'
    ]
  },

  ultrasoundAScan: {
    title: 'Ultrasound A-Scan (Pulse-Echo & Impedance)',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Focuses on 1D Amplitude-Scan (A-scan) medical ultrasound: how a piezoelectric transducer fires short megahertz pulses into layered tissues (Abdomen, Human Eye, Brain Midline), how acoustic impedance mismatches govern echo amplitude, why coupling gel eliminates air-gap reflection, and how Time-Gain Compensation (TGC) counters exponential tissue attenuation.',
    equations: [
      {
        label: 'Acoustic Impedance',
        latex: 'Z = \\rho c \\quad (\\text{kg m}^{-2}\\text{ s}^{-1} = \\text{Rayl})',
        note: 'Product of medium density ρ and longitudinal ultrasound speed c; governs reflection at boundaries.'
      },
      {
        label: 'Intensity Reflection Coefficient',
        latex: '\\alpha = \\frac{I_r}{I_0} = \\left(\\frac{Z_2 - Z_1}{Z_2 + Z_1}\\right)^2',
        note: 'Fraction of incident intensity reflected at normal incidence; transmitted fraction is T = 1 − α.'
      },
      {
        label: 'Pulse-Echo Depth & Organ Thickness',
        latex: 'd = \\frac{c\\,\\Delta t}{2}, \\qquad \\Delta d = \\frac{c(t_2 - t_1)}{2}',
        note: 'Factor of ½ accounts for the round-trip travel from transducer to tissue boundary and back.'
      },
      {
        label: 'Exponential Tissue Attenuation',
        latex: 'I(x) = I_0 e^{-\\mu x}',
        note: 'Round-trip path to depth d is x = 2d; attenuation coefficient μ increases rapidly with frequency f.'
      }
    ],
    concepts: [
      'An A-scan (Amplitude scan) sends short 1–15 MHz ultrasound pulses along a SINGLE stationary line into the body and plots returning echo voltage amplitude (vertical axis) versus round-trip arrival time t or depth d = ct/2 (horizontal axis).',
      'A piezoelectric crystal (e.g. PZT ceramic) inside the probe serves as BOTH transmitter (inverse piezoelectric effect: short AC voltage burst produces mechanical ultrasound pulse) and receiver (direct piezoelectric effect: returning pressure echoes generate voltage spikes during the quiet interval).',
      'Echo strength at each interface depends solely on the mismatch in acoustic impedance Z = ρc. Because air has Z ≈ 430 Rayl while soft tissue has Z ≈ 1.63 × 10⁶ Rayl, an air gap reflects α ≈ 99.9% of the beam! Applying coupling gel (Z_gel ≈ Z_skin) expels air and transmits > 99% into the body.',
      'As ultrasound travels deeper, absorption and scattering attenuate its intensity exponentially (I = I₀ e⁻²ᵘᵈ for a round trip). Time-Gain Compensation (TGC) increases receiver amplification progressively with arrival time t so deep tissue boundaries remain clearly visible alongside shallow echoes.',
      'Clinical A-scans excel at precision 1D distance measurement: ophthalmologists measure the axial length of the human eye (cornea → lens → retina) to calculate cataract lens power, and neurologists check brain midline echoes for symmetry or trauma-induced shift.'
    ],
    walkthrough: [
      {
        step: 'Demonstrate the Critical Role of Coupling Gel',
        instruction:
          'Toggle Apply Coupling Gel OFF in the Abdomen preset to leave a microscopic air film at the skin. Watch surface reflection jump to ~99.9% and internal echo spikes vanish. Toggle Coupling Gel ON to restore deep organ echoes immediately.'
      },
      {
        step: 'Measure Organ Depth & Thickness from Echo Times',
        instruction:
          'Read the arrival times t₁ and t₂ of an organ’s front and rear echo spikes on the A-scan Lab Graph. Verify that depth d = ct/2 and thickness Δd = c(t₂ − t₁)/2 match the 3D tissue ruler.'
      },
      {
        step: 'Test Time-Gain Compensation (TGC)',
        instruction:
          'Toggle Time-Gain Compensation (TGC) OFF to observe raw exponential decay of deep echoes, especially at higher Transducer Frequency f. Turn TGC ON to boost later echoes and equalise boundary spike visibility.'
      },
      {
        step: 'Explore Human Eye & Brain Midline A-Scans',
        instruction:
          'Switch presets to Human Eye (cornea, anterior/posterior lens, and retina spikes) and Brain Midline (left skull, cerebral falx midline, and right skull echoes) to see classic clinical applications of 1D pulse-echo ranging.'
      }
    ],
    examTips: [
      'Always divide by 2 in pulse-echo calculations (d = cΔt/2) because the pulse travels down to the reflector AND back to the probe—and watch microsecond (μs = 10⁻⁶ s) conversions!',
      'Give TWO clear exam reasons why ultrasound is sent in short pulses rather than continuously: (1) the single piezoelectric crystal needs listening intervals between pulses to detect faint echoes, and (2) shorter pulses stop closely spaced boundary echoes from overlapping.',
      'When explaining coupling gel, explicitly mention BOTH points: it removes trapped air AND matches the acoustic impedance of skin (Z_gel ≈ Z_skin), slashing reflection R = ((Z₂ − Z₁)/(Z₂ + Z₁))² from ~99.9% down to near zero.',
      'When asked why deeper echoes on an uncorrected A-scan look smaller than shallow echoes from identical interfaces, cite BOTH exponential tissue attenuation (I = I₀ e⁻ᵘˣ) and partial intensity loss at earlier interfaces—then name Time-Gain Compensation (TGC) as the electronic remedy.'
    ]
  },

  ultrasoundBScan: {
    title: 'Ultrasound B-Scan (2D Brightness Imaging)',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Builds real-time 2D Brightness-Scan (B-scan) cross-sectional ultrasound images by sweeping a probe (or phased transducer array) across anatomical phantoms—Cyst & Gallstone, Obstetric Scan, and Vessels & Rib—connecting pixel greyscale brightness, acoustic shadowing, posterior enhancement, axial resolution, and frequency–penetration trade-offs.',
    equations: [
      {
        label: 'Axial Spatial Resolution',
        latex: '\\Delta z_{\\min} = \\frac{\\text{SPL}}{2} = \\frac{N\\lambda}{2} = \\frac{Nc}{2f}',
        note: 'Two interfaces along the beam separate cleanly only when spaced further than half the spatial pulse length (SPL = Nλ).'
      },
      {
        label: 'Tissue Attenuation vs. Depth & Frequency',
        latex: 'I(d) = I_0 e^{-2\\mu(f)\\,d}',
        note: 'Attenuation coefficient μ(f) rises roughly linearly with frequency f, limiting deep imaging at high MHz.'
      },
      {
        label: 'Maximum Real-Time Frame Rate',
        latex: 'F_{\\max} = \\frac{c}{2\\,d_{\\max}\\,N_{\\text{lines}}}',
        note: 'Each of the N_lines scan lines must wait for the deepest round-trip echo (2d_max / c) before firing the next pulse.'
      },
      {
        label: 'Interface Reflection Brightness',
        latex: '\\alpha = \\left(\\frac{Z_2 - Z_1}{Z_2 + Z_1}\\right)^2',
        note: 'Larger impedance contrast yields a stronger echo and a brighter white pixel on the B-scan screen.'
      }
    ],
    concepts: [
      'A B-scan (Brightness scan) converts each 1D A-scan echo trace into a vertical line of greyscale pixels whose brightness is proportional to echo amplitude (strong reflection → bright white; weak scatter → mid-grey; zero echo → black). Sweeping the beam laterally across many adjacent lines constructs a live 2D anatomical slice.',
      'Fluid-filled structures (such as a simple cyst, amniotic sac, or blood vessel) contain homogeneous liquid with no internal impedance boundaries, so their interior renders dark black (anechoic) with crisp bright walls—and often shows posterior acoustic enhancement (brighter tissue behind) because liquid attenuates ultrasound far less than solid tissue.',
      'Calcified or bony structures (gallstones, ribs, foetal skull) possess much higher acoustic impedance (Z_bone ≈ 7.8 × 10⁶ Rayl) and high absorption compared with soft tissue (Z ≈ 1.63 × 10⁶ Rayl). They produce a brilliant white leading boundary followed by a dark posterior acoustic shadow because almost no ultrasound reaches behind them.',
      'Resolution vs. penetration trade-off: raising transducer frequency f shortens wavelength λ = c/f and spatial pulse length, sharpening axial and lateral resolution—but increases tissue attenuation μ(f) dramatically, dimming deep organs. Hence 2–5 MHz is used for deep abdominal/obstetric B-scans, whereas 10–15 MHz is used for superficial vessels and eyes.',
      'Unlike X-rays and CT scans, medical B-scan ultrasound uses non-ionising mechanical waves, making it safe for repeated prenatal obstetric monitoring and live dynamic imaging of foetal movement, valves, and blood vessels.'
    ],
    walkthrough: [
      {
        step: 'Connect 1D Scan Line to 2D B-Scan Brightness',
        instruction:
          'Switch to Manual Probe mode and drag the transducer slowly across the Cyst & Gallstone phantom. Watch each live echo peak transform directly into bright white pixels along the matching vertical column of the B-scan image.'
      },
      {
        step: 'Contrast Anechoic Cyst vs. Gallstone Acoustic Shadow',
        instruction:
          'In Cyst & Gallstone mode, compare the dark fluid-filled cyst (bright tissue preserved behind it) against the calcified gallstone (brilliant white leading edge casting a dark black acoustic shadow beneath it).'
      },
      {
        step: 'Explore Resolution vs. Penetration Trade-Off',
        instruction:
          'Sweep Array Frequency f from 2 MHz up to 12 MHz. Notice fine boundaries sharpen as wavelength λ shrinks, while deep reflectors fade rapidly unless compensated by lower frequency or Time-Gain Compensation (TGC).'
      },
      {
        step: 'Inspect Obstetric & Vessels & Rib Phantoms',
        instruction:
          'Switch to Obstetric Scan (fluid amniotic cavity surrounding the foetus) and Vessels & Rib (dark circular blood vessels beside a shadowing rib) to recognise classic diagnostic ultrasound signatures.'
      }
    ],
    examTips: [
      'Clearly distinguish A-scan from B-scan: A-scan plots 1D echo amplitude vs. time along a fixed line (for precise depth/thickness measurement), whereas B-scan sweeps multiple lines and encodes echo amplitude as 2D pixel brightness to form a cross-sectional image.',
      'When explaining why a B-scan cannot image cleanly behind ribs, skull bone, or air-filled lungs, state that huge acoustic impedance mismatches (Z_bone or Z_air vs. Z_tissue) reflect most of the beam at the front boundary, creating a dark acoustic shadow.',
      'Always link frequency to BOTH resolution and penetration in essay questions: higher f → shorter λ = c/f → better spatial resolution, BUT higher attenuation coefficient μ → smaller penetration depth.',
      'When asked to compare ultrasound B-scan against X-ray/CT imaging for pregnancy monitoring, cite: (1) non-ionising radiation (no DNA/foetal damage), (2) real-time video of movement/heartbeat, and (3) strong soft-tissue interface contrast.'
    ]
  },

  soundRefraction: {
    title: 'Atmospheric Sound Refraction (Day vs. Night)',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Illustrates how vertical atmospheric temperature gradients refract sound waves—bending rays upward into an acoustic shadow zone on a hot sunny day, and curving rays back downward during a cool night temperature inversion so distant sounds carry vividly.',
    equations: [
      {
        label: 'Sound Speed in Air vs. Temperature',
        latex: 'v(T) \\approx 331.3 + 0.606\\,T_{\\text{C}} \\quad (\\text{m s}^{-1})',
        note: 'Sound travels faster in warmer air layers and slower in cooler air layers.'
      },
      {
        label: 'Continuous Snell’s Law (Stratified Air)',
        latex: '\\frac{\\sin\\theta(y)}{v(y)} = \\text{constant}',
        note: 'Where θ(y) is the ray angle from the vertical normal; rays bend continuously toward cooler (slower) air.'
      },
      {
        label: 'Wavelength Gradient (Fixed f)',
        latex: '\\lambda(y) = \\frac{v(y)}{f}',
        note: 'Wavefronts stretch slightly in warm layers and compress in cool layers, tilting the wavefront plane.'
      },
      {
        label: 'Refraction Curvature Rule',
        latex: '\\text{Day } (\\tfrac{dT}{dy} < 0): \\text{ upward bend}, \\quad \\text{Night } (\\tfrac{dT}{dy} > 0): \\text{ downward bend}',
        note: 'Temperature inversion at night traps sound near the ground or across calm lakes.'
      }
    ],
    concepts: [
      'Because sound speed in air increases with temperature (v ≈ 331.3 + 0.606 T_C), a vertical temperature gradient turns the atmosphere into a continuously varying refractive medium.',
      'As with every wave type, sound rays always refract toward the SLOWER medium—which in air means bending toward the COOLER layer.',
      'Hot Sunny Day: sunlight warms the ground, making air near the surface warm (fast sound) and air aloft cooler (slow sound). The lower section of each wavefront outruns the upper section, tilting the wavefront and curving sound rays UPWARD away from the ground—forming a quiet acoustic shadow zone at distance.',
      'Cool Clear Night (Temperature Inversion) or over a cool lake: the ground radiates heat quickly after sunset, chilling the surface air layer beneath warmer air aloft. Now the upper section of each wavefront travels faster than the lower section, bending rays DOWNWARD toward distant ground listeners!',
      'Downward night-time refraction can even bounce sound repeatedly off calm water or flat ground like an acoustic waveguide, explaining why distant trains, fireworks, or voices across a lake sound remarkably loud and clear at night.'
    ],
    walkthrough: [
      {
        step: 'Hot Day Upward Refraction',
        instruction:
          'Select Hot Day mode (warm ground, cool air aloft). Trace the sound rays curving steadily upward into the sky and locate the ground-level acoustic shadow zone where the distant listener receives almost no direct signal.'
      },
      {
        step: 'Cool Night Temperature Inversion',
        instruction:
          'Switch to Cool Night mode (cool ground/lake, warmer air above). Watch the exact same rays arch smoothly downward and strike the distant listener—dramatically boosting received sound intensity.'
      },
      {
        step: 'Uniform-Temperature Control',
        instruction:
          'Select Uniform / Isothermal air (zero temperature gradient). Verify that sound rays travel in perfectly straight Euclidean lines with zero upward or downward bending.'
      },
      {
        step: 'Adjust Temperature Gradient Strength',
        instruction:
          'Increase the vertical temperature contrast ΔT. Observe tighter ray curvature: stronger daytime heating pulls the shadow zone closer to the source, while stronger night inversion creates tighter surface-bouncing paths.'
      }
    ],
    examTips: [
      'Explain day/night audibility using wavefront speed for maximum exam marks: at night, the upper part of the wavefront travels faster in the warmer upper air than the lower part in the cooler surface air, tilting the wavefront and bending the wave downward toward the ground.',
      'NEVER write that "sound rises during the day because hot air rises"—thermal convection is NOT the cause! It is strictly refraction driven by the vertical gradient of sound speed v(T).',
      'Remember the universal rule across optics, ripple tanks, acoustics, and seismology: waves ALWAYS bend toward the SLOWER region (cooler air for sound, shallower water for ripples, higher n for light).',
      'Wind gradients produce the same physics: wind blows faster higher above ground, so sound travelling downwind speeds up aloft and bends downward (heard clearly), whereas sound travelling upwind bends upward away from listeners.'
    ]
  },

  activeNoiseCancel: {
    title: 'Active Noise Cancellation (ANC) Headphones',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Simulates Active Noise Cancellation headphones using an external sensing microphone and fast DSP electronics to emit an exact antiphase ("anti-noise") wave that destructively cancels ambient rumble at the eardrum, while revealing how processing latency limits high-frequency cancellation.',
    equations: [
      {
        label: 'Ideal Destructive Cancellation',
        latex: 'y_{\\text{ear}}(t) = A\\sin(\\omega t) + A\\sin(\\omega t + \\pi) = 0',
        note: 'Equal amplitude, identical frequency, and exact 180° (π rad) phase inversion cancel pressure swings.'
      },
      {
        label: 'Residual Amplitude with Phase Error δ',
        latex: 'A_{\\text{res}} = 2A\\left|\\sin\\!\\left(\\frac{\\delta}{2}\\right)\\right|',
        note: 'Net noise reduction (A_res < A) occurs ONLY when phase error |δ| < 60° (π/3 rad).'
      },
      {
        label: 'Latency-Induced Phase Error',
        latex: '\\delta = 2\\pi f\\,\\tau',
        note: 'For a fixed DSP/acoustic delay τ, phase error grows linearly with noise frequency f.'
      },
      {
        label: 'Active Noise Reduction (dB)',
        latex: '\\text{NR} = -20\\log_{10}\\!\\left(\\frac{A_{\\text{res}}}{A}\\right)',
        note: 'Positive dB means noise attenuation; negative dB (when |δ| > 60°) means unintended amplification!'
      }
    ],
    concepts: [
      'Active Noise Cancellation (ANC) uses the principle of destructive interference: an external microphone samples incoming noise, and a speaker inside the earcup emits a matched "anti-noise" wave shifted by 180° (π rad, antiphase).',
      'For complete cancellation at the eardrum, the anti-noise wave must simultaneously match the ambient noise in frequency, amplitude, and exact antiphase (180°)—mismatching amplitude leaves residual noise |A_noise − A_anti|.',
      'Real electronics and speaker cones introduce a small time delay (latency τ), creating a phase error δ = 2πfτ. Using phasor addition, the resultant amplitude is A_res = 2A|sin(δ/2)|, which drops below A ONLY while |δ| < 60°!',
      'Because δ = 2πfτ rises proportionally with frequency, ANC excels at cancelling steady low-frequency noise (aircraft jet drone, air-conditioning hum, train rumble below ~1 kHz), where long wavelengths make tiny delays negligible.',
      'For sudden high-frequency sounds (human speech, claps, sirens), short wavelengths cause severe phase error (risking constructive amplification if ANC tried to track them), so headphones rely on passive isolation (sealed foam cushions) to absorb treble while ANC eliminates low-frequency bass.'
    ],
    walkthrough: [
      {
        step: 'Ideal Low-Frequency Cancellation',
        instruction:
          'Set a steady low-frequency cabin hum (e.g., 150–250 Hz), enable ANC with matched gain and 180° phase shift, and verify that the ambient wave and anti-noise wave superpose into a nearly flat quiet line at the eardrum.'
      },
      {
        step: 'Sweep Phase Error Past 60°',
        instruction:
          'Shift the anti-noise phase away from 180°. Confirm cancellation weakens steadily, reaches 0 dB reduction (A_res = A) at ±60° phase error (120° or 240°), and constructively amplifies to 2A (+6 dB louder!) at 0°.'
      },
      {
        step: 'Observe Latency vs. High Frequency',
        instruction:
          'Set a realistic small processing latency τ and increase the ambient noise frequency f from 100 Hz toward 2000 Hz. Watch the residual wave grow in the Lab Graph as δ = 2πfτ climbs, demonstrating ANC’s low-frequency sweet spot.'
      },
      {
        step: 'Gain / Amplitude Mismatch',
        instruction:
          'Keep phase locked at 180° but reduce the anti-noise gain to 50%. Verify that only half the noise cancels (residual amplitude = 0.5A, giving 6 dB reduction instead of complete silence).'
      }
    ],
    examTips: [
      'Always state ALL THREE conditions for total destructive interference in ANC: (1) same frequency, (2) same amplitude, and (3) 180° (π rad) out of phase (antiphase) at the eardrum.',
      'Explain clearly why ANC headphones block airplane engine hum far better than nearby conversations: engine hum is steady and low-frequency (long wavelength/period, so tiny processing delay τ causes negligible phase error δ = 2πfτ), whereas speech is rapid and high-frequency.',
      'Does ANC violate conservation of energy? No! Destructive interference inside the earcup changes the acoustic impedance seen by the speaker/earcup walls, redistributing wave energy and dissipating small amounts as heat in the speaker coil and foam—never destroying energy.',
      'Remember the exact mathematical threshold: if phase error from perfect antiphase exceeds 60° (π/3 rad), 2 sin(δ/2) > 1, so the "anti-noise" actually makes the sound louder!'
    ]
  },

  seismicWaves: {
    title: 'Seismic Waves (P & S Waves) & Shadow Zones',
    category: 'EM Waves & Real-World Applications',
    summary:
      'Models earthquake P-waves (longitudinal) and S-waves (transverse) propagating through a cutaway Earth, showing how P–S arrival lags locate epicentres and how refraction and blockage at the molten liquid outer core produce S-wave and P-wave shadow zones.',
    equations: [
      {
        label: 'P-Wave & S-Wave Body Speeds',
        latex: 'v_P = \\sqrt{\\frac{K + \\tfrac{4}{3}G}{\\rho}}, \\quad v_S = \\sqrt{\\frac{G}{\\rho}}',
        note: 'Liquids have zero shear modulus (G = 0), forcing v_S = 0 inside the liquid outer core while v_P remains finite.'
      },
      {
        label: 'Epicentre Distance from P–S Lag',
        latex: '\\Delta t = d\\left(\\frac{1}{v_S} - \\frac{1}{v_P}\\right) \\implies d = \\frac{\\Delta t}{\\frac{1}{v_S} - \\frac{1}{v_P}}',
        note: 'Greater arrival delay Δt between fast P-waves and slower S-waves means a more distant epicentre.'
      },
      {
        label: 'Earth Shadow Zone Angles',
        latex: '\\theta_{\\text{S-shadow}} > 105^\\circ, \\quad 105^\\circ < \\theta_{\\text{P-shadow}} < 142^\\circ',
        note: 'Angular distances measured around Earth’s centre from the earthquake epicentre (0°).'
      },
      {
        label: 'Spherical Ray Refraction (Snell)',
        latex: '\\frac{r\\sin i}{v(r)} = p = \\text{constant}',
        note: 'Because mantle speed v(r) increases with depth, seismic rays curve continuously back toward Earth’s surface.'
      }
    ],
    concepts: [
      'P-waves (Primary) are fast longitudinal compression waves (v_P ≈ 6–13 km/s) that arrive FIRST at seismic stations and propagate through both solids and liquids (all materials resist compression, K > 0).',
      'S-waves (Secondary) are slower transverse shear waves (v_S ≈ 3.5–7 km/s) that arrive SECOND and propagate ONLY through solids—liquids cannot sustain sideways shear stress (shear modulus G = 0).',
      'Inside Earth’s solid mantle, extreme pressure increases rock stiffness faster than density, so both v_P and v_S increase smoothly with depth. Continuous refraction therefore bends mantle seismic rays gently back up toward the crust.',
      'At the core–mantle boundary (~2900 km depth), S-waves are completely blocked by the molten iron–nickel outer core, creating a huge S-wave shadow zone from 105° to 180°—providing decisive physical evidence that Earth’s outer core is liquid.',
      'P-waves enter the liquid outer core, drop sharply in speed (~13.7 → 8.0 km/s), and refract sharply inward toward the normal, leaving a ring-shaped P-wave shadow zone between 105° and 142° before re-emerging beyond 142° (and weak reflections inside this zone later revealed the solid inner core!).'
    ],
    walkthrough: [
      {
        step: 'Time the P–S Arrival Lag',
        instruction:
          'Trigger an earthquake at 0° and watch the fast P-wavefront outrun the slower S-wavefront. Move the seismograph station from 20° to 80° and verify in the Lab Graph that the S − P arrival gap Δt widens steadily with distance.'
      },
      {
        step: 'Enter the P-Wave Shadow Zone (105°–142°)',
        instruction:
          'Place the station at ~120° from the epicentre. Confirm that BOTH direct P-waves and S-waves vanish because P-rays entering the slow outer core bend sharply inward past 142° while S-waves cannot enter the liquid core.'
      },
      {
        step: 'Probe the Antipode (145°–180°)',
        instruction:
          'Slide the station to the opposite side of Earth (150°–180°). Observe refracted P-waves re-emerging after crossing the core, while S-waves remain completely absent across the entire >105° hemisphere.'
      },
      {
        step: 'Compare Mantle Curvature & Core Kink',
        instruction:
          'Inspect the ray paths: notice smooth continuous upward curving inside the mantle (gradual depth speed increase) contrasted against the abrupt inward bend at the 2900 km core–mantle boundary.'
      }
    ],
    examTips: [
      'Memorise the clean contrast: P = Primary = Push–Pull (longitudinal, fastest, solids & liquids); S = Secondary = Side-to-Side (transverse, slower, SOLIDS ONLY).',
      'Link each shadow zone to its exact geological conclusion: S-wave shadow (105°–180°) proves the outer core is liquid; P-wave shadow (105°–142°) proves an abrupt drop in P-wave speed at the core–mantle boundary causing inward refraction.',
      'To pinpoint an earthquake’s epicentre, one seismic station’s Δt gives only a circle of radius d; you must combine circles from at least THREE separate seismic stations (triangulation) to identify the unique intersection point.',
      'Do not draw seismic rays as straight chords through the mantle—remember that increasing wave speed with depth causes continuous refraction, curving rays smoothly back toward Earth’s surface.'
    ]
  }
};
