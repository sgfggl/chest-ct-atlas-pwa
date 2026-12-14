// 3D 参数化与真实 CT 校准的胸部解剖 Labelmap 引擎
// 坐标严格基于真实 CT-chest.nrrd 实测校准：
// nx < 0 = 患者右侧 (屏幕左)，nx > 0 = 患者左侧 (屏幕右)
// ny < 0 = 前胸壁 (屏幕上方)，ny > 0 = 后背/脊柱 (屏幕下方)
// z ∈ [0, 99]：0 = 胸廓入口，32 = 气管隆突，58 = 心脏四腔，72 = 膈顶/肝顶

import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from '../data/anatomy-data.js';

export const ID_TO_INDEX = {};
export const INDEX_TO_ID = [null];
ANATOMY_STRUCTURES.forEach((s, idx) => {
  const num = idx + 1;
  ID_TO_INDEX[s.id] = num;
  INDEX_TO_ID[num] = s.id;
});

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// 内置示意模式的肺部轮廓（真实 CT 模式下优先使用 lung_masks.bin 精确像素掩码）
export function getLungBounds(z) {
  const zn = z / 99;
  if (zn < 0.04 || zn > 0.86) return null;

  const apexFactor = Math.sin(clamp((zn - 0.03) / 0.28, 0, 1) * (Math.PI / 2));
  const baseTaper = zn > 0.68 ? 1 - ((zn - 0.68) / 0.22) * 0.45 : 1;
  const scale = apexFactor * Math.max(0.25, baseTaper);
  const heartNotch = zn > 0.44 ? Math.sin(clamp((zn - 0.44) / 0.34, 0, 1) * Math.PI) * 0.22 : 0;

  return {
    right: {
      cx: -0.37 * (0.68 + 0.32 * scale),
      cy: -0.02,
      rx: 0.33 * scale,
      ry: 0.41 * scale
    },
    left: {
      cx: 0.37 * (0.68 + 0.32 * scale) + heartNotch * 0.35,
      cy: -0.01 + heartNotch * 0.12,
      rx: Math.max(0.08, 0.32 * scale - heartNotch * 0.35),
      ry: 0.40 * scale
    },
    // 真实 CT 斜裂投影：自后上 (z=28, ny=0.28) 斜向前下 (z=74, ny=-0.34)
    obliqueFissureY: lerp(0.28, -0.34, (z - 28) / 46)
  };
}

// 根据 (nx, ny, z) 判定肺实质内像素所属肺段（对齐真实 CT-chest.nrrd 层面分布）
export function classifyLungSegment(side, nx, ny, z, bounds) {
  const fY = bounds ? bounds.obliqueFissureY : lerp(0.28, -0.34, (z - 28) / 46);

  if (side === 'right') {
    // 1. 斜裂后方 -> 右肺下叶 (RLL: S6, S7, S8, S9, S10)
    if (z >= 34 && ny > fY) {
      if (z < 55) return 'r_s6'; // 右肺下叶背段
      // 基底段 (z >= 55)
      if (nx > -0.26 && ny < 0.22) return 'r_s7'; // 内基底段
      if (ny < 0.02) return 'r_s8'; // 前基底段
      if (nx < -0.44 && ny < 0.32) return 'r_s9'; // 外基底段
      return 'r_s10'; // 后基底段
    }

    // 2. 斜裂前方 & 水平裂下方 (z >= 44) -> 右肺中叶 (RML: S4 外, S5 内)
    if (z >= 44) {
      return nx < -0.36 ? 'r_s4' : 'r_s5';
    }

    // 3. 右肺上叶 (RUL: S1 尖, S2 后, S3 前)
    if (z < 20) return 'r_s1';
    if (z < 25 && ny > -0.18 && ny < 0.08) return 'r_s1';
    return ny < -0.05 ? 'r_s3' : 'r_s2';
  } else {
    // 左肺
    // 1. 左斜裂后方 -> 左肺下叶 (LLL: S6, S7+8, S9, S10)
    if (z >= 34 && ny > fY) {
      if (z < 55) return 'l_s6'; // 左肺下叶背段
      if (ny < 0.04 && nx < 0.44) return 'l_s7_8'; // 前内基底段
      if (nx > 0.44 && ny < 0.32) return 'l_s9'; // 外基底段
      return 'l_s10'; // 后基底段
    }

    // 2. 左斜裂前方 -> 左肺上叶 (LUL: S1+2 尖后, S3 前, S4 上舌, S5 下舌)
    if (z >= 54) return 'l_s5'; // 下舌段
    if (z >= 44) return 'l_s4'; // 上舌段
    if (z < 20) return 'l_s1_2';
    return ny < -0.06 ? 'l_s3' : 'l_s1_2';
  }
}

