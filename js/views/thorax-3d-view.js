// 立体纵向视图：真实 16 角度 3D 胸廓体渲染旋转 + 真实冠状面 MPR / 气道 MinIP + 真实矢状面 MPR + 3D 圆柱高光支气管树
import {
  BRONCHIAL_TREE_3D,
  VESSEL_PATHS_3D
} from '../engine/ct-volume.js';
import { STRUCTURE_BY_ID } from '../data/anatomy-data.js';
import { IASLC_NODES } from '../data/iaslc-nodes.js';

export class Thorax3DView {
  constructor(canvas3d, canvasCoronal, callbacks) {
    this.canvas3d = canvas3d;
    this.ctx3d = canvas3d.getContext('2d');
    this.canvasCoronal = canvasCoronal;
    this.ctxCoronal = canvasCoronal.getContext('2d');
    this.callbacks = callbacks;

    this.mode = '3d'; // '3d' | 'coronal' | 'minip' | 'sagittal'
    this.regionId = 'chest';
    this.airwayOnly = false;
    this.yaw = 0;
    this.pitch = 0.08;
    this.zoom = 1.0;

    this.state = {
      slice: 38,
      selectedId: null,
      selectedIaslcId: null,
      hoveredId: null,
      showIaslc: false,
      vbTip: null
    };

    // 真实 CT 纵向重建与 16 角度 3D 体渲染图集
    this.realAssets = {
      coronalLung: null,
      coronalMinip: null,
      sagittalLung: null,
      turntable: new Array(16).fill(null)
    };
    this.regionMprCache = {};
    this._loadRealLongitudinalAssets();

    this.projectedNodes = [];
    this.isDragging = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;

    this._bindEvents();
    this._bindResize();
  }

  _loadImage(url, onLoad) {
    const img = new Image();
    img.onload = () => {
      onLoad(img);
      this.render();
    };
    img.src = url;
  }

  _loadRealLongitudinalAssets() {
    const base = './datasets/real-chest-ct';
    this._loadImage(`${base}/mpr/coronal_lung.png`, (img) => (this.realAssets.coronalLung = img));
    this._loadImage(`${base}/mpr/coronal_minip.png`, (img) => (this.realAssets.coronalMinip = img));
    this._loadImage(`${base}/mpr/sagittal_lung.png`, (img) => (this.realAssets.sagittalLung = img));
    for (let i = 0; i < 16; i++) {
      const pad = String(i).padStart(2, '0');
      this._loadImage(`${base}/turntable/angle_${pad}.png`, (img) => {
        this.realAssets.turntable[i] = img;
      });
    }
  }

