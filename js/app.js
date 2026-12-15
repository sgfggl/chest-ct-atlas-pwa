import {
  ANATOMY_STRUCTURES,
  STRUCTURE_BY_ID,
  CATEGORY_LABELS,
  getLevelDescription
} from './data/anatomy-data.js';
import { BRONCHOSCOPY_STATIONS } from './data/bronchoscopy-data.js';
import { IASLC_NODES, IASLC_BY_ID, IASLC_ZONES } from './data/iaslc-nodes.js';
import { REGION_CONFIGS } from './data/regions-data.js';
import { RealCtLoader } from './engine/real-ct-loader.js';
import { CtAxialView } from './views/ct-axial-view.js';
import { Thorax3DView } from './views/thorax-3d-view.js';
import { BronchoscopyView } from './views/bronchoscopy-view.js';
import { VirtualBronchView } from './views/virtual-bronch-view.js';
import { QuizManager } from './views/quiz-manager.js';

const realCtLoader = new RealCtLoader();

const state = {
  regionId: 'chest',
  slice: 32,
  windowMode: 'lung',
  showOverlay: true,
  showLabels: true,
  showIaslc: false,
  useRealCt: false,
  bronchMode: 'orifice', // 'orifice' | 'virtual'
  selectedKind: 'structure', // 'structure' | 'iaslc'
  selectedId: 'r_s3',
  selectedIaslcId: null,
  hoveredId: null,
  stationId: 'rul',
  catalogFilter: 'all',
  vbTip: null,
  quizSnapshot: null
};

const el = {
  sliceSlider: document.getElementById('sliceSlider'),
  btnSlicePrev: document.getElementById('btnSlicePrev'),
  btnSliceNext: document.getElementById('btnSliceNext'),
  ctSliceBadge: document.getElementById('ctSliceBadge'),
  ctWindowBadge: document.getElementById('ctWindowBadge'),
  ctDataSourceBadge: document.getElementById('ctDataSourceBadge'),
  levelBadge3d: document.getElementById('levelBadge3d'),
  landmarkBar: document.getElementById('landmarkBar'),
  windowModeGroup: document.getElementById('windowModeGroup'),
  longitudinalModeGroup: document.getElementById('longitudinalModeGroup'),
  threeDTools: document.getElementById('threeDTools'),
  thoraxHint: document.getElementById('thoraxHint'),
  toggleIaslc: document.getElementById('toggleIaslc'),
  toggleOverlay: document.getElementById('toggleOverlay'),
  toggleLabels: document.getElementById('toggleLabels'),
  regionBar: document.getElementById('regionBar'),
  rightPaneTitle: document.getElementById('rightPaneTitle'),
  regionCompanionPanel: document.getElementById('regionCompanionPanel'),
  companionSub: document.getElementById('companionSub'),
  companionGrid: document.getElementById('companionGrid'),

  bronchModeGroup: document.getElementById('bronchModeGroup'),
  orificePanel: document.getElementById('orificePanel'),
  orificeScopeWrap: document.getElementById('orificeScopeWrap'),
  realBronchWrap: document.getElementById('realBronchWrap'),
  realBronchVideo: document.getElementById('realBronchVideo'),
  realBronchTime: document.getElementById('realBronchTime'),
  realBronchCaption: document.getElementById('realBronchCaption'),
  btnRealPlayToggle: document.getElementById('btnRealPlayToggle'),
  btnRealPrev2s: document.getElementById('btnRealPrev2s'),
  btnRealNext2s: document.getElementById('btnRealNext2s'),
  virtualPanel: document.getElementById('virtualPanel'),
  btnVbForward: document.getElementById('btnVbForward'),
  btnVbBack: document.getElementById('btnVbBack'),
  btnVbRotL: document.getElementById('btnVbRotL'),
  btnVbRotR: document.getElementById('btnVbRotR'),

  inspCategory: document.getElementById('inspCategory'),
  inspTitle: document.getElementById('inspTitle'),
  inspSubtitle: document.getElementById('inspSubtitle'),
  inspNote: document.getElementById('inspNote'),
  inspMeta: document.getElementById('inspMeta'),
  btnJumpBestSlice: document.getElementById('btnJumpBestSlice'),

  searchInput: document.getElementById('structureSearch'),
  searchDropdown: document.getElementById('searchDropdown'),

  btnQuizMode: document.getElementById('btnQuizMode'),
  quizBanner: document.getElementById('quizBanner'),
  quizTrackGroup: document.getElementById('quizTrackGroup'),
  quizPrompt: document.getElementById('quizPrompt'),
  quizHint: document.getElementById('quizHint'),
  quizScore: document.getElementById('quizScore'),
  btnQuizNext: document.getElementById('btnQuizNext'),
  btnQuizExit: document.getElementById('btnQuizExit'),

  btnRealCt: document.getElementById('btnRealCt'),
  realCtModal: document.getElementById('realCtModal'),
  realCtBackdrop: document.getElementById('realCtBackdrop'),
  btnCloseRealCt: document.getElementById('btnCloseRealCt'),
  realCtStatusBox: document.getElementById('realCtStatusBox'),
  realCtFolderInput: document.getElementById('realCtFolderInput'),
  btnUseBuiltInCt: document.getElementById('btnUseBuiltInCt'),

  btnCatalog: document.getElementById('btnCatalog'),
  catalogDrawer: document.getElementById('catalogDrawer'),
  catalogBackdrop: document.getElementById('catalogBackdrop'),
  btnCloseCatalog: document.getElementById('btnCloseCatalog'),
  catalogTabs: document.getElementById('catalogTabs'),
  catalogList: document.getElementById('catalogList'),
  btnInstallPwa: document.getElementById('btnInstallPwa')
};

