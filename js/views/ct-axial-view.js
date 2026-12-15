// CT 横切面交互视图：支持内置标准图谱 + 真实匿名 CT 数据包、IASLC 1-14 淋巴结叠加、盲测隐藏标注与 V2 虚拟支气管镜十字定位
import { renderAxialSlice, INDEX_TO_ID } from '../engine/ct-volume.js';
import { STRUCTURE_BY_ID, CATEGORY_LABELS } from '../data/anatomy-data.js';
import { getIaslcNodesAtSlice } from '../data/iaslc-nodes.js';

export class CtAxialView {
  constructor(canvas, tooltipEl, realCtLoader, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.realCtLoader = realCtLoader;
    this.callbacks = callbacks;

    this.state = {
      regionId: 'chest',
      regionConfig: null,
      slice: 32,
      windowMode: 'lung',
      showOverlay: true,
      showLabels: true,
      showIaslc: false,
      blindMode: false,
      blindIaslc: false,
      useRealCt: false,
      selectedId: null,
      selectedIaslcId: null,
      hoveredId: null,
      vbTip: null // { x, y, zSlice, branchId }
    };

    this.lastRender = null;
    this.drawRect = { x: 0, y: 0, size: 1 };
    this.renderToken = 0;

    this._bindEvents();
    this._bindResize();
  }

  update(nextState) {
    Object.assign(this.state, nextState);
    this.render();
  }

