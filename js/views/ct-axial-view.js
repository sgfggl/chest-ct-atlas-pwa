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
      slice: 38,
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

  _lookupAtClientPoint(clientX, clientY) {
    const pt = this._clientToNormalized(clientX, clientY);
    if (!pt) return null;

    // 优先检测 IASLC 淋巴结点击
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
      const st = STRUCTURE_BY_ID[hit.id];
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

    const rendered = renderAxialSlice(this.state.slice, this.state.windowMode, {
      size: 360,
      showOverlay: effectiveOverlay,
      selectedId: this.state.blindMode ? null : this.state.selectedId,
      hoveredId: this.state.blindMode ? null : this.state.hoveredId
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
      // 在真实 CT 上叠加半透明肺段/选中高亮分区（保留真实 CT 纹理清晰度）
      if (effectiveOverlay || (!this.state.blindMode && (this.state.selectedId || this.state.hoveredId))) {
        ctx.save();
        ctx.globalAlpha = effectiveOverlay ? 0.30 : 0.24;
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(rendered.canvas, dx, dy, drawSize, drawSize);
        ctx.restore();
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

    // 2. 结构标注文字
    if (effectiveLabels) {
      const scale = drawSize / rendered.size;
      const placed = [];

      const sorted = [...rendered.centroids].sort((a, b) => {
        if (a.id === this.state.selectedId) return -1;
        if (b.id === this.state.selectedId) return 1;
        return b.area - a.area;
      });

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const c of sorted) {
        const sx = dx + c.x * scale;
        const sy = dy + c.y * scale;
        const isSel = c.id === this.state.selectedId;

        if (!isSel && placed.some((p) => Math.abs(p.x - sx) < 46 * dpr && Math.abs(p.y - sy) < 18 * dpr)) {
          continue;
        }
        placed.push({ x: sx, y: sy });

        const text = c.category === 'segment' ? c.code.split(' ')[0] : c.nameZh.replace(/ \(.*\)/, '');
        ctx.font = `${isSel ? '700' : '600'} ${(isSel ? 12 : 10.5) * dpr}px -apple-system, sans-serif`;
        const tw = ctx.measureText(text).width + 10 * dpr;
        const th = 16 * dpr;

        ctx.fillStyle = isSel ? 'rgba(245, 158, 11, 0.92)' : 'rgba(9, 14, 26, 0.72)';
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, sy - th / 2, tw, th, 4 * dpr);
        ctx.fill();

        if (isSel) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.2 * dpr;
          ctx.stroke();
        }

        ctx.fillStyle = isSel ? '#090e1a' : '#f1f5f9';
        ctx.fillText(text, sx, sy + 0.5 * dpr);
      }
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
}