// ==================== Views & Managers ====================
const ctView = new CtAxialView(
  document.getElementById('ctAxialCanvas'),
  document.getElementById('ctHoverTooltip'),
  realCtLoader,
  {
    onSliceChange: (z) => setSlice(z),
    onHoverStructure: (id) => setHovered(id),
    onSelectStructure: (id, opts) => handleStructureSelection(id, opts),
    onSelectIaslc: (id, opts) => handleIaslcSelection(id, opts)
  }
);

const thoraxView = new Thorax3DView(
  document.getElementById('thorax3dCanvas'),
  document.getElementById('coronalCanvas'),
  {
    onSliceChange: (z) => setSlice(z),
    onSelectStructure: (id, opts) => handleStructureSelection(id, opts)
  }
);

const bronchView = new BronchoscopyView(
  document.getElementById('bronchCanvas'),
  document.getElementById('bronchBreadcrumbs'),
  document.getElementById('bronchQuickStations'),
  document.getElementById('bronchStationTip'),
  {
    onSelectStation: (stationId, linkedStructureId) => selectStation(stationId, linkedStructureId),
    onSelectStructure: (id, opts) => handleStructureSelection(id, opts),
    onBlindOrificeClick: (orifice) => {
      if (quizManager.active) {
        quizManager.submitAnswer('bronch_orifice', orifice.structureId);
      }
    }
  }
);

const virtualBronchView = new VirtualBronchView(
  document.getElementById('virtualBronchCanvas'),
  document.getElementById('vbStatus'),
  document.getElementById('vbBranchBtns'),
  {
    onTipMove: (tip) => {
      state.vbTip = tip;
      if (tip) {
        state.slice = tip.zSlice;
        if (STRUCTURE_BY_ID[tip.branchId]) {
          state.selectedKind = 'structure';
          state.selectedId = tip.branchId;
        }
      }
      syncAllViews();
    }
  }
);

const quizManager = new QuizManager({
  onQuizStateChange: (snap) => {
    state.quizSnapshot = snap;
    if (snap.active && snap.question) {
      // 切到题目对应视角和层面
      if (snap.question.kind === 'bronch_orifice') {
        setBronchMode('orifice');
        state.stationId = snap.question.stationId;
        if (window.innerWidth <= 760) setMobileLayout('split-bronch');
      }
      if (snap.question.kind === 'iaslc_node') {
        state.showIaslc = true;
        el.toggleIaslc.checked = true;
      }
      if (!snap.answered) {
        state.slice = snap.question.slice;
      } else {
        // 答题后揭示正确答案
        if (snap.question.kind === 'iaslc_node') {
          state.selectedKind = 'iaslc';
          state.selectedIaslcId = snap.question.targetId;
        } else {
          state.selectedKind = 'structure';
          state.selectedId = snap.question.targetId;
        }
      }
    }
    renderQuizUI();
    syncAllViews();
  }
});

// ==================== Core Sync ====================
function isBlindCt() {
  const q = state.quizSnapshot;
  return Boolean(q && q.active && !q.answered && (q.question?.kind === 'ct_segment' || q.question?.kind === 'iaslc_node'));
}

function isBlindIaslc() {
  const q = state.quizSnapshot;
  return Boolean(q && q.active && !q.answered && q.question?.kind === 'iaslc_node');
}

function isBlindBronch() {
  const q = state.quizSnapshot;
  return Boolean(q && q.active && !q.answered && q.question?.kind === 'bronch_orifice');
}

function getActiveRegionConfig() {
  return state.regionId === 'chest' ? null : REGION_CONFIGS[state.regionId] || null;
}

function getAllActiveStructures() {
  const cfg = getActiveRegionConfig();
  return cfg ? cfg.structures : ANATOMY_STRUCTURES;
}

function findStructureById(id) {
  if (!id) return null;
  const cfg = getActiveRegionConfig();
  if (cfg) {
    return cfg.structures.find((s) => s.id === id) || null;
  }
  return STRUCTURE_BY_ID[id] || null;
}

