/**
 * Trilingual i18n layer for the 3D High School Physics Waves Lab.
 * Languages: 'en' (English), 'zh-Hant' (繁體中文), 'zh-Hans' (简体中文).
 */

const STORAGE_KEY = 'waves-lab-lang';
const VALID_LANGS = new Set(['en', 'zh-Hant', 'zh-Hans']);
const listeners = new Set();

let currentLang = (() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_LANGS.has(saved)) return saved;
  } catch {}
  return 'en';
})();

window.__wavesLang = currentLang;

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (!VALID_LANGS.has(lang) || lang === currentLang) return;
  currentLang = lang;
  window.__wavesLang = lang;
  document.documentElement.lang = lang === 'zh-Hant' ? 'zh-Hant' : lang === 'zh-Hans' ? 'zh-Hans' : 'en';
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {}
  for (const cb of listeners) cb(lang);
}

export function onLangChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Exact phrase translation map: english -> [繁體中文, 简体中文]
 */
const DICT = {
  // ─── App Shell & Chrome ───────────────────────────────────────────
  'WAVES LAB': ['波動實驗室', '波动实验室'],
  '3D Lab View': ['3D 實驗視角', '3D 实验视角'],
  '2D Schematic': ['2D 平面示意', '2D 平面示意'],
  '2D Schematic (Top-Down)': ['2D 平面示意（俯視）', '2D 平面示意（俯视）'],
  '2D Schematic (Side View)': ['2D 平面示意（側視）', '2D 平面示意（侧视）'],
  'Top-Down': ['俯視', '俯视'],
  'Side View': ['側視', '侧视'],
  'Audio Off': ['靜音', '静音'],
  'Audio On': ['音效開啟', '音效开启'],
  'Audio': ['音效', '音效'],
  'Animation Speed': ['動畫速度', '动画速度'],
  'Play Sound Effect': ['播放音效', '播放音效'],
  'Sound Effect: ON (Click to Mute)': ['音效：開啟（點擊靜音）', '音效：开启（点击静音）'],
  'Theory & Guide': ['原理與導覽', '原理与导览'],
  'Theory & Walkthrough': ['原理與操作導覽', '原理与操作导览'],
  'T/F Quiz': ['是非題測驗', '是非题测验'],
  'Concept Check (T/F)': ['概念檢查（是非題）', '概念检查（是非题）'],
  'True': ['正確 (T)', '正确 (T)'],
  'False': ['錯誤 (F)', '错误 (F)'],
  'Correct!': ['答對了！', '答对了！'],
  'Not quite.': ['再想想！', '再想想！'],
  'Reset Quiz': ['重設測驗', '重置测验'],
  'Verify each statement directly in the simulator before checking.': [
    '先在模擬器中操作驗證，再點選判斷對錯。',
    '先在模拟器中操作验证，再点选判断对错。',
  ],
  'Lab Graph': ['實驗圖表', '实验图表'],
  'Experiments': ['實驗列表', '实验列表'],
  'Drag': ['拖曳', '拖动'],
  'Orbit': ['旋轉', '旋转'],
  'Scroll': ['滾輪', '滚轮'],
  'Zoom': ['縮放', '缩放'],
  '2D/3D': ['2D/3D', '2D/3D'],
  'Graph': ['圖表', '图表'],
  'Theory': ['原理', '原理'],
  'Parameters': ['參數控制', '参数控制'],
  'Reset Defaults': ['重設預設值', '重置默认值'],
  'Quick View': ['快速視角', '快速视角'],
  '3D Perspective': ['3D 透視', '3D 透视'],
  'Recenter': ['置中視角', '居中视角'],
  'Governing Equation': ['核心物理公式', '核心物理公式'],
  '3D Lab Perspective · Orbit Active': ['3D 實驗透視 · 可自由旋轉', '3D 实验透视 · 可自由旋转'],
  '2D Orthographic · Top-Down Wave Diagram': ['2D 正交投影 · 俯視波動圖', '2D 正交投影 · 俯视波动图'],
  '2D Orthographic · Side View Wave Diagram': ['2D 正交投影 · 側視波動圖', '2D 正交投影 · 侧视波动图'],
  '+ Point': ['+ 記錄點', '+ 记录点'],
  'Clear': ['清除', '清除'],
  'Key Equations': ['核心公式', '核心公式'],
  'Theory & Physical Intuition': ['物理原理與概念推導', '物理原理与概念推导'],
  'Interactive Walkthrough': ['互動實驗步驟導覽', '互动实验步骤导览'],
  'Exam Tips & Common Pitfalls': ['考試重點與常見錯誤', '考试重点与常见错误'],
  'Live Monitor': ['即時監測', '实时监测'],
  'Loading wave apparatus…': ['載入波動實驗裝置中…', '加载波动实验装置中…'],
  'Choose experiment theory guide': ['選擇實驗原理導覽', '选择实验原理导览'],
  'Language': ['語言', '语言'],
  'Search experiments…': ['搜尋實驗…', '搜索实验…'],
  'No experiments match': ['找不到符合的實驗', '找不到匹配的实验'],
  'Projector': ['投影模式', '投影模式'],
  'Dark Lab': ['暗室模式', '暗室模式'],
  'Share Link': ['分享連結', '分享链接'],
  'Copied!': ['已複製！', '已复制！'],
  'Link Updated': ['連結已更新', '链接已更新'],
  'Calculation Practice': ['計算練習', '计算练习'],
  'Check Answer': ['核對答案', '核对答案'],
  'Show Hint': ['顯示提示', '显示提示'],
  'Hide Hint': ['隱藏提示', '隐藏提示'],
  'Show Solution': ['顯示詳解', '显示详解'],
  'Hide Solution': ['隱藏詳解', '隐藏详解'],
  'Enter value': ['輸入數值', '输入数值'],
  'Expected': ['參考答案', '参考答案'],
  'Solve each numerical problem and check your answer against the simulator.': [
    '先計算每道數值題，再配合模擬器核對結果。',
    '先计算每道数值题，再配合模拟器核对结果。',
  ],
  'Check your formula, units, and significant figures, or reveal the hint / worked solution.': [
    '請檢查公式、單位及有效數字，或按「顯示提示」／「顯示詳解」參考步驟。',
    '请检查公式、单位及有效数字，或点击“显示提示”／“显示详解”参考步骤。',
  ],
  'No calculation problems available yet.': ['暫未有此實驗的計算練習。', '暂无此实验的计算练习。'],
  'CSV': ['CSV', 'CSV'],
  'PNG': ['PNG', 'PNG'],
  'Fit': ['擬合', '拟合'],
  'Linear Fit': ['線性擬合', '线性拟合'],
  'Wave Bench: -8 to +8 m': ['波動實驗台：-8 至 +8 m', '波动实验台：-8 至 +8 m'],

  // ─── Experiment Groups ────────────────────────────────────────────
  'Wave Fundamentals & Superposition': ['波動基礎與疊加原理', '波动基础与叠加原理'],
  '2D Wavefronts & Standing Waves': ['二維波前與駐波', '二维波前与驻波'],
  'Sound Waves & Acoustics': ['聲波與聲學實驗', '声波与声学实验'],
  'EM Waves & Real-World Applications': ['電磁波與生活應用', '电磁波与生活应用'],

  // ─── All 24 Experiment Titles & Short Titles ──────────────────────
  'Transverse & Longitudinal Waves': ['橫波與縱波（彈簧與質點運動）', '横波与纵波（弹簧与质点运动）'],
  'Transverse & Longitudinal': ['橫波與縱波', '横波与纵波'],
  'Wave Graphs (y–x vs. y–t) & Phase': ['波形圖（y–x 與 y–t）與相位差', '波形图（y–x 与 y–t）与相位差'],
  'Wave Graphs & Phase': ['波形圖與相位', '波形图与相位'],
  'Wave Speed on a String & Boundary': ['繩波波速與介質介面透射', '绳波波速与介质界面透射'],
  'String Wave Speed': ['繩波波速與介面', '绳波波速与界面'],
  'Pulse Superposition & End Reflection': ['脈衝疊加與固定／自由端反射', '脉冲叠加与固定／自由端反射'],
  'Pulse Superposition': ['脈衝疊加與反射', '脉冲叠加与反射'],

  'Ripple Tank I: Reflection, Refraction & Curved Barriers': ['水波槽 I：反射、折射與曲面反射鏡', '水波槽 I：反射、折射与曲面反射镜'],
  'Ripple Tank I: Refract & Reflect': ['水波槽：反射與折射', '水波槽：反射与折射'],
  'Ripple Tank II: Diffraction (Gaps & Obstacles)': ['水波槽 II：繞射（窄縫與障礙物）', '水波槽 II：衍射（狭缝与障碍物）'],
  'Ripple Tank II: Diffraction': ['水波槽：繞射', '水波槽：衍射'],
  'Ripple Tank III: Two-Source Interference': ['水波槽 III：雙點源相干干涉', '水波槽 III：双点源相干干涉'],
  'Ripple Tank III: Interference': ['水波槽：雙源干涉', '水波槽：双源干涉'],
  'Stationary Waves on a String (Melde’s)': ['弦上駐波（梅爾德實驗）', '弦上驻波（梅尔德实验）'],
  'Standing Waves (String)': ['弦上駐波', '弦上驻波'],
  'Resonance in Air Columns (Open & Closed Pipes)': ['空氣柱共振（開管與閉管）', '空气柱共振（开管与闭管）'],
  'Air Column Resonance': ['空氣柱共振', '空气柱共振'],
  'Musical Harmonics & Fourier Timbre': ['樂器泛音與傅里葉音色合成', '乐器泛音与傅里叶音色合成'],
  'Harmonics & Timbre': ['泛音與音色', '泛音与音色'],

  'Audible Range & Hearing Test': ['人耳可聽頻率範圍與聽力測試', '人耳可听频率范围与听力测试'],
  'Audible Range Test': ['可聽頻率與聽力測試', '可听频率与听力测试'],
  'CRO Oscilloscope: Pitch, Loudness & Waveform': ['陰極射線示波器：音調、響度與波形', '阴极射线示波器：音调、响度与波形'],
  'CRO Oscilloscope': ['CRO 示波器', 'CRO 示波器'],
  'Speed of Sound & Mediums': ['聲速測量與介質（回聲／雙麥／真空罩）', '声速测量与介质（回声／双麦／真空罩）'],
  'Speed of Sound': ['聲速與介質', '声速与介质'],
  'Two-Loudspeaker Interference & Diffraction': ['雙揚聲器干涉與門口繞射', '双扬声器干涉与门口衍射'],
  'Two-Speaker Interference': ['雙揚聲器干涉', '双扬声器干涉'],
  'Acoustic Beats & Frequency Tuning': ['聲拍現象與音叉調音', '声拍现象与音叉调音'],
  'Acoustic Beats': ['聲拍與音叉', '声拍与音叉'],
  'Doppler Effect, Mach Cone & Redshift': ['都卜勒效應、馬赫錐與紅移', '多普勒效应、马赫锥与红移'],
  'Doppler Effect & Shock': ['都卜勒效應', '多普勒效应'],
  'Sound Intensity, Decibel Scale & Inverse-Square Law': ['聲強、分貝標度與平方反比律', '声强、分贝标度与平方反比律'],
  'Sound Intensity & dB': ['聲強與分貝', '声强与分贝'],

  'EM Waves (E ⊥ B) & Spectrum Explorer': ['電磁波（E ⊥ B）與電磁波譜', '电磁波（E ⊥ B）与电磁波谱'],
  'EM Waves & Spectrum': ['電磁波與波譜', '电磁波与波谱'],
  '3 cm Microwave Lab Bench': ['3 cm 微波實驗台（駐波／干涉／金屬柵）', '3 cm 微波实验台（驻波／干涉／金属栅）'],
  '3 cm Microwave Bench': ['3 cm 微波實驗台', '3 cm 微波实验台'],
  'Ultrasound A-Scan (Pulse-Echo & Impedance)': ['超聲波 A 掃描（脈衝回波與聲阻抗）', '超声波 A 扫描（脉冲回波与声阻抗）'],
  'Ultrasound A-Scan': ['超聲波 A 掃描', '超声波 A 扫描'],
  'Ultrasound B-Scan (2D Brightness Imaging)': ['超聲波 B 掃描（二維亮度成像）', '超声波 B 扫描（二维亮度成像）'],
  'Ultrasound B-Scan': ['超聲波 B 掃描', '超声波 B 扫描'],
  'Atmospheric Sound Refraction (Day vs. Night)': ['大氣聲波折射（日間與夜間聲學海市蜃樓）', '大气声波折射（日间与夜间声学海市蜃楼）'],
  'Atmospheric Sound Refraction': ['大氣聲波折射', '大气声波折射'],
  'Active Noise Cancellation (ANC) Headphones': ['主動降噪（ANC）耳機與反相干涉', '主动降噪（ANC）耳机与反相干涉'],
  'Active Noise Cancellation': ['主動降噪耳機', '主动降噪耳机'],
  'Seismic Waves (P & S Waves) & Shadow Zones': ['地震波（P 波與 S 波）與地球陰影區', '地震波（P 波与 S 波）与地球阴影区'],
  'Seismic P & S Waves': ['地震波與陰影區', '地震波与阴影区'],

  // ─── Common Wave Control & HUD Terms ──────────────────────────────
  'Frequency f': ['頻率 f', '频率 f'],
  'Wavelength λ': ['波長 λ', '波长 λ'],
  'Amplitude A': ['振幅 A', '振幅 A'],
  'Wave Speed v': ['波速 v', '波速 v'],
  'Period T': ['週期 T', '周期 T'],
  'Phase Difference Δφ': ['相位差 Δφ', '相位差 Δφ'],
  'Pause Animation': ['暫停動畫', '暂停动画'],
  'Slow Motion': ['慢動作', '慢动作'],
  'Play / Pause': ['播放／暫停', '播放／暂停'],
  'Transverse': ['橫波', '横波'],
  'Longitudinal': ['縱波', '纵波'],
  'Side-by-Side': ['並排對比', '并排对比'],
  'In Phase': ['同相', '同相'],
  'Antiphase': ['反相', '反相'],
  'Constructive': ['建設性干涉', '相长干涉'],
  'Destructive': ['破壞性干涉', '相消干涉'],
  'Node': ['波節', '波节'],
  'Antinode': ['波腹', '波腹'],
  'Fundamental': ['基頻', '基频'],
  'Harmonic': ['諧波', '谐波'],
  'Resonance': ['共振', '共振'],
  'On': ['開啟', '开启'],
  'Off': ['關閉', '关闭'],

  // ─── Experiment Control Labels, Options & Bench Chips ─────────────
  'ANC Power On/Off': ['主動降噪開關', '主动降噪开关'],
  'Acoustic': ['聲波模式', '声波模式'],
  'Acoustic Band': ['聲波頻段', '声波频段'],
  'Acoustic Chamber: 0 to 16 cm': ['聲學耳罩腔：0 至 16 cm', '声学耳罩腔：0 至 16 cm'],
  'Acoustic Field: 14 × 7.8 m (Top / 3D)': ['聲場區域：14 × 7.8 m', '声场区域：14 × 7.8 m'],
  'Acoustic Field: 200 × 120 m': ['開放聲場：200 × 120 m', '开放声场：200 × 120 m'],
  'Acoustic Rail: r = 1.0 to 20.0 m': ['聲學軌道：r = 1.0 至 20.0 m', '声学轨道：r = 1.0 至 20.0 m'],
  'Acoustic Scenario': ['聲學場景', '声学场景'],
  'Acoustics Bench · Echo Scale 20–160 m': ['聲學台 · 回聲比例 20–160 m', '声学台 · 回声比例 20–160 m'],
  'Acoustics Bench · Tuning Forks & Beats': ['聲學台 · 音叉與聲拍', '声学台 · 音叉与拍频'],
  'Acoustics Bench: Speaker → Mic → CRO': ['聲學台：揚聲器 → 咪高峰 → CRO', '声学台：扬声器 → 麦克风 → CRO'],
  'Acoustics Bench: v = 343 m/s (20 °C)': ['聲學台：v = 343 m/s（20 °C）', '声学台：v = 343 m/s（20 °C）'],
  'Aircraft (120 Hz)': ['飛機引擎（120 Hz）', '飞机引擎（120 Hz）'],
  'Antiphase (π)': ['反相（π）', '反相（π）'],
  'Apparatus': ['實驗裝置', '实验装置'],
  'Apply Coupling Gel': ['塗抹耦合劑', '涂抹耦合剂'],
  'Atmospheric Profile': ['大氣溫度分佈', '大气温度分布'],
  'Audible': ['可聽聲', '可听声'],
  'Barton’s Pendulums': ['巴頓擺', '巴顿摆'],
  'Bone': ['骨骼', '骨骼'],
  'CRO Phase': ['CRO 相位法', 'CRO 相位法'],
  'Clarinet': ['單簧管', '单簧管'],
  'Closed Pipe': ['閉管', '闭管'],
  'Concave Focus': ['凹面聚焦', '凹面聚焦'],
  'Convex Diverge': ['凸面發散', '凸面发散'],
  'Cool Night Inversion': ['夜間逆溫層', '夜间逆温层'],
  'Custom': ['自訂', '自定义'],
  'Diffraction Apparatus': ['繞射裝置', '衍射装置'],
  'Dipper Frequency f': ['振源頻率 f', '振源频率 f'],
  'Dipper Separation d': ['雙振源間距 d', '双振源间距 d'],
  'Doorway Diffraction': ['門口繞射', '门口衍射'],
  'Doppler Scenario': ['都卜勒場景', '多普勒场景'],
  'Double Slit': ['雙縫干涉', '双缝干涉'],
  'Dual-Mic': ['雙咪高峰計時', '双麦克风计时'],
  'EM Spectrum Band': ['電磁波譜頻段', '电磁波谱频段'],
  'EM Spectrum: 10⁶ to 10²⁰ Hz': ['電磁波譜：10⁶ 至 10²⁰ Hz', '电磁波谱：10⁶ 至 10²⁰ Hz'],
  'Earth Radius: 6371 km': ['地球半徑：6371 km', '地球半径：6371 km'],
  'Echo Wall': ['回聲反射牆', '回声反射墙'],
  'Embedded Target': ['內部掃描目標', '内部扫描目标'],
  'Experiment Mode': ['實驗模式', '实验模式'],
  'Experimental Method': ['測量方法', '测量方法'],
  'External Noise Source': ['外部噪音源', '外部噪声源'],
  'Fixed End': ['固定端', '固定端'],
  'Flat Mirror': ['平面反射板', '平面反射板'],
  'Fluid Cyst': ['液體囊腫', '液体囊肿'],
  'Flute': ['長笛', '长笛'],
  'Fork': ['音叉', '音叉'],
  'Fork 1 Frequency f₁': ['音叉 1 頻率 f₁', '音叉 1 频率 f₁'],
  'Fork 2 Frequency f₂': ['音叉 2 頻率 f₂', '音叉 2 频率 f₂'],
  'Free End': ['自由端', '自由端'],
  'Free f': ['自由調頻', '自由调频'],
  'Gallstone': ['膽結石', '胆结石'],
  'Harbour Breakwater': ['海港防波堤', '海港防波堤'],
  'Harmonic Mode': ['諧波模式', '谐波模式'],
  'Heavy → Light': ['重繩 → 輕繩', '重绳 → 轻绳'],
  'Highlight Shadow Zones': ['標示地震陰影區', '标示地震阴影区'],
  'Hot Afternoon': ['炎熱午後', '炎热午后'],
  'Identical Sources N': ['相同聲源數目 N', '相同声源数量 N'],
  'In Phase (0)': ['同相（0）', '同相（0）'],
  'Infrasound (12 Hz)': ['次聲波（12 Hz）', '次声波（12 Hz）'],
  'Instrument / Timbre': ['樂器／音色', '乐器／音色'],
  'Jet Mach Cone': ['超音速馬赫錐', '超音速马赫锥'],
  'Left (-x)': ['向左 (-x)', '向左 (-x)'],
  'Light → Heavy': ['輕繩 → 重繩', '轻绳 → 重绳'],
  'Log Frequency log₁₀(f)': ['對數頻率 log₁₀(f)', '对数频率 log₁₀(f)'],
  'Mass–Spring Damper': ['彈簧阻尼振子', '弹簧阻尼振子'],
  'Melde’s String Bench: L = 0.6 – 2.0 m': ['梅爾德駐波台：L = 0.6 – 2.0 m', '梅尔德驻波台：L = 0.6 – 2.0 m'],
  'Metal Grille': ['金屬偏振柵', '金属偏振栅'],
  'Meter Distance r': ['聲級計距離 r', '声级计距离 r'],
  'Microwave Bench: 3 cm Band': ['微波實驗台：3 cm 波段', '微波实验台：3 cm 波段'],
  'Microwave Setup': ['微波實驗設置', '微波实验设置'],
  'Monochord Acoustic Bench: L = 0.65 m': ['單弦聲學台：L = 0.65 m', '单弦声学台：L = 0.65 m'],
  'Open Pipe': ['開管', '开管'],
  'Optical Redshift': ['天文光學紅移', '天文光学红移'],
  'Oscillation Rig: 0 to 5 m': ['振動實驗架：0 至 5 m', '振动实验架：0 至 5 m'],
  'Outdoor Lake: 0 to 300 m': ['戶外湖面：0 至 300 m', '户外湖面：0 至 300 m'],
  'Pause Wave Animation': ['暫停波形動畫', '暂停波形动画'],
  'Phantom Depth: 0 to 12 cm': ['組織仿體深度：0 至 12 cm', '组织仿体深度：0 至 12 cm'],
  'Plucked': ['撥弦', '拨弦'],
  'Polarisation Bench: -6.5 to +6.5 m': ['偏振實驗台：-6.5 至 +6.5 m', '偏振实验台：-6.5 至 +6.5 m'],
  'Power per Source P': ['單聲源功率 P', '单声源功率 P'],
  'Propagation Direction': ['波傳播方向', '波传播方向'],
  'Pulse Track: -6 to +6 m': ['脈衝軌道：-6 至 +6 m', '脉冲轨道：-6 至 +6 m'],
  'Refraction': ['折射', '折射'],
  'Refractive Index n': ['折射率 n', '折射率 n'],
  'Right (+x)': ['向右 (+x)', '向右 (+x)'],
  'Ripple Tank: 13 × 9.5 cm': ['水波槽：13 × 9.5 cm', '水波槽：13 × 9.5 cm'],
  'Seismograph Angle θ': ['地震儀震央角 θ', '地震仪震中角 θ'],
  'Show 1/r² Area Grid': ['顯示 1/r² 面積網格', '显示 1/r² 面积网格'],
  'Show Beat Envelope': ['顯示拍頻包絡線', '显示拍频包络线'],
  'Show E & B Field Arrows': ['顯示電場與磁場向量箭頭', '显示电场与磁场矢量箭头'],
  'Show P-Waves (Longitudinal)': ['顯示 P 波（縱波）', '显示 P 波（纵波）'],
  'Show S-Waves (Transverse)': ['顯示 S 波（橫波）', '显示 S 波（横波）'],
  'Single Gap': ['單窄縫', '单狭缝'],
  'Single String': ['單一均勻繩', '单一均匀绳'],
  'Soft Organ': ['軟組織器官', '软组织器官'],
  'Solid Obstacle': ['實心障礙物', '实心障碍物'],
  'Source Phase Relation': ['振源相位關係', '振源相位关系'],
  'Standing Waves': ['駐波模式', '驻波模式'],
  'Strike Both Forks': ['同時敲擊音叉', '同时敲击音叉'],
  'String Bench: -6 to +6 m': ['弦波台：-6 至 +6 m', '弦波台：-6 至 +6 m'],
  'String Setup': ['繩波裝置', '绳波装置'],
  'Tank Insert Mode': ['水波槽元件模式', '水波槽元件模式'],
  'Train (250 Hz)': ['列車低頻（250 Hz）', '列车低频（250 Hz）'],
  'Trigger Earthquake': ['觸發地震波', '触发地震波'],
  'Two Loudspeakers': ['雙揚聲器干涉', '双扬声器干涉'],
  'Two Pulses': ['雙脈衝碰撞', '双脉冲碰撞'],
  'Ultrasound (28 kHz)': ['超聲波（28 kHz）', '超声波（28 kHz）'],
  'Ultrasound Frequency f': ['超聲波頻率 f', '超声波频率 f'],
  'Vacuum Bell Jar': ['真空玻璃罩', '真空玻璃罩'],
  'Violin': ['小提琴', '小提琴'],
  'Voice (1200 Hz)': ['人聲高頻（1200 Hz）', '人声高频（1200 Hz）'],
  'Water Tube': ['水柱共振管', '水柱共振管'],
  'Wave Bench: -6 to +6 m': ['波動實驗台：-6 至 +6 m', '波动实验台：-6 至 +6 m'],
  'Wave Type': ['波動類型', '波动类型'],
  'Air Column Apparatus': ['空氣柱裝置', '空气柱装置'],

  // ─── Audible Range, Ultrasound A/B-Scan, WaveGraphs & Audio Controls ─
  'Audio Range: 10 Hz – 25 kHz': ['音頻範圍：10 Hz – 25 kHz', '音频范围：10 Hz – 25 kHz'],
  'A-Scan Depth: 0 to 12 cm': ['A 掃描深度：0 至 12 cm', 'A 扫描深度：0 至 12 cm'],
  'B-Scan Field: 10 × 10 cm': ['B 掃描視野：10 × 10 cm', 'B 扫描视野：10 × 10 cm'],
  'Test Mode': ['測試模式', '测试模式'],
  'Manual Tune': ['手動調頻', '手动调频'],
  'Auto Sweep': ['自動掃頻', '自动扫频'],
  'Listener Profile': ['聽者預設', '听者预设'],
  'Test Tone Volume': ['測試音音量', '测试音音量'],
  '🔊 Play / Pause Test Tone': ['🔊 播放／暫停測試音', '🔊 播放／暂停测试音'],
  'Mark My Lowest Audible f': ['標記我的最低可聽頻率', '标记我的最低可听频率'],
  'Mark My Highest Audible f': ['標記我的最高可聽頻率', '标记我的最高可听频率'],
  'Youth': ['青少年', '青少年'],
  'Adult': ['成年人', '成年人'],
  'Senior': ['長者', '老年人'],
  'Dog': ['狗', '狗'],
  'Elephant': ['大象', '大象'],
  'Bat': ['蝙蝠', '蝙蝠'],
  'Anatomical Target': ['解剖目標', '解剖目标'],
  'Abdomen': ['腹部器官', '腹部器官'],
  'Human Eye': ['人眼測距', '人眼测距'],
  'Brain Midline': ['腦中線檢查', '脑中线检查'],
  'Transducer Frequency f': ['探頭頻率 f', '探头频率 f'],
  'Target Boundary Depth d': ['目標邊界深度 d', '目标边界深度 d'],
  'Time-Gain Compensation (TGC)': ['時間增益補償（TGC）', '时间增益补偿（TGC）'],
  'Pause Pulse Animation': ['暫停脈衝動畫', '暂停脉冲动画'],
  'Cyst & Gallstone': ['囊腫與膽結石', '囊肿与胆结石'],
  'Obstetric Scan': ['產科胎兒掃描', '产科胎儿扫描'],
  'Vessels & Rib': ['血管與肋骨', '血管与肋骨'],
  'Manual Probe': ['手動探頭', '手动探头'],
  'Anatomical Phantom': ['解剖仿體', '解剖仿体'],
  'Probe Sweep Mode': ['探頭掃描模式', '探头扫描模式'],
  'Array Frequency f': ['陣列頻率 f', '阵列频率 f'],
  'Pause Scan': ['暫停掃描', '暂停扫描'],
  'Scan Mode': ['掃描模式', '扫描模式'],
  'Probe Position x': ['探頭位置 x', '探头位置 x'],
  'Compare fluid cysts, calcified stones, obstetric scan, and neck vessels': [
    '對比液體囊腫、鈣化結石、產科胎兒與頸部血管',
    '对比液体囊肿、钙化结石、产科胎儿与颈部血管',
  ],
  'Auto-sweep linear array or drag probe manually across the skin': [
    '自動掃描線性陣列，或在皮膚表面手動拖曳探頭',
    '自动扫描线性阵列，或在皮肤表面手动拖动探头',
  ],
  'Slide array laterally (or drag yellow handle on the 3D probe!)': [
    '橫向滑動探頭陣列（或直接拖曳 3D 探頭上的黃色手柄！）',
    '横向滑动探头阵列（或直接拖动 3D 探头上的黄色手柄！）',
  ],
  'Remove gel to observe 99.9% air-gap white-out reverberation artifact': [
    '移除耦合劑以觀察 99.9% 空氣隙白屏多重反射偽影',
    '移除耦合剂以观察 99.9% 空气隙白屏多重反射伪影',
  ],
  'Higher frequency sharpens axial resolution (λ/2) but limits deep penetration': [
    '較高頻率令軸向解像度（λ/2）更銳利，但會限制深層穿透深度',
    '较高频率使轴向分辨率（λ/2）更锐利，但会限制深层穿透深度',
  ],
  'Boosts deeper echo brightness to equalize attenuation across depth': [
    '增強深層回波亮度以平衡不同深度的組織衰減',
    '增强深层回波亮度以平衡不同深度的组织衰减',
  ],
  'Freeze probe sweep and live B-scan refresh': [
    '凍結探頭掃描與即時 B 掃描畫面更新',
    '冻结探头扫描与实时 B 扫描画面刷新',
  ],
  '🔊 Sound Foghorn': ['🔊 鳴響霧笛', '🔊 鸣响雾笛'],
  '🔊 Play Test Pulse': ['🔊 播放測試脈衝', '🔊 播放测试脉冲'],
  'Marker P Position': ['探針 P 位置', '探针 P 位置'],
  'Marker Q Position': ['探針 Q 位置', '探针 Q 位置'],
  'Next Instant (t + Δt)': ['下一瞬間（t + Δt）', '下一瞬间（t + Δt）'],
  'Auto Sweep scans smoothly from 16 Hz to 22.4 kHz': [
    '自動掃頻由 16 Hz 平滑掃描至 22.4 kHz',
    '自动扫频从 16 Hz 平滑扫描至 22.4 kHz',
  ],
  '1.0 = 10 Hz · 1.3 = 20 Hz · 3.0 = 1 kHz · 4.3 = 20 kHz': [
    '1.0 = 10 Hz · 1.3 = 20 Hz · 3.0 = 1 kHz · 4.3 = 20 kHz',
    '1.0 = 10 Hz · 1.3 = 20 Hz · 3.0 = 1 kHz · 4.3 = 20 kHz',
  ],
  'Compare human age roll-off and animal hearing ranges': [
    '比較人類隨年齡高頻衰退與動物聽覺範圍',
    '比较人类随年龄高频衰减与动物听觉范围',
  ],
  'Ear-safe capped gain; start low before testing high frequencies': [
    '設有護耳音量上限；測試高頻前請先以較低音量開始',
    '设有护耳音量上限；测试高频前请先以较低音量开始',
  ],
  'Enables calibrated sine audio immediately from your click': [
    '點擊即刻啟動校準正弦純音輸出',
    '点击即刻启动校准正弦纯音输出',
  ],
  'Record the lowest frequency you can personally hear': [
    '記錄你個人能聽見的最低頻率',
    '记录你个人能听见的最低频率',
  ],
  'Record the highest frequency you can personally hear': [
    '記錄你個人能聽見的最高頻率',
    '记录你个人能听见的最高频率',
  ],
  'Switch between abdominal layers, ocular biometry, and echoencephalography': [
    '切換腹部組織層、人眼生物測距與腦中線回波檢查',
    '切换腹部组织层、人眼生物测距与脑中线回波检查',
  ],
  'Replaces trapped air (Z ≈ 430 Rayl) with impedance-matched gel': [
    '以聲阻抗匹配凝膠排走殘留空氣（Z ≈ 430 Rayl）',
    '以声阻抗匹配凝胶排走残留空气（Z ≈ 430 Rayl）',
  ],
  'Higher frequency sharpens pulses but increases exponential tissue attenuation': [
    '較高頻率令脈衝更尖銳，但會加劇組織指數衰減',
    '较高频率使脉冲更尖锐，但会加剧组织指数衰减',
  ],
  'Adjust organ / retina / midline depth (or drag gold marker on cutaway!)': [
    '調節器官／視網膜／腦中線深度（或直接拖曳剖面上的金色標記！）',
    '调节器官／视网膜／脑中线深度（或直接拖动剖面上的金色标记！）',
  ],
  'Applies depth-dependent receiver amplification to boost weak deep echoes': [
    '施加隨深度遞增的接收放大增益以增強微弱深層回波',
    '施加随深度递增的接收放大增益以增强微弱深层回波',
  ],
  'Freeze travelling wavelets mid-flight for inspection': [
    '於行進途中凍結超聲波脈衝以便細察',
    '在行进途中冻结超声波脉冲以便细察',
  ],
  'Drag amber pin P directly in 3D': ['可於 3D 場景直接拖曳琥珀色探針 P', '可在 3D 场景直接拖动琥珀色探针 P'],
  'Drag emerald pin Q directly in 3D': ['可於 3D 場景直接拖曳翠綠色探針 Q', '可在 3D 场景直接拖动翠绿色探针 Q'],
  'Dashed ghost wave reveals instantaneous velocity direction': [
    '虛線殘影波顯示質點瞬時速度方向',
    '虚线残影波显示质点瞬时速度方向',
  ],
};

