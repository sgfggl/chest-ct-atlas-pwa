// 胸部 CT 解剖结构字典：涵盖大血管、心脏纵隔器官、气管支气管树、以及全部 18 个肺段
// 坐标系约定：z ∈ [0, 99]，0 = 胸廓入口 (T1)，99 = 膈顶下缘 (T11)

export const CATEGORY_LABELS = {
  vessel: '大血管',
  organ: '心脏与纵隔器官',
  airway: '气管与支气管',
  segment: '肺段 (Bronchopulmonary Segment)'
};

export const ANATOMY_STRUCTURES = [
  // ==================== 大血管 (Great Vessels) ====================
  {
    id: 'aortic_arch',
    code: 'AoA',
    nameZh: '主动脉弓',
    nameEn: 'Aortic Arch',
    category: 'vessel',
    color: '#ef4444',
    zRange: [22, 30],
    typicalZ: 26,
    bronchStation: 'carina',
    clinicalNote: '位于上纵隔，自右前向左后上方跨过左肺动脉和左主支气管，CT 主动脉弓层面呈典型腊肠状斜行高密度影。'
  },
  {
    id: 'asc_aorta',
    code: 'AAo',
    nameZh: '升主动脉',
    nameEn: 'Ascending Aorta',
    category: 'vessel',
    color: '#f87171',
    zRange: [31, 48],
    typicalZ: 36,
    bronchStation: 'carina',
    clinicalNote: '起自左心室主动脉瓣，位于肺动脉干右后方、上腔静脉左前方，横切面呈圆形，正常内径通常 < 35 mm。'
  },
  {
    id: 'desc_aorta',
    code: 'DAo',
    nameZh: '胸降主动脉',
    nameEn: 'Descending Thoracic Aorta',
    category: 'vessel',
    color: '#dc2626',
    zRange: [30, 96],
    typicalZ: 56,
    bronchStation: 'lmb_div',
    clinicalNote: '紧贴胸椎左前外侧下行，向下逐渐移向中线前方，是后纵隔最重要的动脉标志。'
  },
  {
    id: 'svc',
    code: 'SVC',
    nameZh: '上腔静脉',
    nameEn: 'Superior Vena Cava',
    category: 'vessel',
    color: '#3b82f6',
    zRange: [14, 52],
    typicalZ: 34,
    bronchStation: 'rmb',
    clinicalNote: '位于升主动脉右侧、气管右前方，由左右头臂静脉汇合而成，下行汇入右心房。奇静脉弓在隆突水平汇入其后壁。'
  },
  {
    id: 'mpa',
    code: 'MPA',
    nameZh: '肺动脉干',
    nameEn: 'Main Pulmonary Artery',
    category: 'vessel',
    color: '#8b5cf6',
    zRange: [33, 45],
    typicalZ: 36,
    bronchStation: 'carina',
    clinicalNote: '位于升主动脉左前方，向上后方分为左右肺动脉；正常直径应小于同层面升主动脉直径。'
  },
  {
    id: 'rpa',
    code: 'RPA',
    nameZh: '右肺动脉',
    nameEn: 'Right Pulmonary Artery',
    category: 'vessel',
    color: '#7c3aed',
    zRange: [34, 42],
    typicalZ: 36,
    bronchStation: 'bi',
    clinicalNote: '横行向右经升主动脉和上腔静脉后方、中间段支气管前方进入右肺门。'
  },
  {
    id: 'lpa',
    code: 'LPA',
    nameZh: '左肺动脉',
    nameEn: 'Left Pulmonary Artery',
    category: 'vessel',
    color: '#6d28d9',
    zRange: [33, 41],
    typicalZ: 36,
    bronchStation: 'lmb_div',
    clinicalNote: '位置较右肺动脉略高，跨过左主支气管上方进入左肺门，上方为主动脉肺动脉窗。'
  },
  {
    id: 'azygos',
    code: 'AzV',
    nameZh: '奇静脉 / 奇静脉弓',
    nameEn: 'Azygos Vein / Arch',
    category: 'vessel',
    color: '#60a5fa',
    zRange: [30, 88],
    typicalZ: 34,
    bronchStation: 'rmb',
    clinicalNote: '沿胸椎右前方上行，在气管隆突上方水平向前跨过右主支气管汇入上腔静脉后壁（奇静脉弓）。'
  },
  {
    id: 'brachiocephalic',
    code: 'BCA',
    nameZh: '头臂干 (无名动脉)',
    nameEn: 'Brachiocephalic Trunk',
    category: 'vessel',
    color: '#fb7185',
    zRange: [6, 20],
    typicalZ: 14,
    bronchStation: 'carina',
    clinicalNote: '主动脉弓发出的第一支大动脉，位于气管右前方，向上分为右颈总动脉和右锁骨下动脉。'
  },
  {
    id: 'lcca',
    code: 'LCCA',
    nameZh: '左颈总动脉',
    nameEn: 'Left Common Carotid Artery',
    category: 'vessel',
    color: '#f43f5e',
    zRange: [6, 20],
    typicalZ: 14,
    bronchStation: 'carina',
    clinicalNote: '主动脉弓第二分支，位于气管左前方。'
  },
  {
    id: 'lsa',
    code: 'LSA',
    nameZh: '左锁骨下动脉',
    nameEn: 'Left Subclavian Artery',
    category: 'vessel',
    color: '#e11d48',
    zRange: [6, 20],
    typicalZ: 14,
    bronchStation: 'carina',
    clinicalNote: '主动脉弓第三分支，位于气管左后外侧，紧邻左肺尖内侧缘。'
  },

  // ==================== 心脏与纵隔器官 (Heart & Mediastinum) ====================
  {
    id: 'right_atrium',
    code: 'RA',
    nameZh: '右心房',
    nameEn: 'Right Atrium',
    category: 'organ',
    color: '#38bdf8',
    zRange: [48, 66],
    typicalZ: 58,
    bronchStation: 'rml',
    clinicalNote: '构成心脏右缘，上接上腔静脉，下接下腔静脉，毗邻右肺中叶内侧段 (S5)。'
  },
  {
    id: 'right_ventricle',
    code: 'RV',
    nameZh: '右心室',
    nameEn: 'Right Ventricle',
    category: 'organ',
    color: '#0ea5e9',
    zRange: [50, 68],
    typicalZ: 58,
    bronchStation: 'rml',
    clinicalNote: '位于心脏最前方，紧贴胸骨后方，室壁较左心室薄，上方延续为肺动脉圆锥。'
  },
  {
    id: 'left_atrium',
    code: 'LA',
    nameZh: '左心房',
    nameEn: 'Left Atrium',
    category: 'organ',
    color: '#a855f7',
    zRange: [42, 56],
    typicalZ: 46,
    bronchStation: 'lmb_div',
    clinicalNote: '位于心脏最上方和最后方，紧邻食管和降主动脉前方，接受四支肺静脉回流。'
  },
  {
    id: 'left_ventricle',
    code: 'LV',
    nameZh: '左心室',
    nameEn: 'Left Ventricle',
    category: 'organ',
    color: '#ec4899',
    zRange: [50, 68],
    typicalZ: 58,
    bronchStation: 'lul',
    clinicalNote: '位于心脏左后下方并构成心尖，心肌壁最厚，毗邻左肺上叶舌段 (S4/S5)。'
  },
  {
    id: 'esophagus',
    code: 'Eso',
    nameZh: '食管',
    nameEn: 'Esophagus',
    category: 'organ',
    color: '#f59e0b',
    zRange: [4, 96],
    typicalZ: 40,
    bronchStation: 'carina',
    clinicalNote: '位于气管及左心房后方、胸椎前方，常呈扁平软组织影，管腔内偶见少量气体。'
  },
  {
    id: 'sternum',
    code: 'Stn',
    nameZh: '胸骨',
    nameEn: 'Sternum',
    category: 'organ',
    color: '#cbd5e1',
    zRange: [10, 78],
    typicalZ: 38,
    bronchStation: 'carina',
    clinicalNote: '前胸壁正中扁骨，由胸骨柄、胸骨体及剑突构成，胸骨角平对 T4–T5 椎间盘及气管隆突。'
  },
  {
    id: 'vertebra',
    code: 'T-Vert',
    nameZh: '胸椎',
    nameEn: 'Thoracic Vertebra',
    category: 'organ',
    color: '#94a3b8',
    zRange: [0, 99],
    typicalZ: 44,
    bronchStation: 'carina',
    clinicalNote: '后正中骨性标志，椎体前方有奇静脉、胸降主动脉及食管毗邻。'
  },

  // ==================== 气管与支气管 (Airways) ====================
  {
    id: 'trachea',
    code: 'Tr',
    nameZh: '气管',
    nameEn: 'Trachea',
    category: 'airway',
    color: '#fbbf24',
    zRange: [2, 36],
    typicalZ: 22,
    bronchStation: 'carina',
    clinicalNote: '位于上纵隔中线，前壁及侧壁为马蹄形透明软骨环，后壁为平滑膜部；CT 呈圆形或马蹄形透亮含气腔。'
  },
  {
    id: 'carina',
    code: 'Carina',
    nameZh: '气管隆突',
    nameEn: 'Main Carina',
    category: 'airway',
    color: '#f59e0b',
    zRange: [31, 33],
    typicalZ: 32,
    bronchStation: 'carina',
    clinicalNote: '气管在 T4–T5 水平分叉为左右主支气管处，支气管镜下呈锐利前后走行的嵴状结构（12点向前，6点向后）。'
  },
  {
    id: 'rmb',
    code: 'RMB',
    nameZh: '右主支气管',
    nameEn: 'Right Main Bronchus',
    category: 'airway',
    color: '#fcd34d',
    zRange: [39, 45],
    typicalZ: 41,
    bronchStation: 'rmb',
    clinicalNote: '较左主支气管粗、短、直（长约 1.5–2 cm），异物易坠入；右侧壁 2–3 点方向即分出右上叶支气管。'
  },
  {
    id: 'bi',
    code: 'BI',
    nameZh: '右中间段支气管',
    nameEn: 'Bronchus Intermedius',
    category: 'airway',
    color: '#eab308',
    zRange: [45, 56],
    typicalZ: 50,
    bronchStation: 'bi',
    clinicalNote: '右上叶开口下方至中叶/下叶背段开口之间的右支气管主干，CT 上后壁紧邻无肺组织遮挡的“中间段支气管后壁线”。'
  },
  {
    id: 'lmb',
    code: 'LMB',
    nameZh: '左主支气管',
    nameEn: 'Left Main Bronchus',
    category: 'airway',
    color: '#facc15',
    zRange: [39, 52],
    typicalZ: 45,
    bronchStation: 'lmb_div',
    clinicalNote: '较右主支气管细、长、斜行（长约 4–5 cm），上方有主动脉弓及左肺动脉跨过，末端分为左上叶和左下叶支气管。'
  },

  // ==================== 右肺上叶 (RUL: S1, S2, S3) ====================
  {
    id: 'r_s1',
    code: 'RS1 / RB1',
    nameZh: '右肺上叶尖段 (S1)',
    nameEn: 'Right Apical Segment',
    lobe: '右肺上叶 (RUL)',
    bronchusCode: 'RB1',
    category: 'segment',
    color: '#2dd4bf',
    zRange: [8, 30],
    typicalZ: 20,
    bronchStation: 'rul',
    clinicalNote: '占据右肺尖部。气管镜进入右上叶开口呈“品”字形三叉时，RB1 位于最内上方（约 12 点位）。'
  },
  {
    id: 'r_s2',
    code: 'RS2 / RB2',
    nameZh: '右肺上叶后段 (S2)',
    nameEn: 'Right Posterior Segment',
    lobe: '右肺上叶 (RUL)',
    bronchusCode: 'RB2',
    category: 'segment',
    color: '#14b8a6',
    zRange: [22, 46],
    typicalZ: 34,
    bronchStation: 'rul',
    clinicalNote: '位于右上叶后外侧，紧邻右斜裂上部前方；肺结核好发部位。右上叶“品”字形三叉中按顺时针（尖-后-前）位于右下方（约 4–5 点位）。'
  },
  {
    id: 'r_s3',
    code: 'RS3 / RB3',
    nameZh: '右肺上叶前段 (S3)',
    nameEn: 'Right Anterior Segment',
    lobe: '右肺上叶 (RUL)',
    bronchusCode: 'RB3',
    category: 'segment',
    color: '#0d9488',
    zRange: [24, 50],
    typicalZ: 38,
    bronchStation: 'rul',
    clinicalNote: '位于右上叶前部、右水平裂上方。右上叶“品”字形三叉中按顺时针（尖-后-前）位于左下方（约 7–8 点位）。'
  },

  // ==================== 右肺中叶 (RML: S4, S5) ====================
  {
    id: 'r_s4',
    code: 'RS4 / RB4',
    nameZh: '右肺中叶外侧段 (S4)',
    nameEn: 'Right Lateral Segment',
    lobe: '右肺中叶 (RML)',
    bronchusCode: 'RB4',
    category: 'segment',
    color: '#38bdf8',
    zRange: [52, 74],
    typicalZ: 62,
    bronchStation: 'rml',
    clinicalNote: '位于右水平裂下方、右斜裂前方之外侧部。头侧进镜进入右中叶开口后，RB4 位于外侧（屏幕右/约 3 点位）。'
  },
  {
    id: 'r_s5',
    code: 'RS5 / RB5',
    nameZh: '右肺中叶内侧段 (S5)',
    nameEn: 'Right Medial Segment',
    lobe: '右肺中叶 (RML)',
    bronchusCode: 'RB5',
    category: 'segment',
    color: '#0284c7',
    zRange: [56, 82],
    typicalZ: 68,
    bronchStation: 'rml',
    clinicalNote: '紧贴右心房外侧缘（病变时出现“右心缘轮廓征”）。头侧进镜进入右中叶支气管后，RB5 位于内侧（屏幕左/约 9 点位）。'
  },

  // ==================== 右肺下叶 (RLL: S6, S7, S8, S9, S10) ====================
  {
    id: 'r_s6',
    code: 'RS6 / RB6',
    nameZh: '右肺下叶背段 (S6)',
    nameEn: 'Right Superior Segment',
    lobe: '右肺下叶 (RLL)',
    bronchusCode: 'RB6',
    category: 'segment',
    color: '#34d399',
    zRange: [44, 68],
    typicalZ: 56,
    bronchStation: 'bi',
    clinicalNote: '位于右斜裂后方、下叶最上部，仰卧位误吸/吸入性肺炎常见受累段。镜下在中间段支气管末端 6 点位（正后壁）独立开口。'
  },
  {
    id: 'r_s7',
    code: 'RS7 / RB7',
    nameZh: '右肺下叶内基底段 (S7)',
    nameEn: 'Right Medial Basal Segment',
    lobe: '右肺下叶 (RLL)',
    bronchusCode: 'RB7',
    category: 'segment',
    color: '#10b981',
    zRange: [68, 92],
    typicalZ: 80,
    bronchStation: 'rll_basal',
    clinicalNote: '紧贴下腔静脉及右心房后内侧，是右下叶最小基底段。头侧进镜在右下叶基底干最先向内侧（屏幕左/约 9 点位）分出。'
  },
  {
    id: 'r_s8',
    code: 'RS8 / RB8',
    nameZh: '右肺下叶前基底段 (S8)',
    nameEn: 'Right Anterior Basal Segment',
    lobe: '右肺下叶 (RLL)',
    bronchusCode: 'RB8',
    category: 'segment',
    color: '#059669',
    zRange: [68, 94],
    typicalZ: 82,
    bronchStation: 'rll_basal',
    clinicalNote: '位于右斜裂后下方、右下叶基底前外侧。镜下基底段开口中位于前外侧（约 11–12 点位）。'
  },
  {
    id: 'r_s9',
    code: 'RS9 / RB9',
    nameZh: '右肺下叶外基底段 (S9)',
    nameEn: 'Right Lateral Basal Segment',
    lobe: '右肺下叶 (RLL)',
    bronchusCode: 'RB9',
    category: 'segment',
    color: '#047857',
    zRange: [70, 95],
    typicalZ: 84,
    bronchStation: 'rll_basal',
    clinicalNote: '夹于前基底段 (S8) 与后基底段 (S10) 之间，紧贴外侧胸壁。头侧进镜位于基底干外侧（屏幕右/约 3 点位）。'
  },
  {
    id: 'r_s10',
    code: 'RS10 / RB10',
    nameZh: '右肺下叶后基底段 (S10)',
    nameEn: 'Right Posterior Basal Segment',
    lobe: '右肺下叶 (RLL)',
    bronchusCode: 'RB10',
    category: 'segment',
    color: '#065f46',
    zRange: [68, 96],
    typicalZ: 84,
    bronchStation: 'rll_basal',
    clinicalNote: '右下叶最后下方、贴近脊柱旁沟和后肋膈角，体积最大。镜下位于基底干最后下方（约 6 点位）。'
  },

  // ==================== 左肺上叶 (LUL: S1+2, S3, S4, S5) ====================
  {
    id: 'l_s1_2',
    code: 'LS1+2 / LB1+2',
    nameZh: '左肺上叶尖后段 (S1+2)',
    nameEn: 'Left Apicoposterior Segment',
    lobe: '左肺上叶 (LUL)',
    bronchusCode: 'LB1+2',
    category: 'segment',
    color: '#a78bfa',
    zRange: [10, 44],
    typicalZ: 28,
    bronchStation: 'lul',
    clinicalNote: '左肺尖部与后部合为尖后段，位于左斜裂上部前方。镜下经左上叶固有支进入，位于后上方。'
  },
  {
    id: 'l_s3',
    code: 'LS3 / LB3',
    nameZh: '左肺上叶前段 (S3)',
    nameEn: 'Left Anterior Segment',
    lobe: '左肺上叶 (LUL)',
    bronchusCode: 'LB3',
    category: 'segment',
    color: '#8b5cf6',
    zRange: [24, 52],
    typicalZ: 38,
    bronchStation: 'lul',
    clinicalNote: '位于左上叶前部、主动脉弓及肺动脉干外侧。镜下经左上叶固有支向前方分出。'
  },
  {
    id: 'l_s4',
    code: 'LS4 / LB4',
    nameZh: '左肺上叶上舌段 (S4)',
    nameEn: 'Left Superior Lingular Segment',
    lobe: '左肺上叶 (LUL)',
    bronchusCode: 'LB4',
    category: 'segment',
    color: '#c084fc',
    zRange: [52, 72],
    typicalZ: 60,
    bronchStation: 'lul',
    clinicalNote: '相当于右侧中叶的上部，位于前段下方、下舌段上方。镜下从左上叶下支（舌叶支）上方分出。'
  },
  {
    id: 'l_s5',
    code: 'LS5 / LB5',
    nameZh: '左肺上叶下舌段 (S5)',
    nameEn: 'Left Inferior Lingular Segment',
    lobe: '左肺上叶 (LUL)',
    bronchusCode: 'LB5',
    category: 'segment',
    color: '#e879f9',
    zRange: [64, 86],
    typicalZ: 74,
    bronchStation: 'lul',
    clinicalNote: '紧贴左心室及心尖左缘（病变时出现“左心缘轮廓征”）。镜下位于舌叶支下方。'
  },

  // ==================== 左肺下叶 (LLL: S6, S7+8, S9, S10) ====================
  {
    id: 'l_s6',
    code: 'LS6 / LB6',
    nameZh: '左肺下叶背段 (S6)',
    nameEn: 'Left Superior Segment',
    lobe: '左肺下叶 (LLL)',
    bronchusCode: 'LB6',
    category: 'segment',
    color: '#fb923c',
    zRange: [44, 68],
    typicalZ: 56,
    bronchStation: 'lll',
    clinicalNote: '位于左斜裂后方、左下叶最上部。镜下进入左下叶入口后，立即在正后壁 6 点位可见 LB6 独立开口（与右侧 RB6 镜像对称）。'
  },
  {
    id: 'l_s7_8',
    code: 'LS7+8 / LB7+8',
    nameZh: '左肺下叶前内基底段 (S7+8)',
    nameEn: 'Left Anteromedial Basal Segment',
    lobe: '左肺下叶 (LLL)',
    bronchusCode: 'LB7+8',
    category: 'segment',
    color: '#f97316',
    zRange: [68, 92],
    typicalZ: 80,
    bronchStation: 'lll',
    clinicalNote: '因心脏偏向左侧，左侧内基底段与前基底段常共干合称为前内基底段 (S7+8)。头侧进镜位于左基底干前内侧（屏幕右上/1–2 点位）。'
  },
  {
    id: 'l_s9',
    code: 'LS9 / LB9',
    nameZh: '左肺下叶外基底段 (S9)',
    nameEn: 'Left Lateral Basal Segment',
    lobe: '左肺下叶 (LLL)',
    bronchusCode: 'LB9',
    category: 'segment',
    color: '#ea580c',
    zRange: [70, 95],
    typicalZ: 84,
    bronchStation: 'lll',
    clinicalNote: '位于左下叶基底外侧、前内基底段与后基底段之间。头侧进镜位于左基底干外侧（屏幕左/约 9 点位）。'
  },
  {
    id: 'l_s10',
    code: 'LS10 / LB10',
    nameZh: '左肺下叶后基底段 (S10)',
    nameEn: 'Left Posterior Basal Segment',
    lobe: '左肺下叶 (LLL)',
    bronchusCode: 'LB10',
    category: 'segment',
    color: '#c2410c',
    zRange: [68, 96],
    typicalZ: 84,
    bronchStation: 'lll',
    clinicalNote: '位于左下叶最后下方，紧邻胸降主动脉和左后肋膈角。镜下位于左基底干后方（约 6 点位）。'
  }
];