function renderCompanionPanel() {
  const cfg = getActiveRegionConfig();
  const isChest = !cfg;
  el.bronchModeGroup.classList.toggle('hidden', !isChest);
  el.regionCompanionPanel.classList.toggle('hidden', isChest);
  el.toggleIaslc.closest('.toggle-chip').classList.toggle('hidden', !isChest);

  if (isChest) {
    el.rightPaneTitle.textContent = '支气管镜视图';
    el.orificePanel.classList.toggle('hidden', state.bronchMode === 'virtual');
    el.virtualPanel.classList.toggle('hidden', state.bronchMode !== 'virtual');
    return;
  }

  el.rightPaneTitle.textContent = cfg.companionTitle;
  el.orificePanel.classList.add('hidden');
  el.virtualPanel.classList.add('hidden');
  el.companionSub.textContent = cfg.companionSub;
  el.companionGrid.innerHTML = cfg.companionCards
    .map(
      (c) => `
      <div class="companion-card ${state.selectedId === c.id ? 'active' : ''}" data-comp-id="${c.id}">
        <div class="companion-card-top">
          <span class="companion-card-title">${c.title}</span>
          <span class="badge badge-cyan">${c.tag}</span>
        </div>
        <div class="companion-card-desc">${c.desc}</div>
      </div>`
    )
    .join('');
}

async function switchRegion(regionId) {
  if (regionId === state.regionId) return;
  if (quizManager.active) quizManager.stop();
  if (state.bronchMode === 'virtual') setBronchMode('orifice');

  state.regionId = regionId;
  el.regionBar.querySelectorAll('.region-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.region === regionId);
  });

  const cfg = getActiveRegionConfig();
  const winBtns = el.windowModeGroup.querySelectorAll('.seg-btn');
  const longBtns = el.longitudinalModeGroup.querySelectorAll('.seg-btn');

  if (!cfg) {
    // 切换回胸部 CT
    winBtns[0].textContent = '肺窗';
    winBtns[1].textContent = '纵隔窗';
    longBtns.forEach((b) => b.classList.remove('hidden'));
    el.landmarkBar.innerHTML = `
      <button class="landmark-btn" data-slice="16">胸廓入口</button>
      <button class="landmark-btn" data-slice="26">主动脉弓</button>
      <button class="landmark-btn active" data-slice="32">气管隆突</button>
      <button class="landmark-btn" data-slice="36">肺动脉分叉</button>
      <button class="landmark-btn" data-slice="46">左心房/中舌叶</button>
      <button class="landmark-btn" data-slice="58">心脏四腔/基底段</button>
    `;
    state.slice = 32;
    state.windowMode = 'lung';
    state.selectedKind = 'structure';
    state.selectedId = 'r_s3';
    thoraxView.setRegion('chest', './datasets/real-chest-ct/');
    const ok = await realCtLoader.tryAutoLoadStatic('./datasets/real-chest-ct/');
    state.useRealCt = ok;
  } else {
    // 切换至 头 / 颈 / 鼻咽喉 / 全腹部 CT
    winBtns[0].textContent = cfg.windows.lung.label;
    winBtns[1].textContent = cfg.windows.mediastinal.label;
    longBtns.forEach((b) => {
      const m = b.dataset.mode;
      b.classList.toggle('hidden', m === '3d' || m === 'minip');
      b.classList.toggle('active', m === 'coronal');
    });
    el.threeDTools.classList.add('hidden');
    el.thoraxHint.textContent = `${cfg.nameZh} 真实多平面重建 (MPR) · 上下拖拽青色线同步横切面`;
    el.landmarkBar.innerHTML = cfg.landmarks
      .map((lm, i) => `<button class="landmark-btn ${i === 0 ? 'active' : ''}" data-slice="${lm.z}">${lm.label}</button>`)
      .join('');
    state.slice = cfg.defaultSlice;
    state.windowMode = 'lung';
    state.showIaslc = false;
    el.toggleIaslc.checked = false;
    state.selectedKind = 'structure';
    state.selectedId = cfg.structures[0]?.id || null;
    thoraxView.setRegion(regionId, cfg.datasetBase);
    const ok = await realCtLoader.tryAutoLoadStatic(cfg.datasetBase);
    state.useRealCt = ok;
  }

  winBtns.forEach((b) => b.classList.toggle('active', b.dataset.win === state.windowMode));
  syncAllViews();
  renderCatalog();
}

