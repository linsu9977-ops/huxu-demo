/* ============================================================
   护理评估量表 · 逐条目计分
   作用：Braden / Morse / NRS2002 的条目、计分、分级、措施引用
   约束：
   1. 阈值只在本文件与 qc.js 中；measures.json 只读，不复制阈值。
   2. 措施文本不手写：按 measure_id 从 KB.measures / QC_DATA.measures 读取。
   3. 所有结果仅用于模拟教学，不替代护士判断。
   ============================================================ */
(function () {
  "use strict";

  function findMeasureSource(id, tool) {
    var lists = [];
    if (window.KB && Array.isArray(window.KB.measures)) lists.push(window.KB.measures);
    if (window.QC_DATA && Array.isArray(window.QC_DATA.measures)) lists.push(window.QC_DATA.measures);
    for (var i = 0; i < lists.length; i++) {
      var hit = lists[i].filter(function (m) {
        return m && (m.measure_id === id || m.id === id || (tool && m.tool === tool));
      })[0];
      if (hit) return hit;
    }
    return null;
  }

  var DEFS = [
    {
      id: "M-BRADEN",
      tool: "Braden",
      scoring: "sum",
      items: [
        { key: "sensory", label: "感知能力", options: [
          { v: 1, t: "完全受限" }, { v: 2, t: "非常受限" }, { v: 3, t: "轻度受限" }, { v: 4, t: "未受损" }
        ] },
        { key: "moisture", label: "潮湿程度", options: [
          { v: 1, t: "持续潮湿" }, { v: 2, t: "非常潮湿" }, { v: 3, t: "偶尔潮湿" }, { v: 4, t: "罕见潮湿" }
        ] },
        { key: "activity", label: "活动能力", options: [
          { v: 1, t: "卧床" }, { v: 2, t: "坐椅" }, { v: 3, t: "偶尔步行" }, { v: 4, t: "经常步行" }
        ] },
        { key: "mobility", label: "移动能力", options: [
          { v: 1, t: "完全不能移动" }, { v: 2, t: "严重受限" }, { v: 3, t: "轻度受限" }, { v: 4, t: "不受限" }
        ] },
        { key: "nutrition", label: "营养摄取", options: [
          { v: 1, t: "非常差" }, { v: 2, t: "可能不足" }, { v: 3, t: "充足" }, { v: 4, t: "非常好" }
        ] },
        { key: "friction", label: "摩擦力/剪切力", options: [
          { v: 1, t: "存在问题" }, { v: 2, t: "潜在问题" }, { v: 3, t: "无明显问题" }
        ] }
      ],
      levels: [
        { max: 12, level: "high", levelLabel: "高风险", measure_id: "M-BRADEN", reassess_hours: 24 },
        { max: 18, level: "medium", levelLabel: "中风险", measure_id: "M-BRADEN", reassess_hours: 48 },
        { max: 23, level: "low", levelLabel: "低风险", measure_id: "M-BRADEN", reassess_hours: 0 }
      ]
    },
    {
      id: "M-MORSE",
      tool: "Morse",
      scoring: "sum",
      items: [
        { key: "history", label: "跌倒史", options: [
          { v: 0, t: "无" }, { v: 25, t: "有" }
        ] },
        { key: "secondary", label: "二次诊断", options: [
          { v: 0, t: "无" }, { v: 15, t: "有" }
        ] },
        { key: "aid", label: "行走辅助", options: [
          { v: 0, t: "无/卧床/轮椅" }, { v: 15, t: "拐杖/手杖/助行器" }, { v: 30, t: "扶家具" }
        ] },
        { key: "iv", label: "静脉输液/肝素锁", options: [
          { v: 0, t: "无" }, { v: 20, t: "有" }
        ] },
        { key: "gait", label: "步态", options: [
          { v: 0, t: "正常/卧床/不能行走" }, { v: 10, t: "虚弱" }, { v: 20, t: "步态异常" }
        ] },
        { key: "mental", label: "精神状态", options: [
          { v: 0, t: "正确认识自身能力" }, { v: 15, t: "高估/忘记限制" }
        ] }
      ],
      levels: [
        { min: 45, level: "high", levelLabel: "高风险", measure_id: "M-MORSE", reassess_hours: 24 },
        { min: 25, max: 44, level: "medium", levelLabel: "中风险", measure_id: "M-MORSE", reassess_hours: 48 },
        { max: 24, level: "low", levelLabel: "低风险", measure_id: "M-MORSE", reassess_hours: 0 }
      ]
    },
    {
      id: "M-NRS2002",
      tool: "NRS2002",
      scoring: "sum",
      items: [
        { key: "nutrition", label: "营养状态受损", options: [
          { v: 0, t: "无" }, { v: 1, t: "轻度" }, { v: 2, t: "中度" }, { v: 3, t: "重度" }
        ] },
        { key: "severity", label: "疾病严重程度", options: [
          { v: 0, t: "无" }, { v: 1, t: "轻度" }, { v: 2, t: "中度" }, { v: 3, t: "重度" }
        ] },
        { key: "age", label: "年龄≥70岁", options: [
          { v: 0, t: "否" }, { v: 1, t: "是" }
        ] }
      ],
      levels: [
        { min: 5, level: "high", levelLabel: "高风险", measure_id: "M-NRS2002", reassess_hours: 24 },
        { min: 3, max: 4, level: "medium", levelLabel: "中风险", measure_id: "M-NRS2002", reassess_hours: 48 },
        { max: 2, level: "low", levelLabel: "低风险", measure_id: "M-NRS2002", reassess_hours: 0 }
      ]
    }
  ];

  function hydrate(def) {
    def.levels.forEach(function (level) {
      if (level.level === "low") {
        level.measures = [];
        return;
      }
      var source = findMeasureSource(level.measure_id, def.tool);
      level.measures = source && Array.isArray(source.measures) ? source.measures.slice() : [];
    });
    return def;
  }

  DEFS.forEach(hydrate);

  function get(id) {
    return DEFS.filter(function (d) { return d.id === id; })[0] || null;
  }

  function all() {
    return DEFS.slice();
  }

  function levelFor(def, score) {
    for (var i = 0; i < def.levels.length; i++) {
      var level = def.levels[i];
      if (level.min !== undefined && score < level.min) continue;
      if (level.max !== undefined && score > level.max) continue;
      return level;
    }
    return null;
  }

  function score(id, answers) {
    var def = get(id);
    if (!def) throw new Error("未知量表：" + id);
    answers = answers || {};
    var total = 0;
    var missing = [];
    var hit = [];
    def.items.forEach(function (item) {
      var raw = answers[item.key];
      var chosen = null;
      item.options.forEach(function (opt) {
        if (String(opt.v) === String(raw)) chosen = opt;
      });
      if (!chosen) {
        missing.push(item.label);
        return;
      }
      total += Number(chosen.v);
      if (Number(chosen.v) > 0) {
        hit.push({ key: item.key, label: item.label, score: Number(chosen.v), text: chosen.t });
      }
    });
    var complete = missing.length === 0;
    var level = complete ? levelFor(def, total) : null;
    return {
      id: def.id,
      tool: def.tool,
      complete: complete,
      answered: def.items.length - missing.length,
      totalItems: def.items.length,
      score: complete ? total : null,
      level: level ? level.level : null,
      levelLabel: level ? level.levelLabel : "未评估",
      missingItems: missing,
      hitItems: hit,
      measures: level ? level.measures.slice() : [],
      reassessHours: level ? level.reassess_hours : 0
    };
  }

  function results(scaleAnswers) {
    return DEFS.map(function (def) {
      return score(def.id, (scaleAnswers || {})[def.id] || {});
    });
  }

  function fieldFor(id) {
    if (id === "M-BRADEN") return "pressureRisk";
    if (id === "M-MORSE") return "fallRisk";
    if (id === "M-NRS2002") return "nutritionRisk";
    return null;
  }

  function resultText(result) {
    if (!result.complete) {
      return result.tool + " 未评估" + (result.missingItems.length ? "（还差 " + result.missingItems.length + " 项）" : "");
    }
    return result.tool + " " + result.score + " 分（" + result.levelLabel + "）";
  }

  window.Scales = {
    get: get,
    all: all,
    score: score,
    results: results,
    fieldFor: fieldFor,
    resultText: resultText
  };
})();
