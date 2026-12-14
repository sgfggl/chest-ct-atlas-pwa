// 隐藏标注「肺段 / 气管镜开口 / IASLC 淋巴结」盲测教学引擎
import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from '../data/anatomy-data.js';
import { BRONCHOSCOPY_STATIONS } from '../data/bronchoscopy-data.js';
import { IASLC_NODES, IASLC_BY_ID } from '../data/iaslc-nodes.js';

const SEGMENTS = ANATOMY_STRUCTURES.filter((s) => s.category === 'segment');

// 收集所有带肺段映射的气管镜开口题库
const BRONCH_QUESTIONS = [];
Object.values(BRONCHOSCOPY_STATIONS).forEach((st) => {
  st.orifices.forEach((o) => {
    if (!o.targetStation && o.structureId && STRUCTURE_BY_ID[o.structureId]) {
      BRONCH_QUESTIONS.push({
        stationId: st.id,
        stationName: st.nameZh,
        orificeId: o.id,
        structureId: o.structureId,
        code: o.code,
        label: o.label
      });
    }
  });
});

export class QuizManager {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.active = false;
    this.track = 'mixed'; // 'mixed' | 'ct_segment' | 'bronch_orifice' | 'iaslc_node'
    this.currentQuestion = null;
    this.answered = false;
    this.stats = {
      correct: 0,
      total: 0,
      streak: 0
    };
  }

  start(track = 'mixed') {
    this.active = true;
    this.track = track;
    this.nextQuestion();
  }

  stop() {
    this.active = false;
    this.currentQuestion = null;
    this.answered = false;
    this.callbacks.onQuizStateChange(this.getSnapshot());
  }

  setTrack(track) {
    this.track = track;
    if (this.active) this.nextQuestion();
  }

  nextQuestion() {
    this.answered = false;
    let kind = this.track;
    if (kind === 'mixed') {
      const pool = ['ct_segment', 'bronch_orifice', 'iaslc_node'];
      kind = pool[Math.floor(Math.random() * pool.length)];
    }

    if (kind === 'ct_segment') {
      const target = SEGMENTS[Math.floor(Math.random() * SEGMENTS.length)];
      this.currentQuestion = {
        kind,
        targetId: target.id,
        slice: target.typicalZ,
        stationId: target.bronchStation,
        prompt: `请在 CT 横切面上点击定位：${target.nameZh} (${target.code})`,
        hint: `提示：位于${target.lobe}，已自动切至该肺段所在层面，标注已隐藏。`
      };
    } else if (kind === 'bronch_orifice') {
      const q = BRONCH_QUESTIONS[Math.floor(Math.random() * BRONCH_QUESTIONS.length)];
      const st = STRUCTURE_BY_ID[q.structureId];
      this.currentQuestion = {
        kind,
        targetId: q.structureId,
        targetOrificeId: q.orificeId,
        stationId: q.stationId,
        slice: st.typicalZ,
        prompt: `请在【${q.stationName}】气管镜视野中点击：${st.nameZh} (${q.code})`,
        hint: '提示：气管镜开口文字已隐藏，请根据 12点(前)/6点(后) 解剖方位判断。'
      };
    } else {
      const node = IASLC_NODES[Math.floor(Math.random() * IASLC_NODES.length)];
      this.currentQuestion = {
        kind: 'iaslc_node',
        targetId: node.id,
        slice: node.typicalZ,
        stationId: 'carina',
        prompt: `请在 CT 横切面上点击定位：IASLC ${node.station} 组（${node.nameZh.split('·')[1]?.trim() || node.nameZh}）`,
        hint: '提示：已开启 IASLC 淋巴结轮廓并隐藏组号，请结合大血管与气道标志判断。'
      };
    }

    this.callbacks.onQuizStateChange(this.getSnapshot());
  }

  submitAnswer(sourceKind, clickedId) {
    if (!this.active || !this.currentQuestion || this.answered) return null;
    const q = this.currentQuestion;

    // 只校验与当前题目匹配的交互来源
    if (q.kind === 'ct_segment' && sourceKind !== 'ct_structure') return null;
    if (q.kind === 'bronch_orifice' && sourceKind !== 'bronch_orifice') return null;
    if (q.kind === 'iaslc_node' && sourceKind !== 'iaslc_node') return null;

    this.answered = true;
    this.stats.total++;
    const isCorrect = clickedId === q.targetId;
    if (isCorrect) {
      this.stats.correct++;
      this.stats.streak++;
    } else {
      this.stats.streak = 0;
    }

    const targetObj =
      q.kind === 'iaslc_node' ? IASLC_BY_ID[q.targetId] : STRUCTURE_BY_ID[q.targetId];
    const clickedObj =
      q.kind === 'iaslc_node' ? IASLC_BY_ID[clickedId] : STRUCTURE_BY_ID[clickedId];

    const feedback = {
      isCorrect,
      targetName: targetObj ? targetObj.nameZh : q.targetId,
      clickedName: clickedObj ? clickedObj.nameZh : '未命中目标区域',
      clinicalNote: targetObj ? targetObj.clinicalNote : ''
    };

    this.callbacks.onQuizStateChange(this.getSnapshot(feedback));
    return feedback;
  }

  getSnapshot(feedback = null) {
    const acc = this.stats.total ? Math.round((this.stats.correct / this.stats.total) * 100) : 0;
    return {
      active: this.active,
      track: this.track,
      question: this.currentQuestion,
      answered: this.answered,
      stats: { ...this.stats, accuracy: acc },
      feedback
    };
  }
}