export const STRUCTURE_BY_ID = Object.fromEntries(
  ANATOMY_STRUCTURES.map((s) => [s.id, s])
);

export const SLICE_LANDMARKS = [
  { z: 16, label: '胸廓入口 (T2)', short: '胸廓入口' },
  { z: 26, label: '主动脉弓 (T3-T4)', short: '主动脉弓' },
  { z: 32, label: '气管隆突 (T4-T5)', short: '气管隆突' },
  { z: 36, label: '肺动脉分叉 (T5-T6)', short: '肺动脉分叉' },
  { z: 46, label: '左心房/中舌叶 (T7)', short: '左心房/中舌叶' },
  { z: 58, label: '心脏四腔/基底段 (T8-T9)', short: '心脏四腔/基底段' }
];

export function getLevelDescription(z) {
  if (z < 21) return '胸廓入口 / 上纵隔 (T1–T2)';
  if (z < 31) return '主动脉弓层面 (T3–T4)';
  if (z < 35) return '气管隆突层面 (T4–T5)';
  if (z < 43) return '肺动脉分叉 / 肺门 (T5–T6)';
  if (z < 53) return '左心房 / 肺静脉层面 (T6–T7)';
  if (z < 68) return '心脏四腔 / 下叶基底段 (T8–T9)';
  return '膈顶 / 后肋膈角 (T10–T11)';
}
