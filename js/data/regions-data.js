// 多部位 CT 解剖数据库：头部 CT、颈部 CT、鼻咽喉部 CT、全腹部 CT
// 所有 (x, y, z) 坐标均对照已下载的真实匿名 CT (CT-brain, DZ-CBCT, CTLiver) 逐层校准
// z 统一归一化到 0..99（加载器自动映射到各数据集实际切片索引 0..59）

export const REGION_LIST = [
  { id: 'chest', label: '胸部 CT', short: '胸部' },
  { id: 'head', label: '头部 CT', short: '头部' },
  { id: 'neck', label: '颈部 CT', short: '颈部' },
  { id: 'ent', label: '鼻咽喉 CT', short: '鼻咽喉' },
  { id: 'abdomen', label: '全腹部 CT', short: '全腹部' }
];

export const REGION_CONFIGS = {
  // ==================== 1. 头部 CT (CT-brain.nrrd) ====================
  head: {
    id: 'head',
    nameZh: '头部 CT',
    datasetBase: './datasets/real-head-ct/',
    defaultSlice: 46,
    windows: {
      lung: { label: '脑窗', badge: '脑窗 W:90 L:40' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2400 L:500' }
    },
    landmarks: [
      { z: 18, label: '半卵圆中心' },
      { z: 36, label: '侧脑室体部' },
      { z: 46, label: '基底节/丘脑' },
      { z: 60, label: '鞍上池/中脑' },
      { z: 74, label: '脑桥/小脑/眼眶' }
    ],
    companionTitle: '脑血管供血区与神经解剖对照',
    companionSub: '点击下方供血区或关键脑结构，联动跳转对应头部 CT 层面',
    companionCards: [
      { id: 'h_frontal', tag: 'ACA / MCA', title: '额叶 (前/中动脉供血)', desc: '大脑前动脉供血内侧面，大脑中动脉供血外侧凸面' },
      { id: 'h_basal_ganglia', tag: '豆纹动脉', title: '基底节与内囊 (出血高发区)', desc: '高血压脑出血最常见部位（壳核/苍白球/内囊后肢）' },
      { id: 'h_thalamus', tag: 'PCA 穿支', title: '丘脑 (感觉中继站)', desc: '位于第三脑室两侧，大脑后动脉穿支供血' },
      { id: 'h_lat_vent', tag: 'CSF', title: '侧脑室前角 / 三角区', desc: '评估脑积水、脑萎缩与中线移位的关键标志' },
      { id: 'h_pons', tag: '基底动脉', title: '脑桥与第四脑室', desc: '后颅窝中线结构，桥脑出血/梗死危及生命' },
      { id: 'h_cerebellum', tag: 'SCA/AICA/PICA', title: '小脑半球', desc: '位于后颅窝，小脑幕下方，负责平衡与共济' }
    ],
    structures: [
      // 脑窗结构 (win: 'lung')
      {
        id: 'h_frontal', code: 'FL', nameZh: '额叶', nameEn: 'Frontal Lobe', category: 'organ', win: 'lung',
        color: '#38bdf8', x: -0.26, y: -0.46, rx: 0.24, ry: 0.22, zRange: [10, 62], typicalZ: 46,
        clinicalNote: '位于中央沟前方、大脑镰两侧，负责运动执行与高级认知功能；内侧由 ACA 供血，外侧由 MCA 供血。'
      },
      {
        id: 'h_parietal', code: 'PL', nameZh: '顶叶', nameEn: 'Parietal Lobe', category: 'organ', win: 'lung',
        color: '#2dd4bf', x: 0.34, y: 0.18, rx: 0.24, ry: 0.24, zRange: [10, 44], typicalZ: 24,
        clinicalNote: '位于中央沟后方、顶枕沟前方，负责躯体感觉与空间整合。'
      },
      {
        id: 'h_occipital', code: 'OL', nameZh: '枕叶', nameEn: 'Occipital Lobe', category: 'organ', win: 'lung',
        color: '#a78bfa', x: -0.22, y: 0.56, rx: 0.22, ry: 0.18, zRange: [30, 64], typicalZ: 46,
        clinicalNote: '位于大脑半球最后部，视觉皮层中枢，由大脑后动脉 (PCA) 供血。'
      },
      {
        id: 'h_temporal', code: 'TL', nameZh: '颞叶', nameEn: 'Temporal Lobe', category: 'organ', win: 'lung',
        color: '#fb923c', x: 0.44, y: 0.04, rx: 0.16, ry: 0.22, zRange: [48, 76], typicalZ: 64,
        clinicalNote: '位于中颅窝、外侧裂下方，负责听觉、语言理解及记忆（海马位于内侧）。'
      },
      {
        id: 'h_lat_vent', code: 'LVent', nameZh: '侧脑室', nameEn: 'Lateral Ventricle', category: 'airway', win: 'lung',
        color: '#22d3ee', x: -0.09, y: -0.16, rx: 0.09, ry: 0.13, zRange: [28, 56], typicalZ: 46,
        clinicalNote: '含脑脊液呈低密度影，包括额角、体部、三角区与枕角，是判断中线移位与脑积水的核心标志。'
      },
      {
        id: 'h_basal_ganglia', code: 'BG', nameZh: '基底节 (豆状核/尾状核)', nameEn: 'Basal Ganglia & Internal Capsule', category: 'organ', win: 'lung',
        color: '#f59e0b', x: 0.22, y: -0.10, rx: 0.13, ry: 0.14, zRange: [40, 56], typicalZ: 46,
        clinicalNote: '由尾状核头、壳核、苍白球及夹于其间的内囊构成，是高血压脑出血最高发区域。'
      },
      {
        id: 'h_thalamus', code: 'Thal', nameZh: '丘脑', nameEn: 'Thalamus', category: 'organ', win: 'lung',
        color: '#ec4899', x: -0.12, y: 0.12, rx: 0.10, ry: 0.11, zRange: [42, 56], typicalZ: 46,
        clinicalNote: '位于第三脑室两侧、内囊后肢内侧，为全身浅深感觉的重要中继站。'
      },
      {
        id: 'h_falx', code: 'Falx', nameZh: '大脑镰', nameEn: 'Falx Cerebri', category: 'vessel', win: 'lung',
        color: '#94a3b8', x: 0.02, y: -0.48, rx: 0.03, ry: 0.22, zRange: [10, 54], typicalZ: 36,
        clinicalNote: '纵行于大脑纵裂的高密度硬脑膜褶皱，是判断脑中线是否居中的标准基准线。'
      },
      {
        id: 'h_pons', code: 'Pons', nameZh: '脑桥', nameEn: 'Pons', category: 'organ', win: 'lung',
        color: '#ef4444', x: 0.0, y: 0.18, rx: 0.14, ry: 0.12, zRange: [64, 84], typicalZ: 74,
        clinicalNote: '位于斜坡后方、小脑前方，前方紧邻基底动脉，后方为第四脑室。'
      },
      {
        id: 'h_cerebellum', code: 'Cbll', nameZh: '小脑半球', nameEn: 'Cerebellar Hemisphere', category: 'organ', win: 'lung',
        color: '#34d399', x: -0.26, y: 0.50, rx: 0.22, ry: 0.18, zRange: [64, 92], typicalZ: 74,
        clinicalNote: '位于后颅窝，小脑出血/梗死易压迫第四脑室引发急性梗阻性脑积水与枕骨大孔疝。'
      },
      {
        id: 'h_orbit', code: 'Orb', nameZh: '眼球与眼眶', nameEn: 'Globe & Orbit', category: 'organ', win: 'lung',
        color: '#60a5fa', x: 0.32, y: -0.64, rx: 0.14, ry: 0.12, zRange: [66, 82], typicalZ: 74,
        clinicalNote: '前部可见高密度晶状体，后方为视神经及眼外肌，外伤时需仔细排查眶壁骨折与球后血肿。'
      },
      // 骨窗结构 (win: 'mediastinal')
      {
        id: 'h_frontal_sinus', code: 'FS', nameZh: '额窦', nameEn: 'Frontal Sinus', category: 'airway', win: 'mediastinal',
        color: '#38bdf8', x: 0.05, y: -0.78, rx: 0.08, ry: 0.05, zRange: [42, 58], typicalZ: 46,
        clinicalNote: '位于额骨眉弓深面，骨窗下清晰显示窦壁连续性及气化情况。'
      },
      {
        id: 'h_skull', code: 'Calv', nameZh: '颅骨内外板', nameEn: 'Calvarium (Skull)', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: -0.58, y: -0.10, rx: 0.09, ry: 0.35, zRange: [8, 86], typicalZ: 46,
        clinicalNote: '骨窗下排查线性骨折、凹陷性骨折及硬膜外血肿伴发颅骨骨折的首选窗位。'
      },
      {
        id: 'h_ethmoid', code: 'EthS', nameZh: '筛窦', nameEn: 'Ethmoid Sinus', category: 'airway', win: 'mediastinal',
        color: '#2dd4bf', x: 0.02, y: -0.50, rx: 0.14, ry: 0.16, zRange: [66, 82], typicalZ: 74,
        clinicalNote: '位于双侧眼眶内侧壁之间，由蜂窝状筛房构成。'
      },
      {
        id: 'h_sphenoid', code: 'SphS', nameZh: '蝶窦', nameEn: 'Sphenoid Sinus', category: 'airway', win: 'mediastinal',
        color: '#a78bfa', x: 0.02, y: -0.16, rx: 0.14, ry: 0.12, zRange: [66, 84], typicalZ: 74,
        clinicalNote: '位于颅底中央、垂体窝下方，两侧紧邻海绵窦与颈内动脉。'
      },
      {
        id: 'h_mastoid', code: 'Mast', nameZh: '乳突气房', nameEn: 'Mastoid Air Cells', category: 'airway', win: 'mediastinal',
        color: '#f59e0b', x: -0.52, y: 0.28, rx: 0.14, ry: 0.14, zRange: [68, 86], typicalZ: 74,
        clinicalNote: '颞骨乳突部蜂窝状含气腔，中耳乳突炎或颅底骨折积血时呈高密度影。'
      }
    ]
  },

  // ==================== 2. 颈部 CT (DZ-CBCT + 颈部解剖与 Robbins I-VI 分区) ====================
  neck: {
    id: 'neck',
    nameZh: '颈部 CT',
    datasetBase: './datasets/real-ent-ct/',
    defaultSlice: 74,
    windows: {
      lung: { label: '软组织/气道窗', badge: '软组织窗 W:1200 L:100' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2800 L:600' }
    },
    landmarks: [
      { z: 36, label: '口咽 / C2 枢椎' },
      { z: 54, label: '下颌角 / 舌根' },
      { z: 74, label: '舌骨 / 会厌谷 (C3)' },
      { z: 88, label: '喉咽 / 颈动脉鞘 (C4)' }
    ],
    companionTitle: '颈部 Robbins 淋巴结分区 (I–VI) 速查',
    companionSub: '点击颈部淋巴结分区或大血管，同步定位颈部 CT 解剖层面',
    companionCards: [
      { id: 'n_level1', tag: 'Level I', title: 'IA 颏下 / IB 颌下组', desc: '位于下颌骨下缘与舌骨之间，口腔/口底肿瘤首站引流' },
      { id: 'n_level2', tag: 'Level II', title: '颈内静脉上组 (颅底至舌骨)', desc: '紧邻颈内静脉上段与胸锁乳突肌深面，鼻咽/口咽癌高发转移区' },
      { id: 'n_level3', tag: 'Level III', title: '颈内静脉中组 (舌骨至环状软骨)', desc: '位于胸锁乳突肌深面、颈动脉鞘外侧' },
      { id: 'n_carotid', tag: 'CCA / ICA', title: '颈动脉鞘 (颈动脉 + 颈内静脉)', desc: '颈部血管神经核心通道，中心静脉置管与超声引导关键标志' },
      { id: 'n_scm', tag: 'SCM', title: '胸锁乳突肌', desc: '划分颈前三角与颈后三角的浅表肌性标志' },
      { id: 'n_cvert', tag: 'C1–C5', title: '颈椎与椎管', desc: '骨窗评估颈椎外伤骨折、脱位及颈椎管狭窄' }
    ],
    structures: [
      {
        id: 'n_airway', code: 'Phx', nameZh: '咽腔气道 (口咽/喉咽)', nameEn: 'Pharyngeal Airway', category: 'airway', win: 'lung',
        color: '#22d3ee', x: 0.0, y: 0.34, rx: 0.22, ry: 0.10, zRange: [25, 98], typicalZ: 74,
        clinicalNote: '位于颈椎前方、舌根后方的含气通道，气管插管与困难气道评估的核心解剖通道。'
      },
      {
        id: 'n_tongue', code: 'Tng', nameZh: '舌体 / 舌根', nameEn: 'Tongue Base', category: 'organ', win: 'lung',
        color: '#fb7185', x: 0.0, y: -0.08, rx: 0.32, ry: 0.26, zRange: [34, 86], typicalZ: 54,
        clinicalNote: '占口腔及口咽前壁，仰卧位镇静后舌根后坠是上气道梗阻最常见原因。'
      },
      {
        id: 'n_carotid', code: 'CS', nameZh: '颈动脉鞘 (颈动脉/颈内静脉)', nameEn: 'Carotid Sheath (ICA/IJV)', category: 'vessel', win: 'lung',
        color: '#ef4444', x: -0.34, y: 0.44, rx: 0.11, ry: 0.12, zRange: [20, 98], typicalZ: 74,
        clinicalNote: '包绕颈总/颈内动脉、颈内静脉与迷走神经；颈内静脉多位于动脉前外侧，是 ICU 中心静脉穿刺首选靶血管。'
      },
      {
        id: 'n_scm', code: 'SCM', nameZh: '胸锁乳突肌', nameEn: 'Sternocleidomastoid Muscle', category: 'organ', win: 'lung',
        color: '#f59e0b', x: 0.48, y: 0.40, rx: 0.12, ry: 0.18, zRange: [30, 98], typicalZ: 74,
        clinicalNote: '颈侧最显著肌性标志，覆盖于颈动脉鞘及 II/III/IV 组颈深淋巴结浅面。'
      },
      {
        id: 'n_level1', code: 'L-I', nameZh: 'Robbins I 区 (颏下/颌下淋巴结)', nameEn: 'Neck Node Level I (Submental/Submandibular)', category: 'segment', win: 'lung',
        color: '#34d399', x: -0.28, y: -0.36, rx: 0.14, ry: 0.12, zRange: [48, 84], typicalZ: 74,
        clinicalNote: '位于下颌骨体下方、二腹肌前腹与颌下腺周围，引流口腔、唇及前鼻腔。'
      },
      {
        id: 'n_level2', code: 'L-II', nameZh: 'Robbins II 区 (颈内静脉上组)', nameEn: 'Neck Node Level II (Upper Jugular)', category: 'segment', win: 'lung',
        color: '#38bdf8', x: -0.44, y: 0.30, rx: 0.12, ry: 0.14, zRange: [24, 72], typicalZ: 54,
        clinicalNote: '上起颅底、下至舌骨下缘，位于颈内静脉周围，是头颈部肿瘤最常受累淋巴结站。'
      },
      {
        id: 'n_level3', code: 'L-III', nameZh: 'Robbins III 区 (颈内静脉中组)', nameEn: 'Neck Node Level III (Middle Jugular)', category: 'segment', win: 'lung',
        color: '#a78bfa', x: 0.42, y: 0.30, rx: 0.12, ry: 0.14, zRange: [72, 98], typicalZ: 88,
        clinicalNote: '位于舌骨下缘至环状软骨下缘之间，紧邻颈内静脉中段。'
      },
      // 骨窗结构
      {
        id: 'n_mandible', code: 'Mand', nameZh: '下颌骨', nameEn: 'Mandible', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: 0.0, y: -0.36, rx: 0.44, ry: 0.20, zRange: [36, 86], typicalZ: 74,
        clinicalNote: '马蹄形骨性支架，骨窗下清晰辨认下颌体、下颌角、下颌升支及髁突。'
      },
      {
        id: 'n_cvert', code: 'C-Vert', nameZh: '颈椎体与椎管', nameEn: 'Cervical Vertebra & Spinal Canal', category: 'organ', win: 'mediastinal',
        color: '#94a3b8', x: 0.0, y: 0.68, rx: 0.24, ry: 0.20, zRange: [15, 98], typicalZ: 74,
        clinicalNote: '后正中骨性标志（C1 寰椎、C2 枢椎齿状突至 C5），骨窗重点排查颈椎骨折及椎管占位。'
      }
    ]
  },

  // ==================== 3. 鼻咽喉部 CT (DZ-CBCT + 电子鼻咽喉镜对照) ====================
  ent: {
    id: 'ent',
    nameZh: '鼻咽喉 CT',
    datasetBase: './datasets/real-ent-ct/',
    defaultSlice: 14,
    windows: {
      lung: { label: '气道/软组织窗', badge: '气道窗 W:1200 L:100' },
      mediastinal: { label: '骨窗', badge: '骨窗 W:2800 L:600' }
    },
    landmarks: [
      { z: 14, label: '上颌窦 / 鼻咽腔' },
      { z: 28, label: '软腭 / 咽隐窝' },
      { z: 48, label: '口咽 / 扁桃体窝' },
      { z: 76, label: '会厌 / 喉入口' }
    ],
    companionTitle: '电子鼻咽喉镜解剖对照',
    companionSub: '点击下方镜检标志结构，同步定位鼻咽喉 CT 对应层面',
    companionCards: [
      { id: 'e_nasopharynx', tag: '鼻咽镜', title: '鼻咽顶后壁与咽隐窝', desc: '鼻咽癌好发于咽隐窝 (Rosenmüller 窝)，镜下关注双侧对称性' },
      { id: 'e_maxillary', tag: '鼻内镜', title: '上颌窦与窦口鼻道复合体', desc: '最大副鼻窦，鼻窦炎/真菌球最常累及部位' },
      { id: 'e_septum', tag: '鼻腔', title: '鼻中隔与下鼻甲', desc: '经鼻气管插管或经鼻支气管镜进镜通道（走下鼻道更宽敞）' },
      { id: 'e_oropharynx', tag: '口咽', title: '软腭与口咽气道', desc: '评估扁桃体肥大、鼾症气道狭窄及悬雍垂形态' },
      { id: 'e_epiglottis', tag: '喉镜', title: '会厌与会厌谷', desc: '直接/可视喉镜气管插管时弯镜片置入会厌谷挑起会厌暴露声门' }
    ],
    structures: [
      {
        id: 'e_maxillary', code: 'MaxS', nameZh: '上颌窦', nameEn: 'Maxillary Sinus', category: 'airway', win: 'lung',
        color: '#38bdf8', x: -0.34, y: -0.22, rx: 0.20, ry: 0.18, zRange: [2, 32], typicalZ: 14,
        clinicalNote: '位于双侧鼻腔外侧的锥形含气窦腔，正常透亮无积液及黏膜增厚。'
      },
      {
        id: 'e_septum', code: 'NS', nameZh: '鼻中隔与鼻甲', nameEn: 'Nasal Septum & Turbinates', category: 'airway', win: 'lung',
        color: '#2dd4bf', x: 0.02, y: -0.30, rx: 0.13, ry: 0.28, zRange: [2, 34], typicalZ: 14,
        clinicalNote: '正中为鼻中隔，外侧壁为下/中鼻甲；经鼻进纤支镜宜选宽敞侧下鼻道沿鼻底贴行。'
      },
      {
        id: 'e_nasopharynx', code: 'NPx', nameZh: '鼻咽腔与咽隐窝', nameEn: 'Nasopharynx & Rosenmüller Fossa', category: 'airway', win: 'lung',
        color: '#f59e0b', x: 0.02, y: 0.14, rx: 0.20, ry: 0.14, zRange: [4, 28], typicalZ: 14,
        clinicalNote: '位于后鼻孔后方、斜坡前方，外侧壁可见咽鼓管圆枕及后方的咽隐窝（鼻咽癌最常见原发灶）。'
      },
      {
        id: 'e_oropharynx', code: 'OPx', nameZh: '口咽腔', nameEn: 'Oropharynx', category: 'airway', win: 'lung',
        color: '#a78bfa', x: 0.0, y: 0.28, rx: 0.24, ry: 0.10, zRange: [30, 64], typicalZ: 48,
        clinicalNote: '位于软腭下方至会厌上缘之间，两侧为腭扁桃体窝。'
      },
      {
        id: 'e_epiglottis', code: 'Epig', nameZh: '会厌与喉入口', nameEn: 'Epiglottis & Supraglottic Larynx', category: 'airway', win: 'lung',
        color: '#ef4444', x: 0.0, y: 0.34, rx: 0.20, ry: 0.10, zRange: [65, 96], typicalZ: 76,
        clinicalNote: '呈新月形软骨影横于舌根与喉入口之间，急性会厌炎肿胀时可迅速引发窒息。'
      },
      // 骨窗结构
      {
        id: 'e_zygoma', code: 'Zyg', nameZh: '颧弓与上颌骨', nameEn: 'Zygomatic Arch & Maxilla', category: 'organ', win: 'mediastinal',
        color: '#e2e8f0', x: 0.56, y: -0.22, rx: 0.16, ry: 0.16, zRange: [2, 34], typicalZ: 14,
        clinicalNote: '面部外侧重要骨性支架，骨窗清晰显示颧弓及上颌窦前外侧壁。'
      },
      {
        id: 'e_mastoid', code: 'Mast', nameZh: '颞骨乳突气房', nameEn: 'Mastoid Air Cells', category: 'airway', win: 'mediastinal',
        color: '#fb923c', x: -0.58, y: 0.58, rx: 0.15, ry: 0.14, zRange: [2, 26], typicalZ: 14,
        clinicalNote: '位于外耳道后方，呈精细蜂窝状含气骨小梁结构。'
      },
      {
        id: 'e_clivus', code: 'C1-C2', nameZh: '斜坡 / 寰枢椎', nameEn: 'Clivus & C1-C2 Vertebrae', category: 'organ', win: 'mediastinal',
        color: '#94a3b8', x: 0.0, y: 0.54, rx: 0.24, ry: 0.16, zRange: [8, 96], typicalZ: 48,
        clinicalNote: '构成咽后壁深面骨性支撑，鼻咽癌骨质破坏与寰枢椎半脱位重点观察区。'
      }
    ]
  },

  // ==================== 4. 全腹部 CT (CTLiver.nrrd - MSD CC-BY-SA) ====================
  abdomen: {
    id: 'abdomen',
    nameZh: '全腹部 CT',
    datasetBase: './datasets/real-abdomen-ct/',
    defaultSlice: 36,
    windows: {
      lung: { label: '腹部软组织窗', badge: '腹部窗 W:350 L:50' },
      mediastinal: { label: '肝窗 / 血管强化', badge: '肝窗 W:180 L:70' }
    },
    landmarks: [
      { z: 18, label: '肝顶 / 脾脏 / 胃' },
      { z: 30, label: '肝门 / 门静脉 / 胰腺' },
      { z: 36, label: '胆囊 / 双肾 / 腹主 / IVC' },
      { z: 54, label: '肠系膜 / 肾下腹主动脉' },
      { z: 66, label: '髂血管分叉 / 盆腔' }
    ],
    companionTitle: '肝脏 Couinaud 分段 & 腹腔大血管对照',
    companionSub: '点击下方脏器或大血管，实时联动跳转全腹部 CT 最佳层面',
    companionCards: [
      { id: 'a_liver_r', tag: 'S5–S8', title: '肝右叶 (右前/右后叶)', desc: '占肝脏最大体积，按门静脉平面分上段 (S7/S8) 与下段 (S5/S6)' },
      { id: 'a_liver_l', tag: 'S2–S4', title: '肝左叶 (外侧段/内侧段)', desc: '肝圆韧带裂左侧为 S2/S3，右侧至胆囊窝为 S4，IVC 前方为尾状叶 S1' },
      { id: 'a_gb', tag: 'GB', title: '胆囊 (胆囊窝)', desc: '位于 S4 与 S5 之间，呈水样低密度囊状影，壁薄光滑' },
      { id: 'a_pancreas', tag: 'Panc', title: '胰腺 (头/体/尾)', desc: '横跨 L1–L2 椎体前方，后方紧贴脾静脉汇入肠系膜上静脉' },
      { id: 'a_aorta', tag: 'AA / IVC', title: '腹主动脉与下腔静脉', desc: '腹主动脉居椎体左前方，下腔静脉居右前方（容量评估塌陷度参考）' },
      { id: 'a_rkidney', tag: 'RK / LK', title: '双侧肾脏与肾门', desc: '腹膜后实质脏器，增强期皮髓质分界清晰，肾动静脉自腹主/IVC 发出' }
    ],
    structures: [
      // 腹部窗与肝窗均清晰可见（按窗位适当侧重：腹部窗全脏器，肝窗侧重肝脾大血管）
      {
        id: 'a_liver_r', code: 'Liver-R', nameZh: '肝右叶 (S5–S8)', nameEn: 'Right Hepatic Lobe', category: 'organ', win: 'both',
        color: '#2dd4bf', x: -0.54, y: -0.02, rx: 0.24, ry: 0.30, zRange: [6, 44], typicalZ: 20,
        clinicalNote: '位于右上腹膈下，以肝右静脉分为右前叶 (S5/S8) 与右后叶 (S6/S7)。'
      },
      {
        id: 'a_liver_l', code: 'Liver-L', nameZh: '肝左叶 (S2–S4)', nameEn: 'Left Hepatic Lobe', category: 'organ', win: 'both',
        color: '#14b8a6', x: -0.18, y: -0.34, rx: 0.20, ry: 0.16, zRange: [8, 32], typicalZ: 20,
        clinicalNote: '跨过中线伸向左上腹，尾状叶 (S1) 紧贴下腔静脉前方。'
      },
      {
        id: 'a_gb', code: 'GB', nameZh: '胆囊', nameEn: 'Gallbladder', category: 'organ', win: 'both',
        color: '#34d399', x: -0.44, y: -0.30, rx: 0.08, ry: 0.10, zRange: [28, 42], typicalZ: 36,
        clinicalNote: '位于肝右叶脏面胆囊窝内，呈均匀低密度梨形影，急性胆囊炎可见胆囊壁增厚及周围渗出。'
      },
      {
        id: 'a_spleen', code: 'Spl', nameZh: '脾脏', nameEn: 'Spleen', category: 'organ', win: 'both',
        color: '#a78bfa', x: 0.58, y: 0.18, rx: 0.16, ry: 0.22, zRange: [10, 30], typicalZ: 20,
        clinicalNote: '位于左上腹第 9–11 肋深面，腹部外伤最易破裂出血的实质性脏器。'
      },
      {
        id: 'a_stomach', code: 'Stom', nameZh: '胃', nameEn: 'Stomach', category: 'airway', win: 'lung',
        color: '#fbbf24', x: 0.14, y: -0.42, rx: 0.16, ry: 0.14, zRange: [12, 34], typicalZ: 20,
        clinicalNote: '位于肝左叶与脾脏之间，腔内常含气体与液体，可见胃黏膜皱襞。'
      },
      {
        id: 'a_pancreas', code: 'Panc', nameZh: '胰腺', nameEn: 'Pancreas', category: 'organ', win: 'both',
        color: '#fb923c', x: -0.06, y: -0.16, rx: 0.18, ry: 0.08, zRange: [26, 40], typicalZ: 36,
        clinicalNote: '腹膜后横行腺体，胰头被十二指肠环绕，急性重症胰腺炎重点评估胰周渗出与坏死。'
      },
      {
        id: 'a_ivc', code: 'IVC', nameZh: '下腔静脉', nameEn: 'Inferior Vena Cava', category: 'vessel', win: 'both',
        color: '#3b82f6', x: -0.18, y: -0.02, rx: 0.065, ry: 0.065, zRange: [8, 56], typicalZ: 36,
        clinicalNote: '位于腹主动脉右侧、腰椎右前方，收集双肾静脉及下肢静脉回流，上行穿肝后沟入右心房。'
      },
      {
        id: 'a_aorta', code: 'AAo', nameZh: '腹主动脉', nameEn: 'Abdominal Aorta', category: 'vessel', win: 'both',
        color: '#ef4444', x: -0.02, y: -0.01, rx: 0.065, ry: 0.065, zRange: [8, 58], typicalZ: 36,
        clinicalNote: '位于腰椎正前方略偏左，依次发出腹腔干、肠系膜上动脉及双侧肾动脉，于 L4 分叉为左右髂总动脉。'
      },
      {
        id: 'a_rkidney', code: 'RK', nameZh: '右肾', nameEn: 'Right Kidney', category: 'organ', win: 'lung',
        color: '#38bdf8', x: -0.42, y: 0.14, rx: 0.14, ry: 0.16, zRange: [28, 48], typicalZ: 36,
        clinicalNote: '因受肝脏压迫位置较左肾略低 1–2 cm，增强 CT 皮髓质强化明显，肾盂朝向内前方。'
      },
      {
        id: 'a_lkidney', code: 'LK', nameZh: '左肾', nameEn: 'Left Kidney', category: 'organ', win: 'lung',
        color: '#0ea5e9', x: 0.38, y: 0.12, rx: 0.14, ry: 0.16, zRange: [26, 46], typicalZ: 36,
        clinicalNote: '位于左上腹膜后，左肾静脉跨越腹主动脉前方（胡桃夹解剖区）汇入下腔静脉。'
      },
      {
        id: 'a_colon', code: 'Colon', nameZh: '结肠与小肠', nameEn: 'Bowel / Colon', category: 'airway', win: 'lung',
        color: '#f59e0b', x: 0.44, y: -0.28, rx: 0.18, ry: 0.18, zRange: [30, 74], typicalZ: 36,
        clinicalNote: '腔内可见气体及粪渣影，急腹症重点观察肠壁增厚、肠腔扩张气液平及腹腔游离气体。'
      },
      {
        id: 'a_iliac', code: 'Iliac', nameZh: '髂总动静脉与盆腔', nameEn: 'Common Iliac Vessels & Pelvis', category: 'vessel', win: 'both',
        color: '#ec4899', x: -0.14, y: 0.10, rx: 0.14, ry: 0.10, zRange: [58, 78], typicalZ: 66,
        clinicalNote: '腹主动脉与下腔静脉在 L4–L5 分叉为左右髂总血管，沿腰大肌内侧下行进入盆腔。'
      },
      {
        id: 'a_lmb_vert', code: 'L-Vert', nameZh: '腰椎 / 骶骨', nameEn: 'Lumbar Vertebra / Sacrum', category: 'organ', win: 'lung',
        color: '#94a3b8', x: -0.02, y: 0.28, rx: 0.15, ry: 0.15, zRange: [6, 82], typicalZ: 36,
        clinicalNote: '后正中骨性标志，两侧紧贴双侧腰大肌与竖脊肌。'
      }
    ]
  }
};