const EXP_DESCS = {
  transverseLongitudinal: [
    '並排比較橫波（質點振動 ⊥ 傳播方向）與縱波（質點振動 ∥ 傳播方向），觀察相同頻率與波長下質點在平衡位置附近簡諧振動而不隨波遷移。',
    '并排比较横波（质点振动 ⊥ 传播方向）与纵波（质点振动 ∥ 传播方向），观察相同频率与波长下质点在平衡位置附近简谐振动而不随波迁移。',
  ],
  waveGraphs: [
    '連結波形快照圖（y–x）與質點振動歷程圖（y–t），利用 t+Δt 虛影波預測質點瞬時運動方向，並比較兩探針 P 與 Q 之間的相位差 Δφ。',
    '连接波形快照图（y–x）与质点振动历程图（y–t），利用 t+Δt 虚影波预测质点瞬时运动方向，并比较两探针 P 与 Q 之间的相位差 Δφ。',
  ],
  waveSpeedString: [
    '透過滑輪與懸掛砝碼調節張力 T = mg，驗證繩波波速 v = √(T/μ)，並觀察輕繩與重繩交界處的波長變化及反射相位反轉。',
    '通过滑轮与悬挂砝码调节张力 T = mg，验证绳波波速 v = √(T/μ)，并观察轻绳与重绳交界处的波长变化及反射相位反转。',
  ],
  pulseSuperposition: [
    '觀察兩列反向脈衝相遇時的疊加原理（建設性與破壞性疊加及能量守恆），並比較固定端反相反射與自由端同相反射。',
    '观察两列反向脉冲相遇时的叠加原理（相长与相消叠加及能量守恒），并比较固定端反相反射与自由端同相反射。',
  ],
  rippleTankWavefronts: [
    '在頻閃燈照明的水波槽中觀察深淺水折射、平面反射以及凹面／凸面反射鏡的波前聚焦與發散。',
    '在频闪灯照明的水波槽中观察深浅水折射、平面反射以及凹面／凸面反射镜的波前聚焦与发散。',
  ],
  rippleDiffraction: [
    '觀察水波穿過可調寬度窄縫、繞過實心障礙物或進入海港防波堤時的繞射現象與 a/λ 比例關係。',
    '观察水波穿过可调宽度狭缝、绕过实心障碍物或进入海港防波堤时的衍射现象与 a/λ 比例关系。',
  ],
  rippleInterference: [
    '疊加雙點波源 S₁ 與 S₂ 的相干圓形水波，繪製節線與腹線雙曲線，並拖曳浮木探針量度波程差 Δr。',
    '叠加双点波源 S₁ 与 S₂ 的相干圆形水波，绘制节线与腹线双曲线，并拖动浮木探针测量波程差 Δr。',
  ],
  standingString: [
    '操作梅爾德駐波裝置，拖曳雙探針驗證節點兩側質點相位關係，並與行進波作即時對比。',
    '操作梅尔德驻波装置，拖动双探针验证波节两侧质点相位关系，并与行波作实时对比。',
  ],
  airColumns: [
    '觀察開管、閉管及可調水柱共振管內的空氣分子縱向振動，對比位移波節與壓強波腹及末端修正效應。',
    '观察开管、闭管及可调水柱共振管内的空气分子纵向振动，对比位移波节与压强波腹及管口校正效应。',
  ],
  musicalHarmonics: [
    '拖曳撥片改變撥弦位置或切換樂器預設，從諧波駐波疊加合成音色並觀察即時傅里葉頻譜。',
    '拖动拨片改变拨弦位置或切换乐器预设，从谐波驻波叠加合成音色并观察实时傅里叶频谱。',
  ],
  audibleRange: [
    '透過護耳校準純音訊號源親測自身可聽頻率範圍，觀察不同頻率如何激發人耳耳蝸相應區域，並比較人類與動物的聽覺界限。',
    '通过护耳校准纯音信号源亲测自身可听频率范围，观察不同频率如何激发人耳耳蜗相应区域，并比较人类与动物的听觉界限。',
  ],
  croWaveforms: [
    '使用 10 × 8 格校正示波器（CRO）量度週期、頻率與峰值電壓，區分音調、響度、音色及次聲／可聽聲／超聲波。',
    '使用 10 × 8 格校准示波器（CRO）测量周期、频率与峰值电压，区分音调、响度、音色及次声／可听声／超声波。',
  ],
  speedOfSound: [
    '透過回聲計時、雙咪高峰、CRO 相位對齊及真空玻璃罩四種經典實驗，測量不同介質與溫度下的聲速。',
    '通过回声计时、双麦克风、CRO 相位对齐及真空玻璃罩四种经典实验，测量不同介质与温度下的声速。',
  ],
  twoSpeakers: [
    '沿平行軌道拖曳咪高峰小車探測雙揚聲器建設性與破壞性干涉條紋，或對比低音與高音在門口的繞射能力。',
    '沿平行轨道拖动麦克风小车探测双扬声器相长与相消干涉条纹，或对比低音与高音在门口的衍射能力。',
  ],
  acousticBeats: [
    '同時敲擊兩支頻率相近的音叉，聆聽並觀察週期性強弱脈動（聲拍），拖曳調音套環使其調準同頻。',
    '同时敲击两支频率相近的音叉，聆听并观察周期性强弱脉动（拍频），拖动调音套环使其调准同频。',
  ],
  dopplerEffect: [
    '觀察行駛救護車前方的波前壓縮、超音速戰機馬赫錐衝擊波，或切換至恆星光譜紅移／藍移。',
    '观察行驶救护车前方的波前压缩、超音速战机马赫锥激波，或切换至恒星光谱红移／蓝移。',
  ],
  soundIntensity: [
    '驗證聲功率按球面 4πr² 擴散的平方反比律：距離加倍減少 6 dB，相同聲源數量加倍則僅增加 3 dB。',
    '验证声功率按球面 4πr² 扩散的平方反比律：距离加倍减少 6 dB，相同声源数量加倍则仅增加 3 dB。',
  ],
  emWaveSpectrum: [
    '立體呈現互相垂直且同相振盪的電場 E 與磁場 B 以 c/n 傳播，並探索由無線電波至伽馬射線的完整電磁波譜。',
    '立体呈现互相垂直且同相振荡的电场 E 与磁场 B 以 c/n 传播，并探索由无线电波至伽马射线的完整电磁波谱。',
  ],
  microwaveBench: [
    '在經典 10.5 GHz 微波實驗台上進行駐波量測波長、雙縫干涉與金屬線柵偏振實驗。',
    '在经典 10.5 GHz 微波实验台上进行驻波测量波长、双缝干涉与金属线栅偏振实验。',
  ],
  ultrasoundAScan: [
    '向分層組織發射單束超聲波脈衝，利用 d = ct/2 量度邊界深度，比較聲阻抗反射係數 α = [(Z₂−Z₁)/(Z₂+Z₁)]²，並觀察耦合劑如何消除 99.9% 空氣隙反射。',
    '向分层组织发射单束超声波脉冲，利用 d = ct/2 测量边界深度，比较声阻抗反射系数 α = [(Z₂−Z₁)/(Z₂+Z₁)]²，并观察耦合剂如何消除 99.9% 空气隙反射。',
  ],
  ultrasoundBScan: [
    '橫向掃描超聲波探頭，將每條掃描線的回波強度轉換為像素明暗以合成即時二維 B 掃描切面影像，探索囊腫無回波區、結石／肋骨聲影及頻率解像度權衡。',
    '横向扫描超声波探头，将每条扫描线的回波强度转换为像素明暗以合成实时二维 B 扫描切面影像，探索囊肿无回波区、结石／肋骨声影及频率分辨率权衡。',
  ],
  soundRefraction: [
    '透過連續斯涅爾定律追蹤溫度梯度大氣中的彎曲聲線，解釋為何炎熱午後出現聲學陰影而冷夜湖面傳聲甚遠。',
    '通过连续斯涅耳定律追踪温度梯度大气中的弯曲声线，解释为何炎热午后出现声学阴影而冷夜湖面传声甚远。',
  ],
  activeNoiseCancel: [
    '剖視主動降噪耳機內部結構，觀察外部咪高峰與反相器如何抵消機艙低頻噪音，以及微小延遲為何削弱高頻降噪。',
    '剖视主动降噪耳机内部结构，观察外部麦克风与反相器如何抵消机舱低频噪声，以及微小延迟为何削弱高频降噪。',
  ],
  seismicWaves: [
    '在北極觸發地震，追蹤穿越地球內部的 P 波與 S 波，透過 105°–142° P 波陰影區與 105°–180° S 波陰影區證明液態外核。',
    '在北极触发地震，追踪穿越地球内部的 P 波与 S 波，通过 105°–142° P 波阴影区与 105°–180° S 波阴影区证明液态外核。',
  ],
};

export function registerTranslations(extraDict = {}, extraDescs = {}) {
  Object.assign(DICT, extraDict);
  Object.assign(EXP_DESCS, extraDescs);
}

export function translateText(text) {
  if (!text || currentLang === 'en') return text;
  const entry = DICT[text];
  if (entry) {
    return currentLang === 'zh-Hant' ? entry[0] : entry[1];
  }
  return text;
}

export function translateExpDesc(expId, fallback) {
  if (currentLang === 'en') return fallback;
  const entry = EXP_DESCS[expId];
  if (entry) {
    return currentLang === 'zh-Hant' ? entry[0] : entry[1];
  }
  return fallback;
}
