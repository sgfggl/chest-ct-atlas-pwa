// V2 3D 管腔内虚拟支气管镜漫游引擎
// 沿 3D 气道中心线第一人称漫游，实时输出镜尖 (x, y, z) 坐标，同步 CT 十字准星与 3D 气道光标
import { BRONCHIAL_TREE_3D } from '../engine/ct-volume.js';
import { STRUCTURE_BY_ID } from '../data/anatomy-data.js';

// 构建有向气道中心线树
const BRANCH_MAP = Object.fromEntries(BRONCHIAL_TREE_3D.map((b) => [b.id, b]));

const CHILDREN_MAP = {
  trachea: ['rmb', 'lmb'],
  rmb: ['r_s1', 'r_s2', 'r_s3', 'bi'],
  bi: ['r_s4', 'r_s5', 'r_s6', 'r_s7', 'r_s8', 'r_s9', 'r_s10'],
  lmb: ['l_s1_2', 'l_s3', 'l_s4', 'l_s5', 'l_s6', 'l_s7_8', 'l_s9', 'l_s10']
};

const PARENT_MAP = {};
Object.entries(CHILDREN_MAP).forEach(([parent, kids]) => {
  kids.forEach((k) => {
    PARENT_MAP[k] = parent;
  });
});

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getPathToBranch(targetId) {
  const path = [];
  let curr = targetId;
  while (curr && BRANCH_MAP[curr]) {
    path.unshift(curr);
    curr = PARENT_MAP[curr];
  }
  return path.length ? path : ['trachea'];
}

export class VirtualBronchView {
  constructor(canvas, statusEl, branchBtnsEl, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.statusEl = statusEl;
    this.branchBtnsEl = branchBtnsEl;
    this.callbacks = callbacks;

    this.active = false;
    this.branchId = 'trachea';
    this.t = 0.55; // 0 = 近端入口, 1 = 远端分叉/末端
    this.roll = 0; // 镜身旋转角 (弧度)

    this.autoPath = null;
    this.autoIdx = 0;
    this.rafId = null;
    this.clickableLumen = [];

    this._bindEvents();
    this._bindResize();
  }

  setActive(active) {
    this.active = active;
    if (active) {
      this._resize();
      this._emitTip();
      this.render();
      this._renderBranchButtons();
    } else {
      this.stopAutoFly();
      this.callbacks.onTipMove(null);
    }
  }

  getTipPosition() {
    const br = BRANCH_MAP[this.branchId];
    if (!br) return null;
    const x = lerp(br.from[0], br.to[0], this.t);
    const y = lerp(br.from[1], br.to[1], this.t);
    const zNorm = lerp(br.from[2], br.to[2], this.t);
    return {
      x,
      y,
      zNorm,
      zSlice: Math.max(0, Math.min(99, Math.round(zNorm * 99))),
      branchId: this.branchId,
      t: this.t
    };
  }

  step(delta) {
    this.stopAutoFly();
    let nextT = this.t + delta;
    if (nextT > 1.0) {
      const kids = CHILDREN_MAP[this.branchId];
      if (kids && kids.length > 0) {
        // 默认进入第一个子支（主干优先）
        const preferred = kids.includes('bi') ? 'bi' : kids[0];
        this.branchId = preferred;
        this.t = 0.08;
      } else {
        this.t = 1.0;
      }
    } else if (nextT < 0.0) {
      const parent = PARENT_MAP[this.branchId];
      if (parent) {
        this.branchId = parent;
        this.t = 0.92;
      } else {
        this.t = 0.0;
      }
    } else {
      this.t = nextT;
    }
    this._emitTip();
    this.render();
    this._renderBranchButtons();
  }

  rotate(deltaRad) {
    this.roll += deltaRad;
    this.render();
  }

  enterBranch(childId) {
    if (!BRANCH_MAP[childId]) return;
    this.stopAutoFly();
    this.branchId = childId;
    this.t = 0.15;
    this._emitTip();
    this.render();
    this._renderBranchButtons();
  }