function syncAllViews() {
  const cfg = getActiveRegionConfig();
  el.sliceSlider.value = state.slice;
  const zMm = Math.round(state.slice * 2.5);
  const levelDesc = cfg ? `${cfg.nameZh} · 层面 #${state.slice + 1}` : getLevelDescription(state.slice);
  el.ctSliceBadge.textContent = `Slice ${state.slice + 1} / 100 · Z = ${zMm} mm`;
  el.ctWindowBadge.textContent = cfg
    ? cfg.windows[state.windowMode].badge
    : state.windowMode === 'lung'
      ? '肺窗 W:1500 L:-600'
      : '纵隔窗 W:350 L:40';
  el.levelBadge3d.textContent = cfg ? levelDesc : `层面 #${state.slice + 1} · ${levelDesc}`;

  const realInfo = state.useRealCt ? realCtLoader.getInfo() : null;
  el.ctDataSourceBadge.classList.toggle('hidden', !realInfo);
  if (realInfo) {
    el.ctDataSourceBadge.textContent = `真实 CT · ${realInfo.sliceCount}层`;
  }

  let nearestBtn = null;
  let minDiff = Infinity;
  el.landmarkBar.querySelectorAll('.landmark-btn').forEach((btn) => {
    const diff = Math.abs(Number(btn.dataset.slice) - state.slice);
    btn.classList.remove('active');
    if (diff < minDiff) {
      minDiff = diff;
      nearestBtn = btn;
    }
  });
  if (nearestBtn && minDiff <= 8) nearestBtn.classList.add('active');

  ctView.update({
    regionId: state.regionId,
    regionConfig: cfg,
    slice: state.slice,
    windowMode: state.windowMode,
    showOverlay: state.showOverlay,
    showLabels: state.showLabels,
    showIaslc: state.regionId === 'chest' && state.showIaslc,
    blindMode: isBlindCt(),
    blindIaslc: isBlindIaslc(),
    useRealCt: state.useRealCt,
    selectedId: state.selectedKind === 'structure' ? state.selectedId : null,
    selectedIaslcId: state.selectedKind === 'iaslc' ? state.selectedIaslcId : null,
    hoveredId: state.hoveredId,
    vbTip: state.regionId === 'chest' && state.bronchMode === 'virtual' ? state.vbTip : null
  });

  thoraxView.update({
    slice: state.slice,
    selectedId: state.selectedKind === 'structure' ? state.selectedId : null,
    selectedIaslcId: state.selectedKind === 'iaslc' ? state.selectedIaslcId : null,
    hoveredId: state.hoveredId,
    showIaslc: state.regionId === 'chest' && state.showIaslc,
    vbTip: state.regionId === 'chest' && state.bronchMode === 'virtual' ? state.vbTip : null
  });

  if (state.regionId === 'chest') {
    bronchView.update({
      stationId: state.stationId,
      selectedId: state.selectedKind === 'structure' ? state.selectedId : null,
      hideLabels: isBlindBronch()
    });
    if (state.bronchMode === 'real') {
      syncRealBronchVideo(false);
    }
  }

  renderCompanionPanel();
  renderInspector();
}

function setSlice(z) {
  const clamped = Math.max(0, Math.min(99, Math.round(z)));
  if (clamped === state.slice) return;
  state.slice = clamped;
  syncAllViews();
}

function setHovered(id) {
  if (id === state.hoveredId) return;
  state.hoveredId = id;
  ctView.update({ hoveredId: id });
  thoraxView.update({ hoveredId: id });
}

function handleStructureSelection(id, options = {}) {
  if (quizManager.active && options.fromClick && state.quizSnapshot && !state.quizSnapshot.answered) {
    if (state.quizSnapshot.question?.kind === 'ct_segment') {
      quizManager.submitAnswer('ct_structure', id);
      return;
    }
  }
  const st = findStructureById(id);
  if (!st) return;
  state.selectedKind = 'structure';
  state.selectedId = id;
  state.selectedIaslcId = null;
  if (st.bronchStation && BRONCHOSCOPY_STATIONS[st.bronchStation]) {
    state.stationId = st.bronchStation;
  }
  if (options.jumpSlice) {
    state.slice = st.typicalZ;
    // 自动切至对应窗位
    const wantWin =
      state.regionId === 'chest'
        ? st.category === 'vessel' || st.category === 'organ'
          ? 'mediastinal'
          : 'lung'
        : st.win === 'mediastinal'
          ? 'mediastinal'
          : 'lung';
    if (state.windowMode !== wantWin) {
      state.windowMode = wantWin;
      el.windowModeGroup.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.win === wantWin);
      });
    }
  }
  syncAllViews();
  renderCatalog();
}

function handleIaslcSelection(id, options = {}) {
  if (quizManager.active && options.fromClick && state.quizSnapshot && !state.quizSnapshot.answered) {
    if (state.quizSnapshot.question?.kind === 'iaslc_node') {
      quizManager.submitAnswer('iaslc_node', id);
      return;
    }
  }
  const node = IASLC_BY_ID[id];
  if (!node) return;
  state.showIaslc = true;
  el.toggleIaslc.checked = true;
  state.selectedKind = 'iaslc';
  state.selectedIaslcId = id;
  if (options.jumpSlice) {
    state.slice = node.typicalZ;
  }
  syncAllViews();
  renderCatalog();
}

