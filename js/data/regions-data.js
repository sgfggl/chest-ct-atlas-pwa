// 多部位 CT 精密校准解剖数据库：头部 CT、颈部 CT、鼻咽喉(含全组鼻窦) CT、全腹部 CT
// 所有 (x, y, rx, ry, zRange, typicalZ) 均基于真实 CT 坐标网格逐层实测校准，消除漂移
// 坐标系：nx < 0 患者右(屏幕左)，nx > 0 患者左(屏幕右)；ny < 0 前(上)，ny > 0 后(下)；z ∈ [0, 99]

export const REGION_LIST = [
  { id: 'chest', label: '胸部 CT', short: '胸部' },
  { id: 'head', label: '头部 CT', short: '头部' },
  { id: 'neck', label: '颈部 CT', short: '颈部' },
  { id: 'ent', label: '鼻咽喉 CT', short: '鼻咽喉' },
  { id: 'abdomen', label: '全腹部 CT', short: '全腹部' }
];

export const REGION_CONFIGS = {
  // ==================== 1. 头部 CT (CT-brain.nrrd 实测校准) ====================
  head: {
    id: 'head',
    nameZh: '头部 CT',
    datasetBase: './datasets/real-head-ct/',
    defaultSlice: 47,
    windows: {
      lung: { label: '脑窗', badge: '脑窗 W:90 L:40' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2400 L:500' }
    },
    landmarks: [
      { z: 17, label: '高位顶叶 / 颅顶' },
      { z: 34, label: '半卵圆中心' },
      { z: 47, label: '基底节 / 侧脑室' },
      { z: 61, label: '额窦 / 鞍上池 / 中脑' },
      { z: 75, label: '筛蝶窦 / 脑桥 / 小脑' },
      { z: 88, label: '上颌窦 / 鼻咽 / 寰椎' }
    ],
    companionTitle: '脑血管供血区与颅脑解剖对照',
    companionSub: '点击下方脑区、脑室或全组鼻窦，精准联动至对应头部 CT 层面',
    companionCards: [
      { id: 'h_frontal', tag: 'ACA / MCA', title: '额叶 (前/中动脉供血)', desc: '大脑前动脉供血内侧面，大脑中动脉供血外侧凸面' },
      { id: 'h_basal_ganglia', tag: '豆纹动脉', title: '豆状核 / 基底节 / 内囊', desc: '高血压脑出血最高发区（壳核、苍白球、内囊后肢）' },
      { id: 'h_thalamus', tag: 'PCA 穿支', title: '丘脑与第三脑室', desc: '第三脑室两侧感觉中继站，大脑后动脉穿支供血' },
      { id: 'h_lat_vent', tag: 'CSF', title: '侧脑室前角 / 三角区', desc: '评估脑积水、脑萎缩与中线移位的关键标志' },
      { id: 'h_pons', tag: '基底动脉', title: '脑桥与小脑半球', desc: '后颅窝生命中枢，紧邻第四脑室与基底动脉' },
      { id: 'h_ethmoid', tag: '骨窗鼻窦', title: '全组鼻窦 (额/筛/蝶/上颌窦)', desc: '切至骨窗可完整浏览四大副鼻窦与乳突气房' }
    ],
    structures: [
      // 脑窗结构 (win: 'lung') — 实测对齐 grid_head.png
      {
        id: 'h_centrum', code: 'CSO', nameZh: '半卵圆中心', nameEn: 'Centrum Semiovale', category: 'organ', win: 'lung',
        color: '#60a5fa', x: -0.22, y: -0.05, rx: 0.22, ry: 0.24, zRange: [24, 39], typicalZ: 34,
        clinicalNote: '侧脑室顶部上方的大脑半球深部白质区，分水岭脑梗死（串珠样梗死）好发部位。'
      },
      {
        id: 'h_frontal', code: 'FL', nameZh: '额叶', nameEn: 'Frontal Lobe', category: 'organ', win: 'lung',
        color: '#38bdf8', x: -0.24, y: -0.46, rx: 0.22, ry: 0.20, zRange: [18, 65], typicalZ: 47,
        clinicalNote: '位于中央沟前方、大脑镰两侧，负责运动执行与高级认知功能。'
      },
      {
        id: 'h_parietal', code: 'PL', nameZh: '顶叶', nameEn: 'Parietal Lobe', category: 'organ', win: 'lung',
        color: '#2dd4bf', x: 0.28, y: 0.22, rx: 0.22, ry: 0.24, zRange: [12, 42], typicalZ: 34,
        clinicalNote: '位于中央沟后方、顶枕沟前方，负责躯体感觉与空间整合。'
      },
      {
        id: 'h_occipital', code: 'OL', nameZh: '枕叶', nameEn: 'Occipital Lobe', category: 'organ', win: 'lung',
        color: '#a78bfa', x: -0.22, y: 0.56, rx: 0.22, ry: 0.16, zRange: [40, 66], typicalZ: 47,
        clinicalNote: '位于大脑半球最后部，视觉皮层中枢，由大脑后动脉 (PCA) 供血。'
      },
      {
        id: 'h_temporal', code: 'TL', nameZh: '颞叶', nameEn: 'Temporal Lobe', category: 'organ', win: 'lung',
        color: '#fb923c', x: 0.42, y: 0.04, rx: 0.16, ry: 0.22, zRange: [54, 78], typicalZ: 61,
        clinicalNote: '位于中颅窝、外侧裂下方，负责听觉、语言理解及记忆（内侧为海马）。'
      },
      {
        id: 'h_falx', code: 'Falx', nameZh: '大脑镰', nameEn: 'Falx Cerebri', category: 'vessel', win: 'lung',
        color: '#cbd5e1', x: 0.01, y: -0.44, rx: 0.03, ry: 0.22, zRange: [14, 56], typicalZ: 34,
        clinicalNote: '纵行于大脑纵裂的高密度硬脑膜褶皱，是判断脑中线是否居中的标准基准线。'
      },
      {
        id: 'h_lat_vent', code: 'LVent', nameZh: '侧脑室前角 / 三角区', nameEn: 'Lateral Ventricle', category: 'airway', win: 'lung',
        color: '#22d3ee', x: -0.08, y: -0.14, rx: 0.08, ry: 0.12, zRange: [38, 56], typicalZ: 47,
        clinicalNote: '含脑脊液呈对称低密度影，侧脑室前角受压或中线移位提示占位效应。'
      },
      {
        id: 'h_caudate', code: 'CN', nameZh: '尾状核头', nameEn: 'Head of Caudate Nucleus', category: 'organ', win: 'lung',
        color: '#fbbf24', x: 0.12, y: -0.20, rx: 0.06, ry: 0.08, zRange: [42, 54], typicalZ: 47,
        clinicalNote: '紧贴侧脑室额角外侧壁的灰质核团，尾状核出血易破入侧脑室。'
      },
      {
        id: 'h_basal_ganglia', code: 'LN/IC', nameZh: '豆状核与内囊', nameEn: 'Lentiform Nucleus & Internal Capsule', category: 'organ', win: 'lung',
        color: '#f59e0b', x: 0.24, y: -0.06, rx: 0.10, ry: 0.12, zRange: [43, 55], typicalZ: 47,
        clinicalNote: '由壳核、苍白球及内侧 V 字形内囊组成，是高血压脑出血最高发区域。'
      },
      {
        id: 'h_thalamus', code: 'Thal', nameZh: '丘脑', nameEn: 'Thalamus', category: 'organ', win: 'lung',
        color: '#ec4899', x: -0.12, y: 0.12, rx: 0.09, ry: 0.11, zRange: [44, 56], typicalZ: 47,
        clinicalNote: '位于第三脑室两侧、内囊后肢内侧，为全身浅深感觉的重要中继站。'
      },
      {
        id: 'h_midbrain', code: 'MB', nameZh: '中脑与鞍上池', nameEn: 'Midbrain & Suprasellar Cistern', category: 'organ', win: 'lung',
        color: '#f43f5e', x: 0.0, y: 0.04, rx: 0.14, ry: 0.12, zRange: [56, 67], typicalZ: 61,
        clinicalNote: '鞍上池呈五角/六角星形脑脊液低密度，蛛网膜下腔出血时呈典型高密度铸型。'
      },
      {
        id: 'h_pons', code: 'Pons', nameZh: '脑桥与第四脑室', nameEn: 'Pons & 4th Ventricle', category: 'organ', win: 'lung',
        color: '#ef4444', x: 0.0, y: 0.20, rx: 0.14, ry: 0.12, zRange: [68, 82], typicalZ: 75,
        clinicalNote: '位于斜坡正后方，前方紧贴基底动脉，后方为半月形第四脑室。'
      },
      {
        id: 'h_cerebellum', code: 'Cbll', nameZh: '小脑半球', nameEn: 'Cerebellar Hemisphere', category: 'organ', win: 'lung',
        color: '#34d399', x: -0.26, y: 0.50, rx: 0.22, ry: 0.16, zRange: [66, 86], typicalZ: 75,
        clinicalNote: '位于后颅窝、小脑幕下方，小脑出血易压迫第四脑室引发急性梗阻性脑积水。'
      },
      {
        id: 'h_orbit', code: 'Orb', nameZh: '眼球与视神经', nameEn: 'Globe & Optic Nerve', category: 'organ', win: 'lung',
        color: '#38bdf8', x: 0.30, y: -0.62, rx: 0.13, ry: 0.12, zRange: [69, 81], typicalZ: 75,
        clinicalNote: '前部可见高密度晶状体，后方为视神经及眼外肌，外伤重点排查眶壁骨折与球后血肿。'
      },
      // 骨窗结构 (win: 'mediastinal') — 含全组四大鼻窦 + 颅骨 + 乳突 + 寰椎
      {
        id: 'h_skull', code: 'Calv', nameZh: '颅骨内外板', nameEn: 'Calvarium (Skull)', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: -0.58, y: -0.06, rx: 0.08, ry: 0.36, zRange: [10, 72], typicalZ: 47,
        clinicalNote: '骨窗下排查线性骨折、凹陷性骨折及颅缝分离的首选窗位。'
      },
      {
        id: 'h_frontal_sinus', code: 'FS', nameZh: '额窦', nameEn: 'Frontal Sinus', category: 'airway', win: 'mediastinal',
        color: '#38bdf8', x: 0.08, y: -0.78, rx: 0.16, ry: 0.06, zRange: [44, 65], typicalZ: 61,
        clinicalNote: '位于额骨眉弓深面，骨窗下清晰显示额窦前后壁连续性及气化情况。'
      },
      {
        id: 'h_ethmoid', code: 'EthS', nameZh: '筛窦', nameEn: 'Ethmoid Sinus', category: 'airway', win: 'mediastinal',
        color: '#2dd4bf', x: 0.0, y: -0.46, rx: 0.14, ry: 0.16, zRange: [69, 82], typicalZ: 75,
        clinicalNote: '位于双侧眼眶内侧壁（纸样板）之间，由前后组蜂窝状筛房构成。'
      },
      {
        id: 'h_sphenoid', code: 'SphS', nameZh: '蝶窦', nameEn: 'Sphenoid Sinus', category: 'airway', win: 'mediastinal',
        color: '#a78bfa', x: 0.02, y: -0.15, rx: 0.14, ry: 0.12, zRange: [70, 83], typicalZ: 75,
        clinicalNote: '位于颅底中央、鞍底下方，两侧紧邻海绵窦及颈内动脉海绵窦段。'
      },
      {
        id: 'h_maxillary', code: 'MaxS', nameZh: '上颌窦', nameEn: 'Maxillary Sinus', category: 'airway', win: 'mediastinal',
        color: '#34d399', x: -0.26, y: -0.42, rx: 0.14, ry: 0.16, zRange: [84, 96], typicalZ: 88,
        clinicalNote: '位于眼眶下方、双侧鼻腔外侧，为体积最大的副鼻窦。'
      },
      {
        id: 'h_mastoid', code: 'Mast', nameZh: '颞骨乳突气房', nameEn: 'Mastoid Air Cells', category: 'airway', win: 'mediastinal',
        color: '#f59e0b', x: -0.48, y: 0.26, rx: 0.14, ry: 0.14, zRange: [70, 86], typicalZ: 75,
        clinicalNote: '颞骨岩部后外侧蜂窝状含气腔，颅底骨折积血或乳突炎时呈软组织密度影。'
      },
      {
        id: 'h_c1', code: 'C1', nameZh: '寰椎与枕骨大孔区', nameEn: 'Atlas (C1) & Foramen Magnum', category: 'organ', win: 'mediastinal',
        color: '#94a3b8', x: 0.0, y: 0.34, rx: 0.20, ry: 0.14, zRange: [84, 98], typicalZ: 88,
        clinicalNote: '颅颈交界骨性标志，评估寰枢椎半脱位及齿状突骨折。'
      }
    ]
  },

  // ==================== 2. 颈部 CT (real-neck-ct 实测校准) ====================
  neck: {
    id: 'neck',
    nameZh: '颈部 CT',
    datasetBase: './datasets/real-neck-ct/',
    defaultSlice: 75,
    windows: {
      lung: { label: '软组织/气道窗', badge: '软组织窗 W:1200 L:100' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2800 L:600' }
    },
    landmarks: [
      { z: 34, label: '软腭 / 寰椎 C1' },
      { z: 54, label: '口咽 / 枢椎 C2' },
      { z: 75, label: '舌根 / 下颌体 / C3' },
      { z: 92, label: '舌骨 / 会厌 / C4' }
    ],
    companionTitle: '颈部 Robbins 淋巴结分区 (I–III) & 颈深间隙',
    companionSub: '点击下方淋巴结分区、颈动脉鞘或颈椎标志，联动颈部 CT 精确层面',
    companionCards: [
      { id: 'n_level1', tag: 'Level I', title: 'Robbins I 区 (颏下/颌下)', desc: '位于下颌骨下缘与舌骨之间，口腔/口底肿瘤首站引流' },
      { id: 'n_level2', tag: 'Level II', title: 'Robbins II 区 (颈内静脉上组)', desc: '颅底至舌骨水平，胸锁乳突肌深面、颈动脉鞘周围' },
      { id: 'n_level3', tag: 'Level III', title: 'Robbins III 区 (颈内静脉中组)', desc: '舌骨下缘向下延伸，紧邻颈动脉鞘外侧' },
      { id: 'n_carotid', tag: 'ICA / IJV', title: '颈动脉鞘 (颈动脉 + 颈内静脉)', desc: '颈深核心血管通道，ICU 颈内静脉置管关键解剖区' },
      { id: 'n_parapharyngeal', tag: 'PPS', title: '咽旁间隙与腮腺深叶', desc: '位于咽缩肌外侧的脂肪三角间隙，定位颈深肿瘤起源' },
      { id: 'n_hyoid', tag: '骨窗标志', title: '舌骨 (C3-C4) 与颈椎', desc: '划分 II/III 组淋巴结与口咽/喉咽交界的核心骨性标志' }
    ],
    structures: [
      // 软组织/气道窗 (实测对齐 grid_ent.png 下半部)
      {
        id: 'n_airway', code: 'Phx', nameZh: '口咽 / 喉咽气道', nameEn: 'Oropharyngeal & Hypopharyngeal Airway', category: 'airway', win: 'lung',
        color: '#22d3ee', x: 0.0, y: 0.28, rx: 0.20, ry: 0.09, zRange: [30, 98], typicalZ: 75,
        clinicalNote: '位于颈椎前方、舌根与会厌后方的含气通道，气道评估与气管插管关键路径。'
      },
      {
        id: 'n_tongue', code: 'Tng', nameZh: '舌体 / 舌根与口底肌', nameEn: 'Tongue Base & Floor of Mouth', category: 'organ', win: 'lung',
        color: '#fb7185', x: 0.0, y: -0.06, rx: 0.30, ry: 0.22, zRange: [44, 88], typicalZ: 75,
        clinicalNote: '占口咽前壁，仰卧位镇静后舌根后坠是上气道梗阻最常见原因。'
      },
      {
        id: 'n_parotid', code: 'Par', nameZh: '腮腺下极 / 咀嚼肌间隙', nameEn: 'Parotid & Masticator Space', category: 'organ', win: 'lung',
        color: '#34d399', x: 0.56, y: 0.14, rx: 0.12, ry: 0.18, zRange: [24, 62], typicalZ: 54,
        clinicalNote: '包绕下颌升支及咬肌外侧，面神经穿行于腮腺浅深叶之间。'
      },
      {
        id: 'n_submandibular', code: 'SMG', nameZh: '颌下腺', nameEn: 'Submandibular Gland', category: 'organ', win: 'lung',
        color: '#2dd4bf', x: 0.34, y: -0.04, rx: 0.11, ry: 0.12, zRange: [64, 94], typicalZ: 75,
        clinicalNote: '位于下颌骨体后内下方，紧邻 Robbins IB 组淋巴结。'
      },
      {
        id: 'n_parapharyngeal', code: 'PPS', nameZh: '咽旁间隙', nameEn: 'Parapharyngeal Space', category: 'segment', win: 'lung',
        color: '#60a5fa', x: -0.34, y: 0.20, rx: 0.10, ry: 0.10, zRange: [24, 66], typicalZ: 54,
        clinicalNote: '倒锥形脂肪间隙，其移位方向可准确判断肿瘤源自腮腺、咽黏膜还是颈动脉鞘。'
      },
      {
        id: 'n_carotid', code: 'CS', nameZh: '颈动脉鞘 (颈动脉/颈内静脉)', nameEn: 'Carotid Sheath (ICA/IJV)', category: 'vessel', win: 'lung',
        color: '#ef4444', x: -0.34, y: 0.46, rx: 0.10, ry: 0.11, zRange: [28, 98], typicalZ: 75,
        clinicalNote: '包绕颈总/颈内动脉、颈内静脉与迷走神经；颈内静脉多位于动脉前外侧。'
      },
      {
        id: 'n_scm', code: 'SCM', nameZh: '胸锁乳突肌', nameEn: 'Sternocleidomastoid Muscle', category: 'organ', win: 'lung',
        color: '#f59e0b', x: 0.48, y: 0.44, rx: 0.11, ry: 0.16, zRange: [40, 98], typicalZ: 92,
        clinicalNote: '颈侧最显著浅表肌性标志，覆盖于颈动脉鞘及 II/III 组淋巴结浅面。'
      },
      {
        id: 'n_level1', code: 'L-I', nameZh: 'Robbins I 区 (颏下/颌下组)', nameEn: 'Neck Node Level I', category: 'segment', win: 'lung',
        color: '#10b981', x: -0.24, y: -0.28, rx: 0.13, ry: 0.10, zRange: [60, 92], typicalZ: 75,
        clinicalNote: '位于下颌体下方与舌骨上方之间，引流口腔前部与口底。'
      },
      {
        id: 'n_level2', code: 'L-II', nameZh: 'Robbins II 区 (颈内静脉上组)', nameEn: 'Neck Node Level II', category: 'segment', win: 'lung',
        color: '#38bdf8', x: -0.46, y: 0.34, rx: 0.10, ry: 0.12, zRange: [28, 82], typicalZ: 54,
        clinicalNote: '自颅底至舌骨水平，位于颈内静脉周围，头颈肿瘤最常见淋巴结转移区。'
      },
      {
        id: 'n_level3', code: 'L-III', nameZh: 'Robbins III 区 (颈内静脉中组)', nameEn: 'Neck Node Level III', category: 'segment', win: 'lung',
        color: '#a78bfa', x: -0.44, y: 0.38, rx: 0.10, ry: 0.12, zRange: [84, 98], typicalZ: 92,
        clinicalNote: '位于舌骨下缘以下，紧邻颈内静脉中段。'
      },
      // 骨窗结构 (win: 'mediastinal')
      {
        id: 'n_mandible', code: 'Mand', nameZh: '下颌骨 (体/角/升支)', nameEn: 'Mandible', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: 0.0, y: -0.32, rx: 0.42, ry: 0.16, zRange: [30, 96], typicalZ: 75,
        clinicalNote: '马蹄形下颌骨支架，骨窗清晰评估下颌骨骨折及牙槽骨病变。'
      },
      {
        id: 'n_hyoid', code: 'Hyoid', nameZh: '舌骨 (U 形骨性标志)', nameEn: 'Hyoid Bone', category: 'organ', win: 'mediastinal',
        color: '#fbbf24', x: 0.0, y: 0.16, rx: 0.22, ry: 0.06, zRange: [86, 98], typicalZ: 92,
        clinicalNote: '平对 C3–C4 椎间盘水平，呈典型马蹄/U 形高密度影，是划分颈部 II/III 组淋巴结的解剖界标。'
      },
      {
        id: 'n_cvert', code: 'C-Vert', nameZh: '颈椎体与椎管 (C1–C4)', nameEn: 'Cervical Vertebra & Canal', category: 'organ', win: 'mediastinal',
        color: '#94a3b8', x: 0.0, y: 0.64, rx: 0.22, ry: 0.18, zRange: [20, 98], typicalZ: 75,
        clinicalNote: '后正中颈椎骨性结构，骨窗清晰显示椎体、横突孔（椎动脉通道）及椎管。'
      }
    ]
  },

  // ==================== 3. 鼻咽喉 CT (全组四大鼻窦 + 鼻咽 + 口咽 + 喉咽 实测校准) ====================
  ent: {
    id: 'ent',
    nameZh: '鼻咽喉 CT',
    datasetBase: './datasets/real-ent-ct/',
    defaultSlice: 44,
    windows: {
      lung: { label: '气道/软组织窗', badge: '气道窗 W:1200 L:100' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2800 L:600' }
    },
    landmarks: [
      { z: 4, label: '额窦 / 眶顶' },
      { z: 16, label: '筛窦 / 蝶窦 / 眼眶' },
      { z: 38, label: '全组上颌窦 / 鼻道' },
      { z: 45, label: '鼻咽腔 / 咽隐窝' },
      { z: 68, label: '口咽 / 扁桃体 / 舌根' },
      { z: 93, label: '舌骨 / 会厌 / 喉咽' }
    ],
    companionTitle: '全组鼻窦 & 电子鼻咽喉镜解剖对照',
    companionSub: '完整覆盖额窦、筛窦、蝶窦、上颌窦及鼻咽/口咽/会厌喉咽，点击一键定位',
    companionCards: [
      { id: 'e_frontal', tag: '额窦', title: '额窦 (Frontal Sinus)', desc: '前额深面含气窦腔，经额隐窝引流至中鼻道' },
      { id: 'e_ethmoid', tag: '筛窦', title: '筛窦 (Ethmoid Sinus)', desc: '双侧眼眶内侧壁之间蜂窝状气房，分前/后组筛窦' },
      { id: 'e_sphenoid', tag: '蝶窦', title: '蝶窦 (Sphenoid Sinus)', desc: '颅底中央蝶骨体内，紧邻视神经管与海绵窦颈内动脉' },
      { id: 'e_maxillary', tag: '上颌窦', title: '上颌窦与窦口鼻道复合体', desc: '最大副鼻窦，鼻窦炎/真菌球/息肉最高发部位' },
      { id: 'e_nasopharynx', tag: '鼻咽镜', title: '鼻咽腔、咽隐窝与咽鼓管圆枕', desc: '鼻咽癌好发于咽隐窝 (Rosenmüller 窝)，镜下关注双侧对称' },
      { id: 'e_epiglottis', tag: '喉镜', title: '舌骨、会厌与喉咽入口', desc: '可视喉镜气管插管将镜片置入会厌谷挑起会厌暴露声门' }
    ],
    structures: [
      // 全组四大鼻窦 + 鼻咽喉气道/软组织 (实测对齐 real-ent-ct 0..19 颅底鼻窦段 + 20..59 鼻咽喉段)
      {
        id: 'e_frontal', code: 'FS', nameZh: '额窦', nameEn: 'Frontal Sinus', category: 'airway', win: 'both',
        color: '#38bdf8', x: 0.08, y: -0.78, rx: 0.16, ry: 0.06, zRange: [0, 12], typicalZ: 4,
        clinicalNote: '位于额骨眉弓深面，经鼻额管/额隐窝引流至中鼻道，额窦炎易引起前额痛。'
      },
      {
        id: 'e_orbit', code: 'Orb', nameZh: '眼眶与眼球', nameEn: 'Orbit & Globe', category: 'organ', win: 'lung',
        color: '#60a5fa', x: 0.30, y: -0.62, rx: 0.13, ry: 0.12, zRange: [10, 23], typicalZ: 16,
        clinicalNote: '与筛窦仅隔菲薄纸样板，鼻窦感染或内镜手术需高度警惕眶并发症。'
      },
      {
        id: 'e_ethmoid', code: 'EthS', nameZh: '筛窦 (前/后组筛房)', nameEn: 'Ethmoid Sinus', category: 'airway', win: 'both',
        color: '#2dd4bf', x: 0.0, y: -0.46, rx: 0.14, ry: 0.16, zRange: [10, 25], typicalZ: 16,
        clinicalNote: '夹于双侧眶纸样板之间，上方紧邻前颅底筛板，鼻内镜 FESS 手术关键解剖区。'
      },
      {
        id: 'e_sphenoid', code: 'SphS', nameZh: '蝶窦', nameEn: 'Sphenoid Sinus', category: 'airway', win: 'both',
        color: '#a78bfa', x: 0.02, y: -0.15, rx: 0.14, ry: 0.12, zRange: [11, 27], typicalZ: 16,
        clinicalNote: '位于颅底中央、垂体窝下方，两侧壁紧邻视神经及颈内动脉隆起。'
      },
      {
        id: 'e_maxillary', code: 'MaxS', nameZh: '上颌窦', nameEn: 'Maxillary Sinus', category: 'airway', win: 'both',
        color: '#34d399', x: -0.32, y: -0.22, rx: 0.18, ry: 0.16, zRange: [26, 54], typicalZ: 45,
        clinicalNote: '双侧鼻腔外侧锥形大窦腔，自然开口位于内侧壁高处（中鼻道半月裂孔）。'
      },
      {
        id: 'e_septum', code: 'NS', nameZh: '鼻中隔与中/下鼻甲', nameEn: 'Nasal Septum & Turbinates', category: 'airway', win: 'both',
        color: '#06b6d4', x: 0.02, y: -0.24, rx: 0.12, ry: 0.24, zRange: [26, 54], typicalZ: 45,
        clinicalNote: '正中为骨/软骨鼻中隔，外侧壁为下鼻甲与下鼻道；经鼻支气管镜宜选宽敞侧下鼻道进镜。'
      },
      {
        id: 'e_nasopharynx', code: 'NPx', nameZh: '鼻咽腔与咽隐窝', nameEn: 'Nasopharynx & Rosenmüller Fossa', category: 'airway', win: 'lung',
        color: '#f59e0b', x: 0.02, y: 0.15, rx: 0.18, ry: 0.12, zRange: [34, 56], typicalZ: 45,
        clinicalNote: '位于后鼻孔后方，后外侧凹陷为咽隐窝 (Rosenmüller 窝)，鼻咽癌最高发原发部位。'
      },
      {
        id: 'e_torus', code: 'TT', nameZh: '咽鼓管圆枕', nameEn: 'Torus Tubarius', category: 'organ', win: 'lung',
        color: '#fb923c', x: -0.18, y: 0.12, rx: 0.08, ry: 0.08, zRange: [36, 52], typicalZ: 45,
        clinicalNote: '咽鼓管咽口后上方的软骨隆起，咽隐窝即位于其后方，肿大阻塞可致分泌性中耳炎。'
      },
      {
        id: 'e_masticator', code: 'MS', nameZh: '咀嚼肌间隙 (咬肌/翼肌)', nameEn: 'Masticator Space', category: 'organ', win: 'lung',
        color: '#fb7185', x: 0.56, y: 0.12, rx: 0.14, ry: 0.18, zRange: [34, 64], typicalZ: 45,
        clinicalNote: '含咬肌、翼内外肌及下颌升支，鼻咽癌向外侵犯此间隙可引发张口受限。'
      },
      {
        id: 'e_soft_palate', code: 'SP', nameZh: '软腭与口咽上部', nameEn: 'Soft Palate & Upper Oropharynx', category: 'organ', win: 'lung',
        color: '#ec4899', x: 0.02, y: 0.08, rx: 0.22, ry: 0.10, zRange: [54, 66], typicalZ: 58,
        clinicalNote: '分隔鼻咽与口咽的肌性黏膜瓣，吞咽时上抬封闭鼻咽防止反流。'
      },
      {
        id: 'e_oropharynx', code: 'OPx', nameZh: '口咽腔与腭扁桃体窝', nameEn: 'Oropharynx & Tonsillar Fossa', category: 'airway', win: 'lung',
        color: '#a855f7', x: 0.0, y: 0.24, rx: 0.22, ry: 0.10, zRange: [64, 84], typicalZ: 68,
        clinicalNote: '位于舌根后方，两侧为腭扁桃体，扁桃体周围脓肿 CT 可见低密度脓腔伴环形强化。'
      },
      {
        id: 'e_epiglottis', code: 'Epig', nameZh: '会厌与喉咽 / 梨状窝入口', nameEn: 'Epiglottis & Supraglottic Larynx', category: 'airway', win: 'lung',
        color: '#ef4444', x: 0.0, y: 0.28, rx: 0.20, ry: 0.09, zRange: [84, 99], typicalZ: 93,
        clinicalNote: '横于舌根与喉入口之间，急性会厌炎肿胀时呈“拇指征”并可迅速引起窒息。'
      },
      // 骨窗结构 (win: 'mediastinal')
      {
        id: 'e_zygoma', code: 'Zyg', nameZh: '颧弓与上颌骨壁', nameEn: 'Zygomatic Arch & Maxilla', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: 0.60, y: -0.16, rx: 0.12, ry: 0.16, zRange: [32, 54], typicalZ: 38,
        clinicalNote: '颌面部外侧重要骨性支架，外伤重点排查颧弓与上颌窦前外侧壁骨折。'
      },
      {
        id: 'e_mastoid', code: 'Mast', nameZh: '颞骨乳突气房', nameEn: 'Mastoid Air Cells', category: 'airway', win: 'mediastinal',
        color: '#f59e0b', x: -0.52, y: 0.44, rx: 0.14, ry: 0.14, zRange: [12, 48], typicalZ: 38,
        clinicalNote: '外耳道后方蜂窝状含气气房，鼻咽癌累及咽鼓管常伴发同侧乳突积液。'
      },
      {
        id: 'e_hyoid', code: 'Hyoid', nameZh: '舌骨 (U 形骨性标志)', nameEn: 'Hyoid Bone', category: 'organ', win: 'mediastinal',
        color: '#fbbf24', x: 0.0, y: 0.16, rx: 0.22, ry: 0.06, zRange: [88, 99], typicalZ: 93,
        clinicalNote: '紧贴会厌前方的 U 形高密度骨结构，是区分口咽与喉咽的重要界标。'
      },
      {
        id: 'e_clivus', code: 'C1-C2', nameZh: '斜坡 / 寰枢椎', nameEn: 'Clivus & C1-C2 Vertebrae', category: 'organ', win: 'mediastinal',
        color: '#94a3b8', x: 0.0, y: 0.56, rx: 0.22, ry: 0.16, zRange: [36, 98], typicalZ: 68,
        clinicalNote: '咽后壁深面骨性支撑，鼻咽癌骨质破坏重点评估区域。'
      }
    ]
  },

  // ==================== 4. 全腹部 CT (CTLiver.nrrd 实测网格校准) ====================
  abdomen: {
    id: 'abdomen',
    nameZh: '全腹部 CT',
    datasetBase: './datasets/real-abdomen-ct/',
    defaultSlice: 31,
    windows: {
      lung: { label: '腹部软组织窗', badge: '腹部窗 W:350 L:50' },
      mediastinal: { label: '肝窗 / 血管强化', badge: '肝窗 W:180 L:70' }
    },
    landmarks: [
      { z: 10, label: '肝顶 (S7/S8/S2)' },
      { z: 20, label: '肝门 / 脾脏 / 胃' },
      { z: 31, label: '胆囊 / 胰腺 / 肾上极' },
      { z: 41, label: '双肾门 / SMA / 胰头' },
      { z: 54, label: '肾下腹主 / 腰大肌' },
      { z: 71, label: '髂血管 / 骶骨 / 盆腔' }
    ],
    companionTitle: '肝脏 Couinaud 分段 & 腹腔大血管对照',
    companionSub: '所有脏器与大血管坐标已按真实增强全腹 CT 逐层网格校准，点击一键定位',
    companionCards: [
      { id: 'a_liver_r_ant', tag: 'S5 / S8', title: '肝右前叶 (S8 上 / S5 下)', desc: '位于肝中静脉与肝右静脉之间，胆囊窝右侧为 S5' },
      { id: 'a_liver_r_post', tag: 'S6 / S7', title: '肝右后叶 (S7 上 / S6 下)', desc: '位于肝右静脉后外侧，紧贴右肾上极与后腹壁' },
      { id: 'a_liver_l', tag: 'S1–S4', title: '肝左叶与尾状叶 (S1)', desc: '跨中线向左上腹延伸，尾状叶 S1 紧贴 IVC 前方' },
      { id: 'a_pancreas', tag: 'Panc', title: '胰腺 (头/体/尾) 与胆囊', desc: '横跨 L1–L2 前方，重症胰腺炎重点评估胰周渗出与坏死' },
      { id: 'a_aorta', tag: 'AA / IVC', title: '腹主动脉、IVC 与肠系膜血管', desc: '腹主居脊柱前偏左、IVC 居右前方，SMA 居腹主正前方' },
      { id: 'a_rkidney', tag: 'RK / LK', title: '双侧肾脏、腰大肌与髂血管', desc: '腹膜后实质脏器与大血管分叉，增强期皮髓质分界清晰' }
    ],
    structures: [
      // 全部坐标实测对齐 grid_abdomen.png！
      {
        id: 'a_liver_r_post', code: 'S6/S7', nameZh: '肝右后叶 (S6/S7)', nameEn: 'Right Posterior Hepatic Section', category: 'organ', win: 'both',
        color: '#2dd4bf', x: -0.56, y: 0.08, rx: 0.20, ry: 0.24, zRange: [5, 42], typicalZ: 20,
        clinicalNote: '位于肝右静脉后外侧，门静脉平面上方为 S7，下方紧贴右肾为 S6。'
      },
      {
        id: 'a_liver_r_ant', code: 'S5/S8', nameZh: '肝右前叶 (S5/S8)', nameEn: 'Right Anterior Hepatic Section', category: 'organ', win: 'both',
        color: '#14b8a6', x: -0.44, y: -0.26, rx: 0.20, ry: 0.18, zRange: [6, 36], typicalZ: 10,
        clinicalNote: '位于肝中静脉与肝右静脉之间，上方为 S8，下方紧邻胆囊窝为 S5。'
      },
      {
        id: 'a_liver_l', code: 'S2–S4', nameZh: '肝左叶 (S2/S3/S4)', nameEn: 'Left Hepatic Lobe', category: 'organ', win: 'both',
        color: '#0d9488', x: -0.18, y: -0.34, rx: 0.20, ry: 0.14, zRange: [6, 28], typicalZ: 20,
        clinicalNote: '以肝圆韧带裂为界，左侧为左外叶 (S2/S3)，右侧至胆囊窝连线为左内叶 (S4)。'
      },
      {
        id: 'a_caudate', code: 'S1', nameZh: '肝尾状叶 (S1)', nameEn: 'Caudate Lobe (Segment I)', category: 'organ', win: 'mediastinal',
        color: '#06b6d4', x: -0.14, y: -0.04, rx: 0.09, ry: 0.09, zRange: [14, 26], typicalZ: 20,
        clinicalNote: '独立回流至下腔静脉，布加综合征时常代偿性肥大。'
      },
      {
        id: 'a_gb', code: 'GB', nameZh: '胆囊', nameEn: 'Gallbladder', category: 'organ', win: 'both',
        color: '#34d399', x: -0.42, y: -0.36, rx: 0.09, ry: 0.10, zRange: [26, 38], typicalZ: 31,
        clinicalNote: '位于肝右叶脏面胆囊窝内，呈均匀低密度梨形影，胆囊炎时壁增厚毛糙。'
      },
      {
        id: 'a_spleen', code: 'Spl', nameZh: '脾脏', nameEn: 'Spleen', category: 'organ', win: 'both',
        color: '#a78bfa', x: 0.54, y: 0.22, rx: 0.16, ry: 0.20, zRange: [14, 28], typicalZ: 20,
        clinicalNote: '位于左上腹第 9–11 肋深面，腹部闭合性外伤最易破裂出血的实质脏器。'
      },
      {
        id: 'a_stomach', code: 'Stom', nameZh: '胃', nameEn: 'Stomach', category: 'airway', win: 'lung',
        color: '#fbbf24', x: 0.18, y: -0.44, rx: 0.16, ry: 0.14, zRange: [14, 30], typicalZ: 20,
        clinicalNote: '位于肝左叶与脾脏之间，腔内含气体及胃液，可见黏膜皱襞。'
      },
      {
        id: 'a_pancreas', code: 'Panc', nameZh: '胰腺 (头/体/尾)', nameEn: 'Pancreas', category: 'organ', win: 'both',
        color: '#fb923c', x: -0.06, y: -0.18, rx: 0.18, ry: 0.08, zRange: [26, 44], typicalZ: 31,
        clinicalNote: '腹膜后横行实质腺体，后方紧贴脾静脉；急性胰腺炎重点评估渗出与坏死范围。'
      },
      {
        id: 'a_sma', code: 'SMA', nameZh: '肠系膜上动脉 / 静脉', nameEn: 'Superior Mesenteric Artery / Vein', category: 'vessel', win: 'mediastinal',
        color: '#f43f5e', x: 0.02, y: -0.22, rx: 0.06, ry: 0.06, zRange: [34, 48], typicalZ: 41,
        clinicalNote: '自腹主动脉前壁发出下行，与腹主夹角内穿行左肾静脉，急性肠系膜缺血必查血管。'
      },
      {
        id: 'a_ivc', code: 'IVC', nameZh: '下腔静脉', nameEn: 'Inferior Vena Cava', category: 'vessel', win: 'both',
        color: '#3b82f6', x: -0.16, y: -0.02, rx: 0.06, ry: 0.06, zRange: [6, 58], typicalZ: 41,
        clinicalNote: '位于腹主动脉右侧、腰椎右前方，收集双肾及下肢静脉回流。'
      },
      {
        id: 'a_aorta', code: 'AAo', nameZh: '腹主动脉', nameEn: 'Abdominal Aorta', category: 'vessel', win: 'both',
        color: '#ef4444', x: -0.02, y: -0.02, rx: 0.06, ry: 0.06, zRange: [6, 58], typicalZ: 41,
        clinicalNote: '位于腰椎正前方略偏左，依次发出腹腔干、SMA 及双肾动脉，L4 水平分叉为左右髂总动脉。'
      },
      {
        id: 'a_rkidney', code: 'RK', nameZh: '右肾', nameEn: 'Right Kidney', category: 'organ', win: 'lung',
        color: '#38bdf8', x: -0.44, y: 0.16, rx: 0.14, ry: 0.15, zRange: [28, 48], typicalZ: 41,
        clinicalNote: '位于肝右后叶下方，增强期皮髓质分界清晰，肾盂朝向内前方。'
      },
      {
        id: 'a_lkidney', code: 'LK', nameZh: '左肾', nameEn: 'Left Kidney', category: 'organ', win: 'lung',
        color: '#0ea5e9', x: 0.38, y: 0.16, rx: 0.14, ry: 0.15, zRange: [26, 46], typicalZ: 41,
        clinicalNote: '位置较右肾略高，左肾静脉横跨腹主动脉前方汇入下腔静脉。'
      },
      {
        id: 'a_psoas', code: 'Psoas', nameZh: '双侧腰大肌', nameEn: 'Psoas Major Muscle', category: 'organ', win: 'lung',
        color: '#f59e0b', x: -0.26, y: 0.22, rx: 0.10, ry: 0.10, zRange: [46, 66], typicalZ: 54,
        clinicalNote: '紧贴腰椎两侧的腹膜后肌群，腰大肌脓肿或腹膜后血肿时呈不对称膨大。'
      },
      {
        id: 'a_colon', code: 'Bowel', nameZh: '结肠与小肠', nameEn: 'Colon & Small Bowel', category: 'airway', win: 'lung',
        color: '#eab308', x: 0.44, y: -0.24, rx: 0.18, ry: 0.18, zRange: [32, 76], typicalZ: 41,
        clinicalNote: '急腹症重点观察肠管扩张气液平、肠壁水肿增厚及腹腔游离气体。'
      },
      {
        id: 'a_iliac', code: 'Iliac', nameZh: '髂总 / 髂外动静脉', nameEn: 'Iliac Vessels', category: 'vessel', win: 'both',
        color: '#ec4899', x: -0.22, y: 0.06, rx: 0.10, ry: 0.08, zRange: [60, 82], typicalZ: 71,
        clinicalNote: '沿腰大肌内侧下行进入盆腔，股静脉/髂静脉血栓延伸重点评估区。'
      },
      {
        id: 'a_lmb_vert', code: 'L-Vert', nameZh: '腰椎 / 骶骨与髂骨', nameEn: 'Lumbar Vertebra / Sacrum / Ilium', category: 'organ', win: 'lung',
        color: '#94a3b8', x: -0.02, y: 0.28, rx: 0.14, ry: 0.14, zRange: [6, 86], typicalZ: 41,
        clinicalNote: '后正中骨性标志，向下延续为骶骨及双侧髂骨翼。'
      }
    ]
  }
};
