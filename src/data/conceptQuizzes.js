/**
 * 4 concise, simulator-verifiable True/False concept-check questions
 * for each of the 24 Waves Lab experiments (96 questions total).
 *
 * Locales:
 * - en: English (HKDSE / A-Level / IB Physics)
 * - zh-Hant: 繁體中文（HKDSE／台灣高中物理標準術語）
 * - zh-Hans: 简体中文（高中物理标准术语）
 */

export const CONCEPT_QUIZZES = {
  // ─── Group 1: Wave Fundamentals & Superposition ──────────────────────

  transverseLongitudinal: [
    {
      answer: false,
      q: {
        en: 'As a progressive wave travels to the right along a spring, each marked particle also moves steadily to the right from the source to the far end.',
        'zh-Hant': '當行進波沿彈簧向右傳播時，每個標記質點亦會從波源穩定地向右移動至另一端。',
        'zh-Hans': '当行波沿弹簧向右传播时，每个标记质点也会从波源稳定地向右移动到另一端。',
      },
      verify: {
        en: 'Try: Track the highlighted marker particle in both Transverse and Longitudinal modes while the wave travels rightward.',
        'zh-Hant': '試試：在「橫波」及「縱波」模式下，盯緊已標記的單一質點，觀察波向右傳播時它的軌跡。',
        'zh-Hans': '试试：在“横波”和“纵波”模式下，盯紧被标记的单个质点，观察波向右传播时它的轨迹。',
      },
      explain: {
        en: 'A progressive wave transfers energy and waveform profile, NOT matter. Every particle merely oscillates back and forth about its own fixed equilibrium position.',
        'zh-Hant': '行進波只傳遞能量與波形，並不傳遞物質。每個質點只在其固定的平衡位置附近作往復振動。',
        'zh-Hans': '行波只传递能量与波形，并不迁移物质。每个质点只在其固定的平衡位置附近往复振动。',
      },
    },
    {
      answer: true,
      q: {
        en: 'In a longitudinal wave, a particle at the exact centre of a compression or a rarefaction has zero instantaneous displacement from its equilibrium position.',
        'zh-Hant': '在縱波中，正好位於密部中心或疏部中心的質點，其瞬時位移（偏離平衡位置）為零。',
        'zh-Hans': '在纵波中，正好位于密部中心或疏部中心的质点，其瞬时位移（偏离平衡位置）为零。',
      },
      verify: {
        en: 'Try: Switch to Longitudinal mode, pause when a compression passes the marked particle, and check its displacement arrow.',
        'zh-Hant': '試試：切換至「縱波」模式，待密部經過標記質點時暫停動畫，檢查該質點的位移箭頭。',
        'zh-Hans': '试试：切换到“纵波”模式，待密部经过标记质点时暂停动画，查看该质点的位移箭头。',
      },
      explain: {
        en: 'At a compression centre, particles to the left shift right (+s) and particles to the right shift left (−s), crowding around the central particle whose own displacement is s = 0 (with maximum speed).',
        'zh-Hant': '在密部中心，左側質點向右移（+s）、右側質點向左移（−s），向中間擠壓，而正中央質點本身的瞬時位移為 s = 0（同時速率最大）。',
        'zh-Hans': '在密部中心，左侧质点向右移（+s）、右侧质点向左移（−s），向中央聚拢，而正中心质点自身的瞬时位移为 s = 0（此时速率最大）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Doubling the amplitude A of a wave while keeping frequency f and wavelength λ fixed doubles the wave speed v.',
        'zh-Hant': '在頻率 f 與波長 λ 不變的情況下，把波的振幅 A 增至兩倍會令波速 v 亦增至兩倍。',
        'zh-Hans': '在频率 f 与波长 λ 不变的情况下，将波的振幅 A 增大为原来的两倍会使波速 v 也增大为两倍。',
      },
      verify: {
        en: 'Try: Double Amplitude A while watching Wave Speed v in the HUD and tracking a crest across the bench.',
        'zh-Hant': '試試：把「振幅 A」調大至原來的兩倍，觀察 HUD 的波速 v 及波峰橫越實驗台的速度。',
        'zh-Hans': '试试：把“振幅 A”调大到原来的两倍，观察 HUD 中的波速 v 以及波峰穿过实验台的速度。',
      },
      explain: {
        en: 'Wave speed v = fλ is governed by the medium, not the amplitude. Doubling A doubles the maximum particle oscillation speed (v_max = 2πfA) and quadruples wave energy, leaving v unchanged.',
        'zh-Hant': '波速 v = fλ 由介質決定，與振幅無關。振幅加倍只會令質點最大振動速率（v_max = 2πfA）加倍及能量增至四倍，波速 v 不變。',
        'zh-Hans': '波速 v = fλ 由介质决定，与振幅无关。振幅加倍只会使质点最大振动速率（v_max = 2πfA）加倍、能量增至四倍，波速 v 保持不变。',
      },
    },
    {
      answer: true,
      q: {
        en: 'The distance between two consecutive compressions in a longitudinal wave equals one wavelength λ, just as the distance between two consecutive crests does in a transverse wave.',
        'zh-Hant': '縱波中兩個相鄰密部之間的距離等於一個波長 λ，與橫波中兩個相鄰波峰之間的距離相同。',
        'zh-Hans': '纵波中两个相邻密部之间的距离等于一个波长 λ，与横波中两个相邻波峰之间的距离相同。',
      },
      verify: {
        en: 'Try: Use Side-by-Side mode and compare the spacing between adjacent crests (transverse) and adjacent compressions (longitudinal).',
        'zh-Hant': '試試：切換至「並排對比」模式，比較橫波相鄰波峰與縱波相鄰密部之間的間距。',
        'zh-Hans': '试试：切换到“并排对比”模式，比较横波相邻波峰与纵波相邻密部之间的间距。',
      },
      explain: {
        en: 'Wavelength λ is defined as the shortest distance between two successive in-phase points—crest to crest in a transverse wave, or compression centre to compression centre in a longitudinal wave.',
        'zh-Hant': '波長 λ 定義為兩個相鄰同相點之間的距離：橫波為波峰到波峰，縱波則為密部中心到相鄰密部中心。',
        'zh-Hans': '波长 λ 定义为两个相邻同相质点之间的距离：横波为波峰到波峰，纵波为密部中心到相邻密部中心。',
      },
    },
  ],

  waveGraphs: [
    {
      answer: false,
      q: {
        en: 'The horizontal distance between two adjacent peaks on a displacement–time (y–t) graph represents the wavelength λ of the wave.',
        'zh-Hant': '在位移—時間圖（y–t 圖）上，兩個相鄰波峰之間的橫軸距離代表波的波長 λ。',
        'zh-Hans': '在位移—时间图（y–t 图）上，两个相邻波峰之间的横轴距离代表波的波长 λ。',
      },
      verify: {
        en: 'Try: Compare the x-axis units of the y–x snapshot graph (m) and the y–t particle graph (s) in the Lab Graph panel.',
        'zh-Hant': '試試：打開實驗圖表，對比 y–x 波形快照圖（橫軸為 m）與 y–t 質點振動圖（橫軸為 s）的相鄰波峰間距。',
        'zh-Hans': '试试：打开实验图表，对比 y–x 波形图（横轴单位 m）与 y–t 振动图（横轴单位 s）的相邻波峰间距。',
      },
      explain: {
        en: 'Adjacent peaks on a y–t graph are separated by one period T (in seconds), not wavelength λ. Wavelength λ can only be read directly from a displacement–distance (y–x) graph.',
        'zh-Hant': 'y–t 圖上相鄰波峰的橫軸間距是週期 T（單位為秒），而非波長 λ。波長 λ 必須從位移—距離圖（y–x 圖）讀取。',
        'zh-Hans': 'y–t 图上相邻波峰的横轴间距是周期 T（单位为秒），而不是波长 λ。波长 λ 必须从位移—距离图（y–x 图）中读取。',
      },
    },
    {
      answer: true,
      q: {
        en: 'For a transverse wave travelling to the right, a particle at equilibrium (y = 0) on a downward-sloping part of the y–x graph is moving momentarily upward.',
        'zh-Hant': '對於向右傳播的橫波，在 y–x 圖中位於平衡位置（y = 0）且波形斜率為負（向右下方傾斜）的質點，此刻正向上運動。',
        'zh-Hans': '对于向右传播的横波，在 y–x 图中处于平衡位置（y = 0）且波形斜率为负（向右下方倾斜）的质点，此刻正向上运动。',
      },
      verify: {
        en: 'Try: Place a probe particle on a downward-sloping zero-crossing with wave direction rightward, then step or slowly play the animation.',
        'zh-Hant': '試試：在波向右傳播時，把探針質點放在向右下方傾斜的零點處，再慢速播放觀察其下一刻的移動方向。',
        'zh-Hans': '试试：在波向右传播时，把探针质点放在向右下方倾斜的零点处，然后慢速播放观察它下一刻的运动方向。',
      },
      explain: {
        en: 'Shift the waveform slightly to the right to see the next instant: the crest immediately to the left moves onto that point, carrying the particle upward (since v_y = −v · ∂y/∂x > 0 when ∂y/∂x < 0).',
        'zh-Hant': '把波形微微向右平移即可見下一瞬間的位置：原本在其左側的波峰即將抵達，故質點向上移動（因 v_y = −v·∂y/∂x，斜率為負時速度為正）。',
        'zh-Hans': '将波形微向右移即可看出下一瞬的位置：原本位于其左侧的波峰即将到达，因此该质点向上运动（v_y = −v·∂y/∂x > 0）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'On a longitudinal displacement–distance (s–x) graph (taking rightward displacement as positive), a compression always occurs at a positive peak (+s max).',
        'zh-Hant': '在縱波的位移—距離圖（s–x 圖，以向右位移為正）中，密部總是出現在正向波峰（+s 最大處）。',
        'zh-Hans': '在纵波的位移—距离图（s–x 图，以向右位移为正）中，密部总是出现在正向波峰（+s 最大处）。',
      },
      verify: {
        en: 'Try: Inspect the longitudinal s–x graph mode and compare where particles crowd together with the curve’s peaks and zero-crossings.',
        'zh-Hant': '試試：切換至縱波 s–x 圖模式，對照彈簧或質點最密集處位於曲線的波峰還是零點。',
        'zh-Hans': '试试：切换到纵波 s–x 图模式，对照质点最密集的位置对应曲线的波峰还是零点。',
      },
      explain: {
        en: 'A compression occurs where s = 0 with a negative slope (ds/dx < 0): particles on the left are shifted right (+s) and particles on the right are shifted left (−s), piling up at that zero-crossing.',
        'zh-Hant': '密部出現在 s = 0 且斜率為負（ds/dx < 0）處：左側質點向右移（+s），右側質點向左移（−s），正好擠壓在該零點位置。',
        'zh-Hans': '密部出现在 s = 0 且斜率为负（ds/dx < 0）处：左侧质点向右移（+s），右侧质点向左移（−s），正好聚拢在该零点处。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Two particles on a progressive wave separated by half a wavelength (Δx = λ/2) always oscillate in exact antiphase (Δφ = 180° or π rad).',
        'zh-Hant': '行進波上相距半個波長（Δx = λ/2）的兩個質點，其振動永遠完全反相（相位差 Δφ = 180° 或 π rad）。',
        'zh-Hans': '行波上相距半个波长（Δx = λ/2）的两个质点，其振动始终完全反相（相位差 Δφ = 180° 或 π rad）。',
      },
      verify: {
        en: 'Try: Drag Probe P and Probe Q until their separation Δx equals λ/2, and check Δφ and their y–t traces.',
        'zh-Hant': '試試：拖曳探針 P 與 Q 使間距 Δx = λ/2，查看相位差 Δφ 及兩者的 y–t 曲線。',
        'zh-Hans': '试试：拖动探针 P 与 Q 使间距 Δx = λ/2，查看相位差 Δφ 以及两者的 y–t 曲线。',
      },
      explain: {
        en: 'Since phase difference Δφ = 2π(Δx/λ), setting Δx = λ/2 yields Δφ = π rad (180°): whenever one particle is at a crest, the other is at a trough with opposite velocity.',
        'zh-Hant': '由相位差公式 Δφ = 2π(Δx/λ)，當 Δx = λ/2 時 Δφ = π rad（180°）：一者處於波峰時另一者必在波谷，位移與速度時刻相反。',
        'zh-Hans': '由相位差公式 Δφ = 2π(Δx/λ)，当 Δx = λ/2 时 Δφ = π rad（180°）：一个处于波峰时另一个必在波谷，位移与速度时刻相反。',
      },
    },
  ],

  waveSpeedString: [
    {
      answer: false,
      q: {
        en: 'Doubling the tension T in a stretched string doubles the wave speed v along the string.',
        'zh-Hant': '把繃緊弦線的張力 T 增加至原來的兩倍，弦上橫波的波速 v 亦會增至兩倍。',
        'zh-Hans': '把绷紧弦线的张力 T 增大为原来的两倍，弦上横波的波速 v 也会增大为两倍。',
      },
      verify: {
        en: 'Try: Double Tension T (e.g. from 20 N to 40 N, then to 80 N) while keeping linear density μ fixed, and read v.',
        'zh-Hant': '試試：保持線密度 μ 不變，把張力 T 由原本數值調至 2 倍及 4 倍，讀取波速 v 的變化。',
        'zh-Hans': '试试：保持线密度 μ 不变，把张力 T 调至原来的 2 倍和 4 倍，读取波速 v 的变化。',
      },
      explain: {
        en: 'Because v = √(T/μ), doubling T increases v by only √2 (≈ 1.41×). You must quadruple the tension (4T) to double the wave speed.',
        'zh-Hant': '由於 v = √(T/μ)，張力加倍只令波速增至 √2 倍（約 1.41 倍）；必須把張力增至 4 倍（4T），波速才會加倍。',
        'zh-Hans': '因为 v = √(T/μ)，张力加倍只能使波速增至 √2 倍（约 1.41 倍）；必须把张力增至 4 倍（4T），波速才会加倍。',
      },
    },
    {
      answer: false,
      q: {
        en: 'When a continuous wave crosses from a light string into a heavier string joined to it, both its wave speed v and its frequency f decrease.',
        'zh-Hant': '當連續波由較輕的繩進入相連的較重繩時，其波速 v 與頻率 f 均會減小。',
        'zh-Hans': '当连续波从较轻的绳进入相连的较重绳时，其波速 v 与频率 f 都会减小。',
      },
      verify: {
        en: 'Try: Set the right string heavier than the left string (μ₂ > μ₁) and compare f₁ vs. f₂ and λ₁ vs. λ₂ in the HUD.',
        'zh-Hant': '試試：把右側繩的線密度設得較大（μ₂ > μ₁），比較介面兩側的頻率 f₁、f₂ 與波長 λ₁、λ₂。',
        'zh-Hans': '试试：把右侧绳的线密度设得较大（μ₂ > μ₁），比较界面两侧的频率 f₁、f₂ 与波长 λ₁、λ₂。',
      },
      explain: {
        en: 'Frequency f is determined solely by the vibrating source and never changes across a boundary. In the heavier string (larger μ), v drops so wavelength λ = v/f shortens proportionally.',
        'zh-Hant': '頻率 f 完全由振源決定，跨越介面時永不改變。在較重繩（μ 較大）中波速 v 變慢，因此波長 λ = v/f 按比例縮短。',
        'zh-Hans': '频率 f 完全由波源决定，跨越界面时保持不变。在较重绳（μ 较大）中波速 v 减小，因此波长 λ = v/f 按比例缩短。',
      },
    },
    {
      answer: true,
      q: {
        en: 'A wave pulse travelling from a light string into a heavier string reflects inverted (180° phase change), while the transmitted pulse stays upright.',
        'zh-Hant': '脈衝由較輕的繩傳向較重的繩時，在介面反射回來的脈衝會上下倒置（相位改變 180°），而透射脈衝則保持正立。',
        'zh-Hans': '脉冲从较轻的绳传向较重的绳时，在界面反射回来的脉冲会倒置（相位突变 180°），而透射脉冲保持正立。',
      },
      verify: {
        en: 'Try: Send a pulse from a lighter left string (μ₁ < μ₂) into a heavier right string and watch the reflected and transmitted pulses.',
        'zh-Hant': '試試：在 μ₁ < μ₂（左輕右重）設定下發射脈衝，觀察反射脈衝與透射脈衝的上下方向。',
        'zh-Hans': '试试：在 μ₁ < μ₂（左轻右重）设置下发射脉冲，观察反射脉冲与透射脉冲的上下方向。',
      },
      explain: {
        en: 'A heavier string resists motion like a partially fixed end, inverting the reflected pulse (π phase shift). A transmitted pulse never undergoes phase inversion at a simple boundary.',
        'zh-Hant': '較重的繩慣性較大，介面表現如半固定端，令反射脈衝倒置（π 相移）；透射波在單純介面則永不反相。',
        'zh-Hans': '较重的绳惯性较大，界面相当于半固定端，使反射脉冲倒置（π 相移）；而透射脉冲在简单界面永远不反相。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When a continuous wave passes from a heavier string into a lighter string under the same tension, both its wave speed v and wavelength λ increase.',
        'zh-Hant': '在相同張力下，當連續波由較重的繩傳入較輕的繩時，其波速 v 與波長 λ 都會增大。',
        'zh-Hans': '在相同张力下，当连续波从较重的绳传入较轻的绳时，其波速 v 与波长 λ 都会增大。',
      },
      verify: {
        en: 'Try: Set μ₁ > μ₂ (heavy to light) and observe the wider crest spacing and higher wave speed in the right section.',
        'zh-Hant': '試試：設定 μ₁ > μ₂（左重右輕），觀察右側較輕繩中的波速與波峰間距（波長）。',
        'zh-Hans': '试试：设置 μ₁ > μ₂（左重右轻），观察右侧较轻绳中的波速与波峰间距（波长）。',
      },
      explain: {
        en: 'Both segments share the same tension T, so smaller linear mass density μ₂ gives a faster speed v₂ = √(T/μ₂). Since f is unchanged, λ₂ = v₂/f becomes longer.',
        'zh-Hant': '兩段繩張力 T 相同，右側線密度 μ₂ 較小，故波速 v₂ = √(T/μ₂) 較快；頻率 f 不變，因此波長 λ₂ = v₂/f 變長。',
        'zh-Hans': '两段绳张力 T 相同，右侧线密度 μ₂ 较小，因此波速 v₂ = √(T/μ₂) 较快；频率 f 不变，所以波长 λ₂ = v₂/f 变长。',
      },
    },
  ],

  pulseSuperposition: [
    {
      answer: false,
      q: {
        en: 'When two identical opposite pulses meet head-on and cancel to a flat horizontal line, their energy is destroyed and the pulses vanish permanently.',
        'zh-Hant': '當兩個大小相等、方向相反的脈衝迎面相遇並抵消成一條水平直線時，它們的能量已被消滅，脈衝會永久消失。',
        'zh-Hans': '当两个大小相等、方向相反的脉冲迎面相遇并抵消成一条水平直线时，它们的能量被消灭，脉冲会永久消失。',
      },
      verify: {
        en: 'Try: Launch opposite-polarity pulses (one crest, one trough) toward each other and watch what emerges after the flat instant.',
        'zh-Hant': '試試：發射兩個正負相反（一峰一谷）的對向脈衝，觀察它們抵消變平之後的情況。',
        'zh-Hans': '试试：发射两个极性相反（一峰一谷）的对向脉冲，观察它们抵消变平之后的情形。',
      },
      explain: {
        en: 'Pulses pass straight through one another unchanged. At the moment of flat cancellation, elastic potential energy is momentarily zero because all wave energy is stored as kinetic energy of the moving string.',
        'zh-Hant': '兩脈衝會互不干擾地彼此穿透並保持原狀。抵消變平的一瞬間彈性勢能為零，但全部能量皆以繩上質點的動能形式保存。',
        'zh-Hans': '两脉冲会互不干扰地彼此穿过并保持原状。抵消变平的瞬间弹性势能为零，全部能量以绳上质点的动能形式守恒。',
      },
    },
    {
      answer: true,
      q: {
        en: 'At every instant while two pulses overlap on the same string, the resultant displacement at each point equals the algebraic sum of the individual pulse displacements.',
        'zh-Hant': '在兩個脈衝重疊的任何時刻，弦上每一點的合位移都等於兩個獨立脈衝在該點位移的代數和。',
        'zh-Hans': '在两个脉冲重叠的任何时刻，绳上每一点的合位移都等于两个独立脉冲在该点位移的代数和。',
      },
      verify: {
        en: 'Try: Enable the ghost/component pulse overlay and pause during overlap to verify y = y₁ + y₂ at several x positions.',
        'zh-Hant': '試試：顯示兩個分脈衝虛線，在重疊期間暫停動畫，於不同位置驗證合位移 y = y₁ + y₂。',
        'zh-Hans': '试试：显示两个分脉冲虚线，在重叠期间暂停动画，在不同位置验证合位移 y = y₁ + y₂。',
      },
      explain: {
        en: 'This is the Principle of Superposition: for linear waves in the same medium, y_total(x, t) = y₁(x, t) + y₂(x, t), giving constructive buildup for same-sign pulses and destructive cancellation for opposite-sign pulses.',
        'zh-Hant': '這正是波的疊加原理：同一介質中線性波的合位移 y_total(x, t) = y₁(x, t) + y₂(x, t)，同向疊加增強，反向疊加抵消。',
        'zh-Hans': '这正是波的叠加原理：同一介质中线性波的合位移 y_total(x, t) = y₁(x, t) + y₂(x, t)，同向叠加相长，反向叠加相消。',
      },
    },
    {
      answer: true,
      q: {
        en: 'A crest reflecting off a fixed end returns inverted as a trough (180° phase change), whereas a crest reflecting off a free ring end returns upright (0° phase change).',
        'zh-Hant': '波峰在固定端反射後會倒置成波谷（相位改變 180°），而在自由環端反射後則仍保持正立波峰（相位改變 0°）。',
        'zh-Hans': '波峰在固定端反射后会倒置为波谷（相位突变 180°），而在自由环端反射后仍保持正立波峰（无相位突变）。',
      },
      verify: {
        en: 'Try: Switch the boundary condition between Fixed End and Free End and fire a single upright pulse.',
        'zh-Hant': '試試：分別切換右端為「固定端」與「自由端」，各發射一個正向脈衝觀察反射波形。',
        'zh-Hans': '试试：分别切换右端为“固定端”与“自由端”，各发射一个正向脉冲观察反射波形。',
      },
      explain: {
        en: 'A fixed clamp exerts an equal and opposite downward reaction force on the arriving crest, inverting it (π phase shift). A free ring rides up to 2A and pulls the string back up without inverting the pulse.',
        'zh-Hant': '固定端對到達的波峰施以向下的反作用力，令反射波倒置（π 相移）；自由環不受垂向約束，上升至 2A 後直接把波形正立反射回去。',
        'zh-Hans': '固定端对到达的波峰施加向下的反作用力，使反射波倒置（π 相移）；自由环可自由升至 2A，反射时不发生倒置。',
      },
    },
    {
      answer: false,
      q: {
        en: 'At the exact instant two equal opposite pulses cancel out completely to a flat string, every particle along the string has zero instantaneous velocity.',
        'zh-Hant': '當兩個等大反向的脈衝剛好完全抵消令繩變平的瞬間，繩上每個質點的瞬時速度都為零。',
        'zh-Hans': '当两个等大反向的脉冲恰好完全抵消使绳变平的瞬间，绳上每个质点的瞬时速度都为零。',
      },
      verify: {
        en: 'Try: Watch the velocity arrows (or step one frame past exact cancellation) when a crest and an identical trough meet.',
        'zh-Hant': '試試：觀察正負等大脈衝剛好重疊變平時的速度箭頭，或單步推進一格查看各點如何運動。',
        'zh-Hans': '试试：观察正负等大脉冲恰好重叠变平时的速度箭头，或单步推进一帧查看各质点的运动。',
      },
      explain: {
        en: 'Although resultant displacement is y = 0 everywhere at that instant, the transverse particle velocities of the two opposing waves add together—carrying kinetic energy so the pulses re-emerge immediately after.',
        'zh-Hant': '雖然該瞬間合位移 y 處處為零，但兩列反向脈衝的質點橫向速度卻互相疊加而不為零，正是這股動能令脈衝隨後重新現身。',
        'zh-Hans': '虽然该瞬间各点合位移 y = 0，但两列反向脉冲的质点横向速度反而同向叠加，正是这部分动能使脉冲在下一刻重新出现。',
      },
    },
  ],

  // ─── Group 2: 2D Wavefronts & Standing Waves ─────────────────────────

  rippleTankWavefronts: [
    {
      answer: false,
      q: {
        en: 'When straight water waves travel from deep water into a shallow region, their frequency f decreases because the waves slow down.',
        'zh-Hant': '當直線水波從深水區傳入淺水區時，由於波速減慢，其頻率 f 亦會隨之降低。',
        'zh-Hans': '当直线水波从深水区传入浅水区时，由于波速减慢，其频率 f 也会随之降低。',
      },
      verify: {
        en: 'Try: Select the Refraction (Shallow Shelf) mode and compare f, v, and λ in the deep and shallow zones.',
        'zh-Hant': '試試：選擇「折射（淺水區）」模式，比較深水區與淺水區的頻率 f、波速 v 與波長 λ。',
        'zh-Hans': '试试：选择“折射（浅水区）”模式，比较深水区与浅水区的频率 f、波速 v 与波长 λ。',
      },
      explain: {
        en: 'Wave frequency f is fixed purely by the oscillating dipper and never changes on refraction. Because speed v drops in shallow water, the wavelength λ = v/f shortens proportionally.',
        'zh-Hant': '頻率 f 完全由起波器（振動棒）決定，折射時永不改變。淺水區波速 v 變慢，因此波長 λ = v/f 按比例縮短。',
        'zh-Hans': '频率 f 完全由波源（振动条）决定，折射时保持不变。浅水区波速 v 减小，因此波长 λ = v/f 按比例缩短。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When plane water wavefronts cross obliquely from deep water into shallow water, the wave direction bends toward the normal and the wavefronts crowd closer together.',
        'zh-Hant': '當平面水波斜向由深水區進入淺水區時，波的傳播方向會偏向法線，且波前間距變窄。',
        'zh-Hans': '当平面水波斜向由深水区进入浅水区时，波的传播方向会偏向法线，且波前间距变窄。',
      },
      verify: {
        en: 'Try: Tilt the shallow-water boundary in Refraction mode and compare θ₁ (deep) with θ₂ (shallow) and wavefront spacing.',
        'zh-Hant': '試試：在折射模式下傾斜淺水區邊界，對比深水區入射角 θ₁、淺水區折射角 θ₂ 與波前間距。',
        'zh-Hans': '试试：在折射模式下倾斜浅水区边界，对比深水区入射角 θ₁、浅水区折射角 θ₂ 及波前间距。',
      },
      explain: {
        en: 'By Snell’s law for waves, sin θ₁ / sin θ₂ = v₁ / v₂ = λ₁ / λ₂. Since shallow water is slower (v₂ < v₁), we get θ₂ < θ₁ (bending toward the normal) and λ₂ < λ₁.',
        'zh-Hant': '根據波的折射定律 sin θ₁ / sin θ₂ = v₁ / v₂ = λ₁ / λ₂，淺水區波速較慢（v₂ < v₁），故 θ₂ < θ₁（偏向法線）且 λ₂ < λ₁。',
        'zh-Hans': '根据波的折射定律 sin θ₁ / sin θ₂ = v₁ / v₂ = λ₁ / λ₂，浅水区波速较慢（v₂ < v₁），故 θ₂ < θ₁（偏向法线）且 λ₂ < λ₁。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When plane water waves reflect off a flat straight barrier, the angle of reflection equals the angle of incidence, while speed, frequency, and wavelength remain unchanged.',
        'zh-Hant': '當平面水波在平直反射板發生反射時，反射角等於入射角，而波速、頻率與波長皆維持不變。',
        'zh-Hans': '当平面水波在平直反射板发生反射时，反射角等于入射角，且波速、频率与波长均保持不变。',
      },
      verify: {
        en: 'Try: Switch to Flat Reflection mode, vary the barrier angle, and check θ_i, θ_r, and the wavefront spacing before and after reflection.',
        'zh-Hant': '試試：切換至「平面反射」模式並改變反射板角度，核對入射角、反射角及反射前後的波長。',
        'zh-Hans': '试试：切换到“平面反射”模式并改变反射板角度，核对入射角、反射角以及反射前后的波长。',
      },
      explain: {
        en: 'Reflection happens in the same uniform-depth water, so v, f, and λ cannot change; rays (perpendicular to wavefronts) obey the law of reflection θ_r = θ_i.',
        'zh-Hant': '反射發生在同一勻深水層中，因此 v、f、λ 皆不變；垂直於波前的波線遵從反射定律 θ_r = θ_i。',
        'zh-Hans': '反射发生在同一均匀深度的水中，因此 v、f、λ 均不变；垂直于波前的波线遵循反射定律 θ_r = θ_i。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Parallel plane wavefronts striking a concave curved barrier reflect as diverging wavefronts that spread away from the barrier.',
        'zh-Hant': '平行平面波前撞擊凹面反射板後，會反射成向外發散的波前。',
        'zh-Hans': '平行平面波前撞击凹面反射板后，会反射成向外发散的波前。',
      },
      verify: {
        en: 'Try: Switch to Concave Barrier mode (and compare with Convex) to see whether reflected wavefronts converge to a focus or diverge.',
        'zh-Hant': '試試：切換至「凹面反射鏡」模式（並與凸面比較），觀察反射波前是會聚於焦點還是向外發散。',
        'zh-Hans': '试试：切换到“凹面反射镜”模式（并与凸面对比），观察反射波前是会聚于焦点还是向外发散。',
      },
      explain: {
        en: 'A concave barrier converges parallel plane wavefronts inward toward a real focal point F (just like a concave mirror focuses light), whereas a convex barrier causes reflected wavefronts to diverge.',
        'zh-Hant': '凹面反射板會把平行平面波前向內會聚至實焦點 F（與凹面鏡聚光原理相同）；凸面反射板才會令波前發散。',
        'zh-Hans': '凹面反射板会把平行平面波前向内会聚至实焦点 F（与凹面镜聚光原理相同）；凸面反射板才会使波前发散。',
      },
    },
  ],

  rippleDiffraction: [
    {
      answer: true,
      q: {
        en: 'Diffraction of plane water waves through a gap is most pronounced (nearly semicircular spreading) when the gap width a is comparable to or smaller than the wavelength λ.',
        'zh-Hant': '當窄縫寬度 a 與波長 λ 相近或更小時，平面水波穿過窄縫後的繞射現象最明顯（呈近乎半圓形擴散）。',
        'zh-Hans': '当狭缝宽度 a 与波长 λ 相近或更小时，平面水波穿过狭缝后的衍射现象最明显（呈近乎半圆形扩散）。',
      },
      verify: {
        en: 'Try: Shrink the Gap Width a until a ≤ λ, then widen it to a ≫ λ, and compare how far the wavefronts bend into the shadow region.',
        'zh-Hant': '試試：把「縫寬 a」縮小至 a ≤ λ，再放大至 a ≫ λ，對比波前彎入幾何陰影區的程度。',
        'zh-Hans': '试试：把“缝宽 a”缩小到 a ≤ λ，再放大到 a ≫ λ，对比波前绕入几何阴影区的程度。',
      },
      explain: {
        en: 'Diffraction strength depends on the ratio λ/a. When a ≤ λ, waves spread smoothly into almost circular arcs; when a ≫ λ, waves pass mostly straight ahead with only mild bending at the edges.',
        'zh-Hant': '繞射程度取決於比值 λ/a。當 a ≤ λ 時波前幾乎以半圓形向各方向擴散；當 a ≫ λ 時波主要直線前進，只在邊緣輕微彎曲。',
        'zh-Hans': '衍射程度取决于比值 λ/a。当 a ≤ λ 时波前几乎呈半圆形向四周扩散；当 a ≫ λ 时波主要直线传播，仅在边缘轻微弯曲。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Squeezing through a very narrow gap stretches the water waves, increasing their wavelength λ and lowering their wave speed v.',
        'zh-Hant': '水波穿過極窄的縫隙時會被拉長，導致其波長 λ 增大且波速 v 減慢。',
        'zh-Hans': '水波穿过很窄的狭缝时会被拉长，导致其波长 λ 增大且波速 v 减慢。',
      },
      verify: {
        en: 'Try: Compare the crest-to-crest spacing before and after a narrow gap (a ≈ λ) and check λ and v in the HUD.',
        'zh-Hant': '試試：在窄縫（a ≈ λ）前後量度波峰間距，並查看 HUD 中的波長 λ 與波速 v。',
        'zh-Hans': '试试：在狭缝（a ≈ λ）前后测量波峰间距，并查看 HUD 中的波长 λ 与波速 v。',
      },
      explain: {
        en: 'Diffraction changes only the direction of travel and spreads wave energy over a wider arc (reducing amplitude). Because water depth and source frequency stay uniform, v, f, and λ are strictly unchanged.',
        'zh-Hant': '繞射只改變傳播方向並令能量分散至更廣弧面（使振幅減小）；由於水深及波源頻率均不變，v、f、λ 完全維持不變。',
        'zh-Hans': '衍射只改变传播方向并使能量分散到更宽的弧面上（振幅减小）；由于水深与波源频率不变，v、f、λ 保持完全不变。',
      },
    },
    {
      answer: true,
      q: {
        en: 'For a fixed gap width a in uniform-depth water, increasing the dipper frequency f reduces the amount of diffraction spreading.',
        'zh-Hant': '在水深均勻且縫寬 a 固定的情況下，提高起波器頻率 f 會令繞射擴散程度減弱。',
        'zh-Hans': '在水深均匀且缝宽 a 固定的情况下，提高波源频率 f 会使衍射扩散程度减弱。',
      },
      verify: {
        en: 'Try: Keep Gap Width a constant and raise Frequency f from low to high while watching the angular spread behind the slit.',
        'zh-Hant': '試試：保持「縫寬 a」不變，把「頻率 f」由低調高，觀察縫後波形的展開角度。',
        'zh-Hans': '试试：保持“缝宽 a”不变，将“频率 f”从低调高，观察狭缝后波形的扩散角度。',
      },
      explain: {
        en: 'Higher frequency f gives a shorter wavelength λ = v/f, decreasing the ratio λ/a—so the gap is now more wavelengths wide and waves spread less.',
        'zh-Hant': '頻率 f 升高會令波長 λ = v/f 變短，導致比值 λ/a 變小，狹縫相對而言變「寬」了，因此繞射角度縮小。',
        'zh-Hans': '频率 f 升高会使波长 λ = v/f 变短，导致比值 λ/a 变小，狭缝相对变“宽”，因此衍射扩散减弱。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Plane waves hitting a small obstacle much narrower than λ leave a long, sharp, completely calm shadow zone behind it.',
        'zh-Hant': '平面波遇上寬度遠小於波長 λ 的小障礙物時，會在障礙物後方留下長而清晰、完全平靜的陰影區。',
        'zh-Hans': '平面波遇到宽度远小于波长 λ 的小障碍物时，会在障碍物后方留下长而清晰、完全平静的阴影区。',
      },
      verify: {
        en: 'Try: Switch to Obstacle mode and compare a small obstacle (width ≤ λ) with a wide obstacle (width ≫ λ).',
        'zh-Hant': '試試：切換至「障礙物」模式，比較窄障礙物（寬度 ≤ λ）與寬障礙物（寬度 ≫ λ）後方的波紋。',
        'zh-Hans': '试试：切换到“障碍物”模式，比较窄障碍物（宽度 ≤ λ）与宽障碍物（宽度 ≫ λ）后方的波纹。',
      },
      explain: {
        en: 'When an obstacle is smaller than or comparable to λ, waves bend strongly around both edges and quickly reform behind it, leaving almost no shadow. A clear shadow zone forms only when the obstacle is much wider than λ.',
        'zh-Hant': '當障礙物寬度小於或接近 λ 時，波會強烈繞過兩側並在後方迅速重新接合，幾乎不留陰影；只有障礙物遠寬於 λ 時才會形成明顯陰影區。',
        'zh-Hans': '当障碍物宽度小于或接近 λ 时，波会强烈绕过两侧并在后方迅速汇合，几乎没有阴影区；只有障碍物远宽于 λ 时才会出现明显阴影区。',
      },
    },
  ],

  rippleInterference: [
    {
      answer: true,
      q: {
        en: 'For two coherent point sources oscillating in phase, every point where the path difference |S₁P − S₂P| equals nλ (0, λ, 2λ, …) lies on an antinodal line of constructive interference.',
        'zh-Hant': '對兩個同相的相干點波源而言，凡程差 |S₁P − S₂P| 等於波長整數倍 nλ（0, λ, 2λ, …）的點，皆位於建設性干涉的波腹線上。',
        'zh-Hans': '对两个同相的相干点波源而言，凡波程差 |S₁P − S₂P| 等于波长整数倍 nλ（0, λ, 2λ, …）的点，都位于相长干涉的波腹线上。',
      },
      verify: {
        en: 'Try: Keep Phase Difference Δφ = 0° and drag the probe P onto the central line (0λ) and the first bright/high-amplitude band (1λ).',
        'zh-Hant': '試試：保持波源相位差 Δφ = 0°，把探針 P 移至中央線（0λ）及第一條強振動帶（1λ），核對程差讀數。',
        'zh-Hans': '试试：保持波源相位差 Δφ = 0°，把探针 P 移到中垂线（0λ）及第一条强振动带（1λ），核对波程差读数。',
      },
      explain: {
        en: 'In-phase waves travelling paths that differ by an integer number of wavelengths arrive in phase (crest meets crest, trough meets trough), producing maximum oscillation amplitude along antinodal hyperbolas.',
        'zh-Hant': '同相波源發出的兩列波若程差為 nλ，到達該點時依然同相（峰遇峰、谷遇谷），疊加形成最大振幅的波腹線。',
        'zh-Hans': '同相波源发出的两列波若波程差为 nλ，到达该点时依然同相（峰遇峰、谷遇谷），叠加形成振幅最大的波腹线。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Along a nodal line of destructive interference, the water surface oscillates violently between extra-high crests and extra-deep troughs.',
        'zh-Hant': '沿著破壞性干涉的波節線，水面會在極高波峰與極深波谷之間劇烈振盪。',
        'zh-Hans': '沿着相消干涉的波节线，水面会在极高波峰与极深波谷之间剧烈振荡。',
      },
      verify: {
        en: 'Try: Move the water probe onto a nodal line where path difference is 0.5λ or 1.5λ and watch the probe oscillation amplitude.',
        'zh-Hant': '試試：把水面探針移至程差為 0.5λ 或 1.5λ 的波節線上，觀察探針處水面的振動幅度。',
        'zh-Hans': '试试：把水面探针移至波程差为 0.5λ 或 1.5λ 的波节线上，观察探针处水面的振动幅度。',
      },
      explain: {
        en: 'Along a nodal line (path difference (n + ½)λ for in-phase sources), a crest from S₁ always arrives with a trough from S₂, continuously cancelling so the water remains nearly calm (minimum amplitude).',
        'zh-Hant': '在波節線上（同相波源程差為 (n + ½)λ），來自 S₁ 的波峰永遠與來自 S₂ 的波谷同時抵達，持續相消令水面幾乎保持平靜。',
        'zh-Hans': '在波节线上（同相波源波程差为 (n + ½)λ），来自 S₁ 的波峰始终与来自 S₂ 的波谷同时到达，持续相消使水面几乎保持平静。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Increasing the dipper frequency f (which shortens λ) while keeping source separation d fixed packs more nodal and antinodal lines closer together.',
        'zh-Hant': '在波源間距 d 不變時，提高波源頻率 f（令波長 λ 變短）會令波節線與波腹線排得更密、數目增多。',
        'zh-Hans': '在波源间距 d 不变时，提高波源频率 f（使波长 λ 变短）会使波节线与波腹线排得更密、数量增多。',
      },
      verify: {
        en: 'Try: Keep source separation d fixed, raise Frequency f, and count the visible nodal lines radiating across the tank.',
        'zh-Hant': '試試：固定波源間距 d，調高頻率 f，數一數水波槽中向外輻射的波節線數目與間距。',
        'zh-Hans': '试试：固定波源间距 d，调高频率 f，数一数水波槽中向外辐射的波节线数目和间距。',
      },
      explain: {
        en: 'Since path difference satisfies d sin θ = nλ, reducing λ shrinks the angular spacing Δθ ≈ λ/d between neighbouring lines and increases the maximum integer order n_max ≤ d/λ.',
        'zh-Hant': '由干涉條件 d sin θ = nλ，波長 λ 縮短會減小相鄰條紋角距 Δθ ≈ λ/d，並提高最大階數 n_max ≤ d/λ，令條紋更密更多。',
        'zh-Hans': '由干涉条件 d sin θ = nλ，波长 λ 缩短会减小相邻条纹角距 Δθ ≈ λ/d，并增大最大级次 n_max ≤ d/λ，使条纹更密更多。',
      },
    },
    {
      answer: true,
      q: {
        en: 'If the two dippers are switched from in-phase (0°) to antiphase (180°), the central perpendicular bisector (path difference = 0) turns from an antinodal line into a nodal line.',
        'zh-Hant': '若把兩個起波器由同相（0°）切換為反相（180°），中央垂直平分線（程差 = 0）會由波腹線變成波節線。',
        'zh-Hans': '若把两个波源从同相（0°）切换为反相（180°），中央垂直平分线（波程差 = 0）会从波腹线变成波节线。',
      },
      verify: {
        en: 'Try: Change Source Phase Difference from 0° to 180° and watch the central line midway between S₁ and S₂.',
        'zh-Hant': '試試：把「波源相位差」由 0° 調至 180°，觀察 S₁ 與 S₂ 正中央那條線的變化。',
        'zh-Hans': '试试：把“波源相位差”从 0° 调至 180°，观察 S₁ 与 S₂ 正中央那条线的变化。',
      },
      explain: {
        en: 'At the midpoint, both waves travel equal distances (Δr = 0), so they arrive with their initial 180° phase difference intact—cancelling destructively right down the centre and swapping all nodal and antinodal lines.',
        'zh-Hant': '中線上兩波所走距離相等（Δr = 0），抵達時仍保持初始 180° 反相，因而在正中央發生破壞性干涉，全部波節線與波腹線互換。',
        'zh-Hans': '中垂线上两波路程相等（Δr = 0），到达时仍保持初始 180° 反相，因此在正中央发生相消干涉，所有波节线与波腹线互换。',
      },
    },
  ],

  standingString: [
    {
      answer: false,
      q: {
        en: 'On a stationary wave along a stretched string, the distance between two consecutive nodes equals one full wavelength λ.',
        'zh-Hant': '在繃緊弦線的駐波上，兩個相鄰波節之間的距離等於一個完整波長 λ。',
        'zh-Hans': '在绷紧弦线的驻波上，两个相邻波节之间的距离等于一个完整波长 λ。',
      },
      verify: {
        en: 'Try: Tune to the 2nd harmonic (n = 2, two loops) on string length L and compare the node-to-node distance with λ in the HUD.',
        'zh-Hant': '試試：調至第 2 諧波（n = 2，兩個波環），對照相鄰波節距離與 HUD 顯示的波長 λ。',
        'zh-Hans': '试试：调至第 2 谐波（n = 2，两个波环），对照相邻波节间距与 HUD 显示的波长 λ。',
      },
      explain: {
        en: 'Adjacent nodes are separated by HALF a wavelength (λ/2), not a full wavelength! One full wavelength spans two adjacent loops (three consecutive nodes).',
        'zh-Hant': '相鄰兩個波節之間的距離是半個波長（λ/2），並非一個波長！一個完整波長包含兩個相鄰波環（三個連續波節）。',
        'zh-Hans': '相邻两个波节之间的距离是半个波长（λ/2），而不是一个波长！一个完整波长跨越两个相邻波环（三个连续波节）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'In a stationary wave on a string, all particles between two adjacent nodes oscillate in phase with one another, and 180° out of phase with particles in the neighbouring loop.',
        'zh-Hant': '在弦上駐波中，位於同一波環內（兩相鄰波節之間）的所有質點彼此同相振動，並與相鄰波環的質點反相（相差 180°）。',
        'zh-Hans': '在弦上驻波中，位于同一波环内（两相邻波节之间）的所有质点彼此同相振动，并与相邻波环中的质点反相（相差 180°）。',
      },
      verify: {
        en: 'Try: Select n = 3 (three loops) in slow motion and watch whether particles in the same loop reach maximum displacement simultaneously.',
        'zh-Hant': '試試：選取第 3 諧波（n = 3）並開啟慢動作，觀察同一波環內及相鄰波環的質點是否同時達至最高與最低點。',
        'zh-Hans': '试试：选择第 3 谐波（n = 3）并开启慢动作，观察同一波环内及相邻波环的质点是否同时达到波峰与波谷。',
      },
      explain: {
        en: 'Unlike a progressive wave where phase shifts smoothly along x, the stationary wave equation y = 2A sin(kx) cos(ωt) gives the same sign (0° phase difference) across each loop and reverses sign (180° shift) across every node.',
        'zh-Hant': '與行進波相位隨距離連續變化不同，駐波方程 y = 2A sin(kx) cos(ωt) 令同一波環內各點正負號一致（0° 同相），每跨越一個波節便反號（180° 反相）。',
        'zh-Hans': '与行波相位随位置连续变化不同，驻波方程 y = 2A sin(kx) cos(ωt) 使同一波环内各点符号一致（0° 同相），每跨过一个波节便反号（180° 反相）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When two identical progressive waves of amplitude A travel in opposite directions to form a stationary wave, the antinodes oscillate with amplitude 2A while the nodes remain permanently at rest.',
        'zh-Hant': '當兩列振幅均為 A、方向相反的相同行進波疊加形成駐波時，波腹的振幅為 2A，而波節則永久靜止不動。',
        'zh-Hans': '当两列振幅均为 A、方向相反的相同行波叠加形成驻波时，波腹的振幅为 2A，而波节则始终静止不动。',
      },
      verify: {
        en: 'Try: Toggle the two travelling component waves on and compare their individual peak height A with the resultant antinode height 2A.',
        'zh-Hant': '試試：顯示兩列相向傳播的行進分波，比較單列波峰高度 A 與合成駐波波腹高度 2A。',
        'zh-Hans': '试试：显示两列相向传播的行进分波，比较单列波峰高度 A 与合成驻波波腹高度 2A。',
      },
      explain: {
        en: 'At antinodes the two counter-propagating waves repeatedly meet crest-on-crest (+2A) and trough-on-trough (−2A); at nodes they always arrive in exact antiphase, cancelling to zero at every instant.',
        'zh-Hant': '在波腹處，兩列反向行波週期性地峰峰相遇（+2A）與谷谷相遇（−2A）；在波節處則時刻反相抵消，位移恆為零。',
        'zh-Hans': '在波腹处，两列反向行波周期性地峰峰相遇（+2A）与谷谷相遇（−2A）；在波节处则时刻反相抵消，位移恒为零。',
      },
    },
    {
      answer: false,
      q: {
        en: 'A stationary wave steadily transfers net wave energy from the vibrator at one end of the string to the pulley at the other end.',
        'zh-Hant': '駐波會從弦線一端的振動器持續地向另一端的滑輪淨傳遞波的能量。',
        'zh-Hans': '驻波会从弦线一端的振动器持续地向另一端的滑轮净传递波的能量。',
      },
      verify: {
        en: 'Try: Observe the wave profile of an established harmonic mode—notice the crests rise and fall in place without advancing along the string.',
        'zh-Hant': '試試：觀察已建立的駐波諧波波形，留意波峰只在原地上下起伏而不沿弦線前進。',
        'zh-Hans': '试试：观察已形成的驻波谐波波形，注意波峰只在原地上下起伏而不沿弦线前进。',
      },
      explain: {
        en: 'In an ideal stationary wave, equal energy fluxes travel left and right, so net energy transfer along the string is zero—energy stays trapped locally between adjacent nodes, swapping between kinetic and elastic potential energy.',
        'zh-Hant': '理想駐波中向左與向右傳遞的能量通量相等，故沿弦的淨能量傳遞為零；能量被困於相鄰波節之間，在動能與彈性勢能間往復轉換。',
        'zh-Hans': '理想驻波中向左与向右传递的能量通量相等，因此沿弦的净能量传递为零；能量被局域在相邻波节之间，在动能与弹性势能间往复转换。',
      },
    },
  ],

  airColumns: [
    {
      answer: false,
      q: {
        en: 'An air column closed at one end and open at the other can resonate at every integer multiple of its fundamental frequency (f₁, 2f₁, 3f₁, 4f₁, …).',
        'zh-Hant': '一端封閉、一端開口的空氣柱可以在基頻的所有整數倍頻率（f₁, 2f₁, 3f₁, 4f₁, …）下產生共振。',
        'zh-Hans': '一端封闭、一端开口的空气柱可以在基频的所有整数倍频率（f₁, 2f₁, 3f₁, 4f₁, …）下发生共振。',
      },
      verify: {
        en: 'Try: Select Closed Pipe (one end closed) and step through the allowed resonance harmonics in the simulator.',
        'zh-Hant': '試試：選擇「閉管（一端封閉）」模式，逐一檢視模擬器中允許出現的共振諧波頻率比。',
        'zh-Hans': '试试：选择“闭管（一端封闭）”模式，逐一查看模拟器中允许出现的共振谐波频率比。',
      },
      explain: {
        en: 'Because the closed end must be a displacement node (N) and the open end a displacement antinode (A), only an odd number of quarter-wavelengths fit (L = (2k − 1)λ/4), so ONLY odd harmonics (f₁, 3f₁, 5f₁, …) exist.',
        'zh-Hant': '閉管封閉端必為位移波節（N）、開口端必為位移波腹（A），管長須滿足 L = (2k − 1)λ/4，因此只存在奇數次諧波（f₁, 3f₁, 5f₁, …），偶數次諧波缺失。',
        'zh-Hans': '闭管封闭端必为位移波节（N）、开口端必为位移波腹（A），管长满足 L = (2k − 1)λ/4，因此只存在奇数次谐波（f₁, 3f₁, 5f₁, …），没有偶数次谐波。',
      },
    },
    {
      answer: true,
      q: {
        en: 'An open–open pipe has a fundamental frequency twice as high as a closed–open pipe of the same effective length L.',
        'zh-Hant': '在相同有效管長 L 下，兩端開口管（開管）的基頻是一端封閉管（閉管）基頻的兩倍。',
        'zh-Hans': '在相同有效管长 L 下，两端开口管（开管）的基频是一端封闭管（闭管）基频的两倍。',
      },
      verify: {
        en: 'Try: Keep pipe length L fixed, switch between Open Pipe and Closed Pipe at the fundamental mode, and compare f₁.',
        'zh-Hant': '試試：固定管長 L，於基頻模式在「開管」與「閉管」之間切換，比較兩者的基頻 f₁。',
        'zh-Hans': '试试：固定管长 L，在基频模式下切换“开管”与“闭管”，比较两者的基频 f₁。',
      },
      explain: {
        en: 'In the fundamental mode, an open pipe holds λ/2 (f₁ = v/2L), whereas a closed pipe holds only λ/4 (f₁ = v/4L). Thus the open pipe sounds exactly one octave higher (2× frequency).',
        'zh-Hant': '基頻時，開管容納半個波長 λ/2（f₁ = v/2L），閉管只容納四分之一個波長 λ/4（f₁ = v/4L），故開管基頻正好高一倍（高一個八度）。',
        'zh-Hans': '基频时，开管容纳半个波长 λ/2（f₁ = v/2L），闭管只容纳四分之一个波长 λ/4（f₁ = v/4L），因此开管基频恰好高一倍（高一个八度）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'At the closed end of a resonating pipe, air molecules have zero displacement (a displacement node) while the air pressure fluctuates by the largest amount (a pressure antinode).',
        'zh-Hant': '在共振管封閉端，空氣分子的位移為零（位移波節），而該處的氣壓變化幅度最大（氣壓波腹）。',
        'zh-Hans': '在共振管封闭端，空气分子的位移为零（位移波节），而该处的气压变化幅度最大（气压波腹）。',
      },
      verify: {
        en: 'Try: Toggle between Displacement wave and Pressure variation views in Closed Pipe mode and inspect the closed wall.',
        'zh-Hant': '試試：在閉管模式下切換「位移波形」與「氣壓變化波形」，檢查封閉底壁處兩條曲線的振幅。',
        'zh-Hans': '试试：在闭管模式下切换“位移波形”与“气压变化波形”，观察封闭壁处两条曲线的振幅。',
      },
      explain: {
        en: 'Air particles cannot move through the rigid wall (displacement node), so incoming air alternately compresses tightly against and pulls away from the wall, creating maximum pressure swings (pressure antinode).',
        'zh-Hant': '空氣分子無法穿透剛性管壁（位移為零），但相鄰空氣交替擠向或拉離管壁，因而於管壁處產生最大的氣壓起伏（氣壓波腹）。',
        'zh-Hans': '空气分子无法穿透刚性管壁（位移波节），相邻空气交替挤压或拉离管壁，从而在管壁处产生最大的气压起伏（气压波腹）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Warming the air inside a resonance tube lowers the speed of sound v and therefore decreases its fundamental resonance frequency.',
        'zh-Hant': '把共振管內的空氣加熱會降低聲速 v，從而令基頻共振頻率下降。',
        'zh-Hans': '把共振管内的空气加热会降低声速 v，从而使基频共振频率下降。',
      },
      verify: {
        en: 'Try: Increase the Air Temperature slider (or wave speed v) with fixed pipe length L and watch how f₁ responds.',
        'zh-Hant': '試試：在管長 L 固定時調高「空氣溫度」（或聲速 v），觀察基頻 f₁ 是上升還是下降。',
        'zh-Hans': '试试：在管长 L 固定时调高“空气温度”（或声速 v），观察基频 f₁ 是升高还是降低。',
      },
      explain: {
        en: 'Warmer air increases sound speed (v ≈ 331.3 + 0.606 T_°C). Since the pipe fixes wavelength λ, higher v raises the resonance frequency f = v/λ—which is why wind instruments play slightly sharp as they warm up.',
        'zh-Hant': '空氣溫度升高會令聲速加快（v ≈ 331.3 + 0.606 T_°C）；管長固定即波長 λ 不變，故共振頻率 f = v/λ 升高（這也是管樂器吹熱後音調偏高的原因）。',
        'zh-Hans': '空气温度升高会使声速增大（v ≈ 331.3 + 0.606 T_°C）；管长固定即波长 λ 不变，因此共振频率 f = v/λ 升高（这也是管乐器吹热后音调偏高的原因）。',
      },
    },
  ],

  musicalHarmonics: [
    {
      answer: false,
      q: {
        en: 'A flute and a violin playing the same musical note (same fundamental frequency f₁) at the same loudness produce identical sinusoidal waveforms.',
        'zh-Hant': '長笛與小提琴以相同響度吹奏同一個音符（相同基頻 f₁）時，會產生完全相同的正弦波形。',
        'zh-Hans': '长笛与小提琴以相同响度演奏同一个音符（相同基频 f₁）时，会产生完全相同的正弦波形。',
      },
      verify: {
        en: 'Try: Switch between instrument presets (e.g. Flute, Violin, Clarinet) at the same f₁ and compare their resultant waveforms and harmonic spectra.',
        'zh-Hant': '試試：在相同基頻 f₁ 下切換不同樂器預設（如長笛、小提琴、單簧管），比較合成波形與諧波頻譜。',
        'zh-Hans': '试试：在相同基频 f₁ 下切换不同乐器预设（如长笛、小提琴、单簧管），比较合成波形与谐波频谱。',
      },
      explain: {
        en: 'Although they share the same fundamental frequency f₁ (same pitch), different instruments contain very different mixtures of higher harmonics (overtones), giving each instrument its unique waveform and timbre (quality).',
        'zh-Hant': '雖然兩者基頻 f₁ 相同（音調相同），但不同樂器所含高次諧波（泛音）的相對比例各異，因此波形形狀與音色（音品）截然不同。',
        'zh-Hans': '虽然两者基频 f₁ 相同（音调相同），但不同乐器所含高次谐波（泛音）的相对比例不同，因而形成各自独特的波形与音色。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Combining only odd harmonics (f₁, 3f₁, 5f₁, …) with amplitudes falling as 1/n synthesises a square-like wave, resembling the hollow timbre of a clarinet.',
        'zh-Hant': '只疊加奇數次諧波（f₁, 3f₁, 5f₁, …）且振幅按 1/n 遞減，可合成接近方波的波形，音色酷似單簧管的空靈音色。',
        'zh-Hans': '仅叠加奇数次谐波（f₁, 3f₁, 5f₁, …）且振幅按 1/n 递减，可合成接近方波的波形，音色酷似单簧管。',
      },
      verify: {
        en: 'Try: Set even harmonics (2f₁, 4f₁, 6f₁) to zero and keep odd harmonics (1, 1/3, 1/5, …) active, or select the Clarinet / Square preset.',
        'zh-Hant': '試試：把偶數次諧波（2f₁, 4f₁, 6f₁）歸零並保留按 1/n 比例的奇數次諧波，或選取單簧管／方波預設觀察波形。',
        'zh-Hans': '试试：将偶数次谐波（2f₁, 4f₁, 6f₁）归零并保留按 1/n 比例的奇数次谐波，或选择单簧管／方波预设观察波形。',
      },
      explain: {
        en: 'A clarinet behaves acoustically like a cylindrical closed-one-end pipe, strongly suppressing even harmonics and producing rich odd harmonics—just like the Fourier series of a square wave.',
        'zh-Hant': '單簧管的圓柱形氣柱行為近似閉管，抑制偶數次諧波而富含奇數次諧波，其頻譜與方波的傅里葉級數極為相似。',
        'zh-Hans': '单簧管的圆柱形气柱声学特性近似闭管，抑制偶数次谐波而富含奇数次谐波，其频谱与方波的傅里叶级数非常相似。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Adding integer harmonics (2f₁, 3f₁, 4f₁) to a fundamental sine wave changes the waveform shape (timbre) without changing its overall repetition period T₁ = 1/f₁.',
        'zh-Hant': '在基頻正弦波上加入整數倍諧波（2f₁, 3f₁, 4f₁）會改變波形形狀（音色），但不會改變整體波形的重複週期 T₁ = 1/f₁。',
        'zh-Hans': '在基频正弦波上叠加整数倍谐波（2f₁, 3f₁, 4f₁）会改变波形形状（音色），但不会改变整体波形的重复周期 T₁ = 1/f₁。',
      },
      verify: {
        en: 'Try: Turn up the 2nd, 3rd, and 4th harmonic sliders while keeping f₁ fixed and check the total repeat period T₁ on the waveform.',
        'zh-Hant': '試試：固定基頻 f₁，調高第 2、3、4 次諧波的振幅，觀察合成波形一個完整重複週期的長度 T₁。',
        'zh-Hans': '试试：固定基频 f₁，调高第 2、3、4 次谐波的振幅，观察合成波形一个完整重复周期的长度 T₁。',
      },
      explain: {
        en: 'Every nth harmonic completes exactly n full cycles within one fundamental period T₁ = 1/f₁, so the composite waveform always repeats at the exact fundamental period T₁ (same perceived pitch).',
        'zh-Hant': '第 n 次諧波在一個基頻週期 T₁ = 1/f₁ 內恰好完成整數 n 個週期，故合成波依然以 T₁ 為重複週期（維持原本音高）。',
        'zh-Hans': '第 n 次谐波在一个基频周期 T₁ = 1/f₁ 内恰好完成整数 n 个周期，因此合成波仍以 T₁ 为重复周期（保持原音调）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Boosting the 3rd harmonic (3f₁) while the 1st harmonic remains dominant shifts the note’s fundamental pitch up to 3f₁.',
        'zh-Hant': '在基頻（第 1 諧波）仍佔主導時，調高第 3 諧波（3f₁）的振幅會把樂音的基頻音調升高至 3f₁。',
        'zh-Hans': '在基频（第 1 谐波）仍占主导时，调高第 3 谐波（3f₁）的振幅会把乐音的基频音调升高至 3f₁。',
      },
      verify: {
        en: 'Try: Keep Harmonic 1 at full strength, raise Harmonic 3 partway, and listen (with Audio On) or measure the fundamental repeat period.',
        'zh-Hant': '試試：保持第 1 諧波最強，適度調高第 3 諧波，開啟音效試聽或量度波形重複週期。',
        'zh-Hans': '试试：保持第 1 谐波最强，适度调高第 3 谐波，开启音效试听或测量波形重复周期。',
      },
      explain: {
        en: 'Boosting higher harmonics alters the brightness and timbre of the sound, not the fundamental period T₁ = 1/f₁—the perceived pitch stays locked to f₁.',
        'zh-Hant': '增強高次諧波只會讓音色變得更明亮飽滿，整體重複週期仍是 T₁ = 1/f₁，人耳感知的音高依然維持在 f₁。',
        'zh-Hans': '增强高次谐波只会让音色更明亮丰满，整体重复周期仍是 T₁ = 1/f₁，人耳感知的音高仍锁定在 f₁。',
      },
    },
  ],

  // ─── Group 3: Sound Waves & Acoustics ────────────────────────────────

  audibleRange: [
    {
      answer: false,
      q: {
        en: 'Ultrasound waves above 20 kHz travel significantly faster in air than audible sound waves of 1 kHz because their frequency is much higher.',
        'zh-Hant': '頻率高於 20 kHz 的超聲波因為頻率高得多，所以在空氣中的傳播速度比 1 kHz 的可聽聲快得多。',
        'zh-Hans': '频率高于 20 kHz 的超声波因为频率高得多，所以在空气中的传播速度比 1 kHz 的可听声快得多。',
      },
      verify: {
        en: 'Try: Compare the wave speed v readout in air as you tune frequency from 20 Hz through 1 kHz up to 25 kHz.',
        'zh-Hant': '試試：將頻率由 20 Hz、1 kHz 一路調升至 25 kHz，比較空氣中聲速 v 的讀數變化。',
        'zh-Hans': '试试：将频率从 20 Hz、1 kHz 一直调升至 25 kHz，比较空气中声速 v 的读数变化。',
      },
      explain: {
        en: 'Sound speed in air depends on air temperature and medium properties (≈ 343 m/s at 20 °C), NOT on frequency. Raising f simply shortens wavelength proportionally via λ = v / f.',
        'zh-Hant': '空氣中的聲速只取決於空氣溫度與介質特性（20 °C 約 343 m/s），與頻率無關；提高頻率只會按 λ = v / f 令波長按比例縮短。',
        'zh-Hans': '空气中的声速仅取决于空气温度与介质性质（20 °C 约 343 m/s），与频率无关；提高频率只会按 λ = v / f 使波长成反比缩短。',
      },
    },
    {
      answer: true,
      q: {
        en: 'As a person ages from youth to senior adulthood, their upper audible frequency limit typically falls markedly (presbycusis), while their lower limit near 20 Hz changes very little.',
        'zh-Hant': '隨著年齡由青少年增長至長者，人耳的最高可聽頻率通常會明顯下降（老年性聽損），而 20 Hz 附近的最低可聽下限變化甚微。',
        'zh-Hans': '随着年龄从青少年增长到老年，人耳的最高可听频率通常会明显下降（老年性听力下降），而 20 Hz 附近的最低可听下限变化很小。',
      },
      verify: {
        en: 'Try: Switch listener profiles across Youth, Adult, and Senior and inspect the high- and low-frequency cutoffs on the Lab Graph.',
        'zh-Hant': '試試：依序切換「青少年」、「成年人」與「長者」預設，觀察實驗圖表上高頻與低頻聽力界線的變化。',
        'zh-Hans': '试试：依次切换“青少年”、“成年人”与“老年人”预设，观察实验图表上高频与低频听力界限的变化。',
      },
      explain: {
        en: 'Hair cells near the base of the cochlea that detect high frequencies wear out first with age and noise exposure, dropping the upper limit from ~19 kHz toward ~10 kHz while low-frequency hearing remains comparatively preserved.',
        'zh-Hant': '耳蝸底部負責感應高頻的毛細胞最先隨年齡與噪音暴露退化，令上限由約 19 kHz 降至約 10 kHz，而低頻聽覺保存得相對完好。',
        'zh-Hans': '耳蜗底部负责感知高频的毛细胞最先随年龄与噪声暴露衰退，使上限从约 19 kHz 降至约 10 kHz，而低频听觉保留得相对完好。',
      },
    },
    {
      answer: true,
      q: {
        en: 'At 20 °C in air (v = 343 m/s), the human audible range (20 Hz – 20 kHz) spans about a 1000-fold ratio of wavelengths, from ~17 m down to ~1.7 cm.',
        'zh-Hant': '在 20 °C 空氣中（v = 343 m/s），人耳可聽範圍（20 Hz – 20 kHz）對應的波長橫跨約 1000 倍，由約 17 m 縮短至約 1.7 cm。',
        'zh-Hans': '在 20 °C 空气中（v = 343 m/s），人耳可听范围（20 Hz – 20 kHz）对应的波长跨越约 1000 倍，从约 17 m 缩短至约 1.7 cm。',
      },
      verify: {
        en: 'Try: In Manual Tune mode, read wavelength λ at f = 20 Hz and at f = 20,000 Hz.',
        'zh-Hant': '試試：在「手動調頻」模式下，分別讀取 f = 20 Hz 與 f = 20,000 Hz 時的波長 λ 數值。',
        'zh-Hans': '试试：在“手动调频”模式下，分别读取 f = 20 Hz 与 f = 20,000 Hz 时的波长 λ 数值。',
      },
      explain: {
        en: 'By λ = v / f, λ(20 Hz) = 343 / 20 ≈ 17.2 m and λ(20 kHz) = 343 / 20,000 ≈ 1.72 cm. This 1000× span explains why bass diffracts easily around obstacles while treble and ultrasound travel in narrow beams.',
        'zh-Hant': '由 λ = v / f 得 λ(20 Hz) ≈ 17.2 m 而 λ(20 kHz) ≈ 1.72 cm。這千倍波長跨度解釋了為何低音極易繞射轉角，而高音與超聲波指向性極強。',
        'zh-Hans': '由 λ = v / f 得 λ(20 Hz) ≈ 17.2 m 而 λ(20 kHz) ≈ 1.72 cm。这千倍波长跨度解释了为何低音极易衍射拐弯，而高音与超声波方向性极强。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Human ears are equally sensitive to every frequency between 20 Hz and 20 kHz, so a 50 Hz tone and a 3 kHz tone of equal acoustic intensity sound equally loud.',
        'zh-Hant': '人耳對 20 Hz 至 20 kHz 之間所有頻率的靈敏度完全相同，因此相同聲強的 50 Hz 與 3 kHz 聲音聽起來一樣響亮。',
        'zh-Hans': '人耳对 20 Hz 到 20 kHz 之间所有频率的灵敏度完全相同，因此相同声强的 50 Hz 与 3 kHz 声音听起来一样响亮。',
      },
      verify: {
        en: 'Try: Inspect the human hearing-threshold curve in the Lab Graph between 20 Hz and 20 kHz, or sweep frequency at constant volume.',
        'zh-Hant': '試試：檢視實驗圖表中 20 Hz 至 20 kHz 的人耳聽力閾值曲線，或在固定音量下自動掃頻細聽響度變化。',
        'zh-Hans': '试试：查看实验图表中 20 Hz 到 20 kHz 的人耳听阈曲线，或在固定音量下自动扫频感受响度变化。',
      },
      explain: {
        en: 'Human hearing peaks in sensitivity around 2–5 kHz (aided by ~3.4 kHz ear-canal quarter-wave resonance), where the threshold dips near 0 dB. Much higher sound intensity is needed to hear very low (< 100 Hz) or very high (> 15 kHz) notes equally loudly.',
        'zh-Hant': '人耳在 2–5 kHz 最敏銳（受約 3.4 kHz 外耳道共振輔助，聽閾低至約 0 dB）；極低頻（< 100 Hz）與極高頻（> 15 kHz）需要高得多的聲強才能聽出相同響度。',
        'zh-Hans': '人耳在 2–5 kHz 最灵敏（受约 3.4 kHz 外耳道共振辅助，听阈低至约 0 dB）；极低频（< 100 Hz）与极高频（> 15 kHz）需要大得多的声强才能听起来同样响亮。',
      },
    },
  ],

  croWaveforms: [
    {
      answer: false,
      q: {
        en: 'Changing the CRO timebase from 2 ms/div to 1 ms/div stretches the trace horizontally, which means the sound’s actual frequency has halved.',
        'zh-Hant': '把陰極射線示波器（CRO）的時基由 2 ms/格 調至 1 ms/格 時，螢幕波形在橫向被拉寬，這表示聲波的實際頻率減半了。',
        'zh-Hans': '把示波器（CRO）的时基从 2 ms/格 调到 1 ms/格 时，屏幕波形在横向被拉宽，这说明声波的实际频率减半了。',
      },
      verify: {
        en: 'Try: Keep Sound Frequency f fixed, halve the Timebase setting, and recalculate T = (divisions per cycle) × (timebase).',
        'zh-Hant': '試試：固定聲源頻率 f，把「時基」減半，再重新以「每週期格數 × 時基」計算週期 T 與頻率 f。',
        'zh-Hans': '试试：固定声源频率 f，把“时基”减半，再重新用“每周期格数 × 时基”计算周期 T 和频率 f。',
      },
      explain: {
        en: 'The timebase only adjusts the oscilloscope’s horizontal display scale—it never changes the incoming sound wave. Twice as many divisions × half the ms/div yields the exact same period T and frequency f.',
        'zh-Hant': '時基只改變示波器的橫軸時間比例尺，並不會改變實際聲波；格數加倍乘以減半的每格時間，算出的週期 T 與頻率 f 完全相同。',
        'zh-Hans': '时基仅改变示波器的横轴时间标尺，不会改变实际声波；格数加倍乘以减半的每格时间，算出的周期 T 与频率 f 完全不变。',
      },
    },
    {
      answer: true,
      q: {
        en: 'With CRO timebase and Y-gain kept fixed, a louder sound of the same pitch produces a taller waveform with the exact same horizontal spacing between crests.',
        'zh-Hant': '在 CRO 時基與 Y 增益不變時，音調相同但更響亮的聲音會呈現更高的波形，而相鄰波峰的橫向距離保持不變。',
        'zh-Hans': '在 CRO 时基与 Y 增益不变时，音调相同但更响亮的声音会呈现更高的波形，而相邻波峰的横向间距保持不变。',
      },
      verify: {
        en: 'Try: Keep Frequency f, Timebase, and Y-gain constant while sliding Loudness / Amplitude upward.',
        'zh-Hant': '試試：保持頻率 f、時基與 Y 增益不變，調高「響度／振幅」滑桿觀察螢幕波形的變化。',
        'zh-Hans': '试试：保持频率 f、时基与 Y 增益不变，调高“响度／振幅”滑块观察屏幕波形的变化。',
      },
      explain: {
        en: 'Loudness corresponds to wave amplitude (vertical peak height on the CRO screen), whereas pitch corresponds to frequency (controlling the horizontal period width T = 1/f).',
        'zh-Hant': '響度取決於振幅（對應 CRO 波形的垂直高度），音調則取決於頻率（對應橫向週期寬度 T = 1/f）。',
        'zh-Hans': '响度取决于振幅（对应 CRO 波形的垂直高度），音调取决于频率（对应横向周期宽度 T = 1/f）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'If one complete cycle on a CRO screen spans 4 horizontal divisions at a timebase of 0.5 ms/div, the signal frequency is 500 Hz.',
        'zh-Hant': '若 CRO 螢幕上一個完整週期橫跨 4 格，而時基設定為 0.5 ms/格，則訊號頻率為 500 Hz。',
        'zh-Hans': '若 CRO 屏幕上完整的一个周期占 4 格，且时基为 0.5 ms/格，则信号频率为 500 Hz。',
      },
      verify: {
        en: 'Try: Set Frequency to 500 Hz and Timebase to 0.5 ms/div (or 1 ms/div) and count the grid divisions per complete wave cycle.',
        'zh-Hant': '試試：把頻率設為 500 Hz、時基設為 0.5 ms/格，數算螢幕上每個完整波形所佔的橫向格數。',
        'zh-Hans': '试试：把频率设为 500 Hz、时基设为 0.5 ms/格，数一数屏幕上每个完整周期所占的横向格数。',
      },
      explain: {
        en: 'Period T = 4 div × 0.5 ms/div = 2.0 ms = 2.0 × 10⁻³ s, so frequency f = 1/T = 1 / 0.002 = 500 Hz.',
        'zh-Hant': '週期 T = 4 格 × 0.5 ms/格 = 2.0 ms = 2.0 × 10⁻³ s，因此頻率 f = 1/T = 1 / 0.002 = 500 Hz。',
        'zh-Hans': '周期 T = 4 格 × 0.5 ms/格 = 2.0 ms = 2.0 × 10⁻³ s，所以频率 f = 1/T = 1 / 0.002 = 500 Hz。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Increasing the CRO Y-gain sensitivity (e.g. from 2 V/div to 1 V/div) makes the loudspeaker physically emit a louder sound.',
        'zh-Hant': '提高 CRO 的 Y 增益靈敏度（例如由 2 V/格 調至 1 V/格）會令揚聲器實際發出更響亮的聲音。',
        'zh-Hans': '提高 CRO 的 Y 增益灵敏度（例如从 2 V/格 调至 1 V/格）会使扬声器实际发出更响亮的声音。',
      },
      verify: {
        en: 'Try: Change Y-gain while keeping source amplitude constant—notice the trace grows taller even though the peak voltage V_p stays unchanged.',
        'zh-Hant': '試試：保持聲源振幅不變而調小 V/格，留意雖然波形在螢幕上變高，但 HUD 顯示的峰值電壓 V_p 並未改變。',
        'zh-Hans': '试试：保持声源振幅不变而调小 V/格，注意虽然屏幕波形变高，但 HUD 显示的峰值电压 V_p 并未改变。',
      },
      explain: {
        en: 'Y-gain only changes the vertical magnification on the oscilloscope screen. Switching from 2 V/div to 1 V/div doubles the displayed height in divisions while the actual signal voltage and sound loudness stay identical.',
        'zh-Hant': 'Y 增益只是示波器的縱軸放大倍率。由 2 V/格 改為 1 V/格 只令螢幕顯示格數加倍，實際電壓與聲源響度均毫無改變。',
        'zh-Hans': 'Y 增益只是示波器的纵轴放大倍率。从 2 V/格 改为 1 V/格 只使屏幕显示格数翻倍，实际电压与声音响度完全不变。',
      },
    },
  ],

  speedOfSound: [
    {
      answer: false,
      q: {
        en: 'Pumping all the air out of a sealed glass bell jar makes the ringing electric bell inside sound louder because air no longer resists the sound waves.',
        'zh-Hant': '將密封玻璃鐘罩內的空氣完全抽走後，罩內響著的電鈴聽起來會更響亮，因為空氣不再阻礙聲波傳播。',
        'zh-Hans': '将密封玻璃钟罩内的空气全部抽走后，罩内发声的电铃听起来会更响亮，因为空气不再阻碍声波传播。',
      },
      verify: {
        en: 'Try: Switch to the Bell Jar Vacuum mode and pump the air pressure down toward 0 kPa while observing the audible level.',
        'zh-Hant': '試試：切換至「真空罩」模式，把氣壓抽降至接近 0 kPa，觀察（或聆聽）罩外可聽見的音量變化。',
        'zh-Hans': '试试：切换到“真空罩”模式，将气压抽降至接近 0 kPa，观察（或聆听）罩外可听到的音量变化。',
      },
      explain: {
        en: 'Sound is a mechanical longitudinal wave that requires vibrating particles in a material medium. As air is evacuated, the sound fades away to silence even though the hammer is still visibly hitting the bell.',
        'zh-Hant': '聲波是需要介質粒子振動傳遞的機械縱波。隨著空氣被抽走，儘管電鈴錘仍在敲擊鈴碗，罩外聽到的聲音會漸漸消失至無聲。',
        'zh-Hans': '声波是需要介质粒子振动传递的机械纵波。随着空气被抽走，尽管铃锤仍在敲击铃碗，罩外听到的声音会逐渐减弱直至消失。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Sound travels much faster in water (≈ 1500 m/s) and steel (≈ 5100 m/s) than in air (≈ 343 m/s) because liquids and solids are far stiffer elastically despite being denser.',
        'zh-Hant': '聲波在水（約 1500 m/s）與鋼（約 5100 m/s）中的傳播速度遠快於在空氣中（約 343 m/s），因為液體與固體雖然密度較高，但彈性剛度大得多。',
        'zh-Hans': '声波在水中（约 1500 m/s）和钢中（约 5100 m/s）的传播速度远快于在空气中（约 343 m/s），因为液体与固体虽然密度更大，但弹性模量要大得多。',
      },
      verify: {
        en: 'Try: Switch the propagation medium between Air, Water, and Steel/Aluminium and compare the wave speed v and transit time Δt.',
        'zh-Hant': '試試：在「空氣」、「水」與「鋼／固體」介質間切換，比較聲速 v 及傳播所需時間 Δt。',
        'zh-Hans': '试试：在“空气”、“水”与“钢／固体”介质之间切换，比较声速 v 及传播时间 Δt。',
      },
      explain: {
        en: 'Speed of sound scales as √(stiffness / density). Although steel is thousands of times denser than air, its elastic modulus is over a million times larger, making sound travel roughly 15× faster in steel than in air.',
        'zh-Hant': '聲速與 √(彈性模量／密度) 成正比。鋼的密度雖比空氣大數千倍，但其彈性模量高出逾百萬倍，故鋼中聲速約為空氣的 15 倍。',
        'zh-Hans': '声速与 √(弹性模量／密度) 成正比。钢的密度虽比空气大数千倍，但其弹性模量高出上百万倍，因此钢中声速约为空气的 15 倍。',
      },
    },
    {
      answer: false,
      q: {
        en: 'If a clap echo reflects off a cliff and returns to the clapper after time t, the distance from the clapper to the cliff is d = v × t.',
        'zh-Hant': '若拍手發出的聲波經懸崖反射後，經過時間 t 回到拍手者耳中，則拍手者與懸崖的距離為 d = v × t。',
        'zh-Hans': '若拍手发出的声波经悬崖反射后，经过时间 t 返回拍手者耳中，则拍手者到悬崖的距离为 d = v × t。',
      },
      verify: {
        en: 'Try: Run the Echo Method mode and compare the distance d, round-trip time t, and calculated speed v = 2d/t.',
        'zh-Hant': '試試：在「回聲測速」模式下觸發拍手脈衝，核對距離 d、往返時間 t 與公式 v = 2d/t。',
        'zh-Hans': '试试：在“回声测速”模式下触发拍手脉冲，核对距离 d、往返时间 t 与公式 v = 2d/t。',
      },
      explain: {
        en: 'The sound pulse travels from the student to the cliff AND back again (total distance 2d), so d = v × t / 2 (and v = 2d / t). Forgetting the factor of 2 doubles the calculated distance!',
        'zh-Hant': '聲波由人傳到懸崖再折返，共走了雙程距離 2d，故懸崖距離應為 d = v × t / 2（且 v = 2d / t）。漏掉係數 2 會令結果錯一倍！',
        'zh-Hans': '声波从人传到悬崖再折返，共走了往返路程 2d，因此距离应为 d = v × t / 2（且 v = 2d / t）。漏掉系数 2 会使结果偏差一倍！',
      },
    },
    {
      answer: true,
      q: {
        en: 'Raising the temperature of dry air increases the speed of sound because warmer air molecules move faster and transmit pressure disturbances more rapidly.',
        'zh-Hant': '提高乾燥空氣的溫度會令聲速加快，因為溫度較高的空氣分子運動更快，能更迅速地傳遞氣壓擾動。',
        'zh-Hans': '提高干燥空气的温度会使声速加快，因为温度较高的空气分子热运动更快，能更迅速地传递气压扰动。',
      },
      verify: {
        en: 'Try: Raise the Air Temperature slider from 0 °C to 40 °C and read v in the HUD (compare with v ≈ 331.3 + 0.606 T).',
        'zh-Hant': '試試：把「空氣溫度」滑桿由 0 °C 調高至 40 °C，查看 HUD 中的聲速 v（對照 v ≈ 331.3 + 0.606 T）。',
        'zh-Hans': '试试：把“空气温度”滑块从 0 °C 调高到 40 °C，查看 HUD 中的声速 v（对照 v ≈ 331.3 + 0.606 T）。',
      },
      explain: {
        en: 'In an ideal gas, speed of sound is proportional to √T_K (approximated in air by v ≈ 331.3 + 0.606 T_°C), increasing by about 0.6 m/s for every 1 °C rise in temperature.',
        'zh-Hant': '在理想氣體中聲速與絕對溫度的平方根 √T_K 成正比（空氣中近似為 v ≈ 331.3 + 0.606 T_°C），氣溫每升高 1 °C，聲速約增加 0.6 m/s。',
        'zh-Hans': '在理想气体中声速与热力学温度的平方根 √T_K 成正比（空气中近似为 v ≈ 331.3 + 0.606 T_°C），气温每升高 1 °C，声速约增加 0.6 m/s。',
      },
    },
  ],

  twoSpeakers: [
    {
      answer: true,
      q: {
        en: 'Walking parallel to two loudspeakers driven by the same signal generator produces alternating loud maxima and quiet minima as the path difference |S₁P − S₂P| varies.',
        'zh-Hant': '沿平行於兩個由同一訊號產生器驅動的揚聲器方向步行時，由於程差 |S₁P − S₂P| 不斷變化，人耳會交替聽到響亮極大與微弱極小。',
        'zh-Hans': '沿平行于两个由同一信号发生器驱动的扬声器方向行走时，由于波程差 |S₁P − S₂P| 不断变化，人耳会交替听到响亮极大与微弱极小。',
      },
      verify: {
        en: 'Try: Slide the listener/microphone along the listening line while watching the sound intensity meter and path difference |S₁P − S₂P|.',
        'zh-Hant': '試試：沿聆聽線拖動聽者／麥克風位置，觀察聲強表讀數與程差 |S₁P − S₂P| 的變化。',
        'zh-Hans': '试试：沿听音线拖动听者／麦克风位置，观察声强表读数与波程差 |S₁P − S₂P| 的变化。',
      },
      explain: {
        en: 'Because both speakers are driven coherently by one generator, their waves interfere constructively (loud) where |S₁P − S₂P| = nλ and destructively (quiet) where |S₁P − S₂P| = (n + ½)λ.',
        'zh-Hant': '兩揚聲器由同一訊號源相干驅動，在 |S₁P − S₂P| = nλ 處發生建設性干涉（響亮），在 |S₁P − S₂P| = (n + ½)λ 處發生破壞性干涉（安靜）。',
        'zh-Hans': '两扬声器由同一信号源相干驱动，在 |S₁P − S₂P| = nλ 处发生相长干涉（响亮），在 |S₁P − S₂P| = (n + ½)λ 处发生相消干涉（微弱）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Increasing the signal generator frequency f increases the spacing Δy between consecutive loud spots along the listening line.',
        'zh-Hant': '調高訊號產生器的頻率 f 會令聆聽線上相鄰兩個響亮位置之間的間距 Δy 變寬。',
        'zh-Hans': '调高信号发生器的频率 f 会使听音线上相邻两个响亮位置之间的间距 Δy 变宽。',
      },
      verify: {
        en: 'Try: Raise Frequency f while keeping speaker separation a and distance D constant, then check the fringe spacing Δy in the graph.',
        'zh-Hant': '試試：固定揚聲器間距 a 與距離 D，調高頻率 f，觀察圖表中相鄰響亮峰值之間的間距 Δy。',
        'zh-Hans': '试试：固定扬声器间距 a 与距离 D，调高频率 f，观察图表中相邻响亮峰之间的间距 Δy。',
      },
      explain: {
        en: 'Higher frequency f means shorter wavelength λ = v/f. Since fringe spacing Δy ≈ λD/a is directly proportional to λ, raising frequency makes the loud and quiet spots pack CLOSER together.',
        'zh-Hant': '頻率 f 愈高，波長 λ = v/f 愈短。由條紋間距公式 Δy ≈ λD/a，波長縮短會令相鄰響點與靜點排得更緊密（Δy 減小）。',
        'zh-Hans': '频率 f 越高，波长 λ = v/f 越短。由条纹间距公式 Δy ≈ λD/a，波长缩短会使相邻响点与静音点排得更紧密（Δy 减小）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Low-pitched bass sound diffracts much more noticeably around an open doorway than high-pitched treble sound because its wavelength is comparable to the doorway width.',
        'zh-Hant': '低音聲波比高音聲波更容易繞過敞開的門框傳入房間角落，因為低音的波長與門寬相近。',
        'zh-Hans': '低音声波比高音声波更容易绕过敞开的门框传到房间角落，因为低音的波长与门宽相当。',
      },
      verify: {
        en: 'Try: Switch to Doorway Diffraction mode (or compare low vs. high frequency) and observe how wide the sound spreads beyond the doorway.',
        'zh-Hant': '試試：切換至「門口繞射」模式（或比較低頻與高頻聲波），觀察聲波穿過門口後向兩側擴散的角度。',
        'zh-Hans': '试试：切换到“门口衍射”模式（或对比低频与高频声波），观察声波穿过门口后向两侧扩散的角度。',
      },
      explain: {
        en: 'At ~340 Hz, sound wavelength λ ≈ 1.0 m matches a typical doorway width (~0.8–1.0 m), giving strong diffraction around corners; at ~3400 Hz, λ ≈ 0.1 m is far smaller than the door, producing a much narrower beam.',
        'zh-Hant': '約 340 Hz 低音的波長 λ ≈ 1.0 m，與一般門寬相若，故繞射極為明顯；而 3400 Hz 高音的波長僅約 0.1 m，遠小於門寬，因此較呈直線傳播。',
        'zh-Hans': '约 340 Hz 低音的波长 λ ≈ 1.0 m，与一般门宽相近，因此衍射显著；而 3400 Hz 高音的波长仅约 0.1 m，远小于门宽，声束较窄。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Reversing the leads on one loudspeaker (putting the two speakers 180° out of phase) still leaves a loud constructive maximum at the exact midpoint (Δr = 0).',
        'zh-Hant': '把其中一個揚聲器的正負接線對調（使兩揚聲器相差 180° 反相振動）後，正中央點（程差 Δr = 0）仍然會是響亮的極大值。',
        'zh-Hans': '把其中一个扬声器的正负接线对调（使两扬声器相差 180° 反相振动）后，正中央位置（波程差 Δr = 0）仍然是响亮的极大值。',
      },
      verify: {
        en: 'Try: Flip speaker phase from In Phase (0°) to Antiphase (180°) and place the listener directly on the central symmetry line.',
        'zh-Hant': '試試：把揚聲器相位由「同相（0°）」切換為「反相（180°）」，把聽者置於中垂線上查看音量讀數。',
        'zh-Hans': '试试：把扬声器相位从“同相（0°）”切换为“反相（180°）”，将听者置于中垂线上查看音量读数。',
      },
      explain: {
        en: 'At the midpoint Δr = 0, waves from both speakers take the same travel time, so their 180° initial phase difference cancels them destructively—turning the central maximum into a quiet minimum!',
        'zh-Hant': '中線上兩列波程差為零、到達時間相同，保留原本 180° 反相，因而在正中央相消，原本的中央響點會變成靜點！',
        'zh-Hans': '中垂线上两列波波程差为零、传播时间相同，保持初始 180° 反相，因而在正中央发生相消干涉，中央响点变为静音点！',
      },
    },
  ],

  acousticBeats: [
    {
      answer: true,
      q: {
        en: 'Sounding two tuning forks of 440 Hz and 444 Hz together produces 4 periodic loudness pulsations (beats) every second.',
        'zh-Hant': '同時敲響 440 Hz 與 444 Hz 兩個音叉，每秒會聽到 4 次週期性的音量強弱起伏（聲拍）。',
        'zh-Hans': '同时敲响 440 Hz 与 444 Hz 两个音叉，每秒会听到 4 次周期性的音量强弱起伏（声拍）。',
      },
      verify: {
        en: 'Try: Set f₁ = 440 Hz and f₂ = 444 Hz (Δf = 4 Hz), check the beat frequency readout, and count the envelope peaks per second.',
        'zh-Hant': '試試：把 f₁ 設為 440 Hz、f₂ 設為 444 Hz（Δf = 4 Hz），查看拍頻讀數並數算每秒包絡線的波峰數目。',
        'zh-Hans': '试试：将 f₁ 设为 440 Hz、f₂ 设为 444 Hz（Δf = 4 Hz），查看拍频读数并数一数每秒包络线的波峰数。',
      },
      explain: {
        en: 'As the two slightly different frequencies drift repeatedly in and out of phase, loudness rises and falls at the beat frequency f_beat = |f₁ − f₂| = |440 − 444| = 4 Hz.',
        'zh-Hant': '兩列頻率略有不同的聲波會週期性地由同相轉為反相再轉回同相，音量起伏的拍頻為 f_beat = |f₁ − f₂| = |440 − 444| = 4 Hz。',
        'zh-Hans': '两列频率略有差异的声波会周期性地由同相变为反相再变回同相，音量起伏的拍频为 f_beat = |f₁ − f₂| = |440 − 444| = 4 Hz。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When tuning a musical instrument against a reference tuning fork, the beats slow down and vanish completely once the two frequencies match exactly (f₁ = f₂).',
        'zh-Hant': '用標準音叉校準樂器音準時，當樂器頻率愈接近音叉頻率，聲拍會變得愈慢，直至兩者完全相等（f₁ = f₂）時聲拍完全消失。',
        'zh-Hans': '用标准音叉校准乐器音准时，当乐器频率越接近音叉频率，声拍会变得越慢，直到两者完全相等（f₁ = f₂）时声拍完全消失。',
      },
      verify: {
        en: 'Try: Gradually tune f₂ toward f₁ until f₂ = f₁ and watch the beat period T_beat lengthen until the envelope becomes flat.',
        'zh-Hant': '試試：把 f₂ 慢慢調近 f₁ 直至兩者相等，觀察拍週期 T_beat 拉長且包絡線最終變得完全平直。',
        'zh-Hans': '试试：把 f₂ 慢慢调近 f₁ 直至两者相等，观察拍周期 T_beat 逐渐拉长且包络线最终完全平直。',
      },
      explain: {
        en: 'Beat period T_beat = 1/|f₁ − f₂| grows longer as |f₁ − f₂| shrinks; at exact unison (f₁ = f₂), f_beat = 0 Hz and the combined tone sounds steady with no pulsing.',
        'zh-Hant': '拍週期 T_beat = 1/|f₁ − f₂| 隨頻差縮小而變長；當 f₁ = f₂ 時拍頻歸零，聲音便穩定平順不再忽強忽弱。',
        'zh-Hans': '拍周期 T_beat = 1/|f₁ − f₂| 随频差减小而变长；当 f₁ = f₂ 时拍频为零，合成音便保持稳定不再起伏。',
      },
    },
    {
      answer: false,
      q: {
        en: 'When 440 Hz and 444 Hz notes superpose, the listener perceives a very low musical pitch of 4 Hz rather than a steady pitch near 442 Hz.',
        'zh-Hant': '當 440 Hz 與 444 Hz 的純音疊加時，聽者會聽到一個 4 Hz 的極低音調，而不是接近 442 Hz 的音調。',
        'zh-Hans': '当 440 Hz 与 444 Hz 的纯音叠加时，听者会听到一个 4 Hz 的极低音调，而不是接近 442 Hz 的音调。',
      },
      verify: {
        en: 'Try: Enable Audio On with f₁ = 440 Hz and f₂ = 444 Hz and compare the carrier frequency (f₁ + f₂)/2 with the slow 4 Hz envelope.',
        'zh-Hant': '試試：在 f₁ = 440 Hz、f₂ = 444 Hz 下開啟音效試聽，並觀察波形內高速振盪的載波頻率 (f₁ + f₂)/2 與慢速 4 Hz 包絡。',
        'zh-Hans': '试试：在 f₁ = 440 Hz、f₂ = 444 Hz 下开启音效试听，并观察波形内高频载波 (f₁ + f₂)/2 与缓慢的 4 Hz 包络。',
      },
      explain: {
        en: 'By trigonometric superposition, sin(2πf₁t) + sin(2πf₂t) = 2 cos(π(f₁ − f₂)t) sin(2π·f_avg·t): you hear the average pitch f_avg = 442 Hz whose loudness pulses smoothly 4 times per second.',
        'zh-Hant': '由和差化積公式，疊加波是以平均頻率 f_avg = 442 Hz 作為聽覺音高，而其響度包絡以每秒 4 次的頻率起伏。',
        'zh-Hans': '由和差化积公式可知，叠加波以平均频率 f_avg = 442 Hz 作为听觉音高，同时其响度包络以每秒 4 次的频率起伏。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Hearing 3 beats per second when an unknown fork is sounded with a 440 Hz standard fork proves that the unknown fork must be 443 Hz and cannot be 437 Hz.',
        'zh-Hant': '把未知音叉與 440 Hz 標準音叉同時敲響，若聽到每秒 3 次聲拍，即可斷定未知音叉必定是 443 Hz，不可能是 437 Hz。',
        'zh-Hans': '把未知音叉与 440 Hz 标准音叉同时敲响，若听到每秒 3 次声拍，即可断定未知音叉必定是 443 Hz，不可能是 437 Hz。',
      },
      verify: {
        en: 'Try: Compare f₂ = 443 Hz and f₂ = 437 Hz against f₁ = 440 Hz—both give f_beat = 3 Hz! Notice how adding wax (lowering f₂) distinguishes them.',
        'zh-Hant': '試試：分別把 f₂ 設為 443 Hz 與 437 Hz 與 440 Hz 對照，兩者皆得 3 Hz 拍頻！再試試略為調低 f₂（模擬黏上蠟泥）觀察拍頻增減。',
        'zh-Hans': '试试：分别将 f₂ 设为 443 Hz 与 437 Hz 与 440 Hz 对照，两者拍频均为 3 Hz！再试着略微调低 f₂（模拟粘蜡）观察拍频增减。',
      },
      explain: {
        en: 'Because f_beat = |f₁ − f₂| is an absolute value, 3 beats/s leaves two possibilities: 443 Hz or 437 Hz. Slightly loading the unknown fork lowers its frequency—if beats decrease it was 443 Hz; if beats increase it was 437 Hz.',
        'zh-Hant': '由於 f_beat = |f₁ − f₂| 取絕對值，每秒 3 拍可能是 443 Hz 或 437 Hz。在未知音叉黏上少量泥膠降低其頻率：若拍頻變小原為 443 Hz，變大則原為 437 Hz。',
        'zh-Hans': '因为 f_beat = |f₁ − f₂| 取绝对值，每秒 3 拍既可能是 443 Hz 也可能是 437 Hz。在未知音叉上粘少许蜡降低其频率：若拍频减小原为 443 Hz，增大则原为 437 Hz。',
      },
    },
  ],

  dopplerEffect: [
    {
      answer: false,
      q: {
        en: 'An approaching ambulance siren sounds higher-pitched because the moving vehicle pushes the sound waves through the air faster than the normal speed of sound.',
        'zh-Hant': '迎面駛來的救護車警笛聽起來音調較高，是因為行駛中的車身推動聲波，令聲波在空氣中以高於正常聲速的速度前進。',
        'zh-Hans': '迎面驶来的救护车警笛听起来音调较高，是因为行驶中的车身推动声波，使声波在空气中以高于正常声速的速度传播。',
      },
      verify: {
        en: 'Try: Move the sound source at v_s > 0 and compare the expansion speed of every circular wavefront with the compressed wavelength λ′ ahead of the source.',
        'zh-Hant': '試試：讓聲源以速度 v_s 移動，觀察每個圓形波前的擴張速度是否不變，以及聲源前方的波長 λ′ 如何被壓縮。',
        'zh-Hans': '试试：让声源以速度 v_s 移动，观察每个圆形波前的扩散速度是否不变，以及声源前方的波长 λ′ 如何被压缩。',
      },
      explain: {
        en: 'The speed of sound v depends strictly on the air medium, NEVER on the source’s velocity. The moving source catches up with its own emitted wavefronts, shortening the wavelength λ′ = (v − v_s)/f₀ in front so more crests arrive per second.',
        'zh-Hant': '聲速 v 只由空氣介質決定，絕不取決於聲源速度。移動中的聲源追趕自己剛發出的波前，把前方波長壓縮為 λ′ = (v − v_s)/f₀，使每秒抵達聽者的波峰變多。',
        'zh-Hans': '声速 v 仅由空气介质决定，与声源速度无关。运动声源追赶自己发出的波前，使前方波长被压缩为 λ′ = (v − v_s)/f₀，单位时间到达听者的波峰增多。',
      },
    },
    {
      answer: true,
      q: {
        en: 'For a siren approaching directly along a line at constant velocity, the observed pitch stays steadily higher than f₀ while approaching and drops below f₀ as it passes and moves away.',
        'zh-Hant': '警笛沿直線以等速迎面駛近靜止聽者時，聽到的音調在靠近期間保持穩定偏高（高於 f₀），擦身而過後則驟降至低於 f₀。',
        'zh-Hans': '警笛沿直线以匀速迎面驶近静止听者时，听到的音调在靠近期间保持稳定偏高（高于 f₀），擦肩而过后骤降至低于 f₀。',
      },
      verify: {
        en: 'Try: Watch the observed frequency f′ graph as a constant-speed source approaches, passes, and recedes from the observer.',
        'zh-Hant': '試試：讓等速聲源由遠處駛近、經過並遠離觀察者，同時監看實驗圖表中觀測頻率 f′ 的曲線。',
        'zh-Hans': '试试：让匀速声源从远处驶近、经过并远离观察者，同时查看实验图表中观测频率 f′ 的变化曲线。',
      },
      explain: {
        en: 'Along a head-on path, loudness increases continuously as the source nears, but frequency stays constant at f_in = f₀ v/(v − v_s) during approach and drops to f_out = f₀ v/(v + v_s) once receding.',
        'zh-Hant': '直線接近期間不斷變大的是響度，頻率則維持在 f_in = f₀ v/(v − v_s)；掠過遠離後則轉為 f_out = f₀ v/(v + v_s)。',
        'zh-Hans': '直线靠近过程中不断增大的是响度，而观测频率稳定在 f_in = f₀ v/(v − v_s)；经过后远离时则降为 f_out = f₀ v/(v + v_s)。',
      },
    },
    {
      answer: true,
      q: {
        en: 'When a source travels faster than sound (Mach number M = v_s/v > 1), spherical wavefronts overlap constructively along a conical shock wave (Mach cone) with half-angle sin θ = v/v_s.',
        'zh-Hant': '當聲源以超音速飛行（馬赫數 M = v_s/v > 1）時，球面波前會在後方建設性疊加成馬赫錐激波，其半頂角滿足 sin θ = v/v_s。',
        'zh-Hans': '当声源超音速飞行（马赫数 M = v_s/v > 1）时，球面波前会在后方相长叠加形成马赫锥激波，其半顶角满足 sin θ = v/v_s。',
      },
      verify: {
        en: 'Try: Push Source Speed above Mach 1 (e.g. Mach 1.5 or Mach 2.0) and inspect the V-shaped shock cone angle θ.',
        'zh-Hant': '試試：把聲源速度推至超過 1 馬赫（例如 1.5 馬赫或 2.0 馬赫），觀察後方 V 形激波錐及半頂角 θ。',
        'zh-Hans': '试试：把声源速度提高到超过 1 马赫（例如 1.5 马赫或 2.0 马赫），观察后方 V 形激波锥及半顶角 θ。',
      },
      explain: {
        en: 'In supersonic flight the source outruns its own wavefronts; the tangent envelope to all expanding spheres forms a cone of half-angle θ = arcsin(v/v_s) = arcsin(1/M), heard on the ground as a sonic boom.',
        'zh-Hant': '超音速時聲源跑在波前之前，所有擴張波前的公切面構成半頂角為 θ = arcsin(v/v_s) = arcsin(1/M) 的馬赫錐，掃過地面時即產生音爆。',
        'zh-Hans': '超音速飞行时声源超过自身波前，各扩张球面的公切面形成半顶角 θ = arcsin(v/v_s) = arcsin(1/M) 的马赫锥，扫过地面即形成音爆。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Light emitted by a distant galaxy moving rapidly away from Earth is Doppler-shifted toward shorter wavelengths (blueshift).',
        'zh-Hant': '高速遠離地球的遙遠星系所發出的光，其都卜勒效應會令波長變短（藍移）。',
        'zh-Hans': '高速远离地球的遥远星系所发出的光，其多普勒效应会使波长变短（蓝移）。',
      },
      verify: {
        en: 'Try: Switch to the Optical Redshift / Galaxy mode (or observe wavelengths behind a receding source) and check the shifted spectral lines.',
        'zh-Hant': '試試：切換至「光學紅移／星系」模式（或觀察遠離聲源後方的波前），檢查光譜線向紅端還是藍端偏移。',
        'zh-Hans': '试试：切换到“光学红移／星系”模式（或观察远离声源后方的波前），检查谱线向红端还是蓝端移动。',
      },
      explain: {
        en: 'A receding light source stretches the observed wavelength toward the longer-wavelength red end of the spectrum (redshift, Δλ/λ ≈ v/c > 0); only an approaching source produces a blueshift.',
        'zh-Hant': '遠離中的光源會令觀測波長拉長並移向光譜的紅端（紅移，Δλ/λ ≈ v/c > 0）；只有迎面接近的光源才會產生藍移。',
        'zh-Hans': '远离中的光源会使观测波长拉长并向光谱红端偏移（红移，Δλ/λ ≈ v/c > 0）；只有靠近的光源才会产生蓝移。',
      },
    },
  ],

  soundIntensity: [
    {
      answer: false,
      q: {
        en: 'Doubling your distance from a small point sound source in open space reduces the sound intensity I to one-half (½I).',
        'zh-Hant': '在空曠空間中，與點聲源的距離增至原本的兩倍時，聲強 I 會減半至原本的 ½I。',
        'zh-Hans': '在空旷空间中，到点声源的距离增大为原来的两倍时，声强 I 会减半为原来的 ½I。',
      },
      verify: {
        en: 'Try: Double the detector distance r (e.g. from 2 m to 4 m) and compare both intensity I (W m⁻²) and level L (dB).',
        'zh-Hant': '試試：把聲強計距離 r 增至兩倍（如由 2 m 調至 4 m），同時比較聲強 I（W m⁻²）與聲強級 L（dB）。',
        'zh-Hans': '试试：把声强计距离 r 增大为两倍（如从 2 m 调至 4 m），同时比较声强 I（W m⁻²）与声强级 L（dB）。',
      },
      explain: {
        en: 'Sound power P spreads evenly over a sphere of area 4πr², so I = P/(4πr²) obeys the inverse-square law: doubling distance r cuts intensity to ONE-QUARTER (¼I) and drops the sound level by 6 dB.',
        'zh-Hant': '聲功率 P 均勻分散在面積 4πr² 的球面上，I = P/(4πr²) 遵從平方反比律：距離加倍，聲強降至四分之一（¼I），聲強級下降約 6 dB。',
        'zh-Hans': '声功率 P 均匀分布在面积 4πr² 的球面上，I = P/(4πr²) 满足平方反比律：距离加倍，声强降至四分之一（¼I），声强级降低约 6 dB。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Increasing the sound intensity level by 10 dB corresponds to multiplying the sound intensity I (in W m⁻²) by a factor of 10.',
        'zh-Hant': '聲強級每增加 10 dB，對應的聲強 I（單位 W m⁻²）便增至原本的 10 倍。',
        'zh-Hans': '声强级每增加 10 dB，对应的声强 I（单位 W m⁻²）就增大为原来的 10 倍。',
      },
      verify: {
        en: 'Try: Multiply source power P by 10× at fixed distance r and verify that the decibel readout rises by exactly +10 dB.',
        'zh-Hant': '試試：在距離 r 不變時把聲源功率 P 調大至 10 倍，驗證分貝讀數正好上升 +10 dB。',
        'zh-Hans': '试试：在距离 r 不变时将声源功率 P 调大为 10 倍，验证分贝读数恰好上升 +10 dB。',
      },
      explain: {
        en: 'The decibel scale is logarithmic: L = 10 log₁₀(I / I₀). Thus ΔL = 10 log₁₀(10) = +10 dB means 10× intensity, +20 dB means 100×, and +30 dB means 1000×.',
        'zh-Hant': '分貝標度為對數標度 L = 10 log₁₀(I / I₀)：+10 dB 代表聲強增至 10 倍，+20 dB 代表 100 倍，+30 dB 代表 1000 倍。',
        'zh-Hans': '分贝标度是对数标度 L = 10 log₁₀(I / I₀)：+10 dB 表示声强增至 10 倍，+20 dB 表示 100 倍，+30 dB 表示 1000 倍。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Turning on two identical incoherent 60 dB speakers side by side produces a combined sound intensity level of 120 dB.',
        'zh-Hant': '同時開啟兩個完全相同、各自為 60 dB 的非相干揚聲器，合成後的總聲強級為 120 dB。',
        'zh-Hans': '同时开启两个完全相同、各自为 60 dB 的非相干扬声器，合成后的总声强级为 120 dB。',
      },
      verify: {
        en: 'Try: Increase the Number of Identical Sources from 1 to 2 (and to 10) and read the resulting dB increase.',
        'zh-Hant': '試試：把「相同聲源數目」由 1 個增至 2 個（再增至 10 個），讀取合成後的分貝增幅。',
        'zh-Hans': '试试：把“相同声源数量”从 1 个增至 2 个（再增至 10 个），查看合成后的分贝增幅。',
      },
      explain: {
        en: 'Intensities add linearly (I_total = 2I), NOT decibels! Doubling intensity raises the level by only 10 log₁₀(2) ≈ +3.0 dB, giving 63 dB (reaching 120 dB would take one million 60 dB speakers!).',
        'zh-Hant': '疊加時相加的是聲強（I_total = 2I），而非分貝值直接相加！聲強加倍只增加 10 log₁₀(2) ≈ +3.0 dB，結果為 63 dB（要達 120 dB 需一百萬個 60 dB 聲源！）。',
        'zh-Hans': '叠加时相加的是声强（I_total = 2I），而不是分贝数直接相加！声强加倍只增加 10 log₁₀(2) ≈ +3.0 dB，结果为 63 dB（要达到 120 dB 需要一百万个 60 dB 声源！）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'A sound level of 0 dB corresponds to the human threshold of hearing (I₀ = 10⁻¹² W m⁻²), not complete absence of sound energy.',
        'zh-Hant': '0 dB 的聲強級代表人耳聽閾（I₀ = 10⁻¹² W m⁻²），而非完全沒有聲波能量。',
        'zh-Hans': '0 dB 的声强级代表人耳听阈（I₀ = 10⁻¹² W m⁻²），而不是完全没有声波能量。',
      },
      verify: {
        en: 'Try: Check the reference intensity I₀ = 10⁻¹² W m⁻² on the logarithmic dB scale in the HUD and Lab Graph.',
        'zh-Hant': '試試：在 HUD 與實驗圖表的對數標度上核對 L = 0 dB 所對應的基準聲強 I₀ = 10⁻¹² W m⁻²。',
        'zh-Hans': '试试：在 HUD 与实验图表的对数标度上核对 L = 0 dB 所对应的基准声强 I₀ = 10⁻¹² W m⁻²。',
      },
      explain: {
        en: 'Because L = 10 log₁₀(I / I₀) and log₁₀(1) = 0, L = 0 dB means I = I₀ = 10⁻¹² W m⁻²—the faintest 1 kHz tone detectable by healthy human ears. Even weaker sounds simply have negative dB values.',
        'zh-Hant': '因 L = 10 log₁₀(I / I₀) 且 log₁₀(1) = 0，0 dB 表示 I = I₀ = 10⁻¹² W m⁻²（健康人耳可察覺的最微弱 1 kHz 聲音），比這更弱的聲音會出現負分貝值。',
        'zh-Hans': '因 L = 10 log₁₀(I / I₀) 且 log₁₀(1) = 0，0 dB 表示 I = I₀ = 10⁻¹² W m⁻²（健康人耳能听到的最微弱 1 kHz 声音），更弱的声音则对应负分贝值。',
      },
    },
  ],

  // ─── Group 4: EM Waves & Real-World Applications ─────────────────────

  emWaveSpectrum: [
    {
      answer: true,
      q: {
        en: 'In a vacuum, radio waves, visible light, X-rays, and gamma rays all travel at the exact same speed c = 3.0 × 10⁸ m s⁻¹.',
        'zh-Hant': '在真空中，無線電波、可見光、X 射線與伽瑪射線全部以完全相同的速率 c = 3.0 × 10⁸ m s⁻¹ 傳播。',
        'zh-Hans': '在真空中，无线电波、可见光、X 射线和伽马射线都以完全相同的速度 c = 3.0 × 10⁸ m s⁻¹ 传播。',
      },
      verify: {
        en: 'Try: Sweep the EM Spectrum band selector from Radio all the way to Gamma Rays and check the vacuum wave speed c in the HUD.',
        'zh-Hant': '試試：在電磁波譜選擇器上從「無線電波」一路切換至「伽瑪射線」，核對 HUD 中的真空波速 c。',
        'zh-Hans': '试试：在电磁波谱选择器上从“无线电波”一路切换到“伽马射线”，核对 HUD 中的真空波速 c。',
      },
      explain: {
        en: 'All electromagnetic waves share the universal vacuum speed c = fλ ≈ 3.0 × 10⁸ m s⁻¹. High-energy gamma rays do NOT travel faster than radio waves in vacuum—they only have much higher frequency and shorter wavelength.',
        'zh-Hant': '所有電磁波在真空中均以同一光速 c = fλ ≈ 3.0 × 10⁸ m s⁻¹ 傳播。伽瑪射線並不會比無線電波跑得更快，差別只在於頻率更高、波長更短。',
        'zh-Hans': '所有电磁波在真空中都以相同的光速 c = fλ ≈ 3.0 × 10⁸ m s⁻¹ 传播。伽马射线在真空中并不比无线电波更快，只是频率更高、波长更短。',
      },
    },
    {
      answer: false,
      q: {
        en: 'In a plane progressive electromagnetic wave in vacuum, the electric field E and magnetic field B are perpendicular to each other and oscillate 90° out of phase.',
        'zh-Hant': '在真空中傳播的平面電磁波裡，電場 E 與磁場 B 互相垂直，且兩者的振動相差 90° 相位。',
        'zh-Hans': '在真空中传播的平面电磁波里，电场 E 与磁场 B 相互垂直，且两者的振动相差 90° 相位。',
      },
      verify: {
        en: 'Try: Rotate the 3D view around the propagating EM wave and check whether the E-field peaks and B-field peaks occur at the exact same positions.',
        'zh-Hant': '試試：旋轉 3D 視角細看傳播中的電磁波，檢查電場 E 與磁場 B 的波峰和零點是否出現在完全相同的位置。',
        'zh-Hans': '试试：旋转 3D 视角观察传播中的电磁波，检查电场 E 与磁场 B 的波峰和零点是否出现在完全相同的位置。',
      },
      explain: {
        en: 'In a travelling EM wave in vacuum, E and B are mutually perpendicular to each other and to the travel direction (E ⊥ B ⊥ v), AND they oscillate IN PHASE (0° phase difference)—reaching peaks and zero-crossings together.',
        'zh-Hant': '真空行進電磁波中，E、B 與傳播方向兩兩互相垂直（E ⊥ B ⊥ v），而且 E 與 B 完全同相（相位差 0°），同時達到波峰也同時歸零。',
        'zh-Hans': '真空行进电磁波中，E、B 与传播方向两两相互垂直（E ⊥ B ⊥ v），并且 E 与 B 完全同相（相位差 0°），同时达到波峰也同时归零。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Moving across the electromagnetic spectrum from radio waves toward gamma rays, wavelength λ decreases while both frequency f and photon energy E = hf increase.',
        'zh-Hant': '沿電磁波譜由無線電波移向伽瑪射線時，波長 λ 愈來愈短，而頻率 f 與光子能量 E = hf 則愈來愈高。',
        'zh-Hans': '沿电磁波谱从无线电波移向伽马射线时，波长 λ 越来越短，而频率 f 与光子能量 E = hf 越来越高。',
      },
      verify: {
        en: 'Try: Drag the spectrum slider across Radio → Infrared → Visible → UV → X-ray → Gamma and compare λ, f, and photon energy E.',
        'zh-Hant': '試試：沿波譜滑桿由無線電波拉至伽瑪射線，觀察 λ、f 及光子能量 E 的變化趨勢。',
        'zh-Hans': '试试：沿波谱滑块从无线电波拉到伽马射线，观察 λ、f 和光子能量 E 的变化规律。',
      },
      explain: {
        en: 'Since c = fλ is constant in vacuum, frequency is inversely proportional to wavelength (f = c/λ), so shorter wavelengths carry higher frequencies and higher photon energies E = hf = hc/λ.',
        'zh-Hant': '因真空光速 c = fλ 為常數，頻率與波長成反比（f = c/λ），故波長愈短，頻率與光子能量 E = hf = hc/λ 愈大。',
        'zh-Hans': '因真空光速 c = fλ 为常量，频率与波长成反比（f = c/λ），所以波长越短，频率与光子能量 E = hf = hc/λ 越大。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Like sound waves, electromagnetic waves require air or another material medium to travel from the Sun to the Earth.',
        'zh-Hant': '與聲波一樣，電磁波必須依賴空氣或其他物質介質才能從太陽傳播到地球。',
        'zh-Hans': '与声波一样，电磁波必须依赖空气或其他物质介质才能从太阳传播到地球。',
      },
      verify: {
        en: 'Try: Inspect the self-sustaining orthogonal E and B fields propagating in empty space with no vibrating particles required.',
        'zh-Hant': '試試：觀察電磁波如何在沒有介質粒子的真空中憑藉 E 場與 B 場互相感生向前傳播。',
        'zh-Hans': '试试：观察电磁波如何在没有介质粒子的真空中依靠 E 场与 B 场相互激发向前传播。',
      },
      explain: {
        en: 'Unlike mechanical sound waves, EM waves are transverse oscillations of coupled electric and magnetic fields that propagate effortlessly through the vacuum of space—and actually travel fastest in a vacuum.',
        'zh-Hant': '與機械聲波不同，電磁波是交變電場與磁場的橫向波動，無需任何物質介質即可在宇宙真空中傳播，且在真空中速率最快。',
        'zh-Hans': '与机械声波不同，电磁波是交变电场与磁场的横向波动，无需任何物质介质就能在真空中传播，而且在真空中速度最快。',
      },
    },
  ],

  microwaveBench: [
    {
      answer: false,
      q: {
        en: 'A vertically polarised 3 cm microwave beam passes freely through a metal grille whose parallel conducting rods are vertical, and is blocked when the rods are horizontal.',
        'zh-Hant': '豎直偏振的 3 cm 微波束能暢通無阻地穿過金屬條豎直排列的金屬柵，並在金屬條改為水平排列時被阻擋。',
        'zh-Hans': '竖直偏振的 3 cm 微波束能畅通无阻地穿过金属条竖直排列的金属栅，而在金属条改为水平排列时被阻挡。',
      },
      verify: {
        en: 'Try: Select Polarisation Grille mode and rotate the metal grille rods between 0° (vertical) and 90° (horizontal) while reading the microwave receiver meter.',
        'zh-Hant': '試試：選擇「偏振金屬柵」模式，把金屬柵棒在 0°（豎直）與 90°（水平）之間旋轉，觀察接收器電錶讀數。',
        'zh-Hans': '试试：选择“偏振金属栅”模式，将金属栅条在 0°（竖直）与 90°（水平）之间旋转，观察接收器电表读数。',
      },
      explain: {
        en: 'This is the OPPOSITE of a mechanical rope fence! When metal rods are vertical (parallel to E), the vertical electric field drives free electrons along the rods, absorbing and reflecting the beam (meter drops to ~0). When rods are horizontal (⊥ E), electrons cannot move vertically across the thin rods, so the wave transmits freely!',
        'zh-Hant': '這剛好與繩波柵欄相反！金屬條豎直（平行於 E 場）時，電場驅動金屬內的自由電子沿棒振盪，吸收並反射微波（讀數近零）；金屬條水平（垂直於 E 場）時電子無法上下自由振盪，微波反而順利通過！',
        'zh-Hans': '这恰好与绳波栅栏相反！金属条竖直（平行于 E 场）时，电场驱动自由电子沿棒振荡，吸收并反射微波（读数近零）；金属条水平（垂直于 E 场）时电子无法竖直振荡，微波反而顺利透过！',
      },
    },
    {
      answer: true,
      q: {
        en: 'When a flat metal plate reflects 3 cm microwaves back toward the transmitter to form a stationary wave, moving the probe between two consecutive minima (nodes) gives half a wavelength (λ/2 ≈ 1.5 cm).',
        'zh-Hant': '當平板金屬鏡把 3 cm 微波反射回發射器形成駐波時，移動探針量度兩個相鄰極小值（波節）之間的距離即等於半個波長（λ/2 ≈ 1.5 cm）。',
        'zh-Hans': '当平板金属板把 3 cm 微波反射回发射器形成驻波时，移动探针测得的两个相邻极小值（波节）间距等于半个波长（λ/2 ≈ 1.5 cm）。',
      },
      verify: {
        en: 'Try: Switch to Standing Wave mode, slide the detector probe along the axis between transmitter and reflector, and measure the node-to-node spacing.',
        'zh-Hant': '試試：切換至「駐波」模式，沿發射器與反射板之間的軸線滑動探針，量度相鄰極小值（波節）的距離。',
        'zh-Hans': '试试：切换到“驻波”模式，沿发射器与反射板之间的轴线滑动探针，测量相邻极小值（波节）的距离。',
      },
      explain: {
        en: 'Just like stationary waves on a string, consecutive nodes in a microwave standing wave are spaced by λ/2. Measuring across N node intervals (e.g. 5 × 1.5 cm = 7.5 cm) accurately gives λ = 3.0 cm.',
        'zh-Hant': '與弦上駐波一樣，微波駐波中相鄰波節的距離為 λ/2。量度多個相鄰波節總距再除以間距數目，可準確求出 λ ≈ 3.0 cm。',
        'zh-Hans': '与弦上驻波一样，微波驻波中相邻波节的间距为 λ/2。测量多个相邻波节的总距离再求平均，可精确测得 λ ≈ 3.0 cm。',
      },
    },
    {
      answer: true,
      q: {
        en: 'In a microwave double-slit setup, sweeping the receiver along an arc behind the slits reveals alternating signal maxima and minima wherever the path difference equals nλ or (n + ½)λ.',
        'zh-Hant': '在微波雙縫實驗中，將接收器沿狹縫後方的弧線掃描，會在程差等於 nλ 與 (n + ½)λ 的角度處交替探測到訊號極大與極小。',
        'zh-Hans': '在微波双缝实验中，将接收器沿狭缝后方的圆弧扫描，会在波程差等于 nλ 与 (n + ½)λ 的角度交替测得信号极大与极小。',
      },
      verify: {
        en: 'Try: Select Double-Slit Interference mode and sweep the receiver arm angle θ while tracking signal intensity and path difference.',
        'zh-Hant': '試試：切換至「雙縫干涉」模式，掃動接收臂角度 θ，觀察訊號強度曲線與程差讀數。',
        'zh-Hans': '试试：切换到“双缝干涉”模式，扫描接收臂角度 θ，观察信号强度曲线与波程差读数。',
      },
      explain: {
        en: 'Because the 3 cm microwave wavelength is comparable to centimetre-scale slit widths, microwaves diffract strongly through both metal slits and form clear Young-style interference fringes.',
        'zh-Hant': '由於 3 cm 微波波長與厘米級狹縫寬度相若，微波穿過雙縫後明顯繞射並相干疊加，形成清晰的楊氏干涉極大與極小。',
        'zh-Hans': '由于 3 cm 微波波长与厘米级狭缝宽度相当，微波穿过双缝后明显衍射并相干叠加，形成清晰的杨氏干涉极大与极小。',
      },
    },
    {
      answer: false,
      q: {
        en: 'A solid aluminium plate placed directly in front of the transmitter allows almost all of the 3 cm microwave beam to transmit straight through.',
        'zh-Hant': '把一整塊實心鋁板正對放在發射器前方時，絕大部分 3 cm 微波束會直接穿透鋁板。',
        'zh-Hans': '将一整块实心铝板正对放在发射器前方时，绝大部分 3 cm 微波束会直接穿透铝板。',
      },
      verify: {
        en: 'Try: Place a solid metal reflector plate in the beam path (Reflection or Standing Wave mode) and check whether the beam reflects or transmits.',
        'zh-Hant': '試試：在波束路徑放置實心金屬反射板（反射或駐波模式），觀察微波是被反射還是透射。',
        'zh-Hans': '试试：在波束路径中放置实心金属反射板（反射或驻波模式），观察微波是被反射还是透射。',
      },
      explain: {
        en: 'Metals contain abundant free electrons that immediately re-radiate an opposing electromagnetic wave, reflecting nearly 100% of 3 cm microwaves—which is why aluminium plates act as mirrors and slit barriers.',
        'zh-Hant': '金屬內大量自由電子受微波電場驅動並重新輻射反向電磁波，幾乎將 3 cm 微波完全反射，因此鋁板常被用作微波反射鏡與狹縫擋板。',
        'zh-Hans': '金属中大量自由电子在微波电场驱动下重新辐射反向电磁波，几乎将 3 cm 微波完全反射，因此铝板常作为微波反射镜和狭缝挡板。',
      },
    },
  ],

  ultrasoundAScan: [
    {
      answer: true,
      q: {
        en: 'Without acoustic coupling gel between the ultrasound probe and skin, over 99% of the ultrasound intensity reflects right off the air–skin boundary.',
        'zh-Hant': '若超聲波探頭與皮膚之間沒有塗抹耦合劑而殘留空氣隙，超過 99% 的超聲波強度會在空氣—皮膚介面直接反射。',
        'zh-Hans': '若超声探头与皮肤之间没有涂抹耦合剂而存在空气隙，超过 99% 的超声波强度会在空气—皮肤界面直接反射。',
      },
      verify: {
        en: 'Try: Toggle Apply Coupling Gel OFF vs. ON in the Abdomen preset and compare skin reflection α with deep organ echo spikes.',
        'zh-Hant': '試試：在「腹部器官」預設下把「塗抹耦合劑」由開啟切換至關閉，比較皮膚表面反射率 α 與體內器官回波尖峰。',
        'zh-Hans': '试试：在“腹部器官”预设下把“涂抹耦合剂”从开启切换至关闭，比较皮肤表面反射率 α 与体内器官回波尖峰。',
      },
      explain: {
        en: 'Air has a tiny acoustic impedance (Z_air ≈ 430 Rayl) compared to soft tissue (Z_skin ≈ 1.63 × 10⁶ Rayl), giving α = ((Z₂ − Z₁)/(Z₂ + Z₁))² ≈ 99.9%. Coupling gel matches skin impedance so > 99% enters the body.',
        'zh-Hant': '空氣聲阻抗極小（Z ≈ 430 Rayl），遠低於軟組織（Z ≈ 1.63 × 10⁶ Rayl），令反射率 α = ((Z₂ − Z₁)/(Z₂ + Z₁))² ≈ 99.9%。耦合劑與皮膚聲阻抗相近，可令逾 99% 能量透入體內。',
        'zh-Hans': '空气声阻抗极小（Z ≈ 430 Rayl），远低于软组织（Z ≈ 1.63 × 10⁶ Rayl），使反射率 α = ((Z₂ − Z₁)/(Z₂ + Z₁))² ≈ 99.9%。耦合剂与皮肤声阻抗匹配，可让 99% 以上能量透入体内。',
      },
    },
    {
      answer: false,
      q: {
        en: 'In an A-scan, if an echo spike returns from an organ boundary at time Δt after emission through tissue of sound speed c, the boundary’s depth is d = c × Δt.',
        'zh-Hant': '在 A 掃描中，若脈衝經聲速為 c 的組織後隔時間 Δt 收到器官邊界回波尖峰，則該邊界的深度為 d = c × Δt。',
        'zh-Hans': '在 A 扫描中，若脉冲在声速为 c 的组织中经时间 Δt 收到器官边界回波尖峰，则该边界的深度为 d = c × Δt。',
      },
      verify: {
        en: 'Try: Measure an organ boundary’s depth d and echo arrival time Δt on the A-scan graph and verify d = ½ c Δt.',
        'zh-Hant': '試試：在 A 掃描圖表讀取某器官邊界的回波抵達時間 Δt 與實際深度 d，核對是否滿足 d = ½ c Δt。',
        'zh-Hans': '试试：在 A 扫描图表读取某器官边界的回波到达时间 Δt 与实际深度 d，核对是否满足 d = ½ c Δt。',
      },
      explain: {
        en: 'The ultrasound pulse travels from the transducer DOWN to the boundary and BACK UP to the transducer (round-trip path 2d), so boundary depth is always d = ½ c Δt.',
        'zh-Hant': '超聲波脈衝由探頭向下傳至邊界再折返探頭，走了雙程距離 2d，因此深度必為 d = ½ c Δt。',
        'zh-Hans': '超声波脉冲从探头向下传到边界再折返探头，走了往返路程 2d，因此深度必为 d = ½ c Δt。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Enabling Time-Gain Compensation (TGC) amplifies later-arriving echoes more strongly to counteract exponential tissue attenuation (I = I₀ e⁻ᵘˣ).',
        'zh-Hant': '開啟時間增益補償（TGC）會對較遲抵達的深層回波施加更大放大倍率，以抵消組織的指數衰減（I = I₀ e⁻ᵘˣ）。',
        'zh-Hans': '开启时间增益补偿（TGC）会对较迟到达的深层回波施加更大放大倍数，以抵消组织的指数衰减（I = I₀ e⁻ᵘˣ）。',
      },
      verify: {
        en: 'Try: Toggle Time-Gain Compensation (TGC) OFF vs. ON and observe the relative heights of deep vs. shallow A-scan spikes.',
        'zh-Hant': '試試：切換「時間增益補償（TGC）」開關，比較深層與淺層 A 掃描回波尖峰的相對高度變化。',
        'zh-Hans': '试试：切换“时间增益补偿（TGC）”开关，比较深层与浅层 A 扫描回波尖峰的相对高度变化。',
      },
      explain: {
        en: 'Deep echoes travel farther through attenuating tissue and return much fainter. TGC progressively raises receiver gain with time t so deep boundaries remain clearly measurable alongside shallow ones.',
        'zh-Hant': '深層回波穿越較厚組織，受吸收與散射衰減嚴重；TGC 隨時間 t 遞增接收增益，令深淺介面回波高度更均衡清晰。',
        'zh-Hans': '深层回波穿越更厚组织，受吸收与散射衰减严重；TGC 随时间 t 递增接收增益，使深浅界面回波高度更均衡清晰。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Two adjacent tissues with very similar acoustic impedances (Z₁ ≈ Z₂) produce the tallest reflection spike on an A-scan.',
        'zh-Hant': '兩種聲阻抗非常接近（Z₁ ≈ Z₂）的相鄰組織，會在 A 掃描上產生最高的反射回波尖峰。',
        'zh-Hans': '两种声阻抗非常接近（Z₁ ≈ Z₂）的相邻组织，会在 A 扫描上产生最高的反射回波尖峰。',
      },
      verify: {
        en: 'Try: Compare the echo spike height from a soft-tissue–soft-tissue interface (similar Z) against a tissue–bone interface (huge Z mismatch).',
        'zh-Hant': '試試：比較軟組織—軟組織介面（Z 相近）與軟組織—骨骼介面（Z 相差懸殊）的反射率 α 及尖峰高度。',
        'zh-Hans': '试试：比较软组织—软组织界面（Z 相近）与软组织—骨骼界面（Z 差异很大）的反射率 α 与尖峰高度。',
      },
      explain: {
        en: 'By α = ((Z₂ − Z₁)/(Z₂ + Z₁))², similar impedances (Z₁ ≈ Z₂) give α ≈ 0 (nearly full transmission and a tiny echo). Large impedance mismatches—such as soft tissue against bone or air—produce the tallest spikes.',
        'zh-Hant': '由 α = ((Z₂ − Z₁)/(Z₂ + Z₁))² 可知，聲阻抗越接近（Z₁ ≈ Z₂），反射率越趨近於零（大部分透射，回波微弱）；聲阻抗差異越懸殊，回波尖峰才越高。',
        'zh-Hans': '由 α = ((Z₂ − Z₁)/(Z₂ + Z₁))² 可知，声阻抗越接近（Z₁ ≈ Z₂），反射率越趋近于零（大部分透射，回波微弱）；声阻抗差异越大，回波尖峰才越高。',
      },
    },
  ],

  ultrasoundBScan: [
    {
      answer: true,
      q: {
        en: 'In a 2D B-scan image, each vertical scan line converts A-scan echo amplitudes into pixel brightness, so stronger boundary reflections appear as brighter white dots.',
        'zh-Hant': '在二維 B 掃描影像中，每條垂直掃描線都把 A 掃描回波振幅轉換為像素亮度，因此越強的介面反射會呈現越亮的白色光點。',
        'zh-Hans': '在二维 B 扫描影像中，每条竖直扫描线都将 A 扫描回波振幅转换为像素亮度，因此越强的界面反射会呈现越亮的白色光点。',
      },
      verify: {
        en: 'Try: Select Manual Probe and move the probe across the phantom while comparing the active scan line’s bright dots with boundary reflections.',
        'zh-Hant': '試試：切換至「手動探頭」模式並移動探頭，對照體內組織邊界與二維 B 掃描畫面上對應縱列的亮白像素。',
        'zh-Hans': '试试：切换至“手动探头”模式并移动探头，对照体内组织边界与二维 B 扫描画面中对应竖列的亮白像素。',
      },
      explain: {
        en: '“B-scan” stands for Brightness scan: sweeping the beam laterally across multiple lines and encoding echo strength as greyscale brightness turns 1D pulse-echo traces into a 2D anatomical cross-section.',
        'zh-Hant': 'B 掃描即「亮度調制掃描（Brightness scan）」：將探頭橫向掃過多條掃描線，並把回波強度轉為灰階明暗，即可把一維回波拼成二維斷層影像。',
        'zh-Hans': 'B 扫描即“亮度调制扫描（Brightness scan）”：将探头横向扫过多条扫描线，并把回波强度转为灰阶明暗，即可将一维回波合成二维断层图像。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Increasing the ultrasound frequency in a B-scan improves both spatial resolution and maximum penetration depth into deep abdominal organs.',
        'zh-Hant': '提高 B 掃描的超聲波頻率可以同時提升影像空間解像度，並加大深入腹腔深處的穿透深度。',
        'zh-Hans': '提高 B 扫描的超声波频率可以同时提升图像空间分辨率，并增大深入腹腔深处的穿透深度。',
      },
      verify: {
        en: 'Try: Raise Array Frequency f from 2 MHz toward 12 MHz and compare shallow edge sharpness against the brightness of deep structures.',
        'zh-Hant': '試試：把「陣列頻率 f」由 2 MHz 調高至 12 MHz，對比淺層輪廓清晰度與深層組織的亮度變化。',
        'zh-Hans': '试试：把“阵列频率 f”从 2 MHz 调高到 12 MHz，对比浅层轮廓清晰度与深层组织的亮度变化。',
      },
      explain: {
        en: 'Higher frequency produces a shorter wavelength λ = c/f (sharper spatial resolution), BUT tissue attenuation μ(f) rises strongly with frequency—severely reducing penetration depth. Deep abdominal/obstetric scans therefore use lower frequencies (2–5 MHz).',
        'zh-Hant': '高頻雖然縮短波長 λ = c/f 而提升解像度，但組織吸收衰減係數 μ(f) 亦隨頻率劇增，導致穿透深度大幅縮減；因此深層腹部與產科掃描須改用較低頻率（2–5 MHz）。',
        'zh-Hans': '高频虽缩短波长 λ = c/f 而提升分辨率，但组织吸收衰减系数 μ(f) 也随频率剧增，导致穿透深度大幅减小；因此深层腹部与产科扫描需用较低频率（2–5 MHz）。',
      },
    },
    {
      answer: true,
      q: {
        en: 'A gallstone or rib casts a dark acoustic shadow behind its bright white front edge on a B-scan because its high acoustic impedance and absorption prevent most ultrasound from passing behind it.',
        'zh-Hant': '膽結石或肋骨在 B 掃描上會在明亮白邊後方投下漆黑的聲影，因為其高聲阻抗與強吸收阻擋了大部分超聲波穿透至其後方。',
        'zh-Hans': '胆结石或肋骨在 B 扫描上会在明亮白边后方投下漆黑的声影，因为其高声阻抗与强吸收阻挡了大部分超声波穿透至其后方。',
      },
      verify: {
        en: 'Try: Select Cyst & Gallstone or Vessels & Rib and inspect the bright white leading arc and dark region immediately beneath the stone or rib.',
        'zh-Hant': '試試：選擇「囊腫與膽結石」或「血管與肋骨」預設，觀察結石或肋骨前緣的刺眼白弧及其正下方的黑色聲影區。',
        'zh-Hans': '试试：选择“囊肿与胆结石”或“血管与肋骨”预设，观察结石或肋骨前缘的亮白弧线及其正下方的黑色声影区。',
      },
      explain: {
        en: 'Hard calcified gallstones and ribs have much larger acoustic impedance Z = ρc and attenuation than surrounding soft tissue, reflecting a huge fraction of the beam at the front face and starving deeper tissue directly behind them of ultrasound.',
        'zh-Hant': '堅硬的膽結石與肋骨聲阻抗 Z = ρc 與衰減皆遠大於周圍軟組織，大部分超聲波在前介面即強烈反射或被吸收，令正後方幾乎收不到回波而呈黑色聲影。',
        'zh-Hans': '坚硬的胆结石与肋骨声阻抗 Z = ρc 和衰减均远大于周围软组织，大部分超声波在前界面强烈反射或被吸收，导致正后方几乎无回波而呈黑色声影。',
      },
    },
    {
      answer: false,
      q: {
        en: 'A simple fluid-filled cyst appears solid bright white throughout its interior on a B-scan because liquid reflects ultrasound strongly at every point inside.',
        'zh-Hant': '充滿均勻液體的囊腫在 B 掃描中整個內部都會呈現一片實心亮白，因為液體內每一點都強烈反射超聲波。',
        'zh-Hans': '充满均匀液体的囊肿在 B 扫描中整个内部都会呈现一片实心亮白，因为液体内每一点都强烈反射超声波。',
      },
      verify: {
        en: 'Try: Select Cyst & Gallstone and compare the dark interior of the fluid cyst against its bright front/back boundary walls.',
        'zh-Hant': '試試：選擇「囊腫與膽結石」預設，觀察液體囊腫漆黑的內部與其前後壁明亮邊界的反差。',
        'zh-Hans': '试试：选择“囊肿与胆结石”预设，观察液体囊肿漆黑的内部与其前后壁明亮边界的反差。',
      },
      explain: {
        en: 'Homogeneous fluid contains no internal impedance boundaries to scatter or reflect ultrasound, so a fluid cyst appears dark black (anechoic) inside, outlined by bright front and rear walls (and brighter tissue behind due to low fluid attenuation).',
        'zh-Hant': '均勻液體內部沒有聲阻抗變化介面，不會產生內部反射，故液體囊腫內部呈現漆黑（無回波），僅前後壁有明亮白線，且因液體衰減極低，其後方組織往往顯得較亮。',
        'zh-Hans': '均匀液体内部没有声阻抗变化界面，不会产生内部反射，因此液体囊肿内部呈现漆黑（无回波），仅前后壁有明亮白线，且因液体衰减极低，其后方组织往往显得较亮。',
      },
    },
  ],

  soundRefraction: [
    {
      answer: false,
      q: {
        en: 'On a hot sunny afternoon when the sun-baked ground heats the lower air layer, sound waves refract downward toward the ground, extending their audible range.',
        'zh-Hant': '在烈日當空的炎熱下午，炙熱地面加熱了底層空氣，令聲波向下折射貼近地面，從而擴大可聽範圍。',
        'zh-Hans': '在烈日当空的炎热下午，滚烫地面加热了底层空气，使声波向下折射贴近地面，从而扩大可听范围。',
      },
      verify: {
        en: 'Try: Select Daytime (Warm Ground / Cool Aloft) mode and trace whether the sound rays curve upward into the sky or downward toward the listener.',
        'zh-Hant': '試試：選擇「日間（底暖頂涼）」模式，追蹤聲波射線是向上彎入高空還是向下彎向地面聽者。',
        'zh-Hans': '试试：选择“日间（底暖顶凉）”模式，追踪声波射线是向上弯曲进入高空还是向下弯向地面听者。',
      },
      explain: {
        en: 'On a hot day, sound travels faster in the warmer air near the ground and slower in the cooler air above. The bottom of each wavefront surges ahead of the top, curving sound rays UPWARD and leaving a quiet shadow zone on the ground.',
        'zh-Hant': '炎熱日間底層空氣較暖（聲速較快）、上層較涼（聲速較慢），波前底部跑得比頂部快，導致聲線向上彎曲離地，地面遠處反而出現聲學陰影區。',
        'zh-Hans': '炎热日间底层空气较暖（声速较快）、上层较凉（声速较慢），波前底部比顶部推进更快，使声线向上弯曲离地，远处地面反而形成声学阴影区。',
      },
    },
    {
      answer: true,
      q: {
        en: 'On a cool, calm night when cooler air sits near the ground beneath warmer air above (temperature inversion), sound waves refract downward, making distant sounds carry clearly across a lake.',
        'zh-Hant': '在清涼平靜的夜晚，若地面附近空氣較冷而上空較暖（逆溫層），聲波會向下折射，令遠方聲音能清晰傳過湖面。',
        'zh-Hans': '在清凉平静的夜晚，若近地面空气较冷而上空较暖（逆温层），声波会向下折射，使远方声音能清晰传过湖面。',
      },
      verify: {
        en: 'Try: Switch to Nighttime (Temperature Inversion) mode and watch the curved acoustic rays bend back down onto the distant listener.',
        'zh-Hant': '試試：切換至「夜間（逆溫層）」模式，觀察原本射向高空的聲線如何向下彎曲並聚焦至遠處聽者。',
        'zh-Hans': '试试：切换到“夜间（逆温层）”模式，观察原本斜向上方的声线如何向下弯曲并传至远处听者。',
      },
      explain: {
        en: 'Under a nighttime temperature inversion, upper warm air has a higher speed of sound than cool surface air, tilting the top of each wavefront forward and bending sound rays downward toward the ground (an acoustic mirage).',
        'zh-Hant': '夜間逆溫時高空較暖（聲速較快）、貼地較冷（聲速較慢），波前上部比下部超前，把聲線向下彎折回地面，形成「夜間聲傳更遠」的聲學海市蜃樓現象。',
        'zh-Hans': '夜间逆温时高空较暖（声速较快）、近地较冷（声速较慢），波前上部超前于下部，将声线向下弯折回地面，形成“夜深声传更远”的声学海市蜃楼效应。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Shouting upwind (against a wind whose speed increases with altitude) refracts sound rays downward toward the ground, making it easier to hear someone far upwind.',
        'zh-Hant': '迎風叫喊（風速隨高度增加）時，聲波射線會向下彎向地面，因此站在上風遠處的人反而更容易聽清聲音。',
        'zh-Hans': '逆风喊叫（风速随高度增加）时，声波射线会向下弯向地面，因此站在上风远处的人反而更容易听清声音。',
      },
      verify: {
        en: 'Try: Compare Wind / Gradient direction (Downwind vs. Upwind) and observe whether rays arch downward or lift upward off the ground.',
        'zh-Hant': '試試：比較「順風」與「逆風」的聲速梯度方向，觀察聲線在逆風時是貼地彎曲還是向上翹離地面。',
        'zh-Hans': '试试：比较“顺风”与“逆风”的声速梯度方向，观察声线在逆风时是向下贴地还是向上抬离地面。',
      },
      explain: {
        en: 'Because wind blows faster at greater height, travelling upwind slows the upper part of the wavefront more than the lower part—bending sound rays UPWARD over the listener’s head! Downwind sound bends downward.',
        'zh-Hant': '高處風速較大：逆風傳播時波前頂部被減速得更厲害，使聲線向上彎曲掠過聽者頭頂；順風時頂部加速較多，聲線才向下彎向地面。',
        'zh-Hans': '高空风速更大：逆风传播时波前顶部减速更显著，使声线向上弯曲越过听者头顶；顺风时顶部加速更多，声线才会向下弯向地面。',
      },
    },
    {
      answer: true,
      q: {
        en: 'As a sound wave curves smoothly through atmospheric layers of different temperatures, its local speed v and wavelength λ change gradually while its frequency f remains constant.',
        'zh-Hant': '聲波在不同溫度的大氣層中平滑彎曲折射時，其局部波速 v 與波長 λ 隨高度漸變，但頻率 f 始終保持不變。',
        'zh-Hans': '声波在不同温度的大气层中平滑弯曲折射时，其局部波速 v 与波长 λ 随高度渐变，但频率 f 始终保持不变。',
      },
      verify: {
        en: 'Try: Compare the sound speed profile v(y) and wavefront spacing at ground level vs. high altitude while checking frequency f in the HUD.',
        'zh-Hant': '試試：對照地面與高空的聲速剖面 v(y) 及波前間距，同時確認 HUD 顯示的聲波頻率 f 是否維持不變。',
        'zh-Hans': '试试：对照地面与高空的声速剖面 v(y) 及波前间距，同时确认 HUD 显示的声波频率 f 是否保持不变。',
      },
      explain: {
        en: 'Continuous atmospheric refraction obeys the same rule as any refraction: the source fixes frequency f everywhere, while temperature variations alter local speed v(y) and wavelength λ(y) = v(y)/f.',
        'zh-Hant': '大氣連續折射遵循所有波折射的普遍規律：頻率 f 由聲源決定而處處不變，溫度梯度改變的是各高度的局部聲速 v(y) 與波長 λ(y) = v(y)/f。',
        'zh-Hans': '大气连续折射遵循所有波折射的普遍规律：频率 f 由声源决定而处处不变，温度梯度改变的是各高度的局部声速 v(y) 与波长 λ(y) = v(y)/f。',
      },
    },
  ],

  activeNoiseCancel: [
    {
      answer: true,
      q: {
        en: 'Active Noise Cancellation (ANC) suppresses steady external noise by generating an anti-noise sound wave of equal amplitude and frequency that is 180° (π rad) out of phase at the ear.',
        'zh-Hant': '主動降噪（ANC）耳機透過產生與外界噪音振幅和頻率相同、在耳處相位相差 180°（π rad）的反相聲波，藉破壞性干涉消除穩定噪音。',
        'zh-Hans': '主动降噪（ANC）耳机通过产生与外界噪声振幅和频率相同、在耳处相位相差 180°（π rad）的反相声波，利用相消干涉消除稳定噪声。',
      },
      verify: {
        en: 'Try: Turn ANC ON with Anti-Noise Phase set to 180° and matching amplitude, and check the resultant wave and dB reduction.',
        'zh-Hant': '試試：開啟 ANC，把「反相波相位」調至 180° 並令振幅相等，觀察合成波形及降噪分貝數。',
        'zh-Hans': '试试：开启 ANC，将“反相波相位”调至 180° 并使振幅相等，观察合成波形与降噪分贝数。',
      },
      explain: {
        en: 'By the principle of superposition, y_noise + y_anti = A sin(ωt) + A sin(ωt + π) = 0 at every instant, cancelling the periodic pressure fluctuations before they excite the eardrum.',
        'zh-Hant': '由疊加原理，y_noise + y_anti = A sin(ωt) + A sin(ωt + π) 恆為零，兩列波在到達鼓膜前便互相抵消氣壓起伏。',
        'zh-Hans': '由叠加原理，y_noise + y_anti = A sin(ωt) + A sin(ωt + π) 恒为零，两列波在到达鼓膜前即相互抵消气压起伏。',
      },
    },
    {
      answer: true,
      q: {
        en: 'ANC is much more effective at cancelling low-frequency continuous hum (like airplane cabin rumble) than high-frequency speech because a small timing delay Δt creates a much smaller phase error Δφ = 2πfΔt at low frequencies.',
        'zh-Hant': '主動降噪消除低頻持續嗡鳴（如機艙引擎聲）的效果遠勝高頻人聲，因為相同的微小時延 Δt 在低頻下造成的相位誤差 Δφ = 2πfΔt 小得多。',
        'zh-Hans': '主动降噪消除低频持续嗡鸣（如机舱发动机声）的效果远胜高频人声，因为相同的微小时延 Δt 在低频下产生的相位误差 Δφ = 2πfΔt 小得多。',
      },
      verify: {
        en: 'Try: Introduce a small processing latency / phase mismatch and raise the noise frequency f from low (100 Hz) to high (>1000 Hz) to compare residual noise.',
        'zh-Hant': '試試：保留少量系統延遲或微調頻率，把噪音頻率由低頻（如 100 Hz）升至高頻（>1000 Hz），比較殘餘噪音振幅。',
        'zh-Hans': '试试：引入少量处理延迟，将噪声频率从低频（如 100 Hz）升高到高频（>1000 Hz），对比残余噪声振幅。',
      },
      explain: {
        en: 'Because Δφ = 2πfΔt grows linearly with frequency f, a tiny 0.5 ms electronic delay is only an 18° error at 100 Hz (strong cancellation) but a catastrophic 180° error at 1000 Hz (reinforcement!). High frequencies are instead blocked passively by foam earcups.',
        'zh-Hant': '因 Δφ = 2πfΔt 與頻率成正比，0.5 ms 的微小延遲在 100 Hz 只造成 18° 誤差（仍能強效降噪），但在 1000 Hz 卻造成 180° 誤差（反變放大！）；高頻噪音主要靠耳罩海綿被動隔音。',
        'zh-Hans': '因为 Δφ = 2πfΔt 与频率成正比，0.5 ms 的微小延迟在 100 Hz 仅产生 18° 误差（仍有效降噪），但在 1000 Hz 却产生 180° 误差（反而放大！）；高频噪声主要靠耳罩泡棉被动隔音。',
      },
    },
    {
      answer: false,
      q: {
        en: 'If an ANC headphone’s anti-noise wave drifts to 0° phase difference (in phase with the incoming noise), it still reduces the external noise slightly.',
        'zh-Hant': '若 ANC 耳機產生的抵消波相位漂移至 0°（與外界噪音同相），仍能輕微減弱外界噪音。',
        'zh-Hans': '若 ANC 耳机产生的抵消波相位漂移至 0°（与外界噪声同相），仍能轻微减弱外界噪声。',
      },
      verify: {
        en: 'Try: Sweep the Anti-Noise Phase slider from 180° down to 0° and watch the resultant wave amplitude and sound level.',
        'zh-Hant': '試試：把「反相波相位」滑桿由 180° 調至 0°，觀察合成波振幅與分貝讀數如何變化。',
        'zh-Hans': '试试：把“反相波相位”滑块从 180° 调至 0°，观察合成波振幅与分贝读数的变化。',
      },
      explain: {
        en: 'At 0° phase difference, constructive interference occurs instead of cancellation: the resultant pressure amplitude DOUBLES (2A), quadrupling the sound intensity (+6 dB louder!).',
        'zh-Hant': '相位差為 0° 時會發生建設性干涉而非抵消：合成振幅增至兩倍（2A），聲強增至四倍（反而響了 +6 dB！）。',
        'zh-Hans': '相位差为 0° 时发生的是相长干涉而非抵消：合成振幅增大为两倍（2A），声强增大为四倍（反而更响了 +6 dB！）。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Setting the anti-noise wave to half the amplitude of the ambient noise at 180° phase shift still achieves complete silence (zero resultant amplitude).',
        'zh-Hant': '只要相位差精確保持在 180°，即使反相波的振幅只有外界噪音的一半，仍能達到完全靜音（合成振幅為零）。',
        'zh-Hans': '只要相位差精确保持在 180°，即使反相波的振幅只有外界噪声的一半，仍能实现完全静音（合成振幅为零）。',
      },
      verify: {
        en: 'Try: Keep Phase at 180°, lower the Anti-Noise Gain/Amplitude to 50%, and read the residual amplitude.',
        'zh-Hant': '試試：固定相位於 180°，把反相波增益／振幅降至 50%，查看殘餘合成波的振幅。',
        'zh-Hans': '试试：固定相位在 180°，将反相波增益／振幅降至 50%，查看残余合成波的振幅。',
      },
      explain: {
        en: 'For exact antiphase waves, the resultant amplitude is |A_noise − A_anti|. At 50% gain, half the noise amplitude remains (a 6 dB drop, not silence); complete cancellation requires BOTH exact 180° phase AND equal amplitude.',
        'zh-Hant': '反相波疊加後的合成振幅為 |A_noise − A_anti|。反相波振幅僅為一半時，仍會殘留一半噪音振幅（僅降 6 dB）；完全消音必須同時滿足「180° 反相」與「振幅相等」。',
        'zh-Hans': '反相波叠加后的合成振幅为 |A_noise − A_anti|。反相波振幅仅为一半时，仍会残留一半噪声振幅（仅降 6 dB）；完全静音必须同时满足“180° 反相”和“振幅相等”。',
      },
    },
  ],

  seismicWaves: [
    {
      answer: true,
      q: {
        en: 'Primary (P) seismic waves are longitudinal waves that travel faster than transverse Secondary (S) waves, so P-waves always arrive at a seismic station first.',
        'zh-Hant': '地震 P 波（縱波）的傳播速度比 S 波（橫波）快，因此遠處地震監測站總是先接收到 P 波，再接收到 S 波。',
        'zh-Hans': '地震 P 波（纵波）的传播速度比 S 波（横波）快，因此远处地震监测站总是先接收到 P 波，再接收到 S 波。',
      },
      verify: {
        en: 'Try: Trigger an earthquake in the simulator and compare the expanding P-wave and S-wave fronts and their arrival times on the seismogram.',
        'zh-Hant': '試試：在模擬器中觸發地震，觀察向外擴散的 P 波與 S 波波前，並對照地震儀圖上的到達時間。',
        'zh-Hans': '试试：在模拟器中触发地震，观察向外扩散的 P 波与 S 波波前，并对照地震图上的到达时间。',
      },
      explain: {
        en: 'P-waves (compressional) travel ~1.7× faster through rock than S-waves (shear). Seismologists use the arrival time gap (t_S − t_P) from three stations to triangulate an earthquake’s epicentre.',
        'zh-Hant': '岩石中縱波（P 波）速度約為橫波（S 波）的 1.7 倍。地震學家正是利用三個測站記錄的 P–S 到時差（t_S − t_P）來三角定位震央。',
        'zh-Hans': '岩石中纵波（P 波）波速约为横波（S 波）的 1.7 倍。地震学家正是利用三个测站记录的 P–S 到时差（t_S − t_P）来三角定位震中。',
      },
    },
    {
      answer: false,
      q: {
        en: 'Transverse S-waves travel straight through Earth’s liquid outer core and are recorded directly opposite the earthquake focus (at 180° angular distance).',
        'zh-Hant': '橫向振動的 S 波能直接穿過地球的液態外核，並被位於震源正對面（角距 180°）的地震站記錄到。',
        'zh-Hans': '横向振动的 S 波能直接穿过地球的液态外核，并被位于震源正对面（角距 180°）的地震台记录到。',
      },
      verify: {
        en: 'Try: Place the seismic station past 105° (e.g. at 150° or 180°) and check whether S-waves are detected in the S-wave shadow zone.',
        'zh-Hant': '試試：把地震測站移至角距 105° 以外（如 150° 或 180°），觀察 S 波能否穿過外核到達測站。',
        'zh-Hans': '试试：把地震测站移至角距 105° 以外（如 150° 或 180°），观察 S 波能否穿过外核到达测站。',
      },
      explain: {
        en: 'Liquids cannot sustain shear stress, so transverse S-waves CANNOT propagate through Earth’s liquid outer core! This creates a massive S-wave shadow zone beyond ~105° all the way to 180°—providing key evidence that the outer core is liquid.',
        'zh-Hant': '液體無法承受剪應力，因此橫向剪切波（S 波）無法在液態外核中傳播！這在角距約 105° 至 180° 之間造成廣大的 S 波陰影區，正是地球外核為液態的關鍵證據。',
        'zh-Hans': '液体不能承受剪切应力，因此横向剪切波（S 波）无法在液态外核中传播！这在角距约 105° 至 180° 之间形成巨大的 S 波阴影区，正是地球外核为液态的关键证据。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Although longitudinal P-waves can pass through the liquid outer core, their sharp speed drop at the mantle–core boundary bends rays strongly inward, leaving a P-wave shadow zone roughly between 105° and 142°.',
        'zh-Hant': '雖然縱波 P 波能穿過液態外核，但進入外核時波速驟降令射線急劇向內折射，導致角距約 105° 至 142° 之間形成 P 波陰影區。',
        'zh-Hans': '虽然纵波 P 波能穿过液态外核，但进入外核时波速骤降使射线急剧向内折射，导致角距约 105° 至 142° 之间形成 P 波阴影区。',
      },
      verify: {
        en: 'Try: Sweep the seismic station angle from 90° through 120° to 160° and check where P-waves disappear and then re-emerge.',
        'zh-Hant': '試試：將地震測站角距由 90° 掃過 120° 至 160°，觀察 P 波在哪一段角度區間消失並於何處重新出現。',
        'zh-Hans': '试试：将地震测站角距从 90° 扫过 120° 到 160°，观察 P 波在哪一段角度区间消失又在何处重新出现。',
      },
      explain: {
        en: 'At the core–mantle boundary, P-wave speed plunges from ~13.7 km/s to ~8.1 km/s. Just like light entering a slower medium, P-rays refract sharply toward the normal, bypassing the 105°–142° belt before emerging again from 142° to 180°.',
        'zh-Hant': '在地函—外核邊界，P 波速率由約 13.7 km/s 驟降至 8.1 km/s，猶如光進入較慢介質般劇烈偏向法線折射，跳過約 105°–142° 區間後才於 142°–180° 重新現身。',
        'zh-Hans': '在地幔—外核边界，P 波速度从约 13.7 km/s 骤降至 8.1 km/s，如同光进入较慢介质般剧烈偏向法线折射，跳过约 105°–142° 区间后才在 142°–180° 重新出现。',
      },
    },
    {
      answer: true,
      q: {
        en: 'Seismic waves travelling through Earth’s mantle follow smoothly curved paths (concave toward the surface) because increasing rock pressure and stiffness with depth steadily raise wave speed.',
        'zh-Hant': '穿行於地函中的地震波沿平滑弧線（向地表凹彎）傳播，因為愈深處岩石壓強與剛度愈高，令波速隨深度遞增。',
        'zh-Hans': '在地幔中传播的地震波沿平滑弧线（向地表凹弯）前进，因为越深处岩石压强与刚度越高，使波速随深度递增。',
      },
      verify: {
        en: 'Try: Trace the P-wave and S-wave ray paths through the mantle and notice how they curve continuously back toward Earth’s surface.',
        'zh-Hant': '試試：觀察地函內部的 P 波與 S 波射線路徑，留意它們並非直線，而是持續向上彎回地表。',
        'zh-Hans': '试试：观察地幔内部的 P 波与 S 波射线路径，注意它们并非直线，而是持续向上弯曲回到地表。',
      },
      explain: {
        en: 'Because seismic wave speed increases gradually with depth inside the mantle, downward-going rays continuously refract away from the radial normal, bending smoothly back up toward Earth’s crust.',
        'zh-Hant': '地函深處波速較快，向下深入的地震波射線會不斷偏離徑向法線而連續折射，因而形成向地表彎回的平滑曲線路徑。',
        'zh-Hans': '地幔深处波速更快，向下深入的地震波射线会不断偏离径向法线而连续折射，从而形成弯回地表的平滑曲线路径。',
      },
    },
  ],
};