function selectStation(stationId, linkedStructureId) {
  const station = BRONCHOSCOPY_STATIONS[stationId];
  if (!station) return;
  state.stationId = stationId;
  state.slice = station.zLevel;
  if (linkedStructureId && STRUCTURE_BY_ID[linkedStructureId]) {
    state.selectedKind = 'structure';
    state.selectedId = linkedStructureId;
    state.selectedIaslcId = null;
  }
  syncAllViews();
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

let lastSyncedStationForVideo = null;
function syncRealBronchVideo(forceSeek = false) {
  const station = BRONCHOSCOPY_STATIONS[state.stationId];
  if (!station || !el.realBronchVideo) return;
  el.realBronchCaption.textContent = station.videoNote || station.tip;
  if (forceSeek || lastSyncedStationForVideo !== state.stationId) {
    lastSyncedStationForVideo = state.stationId;
    const targetTime = station.videoTime ?? 8.0;
    const doSeek = () => {
      try {
        el.realBronchVideo.currentTime = targetTime;
        el.realBronchTime.textContent = formatSec(targetTime);
      } catch {}
    };
    if (el.realBronchVideo.readyState >= 1) {
      doSeek();
    } else {
      el.realBronchVideo.addEventListener('loadedmetadata', doSeek, { once: true });
    }
  }
}

function setBronchMode(mode) {
  state.bronchMode = mode;
  el.bronchModeGroup.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.bmode === mode);
  });
  const isVirtual = mode === 'virtual';
  const isReal = mode === 'real';
  el.orificePanel.classList.toggle('hidden', isVirtual);
  el.orificeScopeWrap.classList.toggle('hidden', isReal);
  el.realBronchWrap.classList.toggle('hidden', !isReal);
  el.virtualPanel.classList.toggle('hidden', !isVirtual);
  virtualBronchView.setActive(isVirtual);

  if (isReal) {
    syncRealBronchVideo(true);
  } else if (el.realBronchVideo && !el.realBronchVideo.paused) {
    el.realBronchVideo.pause();
    el.btnRealPlayToggle.textContent = '▶ 播放实拍';
  }

  if (!isVirtual) {
    state.vbTip = null;
    syncAllViews();
  }
}

// ==================== Inspector ====================
function renderInspector() {
  if (isBlindCt() || isBlindBronch()) {
    el.inspCategory.textContent = '盲测进行中';
    el.inspCategory.className = 'cat-badge airway';
    el.inspTitle.textContent = '请根据上方题目完成点击定位';
    el.inspSubtitle.textContent = '答题后将自动揭示解剖解析与临床要点';
    el.inspNote.textContent = state.quizSnapshot?.question?.hint || '';
    el.inspMeta.innerHTML = '';
    el.btnJumpBestSlice.classList.add('hidden');
    return;
  }

  if (state.selectedKind === 'iaslc') {
    const n = IASLC_BY_ID[state.selectedIaslcId];
    if (!n) return;
    el.inspCategory.textContent = `IASLC 淋巴结 · ${IASLC_ZONES[n.zone]}`;
    el.inspCategory.className = 'cat-badge iaslc';
    el.inspTitle.textContent = n.nameZh;
    el.inspSubtitle.textContent = `${n.nameEn} (Station ${n.station})`;
    el.inspNote.textContent = `【解剖界限】${n.boundaries} 【临床要点】${n.clinicalNote}`;
    el.btnJumpBestSlice.classList.toggle('hidden', Math.abs(state.slice - n.typicalZ) <= 2);
    el.inspMeta.innerHTML = [
      `<span class="meta-pill">典型层面: <strong>#${n.typicalZ + 1}</strong> (#${n.zRange[0] + 1}–#${n.zRange[1] + 1})</span>`,
      `<span class="meta-pill">EBUS-TBNA: <strong>${n.ebusAccessible ? '常规可及 ✓' : '受限 / 推荐 EUS 或外科'}</strong></span>`
    ].join('');
    return;
  }

  const st = findStructureById(state.selectedId);
  if (!st) return;

  el.inspCategory.textContent = CATEGORY_LABELS[st.category] || '解剖结构';
  el.inspCategory.className = `cat-badge ${st.category}`;
  el.inspTitle.textContent = st.nameZh;
  el.inspSubtitle.textContent = `${st.nameEn} (${st.code})`;
  el.inspNote.textContent = st.clinicalNote;

  const isOutOfSlice = state.slice < st.zRange[0] || state.slice > st.zRange[1];
  el.btnJumpBestSlice.classList.toggle('hidden', !isOutOfSlice && Math.abs(state.slice - st.typicalZ) <= 2);

  const pills = [
    `<span class="meta-pill">典型层面: <strong>#${st.typicalZ + 1}</strong> (#${st.zRange[0] + 1}–#${st.zRange[1] + 1})</span>`
  ];
  if (st.lobe) pills.push(`<span class="meta-pill">肺叶: <strong>${st.lobe}</strong></span>`);
  if (st.bronchusCode) pills.push(`<span class="meta-pill">段支气管: <strong>${st.bronchusCode}</strong></span>`);
  if (st.bronchStation && BRONCHOSCOPY_STATIONS[st.bronchStation]) {
    pills.push(`<span class="meta-pill">气管镜视角: <strong>${BRONCHOSCOPY_STATIONS[st.bronchStation].shortName}</strong></span>`);
  }
  el.inspMeta.innerHTML = pills.join('');
}

