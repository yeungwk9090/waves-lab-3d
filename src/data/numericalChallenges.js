/**
 * 2 auto-gradable numerical calculation challenges for EACH of the 24 Waves Lab experiments
 * (48 calculation challenges total).
 *
 * Categories:
 * - Wave Fundamentals & Superposition (4): transverseLongitudinal, waveGraphs, waveSpeedString,
 *   pulseSuperposition
 * - 2D Wavefronts & Standing Waves (6): rippleTankWavefronts, rippleDiffraction,
 *   rippleInterference, standingString, airColumns, musicalHarmonics
 * - Sound Waves & Acoustics (7): audibleRange, croWaveforms, speedOfSound, twoSpeakers,
 *   acousticBeats, dopplerEffect, soundIntensity
 * - EM Waves & Real-World Applications (7): emWaveSpectrum, microwaveBench, ultrasoundAScan,
 *   ultrasoundBScan, soundRefraction, activeNoiseCancel, seismicWaves
 *
 * Locales:
 * - en: English (HKDSE / A-Level / IB Physics)
 * - zh-Hant: 繁體中文（HKDSE／台灣高中物理標準術語）
 * - zh-Hans: 简体中文（高中物理标准术语）
 */

export const NUMERICAL_CHALLENGES = {
  // ═══════════════════════════════════════════════════════════════════════
  // GROUP 1: WAVE FUNDAMENTALS & SUPERPOSITION (4 experiments)
  // ═══════════════════════════════════════════════════════════════════════

  transverseLongitudinal: [
    {
      answer: 2.0,
      tolerance: 0.05,
      unit: 'm/s',
      prompt: {
        en: 'A transverse wave of frequency f = 2.50 Hz travels along a long slinky spring. The distance from the 1st crest to the 5th consecutive crest is 3.20 m. Calculate the wave speed v.',
        'zh-Hant': '一列頻率 f = 2.50 Hz 的橫波沿長彈簧傳播。由第 1 個波峰至第 5 個連續波峰之間的距離為 3.20 m。求此波的波速 v。',
        'zh-Hans': '一列频率 f = 2.50 Hz 的横波沿长弹簧传播。从第 1 个波峰到第 5 个连续波峰之间的距离为 3.20 m。求该波的波速 v。',
      },
      hint: {
        en: '5 consecutive crests span 4 complete wavelengths (4λ = 3.20 m). Find λ first, then apply v = fλ.',
        'zh-Hant': '5 個連續波峰之間共有 4 個完整波長（4λ = 3.20 m）。先求波長 λ，再代入波動方程 v = fλ。',
        'zh-Hans': '5 个连续波峰之间共有 4 个完整波长（4λ = 3.20 m）。先求波长 λ，再代入波动方程 v = fλ。',
      },
      solution: {
        en: '4λ = 3.20 m → λ = 3.20 / 4 = 0.80 m. Then v = fλ = 2.50 × 0.80 = 2.0 m/s.',
        'zh-Hant': '4λ = 3.20 m → λ = 3.20 / 4 = 0.80 m。因此 v = fλ = 2.50 × 0.80 = 2.0 m/s。',
        'zh-Hans': '4λ = 3.20 m → λ = 3.20 / 4 = 0.80 m。因此 v = fλ = 2.50 × 0.80 = 2.0 m/s。',
      },
    },
    {
      answer: 8.0,
      tolerance: 0.1,
      unit: 'Hz',
      prompt: {
        en: 'A longitudinal wave travels along a spring at speed v = 4.80 m/s. The distance between the centre of a compression and the centre of the adjacent rarefaction is 0.30 m. Calculate the frequency f of the wave.',
        'zh-Hant': '一列縱波以波速 v = 4.80 m/s 沿彈簧傳播，相鄰密部中心與疏部中心之間的距離為 0.30 m。求該縱波的頻率 f。',
        'zh-Hans': '一列纵波以波速 v = 4.80 m/s 沿弹簧传播，相邻密部中心与疏部中心之间的距离为 0.30 m。求该纵波的频率 f。',
      },
      hint: {
        en: 'The distance from a compression centre to the adjacent rarefaction centre is half a wavelength (λ / 2). Then use f = v / λ.',
        'zh-Hant': '相鄰密部中心至疏部中心的距離為半個波長（λ / 2），求出 λ 後代入 f = v / λ。',
        'zh-Hans': '相邻密部中心到疏部中心的距离为半个波长（λ / 2），求出 λ 后代入 f = v / λ。',
      },
      solution: {
        en: 'λ / 2 = 0.30 m → λ = 0.60 m. Then f = v / λ = 4.80 / 0.60 = 8.0 Hz.',
        'zh-Hant': 'λ / 2 = 0.30 m → λ = 0.60 m。因此 f = v / λ = 4.80 / 0.60 = 8.0 Hz。',
        'zh-Hans': 'λ / 2 = 0.30 m → λ = 0.60 m。因此 f = v / λ = 4.80 / 0.60 = 8.0 Hz。',
      },
    },
  ],

  waveGraphs: [
    {
      answer: 135,
      tolerance: 1,
      unit: '°',
      prompt: {
        en: 'A sinusoidal progressive wave of wavelength λ = 2.40 m travels along the +x direction. Calculate the phase difference Δφ (in degrees) between two particles located at x₁ = 0.50 m and x₂ = 1.40 m.',
        'zh-Hant': '一列波長 λ = 2.40 m 的正弦行進波沿 +x 方向傳播。求位於 x₁ = 0.50 m 與 x₂ = 1.40 m 的兩個質點之間的相位差 Δφ（以度為單位）。',
        'zh-Hans': '一列波长 λ = 2.40 m 的正弦行波沿 +x 方向传播。求位于 x₁ = 0.50 m 与 x₂ = 1.40 m 的两个质点之间的相位差 Δφ（以度为单位）。',
      },
      hint: {
        en: 'Phase difference in degrees is Δφ = (Δx / λ) × 360°, where Δx = |x₂ − x₁|.',
        'zh-Hant': '相位差（以度計）為 Δφ = (Δx / λ) × 360°，其中 Δx = |x₂ − x₁|。',
        'zh-Hans': '相位差（以度计）为 Δφ = (Δx / λ) × 360°，其中 Δx = |x₂ − x₁|。',
      },
      solution: {
        en: 'Δx = 1.40 − 0.50 = 0.90 m. Δφ = (0.90 / 2.40) × 360° = 0.375 × 360° = 135°.',
        'zh-Hant': 'Δx = 1.40 − 0.50 = 0.90 m。Δφ = (0.90 / 2.40) × 360° = 0.375 × 360° = 135°。',
        'zh-Hans': 'Δx = 1.40 − 0.50 = 0.90 m。Δφ = (0.90 / 2.40) × 360° = 0.375 × 360° = 135°。',
      },
    },
    {
      answer: 120,
      tolerance: 0.5,
      unit: 'cm',
      prompt: {
        en: 'From its displacement–time (y–t) graph, a particle in a transverse wave oscillates with amplitude A = 5.0 cm and frequency f = 4.0 Hz. Calculate the total vertical distance travelled by the particle in t = 1.50 s.',
        'zh-Hant': '從某橫波質點的位移—時間（y–t）圖線得知，其振幅為 A = 5.0 cm、頻率為 f = 4.0 Hz。求該質點在 t = 1.50 s 內所走過的總垂直路程。',
        'zh-Hans': '从某横波质点的位移—时间（y–t）图像得知，其振幅为 A = 5.0 cm、频率为 f = 4.0 Hz。求该质点在 t = 1.50 s 内运动的总垂直路程。',
      },
      hint: {
        en: 'In one complete cycle (period T = 1 / f), a particle travels a total distance of 4A. Find the number of complete cycles N = f t.',
        'zh-Hant': '每完成 1 個完整週期，質點移動的總路程為 4A。先求週期數 N = f t，再乘以 4A。',
        'zh-Hans': '每完成 1 个完整周期，质点运动的总路程为 4A。先求周期数 N = f t，再乘以 4A。',
      },
      solution: {
        en: 'Number of complete cycles N = f t = 4.0 × 1.50 = 6. Distance per cycle = 4A = 4 × 5.0 = 20.0 cm. Total distance = 6 × 20.0 = 120 cm.',
        'zh-Hant': '完整週期數 N = f t = 4.0 × 1.50 = 6。每個週期的路程 = 4A = 4 × 5.0 = 20.0 cm。總路程 = 6 × 20.0 = 120 cm。',
        'zh-Hans': '完整周期数 N = f t = 4.0 × 1.50 = 6。每个周期的路程 = 4A = 4 × 5.0 = 20.0 cm。总路程 = 6 × 20.0 = 120 cm。',
      },
    },
  ],

  waveSpeedString: [
    {
      answer: 80.0,
      tolerance: 0.5,
      unit: 'm/s',
      prompt: {
        en: 'A taut guitar string of length L = 0.80 m and total mass m = 8.0 g is stretched under a tension T = 64.0 N. Calculate the speed v of transverse waves along the string.',
        'zh-Hant': '一條長度 L = 0.80 m、總質量 m = 8.0 g 的結他弦處於 T = 64.0 N 的張力下。求橫波沿該弦傳播的波速 v。',
        'zh-Hans': '一条长度 L = 0.80 m、总质量 m = 8.0 g 的吉他弦处于 T = 64.0 N 的张力下。求横波沿该弦传播的波速 v。',
      },
      hint: {
        en: 'Convert mass to kg to find linear mass density μ = m / L, then apply v = √(T / μ).',
        'zh-Hant': '先將質量換算為 kg 以求線質量密度 μ = m / L，再代入弦波波速公式 v = √(T / μ)。',
        'zh-Hans': '先将质量换算为 kg 以求线密度 μ = m / L，再代入弦波波速公式 v = √(T / μ)。',
      },
      solution: {
        en: 'μ = m / L = 0.0080 / 0.80 = 0.010 kg/m. v = √(T / μ) = √(64.0 / 0.010) = √6400 = 80.0 m/s.',
        'zh-Hant': 'μ = m / L = 0.0080 / 0.80 = 0.010 kg/m。v = √(T / μ) = √(64.0 / 0.010) = √6400 = 80.0 m/s。',
        'zh-Hans': 'μ = m / L = 0.0080 / 0.80 = 0.010 kg/m。v = √(T / μ) = √(64.0 / 0.010) = √6400 = 80.0 m/s。',
      },
    },
    {
      answer: 0.60,
      tolerance: 0.02,
      unit: 'm',
      prompt: {
        en: 'A light string (linear density μ₁ = 0.0040 kg/m) is joined end-to-end to a heavier string (μ₂ = 0.0160 kg/m) under the same tension T. A continuous wave of wavelength λ₁ = 1.20 m travels from the light string into the heavy string. Calculate the wavelength λ₂ in the heavy string.',
        'zh-Hant': '一條輕繩（線密度 μ₁ = 0.0040 kg/m）與一條較重的繩（μ₂ = 0.0160 kg/m）相接並承受相同張力 T。一列波長 λ₁ = 1.20 m 的連續波由輕繩傳入重繩。求重繩內的波長 λ₂。',
        'zh-Hans': '一条轻绳（线密度 μ₁ = 0.0040 kg/m）与一条较重的绳（μ₂ = 0.0160 kg/m）相连并承受相同张力 T。一列波长 λ₁ = 1.20 m 的连续波由轻绳传入重绳。求重绳内的波长 λ₂。',
      },
      hint: {
        en: 'Both frequency f and tension T stay unchanged across the junction, so λ = v / f ∝ 1 / √μ, giving λ₂ / λ₁ = √(μ₁ / μ₂).',
        'zh-Hant': '波跨過介面時頻率 f 與張力 T 皆保持不變，故 λ = v / f ∝ 1 / √μ，即 λ₂ / λ₁ = √(μ₁ / μ₂)。',
        'zh-Hans': '波跨过界面时频率 f 与张力 T 均保持不变，故 λ = v / f ∝ 1 / √μ，即 λ₂ / λ₁ = √(μ₁ / μ₂)。',
      },
      solution: {
        en: 'λ₂ = λ₁ √(μ₁ / μ₂) = 1.20 × √(0.0040 / 0.0160) = 1.20 × √0.25 = 1.20 × 0.50 = 0.60 m.',
        'zh-Hant': 'λ₂ = λ₁ √(μ₁ / μ₂) = 1.20 × √(0.0040 / 0.0160) = 1.20 × 0.50 = 0.60 m。',
        'zh-Hans': 'λ₂ = λ₁ √(μ₁ / μ₂) = 1.20 × √(0.0040 / 0.0160) = 1.20 × 0.50 = 0.60 m。',
      },
    },
  ],

  pulseSuperposition: [
    {
      answer: 2.3,
      tolerance: 0.05,
      unit: 'cm',
      prompt: {
        en: 'Two symmetrical pulses travel toward each other along a stretched rope at v = 3.0 m/s each. At t = 0, pulse A (peak amplitude +5.5 cm) is centred at x = 2.0 m and pulse B (peak amplitude −3.2 cm) is centred at x = 8.0 m. Calculate the resultant displacement y at x = 5.0 m at t = 1.0 s.',
        'zh-Hant': '兩個對稱脈衝沿拉緊的繩子各自以 v = 3.0 m/s 相向傳播。在 t = 0 時，脈衝 A（峰值振幅 +5.5 cm）中心位於 x = 2.0 m，脈衝 B（峰值振幅 −3.2 cm）中心位於 x = 8.0 m。求在 t = 1.0 s 時 x = 5.0 m 處的合位移 y。',
        'zh-Hans': '两个对称脉冲沿拉紧的绳子各自以 v = 3.0 m/s 相向传播。在 t = 0 时，脉冲 A（峰值振幅 +5.5 cm）中心位于 x = 2.0 m，脉冲 B（峰值振幅 −3.2 cm）中心位于 x = 8.0 m。求在 t = 1.0 s 时 x = 5.0 m 处的合位移 y。',
      },
      hint: {
        en: 'Find the centre of each pulse after 1.0 s (Δx = v t = 3.0 m), then sum their displacements algebraically using the principle of superposition.',
        'zh-Hant': '先計算經過 1.0 s 後兩脈衝中心的位置（Δx = v t = 3.0 m），再以疊加原理作代數相加。',
        'zh-Hans': '先计算经过 1.0 s 后两脉冲中心的位置（Δx = v t = 3.0 m），再用叠加原理做代数相加。',
      },
      solution: {
        en: 'At t = 1.0 s, pulse A moves to 2.0 + 3.0 = 5.0 m and pulse B moves to 8.0 − 3.0 = 5.0 m. Both peaks coincide at x = 5.0 m: y = +5.5 + (−3.2) = 2.3 cm.',
        'zh-Hant': '在 t = 1.0 s 時，脈衝 A 移至 2.0 + 3.0 = 5.0 m，脈衝 B 移至 8.0 − 3.0 = 5.0 m，兩峰正好於 x = 5.0 m 重合：y = +5.5 + (−3.2) = 2.3 cm。',
        'zh-Hans': '在 t = 1.0 s 时，脉冲 A 移至 2.0 + 3.0 = 5.0 m，脉冲 B 移至 8.0 − 3.0 = 5.0 m，两峰正好在 x = 5.0 m 重合：y = +5.5 + (−3.2) = 2.3 cm。',
      },
    },
    {
      answer: 2.25,
      tolerance: 0.03,
      unit: 's',
      prompt: {
        en: 'On a 10.0 m string (x = 0 to x = 10.0 m) with a fixed end at x = 10.0 m, two identical upward pulses (+4.0 cm) travel rightward at v = 4.0 m/s. At t = 0, pulse 1 is at x = 2.0 m and pulse 2 is at x = 0. Calculate the time t when the reflected (inverted) pulse 1 completely cancels the incoming pulse 2.',
        'zh-Hant': '一條長 10.0 m 的繩子（x = 0 至 x = 10.0 m）於 x = 10.0 m 處固定。兩個相同的向上脈衝（+4.0 cm）皆以 v = 4.0 m/s 向右傳播；在 t = 0 時，脈衝 1 位於 x = 2.0 m，脈衝 2 位於 x = 0。求經固定端倒相反射後的脈衝 1 與向右前進的脈衝 2 完全抵消的時刻 t。',
        'zh-Hans': '一条长 10.0 m 的绳子（x = 0 到 x = 10.0 m）在 x = 10.0 m 处固定。两个相同的向上脉冲（+4.0 cm）均以 v = 4.0 m/s 向右传播；在 t = 0 时，脉冲 1 位于 x = 2.0 m，脉冲 2 位于 x = 0。求经固定端反相反射后的脉冲 1 与向右前进的脉冲 2 完全抵消的时刻 t。',
      },
      hint: {
        en: 'Pulse 1 reaches the fixed wall at t = (10.0 − 2.0) / 4.0 = 2.0 s and then reflects leftward (inverted) along x₁(t) = 10.0 − 4.0(t − 2.0). Set x₁(t) = x₂(t) = 4.0 t.',
        'zh-Hant': '脈衝 1 於 t = (10.0 − 2.0) / 4.0 = 2.0 s 到達固定端並倒相向左反射，位置為 x₁(t) = 10.0 − 4.0(t − 2.0)；令 x₁(t) = x₂(t) = 4.0 t 求解 t。',
        'zh-Hans': '脉冲 1 在 t = (10.0 − 2.0) / 4.0 = 2.0 s 到达固定端并反相向左反射，位置为 x₁(t) = 10.0 − 4.0(t − 2.0)；令 x₁(t) = x₂(t) = 4.0 t 求解 t。',
      },
      solution: {
        en: 'After reflection at t = 2.0 s, x₁(t) = 10.0 − 4.0(t − 2.0) = 18.0 − 4.0 t (inverted to −4.0 cm), while x₂(t) = 4.0 t (+4.0 cm). Setting 18.0 − 4.0 t = 4.0 t gives 8.0 t = 18.0 → t = 2.25 s (meeting at x = 9.0 m).',
        'zh-Hant': '於 t = 2.0 s 固定端反射後，脈衝 1 倒相為 −4.0 cm，位置 x₁(t) = 18.0 − 4.0 t；脈衝 2 位置 x₂(t) = 4.0 t（+4.0 cm）。令 18.0 − 4.0 t = 4.0 t → 8.0 t = 18.0 → t = 2.25 s（於 x = 9.0 m 完全相消）。',
        'zh-Hans': '在 t = 2.0 s 固定端反射后，脉冲 1 反相为 −4.0 cm，位置 x₁(t) = 18.0 − 4.0 t；脉冲 2 位置 x₂(t) = 4.0 t（+4.0 cm）。令 18.0 − 4.0 t = 4.0 t → 8.0 t = 18.0 → t = 2.25 s（在 x = 9.0 m 完全相消）。',
      },
    },
  ],

  // ═══════════════════════════════════════════════════════════════════════
  // GROUP 2: 2D WAVEFRONTS & STANDING WAVES (6 experiments)
  // ═══════════════════════════════════════════════════════════════════════

  rippleTankWavefronts: [
    {
      answer: 3.0,
      tolerance: 0.05,
      unit: 'cm',
      prompt: {
        en: 'Straight water waves of wavelength λ₁ = 4.5 cm and speed v₁ = 36.0 cm/s travel in the deep region of a ripple tank and enter a shallow region where the wave speed drops to v₂ = 24.0 cm/s. Calculate the wavelength λ₂ in the shallow region.',
        'zh-Hant': '水波槽深水區的直線水波波長為 λ₁ = 4.5 cm、波速為 v₁ = 36.0 cm/s。當水波進入波速降至 v₂ = 24.0 cm/s 的淺水區時，求淺水區內的波長 λ₂。',
        'zh-Hans': '水波槽深水区的平面水波波长为 λ₁ = 4.5 cm、波速为 v₁ = 36.0 cm/s。当水波进入波速降至 v₂ = 24.0 cm/s 的浅水区时，求浅水区内的波长 λ₂。',
      },
      hint: {
        en: 'The wave frequency f remains constant across the boundary, so v₁ / λ₁ = v₂ / λ₂.',
        'zh-Hant': '水波跨過深淺水介面時頻率 f 不變，因此 v₁ / λ₁ = v₂ / λ₂。',
        'zh-Hans': '水波跨过深浅水界面时频率 f 不变，因此 v₁ / λ₁ = v₂ / λ₂。',
      },
      solution: {
        en: 'f = v₁ / λ₁ = 36.0 / 4.5 = 8.0 Hz. In the shallow region, λ₂ = v₂ / f = 24.0 / 8.0 = 3.0 cm.',
        'zh-Hant': 'f = v₁ / λ₁ = 36.0 / 4.5 = 8.0 Hz。於淺水區，λ₂ = v₂ / f = 24.0 / 8.0 = 3.0 cm。',
        'zh-Hans': 'f = v₁ / λ₁ = 36.0 / 4.5 = 8.0 Hz。在浅水区，λ₂ = v₂ / f = 24.0 / 8.0 = 3.0 cm。',
      },
    },
    {
      answer: 26.5,
      tolerance: 0.3,
      unit: '°',
      prompt: {
        en: 'Plane water waves in deep water (λ₁ = 3.6 cm) strike a straight boundary into shallow water (λ₂ = 2.4 cm) with the wavefronts making an angle θ₁ = 42.0° to the boundary. Calculate the angle θ₂ that the refracted wavefronts make with the boundary in shallow water.',
        'zh-Hant': '深水區（λ₁ = 3.6 cm）的平面水波斜向射入淺水區（λ₂ = 2.4 cm），深水波前與直介面夾角為 θ₁ = 42.0°。求淺水區折射波前與介面的夾角 θ₂。',
        'zh-Hans': '深水区（λ₁ = 3.6 cm）的平面水波斜向射入浅水区（λ₂ = 2.4 cm），深水波前与直界面夹角为 θ₁ = 42.0°。求浅水区折射波前与界面的夹角 θ₂。',
      },
      hint: {
        en: 'The angle between wavefronts and the boundary equals the angle of incidence/refraction. Apply Snell’s law: sin θ₁ / sin θ₂ = λ₁ / λ₂.',
        'zh-Hant': '波前與介面的夾角等於波線與法線的夾角，套用斯涅爾定律：sin θ₁ / sin θ₂ = λ₁ / λ₂。',
        'zh-Hans': '波前与界面的夹角等于波线与法线的夹角，运用斯涅耳定律：sin θ₁ / sin θ₂ = λ₁ / λ₂。',
      },
      solution: {
        en: 'sin θ₂ = (λ₂ / λ₁) sin θ₁ = (2.4 / 3.6) × sin 42.0° = (2 / 3) × 0.6691 = 0.4461 → θ₂ = arcsin(0.4461) ≈ 26.5°.',
        'zh-Hant': 'sin θ₂ = (λ₂ / λ₁) sin θ₁ = (2.4 / 3.6) × sin 42.0° = (2 / 3) × 0.6691 = 0.4461 → θ₂ = arcsin(0.4461) ≈ 26.5°。',
        'zh-Hans': 'sin θ₂ = (λ₂ / λ₁) sin θ₁ = (2.4 / 3.6) × sin 42.0° = (2 / 3) × 0.6691 = 0.4461 → θ₂ = arcsin(0.4461) ≈ 26.5°。',
      },
    },
  ],

  rippleDiffraction: [
    {
      answer: 2.5,
      tolerance: 0.05,
      unit: 'cm',
      prompt: {
        en: 'A straight dipper vibrates at f = 12.0 Hz in a ripple tank where water waves travel at v = 30.0 cm/s. To demonstrate pronounced semicircular diffraction through a barrier gap, the gap width a is set equal to one wavelength (a = λ). Calculate the required gap width a.',
        'zh-Hant': '水波槽中的直線起波器以 f = 12.0 Hz 振動，水波波速為 v = 30.0 cm/s。為了讓水波穿過障礙縫隙時呈現顯著的半圓形繞射，將縫寬 a 設為一個波長（a = λ）。求所需的縫寬 a。',
        'zh-Hans': '水波槽中的直线振子以 f = 12.0 Hz 振动，水波波速为 v = 30.0 cm/s。为了让水波穿过障碍狭缝时呈现显著的半圆形衍射，将缝宽 a 设为一个波长（a = λ）。求所需的缝宽 a。',
      },
      hint: {
        en: 'Use λ = v / f to find the water wavelength, then set a = λ.',
        'zh-Hant': '先由 λ = v / f 求出水波波長，再令 a = λ。',
        'zh-Hans': '先由 λ = v / f 求出水波波长，再令 a = λ。',
      },
      solution: {
        en: 'λ = v / f = 30.0 / 12.0 = 2.50 cm. Therefore, the gap width is a = λ = 2.5 cm.',
        'zh-Hant': 'λ = v / f = 30.0 / 12.0 = 2.50 cm，因此所需縫寬為 a = λ = 2.5 cm。',
        'zh-Hans': 'λ = v / f = 30.0 / 12.0 = 2.50 cm，因此所需缝宽为 a = λ = 2.5 cm。',
      },
    },
    {
      answer: 23.6,
      tolerance: 0.3,
      unit: '°',
      prompt: {
        en: 'Plane water waves of wavelength λ = 2.0 cm pass normally through a barrier opening of width a = 5.0 cm. Using the first diffraction minimum condition a sin θ = λ, calculate the half-angle θ of the central diffracted beam.',
        'zh-Hant': '波長 λ = 2.0 cm 的平面水波垂直射向寬度 a = 5.0 cm 的障礙物缺口。運用第一繞射極小條件 a sin θ = λ，求中央繞射波束的半擴散角 θ。',
        'zh-Hans': '波长 λ = 2.0 cm 的平面水波垂直射向宽度 a = 5.0 cm 的障碍物缺口。运用第一衍射极小条件 a sin θ = λ，求中央衍射波束的半张角 θ。',
      },
      hint: {
        en: 'Rearrange a sin θ = λ to sin θ = λ / a, then take the inverse sine.',
        'zh-Hant': '由 a sin θ = λ 得 sin θ = λ / a，再取反正弦求 θ。',
        'zh-Hans': '由 a sin θ = λ 得 sin θ = λ / a，再取反正弦求 θ。',
      },
      solution: {
        en: 'sin θ = λ / a = 2.0 / 5.0 = 0.400 → θ = arcsin(0.400) ≈ 23.6°.',
        'zh-Hant': 'sin θ = λ / a = 2.0 / 5.0 = 0.400 → θ = arcsin(0.400) ≈ 23.6°。',
        'zh-Hans': 'sin θ = λ / a = 2.0 / 5.0 = 0.400 → θ = arcsin(0.400) ≈ 23.6°。',
      },
    },
  ],

  rippleInterference: [
    {
      answer: 3.6,
      tolerance: 0.05,
      unit: 'cm',
      prompt: {
        en: 'Two coherent in-phase dippers S₁ and S₂ generate circular waves in a ripple tank. A point P lies on the 2nd nodal line (destructive interference with path difference Δr = 1.5λ), at distances S₁P = 18.0 cm and S₂P = 23.4 cm. Calculate the wavelength λ of the water waves.',
        'zh-Hant': '兩個同相相干點源 S₁ 與 S₂ 在水波槽中產生圓形波。點 P 位於第 2 條波節線上（破壞性干涉，波程差 Δr = 1.5λ），且 S₁P = 18.0 cm、S₂P = 23.4 cm。求水波的波長 λ。',
        'zh-Hans': '两个同相相干点波源 S₁ 与 S₂ 在水波槽中产生圆形波。点 P 位于第 2 条节线上（相消干涉，波程差 Δr = 1.5λ），且 S₁P = 18.0 cm、S₂P = 23.4 cm。求水波的波长 λ。',
      },
      hint: {
        en: 'Compute the path difference Δr = |S₂P − S₁P|, then equate it to 1.5λ.',
        'zh-Hant': '先計算波程差 Δr = |S₂P − S₁P|，再令其等於 1.5λ 求解 λ。',
        'zh-Hans': '先计算波程差 Δr = |S₂P − S₁P|，再令其等于 1.5λ 求解 λ。',
      },
      solution: {
        en: 'Δr = 23.4 − 18.0 = 5.4 cm. Since Δr = 1.5λ, λ = 5.4 / 1.5 = 3.6 cm.',
        'zh-Hant': 'Δr = 23.4 − 18.0 = 5.4 cm。由 Δr = 1.5λ 得 λ = 5.4 / 1.5 = 3.6 cm。',
        'zh-Hans': 'Δr = 23.4 − 18.0 = 5.4 cm。由 Δr = 1.5λ 得 λ = 5.4 / 1.5 = 3.6 cm。',
      },
    },
    {
      answer: 7,
      tolerance: 0,
      unit: '',
      prompt: {
        en: 'Two coherent in-phase dippers in a ripple tank are separated by d = 11.0 cm and emit water waves of wavelength λ = 3.0 cm. Calculate the total number of antinodal lines (constructive interference maxima) formed in the tank.',
        'zh-Hant': '水波槽中兩個同相相干點源相距 d = 11.0 cm，發出的水波波長為 λ = 3.0 cm。求水波槽內總共形成的波腹線（建設性干涉極大線）數目。',
        'zh-Hans': '水波槽中两个同相相干点波源相距 d = 11.0 cm，发出的水波波长为 λ = 3.0 cm。求水波槽内总共形成的腹线（相长干涉极大线）数目。',
      },
      hint: {
        en: 'Antinodal lines satisfy |S₂P − S₁P| = mλ < d, so the highest order is m_max = ⌊d / λ⌋. Include m = 0 and ±1, …, ±m_max (total = 2 m_max + 1).',
        'zh-Hant': '波腹線滿足 |S₂P − S₁P| = mλ < d，最高級數 m_max = ⌊d / λ⌋。包含中央 m = 0 及兩側 ±1…±m_max，總數為 2 m_max + 1。',
        'zh-Hans': '腹线满足 |S₂P − S₁P| = mλ < d，最高级数 m_max = ⌊d / λ⌋。包含中央 m = 0 及两侧 ±1…±m_max，总数为 2 m_max + 1。',
      },
      solution: {
        en: 'm_max = ⌊11.0 / 3.0⌋ = ⌊3.67⌋ = 3. Orders m = 0, ±1, ±2, ±3 give 2(3) + 1 = 7 antinodal lines.',
        'zh-Hant': 'm_max = ⌊11.0 / 3.0⌋ = ⌊3.67⌋ = 3。各級 m = 0, ±1, ±2, ±3 共得 2(3) + 1 = 7 條波腹線。',
        'zh-Hans': 'm_max = ⌊11.0 / 3.0⌋ = ⌊3.67⌋ = 3。各级 m = 0, ±1, ±2, ±3 共得 2(3) + 1 = 7 条腹线。',
      },
    },
  ],

  standingString: [
    {
      answer: 120,
      tolerance: 0.5,
      unit: 'Hz',
      prompt: {
        en: 'A taut string of length L = 1.20 m fixed at both ends carries transverse waves at speed v = 96.0 m/s. Calculate the frequency f₃ of its 3rd harmonic stationary wave (3 antinodal loops).',
        'zh-Hant': '一條長 L = 1.20 m、兩端固定的拉緊弦線，其上橫波的波速為 v = 96.0 m/s。求該弦第 3 諧波駐波（具 3 個波腹）的頻率 f₃。',
        'zh-Hans': '一条长 L = 1.20 m、两端固定的拉紧弦线，其上横波的波速为 v = 96.0 m/s。求该弦第 3 谐波驻波（具 3 个波腹）的频率 f₃。',
      },
      hint: {
        en: 'For a string fixed at both ends, the nth harmonic frequency is f_n = n v / (2L).',
        'zh-Hant': '兩端固定弦線的第 n 諧波頻率為 f_n = n v / (2L)。',
        'zh-Hans': '两端固定弦线的第 n 谐波频率为 f_n = n v / (2L)。',
      },
      solution: {
        en: 'f₃ = (3 × 96.0) / (2 × 1.20) = 288 / 2.40 = 120 Hz.',
        'zh-Hant': 'f₃ = (3 × 96.0) / (2 × 1.20) = 288 / 2.40 = 120 Hz。',
        'zh-Hans': 'f₃ = (3 × 96.0) / (2 × 1.20) = 288 / 2.40 = 120 Hz。',
      },
    },
    {
      answer: 8.0,
      tolerance: 0.08,
      unit: 'N',
      prompt: {
        en: 'In Melde’s stationary-wave experiment, a vibrator of fixed frequency excites n₁ = 4 loops on a string when the tension is T₁ = 4.50 N. Calculate the tension T₂ needed to form n₂ = 3 loops on the same string at the same frequency.',
        'zh-Hant': '在梅爾德駐波實驗中，固定頻率的振動器在張力 T₁ = 4.50 N 時於弦上激發出 n₁ = 4 個波腹環。若頻率與弦長不變，求形成 n₂ = 3 個波腹環所需的張力 T₂。',
        'zh-Hans': '在梅尔德驻波实验中，固定频率的振动器在张力 T₁ = 4.50 N 时在弦上激发出 n₁ = 4 个波腹。若频率与弦长不变，求形成 n₂ = 3 个波腹所需的张力 T₂。',
      },
      hint: {
        en: 'Since f = (n / 2L) √(T / μ) is constant, n √T is constant: T₂ = T₁ (n₁ / n₂)².',
        'zh-Hant': '由於 f = (n / 2L) √(T / μ) 維持不變，故 n √T 為常數，即 T₂ = T₁ (n₁ / n₂)²。',
        'zh-Hans': '由于 f = (n / 2L) √(T / μ) 保持不变，故 n √T 为常数，即 T₂ = T₁ (n₁ / n₂)²。',
      },
      solution: {
        en: 'T₂ = T₁ (n₁ / n₂)² = 4.50 × (4 / 3)² = 4.50 × (16 / 9) = 8.0 N.',
        'zh-Hant': 'T₂ = T₁ (n₁ / n₂)² = 4.50 × (4 / 3)² = 4.50 × (16 / 9) = 8.0 N。',
        'zh-Hans': 'T₂ = T₁ (n₁ / n₂)² = 4.50 × (4 / 3)² = 4.50 × (16 / 9) = 8.0 N。',
      },
    },
  ],

  airColumns: [
    {
      answer: 600,
      tolerance: 2,
      unit: 'Hz',
      prompt: {
        en: 'An air column closed at one end has effective length L = 0.425 m (neglect end correction) and speed of sound v = 340 m/s. Calculate the frequency f₃ of its first overtone (3rd harmonic).',
        'zh-Hant': '一支一端封閉的空氣柱有效長度為 L = 0.425 m（忽略管口末端修正），空氣中聲速為 v = 340 m/s。求其第一泛音（第 3 諧波）的頻率 f₃。',
        'zh-Hans': '一支一端封闭的空气柱有效长度为 L = 0.425 m（忽略管口末端修正），空气中声速为 v = 340 m/s。求其第一泛音（第 3 谐波）的频率 f₃。',
      },
      hint: {
        en: 'A closed-end pipe resonates only at odd harmonics: f₁ = v / (4L), and the first overtone is f₃ = 3 f₁.',
        'zh-Hant': '閉管只支援奇數諧波：基頻 f₁ = v / (4L)，第一泛音為第 3 諧波 f₃ = 3 f₁。',
        'zh-Hans': '闭管只支持奇数谐波：基频 f₁ = v / (4L)，第一泛音为第 3 谐波 f₃ = 3 f₁。',
      },
      solution: {
        en: 'f₁ = v / (4L) = 340 / (4 × 0.425) = 340 / 1.70 = 200 Hz. First overtone: f₃ = 3 f₁ = 3 × 200 = 600 Hz.',
        'zh-Hant': 'f₁ = v / (4L) = 340 / (4 × 0.425) = 200 Hz。第一泛音為 f₃ = 3 f₁ = 3 × 200 = 600 Hz。',
        'zh-Hans': 'f₁ = v / (4L) = 340 / (4 × 0.425) = 200 Hz。第一泛音为 f₃ = 3 f₁ = 3 × 200 = 600 Hz。',
      },
    },
    {
      answer: 340,
      tolerance: 1.5,
      unit: 'm/s',
      prompt: {
        en: 'A 512 Hz tuning fork is held above a water-filled resonance tube (closed at the water surface). The 1st resonance occurs at air-column length L₁ = 15.8 cm and the 2nd resonance at L₂ = 49.0 cm. Calculate the speed of sound v in air.',
        'zh-Hant': '把一支 512 Hz 的音叉置於注水共振管（水面為封閉端）管口上方。第 1 次共振出現於空氣柱長 L₁ = 15.8 cm，第 2 次共振出現於 L₂ = 49.0 cm。求空氣中的聲速 v。',
        'zh-Hans': '将一支 512 Hz 的音叉置于注水共振管（水面为封闭端）管口上方。第 1 次共振出现在空气柱长 L₁ = 15.8 cm，第 2 次共振出现在 L₂ = 49.0 cm。求空气中的声速 v。',
      },
      hint: {
        en: 'Subtracting consecutive resonant lengths eliminates end correction: L₂ − L₁ = λ / 2. Convert to metres and compute v = fλ.',
        'zh-Hant': '兩相鄰共振長度相減可消去管口末端修正：L₂ − L₁ = λ / 2。換算為米後代入 v = fλ。',
        'zh-Hans': '两相邻共振长度相减可消去管口末端修正：L₂ − L₁ = λ / 2。换算为米后代入 v = fλ。',
      },
      solution: {
        en: 'λ / 2 = L₂ − L₁ = 49.0 − 15.8 = 33.2 cm = 0.332 m → λ = 0.664 m. Then v = fλ = 512 × 0.664 = 339.97 ≈ 340 m/s.',
        'zh-Hant': 'λ / 2 = L₂ − L₁ = 49.0 − 15.8 = 33.2 cm = 0.332 m → λ = 0.664 m。因此 v = fλ = 512 × 0.664 = 339.97 ≈ 340 m/s。',
        'zh-Hans': 'λ / 2 = L₂ − L₁ = 49.0 − 15.8 = 33.2 cm = 0.332 m → λ = 0.664 m。因此 v = fλ = 512 × 0.664 = 339.97 ≈ 340 m/s。',
      },
    },
  ],

  musicalHarmonics: [
    {
      answer: 1.20,
      tolerance: 0.02,
      unit: 'm',
      prompt: {
        en: 'Two consecutive resonant frequencies of an open organ pipe (open at both ends) are measured to be 420 Hz and 560 Hz. Taking the speed of sound as v = 336 m/s, calculate the effective length L of the pipe.',
        'zh-Hant': '測得一支兩端開口管風琴管的兩個相鄰共振頻率為 420 Hz 與 560 Hz。取聲速 v = 336 m/s，求此開管的有效長度 L。',
        'zh-Hans': '测得一支两端开口管风琴管的两个相邻共振频率为 420 Hz 与 560 Hz。取声速 v = 336 m/s，求该开管的有效长度 L。',
      },
      hint: {
        en: 'For an open pipe, all integer harmonics exist, so consecutive harmonics differ by the fundamental frequency: f₁ = f_{n+1} − f_n. Then use f₁ = v / (2L).',
        'zh-Hant': '開管存在所有整數次諧波，故相鄰諧波之差即為基頻 f₁ = f_{n+1} − f_n；再以 f₁ = v / (2L) 求解 L。',
        'zh-Hans': '开管存在所有整数次谐波，故相邻谐波之差即为基频 f₁ = f_{n+1} − f_n；再用 f₁ = v / (2L) 求解 L。',
      },
      solution: {
        en: 'f₁ = 560 − 420 = 140 Hz (these are the 3rd and 4th harmonics). L = v / (2 f₁) = 336 / (2 × 140) = 336 / 280 = 1.20 m.',
        'zh-Hant': 'f₁ = 560 − 420 = 140 Hz（分別為第 3 與第 4 諧波）。L = v / (2 f₁) = 336 / (2 × 140) = 1.20 m。',
        'zh-Hans': 'f₁ = 560 − 420 = 140 Hz（分别为第 3 与第 4 谐波）。L = v / (2 f₁) = 336 / (2 × 140) = 1.20 m。',
      },
    },
    {
      answer: 20.0,
      tolerance: 0.2,
      unit: '%',
      prompt: {
        en: 'A clarinet-like timbre is synthesized by combining a fundamental (f₁ = 220 Hz, relative amplitude A₁ = 1.00) with its 3rd harmonic (f₃ = 660 Hz, relative amplitude A₃ = 0.50). Since acoustic power scales with A², calculate the percentage of total power carried by the 3rd harmonic.',
        'zh-Hant': '一個類單簧管音色由基頻（f₁ = 220 Hz，相對振幅 A₁ = 1.00）與第 3 諧波（f₃ = 660 Hz，相對振幅 A₃ = 0.50）疊加合成。因聲學功率與振幅平方（A²）成正比，求第 3 諧波所佔總功率的百分比。',
        'zh-Hans': '一个类单簧管音色由基频（f₁ = 220 Hz，相对振幅 A₁ = 1.00）与第 3 谐波（f₃ = 660 Hz，相对振幅 A₃ = 0.50）叠加合成。因声学功率与振幅平方（A²）成正比，求第 3 谐波所占总功率的百分比。',
      },
      hint: {
        en: 'Compute P₃ / (P₁ + P₃) = A₃² / (A₁² + A₃²), then multiply by 100%.',
        'zh-Hant': '計算 P₃ / (P₁ + P₃) = A₃² / (A₁² + A₃²)，再乘以 100%。',
        'zh-Hans': '计算 P₃ / (P₁ + P₃) = A₃² / (A₁² + A₃²)，再乘以 100%。',
      },
      solution: {
        en: 'A₁² = 1.00² = 1.00, A₃² = 0.50² = 0.25. Percentage = [0.25 / (1.00 + 0.25)] × 100% = (0.25 / 1.25) × 100% = 20.0%.',
        'zh-Hant': 'A₁² = 1.00，A₃² = 0.25。百分比 = [0.25 / (1.00 + 0.25)] × 100% = (0.25 / 1.25) × 100% = 20.0%。',
        'zh-Hans': 'A₁² = 1.00，A₃² = 0.25。百分比 = [0.25 / (1.00 + 0.25)] × 100% = (0.25 / 1.25) × 100% = 20.0%。',
      },
    },
  ],

  // ═══════════════════════════════════════════════════════════════════════
  // GROUP 3: SOUND WAVES & ACOUSTICS (7 experiments)
  // ═══════════════════════════════════════════════════════════════════════

  audibleRange: [
    {
      answer: 1.70,
      tolerance: 0.03,
      unit: 'cm',
      prompt: {
        en: 'A healthy young person can hear sound waves from f_min = 20 Hz up to f_max = 20.0 kHz in air where the speed of sound is v = 340 m/s. Calculate the shortest audible wavelength λ_min in centimetres.',
        'zh-Hant': '一名健康年輕人的可聽聲波頻率範圍為 f_min = 20 Hz 至 f_max = 20.0 kHz，空氣中聲速為 v = 340 m/s。求其可聽見的最短聲波波長 λ_min（以厘米 cm 計）。',
        'zh-Hans': '一名健康年轻人的可听声波频率范围为 f_min = 20 Hz 至 f_max = 20.0 kHz，空气中声速为 v = 340 m/s。求其能听见的最短声波波长 λ_min（以厘米 cm 计）。',
      },
      hint: {
        en: 'The shortest wavelength corresponds to the highest frequency f_max = 20.0 × 10³ Hz. Apply λ_min = v / f_max and convert metres to centimetres.',
        'zh-Hant': '最短波長對應最高可聽頻率 f_max = 20.0 × 10³ Hz，代入 λ_min = v / f_max 並換算為厘米。',
        'zh-Hans': '最短波长对应最高可听频率 f_max = 20.0 × 10³ Hz，代入 λ_min = v / f_max 并换算为厘米。',
      },
      solution: {
        en: 'λ_min = v / f_max = 340 / (20.0 × 10³) = 0.0170 m = 1.70 cm (whereas at 20 Hz, λ_max = 340 / 20 = 17.0 m—a 1000× span!).',
        'zh-Hant': 'λ_min = v / f_max = 340 / (20.0 × 10³) = 0.0170 m = 1.70 cm（而在 20 Hz 時 λ_max = 340 / 20 = 17.0 m，相差達 1000 倍！）。',
        'zh-Hans': 'λ_min = v / f_max = 340 / (20.0 × 10³) = 0.0170 m = 1.70 cm（而在 20 Hz 时 λ_max = 340 / 20 = 17.0 m，跨越达 1000 倍！）。',
      },
    },
    {
      answer: 3.50,
      tolerance: 0.05,
      unit: 'kHz',
      prompt: {
        en: 'The human outer ear canal acts approximately like a closed-open air pipe of effective length L = 2.50 cm (speed of sound in warm ear-canal air v = 350 m/s). Calculate its fundamental resonant frequency f₁ in kilohertz (kHz), which accounts for peak human hearing sensitivity near 3–4 kHz.',
        'zh-Hant': '人類外耳道近似一條有效長度 L = 2.50 cm 的一端封閉空氣管（體溫下耳道內空氣聲速 v = 350 m/s）。求其基頻共振頻率 f₁（以千赫 kHz 計），這正是人耳在 3–4 kHz 最敏銳的原因。',
        'zh-Hans': '人类外耳道近似一条有效长度 L = 2.50 cm 的一端封闭空气管（体温下耳道内空气声速 v = 350 m/s）。求其基频共振频率 f₁（以千赫 kHz 计），这正是人耳在 3–4 kHz 最灵敏的原因。',
      },
      hint: {
        en: 'For a closed-open air column, the fundamental mode satisfies L = λ₁ / 4, so f₁ = v / (4L). Convert L to metres and express the result in kHz.',
        'zh-Hant': '一端封閉空氣管的基頻滿足 L = λ₁ / 4，因此 f₁ = v / (4L)。先把 L 換算為米，再以 kHz 表示結果。',
        'zh-Hans': '一端封闭空气管的基频满足 L = λ₁ / 4，因此 f₁ = v / (4L)。先把 L 换算为米，再以 kHz 表示结果。',
      },
      solution: {
        en: 'L = 2.50 cm = 0.0250 m. f₁ = v / (4L) = 350 / (4 × 0.0250) = 350 / 0.100 = 3500 Hz = 3.50 kHz.',
        'zh-Hant': 'L = 2.50 cm = 0.0250 m。f₁ = v / (4L) = 350 / (4 × 0.0250) = 350 / 0.100 = 3500 Hz = 3.50 kHz。',
        'zh-Hans': 'L = 2.50 cm = 0.0250 m。f₁ = v / (4L) = 350 / (4 × 0.0250) = 350 / 0.100 = 3500 Hz = 3.50 kHz。',
      },
    },
  ],

  croWaveforms: [
    {
      answer: 500,
      tolerance: 2,
      unit: 'Hz',
      prompt: {
        en: 'A pure musical tone is displayed on a cathode-ray oscilloscope (CRO) with the timebase set to 0.50 ms/div. Exactly 2 complete cycles of the trace occupy 8.0 horizontal divisions. Calculate the frequency f of the sound wave.',
        'zh-Hant': '一個純音在陰極射線示波器（CRO）上顯示，時基設為 0.50 ms/div，恰好 2 個完整波形佔據 8.0 個水平格。求該聲波的頻率 f。',
        'zh-Hans': '一个纯音在阴极射线示波器（CRO）上显示，时基设为 0.50 ms/div，恰好 2 个完整波形占据 8.0 个水平格。求该声波的频率 f。',
      },
      hint: {
        en: 'Find the horizontal divisions per cycle, multiply by the timebase to get period T (in seconds), then compute f = 1 / T.',
        'zh-Hant': '先求 1 個完整週期佔的格數，乘以時基得到週期 T（換算為秒），再以 f = 1 / T 求頻率。',
        'zh-Hans': '先求 1 个完整周期占的格数，乘以时基得到周期 T（换算为秒），再用 f = 1 / T 求频率。',
      },
      solution: {
        en: 'Divisions per cycle = 8.0 / 2 = 4.0 div. Period T = 4.0 × 0.50 ms = 2.0 ms = 2.0 × 10⁻³ s. Frequency f = 1 / (2.0 × 10⁻³) = 500 Hz.',
        'zh-Hant': '每週期佔 8.0 / 2 = 4.0 格。週期 T = 4.0 × 0.50 ms = 2.0 ms = 2.0 × 10⁻³ s。頻率 f = 1 / (2.0 × 10⁻³) = 500 Hz。',
        'zh-Hans': '每周期占 8.0 / 2 = 4.0 格。周期 T = 4.0 × 0.50 ms = 2.0 ms = 2.0 × 10⁻³ s。频率 f = 1 / (2.0 × 10⁻³) = 500 Hz。',
      },
    },
    {
      answer: 80.0,
      tolerance: 0.5,
      unit: 'mV',
      prompt: {
        en: 'A microphone connected to a CRO produces a sinusoidal waveform that spans 6.4 vertical divisions from trough to crest (peak-to-peak) when the Y-gain is set to 25 mV/div. Calculate the peak voltage amplitude V₀.',
        'zh-Hant': '連接至 CRO 的微音器產生正弦波形，當縱向增益（Y 增益）設為 25 mV/div 時，波谷至波峰（峰對峰）共跨越 6.4 個垂直格。求訊號的峰值電壓振幅 V₀。',
        'zh-Hans': '连接至 CRO 的麦克风产生正弦波形，当纵向增益（Y 增益）设为 25 mV/div 时，波谷到波峰（峰峰值）共跨越 6.4 个竖直格。求信号的峰值电压振幅 V₀。',
      },
      hint: {
        en: 'First find the peak-to-peak voltage V_pp = 6.4 × 25 mV, then divide by 2 to get the peak amplitude V₀.',
        'zh-Hant': '先求峰對峰電壓 V_pp = 6.4 × 25 mV，再除以 2 即得峰值振幅 V₀。',
        'zh-Hans': '先求峰峰值电压 V_pp = 6.4 × 25 mV，再除以 2 即得峰值振幅 V₀。',
      },
      solution: {
        en: 'V_pp = 6.4 × 25 = 160 mV. Peak amplitude V₀ = V_pp / 2 = 160 / 2 = 80.0 mV.',
        'zh-Hant': 'V_pp = 6.4 × 25 = 160 mV。峰值振幅 V₀ = V_pp / 2 = 160 / 2 = 80.0 mV。',
        'zh-Hans': 'V_pp = 6.4 × 25 = 160 mV。峰值振幅 V₀ = V_pp / 2 = 160 / 2 = 80.0 mV。',
      },
    },
  ],

  speedOfSound: [
    {
      answer: 342.9,
      tolerance: 0.8,
      unit: 'm/s',
      prompt: {
        en: 'A student stands 120.0 m in front of a large vertical cliff wall and claps once. A timer records the echo returning t = 0.700 s later. Calculate the speed of sound v in air.',
        'zh-Hant': '一名學生站在距離大型垂直峭壁 120.0 m 處拍掌一次，計時器測得回聲於 t = 0.700 s 後傳回。求空氣中的聲速 v。',
        'zh-Hans': '一名学生站在距离大型竖直峭壁 120.0 m 处拍掌一次，计时器测得回声于 t = 0.700 s 后传回。求空气中的声速 v。',
      },
      hint: {
        en: 'The sound wave travels to the cliff and back (total distance = 2d), so v = 2d / t.',
        'zh-Hant': '聲波須來回峭壁一次（總路程為 2d），故 v = 2d / t。',
        'zh-Hans': '声波需往返峭壁一次（总路程为 2d），故 v = 2d / t。',
      },
      solution: {
        en: 'Total round-trip distance = 2 × 120.0 = 240.0 m. Speed v = 240.0 / 0.700 = 342.86 ≈ 342.9 m/s.',
        'zh-Hant': '來回總路程 = 2 × 120.0 = 240.0 m。聲速 v = 240.0 / 0.700 = 342.86 ≈ 342.9 m/s。',
        'zh-Hans': '往返总路程 = 2 × 120.0 = 240.0 m。声速 v = 240.0 / 0.700 = 342.86 ≈ 342.9 m/s。',
      },
    },
    {
      answer: 2.74,
      tolerance: 0.03,
      unit: 's',
      prompt: {
        en: 'A hammer strikes one end of a 1000 m steel railway track. Given the speed of sound in steel v_steel = 5000 m/s and in air v_air = 340 m/s, calculate the time delay Δt between the sound arriving through the steel rail and through the air at the far end.',
        'zh-Hant': '鐵錘敲擊一條長 1000 m 的鋼製鐵軌一端。已知聲波在鋼中的波速 v_steel = 5000 m/s，在空氣中的波速 v_air = 340 m/s，求另一端先後經鋼軌與經空氣收到聲音的時間差 Δt。',
        'zh-Hans': '铁锤敲击一条长 1000 m 的钢制铁轨一端。已知声波在钢中的波速 v_steel = 5000 m/s，在空气中的波速 v_air = 340 m/s，求另一端先后经钢轨与经空气收到声音的时间差 Δt。',
      },
      hint: {
        en: 'Calculate both travel times t_air = d / v_air and t_steel = d / v_steel, then find Δt = t_air − t_steel.',
        'zh-Hant': '分別求出經空氣與經鋼軌的傳播時間 t_air = d / v_air 與 t_steel = d / v_steel，再相減得 Δt。',
        'zh-Hans': '分别求出经空气与经钢轨的传播时间 t_air = d / v_air 与 t_steel = d / v_steel，再相减得 Δt。',
      },
      solution: {
        en: 't_steel = 1000 / 5000 = 0.200 s; t_air = 1000 / 340 = 2.941 s. Time delay Δt = 2.941 − 0.200 = 2.741 ≈ 2.74 s.',
        'zh-Hant': 't_steel = 1000 / 5000 = 0.200 s；t_air = 1000 / 340 = 2.941 s。時間差 Δt = 2.941 − 0.200 ≈ 2.74 s。',
        'zh-Hans': 't_steel = 1000 / 5000 = 0.200 s；t_air = 1000 / 340 = 2.941 s。时间差 Δt = 2.941 − 0.200 ≈ 2.74 s。',
      },
    },
  ],

  twoSpeakers: [
    {
      answer: 0.80,
      tolerance: 0.02,
      unit: 'm',
      prompt: {
        en: 'Two coherent in-phase loudspeakers separated by a = 2.00 m emit sound of frequency f = 1700 Hz (speed of sound v = 340 m/s). A microphone moves parallel to the speakers at a distance D = 8.00 m away. Calculate the spacing Δy between adjacent loud positions near the central axis.',
        'zh-Hant': '兩個相距 a = 2.00 m 的同相相干揚聲器發出頻率 f = 1700 Hz 的聲波（聲速 v = 340 m/s）。微音器在距離揚聲器 D = 8.00 m 處平行移動，求中央軸線附近相鄰響亮位置之間的間距 Δy。',
        'zh-Hans': '两个相距 a = 2.00 m 的同相相干扬声器发出频率 f = 1700 Hz 的声波（声速 v = 340 m/s）。麦克风在距离扬声器 D = 8.00 m 处平行移动，求中央轴线附近相邻响亮位置之间的间距 Δy。',
      },
      hint: {
        en: 'Find the sound wavelength λ = v / f, then apply the double-source fringe spacing formula Δy = λD / a.',
        'zh-Hant': '先由 λ = v / f 求聲波波長，再代入雙源干涉條紋間距公式 Δy = λD / a。',
        'zh-Hans': '先由 λ = v / f 求声波波长，再代入双源干涉条纹间距公式 Δy = λD / a。',
      },
      solution: {
        en: 'λ = v / f = 340 / 1700 = 0.200 m. Δy = λD / a = (0.200 × 8.00) / 2.00 = 0.80 m.',
        'zh-Hant': 'λ = v / f = 340 / 1700 = 0.200 m。Δy = λD / a = (0.200 × 8.00) / 2.00 = 0.80 m。',
        'zh-Hans': 'λ = v / f = 340 / 1700 = 0.200 m。Δy = λD / a = (0.200 × 8.00) / 2.00 = 0.80 m。',
      },
    },
    {
      answer: 200,
      tolerance: 1,
      unit: 'Hz',
      prompt: {
        en: 'Two identical loudspeakers S₁ and S₂ emit coherent in-phase sound waves in air (v = 340 m/s). At a listening point P, the distances are S₁P = 4.20 m and S₂P = 5.05 m. Calculate the lowest frequency f that produces destructive interference (a quiet spot) at P.',
        'zh-Hant': '兩個相同的揚聲器 S₁ 與 S₂ 在空氣中（v = 340 m/s）發出同相相干聲波。聆聽點 P 與兩揚聲器的距離分別為 S₁P = 4.20 m 與 S₂P = 5.05 m。求令點 P 出現破壞性干涉（靜音點）的最低頻率 f。',
        'zh-Hans': '两个相同的扬声器 S₁ 与 S₂ 在空气中（v = 340 m/s）发出同相相干声波。聆听点 P 与两扬声器的距离分别为 S₁P = 4.20 m 与 S₂P = 5.05 m。求使点 P 出现相消干涉（静音点）的最低频率 f。',
      },
      hint: {
        en: 'Destructive interference requires Δr = (m + 0.5)λ. The lowest frequency corresponds to the longest wavelength (m = 0, so Δr = λ / 2).',
        'zh-Hant': '破壞性干涉條件為 Δr = (m + 0.5)λ。最低頻率對應最長波長（m = 0，即 Δr = λ / 2）。',
        'zh-Hans': '相消干涉条件为 Δr = (m + 0.5)λ。最低频率对应最长波长（m = 0，即 Δr = λ / 2）。',
      },
      solution: {
        en: 'Path difference Δr = 5.05 − 4.20 = 0.85 m. Setting λ / 2 = 0.85 m gives λ = 1.70 m, so f = v / λ = 340 / 1.70 = 200 Hz.',
        'zh-Hant': '波程差 Δr = 5.05 − 4.20 = 0.85 m。令 λ / 2 = 0.85 m 得 λ = 1.70 m，故 f = v / λ = 340 / 1.70 = 200 Hz。',
        'zh-Hans': '波程差 Δr = 5.05 − 4.20 = 0.85 m。令 λ / 2 = 0.85 m 得 λ = 1.70 m，故 f = v / λ = 340 / 1.70 = 200 Hz。',
      },
    },
  ],

  acousticBeats: [
    {
      answer: 437,
      tolerance: 0.5,
      unit: 'Hz',
      prompt: {
        en: 'A 440 Hz reference tuning fork is sounded together with an unknown fork B, producing 6 beats in 2.0 s. When a small piece of wax is attached to fork B (lowering its frequency), the beat frequency increases to 5.0 Hz. Calculate the original frequency f_B of fork B.',
        'zh-Hant': '將一支 440 Hz 標準音叉與未知音叉 B 同時敲響，在 2.0 s 內聽到 6 次聲拍。在音叉 B 上黏貼一小塊蠟（使其頻率降低）後，拍頻增至 5.0 Hz。求音叉 B 原來的頻率 f_B。',
        'zh-Hans': '将一支 440 Hz 标准音叉与未知音叉 B 同时敲响，在 2.0 s 内听到 6 次声拍。在音叉 B 上粘一小块蜡（使其频率降低）后，拍频增至 5.0 Hz。求音叉 B 原来的频率 f_B。',
      },
      hint: {
        en: 'Initial beat frequency is f_beat = 6 / 2.0 = 3.0 Hz, so f_B is either 440 + 3 or 440 − 3 Hz. Since lowering f_B increases |440 − f_B|, f_B must already be below 440 Hz.',
        'zh-Hant': '原有拍頻 f_beat = 6 / 2.0 = 3.0 Hz，故 f_B 為 443 Hz 或 437 Hz。因降低 f_B 令兩者頻率差擴大，故 f_B 原本必小於 440 Hz。',
        'zh-Hans': '原有拍频 f_beat = 6 / 2.0 = 3.0 Hz，故 f_B 为 443 Hz 或 437 Hz。因降低 f_B 使两者频率差增大，故 f_B 原本必小于 440 Hz。',
      },
      solution: {
        en: 'Initial f_beat = 6 / 2.0 = 3.0 Hz → f_B = 440 ± 3 Hz (443 Hz or 437 Hz). Lowering f_B increases the gap from 440 Hz only when f_B < 440 Hz, so f_B = 440 − 3 = 437 Hz.',
        'zh-Hant': '原拍頻 f_beat = 6 / 2.0 = 3.0 Hz，故 f_B = 440 ± 3 Hz（443 Hz 或 437 Hz）。黏蠟降頻後拍頻增加，顯示 f_B 遠離 440 Hz，故 f_B = 440 − 3 = 437 Hz。',
        'zh-Hans': '原拍频 f_beat = 6 / 2.0 = 3.0 Hz，故 f_B = 440 ± 3 Hz（443 Hz 或 437 Hz）。粘蜡降频后拍频增大，表明 f_B 远离 440 Hz，故 f_B = 440 − 3 = 437 Hz。',
      },
    },
    {
      answer: 0.40,
      tolerance: 0.01,
      unit: 's',
      prompt: {
        en: 'Two guitar strings vibrating at f₁ = 329.6 Hz and f₂ = 332.1 Hz are plucked simultaneously. Calculate the time interval T_beat between two consecutive moments of maximum loudness.',
        'zh-Hant': '同時撥動頻率分別為 f₁ = 329.6 Hz 與 f₂ = 332.1 Hz 的兩條結他弦。求相鄰兩次聲音最響亮時刻之間的時間間隔 T_beat。',
        'zh-Hans': '同时拨动频率分别为 f₁ = 329.6 Hz 与 f₂ = 332.1 Hz 的两条吉他弦。求相邻两次声音最响亮时刻之间的时间间隔 T_beat。',
      },
      hint: {
        en: 'First find the beat frequency f_beat = |f₂ − f₁|, then take its reciprocal T_beat = 1 / f_beat.',
        'zh-Hant': '先求拍頻 f_beat = |f₂ − f₁|，再取倒數得拍週期 T_beat = 1 / f_beat。',
        'zh-Hans': '先求拍频 f_beat = |f₂ − f₁|，再取倒数得拍周期 T_beat = 1 / f_beat。',
      },
      solution: {
        en: 'f_beat = |332.1 − 329.6| = 2.5 Hz. Beat period T_beat = 1 / 2.5 = 0.40 s.',
        'zh-Hant': 'f_beat = |332.1 − 329.6| = 2.5 Hz。拍週期 T_beat = 1 / 2.5 = 0.40 s。',
        'zh-Hans': 'f_beat = |332.1 − 329.6| = 2.5 Hz。拍周期 T_beat = 1 / 2.5 = 0.40 s。',
      },
    },
  ],

  dopplerEffect: [
    {
      answer: 850,
      tolerance: 2,
      unit: 'Hz',
      prompt: {
        en: 'An ambulance siren emits sound at f₀ = 800 Hz while driving directly toward a stationary pedestrian at v_s = 20.0 m/s. Taking the speed of sound in air as v = 340 m/s, calculate the apparent frequency f′ heard by the pedestrian.',
        'zh-Hant': '一輛救護車以 v_s = 20.0 m/s 筆直駛向靜止的行人，其警笛發出頻率 f₀ = 800 Hz 的聲音。取空氣中聲速 v = 340 m/s，求行人聽到的表觀頻率 f′。',
        'zh-Hans': '一辆救护车以 v_s = 20.0 m/s 笔直驶向静止的行人，其警笛发出频率 f₀ = 800 Hz 的声音。取空气中声速 v = 340 m/s，求行人听到的视频率 f′。',
      },
      hint: {
        en: 'For a source approaching a stationary observer, the wavefronts compress so f′ = f₀ v / (v − v_s).',
        'zh-Hant': '聲源靠近靜止觀察者時波前被壓縮，套用都卜勒效應公式 f′ = f₀ v / (v − v_s)。',
        'zh-Hans': '声源靠近静止观察者时波前被压缩，运用多普勒效应公式 f′ = f₀ v / (v − v_s)。',
      },
      solution: {
        en: 'f′ = 800 × [340 / (340 − 20.0)] = 800 × (340 / 320) = 800 × 1.0625 = 850 Hz.',
        'zh-Hant': 'f′ = 800 × [340 / (340 − 20.0)] = 800 × (340 / 320) = 850 Hz。',
        'zh-Hans': 'f′ = 800 × [340 / (340 − 20.0)] = 800 × (340 / 320) = 850 Hz。',
      },
    },
    {
      answer: 38.7,
      tolerance: 0.3,
      unit: '°',
      prompt: {
        en: 'A supersonic jet flies horizontally at speed v_s = 544 m/s through air where the speed of sound is v = 340 m/s. Calculate the half-angle θ_M of the Mach shock cone trailing behind the aircraft.',
        'zh-Hant': '一架超音速戰機在聲速為 v = 340 m/s 的空氣中以 v_s = 544 m/s 水平飛行。求戰機後方所形成馬赫衝擊錐的半頂角 θ_M。',
        'zh-Hans': '一架超音速飞机在声速为 v = 340 m/s 的空气中以 v_s = 544 m/s 水平飞行。求飞机后方所形成马赫激波锥的半顶角 θ_M。',
      },
      hint: {
        en: 'The Mach cone half-angle satisfies sin θ_M = v / v_s = 1 / M, where M is the Mach number.',
        'zh-Hant': '馬赫錐半頂角滿足 sin θ_M = v / v_s = 1 / M（M 為馬赫數）。',
        'zh-Hans': '马赫锥半顶角满足 sin θ_M = v / v_s = 1 / M（M 为马赫数）。',
      },
      solution: {
        en: 'sin θ_M = v / v_s = 340 / 544 = 0.6250 (Mach 1.60) → θ_M = arcsin(0.6250) ≈ 38.7°.',
        'zh-Hant': 'sin θ_M = v / v_s = 340 / 544 = 0.6250（馬赫數 1.60）→ θ_M = arcsin(0.6250) ≈ 38.7°。',
        'zh-Hans': 'sin θ_M = v / v_s = 340 / 544 = 0.6250（马赫数 1.60）→ θ_M = arcsin(0.6250) ≈ 38.7°。',
      },
    },
  ],

  soundIntensity: [
    {
      answer: 74.0,
      tolerance: 0.3,
      unit: 'dB',
      prompt: {
        en: 'A sound level meter measures a sound intensity of I = 2.50 × 10⁻⁵ W/m². Taking the threshold of hearing as I₀ = 1.00 × 10⁻¹² W/m², calculate the sound intensity level L in decibels.',
        'zh-Hant': '分貝計測得某處的聲強為 I = 2.50 × 10⁻⁵ W/m²。取聽覺閾值 I₀ = 1.00 × 10⁻¹² W/m²，求該處的聲強級 L（以分貝 dB 計）。',
        'zh-Hans': '声级计测得某处的声强为 I = 2.50 × 10⁻⁵ W/m²。取听觉阈值 I₀ = 1.00 × 10⁻¹² W/m²，求该处的声强级 L（以分贝 dB 计）。',
      },
      hint: {
        en: 'Use the decibel definition L = 10 log₁₀(I / I₀).',
        'zh-Hant': '代入聲強級定義公式 L = 10 log₁₀(I / I₀)。',
        'zh-Hans': '代入声强级定义公式 L = 10 log₁₀(I / I₀)。',
      },
      solution: {
        en: 'I / I₀ = (2.50 × 10⁻⁵) / (1.00 × 10⁻¹²) = 2.50 × 10⁷. L = 10 log₁₀(2.50 × 10⁷) = 10 × 7.3979 ≈ 74.0 dB.',
        'zh-Hant': 'I / I₀ = (2.50 × 10⁻⁵) / (1.00 × 10⁻¹²) = 2.50 × 10⁷。L = 10 log₁₀(2.50 × 10⁷) = 10 × 7.3979 ≈ 74.0 dB。',
        'zh-Hans': 'I / I₀ = (2.50 × 10⁻⁵) / (1.00 × 10⁻¹²) = 2.50 × 10⁷。L = 10 log₁₀(2.50 × 10⁷) = 10 × 7.3979 ≈ 74.0 dB。',
      },
    },
    {
      answer: 72.0,
      tolerance: 0.3,
      unit: 'dB',
      prompt: {
        en: 'An outdoor point sound source radiates uniformly in all directions with negligible absorption. At distance r₁ = 5.0 m from the source, the sound intensity level is L₁ = 84.0 dB. Calculate the sound intensity level L₂ at distance r₂ = 20.0 m.',
        'zh-Hant': '一個室外點聲源向四周均勻發聲（忽略吸收與反射）。在距聲源 r₁ = 5.0 m 處測得聲強級為 L₁ = 84.0 dB，求距聲源 r₂ = 20.0 m 處的聲強級 L₂。',
        'zh-Hans': '一个室外点声源向四周均匀发声（忽略吸收与反射）。在距声源 r₁ = 5.0 m 处测得声强级为 L₁ = 84.0 dB，求距声源 r₂ = 20.0 m 处的声强级 L₂。',
      },
      hint: {
        en: 'By the inverse-square law, I₂ / I₁ = (r₁ / r₂)², so L₂ = L₁ + 10 log₁₀((r₁ / r₂)²).',
        'zh-Hant': '由平方反比律得 I₂ / I₁ = (r₁ / r₂)²，因此 L₂ = L₁ + 10 log₁₀((r₁ / r₂)²)。',
        'zh-Hans': '由平方反比律得 I₂ / I₁ = (r₁ / r₂)²，因此 L₂ = L₁ + 10 log₁₀((r₁ / r₂)²)。',
      },
      solution: {
        en: 'I₂ / I₁ = (5.0 / 20.0)² = 1 / 16. ΔL = 10 log₁₀(1 / 16) = −12.04 dB → L₂ = 84.0 − 12.04 ≈ 72.0 dB.',
        'zh-Hant': 'I₂ / I₁ = (5.0 / 20.0)² = 1 / 16。ΔL = 10 log₁₀(1 / 16) = −12.04 dB → L₂ = 84.0 − 12.04 ≈ 72.0 dB。',
        'zh-Hans': 'I₂ / I₁ = (5.0 / 20.0)² = 1 / 16。ΔL = 10 log₁₀(1 / 16) = −12.04 dB → L₂ = 84.0 − 12.04 ≈ 72.0 dB。',
      },
    },
  ],

  // ═══════════════════════════════════════════════════════════════════════
  // GROUP 4: EM WAVES & REAL-WORLD APPLICATIONS (7 experiments)
  // ═══════════════════════════════════════════════════════════════════════

  emWaveSpectrum: [
    {
      answer: 12.5,
      tolerance: 0.1,
      unit: 'cm',
      prompt: {
        en: 'A Wi-Fi router transmits electromagnetic waves at frequency f = 2.40 GHz (2.40 × 10⁹ Hz) in air (c = 3.00 × 10⁸ m/s). Calculate the wavelength λ of the Wi-Fi signal in centimetres.',
        'zh-Hant': '一部 Wi-Fi 路由器在空氣中（c = 3.00 × 10⁸ m/s）發射頻率為 f = 2.40 GHz（2.40 × 10⁹ Hz）的電磁波。求該 Wi-Fi 訊號的波長 λ（以厘米 cm 計）。',
        'zh-Hans': '一台 Wi-Fi 路由器在空气中（c = 3.00 × 10⁸ m/s）发射频率为 f = 2.40 GHz（2.40 × 10⁹ Hz）的电磁波。求该 Wi-Fi 信号的波长 λ（以厘米 cm 计）。',
      },
      hint: {
        en: 'Use λ = c / f to get the wavelength in metres, then multiply by 100 to convert to cm.',
        'zh-Hant': '先以 λ = c / f 求出以米為單位的波長，再乘以 100 換算為厘米。',
        'zh-Hans': '先用 λ = c / f 求出以米为单位的波长，再乘以 100 换算为厘米。',
      },
      solution: {
        en: 'λ = c / f = (3.00 × 10⁸) / (2.40 × 10⁹) = 0.125 m = 12.5 cm.',
        'zh-Hant': 'λ = c / f = (3.00 × 10⁸) / (2.40 × 10⁹) = 0.125 m = 12.5 cm。',
        'zh-Hans': 'λ = c / f = (3.00 × 10⁸) / (2.40 × 10⁹) = 0.125 m = 12.5 cm。',
      },
    },
    {
      answer: 200,
      tolerance: 2,
      unit: 'nT',
      prompt: {
        en: 'A sinusoidal electromagnetic wave travelling in vacuum (c = 3.00 × 10⁸ m/s) has a peak electric field amplitude E₀ = 60.0 V/m. Using E₀ = c B₀, calculate the peak magnetic flux density B₀ in nanotesla (1 nT = 10⁻⁹ T).',
        'zh-Hant': '一列在真空（c = 3.00 × 10⁸ m/s）中傳播的正弦電磁波，其電場振幅為 E₀ = 60.0 V/m。運用關係式 E₀ = c B₀，求其磁感應強度振幅 B₀（以納特斯拉 nT 計，1 nT = 10⁻⁹ T）。',
        'zh-Hans': '一列在真空（c = 3.00 × 10⁸ m/s）中传播的正弦电磁波，其电场振幅为 E₀ = 60.0 V/m。运用关系式 E₀ = c B₀，求其磁感应强度振幅 B₀（以纳特斯拉 nT 计，1 nT = 10⁻⁹ T）。',
      },
      hint: {
        en: 'Compute B₀ = E₀ / c in tesla, then divide by 10⁻⁹ (multiply by 10⁹) to express in nT.',
        'zh-Hant': '由 B₀ = E₀ / c 求出以特斯拉（T）為單位的值，再乘以 10⁹ 換算為 nT。',
        'zh-Hans': '由 B₀ = E₀ / c 求出以特斯拉（T）为单位的值，再乘以 10⁹ 换算为 nT。',
      },
      solution: {
        en: 'B₀ = E₀ / c = 60.0 / (3.00 × 10⁸) = 2.00 × 10⁻⁷ T = 200 × 10⁻⁹ T = 200 nT.',
        'zh-Hant': 'B₀ = E₀ / c = 60.0 / (3.00 × 10⁸) = 2.00 × 10⁻⁷ T = 200 nT。',
        'zh-Hans': 'B₀ = E₀ / c = 60.0 / (3.00 × 10⁸) = 2.00 × 10⁻⁷ T = 200 nT。',
      },
    },
  ],

  microwaveBench: [
    {
      answer: 9.38,
      tolerance: 0.05,
      unit: 'GHz',
      prompt: {
        en: 'In a microwave standing-wave bench experiment, a probe moves 9.60 cm along the axis between the transmitter and a flat metal reflector, travelling from the 1st minimum (node) to the 7th minimum (6 node-to-node intervals). Calculate the microwave frequency f in GHz (c = 3.00 × 10⁸ m/s).',
        'zh-Hant': '在微波駐波實驗台上，探測器沿發射器與平面金屬反射板之間的軸線移動 9.60 cm，由第 1 個極小值（波節）移至第 7 個極小值（共 6 個相鄰波節間距）。求微波頻率 f（以 GHz 計，取 c = 3.00 × 10⁸ m/s）。',
        'zh-Hans': '在微波驻波实验台上，探测器沿发射器与平面金属反射板之间的轴线移动 9.60 cm，从第 1 个极小值（波节）移至第 7 个极小值（共 6 个相邻波节间距）。求微波频率 f（以 GHz 计，取 c = 3.00 × 10⁸ m/s）。',
      },
      hint: {
        en: 'Adjacent nodes in a standing wave are separated by λ / 2, so 6 intervals equal 3λ = 9.60 cm. Convert λ to metres and apply f = c / λ.',
        'zh-Hant': '駐波相鄰兩波節相距 λ / 2，故 6 個間距等於 3λ = 9.60 cm。換算為米後代入 f = c / λ。',
        'zh-Hans': '驻波相邻两波节相距 λ / 2，故 6 个间距等于 3λ = 9.60 cm。换算为米后代入 f = c / λ。',
      },
      solution: {
        en: '6 × (λ / 2) = 3λ = 9.60 cm → λ = 3.20 cm = 0.0320 m. Then f = c / λ = (3.00 × 10⁸) / 0.0320 = 9.375 × 10⁹ Hz ≈ 9.38 GHz.',
        'zh-Hant': '6 × (λ / 2) = 3λ = 9.60 cm → λ = 3.20 cm = 0.0320 m。因此 f = (3.00 × 10⁸) / 0.0320 = 9.375 × 10⁹ Hz ≈ 9.38 GHz。',
        'zh-Hans': '6 × (λ / 2) = 3λ = 9.60 cm → λ = 3.20 cm = 0.0320 m。因此 f = (3.00 × 10⁸) / 0.0320 = 9.375 × 10⁹ Hz ≈ 9.38 GHz。',
      },
    },
    {
      answer: 53.1,
      tolerance: 0.3,
      unit: '°',
      prompt: {
        en: 'Microwaves of wavelength λ = 3.00 cm pass normally through two narrow slits in metal plates separated by d = 7.50 cm. Calculate the angle θ₂ of the second-order (m = 2) constructive interference maximum measured from the central axis.',
        'zh-Hant': '波長 λ = 3.00 cm 的微波垂直通過金屬板中相距 d = 7.50 cm 的兩道窄縫。求第 2 級（m = 2）建設性干涉極大相對中央軸線的偏角 θ₂。',
        'zh-Hans': '波长 λ = 3.00 cm 的微波垂直通过金属板中相距 d = 7.50 cm 的两道狭缝。求第 2 级（m = 2）相长干涉极大相对中央轴线的偏角 θ₂。',
      },
      hint: {
        en: 'Apply the exact two-slit maximum condition d sin θ_m = mλ with m = 2 (do not use the small-angle approximation here).',
        'zh-Hant': '代入精確雙縫極大條件 d sin θ_m = mλ（m = 2），注意此處角度較大不可用小角近似。',
        'zh-Hans': '代入精确双缝极大条件 d sin θ_m = mλ（m = 2），注意此处角度较大不可用小角近似。',
      },
      solution: {
        en: 'sin θ₂ = (2 × 3.00) / 7.50 = 6.00 / 7.50 = 0.800 → θ₂ = arcsin(0.800) ≈ 53.1°.',
        'zh-Hant': 'sin θ₂ = (2 × 3.00) / 7.50 = 0.800 → θ₂ = arcsin(0.800) ≈ 53.1°。',
        'zh-Hans': 'sin θ₂ = (2 × 3.00) / 7.50 = 0.800 → θ₂ = arcsin(0.800) ≈ 53.1°。',
      },
    },
  ],

  ultrasoundAScan: [
    {
      answer: 4.62,
      tolerance: 0.05,
      unit: 'cm',
      prompt: {
        en: 'During an abdominal ultrasound A-scan (speed in soft tissue c = 1540 m/s), reflected echo spikes from the front and rear surfaces of an organ are received at t₁ = 40.0 μs and t₂ = 100.0 μs after pulse emission. Calculate the thickness d of the organ in centimetres.',
        'zh-Hant': '進行腹部超聲波 A 掃描時（軟組織內波速 c = 1540 m/s），脈衝發出後於 t₁ = 40.0 μs 與 t₂ = 100.0 μs 接收到來自某器官前、後表面的回波訊號。求該器官的厚度 d（以厘米 cm 計）。',
        'zh-Hans': '进行腹部超声波 A 扫描时（软组织内波速 c = 1540 m/s），脉冲发出后于 t₁ = 40.0 μs 与 t₂ = 100.0 μs 接收到来自某器官前、后表面的回波信号。求该器官的厚度 d（以厘米 cm 计）。',
      },
      hint: {
        en: 'The time interval Δt = t₂ − t₁ is the round-trip time across the organ, so d = c Δt / 2 (1 μs = 10⁻⁶ s).',
        'zh-Hant': '時間差 Δt = t₂ − t₁ 為超聲波來回穿越該器官一次的時間，故 d = c Δt / 2（1 μs = 10⁻⁶ s）。',
        'zh-Hans': '时间差 Δt = t₂ − t₁ 为超声波往返穿越该器官一次的时间，故 d = c Δt / 2（1 μs = 10⁻⁶ s）。',
      },
      solution: {
        en: 'Δt = 100.0 − 40.0 = 60.0 μs = 60.0 × 10⁻⁶ s. d = (1540 × 60.0 × 10⁻⁶) / 2 = 0.0462 m = 4.62 cm.',
        'zh-Hant': 'Δt = 100.0 − 40.0 = 60.0 μs = 60.0 × 10⁻⁶ s。d = (1540 × 60.0 × 10⁻⁶) / 2 = 0.0462 m = 4.62 cm。',
        'zh-Hans': 'Δt = 100.0 − 40.0 = 60.0 μs = 60.0 × 10⁻⁶ s。d = (1540 × 60.0 × 10⁻⁶) / 2 = 0.0462 m = 4.62 cm。',
      },
    },
    {
      answer: 42.8,
      tolerance: 0.5,
      unit: '%',
      prompt: {
        en: 'An ultrasound beam is incident normally on a boundary between soft tissue (acoustic impedance Z₁ = 1.63 × 10⁶ kg m⁻² s⁻¹) and bone (Z₂ = 7.80 × 10⁶ kg m⁻² s⁻¹). Calculate the percentage of ultrasound intensity reflected at the interface.',
        'zh-Hant': '一束超聲波垂直射向軟組織（聲阻抗 Z₁ = 1.63 × 10⁶ kg m⁻² s⁻¹）與骨骼（Z₂ = 7.80 × 10⁶ kg m⁻² s⁻¹）的介面。求該介面所反射的超聲波聲強百分比。',
        'zh-Hans': '一束超声波垂直射向软组织（声阻抗 Z₁ = 1.63 × 10⁶ kg m⁻² s⁻¹）与骨骼（Z₂ = 7.80 × 10⁶ kg m⁻² s⁻¹）的界面。求该界面所反射的超声波声强百分比。',
      },
      hint: {
        en: 'Use the intensity reflection coefficient α = ((Z₂ − Z₁) / (Z₂ + Z₁))², then multiply by 100%.',
        'zh-Hant': '運用聲強反射係數公式 α = ((Z₂ − Z₁) / (Z₂ + Z₁))²，再乘以 100%。',
        'zh-Hans': '运用声强反射系数公式 α = ((Z₂ − Z₁) / (Z₂ + Z₁))²，再乘以 100%。',
      },
      solution: {
        en: '(Z₂ − Z₁) / (Z₂ + Z₁) = (7.80 − 1.63) / (7.80 + 1.63) = 6.17 / 9.43 = 0.6543. α = (0.6543)² = 0.4281 = 42.8%.',
        'zh-Hant': '(Z₂ − Z₁) / (Z₂ + Z₁) = (7.80 − 1.63) / (7.80 + 1.63) = 6.17 / 9.43 = 0.6543。α = (0.6543)² = 0.4281 = 42.8%。',
        'zh-Hans': '(Z₂ − Z₁) / (Z₂ + Z₁) = (7.80 − 1.63) / (7.80 + 1.63) = 6.17 / 9.43 = 0.6543。α = (0.6543)² = 0.4281 = 42.8%。',
      },
    },
  ],

  ultrasoundBScan: [
    {
      answer: 0.308,
      tolerance: 0.005,
      unit: 'mm',
      prompt: {
        en: 'A B-scan ultrasound transducer operating at f = 5.00 MHz emits short 2-cycle pulses into soft tissue (ultrasound speed c = 1540 m/s). Taking the axial spatial resolution Δz_min as half the spatial pulse length (Δz_min = (2λ) / 2 = λ), calculate Δz_min in millimetres.',
        'zh-Hant': '一個工作頻率 f = 5.00 MHz 的 B 掃描超聲波探頭向軟組織（超聲波速 c = 1540 m/s）發射短促的 2 週期脈衝。取軸向空間解像度 Δz_min 為空間脈衝長度的一半（Δz_min = (2λ) / 2 = λ），求 Δz_min（以毫米 mm 計）。',
        'zh-Hans': '一个工作频率 f = 5.00 MHz 的 B 扫描超声波探头向软组织（超声波速 c = 1540 m/s）发射短促的 2 周期脉冲。取轴向空间分辨率 Δz_min 为空间脉冲长度的一半（Δz_min = (2λ) / 2 = λ），求 Δz_min（以毫米 mm 计）。',
      },
      hint: {
        en: 'Compute the wavelength λ = c / f (with f = 5.00 × 10⁶ Hz), then convert from metres to millimetres (1 m = 1000 mm).',
        'zh-Hant': '代入 λ = c / f（f = 5.00 × 10⁶ Hz）求波長，再將米換算為毫米（1 m = 1000 mm）。',
        'zh-Hans': '代入 λ = c / f（f = 5.00 × 10⁶ Hz）求波长，再将米换算为毫米（1 m = 1000 mm）。',
      },
      solution: {
        en: 'Δz_min = λ = c / f = 1540 / (5.00 × 10⁶) = 3.08 × 10⁻⁴ m = 0.308 mm.',
        'zh-Hant': 'Δz_min = λ = c / f = 1540 / (5.00 × 10⁶) = 3.08 × 10⁻⁴ m = 0.308 mm。',
        'zh-Hans': 'Δz_min = λ = c / f = 1540 / (5.00 × 10⁶) = 3.08 × 10⁻⁴ m = 0.308 mm。',
      },
    },
    {
      answer: 13.5,
      tolerance: 0.2,
      unit: '%',
      prompt: {
        en: 'During a B-scan, an ultrasound pulse travels from the skin to a cyst wall at depth d = 4.00 cm and returns to the probe (total round-trip path x = 2d = 8.00 cm) through soft tissue with intensity attenuation coefficient μ = 0.250 cm⁻¹. Ignoring boundary reflection loss, calculate the percentage of initial intensity remaining (I / I₀ × 100%) due to tissue attenuation.',
        'zh-Hant': '在 B 掃描過程中，超聲波脈衝由皮膚傳至深度 d = 4.00 cm 的囊腫壁再折返探頭（往返總路程 x = 2d = 8.00 cm），軟組織的聲強衰減係數為 μ = 0.250 cm⁻¹。忽略介面反射損耗，求僅因組織衰減後餘下的聲強百分比（I / I₀ × 100%）。',
        'zh-Hans': '在 B 扫描过程中，超声波脉冲由皮肤传至深度 d = 4.00 cm 的囊肿壁再折返探头（往返总路程 x = 2d = 8.00 cm），软组织的声强衰减系数为 μ = 0.250 cm⁻¹。忽略界面反射损耗，求仅因组织衰减后剩余的声强百分比（I / I₀ × 100%）。',
      },
      hint: {
        en: 'Apply exponential attenuation I / I₀ = e^(−μx) with the round-trip distance x = 2d = 8.00 cm, then multiply by 100%.',
        'zh-Hant': '套用指數衰減公式 I / I₀ = e^(−μx)，代入往返總距離 x = 2d = 8.00 cm，再乘以 100%。',
        'zh-Hans': '运用指数衰减公式 I / I₀ = e^(−μx)，代入往返总距离 x = 2d = 8.00 cm，再乘以 100%。',
      },
      solution: {
        en: 'μx = 0.250 × 8.00 = 2.00. I / I₀ = e^(−2.00) = 0.1353 → 13.5% (explaining why Time-Gain Compensation is needed for deep B-scan structures!).',
        'zh-Hant': 'μx = 0.250 × 8.00 = 2.00。I / I₀ = e^(−2.00) = 0.1353 → 13.5%（這解釋了為何 B 掃描深層結構必須使用時間增益補償 TGC！）。',
        'zh-Hans': 'μx = 0.250 × 8.00 = 2.00。I / I₀ = e^(−2.00) = 0.1353 → 13.5%（这解释了为何 B 扫描深层结构必须使用时间增益补偿 TGC！）。',
      },
    },
  ],

  soundRefraction: [
    {
      answer: 58.0,
      tolerance: 0.4,
      unit: '°',
      prompt: {
        en: 'On a cool night with a temperature inversion, a sound ray travels upward from cool air near the ground (v₁ = 337 m/s) into a warmer air layer above (v₂ = 349 m/s) at an incident angle θ₁ = 55.0° to the vertical normal. Calculate the angle of refraction θ₂ in the warmer layer.',
        'zh-Hant': '在出現逆溫層的清涼夜晚，一條聲線由近地冷空氣（v₁ = 337 m/s）以與垂直法線成 θ₁ = 55.0° 的入射角向上射入上層暖空氣（v₂ = 349 m/s）。求暖空氣層中的折射角 θ₂。',
        'zh-Hans': '在出现逆温层的凉爽夜晚，一条声线由近地冷空气（v₁ = 337 m/s）以与竖直法线成 θ₁ = 55.0° 的入射角向上射入上层暖空气（v₂ = 349 m/s）。求暖空气层中的折射角 θ₂。',
      },
      hint: {
        en: 'Apply Snell’s law for sound waves: sin θ₁ / v₁ = sin θ₂ / v₂, so sin θ₂ = (v₂ / v₁) sin θ₁.',
        'zh-Hant': '套用聲波斯涅爾定律：sin θ₁ / v₁ = sin θ₂ / v₂，即 sin θ₂ = (v₂ / v₁) sin θ₁。',
        'zh-Hans': '运用声波斯涅耳定律：sin θ₁ / v₁ = sin θ₂ / v₂，即 sin θ₂ = (v₂ / v₁) sin θ₁。',
      },
      solution: {
        en: 'sin θ₂ = (349 / 337) × sin 55.0° = 1.0356 × 0.8192 = 0.8483 → θ₂ = arcsin(0.8483) ≈ 58.0° (bending away from the normal, back toward the ground).',
        'zh-Hant': 'sin θ₂ = (349 / 337) × sin 55.0° = 1.0356 × 0.8192 = 0.8483 → θ₂ = arcsin(0.8483) ≈ 58.0°（聲線偏離法線並向下彎回地面）。',
        'zh-Hans': 'sin θ₂ = (349 / 337) × sin 55.0° = 1.0356 × 0.8192 = 0.8483 → θ₂ = arcsin(0.8483) ≈ 58.0°（声线偏离法线并向下弯回地面）。',
      },
    },
    {
      answer: 71.6,
      tolerance: 0.4,
      unit: '°',
      prompt: {
        en: 'During a strong nocturnal temperature inversion, the speed of sound is v₁ = 334 m/s near the cool lake surface and v₂ = 352 m/s in a warm air layer aloft. Calculate the critical angle θ_c (from the vertical normal) beyond which upward sound rays undergo total internal reflection back toward the lake.',
        'zh-Hant': '在強夜間逆溫現象下，涼爽湖面附近的聲速為 v₁ = 334 m/s，高空暖空氣層的聲速為 v₂ = 352 m/s。求向上傳播的聲線發生全內反射彎回湖面所需的臨界角 θ_c（相對垂直法線）。',
        'zh-Hans': '在强夜间逆温现象下，凉爽湖面附近的声速为 v₁ = 334 m/s，高空暖空气层的声速为 v₂ = 352 m/s。求向上传播的声线发生全内反射弯回湖面所需的临界角 θ_c（相对竖直法线）。',
      },
      hint: {
        en: 'At the critical angle, θ₂ = 90° so sin θ_c = v₁ / v₂.',
        'zh-Hant': '臨界角條件為 θ₂ = 90°，故 sin θ_c = v₁ / v₂。',
        'zh-Hans': '临界角条件为 θ₂ = 90°，故 sin θ_c = v₁ / v₂。',
      },
      solution: {
        en: 'sin θ_c = v₁ / v₂ = 334 / 352 = 0.9489 → θ_c = arcsin(0.9489) ≈ 71.6°.',
        'zh-Hant': 'sin θ_c = v₁ / v₂ = 334 / 352 = 0.9489 → θ_c = arcsin(0.9489) ≈ 71.6°。',
        'zh-Hans': 'sin θ_c = v₁ / v₂ = 334 / 352 = 0.9489 → θ_c = arcsin(0.9489) ≈ 71.6°。',
      },
    },
  ],

  activeNoiseCancel: [
    {
      answer: 31.3,
      tolerance: 0.4,
      unit: '%',
      prompt: {
        en: 'An ANC headphone cancels an f = 250 Hz cabin hum of amplitude A₀ by generating an equal-amplitude anti-noise wave. Due to a processing delay Δt = 0.20 ms, the anti-noise wave has a phase error δφ = 360° × f × Δt from exact 180° antiphase, leaving a residual amplitude A_res = 2 A₀ sin(δφ / 2). Calculate the remaining amplitude percentage (A_res / A₀ × 100%).',
        'zh-Hant': '一副主動降噪（ANC）耳機發出等振幅反相聲波以抵消頻率 f = 250 Hz、振幅 A₀ 的機艙噪音。因晶片處理延遲 Δt = 0.20 ms，反相波與精確 180° 反相之間出現相位誤差 δφ = 360° × f × Δt，殘餘振幅為 A_res = 2 A₀ sin(δφ / 2)。求殘餘振幅佔原振幅的百分比（A_res / A₀ × 100%）。',
        'zh-Hans': '一副主动降噪（ANC）耳机发出等振幅反相声波以抵消频率 f = 250 Hz、振幅 A₀ 的机舱噪声。因芯片处理延迟 Δt = 0.20 ms，反相波与精确 180° 反相之间出现相位误差 δφ = 360° × f × Δt，残余振幅为 A_res = 2 A₀ sin(δφ / 2)。求残余振幅占原振幅的百分比（A_res / A₀ × 100%）。',
      },
      hint: {
        en: 'Convert Δt = 0.20 ms = 2.0 × 10⁻⁴ s to find δφ in degrees, then compute 2 sin(δφ / 2) × 100%.',
        'zh-Hant': '將 Δt = 0.20 ms 換算為 2.0 × 10⁻⁴ s，求出 δφ 的度數後代入 2 sin(δφ / 2) × 100%。',
        'zh-Hans': '将 Δt = 0.20 ms 换算为 2.0 × 10⁻⁴ s，求出 δφ 的度数后代入 2 sin(δφ / 2) × 100%。',
      },
      solution: {
        en: 'δφ = 360° × 250 × (0.20 × 10⁻³) = 18.0°. A_res / A₀ = 2 sin(9.0°) = 2 × 0.1564 = 0.3129 → 31.3%.',
        'zh-Hant': 'δφ = 360° × 250 × (0.20 × 10⁻³) = 18.0°。A_res / A₀ = 2 sin(9.0°) = 2 × 0.1564 = 0.3129 → 31.3%。',
        'zh-Hans': 'δφ = 360° × 250 × (0.20 × 10⁻³) = 18.0°。A_res / A₀ = 2 sin(9.0°) = 2 × 0.1564 = 0.3129 → 31.3%。',
      },
    },
    {
      answer: 14.0,
      tolerance: 0.2,
      unit: 'dB',
      prompt: {
        en: 'Switching on Active Noise Cancellation reduces the sound wave amplitude reaching the listener’s eardrum to 20.0% (0.20) of its original value. Since sound intensity I is proportional to amplitude squared (I ∝ A²), calculate the noise reduction ΔL in decibels (as a positive value).',
        'zh-Hant': '開啟主動降噪功能後，傳入耳膜的聲波振幅降至原來的 20.0%（0.20 倍）。因聲強 I 與振幅平方成正比（I ∝ A²），求降噪量 ΔL（以正值分貝 dB 表示）。',
        'zh-Hans': '开启主动降噪功能后，传入耳膜的声波振幅降至原来的 20.0%（0.20 倍）。因声强 I 与振幅平方成正比（I ∝ A²），求降噪量 ΔL（以正值分贝 dB 表示）。',
      },
      hint: {
        en: 'Intensity ratio is I_ANC / I₀ = (0.20)² = 0.040, so the reduction in dB is ΔL = 10 log₁₀(I₀ / I_ANC) = 10 log₁₀(25).',
        'zh-Hant': '聲強比為 I_ANC / I₀ = (0.20)² = 0.040，因此降噪分貝數為 ΔL = 10 log₁₀(I₀ / I_ANC) = 10 log₁₀(25)。',
        'zh-Hans': '声强比为 I_ANC / I₀ = (0.20)² = 0.040，因此降噪分贝数为 ΔL = 10 log₁₀(I₀ / I_ANC) = 10 log₁₀(25)。',
      },
      solution: {
        en: 'I_ANC / I₀ = (0.20)² = 0.040 → I₀ / I_ANC = 25. Noise reduction ΔL = 10 log₁₀(25) = 13.98 ≈ 14.0 dB.',
        'zh-Hant': 'I_ANC / I₀ = (0.20)² = 0.040 → I₀ / I_ANC = 25。降噪量 ΔL = 10 log₁₀(25) = 13.98 ≈ 14.0 dB。',
        'zh-Hans': 'I_ANC / I₀ = (0.20)² = 0.040 → I₀ / I_ANC = 25。降噪量 ΔL = 10 log₁₀(25) = 13.98 ≈ 14.0 dB。',
      },
    },
  ],

  seismicWaves: [
    {
      answer: 210,
      tolerance: 2,
      unit: 'km',
      prompt: {
        en: 'A seismograph detects longitudinal P-waves (v_P = 6.0 km/s) from a shallow earthquake 25.0 s before the transverse S-waves (v_S = 3.5 km/s) arrive. Calculate the distance d from the seismograph to the earthquake epicentre.',
        'zh-Hant': '某地震儀錄得一次淺層地震的縱向 P 波（v_P = 6.0 km/s）比橫向 S 波（v_S = 3.5 km/s）早 25.0 s 到達。求地震儀與震央之間的距離 d。',
        'zh-Hans': '某地震仪记录到一次浅源地震的纵向 P 波（v_P = 6.0 km/s）比横向 S 波（v_S = 3.5 km/s）早 25.0 s 到达。求地震仪到震中的距离 d。',
      },
      hint: {
        en: 'Write the arrival time lag as Δt = d / v_S − d / v_P, then solve for d = Δt × (v_P v_S) / (v_P − v_S).',
        'zh-Hant': '將到時差寫為 Δt = d / v_S − d / v_P，移項求解得 d = Δt × (v_P v_S) / (v_P − v_S)。',
        'zh-Hans': '将到时差写为 Δt = d / v_S − d / v_P，移项求解得 d = Δt × (v_P v_S) / (v_P − v_S)。',
      },
      solution: {
        en: 'd = 25.0 × (6.0 × 3.5) / (6.0 − 3.5) = 25.0 × (21.0 / 2.5) = 25.0 × 8.4 = 210 km.',
        'zh-Hant': 'd = 25.0 × (6.0 × 3.5) / (6.0 − 3.5) = 25.0 × (21.0 / 2.5) = 25.0 × 8.4 = 210 km。',
        'zh-Hans': 'd = 25.0 × (6.0 × 3.5) / (6.0 − 3.5) = 25.0 × (21.0 / 2.5) = 25.0 × 8.4 = 210 km。',
      },
    },
    {
      answer: 27.1,
      tolerance: 0.3,
      unit: '°',
      prompt: {
        en: 'A seismic P-wave travelling in the lower mantle (v₁ = 13.6 km/s) strikes the boundary of Earth’s liquid outer core (v₂ = 8.1 km/s) at an incident angle θ₁ = 50.0° to the normal. Calculate the angle of refraction θ₂ inside the liquid outer core.',
        'zh-Hant': '一列在地幔下部（v₁ = 13.6 km/s）傳播的地震 P 波以 θ₁ = 50.0° 入射角射向地球液態外地核邊界（v₂ = 8.1 km/s）。求 P 波進入液態外地核內的折射角 θ₂。',
        'zh-Hans': '一列在下地幔（v₁ = 13.6 km/s）传播的地震 P 波以 θ₁ = 50.0° 入射角射向地球液态外核边界（v₂ = 8.1 km/s）。求 P 波进入液态外核内的折射角 θ₂。',
      },
      hint: {
        en: 'Apply Snell’s law for seismic waves: sin θ₂ = (v₂ / v₁) sin θ₁.',
        'zh-Hant': '套用地震波斯涅爾定律：sin θ₂ = (v₂ / v₁) sin θ₁。',
        'zh-Hans': '运用地震波斯涅耳定律：sin θ₂ = (v₂ / v₁) sin θ₁。',
      },
      solution: {
        en: 'sin θ₂ = (8.1 / 13.6) × sin 50.0° = 0.5956 × 0.7660 = 0.4562 → θ₂ = arcsin(0.4562) ≈ 27.1° (sharp inward bending creates the P-wave shadow zone).',
        'zh-Hant': 'sin θ₂ = (8.1 / 13.6) × sin 50.0° = 0.5956 × 0.7660 = 0.4562 → θ₂ = arcsin(0.4562) ≈ 27.1°（大幅偏向法線折射形成 P 波陰影區）。',
        'zh-Hans': 'sin θ₂ = (8.1 / 13.6) × sin 50.0° = 0.5956 × 0.7660 = 0.4562 → θ₂ = arcsin(0.4562) ≈ 27.1°（大幅偏向法线折射形成 P 波阴影区）。',
      },
    },
  ],
};
