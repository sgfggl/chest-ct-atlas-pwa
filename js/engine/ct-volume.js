// 3D 参数化胸部 CT 体数据与像素级 Labelmap 引擎
// 放射学标准方向：nx < 0 = 患者右侧 (屏幕左)，nx > 0 = 患者左侧 (屏幕右)
// ny < 0 = 前胸壁 (屏幕上方)，ny > 0 = 后背/脊柱 (屏幕下方)
// z ∈ [0, 99]：0 = 胸廓入口，99 = 膈顶下缘

import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from '../data/anatomy-data.js';

// 为每个解剖结构分配 1..N 的唯一整数 ID，用于 Labelmap 像素编码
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

// 肺部轮廓参数（随层面 z 平滑变化）
export function getLungBounds(z) {
  const zn = z / 99;
  if (zn < 0.06 || zn > 0.97) return null;

  // 胸廓宽度随高度扩张，中下胸最宽
  const apexFactor = Math.sin(clamp((zn - 0.05) / 0.35, 0, 1) * (Math.PI / 2));
  const baseTaper = zn > 0.85 ? 1 - ((zn - 0.85) / 0.16) * 0.18 : 1;
  const scale = apexFactor * baseTaper;

  // 心脏压迹 (z > 52 时左肺前内侧凹陷)
  const heartNotch = zn > 0.52 ? Math.sin(clamp((zn - 0.52) / 0.38, 0, 1) * Math.PI) * 0.22 : 0;

  return {
    right: {
      cx: -0.37 * (0.65 + 0.35 * scale),
      cy: 0.04,
      rx: 0.33 * scale,
      ry: 0.44 * scale
    },
    left: {
      cx: 0.37 * (0.65 + 0.35 * scale) + heartNotch * 0.35,
      cy: 0.06 + heartNotch * 0.15,
      rx: Math.max(0.08, 0.32 * scale - heartNotch * 0.35),
      ry: 0.43 * scale
    },
    // 斜裂在当前层面 z 对应的前后位置 ny (前负后正)
    // 斜裂自后上 (z=36, ny=0.45) 斜向前下 (z=90, ny=-0.38)
    obliqueFissureY: lerp(0.42, -0.38, (z - 34) / 56)
  };
}

// 根据 (nx, ny, z) 判断肺内点属于哪一个具体肺段 ID
export function classifyLungSegment(side, nx, ny, z, bounds) {
  const fY = bounds.obliqueFissureY;

  if (side === 'right') {
    // 1. 斜裂后方 -> 右肺下叶 (RLL: S6, S7, S8, S9, S10)
    if (z >= 44 && ny > fY) {
      if (z < 68) {
        return 'r_s6'; // 右肺下叶背段
      }
      // 基底段 (z >= 68): 按内/前/外/后分区
      const relX = (nx - bounds.right.cx) / bounds.right.rx; // -1 外侧, +1 内侧
      const relY = (ny - bounds.right.cy) / bounds.right.ry; // -1 前, +1 后
      if (relX > 0.35 && relY < 0.35) return 'r_s7'; // 内基底段
      if (relY < 0.08) return 'r_s8'; // 前基底段
      if (relX < -0.18 && relY < 0.52) return 'r_s9'; // 外基底段
      return 'r_s10'; // 后基底段
    }

    // 2. 斜裂前方 & 水平裂下方 (z >= 52) -> 右肺中叶 (RML: S4 外, S5 内)
    if (z >= 52) {
      const relX = (nx - bounds.right.cx) / bounds.right.rx;
      return relX < 0.05 ? 'r_s4' : 'r_s5';
    }

    // 3. 右肺上叶 (RUL: S1 尖, S2 后, S3 前)
    if (z < 24) return 'r_s1';
    if (z < 30 && ny > -0.15 && ny < 0.15) return 'r_s1';
    return ny < 0.03 ? 'r_s3' : 'r_s2';
  } else {
    // 左肺 (side === 'left')
    // 1. 左斜裂后方 -> 左肺下叶 (LLL: S6, S7+8, S9, S10)
    if (z >= 44 && ny > fY) {
      if (z < 68) {
        return 'l_s6'; // 左肺下叶背段
      }
      const relX = (nx - bounds.left.cx) / bounds.left.rx; // -1 内侧, +1 外侧
      const relY = (ny - bounds.left.cy) / bounds.left.ry;
      if (relY < 0.12 && relX < 0.35) return 'l_s7_8'; // 前内基底段
      if (relX > 0.18 && relY < 0.52) return 'l_s9'; // 外基底段
      return 'l_s10'; // 后基底段
    }

    // 2. 左斜裂前方 -> 左肺上叶 (LUL: S1+2 尖后, S3 前, S4 上舌, S5 下舌)
    if (z >= 66) return 'l_s5'; // 下舌段
    if (z >= 52) return 'l_s4'; // 上舌段
    if (z < 24) return 'l_s1_2';
    return ny < -0.02 ? 'l_s3' : 'l_s1_2';
  }
}

