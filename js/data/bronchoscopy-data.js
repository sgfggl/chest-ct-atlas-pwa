// 支气管镜肺段开口对照数据（标准仰卧位镜检视角：12点=前壁，6点=后壁，9点=右侧，3点=左侧）

export const BRONCHOSCOPY_STATIONS = {
  carina: {
    id: 'carina',
    nameZh: '主隆突',
    shortName: '主隆突',
    nameEn: 'Main Carina',
    parentId: null,
    zLevel: 38,
    videoTime: 6.0,
    videoNote: '实拍参考：气管远端向主隆突与右主支气管推进 (00:06)',
    structureId: 'carina',
    compass: { top: '前 (12点·软骨环)', bottom: '后 (6点·膜部)', left: '右 (9点)', right: '左 (3点)' },
    tip: '主隆突呈锐利的前后嵴（12点→6点）；左侧视野(9点方向)为粗短的右主支气管，右侧视野(3点方向)为细长的左主支气管。',
    orifices: [
      {
        id: 'o_rmb',
        label: '右主支气管',
        code: 'RMB',
        cx: 0.34,
        cy: 0.52,
        rx: 0.16,
        ry: 0.19,
        rot: -0.1,
        structureId: 'rmb',
        targetStation: 'rmb'
      },
      {
        id: 'o_lmb',
        label: '左主支气管',
        code: 'LMB',
        cx: 0.67,
        cy: 0.52,
        rx: 0.145,
        ry: 0.18,
        rot: 0.12,
        structureId: 'lmb',
        targetStation: 'lmb_div'
      }
    ]
  },

  rmb: {
    id: 'rmb',
    nameZh: '右主支气管远端',
    shortName: '右主支',
    nameEn: 'Distal Right Main Bronchus',
    parentId: 'carina',
    zLevel: 41,
    videoTime: 8.0,
    videoNote: '实拍定位：右主支气管远端与右上叶支气管开口 (00:08)',
    structureId: 'rmb',
    compass: { top: '前', bottom: '后', left: '外(右)', right: '内(左)' },
    tip: '进入右主支气管仅 1.5–2 cm，外侧壁（约 9–10 点位）即见右上叶开口，正前方延续为右中间段支气管。',
    orifices: [
      {
        id: 'o_rul',
        label: '右上叶开口',
        code: 'RUL',
        cx: 0.28,
        cy: 0.48,
        rx: 0.12,
        ry: 0.14,
        rot: -0.2,
        structureId: 'r_s1',
        targetStation: 'rul'
      },
      {
        id: 'o_bi',
        label: '中间段支气管',
        code: 'BI',
        cx: 0.63,
        cy: 0.53,
        rx: 0.18,
        ry: 0.2,
        rot: 0.05,
        structureId: 'bi',
        targetStation: 'bi'
      }
    ]
  },

  rul: {
    id: 'rul',
    nameZh: '右肺上叶三叉 ("品"字形)',
    shortName: '右上叶',
    nameEn: 'Right Upper Lobe Trifurcation',
    parentId: 'rmb',
    zLevel: 34,
    videoTime: 12.0,
    videoNote: '实拍定位：右肺上叶支气管开口及段支气管分叉 (00:12)',
    structureId: 'r_s1',
    compass: { top: '上(尖)', bottom: '下', left: '前', right: '后' },
    tip: '经典“品”字形三叉开口：顶部为尖段 RB1，前下方为前段 RB3，后下方为后段 RB2。点击任意开口可同步定位 CT 肺段。',
    orifices: [
      {
        id: 'o_rb1',
        label: '尖段',
        code: 'RB1 (S1)',
        cx: 0.50,
        cy: 0.32,
        rx: 0.125,
        ry: 0.115,
        rot: 0,
        structureId: 'r_s1'
      },
      {
        id: 'o_rb3',
        label: '前段',
        code: 'RB3 (S3)',
        cx: 0.34,
        cy: 0.62,
        rx: 0.13,
        ry: 0.12,
        rot: -0.3,
        structureId: 'r_s3'
      },
      {
        id: 'o_rb2',
        label: '后段',
        code: 'RB2 (S2)',
        cx: 0.66,
        cy: 0.62,
        rx: 0.13,
        ry: 0.12,
        rot: 0.3,
        structureId: 'r_s2'
      }
    ]
  },

  bi: {
    id: 'bi',
    nameZh: '中间段支气管末端',
    shortName: '中间段',
    nameEn: 'Distal Bronchus Intermedius',
    parentId: 'rmb',
    zLevel: 54,
    videoTime: 58.5,
    videoNote: '实拍定位：右中间段支气管末端与中叶/下叶分叉嵴 (00:58)',
    structureId: 'bi',
    compass: { top: '前 (12点)', bottom: '后 (6点)', left: '外(右)', right: '内(左)' },
    tip: '中间段末端“三岔口”：前上方 (11–12点) 为右中叶开口，正后壁 (6点) 为右下叶背段 RB6，中央下方通向右下叶基底干。',
    orifices: [
      {
        id: 'o_rml',
        label: '右中叶开口',
        code: 'RML',
        cx: 0.46,
        cy: 0.28,
        rx: 0.15,
        ry: 0.10,
        rot: -0.1,
        structureId: 'r_s4',
        targetStation: 'rml'
      },
      {
        id: 'o_rll_base',
        label: '右下叶基底干',
        code: 'RLL Basal',
        cx: 0.50,
        cy: 0.54,
        rx: 0.16,
        ry: 0.12,
        rot: 0,
        structureId: 'r_s8',
        targetStation: 'rll_basal'
      },
      {
        id: 'o_rb6',
        label: '右下叶背段',
        code: 'RB6 (S6)',
        cx: 0.50,
        cy: 0.77,
        rx: 0.125,
        ry: 0.095,
        rot: 0,
        structureId: 'r_s6'
      }
    ]
  },

  rml: {
    id: 'rml',
    nameZh: '右肺中叶支气管',
    shortName: '右中叶',
    nameEn: 'Right Middle Lobe Bronchus',
    parentId: 'bi',
    zLevel: 64,
    videoTime: 87.0,
    videoNote: '实拍定位：右肺中叶支气管 RB4/RB5 清晰双叉与黏膜微血管 (01:27)',
    structureId: 'r_s4',
    compass: { top: '前', bottom: '后', left: '外侧', right: '内侧' },
    tip: '右中叶支气管分为左右并列的两个段支气管：外侧为 RB4 (S4)，内侧靠近心缘为 RB5 (S5)。',
    orifices: [
      {
        id: 'o_rb4',
        label: '外侧段',
        code: 'RB4 (S4)',
        cx: 0.34,
        cy: 0.50,
        rx: 0.14,
        ry: 0.15,
        rot: -0.1,
        structureId: 'r_s4'
      },
      {
        id: 'o_rb5',
        label: '内侧段',
        code: 'RB5 (S5)',
        cx: 0.66,
        cy: 0.50,
        rx: 0.14,
        ry: 0.15,
        rot: 0.1,
        structureId: 'r_s5'
      }
    ]
  },

  rll_basal: {
    id: 'rll_basal',
    nameZh: '右肺下叶基底段开口',
    shortName: '右下基底',
    nameEn: 'RLL Basal Segments',
    parentId: 'bi',
    zLevel: 82,
    videoTime: 91.0,
    videoNote: '实拍定位：右肺下叶基底段支气管开口群 (01:31)',
    structureId: 'r_s8',
    compass: { top: '前 (12点)', bottom: '后 (6点)', left: '外 (9点)', right: '内 (3点)' },
    tip: '右下叶基底段按“内-前-外-后”顺时针/方位分布：内侧 RB7，前侧 RB8，外侧 RB9，后侧最大为 RB10。',
    orifices: [
      {
        id: 'o_rb8',
        label: '前基底段',
        code: 'RB8 (S8)',
        cx: 0.45,
        cy: 0.30,
        rx: 0.115,
        ry: 0.105,
        rot: 0,
        structureId: 'r_s8'
      },
      {
        id: 'o_rb7',
        label: '内基底段',
        code: 'RB7 (S7)',
        cx: 0.72,
        cy: 0.48,
        rx: 0.105,
        ry: 0.115,
        rot: 0.15,
        structureId: 'r_s7'
      },
      {
        id: 'o_rb9',
        label: '外基底段',
        code: 'RB9 (S9)',
        cx: 0.29,
        cy: 0.53,
        rx: 0.115,
        ry: 0.115,
        rot: -0.15,
        structureId: 'r_s9'
      },
      {
        id: 'o_rb10',
        label: '后基底段',
        code: 'RB10 (S10)',
        cx: 0.52,
        cy: 0.72,
        rx: 0.135,
        ry: 0.115,
        rot: 0,
        structureId: 'r_s10'
      }
    ]
  },

  lmb_div: {
    id: 'lmb_div',
    nameZh: '左主支气管末端 (左二级隆突)',
    shortName: '左主支',
    nameEn: 'Left Secondary Carina',
    parentId: 'carina',
    zLevel: 48,
    videoTime: 72.0,
    videoNote: '实拍参考（右侧二级隆突镜像对照 · CC BY-SA 3.0 开源右支气管树实拍）',
    structureId: 'lmb',
    compass: { top: '前', bottom: '后', left: '内(右)', right: '外(左)' },
    tip: '左主支气管长约 4–5 cm，末端呈二级隆突：前外上方通向左上叶，后内下方通向左下叶。',
    orifices: [
      {
        id: 'o_lul',
        label: '左上叶开口',
        code: 'LUL',
        cx: 0.64,
        cy: 0.39,
        rx: 0.15,
        ry: 0.145,
        rot: 0.2,
        structureId: 'l_s1_2',
        targetStation: 'lul'
      },
      {
        id: 'o_lll',
        label: '左下叶开口',
        code: 'LLL',
        cx: 0.42,
        cy: 0.64,
        rx: 0.16,
        ry: 0.155,
        rot: -0.15,
        structureId: 'l_s6',
        targetStation: 'lll'
      }
    ]
  },

  lul: {
    id: 'lul',
    nameZh: '左肺上叶 (固有上叶 + 舌叶)',
    shortName: '左上叶',
    nameEn: 'Left Upper Lobe & Lingula',
    parentId: 'lmb_div',
    zLevel: 40,
    videoTime: 25.0,
    videoNote: '实拍参考（叶支气管双叉对照 · 可点击播放完整右支气管树镜检视频）',
    structureId: 'l_s1_2',
    compass: { top: '上(固有支)', bottom: '下(舌叶支)', left: '前', right: '后' },
    tip: '左上叶先分为固有上叶支（尖后段 LB1+2、前段 LB3）与下方的舌叶支（上舌段 LB4、下舌段 LB5）。',
    orifices: [
      {
        id: 'o_lb12',
        label: '尖后段',
        code: 'LB1+2',
        cx: 0.62,
        cy: 0.31,
        rx: 0.125,
        ry: 0.105,
        rot: 0.2,
        structureId: 'l_s1_2'
      },
      {
        id: 'o_lb3',
        label: '前段',
        code: 'LB3 (S3)',
        cx: 0.36,
        cy: 0.35,
        rx: 0.12,
        ry: 0.105,
        rot: -0.2,
        structureId: 'l_s3'
      },
      {
        id: 'o_lb4',
        label: '上舌段',
        code: 'LB4 (S4)',
        cx: 0.45,
        cy: 0.61,
        rx: 0.115,
        ry: 0.095,
        rot: -0.1,
        structureId: 'l_s4'
      },
      {
        id: 'o_lb5',
        label: '下舌段',
        code: 'LB5 (S5)',
        cx: 0.56,
        cy: 0.77,
        rx: 0.11,
        ry: 0.09,
        rot: 0.1,
        structureId: 'l_s5'
      }
    ]
  },

  lll: {
    id: 'lll',
    nameZh: '左肺下叶 (背段 + 基底段)',
    shortName: '左下叶',
    nameEn: 'Left Lower Lobe Segments',
    parentId: 'lmb_div',
    zLevel: 76,
    videoTime: 66.0,
    videoNote: '实拍参考（下叶支气管分叉对照 · CC BY-SA 3.0 开源临床实拍）',
    structureId: 'l_s6',
    compass: { top: '前 (12点)', bottom: '后 (6点)', left: '内 (9点)', right: '外 (3点)' },
    tip: '左下叶入口正后壁 (6点) 可见背段 LB6；下方基底干呈三叶草状分为前内基底段 LB7+8、外基底段 LB9 及后基底段 LB10。',
    orifices: [
      {
        id: 'o_lb78',
        label: '前内基底段',
        code: 'LB7+8',
        cx: 0.42,
        cy: 0.32,
        rx: 0.12,
        ry: 0.11,
        rot: -0.1,
        structureId: 'l_s7_8'
      },
      {
        id: 'o_lb9',
        label: '外基底段',
        code: 'LB9 (S9)',
        cx: 0.68,
        cy: 0.47,
        rx: 0.115,
        ry: 0.115,
        rot: 0.2,
        structureId: 'l_s9'
      },
      {
        id: 'o_lb10',
        label: '后基底段',
        code: 'LB10 (S10)',
        cx: 0.56,
        cy: 0.66,
        rx: 0.125,
        ry: 0.105,
        rot: 0.1,
        structureId: 'l_s10'
      },
      {
        id: 'o_lb6',
        label: '左下叶背段',
        code: 'LB6 (S6)',
        cx: 0.35,
        cy: 0.74,
        rx: 0.115,
        ry: 0.095,
        rot: -0.2,
        structureId: 'l_s6'
      }
    ]
  }
};

export const STATION_ORDER = [
  'carina',
  'rmb',
  'rul',
  'bi',
  'rml',
  'rll_basal',
  'lmb_div',
  'lul',
  'lll'
];

export function getStationBreadcrumbs(stationId) {
  const trail = [];
  let curr = BRONCHOSCOPY_STATIONS[stationId];
  while (curr) {
    trail.unshift(curr);
    curr = curr.parentId ? BRONCHOSCOPY_STATIONS[curr.parentId] : null;
  }
  return trail;
}