  flyToTarget(targetBranchId) {
    if (!BRANCH_MAP[targetBranchId]) return;
    this.stopAutoFly();
    this.autoPath = getPathToBranch(targetBranchId);
    this.autoIdx = 0;
    this.branchId = this.autoPath[0];
    this.t = 0.1;
    this._emitTip();

    const tick = () => {
      if (!this.active || !this.autoPath) return;
      this.t += 0.028;
      if (this.t >= 0.98) {
        if (this.autoIdx < this.autoPath.length - 1) {
          this.autoIdx++;
          this.branchId = this.autoPath[this.autoIdx];
          this.t = 0.05;
        } else {
          this.t = 0.95;
          this.autoPath = null;
          this._emitTip();
          this.render();
          this._renderBranchButtons();
          return;
        }
      }
      this._emitTip();
      this.render();
      this._renderBranchButtons();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopAutoFly() {
    this.autoPath = null;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _emitTip() {
    if (!this.active) return;
    const tip = this.getTipPosition();
    if (tip) {
      this.callbacks.onTipMove(tip);
    }
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    const size = Math.max(180, Math.floor(Math.min(rect.width || 260, 280)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = size * dpr;
    this.canvas.height = size * dpr;
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      if (this.active) {
        this._resize();
        this.render();
      }
    });
  }

  _bindEvents() {
    // 滚轮前进/后退
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.step(e.deltaY > 0 ? 0.08 : -0.08);
      },
      { passive: false }
    );

    // 点击远端分叉开口直接钻入该分支
    this.canvas.addEventListener('click', (e) => {
      if (!this.active) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = this.canvas.width / rect.width;
      const mx = (e.clientX - rect.left) * dpr;
      const my = (e.clientY - rect.top) * dpr;

      for (const item of this.clickableLumen) {
        if (Math.hypot(item.x - mx, item.y - my) <= item.r * 1.15) {
          this.enterBranch(item.id);
          return;
        }
      }
      // 空白处点击向前推进
      this.step(0.14);
    });
  }

  _renderBranchButtons() {
    if (!this.branchBtnsEl) return;
    const kids = CHILDREN_MAP[this.branchId] || [];
    const parent = PARENT_MAP[this.branchId];
    const br = BRANCH_MAP[this.branchId];
    const st = STRUCTURE_BY_ID[this.branchId];

    if (this.statusEl) {
      const pct = Math.round(this.t * 100);
      this.statusEl.textContent = `当前位置：${st ? st.nameZh : br.label} (${pct}%) · 深度 Z=${Math.round(
        lerp(br.from[2], br.to[2], this.t) * 250
      )} mm`;
    }

    const parts = [];
    if (parent) {
      parts.push(`<button class="chip-btn" data-vb-act="back">← 退回上级</button>`);
    }
    kids.forEach((kid) => {
      const kst = STRUCTURE_BY_ID[kid];
      const label = kst ? kst.code.split(' ')[0] : BRANCH_MAP[kid].label;
      parts.push(`<button class="chip-btn chip-accent" data-vb-enter="${kid}">进入 ${label}</button>`);
    });
    if (kids.length === 0) {
      parts.push(`<span class="hint-text">已抵达段支气管末端开口</span>`);
    }
    this.branchBtnsEl.innerHTML = parts.join('');
    this.branchBtnsEl.querySelectorAll('[data-vb-act="back"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (parent) {
          this.branchId = parent;
          this.t = 0.72;
          this._emitTip();
          this.render();
          this._renderBranchButtons();
        }
      });
    });
    this.branchBtnsEl.querySelectorAll('[data-vb-enter]').forEach((btn) => {
      btn.addEventListener('click', () => this.enterBranch(btn.dataset.vbEnter));
    });
  }

  render() {
    if (!this.active) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w < 2 || h < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.44;
    const br = BRANCH_MAP[this.branchId];
    const kids = CHILDREN_MAP[this.branchId] || [];

    ctx.clearRect(0, 0, w, h);

    // 裁剪圆形镜面
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // 管腔背景深邃渐变（真实湿润珊瑚粉黏膜 + 深邃黑洞管腔）
    const bg = ctx.createRadialGradient(cx * 0.96, cy * 0.94, radius * 0.06, cx, cy, radius);
    bg.addColorStop(0, '#0a0304');
    bg.addColorStop(0.32, '#421415');
    bg.addColorStop(0.68, '#a64d47');
    bg.addColorStop(0.90, '#de877b');
    bg.addColorStop(1, '#f3b7ab');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 透视管壁立体软骨环与后壁纵行皱襞（随 t 前进迎面而来）
    const ringCount = 11;
    const phase = (this.t * 4.5) % 1;
    for (let i = 0; i < ringCount; i++) {
      const depth = (i + 1 - phase) / ringCount;
      const rRing = radius * (1.14 - depth * 0.90);
      if (rRing < 4) continue;
      const alpha = Math.max(0.05, (1 - depth) * 0.36);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.roll);
      // 前侧壁 C 形软骨环隆起高光
      ctx.beginPath();
      ctx.arc(0, 0, rRing, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = `rgba(255, 232, 222, ${alpha})`;
      ctx.lineWidth = Math.max(1.4, (1 - depth) * 5.2) * dpr;
      ctx.stroke();

      // 环间暗沟
      ctx.beginPath();
      ctx.arc(0, 0, rRing * 0.96, Math.PI * 1.10, Math.PI * 1.90);
      ctx.strokeStyle = `rgba(75, 18, 20, ${alpha * 0.9})`;
      ctx.lineWidth = Math.max(1, (1 - depth) * 2.4) * dpr;
      ctx.stroke();
      ctx.restore();
    }

    // 黏膜下细微血管放射纹理
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.roll);
    ctx.strokeStyle = 'rgba(145, 26, 32, 0.2)';
    for (let v = 0; v < 12; v++) {
      const a = (v / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.lineWidth = 0.8 * dpr;
      ctx.moveTo(Math.cos(a) * radius * 0.35, Math.sin(a) * radius * 0.35);
      ctx.lineTo(Math.cos(a + 0.08) * radius, Math.sin(a + 0.08) * radius);
      ctx.stroke();
    }
    ctx.restore();

    // 绘制远端即将到达的子分支开口（随 t 增大而放大）
    this.clickableLumen = [];
    const approach = Math.max(0.28, this.t);
    const parentDx = br.to[0] - br.from[0];
    const parentDy = br.to[1] - br.from[1];

    if (kids.length > 0) {
      const spread = radius * (0.14 + approach * 0.25);
      kids.forEach((kidId, idx) => {
        const kbr = BRANCH_MAP[kidId];
        const kst = STRUCTURE_BY_ID[kidId];
        // 计算子分支相对当前轴向的左右/前后偏角（头侧看向足侧：患者右侧 x<0 对应屏幕右侧 +dx，故取 -kdx！）
        const kdx = -(kbr.to[0] - kbr.from[0] - parentDx * 0.4);
        const kdy = kbr.to[1] - kbr.from[1] - parentDy * 0.4;
        const ang = Math.atan2(kdy, kdx) + this.roll;
        const dist = kids.length === 2 ? spread : spread * (0.72 + (idx % 2) * 0.28);

        const lx = cx + Math.cos(ang) * dist;
        const ly = cy + Math.sin(ang) * dist;
        const lr = radius * (0.09 + approach * (kids.length <= 2 ? 0.16 : 0.095));

        const lGrad = ctx.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
        lGrad.addColorStop(0, '#050203');
        lGrad.addColorStop(0.75, '#260a0d');
        lGrad.addColorStop(1, '#7a2c2b');

        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fillStyle = lGrad;
        ctx.fill();

        ctx.strokeStyle = kst ? kst.color : 'rgba(255,220,210,0.65)';
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();

        // 标注
        const label = kst ? kst.code.split(' ')[0] : kbr.label;
        ctx.font = `700 ${Math.max(8.5, 10.5 * approach) * dpr}px -apple-system, sans-serif`;
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx, ly);

        this.clickableLumen.push({ id: kidId, x: lx, y: ly, r: lr });
      });
    } else {
      // 段支气管末端亚段开口（双叉）
      const subR = radius * (0.12 + approach * 0.14);
      [-1, 1].forEach((dir, i) => {
        const lx = cx + dir * subR * 1.15;
        const ly = cy;
        ctx.beginPath();
        ctx.arc(lx, ly, subR * 0.78, 0, Math.PI * 2);
        ctx.fillStyle = '#0c0406';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 1.5 * dpr;
        ctx.stroke();
        ctx.font = `600 ${9.5 * dpr}px -apple-system, sans-serif`;
        ctx.fillStyle = '#fde68a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(i === 0 ? '亚段 a' : '亚段 b', lx, ly);
      });
    }

    // 中心镜尖十字准星
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * dpr, cy);
    ctx.lineTo(cx + 8 * dpr, cy);
    ctx.moveTo(cx, cy - 8 * dpr);
    ctx.lineTo(cx, cy + 8 * dpr);
    ctx.stroke();

    ctx.restore();

    // 外圈与旋转角度指示
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.6 * dpr;
    ctx.stroke();

    // 随镜身旋转的 12 点标记
    const mx = cx + Math.sin(this.roll) * (radius + 2 * dpr);
    const my = cy - Math.cos(this.roll) * (radius + 2 * dpr);
    ctx.beginPath();
    ctx.arc(mx, my, 4.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = '#22d3ee';
    ctx.fill();

    ctx.font = `600 ${9.5 * dpr}px -apple-system, sans-serif`;
    ctx.fillStyle = '#67e8f9';
    ctx.textAlign = 'center';
    ctx.fillText('V2 3D 虚拟支气管镜 (点击开口进入 / 滚轮进退)', cx, h - 8 * dpr);
  }
}