  _bindResize() {
    const resize = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      this.render();
    };
    window.addEventListener('resize', resize);
    setTimeout(resize, 0);
  }

  _clientToNormalized(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / rect.width;
    const cx = (clientX - rect.left) * dpr;
    const cy = (clientY - rect.top) * dpr;
    const { x, y, size } = this.drawRect;
    const u = (cx - x) / size;
    const v = (cy - y) / size;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
    return { u, v, nx: u * 2 - 1, ny: v * 2 - 1 };
  }

  _hitTestIaslc(nx, ny) {
    if (!this.state.showIaslc) return null;
    const nodes = getIaslcNodesAtSlice(this.state.slice);
    for (const n of nodes) {
      const dx = (nx - n.x) / (n.rx * 1.25);
      const dy = (ny - n.y) / (n.ry * 1.25);
      if (dx * dx + dy * dy <= 1.0) return n;
    }
    return null;
  }

  _getActiveRegionStructures() {
    const cfg = this.state.regionConfig;
    if (!cfg) return [];
    const z = this.state.slice;
    const win = this.state.windowMode;
    return cfg.structures.filter(
      (s) => z >= s.zRange[0] && z <= s.zRange[1] && (s.win === 'both' || s.win === win)
    );
  }

  _lookupAtClientPoint(clientX, clientY) {
    const pt = this._clientToNormalized(clientX, clientY);
    if (!pt) return null;

    // 非胸部区域：直接基于该部位校准后的结构列表命中检测
    if (this.state.regionId !== 'chest' && this.state.regionConfig) {
      const structs = this._getActiveRegionStructures();
      for (let i = structs.length - 1; i >= 0; i--) {
        const s = structs[i];
        const dx = (pt.nx - s.x) / (s.rx * 1.15);
        const dy = (pt.ny - s.y) / (s.ry * 1.15);
        if (dx * dx + dy * dy <= 1.0) {
          return { kind: 'structure', id: s.id, structure: s };
        }
      }
      return null;
    }

    // 胸部区域优先检测 IASLC 淋巴结点击
    const ln = this._hitTestIaslc(pt.nx, pt.ny);
    if (ln) return { kind: 'iaslc', id: ln.id, node: ln };

    if (!this.lastRender) return null;
    const lx = Math.floor(pt.u * this.lastRender.size);
    const ly = Math.floor(pt.v * this.lastRender.size);
    const idx = this.lastRender.labelMap[ly * this.lastRender.size + lx];
    if (!idx) return null;
    const id = INDEX_TO_ID[idx];
    return id ? { kind: 'structure', id } : null;
  }

  _bindEvents() {
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 1 : -1;
        const next = Math.max(0, Math.min(99, this.state.slice + delta));
        if (next !== this.state.slice) {
          this.callbacks.onSliceChange(next);
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener('mousemove', (e) => {
      if (this.state.blindMode) {
        this.tooltipEl.classList.add('hidden');
        return;
      }
      const hit = this._lookupAtClientPoint(e.clientX, e.clientY);
      const hoverStructId = hit && hit.kind === 'structure' ? hit.id : null;
      if (hoverStructId !== this.state.hoveredId) {
        this.callbacks.onHoverStructure(hoverStructId);
      }
      this._updateTooltip(hit, e.clientX, e.clientY);
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.tooltipEl.classList.add('hidden');
      if (this.state.hoveredId) {
        this.callbacks.onHoverStructure(null);
      }
    });

    this.canvas.addEventListener('click', (e) => {
      const hit = this._lookupAtClientPoint(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.kind === 'iaslc') {
        this.callbacks.onSelectIaslc(hit.id, { fromClick: true });
      } else {
        this.callbacks.onSelectStructure(hit.id, { jumpSlice: false, fromClick: true });
      }
    });

    // Touch support
    let touchStartY = 0;
    let touchStartSlice = 0;
    let moved = false;

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchStartY = e.touches[0].clientY;
          touchStartSlice = this.state.slice;
          moved = false;
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length === 1) {
          const dy = e.touches[0].clientY - touchStartY;
          if (Math.abs(dy) > 10) {
            moved = true;
            const next = Math.max(0, Math.min(99, Math.round(touchStartSlice + dy / 5)));
            if (next !== this.state.slice) {
              this.callbacks.onSliceChange(next);
            }
            e.preventDefault();
          }
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener('touchend', (e) => {
      if (!moved && e.changedTouches.length === 1) {
        const t = e.changedTouches[0];
        const hit = this._lookupAtClientPoint(t.clientX, t.clientY);
        if (!hit) return;
        if (hit.kind === 'iaslc') {
          this.callbacks.onSelectIaslc(hit.id, { fromClick: true });
        } else {
          this.callbacks.onSelectStructure(hit.id, { jumpSlice: false, fromClick: true });
        }
        if (!this.state.blindMode) {
          this._updateTooltip(hit, t.clientX, t.clientY);
          setTimeout(() => this.tooltipEl.classList.add('hidden'), 1800);
        }
      }
    });
  }

  _updateTooltip(hit, clientX, clientY) {
    if (!hit) {
      this.tooltipEl.classList.add('hidden');
      return;
    }
    const wrapRect = this.canvas.parentElement.getBoundingClientRect();
    let left = clientX - wrapRect.left + 14;
    let top = clientY - wrapRect.top - 12;
    if (left + 220 > wrapRect.width) left = clientX - wrapRect.left - 220;
    if (top < 8) top = 8;

    this.tooltipEl.style.left = `${Math.max(8, left)}px`;
    this.tooltipEl.style.top = `${top}px`;

    if (hit.kind === 'iaslc') {
      const n = hit.node;
      this.tooltipEl.innerHTML = `
        <div class="ct-tooltip-title">${n.nameZh}</div>
        <div class="ct-tooltip-sub">IASLC ${n.station} · ${n.ebusAccessible ? 'EBUS-TBNA 可及' : 'EUS/外科评估'}</div>
      `;
    } else {
      const st = hit.structure || STRUCTURE_BY_ID[hit.id];
      if (!st) {
        this.tooltipEl.classList.add('hidden');
        return;
      }
      this.tooltipEl.innerHTML = `
        <div class="ct-tooltip-title">${st.nameZh}</div>
        <div class="ct-tooltip-sub">${st.code} · ${CATEGORY_LABELS[st.category] || ''}</div>
      `;
    }
    this.tooltipEl.classList.remove('hidden');
  }

  async render() {
    const token = ++this.renderToken;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w < 2 || h < 2) return;

    const effectiveOverlay = this.state.blindMode ? false : this.state.showOverlay;
    const effectiveLabels = this.state.blindMode ? false : this.state.showLabels;

    // ==================== 非胸部区域（头/颈/鼻咽喉/全腹）真实 CT 渲染路径 ====================
    if (this.state.regionId !== 'chest' && this.state.regionConfig) {
      let realImg = null;
      if (this.realCtLoader && this.realCtLoader.isLoaded()) {
        try {
          realImg = await this.realCtLoader.getSliceImage(this.state.slice, this.state.windowMode);
        } catch {
          realImg = null;
        }
      }
      if (token !== this.renderToken) return;

      ctx.fillStyle = '#04070d';
      ctx.fillRect(0, 0, w, h);

      const pad = Math.min(w, h) * 0.04;
      const drawSize = Math.min(w, h) - pad * 2;
      const dx = (w - drawSize) / 2;
      const dy = (h - drawSize) / 2;
      this.drawRect = { x: dx, y: dy, size: drawSize };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (realImg) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(realImg, dx, dy, drawSize, drawSize);
      }

      const activeStructs = this._getActiveRegionStructures();

      // 半透明结构分区着淡色（无任何多余底影）
      activeStructs.forEach((s) => {
        const isSel = !this.state.blindMode && this.state.selectedId === s.id;
        const isHov = !this.state.blindMode && this.state.hoveredId === s.id;
        if (!effectiveOverlay && !isSel && !isHov) return;
        const sx = dx + ((s.x + 1) / 2) * drawSize;
        const sy = dy + ((s.y + 1) / 2) * drawSize;
        const rx = (s.rx / 2) * drawSize;
        const ry = (s.ry / 2) * drawSize;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? `${s.color}66` : isHov ? `${s.color}4d` : `${s.color}2e`;
        ctx.fill();
        if (isSel || isHov) {
          ctx.strokeStyle = isSel ? '#fef08a' : s.color;
          ctx.lineWidth = (isSel ? 2.0 : 1.3) * dpr;
          ctx.stroke();
        }
        ctx.restore();
      });

      // 放射学图谱级「精确靶点 + 引出线 + 外缘防重叠标签」
      if (effectiveLabels && activeStructs.length > 0) {
        const centroids = activeStructs.map((s) => ({
          ...s,
          x: ((s.x + 1) / 2) * 360,
          y: ((s.y + 1) / 2) * 360
        }));
        this._drawLeaderCallouts(ctx, centroids, dx, dy, drawSize, 360, w, h, dpr);
      }
      return;
    }

    const realLungMask64 =
      this.state.useRealCt && this.realCtLoader ? this.realCtLoader.getRealLungMask(this.state.slice) : null;

    const rendered = renderAxialSlice(this.state.slice, this.state.windowMode, {
      size: 360,
      showOverlay: effectiveOverlay,
      selectedId: this.state.blindMode ? null : this.state.selectedId,
      hoveredId: this.state.blindMode ? null : this.state.hoveredId,
      realLungMask64
    });
    this.lastRender = rendered;

    let realImg = null;
    if (this.state.useRealCt && this.realCtLoader && this.realCtLoader.isLoaded()) {
      try {
        realImg = await this.realCtLoader.getSliceImage(this.state.slice, this.state.windowMode);
        const realLbl = await this.realCtLoader.getSliceLabelMap(this.state.slice);
        if (realLbl && realLbl.width === realLbl.height) {
          this.lastRender = { ...rendered, labelMap: realLbl.labelMap, size: realLbl.width };
        }
      } catch {
        realImg = null;
      }
    }
    if (token !== this.renderToken) return;

    ctx.fillStyle = '#04070d';
    ctx.fillRect(0, 0, w, h);

    const pad = Math.min(w, h) * 0.04;
    const drawSize = Math.min(w, h) - pad * 2;
    const dx = (w - drawSize) / 2;
    const dy = (h - drawSize) / 2;
    this.drawRect = { x: dx, y: dy, size: drawSize };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.imageSmoothingEnabled = true;
    if (realImg) {
      ctx.drawImage(realImg, dx, dy, drawSize, drawSize);
      // 仅叠加纯透明彩色分区层（无胸壁灰影），完整保留真实 CT 清晰度
      if (
        rendered.overlayCanvas &&
        (effectiveOverlay || (!this.state.blindMode && (this.state.selectedId || this.state.hoveredId)))
      ) {
        ctx.drawImage(rendered.overlayCanvas, dx, dy, drawSize, drawSize);
      }
    } else {
      ctx.drawImage(rendered.canvas, dx, dy, drawSize, drawSize);
    }

    // 1. IASLC 1–14 纵隔淋巴结分区叠加
    if (this.state.showIaslc) {
      const nodes = getIaslcNodesAtSlice(this.state.slice);
      nodes.forEach((n) => {
        const sx = dx + ((n.x + 1) / 2) * drawSize;
        const sy = dy + ((n.y + 1) / 2) * drawSize;
        const rx = (n.rx / 2) * drawSize;
        const ry = (n.ry / 2) * drawSize;
        const isSel = !this.state.blindIaslc && this.state.selectedIaslcId === n.id;

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? 'rgba(251, 191, 36, 0.45)' : `${n.color}40`;
        ctx.fill();
        ctx.strokeStyle = isSel ? '#fef08a' : n.color;
        ctx.lineWidth = (isSel ? 2.4 : 1.6) * dpr;
        ctx.setLineDash(n.ebusAccessible ? [] : [4 * dpr, 3 * dpr]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = `700 ${10 * dpr}px -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(this.state.blindIaslc ? '?' : n.station, sx, sy);
        ctx.restore();
      });
    }

    // 2. 放射学图谱级「靶点 + 引出线 + 外缘防重叠标签」标注系统
    if (effectiveLabels && rendered.centroids.length > 0) {
      this._drawLeaderCallouts(ctx, rendered.centroids, dx, dy, drawSize, rendered.size, w, h, dpr);
    }

    // 3. V2 虚拟支气管镜镜尖实时十字定位光标
    if (this.state.vbTip) {
      const tip = this.state.vbTip;
      const tx = dx + ((tip.x + 1) / 2) * drawSize;
      const ty = dy + ((tip.y + 1) / 2) * drawSize;

      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(tx - 16 * dpr, ty);
      ctx.lineTo(tx - 5 * dpr, ty);
      ctx.moveTo(tx + 5 * dpr, ty);
      ctx.lineTo(tx + 16 * dpr, ty);
      ctx.moveTo(tx, ty - 16 * dpr);
      ctx.lineTo(tx, ty - 5 * dpr);
      ctx.moveTo(tx, ty + 5 * dpr);
      ctx.lineTo(tx, ty + 16 * dpr);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, ty, 7 * dpr, 0, Math.PI * 2);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, ty, 2.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.restore();
    }
  }

  // 绘制专业放射学「精确靶点 + 引出线 + 左右外缘防重叠标签」
  _drawLeaderCallouts(ctx, centroids, dx, dy, drawSize, renderSize, canvasW, canvasH, dpr) {
    const scale = drawSize / renderSize;
    const midX = dx + drawSize * 0.5;

    // 拆分为左右两列并按纵坐标自上而下排列
    const leftItems = [];
    const rightItems = [];

    centroids.forEach((c) => {
      const tx = dx + c.x * scale;
      const ty = dy + c.y * scale;
      const label =
        c.category === 'segment'
          ? `${c.code.split(' ')[0]} ${c.nameZh.replace(/.*叶/, '').replace(/ \(.*\)/, '')}`
          : c.nameZh.replace(/ \(.*\)/, '');
      const item = { ...c, tx, ty, label, isSel: c.id === this.state.selectedId };
      if (tx < midX) leftItems.push(item);
      else rightItems.push(item);
    });

    const layoutColumn = (items, side) => {
      items.sort((a, b) => a.ty - b.ty);
      const minGap = 21 * dpr;
      const topLimit = Math.max(38 * dpr, dy + 10 * dpr);
      const bottomLimit = Math.min(canvasH - 24 * dpr, dy + drawSize - 10 * dpr);

      // 自上而下防重叠推挤
      let prevY = topLimit - minGap;
      items.forEach((it) => {
        it.ly = Math.max(it.ty, prevY + minGap);
        prevY = it.ly;
      });
      // 若底部超出，自下而上回调
      if (items.length > 0 && items[items.length - 1].ly > bottomLimit) {
        let nextY = bottomLimit + minGap;
        for (let i = items.length - 1; i >= 0; i--) {
          items[i].ly = Math.min(items[i].ly, nextY - minGap);
          nextY = items[i].ly;
        }
      }

      const margin = 8 * dpr;
      items.forEach((it) => {
        ctx.save();
        ctx.font = `${it.isSel ? '700' : '600'} ${(it.isSel ? 11 : 10) * dpr}px -apple-system, sans-serif`;
        const textW = ctx.measureText(it.label).width;
        const padX = 6 * dpr;
        const boxW = textW + padX * 2;
        const boxH = 17 * dpr;

        const boxX = side === 'left' ? Math.max(margin, dx - boxW + 34 * dpr) : Math.min(canvasW - boxW - margin, dx + drawSize - 34 * dpr);
        const boxY = it.ly - boxH / 2;
        const anchorX = side === 'left' ? boxX + boxW : boxX;
        const elbowX = side === 'left' ? anchorX + 10 * dpr : anchorX - 10 * dpr;

        // 1. 引出线（带深色描边提升在亮骨骼/肺野上的对比度）
        ctx.beginPath();
        ctx.moveTo(it.tx, it.ty);
        ctx.lineTo(elbowX, it.ly);
        ctx.lineTo(anchorX, it.ly);
        ctx.strokeStyle = 'rgba(4, 7, 13, 0.78)';
        ctx.lineWidth = 2.8 * dpr;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(it.tx, it.ty);
        ctx.lineTo(elbowX, it.ly);
        ctx.lineTo(anchorX, it.ly);
        ctx.strokeStyle = it.isSel ? '#fbbf24' : 'rgba(103, 232, 249, 0.85)';
        ctx.lineWidth = (it.isSel ? 1.7 : 1.15) * dpr;
        ctx.stroke();

        // 2. 精确解剖中心靶点圆点
        ctx.beginPath();
        ctx.arc(it.tx, it.ty, (it.isSel ? 4.2 : 3.0) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = it.isSel ? '#fbbf24' : it.color || '#22d3ee';
        ctx.fill();
        ctx.strokeStyle = '#04070d';
        ctx.lineWidth = 1.3 * dpr;
        ctx.stroke();

        // 3. 外缘文字标签盒
        ctx.fillStyle = it.isSel ? 'rgba(245, 158, 11, 0.95)' : 'rgba(9, 14, 26, 0.84)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 4 * dpr);
        ctx.fill();
        ctx.strokeStyle = it.isSel ? '#fef08a' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1 * dpr;
        ctx.stroke();

        ctx.fillStyle = it.isSel ? '#090e1a' : '#f1f5f9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.label, boxX + boxW / 2, it.ly + 0.5 * dpr);
        ctx.restore();
      });
    };

    layoutColumn(leftItems, 'left');
    layoutColumn(rightItems, 'right');
  }
}