// ==================== Quiz UI ====================
function renderQuizUI() {
  const snap = state.quizSnapshot;
  const active = Boolean(snap && snap.active);
  el.quizBanner.classList.toggle('hidden', !active);
  el.btnQuizMode.classList.toggle('active', active);
  if (!active) return;

  el.quizScore.textContent = `得分 ${snap.stats.correct}/${snap.stats.total} (${snap.stats.accuracy}%) · 连对 ${snap.stats.streak}`;
  el.quizPrompt.className = 'quiz-prompt';

  if (snap.feedback) {
    if (snap.feedback.isCorrect) {
      el.quizPrompt.classList.add('correct');
      el.quizPrompt.textContent = `✓ 回答正确！${snap.feedback.targetName}`;
    } else {
      el.quizPrompt.classList.add('wrong');
      el.quizPrompt.textContent = `✕ 定位偏差（你点选了：${snap.feedback.clickedName}，正确为：${snap.feedback.targetName}）`;
    }
    el.quizHint.textContent = snap.feedback.clinicalNote;
  } else if (snap.question) {
    el.quizPrompt.textContent = snap.question.prompt;
    el.quizHint.textContent = snap.question.hint;
  }
}

el.btnQuizMode.addEventListener('click', () => {
  if (quizManager.active) {
    quizManager.stop();
  } else {
    quizManager.start('mixed');
  }
});

el.btnQuizExit.addEventListener('click', () => quizManager.stop());
el.btnQuizNext.addEventListener('click', () => quizManager.nextQuestion());

el.quizTrackGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.quizTrackGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  quizManager.setTrack(btn.dataset.track);
});

// ==================== Controls Wiring ====================
el.sliceSlider.addEventListener('input', (e) => setSlice(Number(e.target.value)));
el.btnSlicePrev.addEventListener('click', () => setSlice(state.slice - 1));
el.btnSliceNext.addEventListener('click', () => setSlice(state.slice + 1));

el.landmarkBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.landmark-btn');
  if (!btn) return;
  setSlice(Number(btn.dataset.slice));
});

el.windowModeGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.windowModeGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.windowMode = btn.dataset.win;
  syncAllViews();
});

el.longitudinalModeGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.longitudinalModeGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  const mode = btn.dataset.mode;
  thoraxView.setMode(mode);
  el.threeDTools.classList.toggle('hidden', mode !== '3d');
  el.thoraxHint.textContent =
    mode === '3d'
      ? '拖拽旋转真实 3D 胸廓体渲染 · 滚轮缩放 · 点击支气管节点定位肺段'
      : '真实 CT 多平面重建 (MPR/MinIP) · 上下拖拽青色线实时同步横切面';
});

el.threeDTools.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip-btn');
  if (!btn) return;
  el.threeDTools.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  thoraxView.setCameraPreset(btn.dataset.cam);
});

el.toggleIaslc.addEventListener('change', (e) => {
  state.showIaslc = e.target.checked;
  syncAllViews();
});

el.toggleOverlay.addEventListener('change', (e) => {
  state.showOverlay = e.target.checked;
  syncAllViews();
});

el.toggleLabels.addEventListener('change', (e) => {
  state.showLabels = e.target.checked;
  syncAllViews();
});

el.bronchModeGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  setBronchMode(btn.dataset.bmode);
});

el.btnRealPlayToggle.addEventListener('click', () => {
  if (!el.realBronchVideo) return;
  if (el.realBronchVideo.paused) {
    el.realBronchVideo.play().catch(() => {});
    el.btnRealPlayToggle.textContent = '⏸ 暂停';
  } else {
    el.realBronchVideo.pause();
    el.btnRealPlayToggle.textContent = '▶ 播放实拍';
  }
});

el.btnRealPrev2s.addEventListener('click', () => {
  if (!el.realBronchVideo) return;
  el.realBronchVideo.currentTime = Math.max(0, el.realBronchVideo.currentTime - 2);
  el.realBronchTime.textContent = formatSec(el.realBronchVideo.currentTime);
});

el.btnRealNext2s.addEventListener('click', () => {
  if (!el.realBronchVideo) return;
  el.realBronchVideo.currentTime = Math.min(el.realBronchVideo.duration || 97, el.realBronchVideo.currentTime + 2);
  el.realBronchTime.textContent = formatSec(el.realBronchVideo.currentTime);
});