  setRegion(regionId, datasetBase) {
    this.regionId = regionId;
    if (regionId !== 'chest' && datasetBase) {
      if (!this.regionMprCache[regionId]) {
        const rec = { coronal: null, sagittal: null };
        this.regionMprCache[regionId] = rec;
        this._loadImage(`${datasetBase}mpr/coronal.png`, (img) => (rec.coronal = img));
        this._loadImage(`${datasetBase}mpr/sagittal.png`, (img) => (rec.sagittal = img));
      }
      if (this.mode === '3d' || this.mode === 'minip') {
        this.setMode('coronal');
        return;
      }
    }
    this.render();
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === '3d') {
      this.canvas3d.classList.remove('hidden');
      this.canvasCoronal.classList.add('hidden');
    } else {
      this.canvas3d.classList.add('hidden');
      this.canvasCoronal.classList.remove('hidden');
    }
    this.render();
  }

  setCameraPreset(preset) {
    this.airwayOnly = preset === 'airway';
    if (preset === 'front') {
      this.yaw = 0;
      this.pitch = 0.06;
    } else if (preset === 'right') {
      this.yaw = -Math.PI / 2;
      this.pitch = 0.06;
    } else if (preset === 'back') {
      this.yaw = Math.PI;
      this.pitch = 0.06;
    } else if (preset === 'airway') {
      this.yaw = -0.15;
      this.pitch = 0.1;
      this.zoom = 1.15;
    }
    this.render();
  }

  update(nextState) {
    Object.assign(this.state, nextState);
    this.render();
  }

  _bindResize() {
    const resize = () => {
      [this.canvas3d, this.canvasCoronal].forEach((c) => {
        const rect = c.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        c.width = Math.max(1, Math.floor(rect.width * dpr));
        c.height = Math.max(1, Math.floor(rect.height * dpr));
      });
      this.render();
    };
    window.addEventListener('resize', resize);
    setTimeout(resize, 0);
  }

  _bindEvents() {
    const onDown = (e) => {
      const pt = e.touches ? e.touches[0] : e;
      this.isDragging = true;
      this.dragMoved = false;
      this.lastX = pt.clientX;
      this.lastY = pt.clientY;
    };

    const onMove = (e) => {
      if (!this.isDragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - this.lastX;
      const dy = pt.clientY - this.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
      this.yaw += dx * 0.01;
      this.pitch = Math.max(-0.55, Math.min(0.55, this.pitch + dy * 0.006));
      this.lastX = pt.clientX;
      this.lastY = pt.clientY;
      this.render();
    };

    const onUp = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved && e.type === 'mouseup') {
        this._handle3dClick(e);
      }
    };

    this.canvas3d.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    this.canvas3d.addEventListener('touchstart', onDown, { passive: true });
    this.canvas3d.addEventListener(
      'touchmove',
      (e) => {
        onMove(e);
        e.preventDefault();
      },
      { passive: false }
    );
    this.canvas3d.addEventListener('touchend', () => {
      this.isDragging = false;
    });

    this.canvas3d.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom = Math.max(0.7, Math.min(1.75, this.zoom - e.deltaY * 0.001));
        this.render();
      },
      { passive: false }
    );

    // 真实冠状面 / MinIP / 矢状面直接拖拽定位线切层
    let scrubbingMpr = false;
    const scrubMpr = (clientY) => {
      const rect = this.canvasCoronal.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height) * 0.92;
      const top = rect.top + (rect.height - size) / 2;
      const t = (clientY - top) / size;
      const z = Math.max(0, Math.min(99, Math.round(t * 99)));
      this.callbacks.onSliceChange(z);
    };

    this.canvasCoronal.addEventListener('mousedown', (e) => {
      scrubbingMpr = true;
      scrubMpr(e.clientY);
    });
    window.addEventListener('mousemove', (e) => {
      if (scrubbingMpr) scrubMpr(e.clientY);
    });
    window.addEventListener('mouseup', () => {
      scrubbingMpr = false;
    });
    this.canvasCoronal.addEventListener(
      'touchstart',
      (e) => {
        scrubbingMpr = true;
        scrubMpr(e.touches[0].clientY);
      },
      { passive: true }
    );
    this.canvasCoronal.addEventListener(
      'touchmove',
      (e) => {
        if (scrubbingMpr) {
          scrubMpr(e.touches[0].clientY);
          e.preventDefault();
        }
      },
      { passive: false }
    );
    this.canvasCoronal.addEventListener('touchend', () => {
      scrubbingMpr = false;
    });
  }

  _handle3dClick(e) {
    const rect = this.canvas3d.getBoundingClientRect();
    const dpr = this.canvas3d.width / rect.width;
    const mx = (e.clientX - rect.left) * dpr;
    const my = (e.clientY - rect.top) * dpr;

    let best = null;
    let bestDist = 22 * dpr;
    for (const node of this.projectedNodes) {
      const d = Math.hypot(node.sx - mx, node.sy - my);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    if (best) {
      this.callbacks.onSelectStructure(best.id, { jumpSlice: true });
    }
  }

  _project(x, y, zNorm, w, h) {
    const px = x;
    const py = (zNorm - 0.5) * 1.48;
    const pz = y;

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const x1 = px * cosY - pz * sinY;
    const z1 = px * sinY + pz * cosY;

    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    const y2 = py * cosP - z1 * sinP;
    const z2 = py * sinP + z1 * cosP;

    const camDist = 3.2;
    const persp = camDist / (camDist + z2);
    const scale = Math.min(w, h) * 0.44 * this.zoom * persp;

    return {
      sx: w * 0.5 + x1 * scale,
      sy: h * 0.5 + y2 * scale,
      depth: z2,
      scale
    };
  }

  // 绘制带立体高光的 3D 圆柱管腔（替代平淡线条）
  _drawShadedTube(ctx, x1, y1, x2, y2, width, baseColor, highlightColor) {
    // 1. 阴影轮廓底色
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineCap = 'round';
    ctx.lineWidth = width * 1.18;
    ctx.strokeStyle = 'rgba(2, 6, 14, 0.72)';
    ctx.stroke();

    // 2. 管壁主色
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = width;
    ctx.strokeStyle = baseColor;
    ctx.stroke();

    // 3. 圆柱面镜面高光条
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * (width * 0.22);
    const ny = (dx / len) * (width * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1 + nx, y1 + ny);
    ctx.lineTo(x2 + nx, y2 + ny);
    ctx.lineWidth = Math.max(1.2, width * 0.28);
    ctx.strokeStyle = highlightColor;
    ctx.stroke();
  }

  render() {
    if (this.mode === '3d') {
      this._render3D();
    } else {
      this._renderRealMpr();
    }
  }

  _render3D() {
    const ctx = this.ctx3d;
    const w = this.canvas3d.width;
    const h = this.canvas3d.height;
    if (w < 2 || h < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.clearRect(0, 0, w, h);

    // 深邃放射学背景
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#0d192b');
    bg.addColorStop(1, '#04070f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const zSliceNorm = this.state.slice / 99;

    // 1. 真实 3D 胸廓体渲染底图（随 yaw 拖拽平滑交叉淡入 16 角度真实 CT 投影！）
    if (!this.airwayOnly) {
      const twoPi = Math.PI * 2;
      const normYaw = ((this.yaw % twoPi) + twoPi) % twoPi;
      const fIdx = (normYaw / twoPi) * 16;
      const idx0 = Math.floor(fIdx) % 16;
      const idx1 = (idx0 + 1) % 16;
      const frac = fIdx - Math.floor(fIdx);

      const img0 = this.realAssets.turntable[idx0];
      const img1 = this.realAssets.turntable[idx1];

      if (img0) {
        const box = Math.min(w, h) * 0.78 * this.zoom;
        const bx = (w - box) / 2;
        const by = (h - box) / 2;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.globalCompositeOperation = 'screen';
        ctx.filter = 'contrast(1.15) brightness(0.95)';
        ctx.globalAlpha = 0.72 * (1 - frac);
        ctx.drawImage(img0, bx, by, box, box);
        if (img1) {
          ctx.globalAlpha = 0.72 * frac;
          ctx.drawImage(img1, bx, by, box, box);
        }
        ctx.restore();
      }

      // 2. 立体着色大血管 (主动脉弓、上腔静脉、肺动脉)
      VESSEL_PATHS_3D.forEach((vp) => {
        const isSel =
          this.state.selectedId === vp.id ||
          (vp.id === 'aortic_arch' && ['asc_aorta', 'desc_aorta'].includes(this.state.selectedId)) ||
          (vp.id === 'mpa' && this.state.selectedId === 'lpa');
        const pts = vp.points.map((pt) => this._project(pt[0], pt[1], pt[2], w, h));
        for (let i = 0; i < pts.length - 1; i++) {
          this._drawShadedTube(
            ctx,
            pts[i].sx,
            pts[i].sy,
            pts[i + 1].sx,
            pts[i + 1].sy,
            (vp.width * 0.72 + (isSel ? 2.8 : 0)) * dpr,
            isSel ? '#facc15' : vp.color,
            'rgba(255,255,255,0.42)'
          );
        }
      });
    }

    // 3. 立体着色 3D 支气管树（带深度排序与圆柱面高光）
    const projectedBranches = BRONCHIAL_TREE_3D.map((br) => {
      const p1 = this._project(br.from[0], br.from[1], br.from[2], w, h);
      const p2 = this._project(br.to[0], br.to[1], br.to[2], w, h);
      return { br, p1, p2, depth: (p1.depth + p2.depth) / 2 };
    }).sort((a, b) => b.depth - a.depth);

    this.projectedNodes = [];

    for (const item of projectedBranches) {
      const { br, p1, p2 } = item;
      const st = STRUCTURE_BY_ID[br.id];
      const isSelected = this.state.selectedId === br.id;
      const isHovered = this.state.hoveredId === br.id;
      const tubeW = Math.max(2.6, br.r * 165 * this.zoom) * dpr;
      const baseColor = isSelected
        ? '#f59e0b'
        : isHovered
          ? '#22d3ee'
          : st && st.category === 'segment'
            ? st.color
            : '#cbd5e1';

      this._drawShadedTube(ctx, p1.sx, p1.sy, p2.sx, p2.sy, tubeW, baseColor, 'rgba(255,255,255,0.48)');

      if (st && st.category === 'segment') {
        const nodeR = (isSelected ? 7.2 : isHovered ? 5.8 : 4.0) * dpr;
        const grad = ctx.createRadialGradient(p2.sx - nodeR * 0.3, p2.sy - nodeR * 0.3, nodeR * 0.1, p2.sx, p2.sy, nodeR);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, isSelected ? '#fbbf24' : st.color);
        grad.addColorStop(1, '#0f172a');

        ctx.beginPath();
        ctx.arc(p2.sx, p2.sy, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        this.projectedNodes.push({ id: br.id, sx: p2.sx, sy: p2.sy, label: br.label });

        if (isSelected || isHovered || this.airwayOnly) {
          ctx.font = `${isSelected ? '700' : '600'} ${(isSelected ? 11.5 : 9.5) * dpr}px -apple-system, sans-serif`;
          ctx.fillStyle = isSelected ? '#fef08a' : '#f1f5f9';
          ctx.textAlign = 'center';
          ctx.fillText(br.label, p2.sx, p2.sy - nodeR - 4 * dpr);
        }
      }
    }

    // 4. IASLC 1–14 3D 淋巴结球体
    if (this.state.showIaslc) {
      IASLC_NODES.forEach((n) => {
        const p = this._project(n.x, n.y, n.typicalZ / 99, w, h);
        const isSel = this.state.selectedIaslcId === n.id;
        const r = (isSel ? 7.5 : 4.8) * dpr;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#fef08a' : n.color;
        ctx.fill();
        ctx.strokeStyle = '#090e1a';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();

        if (isSel || Math.abs(n.typicalZ - this.state.slice) <= 7) {
          ctx.font = `700 ${9.5 * dpr}px -apple-system, sans-serif`;
          ctx.fillStyle = isSel ? '#fef08a' : '#f8fafc';
          ctx.textAlign = 'center';
          ctx.fillText(n.station, p.sx, p.sy - r - 3 * dpr);
        }
      });
    }

    // 5. V2 虚拟支气管镜 3D 镜尖光点
    if (this.state.vbTip) {
      const tip = this.state.vbTip;
      const tp = this._project(tip.x, tip.y, tip.zNorm, w, h);
      ctx.beginPath();
      ctx.arc(tp.sx, tp.sy, 11 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.30)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tp.sx, tp.sy, 5.2 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();
    }

    // 6. 实时同步的 3D 横切面平面
    const corners = [
      this._project(-0.92, -0.72, zSliceNorm, w, h),
      this._project(0.92, -0.72, zSliceNorm, w, h),
      this._project(0.92, 0.72, zSliceNorm, w, h),
      this._project(-0.92, 0.72, zSliceNorm, w, h)
    ];

    ctx.beginPath();
    ctx.moveTo(corners[0].sx, corners[0].sy);
    for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].sx, corners[i].sy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.88)';
    ctx.lineWidth = 1.8 * dpr;
    ctx.setLineDash([6 * dpr, 4 * dpr]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 真实冠状面 MPR / 气道 MinIP / 真实矢状面 MPR 渲染
  _renderRealMpr() {
    const ctx = this.ctxCoronal;
    const w = this.canvasCoronal.width;
    const h = this.canvasCoronal.height;
    if (w < 2 || h < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.fillStyle = '#04070d';
    ctx.fillRect(0, 0, w, h);

    let img = null;
    if (this.regionId !== 'chest') {
      const rec = this.regionMprCache[this.regionId];
      img = rec ? (this.mode === 'sagittal' ? rec.sagittal : rec.coronal) : null;
    } else {
      img =
        this.mode === 'minip'
          ? this.realAssets.coronalMinip
          : this.mode === 'sagittal'
            ? this.realAssets.sagittalLung
            : this.realAssets.coronalLung;
    }

    const size = Math.min(w, h) * 0.92;
    const dx = (w - size) / 2;
    const dy = (h - size) / 2;

    if (img) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, dx, dy, size, size);
    }

    // 当前 CT 切面水平定位线（与真实 MPR 严格一一对应）
    const lineY = dy + (this.state.slice / 99) * size;
    ctx.beginPath();
    ctx.moveTo(dx, lineY);
    ctx.lineTo(dx + size, lineY);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2 * dpr;
    ctx.stroke();

    // 拖拽把手
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(dx + 6 * dpr, lineY, 5 * dpr, 0, Math.PI * 2);
    ctx.arc(dx + size - 6 * dpr, lineY, 5 * dpr, 0, Math.PI * 2);
    ctx.fill();

    // 方位标识
    ctx.font = `700 ${11 * dpr}px -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    if (this.mode === 'sagittal') {
      ctx.textAlign = 'left';
      ctx.fillText('A (前)', dx + 8 * dpr, dy + size * 0.5);
      ctx.textAlign = 'right';
      ctx.fillText('P (后)', dx + size - 8 * dpr, dy + size * 0.5);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('R (右)', dx + 8 * dpr, dy + size * 0.5);
      ctx.textAlign = 'right';
      ctx.fillText('L (左)', dx + size - 8 * dpr, dy + size * 0.5);
    }
  }
}
