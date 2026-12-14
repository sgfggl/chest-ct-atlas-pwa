// 高仿真电子支气管镜肺段开口对照视图 (模拟 Olympus 视频支气管镜真实黏膜光学质感)
import {
  BRONCHOSCOPY_STATIONS,
  STATION_ORDER,
  getStationBreadcrumbs
} from '../data/bronchoscopy-data.js';
import { STRUCTURE_BY_ID } from '../data/anatomy-data.js';

export class BronchoscopyView {
  constructor(canvas, breadcrumbsEl, quickStationsEl, tipEl, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.breadcrumbsEl = breadcrumbsEl;
    this.quickStationsEl = quickStationsEl;
    this.tipEl = tipEl;
    this.callbacks = callbacks;

    this.state = {
      stationId: 'carina',
      selectedId: null,
      hoveredOrificeId: null,
      hideLabels: false
    };

    this._bindEvents();
    this._bindResize();
    this._renderQuickStations();
  }

  update(nextState) {
    Object.assign(this.state, nextState);
    this._renderNav();
    this.render();
  }

  _bindResize() {
    const resize = () => {
      const rect = this.canvas.getBoundingClientRect();
      const size = Math.max(180, Math.floor(Math.min(rect.width || 260, 280)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = size * dpr;
      this.canvas.height = size * dpr;
      this.render();
    };
    window.addEventListener('resize', resize);
    setTimeout(resize, 0);
  }

  _hitTestOrifice(clientX, clientY) {
    const station = BRONCHOSCOPY_STATIONS[this.state.stationId];
    if (!station) return null;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;

    for (const o of station.orifices) {
      const dx = nx - o.cx;
      const dy = ny - o.cy;
      const cos = Math.cos(-o.rot);
      const sin = Math.sin(-o.rot);
      const rx = dx * cos - dy * sin;
      const ry = dx * sin + dy * cos;
      const d2 = (rx * rx) / ((o.rx * 1.15) ** 2) + (ry * ry) / ((o.ry * 1.15) ** 2);
      if (d2 <= 1.0) return o;
    }
    return null;
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      const hit = this._hitTestOrifice(e.clientX, e.clientY);
      const hitId = hit ? hit.id : null;
      if (hitId !== this.state.hoveredOrificeId) {
        this.state.hoveredOrificeId = hitId;
        this.canvas.style.cursor = hit ? 'pointer' : 'default';
        this.render();
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
      if (this.state.hoveredOrificeId) {
        this.state.hoveredOrificeId = null;
        this.render();
      }
    });

    this.canvas.addEventListener('click', (e) => {
      const hit = this._hitTestOrifice(e.clientX, e.clientY);
      if (!hit) return;
      if (this.state.hideLabels && this.callbacks.onBlindOrificeClick) {
        this.callbacks.onBlindOrificeClick(hit);
        return;
      }
      if (hit.targetStation) {
        this.callbacks.onSelectStation(hit.targetStation, hit.structureId);
      } else if (hit.structureId) {
        this.callbacks.onSelectStructure(hit.structureId, { jumpSlice: true });
      }
    });
  }

  _renderQuickStations() {
    this.quickStationsEl.innerHTML = '';
    STATION_ORDER.forEach((id) => {
      const st = BRONCHOSCOPY_STATIONS[id];
      const btn = document.createElement('button');
      btn.className = 'station-pill';
      btn.dataset.station = id;
      btn.textContent = st.shortName;
      btn.addEventListener('click', () => {
        this.callbacks.onSelectStation(id, st.structureId);
      });
      this.quickStationsEl.appendChild(btn);
    });
  }

  _renderNav() {
    const station = BRONCHOSCOPY_STATIONS[this.state.stationId];
    if (!station) return;

    const crumbs = getStationBreadcrumbs(this.state.stationId);
    this.breadcrumbsEl.innerHTML = '';
    crumbs.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.textContent = '›';
        this.breadcrumbsEl.appendChild(sep);
      }
      const btn = document.createElement('button');
      const isLast = idx === crumbs.length - 1;
      btn.className = `crumb-btn ${isLast ? 'current' : ''}`;
      btn.textContent = c.nameZh;
      if (!isLast) {
        btn.addEventListener('click', () => this.callbacks.onSelectStation(c.id, c.structureId));
      }
      this.breadcrumbsEl.appendChild(btn);
    });

    this.quickStationsEl.querySelectorAll('.station-pill').forEach((el) => {
      el.classList.toggle('active', el.dataset.station === this.state.stationId);
    });

    this.tipEl.textContent = station.tip;
  }

  // 绘制拟真黏膜下微血管网
  _drawCapillaries(ctx, cx, cy, radius, dpr, seed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(155, 28, 36, 0.22)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + seed * 0.37;
      const r0 = radius * (0.48 + ((i * 7) % 5) * 0.06);
      const r1 = radius * 0.96;
      const bend = ((i % 3) - 1) * 0.16;
      ctx.beginPath();
      ctx.lineWidth = (0.7 + (i % 2) * 0.5) * dpr;
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.quadraticCurveTo(
        cx + Math.cos(ang + bend) * ((r0 + r1) * 0.52),
        cy + Math.sin(ang + bend) * ((r0 + r1) * 0.52),
        cx + Math.cos(ang + bend * 0.6) * r1,
        cy + Math.sin(ang + bend * 0.6) * r1
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  render() {
    const station = BRONCHOSCOPY_STATIONS[this.state.stationId];
    if (!station) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w < 2 || h < 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.44;
    const seed = station.id.length;

    ctx.clearRect(0, 0, w, h);

    // 1. 电子支气管镜圆形视野裁剪区
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // 真实气道黏膜双导光束立体光照（偏粉红珊瑚色 + 周边暗角）
    const baseGrad = ctx.createRadialGradient(cx * 0.94, cy * 0.88, radius * 0.06, cx, cy, radius * 1.05);
    baseGrad.addColorStop(0, '#f7bfb2');
    baseGrad.addColorStop(0.35, '#e29082');
    baseGrad.addColorStop(0.70, '#b5564f');
    baseGrad.addColorStop(0.92, '#732928');
    baseGrad.addColorStop(1, '#2b0b0c');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. 前侧壁 C 形透明软骨环（立体凹凸高光 + 环间沟阴影）
    for (let i = 0; i < 4; i++) {
      const rRing = radius * (0.56 + i * 0.125);
      // 软骨环浅粉白色隆起
      ctx.beginPath();
      ctx.arc(cx, cy, rRing, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = 'rgba(255, 232, 224, 0.28)';
      ctx.lineWidth = (5.5 - i * 0.5) * dpr;
      ctx.lineCap = 'round';
      ctx.stroke();
      // 环间暗沟
      ctx.beginPath();
      ctx.arc(cx, cy, rRing + 3.2 * dpr, Math.PI * 1.14, Math.PI * 1.86);
      ctx.strokeStyle = 'rgba(92, 25, 25, 0.25)';
      ctx.lineWidth = 2.2 * dpr;
      ctx.stroke();
    }

    // 3. 后壁膜部纵行肌纤维皱襞（6点位真实解剖标志）
    ctx.save();
    for (let k = -4; k <= 4; k++) {
      const xOff = k * radius * 0.075;
      ctx.beginPath();
      ctx.moveTo(cx + xOff * 0.45, cy + radius * 0.42);
      ctx.quadraticCurveTo(cx + xOff * 0.85, cy + radius * 0.72, cx + xOff * 1.15, cy + radius);
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(110, 32, 34, 0.28)' : 'rgba(255, 210, 198, 0.16)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();
    }
    ctx.restore();

    // 4. 黏膜下微血管网
    this._drawCapillaries(ctx, cx, cy, radius, dpr, seed);

    // 5. 隆突/支气管分叉嵴（带湿润黏膜镜面反光）
    if (station.orifices.length >= 2) {
      const a = station.orifices[0];
      const b = station.orifices[1];
      const mx = ((a.cx + b.cx) / 2) * w;
      const my = ((a.cy + b.cy) / 2) * h;
      const spurGrad = ctx.createLinearGradient(mx - 10 * dpr, my, mx + 10 * dpr, my);
      spurGrad.addColorStop(0, 'rgba(105, 28, 30, 0.35)');
      spurGrad.addColorStop(0.5, 'rgba(255, 232, 224, 0.52)');
      spurGrad.addColorStop(1, 'rgba(105, 28, 30, 0.35)');
      ctx.beginPath();
      ctx.moveTo(mx, my - radius * 0.36);
      ctx.quadraticCurveTo(mx + 2 * dpr, my, mx, my + radius * 0.36);
      ctx.strokeStyle = spurGrad;
      ctx.lineWidth = 7 * dpr;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 湿润黏膜反光点
      ctx.beginPath();
      ctx.ellipse(mx - 1 * dpr, my - radius * 0.12, 2.2 * dpr, 7 * dpr, 0.15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 250, 248, 0.65)';
      ctx.fill();
    }

    // 6. 绘制有机立体深邃支气管/肺段开口
    station.orifices.forEach((o) => {
      const ox = o.cx * w;
      const oy = o.cy * h;
      const rx = o.rx * w;
      const ry = o.ry * h;
      const isSelected = this.state.selectedId && this.state.selectedId === o.structureId;
      const isHovered = this.state.hoveredOrificeId === o.id;
      const st = STRUCTURE_BY_ID[o.structureId];

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(o.rot);

      // 外缘黏膜内卷过渡阴影（柔和的漏斗状边缘）
      const rimGrad = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.45, 0, 0, Math.max(rx, ry) * 1.28);
      rimGrad.addColorStop(0, '#070203');
      rimGrad.addColorStop(0.55, '#1d0709');
      rimGrad.addColorStop(0.80, '#6a2323');
      rimGrad.addColorStop(0.95, 'rgba(235, 165, 152, 0.55)');
      rimGrad.addColorStop(1, 'rgba(235, 165, 152, 0)');

      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.24, ry * 1.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = rimGrad;
      ctx.fill();

      // 深处管腔暗洞 + 微弱隐约次级分叉轮廓
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
      const deepGrad = ctx.createRadialGradient(-rx * 0.12, -ry * 0.12, rx * 0.05, 0, 0, Math.max(rx, ry));
      deepGrad.addColorStop(0, '#040102');
      deepGrad.addColorStop(0.75, '#1a0608');
      deepGrad.addColorStop(1, '#581c1d');
      ctx.fillStyle = deepGrad;
      ctx.fill();

      // 开口内侧隐约可见的亚段分叉微光
      ctx.beginPath();
      ctx.moveTo(0, -ry * 0.42);
      ctx.lineTo(0, ry * 0.42);
      ctx.strokeStyle = 'rgba(145, 65, 62, 0.25)';
      ctx.lineWidth = 1.8 * dpr;
      ctx.stroke();

      // 开口边缘湿润反光弧
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(rx, ry) * 0.96, Math.PI * 1.15, Math.PI * 1.6);
      ctx.strokeStyle = 'rgba(255, 240, 235, 0.35)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();

      // 选中或悬停时显示临床高亮环
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2);
        ctx.lineWidth = (isSelected ? 2.6 : 1.8) * dpr;
        ctx.strokeStyle = isSelected ? '#fbbf24' : '#22d3ee';
        ctx.stroke();
      }
      ctx.restore();

      // 精简磨砂标注牌（不破坏真实感）
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (this.state.hideLabels) {
        ctx.font = `700 ${13 * dpr}px -apple-system, sans-serif`;
        ctx.fillStyle = '#fde68a';
        ctx.fillText('?', ox, oy);
      } else {
        const tag = o.code.split(' ')[0];
        ctx.font = `700 ${10 * dpr}px -apple-system, sans-serif`;
        const tw = Math.max(ctx.measureText(tag).width, ctx.measureText(o.label).width * 0.9) + 12 * dpr;
        const th = 22 * dpr;

        ctx.fillStyle = isSelected ? 'rgba(245, 158, 11, 0.88)' : 'rgba(9, 14, 26, 0.66)';
        ctx.beginPath();
        ctx.roundRect(ox - tw / 2, oy - th / 2, tw, th, 5 * dpr);
        ctx.fill();
        if (st && st.category === 'segment' && !isSelected) {
          ctx.strokeStyle = `${st.color}aa`;
          ctx.lineWidth = 1 * dpr;
          ctx.stroke();
        }

        ctx.fillStyle = isSelected ? '#090e1a' : '#f8fafc';
        ctx.fillText(tag, ox, oy - 4.5 * dpr);
        ctx.font = `500 ${8.5 * dpr}px -apple-system, sans-serif`;
        ctx.fillStyle = isSelected ? '#1e293b' : 'rgba(226, 232, 240, 0.9)';
        ctx.fillText(o.label + (o.targetStation ? ' ›' : ''), ox, oy + 5.5 * dpr);
      }
    });

    // 7. 光学镜头暗角遮罩（模拟真实支气管镜边缘照度衰减）
    const vig = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();

    // 8. 支气管镜镜框与 12/6/9/3 点方位标尺
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5 * dpr;
    ctx.stroke();

    // 12 点位定位缺口
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius - 2 * dpr);
    ctx.lineTo(cx - 5 * dpr, cy - radius + 7 * dpr);
    ctx.lineTo(cx + 5 * dpr, cy - radius + 7 * dpr);
    ctx.closePath();
    ctx.fill();

    ctx.font = `600 ${9.5 * dpr}px -apple-system, sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(station.compass.top, cx, 10 * dpr);
    ctx.fillText(station.compass.bottom, cx, h - 10 * dpr);
    ctx.textAlign = 'left';
    ctx.fillText(station.compass.left, 4 * dpr, cy);
    ctx.textAlign = 'right';
    ctx.fillText(station.compass.right, w - 4 * dpr, cy);
  }
}