el.realBronchVideo.addEventListener('timeupdate', () => {
  el.realBronchTime.textContent = formatSec(el.realBronchVideo.currentTime);
});

el.btnVbForward.addEventListener('click', () => virtualBronchView.step(0.14));
el.btnVbBack.addEventListener('click', () => virtualBronchView.step(-0.14));
el.btnVbRotL.addEventListener('click', () => virtualBronchView.rotate(-Math.PI / 6));
el.btnVbRotR.addEventListener('click', () => virtualBronchView.rotate(Math.PI / 6));

document.querySelectorAll('[data-fly]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setBronchMode('virtual');
    virtualBronchView.flyToTarget(btn.dataset.fly);
  });
});

el.btnJumpBestSlice.addEventListener('click', () => {
  if (state.selectedKind === 'iaslc') {
    const n = IASLC_BY_ID[state.selectedIaslcId];
    if (n) setSlice(n.typicalZ);
  } else {
    const st = findStructureById(state.selectedId);
    if (st) setSlice(st.typicalZ);
  }
});

// 部位切换与副屏对照卡片点击
el.regionBar.addEventListener('click', (e) => {
  const pill = e.target.closest('.region-pill');
  if (!pill) return;
  switchRegion(pill.dataset.region);
});

el.companionGrid.addEventListener('click', (e) => {
  const card = e.target.closest('.companion-card');
  if (!card || !card.dataset.compId) return;
  handleStructureSelection(card.dataset.compId, { jumpSlice: true });
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement === el.searchInput) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    setSlice(state.slice - 1);
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    setSlice(state.slice + 1);
  }
});

// ==================== Search (Structures + IASLC 1–14) ====================
el.searchInput.addEventListener('input', () => {
  const q = el.searchInput.value.trim().toLowerCase();
  if (!q) {
    el.searchDropdown.classList.add('hidden');
    return;
  }

  const structMatches = getAllActiveStructures().filter(
    (s) =>
      s.nameZh.toLowerCase().includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      (s.bronchusCode && s.bronchusCode.toLowerCase().includes(q)) ||
      (s.lobe && s.lobe.toLowerCase().includes(q))
  ).map((s) => ({
    kind: 'structure',
    id: s.id,
    title: s.nameZh,
    sub: `${s.code} · ${s.nameEn}`,
    badge: (CATEGORY_LABELS[s.category] || '解剖').split(' ')[0],
    badgeClass: s.category
  }));

  const iaslcMatches =
    state.regionId === 'chest'
      ? IASLC_NODES.filter(
          (n) =>
            n.station.toLowerCase().includes(q) ||
            n.nameZh.toLowerCase().includes(q) ||
            n.nameEn.toLowerCase().includes(q) ||
            'iaslc'.includes(q) ||
            '淋巴结'.includes(q)
        ).map((n) => ({
          kind: 'iaslc',
          id: n.id,
          title: n.nameZh,
          sub: `IASLC ${n.station} · ${n.ebusAccessible ? 'EBUS可及' : 'EUS/外科'}`,
          badge: 'IASLC',
          badgeClass: 'iaslc'
        }))
      : [];

  const matches = [...iaslcMatches, ...structMatches].slice(0, 14);
  if (matches.length === 0) {
    el.searchDropdown.innerHTML = '<div class="search-item"><span class="search-item-sub">未找到匹配的解剖结构或淋巴结</span></div>';
  } else {
    el.searchDropdown.innerHTML = matches
      .map(
        (m) => `
        <div class="search-item" data-kind="${m.kind}" data-id="${m.id}">
          <div class="search-item-main">
            <span class="search-item-name">${m.title}</span>
            <span class="search-item-sub">${m.sub}</span>
          </div>
          <span class="cat-badge ${m.badgeClass}">${m.badge}</span>
        </div>`
      )
      .join('');
  }
  el.searchDropdown.classList.remove('hidden');
});

el.searchDropdown.addEventListener('click', (e) => {
  const item = e.target.closest('.search-item');
  if (!item || !item.dataset.id) return;
  if (item.dataset.kind === 'iaslc') {
    handleIaslcSelection(item.dataset.id, { jumpSlice: true });
  } else {
    handleStructureSelection(item.dataset.id, { jumpSlice: true });
  }
  el.searchDropdown.classList.add('hidden');
  el.searchInput.value = '';
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) {
    el.searchDropdown.classList.add('hidden');
  }
});