// 严格按真实 CT-chest.nrrd 实测校准的纵隔/大血管/心脏/气道 2D 坐标
export function getSliceStructures(z) {
  const items = [];

  // 胸椎 (严格贴合真实 CT 椎体中心 y=0.25..0.38)
  items.push({
    id: 'vertebra',
    type: 'ellipse',
    x: 0.03,
    y: lerp(0.25, 0.37, z / 80),
    rx: 0.095,
    ry: 0.085,
    rot: 0,
    hu: 750
  });

  // 胸骨 (严格贴合真实 CT 胸骨柄/胸骨体 y=-0.38..-0.58)
  if (z >= 10 && z <= 64) {
    items.push({
      id: 'sternum',
      type: 'ellipse',
      x: 0.01,
      y: lerp(-0.38, -0.58, (z - 10) / 54),
      rx: 0.075,
      ry: 0.026,
      rot: 0,
      hu: 680
    });
  }

  // 心脏四腔 (实测 slice 42..68)
  if (z >= 42 && z <= 56) {
    const t = Math.sin(clamp((z - 42) / 14, 0, 1) * Math.PI);
    items.push({
      id: 'left_atrium',
      type: 'ellipse',
      x: 0.04,
      y: -0.05,
      rx: 0.14 * (0.65 + 0.35 * t),
      ry: 0.09 * (0.65 + 0.35 * t),
      rot: 0,
      hu: 55
    });
  }
  if (z >= 48 && z <= 66) {
    const t = Math.sin(clamp((z - 48) / 18, 0, 1) * Math.PI);
    items.push({
      id: 'right_atrium',
      type: 'ellipse',
      x: -0.11,
      y: -0.20,
      rx: 0.095 * (0.65 + 0.35 * t),
      ry: 0.115 * (0.65 + 0.35 * t),
      rot: -0.15,
      hu: 50
    });
  }
  if (z >= 50 && z <= 68) {
    const t = Math.sin(clamp((z - 50) / 18, 0, 1) * Math.PI);
    items.push({
      id: 'right_ventricle',
      type: 'ellipse',
      x: 0.05,
      y: -0.36,
      rx: 0.14 * (0.65 + 0.35 * t),
      ry: 0.10 * (0.65 + 0.35 * t),
      rot: -0.2,
      hu: 52
    });
  }
  if (z >= 50 && z <= 68) {
    const t = Math.sin(clamp((z - 50) / 18, 0, 1) * Math.PI);
    items.push({
      id: 'left_ventricle',
      type: 'ellipse',
      x: 0.21,
      y: -0.20,
      rx: 0.13 * (0.65 + 0.35 * t),
      ry: 0.14 * (0.65 + 0.35 * t),
      rot: 0.3,
      hu: 62
    });
  }

  // 主动脉弓上三大分支 (实测 slice 10..21)
  if (z >= 10 && z <= 21) {
    items.push({ id: 'brachiocephalic', type: 'ellipse', x: -0.03, y: -0.22, rx: 0.038, ry: 0.038, rot: 0, hu: 95 });
    items.push({ id: 'lcca', type: 'ellipse', x: 0.06, y: -0.22, rx: 0.032, ry: 0.032, rot: 0, hu: 95 });
    items.push({ id: 'lsa', type: 'ellipse', x: 0.11, y: -0.13, rx: 0.035, ry: 0.035, rot: 0, hu: 95 });
  }

  // 主动脉弓 (实测 slice 22..30: 精准贴合真实钙化主动脉弓)
  if (z >= 22 && z <= 30) {
    items.push({
      id: 'aortic_arch',
      type: 'ellipse',
      x: 0.07,
      y: -0.09,
      rx: 0.065,
      ry: 0.17,
      rot: -0.28,
      hu: 105
    });
  }

  // 升主动脉 (实测 slice 31..48)
  if (z >= 31 && z <= 48) {
    items.push({
      id: 'asc_aorta',
      type: 'ellipse',
      x: lerp(-0.01, 0.04, (z - 31) / 17),
      y: -0.22,
      rx: 0.075,
      ry: 0.075,
      rot: 0,
      hu: 105
    });
  }

  // 胸降主动脉 (实测 slice 30..90: 精准贴合脊柱左前方钙化降主动脉)
  if (z >= 30 && z <= 90) {
    items.push({
      id: 'desc_aorta',
      type: 'ellipse',
      x: lerp(0.11, 0.08, (z - 30) / 60),
      y: lerp(0.14, 0.16, (z - 30) / 60),
      rx: 0.060,
      ry: 0.060,
      rot: 0,
      hu: 102
    });
  }

  // 上腔静脉 SVC (实测 slice 16..42)
  if (z >= 16 && z <= 42) {
    items.push({
      id: 'svc',
      type: 'ellipse',
      x: lerp(-0.08, -0.10, (z - 16) / 26),
      y: lerp(-0.21, -0.18, (z - 16) / 26),
      rx: 0.045,
      ry: 0.052,
      rot: 0,
      hu: 88
    });
  }

  // 奇静脉 / 奇静脉弓 (实测 slice 28..72)
  if (z >= 28 && z <= 32) {
    items.push({
      id: 'azygos',
      type: 'ellipse',
      x: -0.07,
      y: -0.06,
      rx: 0.025,
      ry: 0.09,
      rot: 0.1,
      hu: 82
    });
  } else if (z > 32 && z <= 70) {
    items.push({
      id: 'azygos',
      type: 'ellipse',
      x: -0.03,
      y: 0.16,
      rx: 0.024,
      ry: 0.024,
      rot: 0,
      hu: 80
    });
  }

  // 肺动脉干 & 左右肺动脉 (实测 slice 33..45)
  if (z >= 33 && z <= 45) {
    items.push({
      id: 'mpa',
      type: 'ellipse',
      x: 0.12,
      y: lerp(-0.15, -0.28, (z - 33) / 12),
      rx: 0.068,
      ry: 0.072,
      rot: -0.15,
      hu: 92
    });
  }
  if (z >= 34 && z <= 42) {
    items.push({
      id: 'rpa',
      type: 'ellipse',
      x: -0.04,
      y: -0.09,
      rx: 0.11,
      ry: 0.045,
      rot: 0.1,
      hu: 90
    });
  }
  if (z >= 33 && z <= 41) {
    items.push({
      id: 'lpa',
      type: 'ellipse',
      x: 0.19,
      y: 0.01,
      rx: 0.075,
      ry: 0.048,
      rot: 0.4,
      hu: 90
    });
  }

  // 食管 (实测 slice 6..74: 贴合气管/左心房正后方)
  if (z >= 6 && z <= 74) {
    items.push({
      id: 'esophagus',
      type: 'ellipse',
      x: 0.06,
      y: lerp(-0.02, 0.04, z / 74),
      rx: 0.035,
      ry: 0.025,
      rot: 0,
      hu: 42
    });
  }

  // 气管与各级主支气管 (实测 slice 32 为精准主隆突!)
  if (z >= 2 && z <= 30) {
    items.push({
      id: 'trachea',
      type: 'ellipse',
      x: lerp(0.03, 0.01, z / 30),
      y: lerp(-0.14, -0.04, z / 30),
      rx: 0.046,
      ry: 0.048,
      rot: 0,
      hu: -960,
      isAirway: true
    });
  } else if (z >= 31 && z <= 33) {
    items.push({
      id: 'carina',
      type: 'ellipse',
      x: 0.01,
      y: -0.01,
      rx: 0.075,
      ry: 0.042,
      rot: 0,
      hu: -960,
      isAirway: true
    });
  } else {
    if (z >= 34 && z <= 38) {
      const t = (z - 34) / 4;
      items.push({
        id: 'rmb',
        type: 'ellipse',
        x: lerp(-0.08, -0.14, t),
        y: -0.02,
        rx: 0.052,
        ry: 0.036,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
    if (z > 38 && z <= 48) {
      const t = (z - 38) / 10;
      items.push({
        id: 'bi',
        type: 'ellipse',
        x: lerp(-0.14, -0.19, t),
        y: lerp(-0.01, 0.04, t),
        rx: 0.038,
        ry: 0.034,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
    if (z >= 34 && z <= 44) {
      const t = (z - 34) / 10;
      items.push({
        id: 'lmb',
        type: 'ellipse',
        x: lerp(0.06, 0.20, t),
        y: lerp(0.01, 0.05, t),
        rx: 0.042,
        ry: 0.036,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
  }

  return items;
}

function huToGray(hu, windowMode) {
  const wl = windowMode === 'lung' ? -600 : 40;
  const ww = windowMode === 'lung' ? 1500 : 350;
  const low = wl - ww / 2;
  const high = wl + ww / 2;
  return Math.round(clamp((hu - low) / (high - low), 0, 1) * 255);
}

// 按窗位严格过滤允许显示的结构类别：
// 肺窗 -> 仅肺段 (segment) 与气管支气管 (airway)
// 纵隔窗 -> 仅大血管 (vessel) 与心脏/纵隔器官 (organ)
export function isCategoryAllowedInWindow(category, windowMode) {
  if (windowMode === 'lung') {
    return category === 'segment' || category === 'airway';
  }
  return category === 'vessel' || category === 'organ';
}

export function renderAxialSlice(z, windowMode, options = {}) {
  const size = options.size || 360;
  const showOverlay = options.showOverlay ?? true;
  const selectedId = options.selectedId || null;
  const hoveredId = options.hoveredId || null;
  const realLungMask64 = options.realLungMask64 || null;

  const imgCanvas = document.createElement('canvas');
  imgCanvas.width = size;
  imgCanvas.height = size;
  const ctx = imgCanvas.getContext('2d');

  // 纯透明彩色分区层（仅包含当前窗位允许的解剖结构，绝无胸壁灰影）
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = size;
  overlayCanvas.height = size;
  const oCtx = overlayCanvas.getContext('2d');
  const overlayImgData = oCtx.createImageData(size, size);
  const oData = overlayImgData.data;

  const labelMap = new Uint8Array(size * size);
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const bounds = getLungBounds(z);
  const structures = getSliceStructures(z);

  const colorTable = [null];
  const catTable = [null];
  ANATOMY_STRUCTURES.forEach((s, idx) => {
    const hex = s.color.replace('#', '');
    colorTable[idx + 1] = [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16)
    ];
    catTable[idx + 1] = s.category;
  });

  const selectedIdx = selectedId ? ID_TO_INDEX[selectedId] : 0;
  const hoveredIdx = hoveredId ? ID_TO_INDEX[hoveredId] : 0;

  const preStructs = structures.map((st) => ({
    ...st,
    idx: ID_TO_INDEX[st.id] || 0,
    cos: Math.cos(-st.rot),
    sin: Math.sin(-st.rot)
  }));

  const ribAngles = [-2.55, -1.95, -1.35, -0.75, 0.75, 1.35, 1.95, 2.55];

  for (let py = 0; py < size; py++) {
    const ny = (py / size) * 2 - 1;
    const mRow = realLungMask64 ? Math.min(63, Math.floor((py / size) * 64)) * 64 : 0;
    for (let px = 0; px < size; px++) {
      const nx = (px / size) * 2 - 1;
      const offset = py * size + px;
      const p4 = offset * 4;

      const bodyDist = (nx * nx) / (0.86 * 0.86) + ((ny + 0.04) * (ny + 0.04)) / (0.62 * 0.62);
      if (bodyDist > 1.0 && !realLungMask64) {
        data[p4] = 4;
        data[p4 + 1] = 7;
        data[p4 + 2] = 13;
        data[p4 + 3] = 255;
        continue;
      }

      let hu = bodyDist > 0.86 ? -95 : 35;
      let labelIdx = 0;

      if (!realLungMask64 && bodyDist > 0.74 && bodyDist < 0.86) {
        const ang = Math.atan2(ny, nx);
        for (let r = 0; r < ribAngles.length; r++) {
          if (Math.abs(ang - ribAngles[r]) < 0.075) {
            hu = 620;
            break;
          }
        }
      }

      // 1. 肺实质判定：优先使用从真实 CT-chest.nrrd 提取的 64x64 精确肺掩码！
      let inLung = false;
      if (realLungMask64) {
        const mx = Math.min(63, Math.floor((px / size) * 64));
        const lungSideCode = realLungMask64[mRow + mx];
        if (lungSideCode === 1 || lungSideCode === 2) {
          inLung = true;
          const side = lungSideCode === 1 ? 'right' : 'left';
          const segId = classifyLungSegment(side, nx, ny, z, bounds);
          labelIdx = ID_TO_INDEX[segId] || 0;
          hu = -820;
        }
      } else if (bounds) {
        const rdx = (nx - bounds.right.cx) / bounds.right.rx;
        const rdy = (ny - bounds.right.cy) / bounds.right.ry;
        const ldx = (nx - bounds.left.cx) / bounds.left.rx;
        const ldy = (ny - bounds.left.cy) / bounds.left.ry;
        const inMed = Math.abs(nx) < 0.13 && ny > -0.42 && ny < 0.34;
        if (!inMed && rdx * rdx + rdy * rdy < 1.0) {
          inLung = true;
          labelIdx = ID_TO_INDEX[classifyLungSegment('right', nx, ny, z, bounds)] || 0;
          hu = -820;
        } else if (!inMed && ldx * ldx + ldy * ldy < 1.0) {
          inLung = true;
          labelIdx = ID_TO_INDEX[classifyLungSegment('left', nx, ny, z, bounds)] || 0;
          hu = -820;
        }
      }

      // 2. 纵隔、大血管、心脏、气道结构
      for (let i = 0; i < preStructs.length; i++) {
        const st = preStructs[i];
        const dx = nx - st.x;
        const dy = ny - st.y;
        const rx = dx * st.cos - dy * st.sin;
        const ry = dx * st.sin + dy * st.cos;
        const d2 = (rx * rx) / (st.rx * st.rx) + (ry * ry) / (st.ry * st.ry);
        if (d2 <= 1.0) {
          labelIdx = st.idx;
          hu = st.isAirway && d2 > 0.72 ? 20 : st.hu;
          inLung = false;
        }
      }

      // 按当前窗位过滤 Labelmap 与透明着色层（肺窗不标血管心脏，纵隔窗不标肺段！）
      const cat = labelIdx > 0 ? catTable[labelIdx] : null;
      const allowed = cat ? isCategoryAllowedInWindow(cat, windowMode) : false;

      labelMap[offset] = allowed ? labelIdx : 0;

      let gray = huToGray(hu, windowMode);
      let r = gray;
      let g = gray;
      let b = gray;

      if (allowed && labelIdx > 0) {
        const rgb = colorTable[labelIdx];
        if (labelIdx === selectedIdx) {
          r = Math.round(gray * 0.38 + rgb[0] * 0.62);
          g = Math.round(gray * 0.38 + rgb[1] * 0.62);
          b = Math.round(gray * 0.38 + rgb[2] * 0.62);
          oData[p4] = rgb[0];
          oData[p4 + 1] = rgb[1];
          oData[p4 + 2] = rgb[2];
          oData[p4 + 3] = 135;
        } else if (labelIdx === hoveredIdx) {
          r = Math.round(gray * 0.55 + rgb[0] * 0.45);
          g = Math.round(gray * 0.55 + rgb[1] * 0.45);
          b = Math.round(gray * 0.55 + rgb[2] * 0.45);
          oData[p4] = rgb[0];
          oData[p4 + 1] = rgb[1];
          oData[p4 + 2] = rgb[2];
          oData[p4 + 3] = 105;
        } else if (showOverlay) {
          const alpha = inLung ? 0.24 : 0.22;
          r = Math.round(gray * (1 - alpha) + rgb[0] * alpha);
          g = Math.round(gray * (1 - alpha) + rgb[1] * alpha);
          b = Math.round(gray * (1 - alpha) + rgb[2] * alpha);
          oData[p4] = rgb[0];
          oData[p4 + 1] = rgb[1];
          oData[p4 + 2] = rgb[2];
          oData[p4 + 3] = inLung ? 58 : 66;
        }
      }

      data[p4] = r;
      data[p4 + 1] = g;
      data[p4 + 2] = b;
      data[p4 + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  oCtx.putImageData(overlayImgData, 0, 0);

  const centroids = computeSliceCentroids(labelMap, size);
  return { canvas: imgCanvas, overlayCanvas, labelMap, size, centroids };
}

function computeSliceCentroids(labelMap, size) {
  const sums = new Map();
  const step = 3;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const idx = labelMap[y * size + x];
      if (!idx) continue;
      let rec = sums.get(idx);
      if (!rec) {
        rec = { sx: 0, sy: 0, n: 0 };
        sums.set(idx, rec);
      }
      rec.sx += x;
      rec.sy += y;
      rec.n++;
    }
  }
  const result = [];
  sums.forEach((rec, idx) => {
    if (rec.n < 8) return;
    const id = INDEX_TO_ID[idx];
    const st = STRUCTURE_BY_ID[id];
    if (!st) return;
    result.push({
      id,
      code: st.code,
      nameZh: st.nameZh,
      category: st.category,
      color: st.color,
      x: rec.sx / rec.n,
      y: rec.sy / rec.n,
      area: rec.n
    });
  });
  return result;
}

// 3D 支气管树骨架数据（对齐真实 CT 隆突 z=32%）
export const BRONCHIAL_TREE_3D = [
  { id: 'trachea', from: [0.02, -0.10, 0.04], to: [0.01, -0.02, 0.32], r: 0.052, label: '气管' },
  { id: 'rmb', from: [0.01, -0.02, 0.32], to: [-0.14, -0.02, 0.38], r: 0.042, label: '右主支气管' },
  { id: 'bi', from: [-0.14, -0.02, 0.38], to: [-0.20, 0.04, 0.48], r: 0.035, label: '中间段支气管' },
  { id: 'lmb', from: [0.01, -0.02, 0.32], to: [0.21, 0.05, 0.44], r: 0.038, label: '左主支气管' },

  { id: 'r_s1', from: [-0.14, -0.02, 0.38], to: [-0.30, -0.05, 0.16], r: 0.021, label: 'RB1 (S1)' },
  { id: 'r_s2', from: [-0.14, -0.02, 0.38], to: [-0.45, 0.16, 0.28], r: 0.021, label: 'RB2 (S2)' },
  { id: 'r_s3', from: [-0.14, -0.02, 0.38], to: [-0.40, -0.24, 0.32], r: 0.021, label: 'RB3 (S3)' },

  { id: 'r_s4', from: [-0.20, 0.04, 0.48], to: [-0.50, -0.18, 0.54], r: 0.020, label: 'RB4 (S4)' },
  { id: 'r_s5', from: [-0.20, 0.04, 0.48], to: [-0.30, -0.26, 0.58], r: 0.020, label: 'RB5 (S5)' },

  { id: 'r_s6', from: [-0.20, 0.04, 0.48], to: [-0.38, 0.24, 0.46], r: 0.021, label: 'RB6 (S6)' },
  { id: 'r_s7', from: [-0.20, 0.04, 0.48], to: [-0.22, 0.10, 0.64], r: 0.018, label: 'RB7 (S7)' },
  { id: 'r_s8', from: [-0.20, 0.04, 0.48], to: [-0.44, -0.04, 0.66], r: 0.020, label: 'RB8 (S8)' },
  { id: 'r_s9', from: [-0.20, 0.04, 0.48], to: [-0.54, 0.12, 0.68], r: 0.020, label: 'RB9 (S9)' },
  { id: 'r_s10', from: [-0.20, 0.04, 0.48], to: [-0.36, 0.26, 0.72], r: 0.021, label: 'RB10 (S10)' },

  { id: 'l_s1_2', from: [0.21, 0.05, 0.44], to: [0.36, 0.08, 0.20], r: 0.021, label: 'LB1+2' },
  { id: 'l_s3', from: [0.21, 0.05, 0.44], to: [0.42, -0.22, 0.32], r: 0.021, label: 'LB3 (S3)' },
  { id: 'l_s4', from: [0.21, 0.05, 0.44], to: [0.48, -0.16, 0.52], r: 0.020, label: 'LB4 (S4)' },
  { id: 'l_s5', from: [0.21, 0.05, 0.44], to: [0.42, -0.22, 0.62], r: 0.019, label: 'LB5 (S5)' },

  { id: 'l_s6', from: [0.21, 0.05, 0.44], to: [0.38, 0.24, 0.46], r: 0.021, label: 'LB6 (S6)' },
  { id: 'l_s7_8', from: [0.21, 0.05, 0.44], to: [0.34, 0.00, 0.66], r: 0.020, label: 'LB7+8' },
  { id: 'l_s9', from: [0.21, 0.05, 0.44], to: [0.54, 0.12, 0.68], r: 0.020, label: 'LB9 (S9)' },
  { id: 'l_s10', from: [0.21, 0.05, 0.44], to: [0.36, 0.26, 0.72], r: 0.021, label: 'LB10 (S10)' }
];

export const VESSEL_PATHS_3D = [
  {
    id: 'aortic_arch',
    color: '#ef4444',
    width: 11,
    points: [
      [0.02, -0.22, 0.46],
      [-0.01, -0.22, 0.34],
      [0.07, -0.09, 0.26],
      [0.11, 0.08, 0.29],
      [0.11, 0.15, 0.40],
      [0.10, 0.15, 0.60],
      [0.08, 0.16, 0.84]
    ]
  },
  {
    id: 'svc',
    color: '#3b82f6',
    width: 9,
    points: [
      [-0.08, -0.21, 0.16],
      [-0.09, -0.20, 0.30],
      [-0.10, -0.18, 0.44]
    ]
  },
  {
    id: 'mpa',
    color: '#8b5cf6',
    width: 9,
    points: [
      [0.12, -0.26, 0.45],
      [0.12, -0.16, 0.36],
      [0.20, 0.01, 0.36]
    ]
  },
  {
    id: 'rpa',
    color: '#7c3aed',
    width: 8,
    points: [
      [0.10, -0.15, 0.37],
      [-0.04, -0.09, 0.37],
      [-0.22, -0.05, 0.38]
    ]
  }
];