// 获取当前层面 z 所有纵隔/血管/气道/骨性结构的 2D 椭圆/几何描述
export function getSliceStructures(z) {
  const items = [];

  // 胸椎 (后正中)
  items.push({
    id: 'vertebra',
    type: 'ellipse',
    x: 0,
    y: 0.54,
    rx: 0.12,
    ry: 0.11,
    rot: 0,
    hu: 750
  });

  // 胸骨 (前正中)
  if (z >= 10 && z <= 78) {
    items.push({
      id: 'sternum',
      type: 'ellipse',
      x: 0,
      y: -0.58,
      rx: 0.085,
      ry: 0.032,
      rot: 0,
      hu: 680
    });
  }

  // 心脏四腔 (z = 50..88)
  if (z >= 50 && z <= 72) {
    const t = Math.sin(clamp((z - 50) / 22, 0, 1) * Math.PI);
    items.push({
      id: 'left_atrium',
      type: 'ellipse',
      x: 0.05,
      y: 0.12,
      rx: 0.17 * (0.55 + 0.45 * t),
      ry: 0.11 * (0.55 + 0.45 * t),
      rot: 0,
      hu: 55
    });
  }
  if (z >= 54 && z <= 82) {
    const t = Math.sin(clamp((z - 54) / 28, 0, 1) * Math.PI);
    items.push({
      id: 'right_atrium',
      type: 'ellipse',
      x: -0.14,
      y: -0.05,
      rx: 0.12 * (0.55 + 0.45 * t),
      ry: 0.15 * (0.55 + 0.45 * t),
      rot: -0.2,
      hu: 50
    });
  }
  if (z >= 56 && z <= 86) {
    const t = Math.sin(clamp((z - 56) / 30, 0, 1) * Math.PI);
    items.push({
      id: 'right_ventricle',
      type: 'ellipse',
      x: 0.03,
      y: -0.24,
      rx: 0.17 * (0.55 + 0.45 * t),
      ry: 0.13 * (0.55 + 0.45 * t),
      rot: -0.25,
      hu: 52
    });
  }
  if (z >= 58 && z <= 88) {
    const t = Math.sin(clamp((z - 58) / 30, 0, 1) * Math.PI);
    items.push({
      id: 'left_ventricle',
      type: 'ellipse',
      x: 0.21,
      y: -0.04,
      rx: 0.15 * (0.55 + 0.45 * t),
      ry: 0.17 * (0.55 + 0.45 * t),
      rot: 0.35,
      hu: 62
    });
  }

  // 主动脉弓上三大分支 (z = 6..20)
  if (z >= 6 && z <= 20) {
    items.push({ id: 'brachiocephalic', type: 'ellipse', x: -0.08, y: -0.18, rx: 0.048, ry: 0.048, rot: 0, hu: 95 });
    items.push({ id: 'lcca', type: 'ellipse', x: 0.05, y: -0.16, rx: 0.038, ry: 0.038, rot: 0, hu: 95 });
    items.push({ id: 'lsa', type: 'ellipse', x: 0.13, y: -0.04, rx: 0.042, ry: 0.042, rot: 0, hu: 95 });
  }

  // 主动脉弓 (z = 18..30): 典型斜行腊肠状
  if (z >= 18 && z <= 30) {
    const t = Math.sin(clamp((z - 18) / 12, 0, 1) * Math.PI);
    items.push({
      id: 'aortic_arch',
      type: 'ellipse',
      x: 0.06,
      y: -0.06,
      rx: 0.075,
      ry: 0.19 * (0.55 + 0.45 * t),
      rot: -0.35,
      hu: 105
    });
  }

  // 升主动脉 (z = 30..58)
  if (z >= 30 && z <= 58) {
    items.push({
      id: 'asc_aorta',
      type: 'ellipse',
      x: -0.03,
      y: -0.16,
      rx: 0.085,
      ry: 0.085,
      rot: 0,
      hu: 105
    });
  }

  // 降主动脉 (z = 30..96)
  if (z >= 30 && z <= 96) {
    const shiftX = lerp(0.14, 0.05, (z - 30) / 66);
    const shiftY = lerp(0.24, 0.34, (z - 30) / 66);
    items.push({
      id: 'desc_aorta',
      type: 'ellipse',
      x: shiftX,
      y: shiftY,
      rx: 0.072,
      ry: 0.072,
      rot: 0,
      hu: 102
    });
  }

  // 上腔静脉 SVC (z = 14..52)
  if (z >= 14 && z <= 52) {
    items.push({
      id: 'svc',
      type: 'ellipse',
      x: -0.15,
      y: -0.10,
      rx: 0.065,
      ry: 0.072,
      rot: 0.1,
      hu: 88
    });
  }

  // 奇静脉 / 奇静脉弓 (z = 30..88)
  if (z >= 32 && z <= 36) {
    // 奇静脉弓向前汇入 SVC
    items.push({
      id: 'azygos',
      type: 'ellipse',
      x: -0.13,
      y: 0.08,
      rx: 0.032,
      ry: 0.14,
      rot: 0.1,
      hu: 82
    });
  } else if (z > 36 && z <= 88) {
    items.push({
      id: 'azygos',
      type: 'ellipse',
      x: -0.08,
      y: 0.34,
      rx: 0.032,
      ry: 0.032,
      rot: 0,
      hu: 80
    });
  }

  // 肺动脉干 & 左右肺动脉
  if (z >= 38 && z <= 54) {
    items.push({
      id: 'mpa',
      type: 'ellipse',
      x: 0.10,
      y: -0.22,
      rx: 0.082,
      ry: 0.085,
      rot: -0.2,
      hu: 92
    });
  }
  if (z >= 40 && z <= 52) {
    items.push({
      id: 'rpa',
      type: 'ellipse',
      x: -0.10,
      y: -0.04,
      rx: 0.14,
      ry: 0.052,
      rot: 0.12,
      hu: 90
    });
  }
  if (z >= 36 && z <= 48) {
    items.push({
      id: 'lpa',
      type: 'ellipse',
      x: 0.20,
      y: -0.04,
      rx: 0.09,
      ry: 0.055,
      rot: 0.45,
      hu: 90
    });
  }

  // 食管 (位于气管/左心房后方)
  if (z >= 4 && z <= 96) {
    items.push({
      id: 'esophagus',
      type: 'ellipse',
      x: 0.03,
      y: 0.25,
      rx: 0.042,
      ry: 0.026,
      rot: 0,
      hu: 42
    });
  }

  // 气管与各级主支气管 (含气低密度)
  if (z >= 2 && z < 36) {
    items.push({
      id: 'trachea',
      type: 'ellipse',
      x: 0.0,
      y: 0.06,
      rx: 0.058,
      ry: 0.054,
      rot: 0,
      hu: -960,
      isAirway: true
    });
  } else if (z >= 36 && z <= 40) {
    items.push({
      id: 'carina',
      type: 'ellipse',
      x: 0.0,
      y: 0.07,
      rx: 0.095,
      ry: 0.052,
      rot: 0,
      hu: -960,
      isAirway: true
    });
  } else {
    if (z >= 41 && z <= 45) {
      const t = (z - 40) / 5;
      items.push({
        id: 'rmb',
        type: 'ellipse',
        x: lerp(-0.07, -0.16, t),
        y: 0.08,
        rx: 0.052,
        ry: 0.046,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
    if (z > 45 && z <= 56) {
      const t = (z - 45) / 11;
      items.push({
        id: 'bi',
        type: 'ellipse',
        x: lerp(-0.17, -0.22, t),
        y: lerp(0.08, 0.11, t),
        rx: 0.044,
        ry: 0.040,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
    if (z >= 41 && z <= 52) {
      const t = (z - 40) / 12;
      items.push({
        id: 'lmb',
        type: 'ellipse',
        x: lerp(0.08, 0.24, t),
        y: lerp(0.08, 0.11, t),
        rx: 0.046,
        ry: 0.042,
        rot: 0,
        hu: -960,
        isAirway: true
      });
    }
  }

  return items;
}

// HU 值映射到 0..255 灰度
function huToGray(hu, windowMode) {
  const wl = windowMode === 'lung' ? -600 : 40;
  const ww = windowMode === 'lung' ? 1500 : 350;
  const low = wl - ww / 2;
  const high = wl + ww / 2;
  return Math.round(clamp((hu - low) / (high - low), 0, 1) * 255);
}

// 渲染指定层面 z 的 CT 图像与像素级 Labelmap（默认 384x384，兼顾清晰度与 60fps 滑动流畅度）
export function renderAxialSlice(z, windowMode, options = {}) {
  const size = options.size || 384;
  const showOverlay = options.showOverlay ?? true;
  const selectedId = options.selectedId || null;
  const hoveredId = options.hoveredId || null;

  const imgCanvas = document.createElement('canvas');
  imgCanvas.width = size;
  imgCanvas.height = size;
  const ctx = imgCanvas.getContext('2d');

  // 纯透明彩色分区掩码图层（用于叠加在真实 CT 上，彻底避免合成胸壁灰影干扰）
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = size;
  overlayCanvas.height = size;
  const oCtx = overlayCanvas.getContext('2d');
  const overlayImgData = oCtx.createImageData(size, size);
  const oData = overlayImgData.data;

  // Labelmap 缓冲区：Uint8Array(size * size)，存 STRUCTURE index (0 = 背景/胸壁)
  const labelMap = new Uint8Array(size * size);
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  const bounds = getLungBounds(z);
  const structures = getSliceStructures(z);

  // 预解析颜色
  const colorTable = [null];
  ANATOMY_STRUCTURES.forEach((s, idx) => {
    const hex = s.color.replace('#', '');
    colorTable[idx + 1] = [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16)
    ];
  });

  const selectedIdx = selectedId ? ID_TO_INDEX[selectedId] : 0;
  const hoveredIdx = hoveredId ? ID_TO_INDEX[hoveredId] : 0;

  // 预计算各结构的旋转三角函数
  const preStructs = structures.map((st) => ({
    ...st,
    idx: ID_TO_INDEX[st.id] || 0,
    cos: Math.cos(-st.rot),
    sin: Math.sin(-st.rot)
  }));

  // 肋骨角度（每层按 z 微微偏移）
  const ribAngles = [-2.55, -1.95, -1.35, -0.75, 0.75, 1.35, 1.95, 2.55];

  for (let py = 0; py < size; py++) {
    const ny = (py / size) * 2 - 1;
    for (let px = 0; px < size; px++) {
      const nx = (px / size) * 2 - 1;
      const offset = py * size + px;
      const p4 = offset * 4;

      // 1. 胸廓外轮廓 (椭圆形人体断面)
      const bodyDist = (nx * nx) / (0.88 * 0.88) + ((ny - 0.02) * (ny - 0.02)) / (0.68 * 0.68);
      if (bodyDist > 1.0) {
        data[p4] = 4;
        data[p4 + 1] = 7;
        data[p4 + 2] = 13;
        data[p4 + 3] = 255;
        continue;
      }

      // 默认胸壁软组织 / 脂肪
      let hu = bodyDist > 0.86 ? -95 : 35;
      let labelIdx = 0;

      // 胸廓肋骨高密度点
      if (bodyDist > 0.74 && bodyDist < 0.86) {
        const ang = Math.atan2(ny, nx);
        for (let r = 0; r < ribAngles.length; r++) {
          const diff = Math.abs(ang - ribAngles[r]);
          if (diff < 0.075) {
            hu = 620;
            break;
          }
        }
      }

      // 2. 肺实质判定
      let inLung = false;
      if (bounds) {
        const rdx = (nx - bounds.right.cx) / bounds.right.rx;
        const rdy = (ny - bounds.right.cy) / bounds.right.ry;
        const rDist = rdx * rdx + rdy * rdy;

        const ldx = (nx - bounds.left.cx) / bounds.left.rx;
        const ldy = (ny - bounds.left.cy) / bounds.left.ry;
        const lDist = ldx * ldx + ldy * ldy;

        // 避开正中纵隔区
        const inMediastinum = Math.abs(nx) < 0.14 && ny > -0.45 && ny < 0.48;

        if (!inMediastinum && rDist < 1.0) {
          inLung = true;
          const segId = classifyLungSegment('right', nx, ny, z, bounds);
          labelIdx = ID_TO_INDEX[segId] || 0;
          // 肺实质基础 HU (-820) + 细微肺纹理/小血管纹理 + 斜裂细线
          const tex = Math.sin(nx * 46 + z * 0.6) * Math.cos(ny * 46 - z * 0.4);
          hu = -830 + (tex > 0.78 ? 220 : tex * 38);
          if (z >= 40 && Math.abs(ny - bounds.obliqueFissureY) < 0.012) {
            hu = -420; // 右斜裂高密度细线
          }
        } else if (!inMediastinum && lDist < 1.0) {
          inLung = true;
          const segId = classifyLungSegment('left', nx, ny, z, bounds);
          labelIdx = ID_TO_INDEX[segId] || 0;
          const tex = Math.sin(nx * 46 - z * 0.5) * Math.cos(ny * 46 + z * 0.5);
          hu = -830 + (tex > 0.78 ? 220 : tex * 38);
          if (z >= 40 && Math.abs(ny - bounds.obliqueFissureY) < 0.012) {
            hu = -420; // 左斜裂细线
          }
        }
      }

      // 3. 纵隔、大血管、心脏、气道覆盖 (优先级高于肺实质)
      for (let i = 0; i < preStructs.length; i++) {
        const st = preStructs[i];
        const dx = nx - st.x;
        const dy = ny - st.y;
        const rx = dx * st.cos - dy * st.sin;
        const ry = dx * st.sin + dy * st.cos;
        const d2 = (rx * rx) / (st.rx * st.rx) + (ry * ry) / (st.ry * st.ry);
        if (d2 <= 1.0) {
          labelIdx = st.idx;
          if (st.isAirway && d2 > 0.72) {
            hu = 20; // 支气管壁
          } else {
            hu = st.hu;
          }
          inLung = false;
        }
      }

      labelMap[offset] = labelIdx;

      // 4. 灰度映射 + 彩色分区/高亮叠加
      let gray = huToGray(hu, windowMode);
      let r = gray;
      let g = gray;
      let b = gray;

      if (labelIdx > 0) {
        const rgb = colorTable[labelIdx];
        if (labelIdx === selectedIdx) {
          // 选中结构：高亮青/琥珀混合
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
          // 仅给肺段与显著结构着淡色，避免骨性胸壁产生多余遮挡
          if (inLung || labelIdx <= 23) {
            oData[p4] = rgb[0];
            oData[p4 + 1] = rgb[1];
            oData[p4 + 2] = rgb[2];
            oData[p4 + 3] = inLung ? 64 : 52;
          }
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

  // 计算本层出现的所有结构的质心（用于标注文字显示）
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
    if (rec.n < 10) return;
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

// 3D 支气管树骨架数据（归一化坐标 x ∈ [-1,1], y ∈ [-1,1], z ∈ [0,1]）
// 与 CT 横切面坐标系完全一致
export const BRONCHIAL_TREE_3D = [
  // 主气道
  { id: 'trachea', from: [0, 0.06, 0.04], to: [0, 0.06, 0.37], r: 0.055, label: '气管' },
  { id: 'rmb', from: [0, 0.06, 0.37], to: [-0.15, 0.08, 0.44], r: 0.044, label: '右主支气管' },
  { id: 'bi', from: [-0.15, 0.08, 0.44], to: [-0.22, 0.11, 0.56], r: 0.036, label: '中间段支气管' },
  { id: 'lmb', from: [0, 0.06, 0.37], to: [0.24, 0.10, 0.51], r: 0.040, label: '左主支气管' },

  // 右肺上叶 (RUL)
  { id: 'r_s1', from: [-0.15, 0.08, 0.44], to: [-0.30, 0.02, 0.21], r: 0.022, label: 'RB1 (S1)' },
  { id: 'r_s2', from: [-0.15, 0.08, 0.44], to: [-0.46, 0.25, 0.34], r: 0.022, label: 'RB2 (S2)' },
  { id: 'r_s3', from: [-0.15, 0.08, 0.44], to: [-0.42, -0.22, 0.38], r: 0.022, label: 'RB3 (S3)' },

  // 右肺中叶 (RML)
  { id: 'r_s4', from: [-0.22, 0.11, 0.56], to: [-0.52, -0.18, 0.64], r: 0.020, label: 'RB4 (S4)' },
  { id: 'r_s5', from: [-0.22, 0.11, 0.56], to: [-0.32, -0.28, 0.70], r: 0.020, label: 'RB5 (S5)' },

  // 右肺下叶 (RLL)
  { id: 'r_s6', from: [-0.22, 0.11, 0.56], to: [-0.38, 0.36, 0.57], r: 0.022, label: 'RB6 (S6)' },
  { id: 'r_s7', from: [-0.22, 0.11, 0.56], to: [-0.22, 0.16, 0.80], r: 0.018, label: 'RB7 (S7)' },
  { id: 'r_s8', from: [-0.22, 0.11, 0.56], to: [-0.44, -0.02, 0.83], r: 0.020, label: 'RB8 (S8)' },
  { id: 'r_s9', from: [-0.22, 0.11, 0.56], to: [-0.55, 0.18, 0.85], r: 0.020, label: 'RB9 (S9)' },
  { id: 'r_s10', from: [-0.22, 0.11, 0.56], to: [-0.36, 0.38, 0.86], r: 0.022, label: 'RB10 (S10)' },

  // 左肺上叶 (LUL)
  { id: 'l_s1_2', from: [0.24, 0.10, 0.51], to: [0.38, 0.14, 0.25], r: 0.022, label: 'LB1+2' },
  { id: 'l_s3', from: [0.24, 0.10, 0.51], to: [0.44, -0.20, 0.39], r: 0.022, label: 'LB3 (S3)' },
  { id: 'l_s4', from: [0.24, 0.10, 0.51], to: [0.50, -0.16, 0.62], r: 0.020, label: 'LB4 (S4)' },
  { id: 'l_s5', from: [0.24, 0.10, 0.51], to: [0.42, -0.24, 0.76], r: 0.019, label: 'LB5 (S5)' },

  // 左肺下叶 (LLL)
  { id: 'l_s6', from: [0.24, 0.10, 0.51], to: [0.38, 0.36, 0.57], r: 0.022, label: 'LB6 (S6)' },
  { id: 'l_s7_8', from: [0.24, 0.10, 0.51], to: [0.34, 0.05, 0.82], r: 0.020, label: 'LB7+8' },
  { id: 'l_s9', from: [0.24, 0.10, 0.51], to: [0.54, 0.18, 0.85], r: 0.020, label: 'LB9 (S9)' },
  { id: 'l_s10', from: [0.24, 0.10, 0.51], to: [0.36, 0.38, 0.86], r: 0.022, label: 'LB10 (S10)' }
];

// 3D 大血管曲线骨架
export const VESSEL_PATHS_3D = [
  {
    id: 'aortic_arch',
    color: '#ef4444',
    width: 11,
    points: [
      [-0.03, -0.16, 0.52],
      [-0.02, -0.14, 0.36],
      [0.04, -0.06, 0.24],
      [0.12, 0.12, 0.27],
      [0.14, 0.24, 0.38],
      [0.10, 0.29, 0.65],
      [0.05, 0.34, 0.92]
    ]
  },
  {
    id: 'svc',
    color: '#3b82f6',
    width: 9,
    points: [
      [-0.15, -0.10, 0.14],
      [-0.15, -0.10, 0.35],
      [-0.14, -0.08, 0.54]
    ]
  },
  {
    id: 'mpa',
    color: '#8b5cf6',
    width: 9,
    points: [
      [0.05, -0.22, 0.54],
      [0.10, -0.20, 0.44],
      [0.24, -0.04, 0.42]
    ]
  },
  {
    id: 'rpa',
    color: '#7c3aed',
    width: 8,
    points: [
      [0.08, -0.16, 0.45],
      [-0.08, -0.05, 0.46],
      [-0.26, -0.02, 0.47]
    ]
  }
];