// ==================== Catalog Drawer ====================
function renderCatalog() {
  if (state.catalogFilter === 'iaslc') {
    el.catalogList.innerHTML = IASLC_NODES.map(
      (n) => `
      <div class="catalog-item ${state.selectedKind === 'iaslc' && n.id === state.selectedIaslcId ? 'active' : ''}" data-kind="iaslc" data-id="${n.id}">
        <div class="catalog-item-left">
          <span class="color-dot" style="background:${n.color}"></span>
          <div>
            <div class="search-item-name">${n.nameZh}</div>
            <div class="search-item-sub">${IASLC_ZONES[n.zone]} · ${n.ebusAccessible ? 'EBUS可及' : 'EUS/外科'}</div>
          </div>
        </div>
        <span class="badge badge-muted">#${n.typicalZ + 1}</span>
      </div>`
    ).join('');
    return;
  }

  const activeList = getAllActiveStructures();
  const list =
    state.catalogFilter === 'all'
      ? activeList
      : activeList.filter((s) => s.category === state.catalogFilter);

  el.catalogList.innerHTML = list
    .map(
      (s) => `
      <div class="catalog-item ${state.selectedKind === 'structure' && s.id === state.selectedId ? 'active' : ''}" data-kind="structure" data-id="${s.id}">
        <div class="catalog-item-left">
          <span class="color-dot" style="background:${s.color}"></span>
          <div>
            <div class="search-item-name">${s.nameZh}</div>
            <div class="search-item-sub">${s.code}${s.lobe ? ' · ' + s.lobe : ''}</div>
          </div>
        </div>
        <span class="badge badge-muted">#${s.typicalZ + 1}</span>
      </div>`
    )
    .join('');
}

function toggleCatalog(open) {
  el.catalogDrawer.classList.toggle('hidden', !open);
  el.catalogDrawer.setAttribute('aria-hidden', String(!open));
  if (open) renderCatalog();
}

el.btnCatalog.addEventListener('click', () => toggleCatalog(true));
el.btnCloseCatalog.addEventListener('click', () => toggleCatalog(false));
el.catalogBackdrop.addEventListener('click', () => toggleCatalog(false));

el.catalogTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  el.catalogTabs.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  state.catalogFilter = btn.dataset.cat;
  renderCatalog();
});

el.catalogList.addEventListener('click', (e) => {
  const item = e.target.closest('.catalog-item');
  if (!item) return;
  if (item.dataset.kind === 'iaslc') {
    handleIaslcSelection(item.dataset.id, { jumpSlice: true });
  } else {
    handleStructureSelection(item.dataset.id, { jumpSlice: true });
  }
  toggleCatalog(false);
});

// ==================== Real Anonymized CT Modal ====================
function updateRealCtModalStatus() {
  const info = state.useRealCt ? realCtLoader.getInfo() : null;
  if (info) {
    el.realCtStatusBox.innerHTML = `当前数据源：<strong>${info.name}</strong>（${info.source} · ${info.sliceCount} 层）`;
    el.btnUseBuiltInCt.classList.remove('hidden');
  } else {
    el.realCtStatusBox.innerHTML = '当前数据源：<strong>内置参数化标准胸部 CT 引擎</strong>（100 层，全结构 Labelmap）';
    el.btnUseBuiltInCt.classList.add('hidden');
  }
}

el.btnRealCt.addEventListener('click', () => {
  updateRealCtModalStatus();
  el.realCtModal.classList.remove('hidden');
});
el.btnCloseRealCt.addEventListener('click', () => el.realCtModal.classList.add('hidden'));
el.realCtBackdrop.addEventListener('click', () => el.realCtModal.classList.add('hidden'));

el.realCtFolderInput.addEventListener('change', async (e) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;
  try {
    await realCtLoader.loadFromFileList(files);
    state.useRealCt = true;
    updateRealCtModalStatus();
    syncAllViews();
  } catch (err) {
    el.realCtStatusBox.innerHTML = `<span style="color:#fda4af">导入失败：${err.message}</span>`;
  } finally {
    el.realCtFolderInput.value = '';
  }
});

el.btnUseBuiltInCt.addEventListener('click', () => {
  state.useRealCt = false;
  updateRealCtModalStatus();
  syncAllViews();
});

// ==================== Mobile Split-View Live Sync Tabs ====================
const workstationEl = document.querySelector('.workstation');
function setMobileLayout(layout) {
  if (!workstationEl || !layout) return;
  workstationEl.dataset.mobileLayout = layout;
  document.querySelectorAll('.mobile-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.layout === layout);
  });
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
    syncAllViews();
  }, 30);
}
if (workstationEl) {
  workstationEl.dataset.mobileLayout = 'split-3d';
}

document.querySelectorAll('.mobile-tab').forEach((tab) => {
  tab.addEventListener('click', () => setMobileLayout(tab.dataset.layout));
});

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  el.btnInstallPwa.classList.remove('hidden');
});

el.btnInstallPwa.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  el.btnInstallPwa.classList.add('hidden');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// 启动时自动检测静态真实 CT 数据包，若存在则自动启用
(async () => {
  const loaded = await realCtLoader.tryAutoLoadStatic();
  if (loaded) state.useRealCt = true;
  syncAllViews();
})();
