/* ============================================================
   护理文书智能质控助手 · 纯前端演示版
   界面控制：路由、状态、工作台、文书编辑、质控、知识库、评测
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.QC_DATA;
  var QC = window.QC;
  var EVAL = window.EVAL;
  var Charts = window.Charts;
  var esc = Charts.esc;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var DEFAULT_CLOCK = "2026-11-18T12:00";
  var DELETE_RECORD_CONFIRM = "删除将移除整条记录（含字段与签名），不可恢复，确认删除？";

  /* 静态演示：无本地 AI 代理时只启用规则/知识/诊断/计划/质控能力 */
  var HEALTH_TIMEOUT_MS = 1500;
  var STATIC_AI_TIP = "静态演示版不可用，本地运行可启用";
  var STATIC_AI_ACTIONS = {
    "ai-qc": true,
    "ai-settings": true,
    "ai-test": true,
    "run-ai-eval": true,
    "generate": true
  };

  /* 补正助手：严格白名单。只有这 5 条规则显示「补正草稿」。 */
  var CORRECTION_RULES = { N02: true, N03: true, N16: true, E03: true, D03: true };
  var CORRECTION_STORAGE_PREFIX = "qc.corrections.";
  var CORRECTION_OPERATOR_KEY = "qc.correction.operator";
  var correctionCtx = null;

  /* 计划执行：只把已勾选措施转成记录草稿；观察/评价由护士填写，可撤销、留痕 */
  var PLAN_EXEC_STORAGE_PREFIX = "qc.planExec.";
  var PLAN_EXEC_OPERATOR_KEY = "qc.planExec.operator";
  var planExecCtx = null;

  /* 措施与医嘱的关键词关联（仅用于校验执行时间下限，不做临床判断） */
  var PLAN_ORDER_TERMS = [
    ["氧", "吸氧", "给氧", "氧疗", "鼻导管"],
    ["利尿", "呋塞米", "螺内酯", "氢氯噻嗪"],
    ["体重", "测体重", "秤"],
    ["出入量", "液体限制", "限液", "液体入量", "液体"],
    ["低盐", "限钠", "钠盐", "盐"],
    ["洋地黄", "地高辛", "心率", "心律"],
    ["钾", "补钾", "氯化钾"],
    ["硝酸甘油", "硝酸酯", "心绞痛"],
    ["心电", "心电图"],
    ["阿司匹林", "氯吡格雷", "抗血小板", "抗栓"],
    ["他汀", "阿托伐他汀", "瑞舒伐他汀", "调脂"],
    ["美托洛尔", "β受体", "倍他乐克"],
    ["穿刺", "桡动脉", "压迫", "制动"],
    ["镇痛", "吗啡", "哌替啶", "疼痛"],
    ["抗感染", "抗生素", "头孢", "曲松"],
    ["血糖", "胰岛素", "降糖"],
    ["抗凝", "肝素", "华法林"],
    ["雾化", "吸入"],
    ["导尿", "尿管"],
    ["鼻饲", "胃管"],
    ["灌肠", "排便", "便秘"],
    ["营养", "饮食"]
  ];

  /* ---------- 图标 ---------- */
  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-6"/><path d="M22 20H2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="m22 4-10 10-3-3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    activity: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h4"/>',
    sparkles: '<path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
    filter: '<path d="M4 5h16l-6 7v5l-4 2v-7z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };

  function icon(name, size) {
    return '<svg class="icon" width="' + (size || 18) + '" height="' + (size || 18) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || "") + '</svg>';
  }

  /* ---------- 状态 ---------- */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  function deepClone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  /* ---------- 自定义病例（仅本机 localStorage，绝不写入 data.js / evalSet） ---------- */
  var CUSTOM_CASES_KEY = "qc.customCases";

  function readCustomCases() {
    var list = readJSON(CUSTOM_CASES_KEY, []);
    if (!Array.isArray(list)) return [];
    return list.filter(function (c) {
      return c && typeof c.id === "string" && c.id.indexOf("CUSTOM-") === 0;
    });
  }

  function writeCustomCases(list) {
    writeJSON(CUSTOM_CASES_KEY, Array.isArray(list) ? list : []);
  }

  function allCases() {
    var custom = readCustomCases();
    return custom.length ? DATA.cases.concat(custom) : DATA.cases.slice();
  }

  /* 首次打开（localStorage 为空）默认选中演示病例 DEMO-WU；已有的选择优先。 */
  function defaultCaseId() {
    if (window.DEMO_CASE_WU && window.DEMO_CASE_WU.id) return window.DEMO_CASE_WU.id;
    return DATA.cases[0].id;
  }

  var State = {
    route: parseRoute(),
    theme: localStorage.getItem("qc.theme") || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    caseId: localStorage.getItem("qc.caseId") || defaultCaseId(),
    docType: localStorage.getItem("qc.docType") || "nursing",
    docs: readJSON("qc.docs", {}),
    findingState: readJSON("qc.findingState", {}),
    clock: localStorage.getItem("qc.clock") || DEFAULT_CLOCK,
    evalResults: null,
    aiEvalResults: null,
    aiEvalRunning: false,
    aiReviewResults: null,
    lastQC: null,
    qcFilter: "all",
    qualitySev: "all",
    qualityCase: "all",
    kbQuery: "",
    kbScenario: "all",
    kbType: "all",
    kbTab: localStorage.getItem("qc.kbTab") || "cards",
    caseFilter: "all",
    caseQuery: "",
    intakeText: "",
    intakeFindings: null,
    intakeMeta: null,
    intakeAnalysis: null,
    editingRecordId: null,
    selectedRecordId: null,
    selectedRecordScope: "",
    pendingDraft: null,
    lastRouteKey: "",
    toastTimer: null,
    ai: { available: false, configured: false, mock: false, provider: "", model: "", checked: false },
    aiEnabled: localStorage.getItem("qc.aiEnabled") !== "0",
    aiBusy: false,
    aiAbort: null,
    aiFindings: [],
    aiFindingsKey: null,
    aiUncertainties: [],
    aiFocus: [],
    aiInstruction: "",
    aiBlocked: []
  };

  var qcTimer = null;
  var kbTimer = null;
  var caseTimer = null;
  var ivCalcLast = null;

  /* ---------- 路由 ---------- */
  function parseRoute() {
    var h = (location.hash || "#/dashboard").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    var page = parts[0] || "dashboard";
    if (page === "workspace") {
      return { page: "workspace", caseId: parts[1] || null, docType: parts[2] || "nursing" };
    }
    return { page: page };
  }

  function routeKey(r) {
    return r.page + "|" + (r.caseId || "") + "|" + (r.docType || "");
  }

  function navigate(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  function goWorkspace(caseId, docType) {
    var id = caseId || State.caseId;
    var dt = docType || State.docType;
    State.caseId = id;
    State.docType = dt;
    localStorage.setItem("qc.caseId", id);
    localStorage.setItem("qc.docType", dt);
    navigate("#/workspace/" + id + "/" + dt);
  }

  /* ---------- 通用格式化 ---------- */
  function fmtDT(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return (d.getMonth() + 1) + "-" + String(d.getDate()).padStart(2, "0") + " " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function fmtFullDT(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0") + " " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function fmtHM(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function relativeDue(iso) {
    var diff = (new Date(iso).getTime() - new Date(State.clock).getTime()) / 3600000;
    if (diff < -24) return "逾期 " + Math.abs(diff / 24).toFixed(1) + " 天";
    if (diff < 0) return "逾期 " + Math.abs(diff).toFixed(1) + " 小时";
    if (diff < 4) return diff.toFixed(1) + " 小时后";
    if (diff < 48) return Math.round(diff) + " 小时后";
    return fmtDT(iso);
  }

  function taskStatus(due, now) {
    var diff = (new Date(due).getTime() - new Date(now).getTime()) / 3600000;
    if (diff < 0) return "overdue";
    if (diff <= 4) return "soon";
    return "pending";
  }

  function caseById(id) {
    return allCases().filter(function (c) { return c.id === id; })[0] || DATA.cases[0];
  }

  function docKey(caseId, docType) { return caseId + ":" + docType; }

  function getDoc(caseId, docType) {
    var key = docKey(caseId, docType);
    if (!State.docs[key]) {
      State.docs[key] = deepClone(caseById(caseId).documents[docType]);
    }
    if (docType === "nursing" && window.NursingRecords) {
      State.docs[key] = window.NursingRecords.normalizeDoc(State.docs[key]);
      /* 用户已删空全部记录时，不让 normalizeDoc 由 legacy fields 复活一条记录。 */
      if (State.docs[key].records_deleted_all) State.docs[key].records = [];
      hydratePlanExecProvenance(caseId, State.docs[key]);
    }
    return State.docs[key];
  }

  function saveDocs() { writeJSON("qc.docs", State.docs); }
  function saveFindingState() { writeJSON("qc.findingState", State.findingState); }

  /* ---------- 护理记录选中态（仅会话内；切换病例时清空） ---------- */
  function nursingRecordScope(caseId) { return caseId + ":nursing"; }

  function syncRecordSelection(caseId, doc) {
    var scope = nursingRecordScope(caseId);
    if (State.selectedRecordScope !== scope) {
      State.selectedRecordScope = scope;
      State.selectedRecordId = null;
    }
    var records = (doc && doc.records) || [];
    var exists = records.filter(function (r) { return r.record_id === State.selectedRecordId; })[0];
    if (!exists) State.selectedRecordId = records.length ? records[0].record_id : null;
    return State.selectedRecordId;
  }

  /* ---------- 护理诊断：勾选状态（localStorage["qc.dx." + caseId]） ---------- */
  function dxKey(caseId) { return "qc.dx." + caseId; }

  function dxCatalog() {
    return Object.prototype.toString.call(window.DIAGNOSES) === "[object Array]" ? window.DIAGNOSES : [];
  }

  function readDxSelection(caseId) {
    var raw = readJSON(dxKey(caseId), []);
    if (Object.prototype.toString.call(raw) !== "[object Array]") return [];
    var known = {};
    dxCatalog().forEach(function (d) { known[d.id] = true; });
    return raw.filter(function (id, i) {
      return typeof id === "string" && known[id] && raw.indexOf(id) === i;
    });
  }

  function writeDxSelection(caseId, ids) {
    writeJSON(dxKey(caseId), ids || []);
  }

  /* ---------- 护理计划：措施勾选状态（localStorage["qc.plan." + caseId]） ---------- */
  function planKey(caseId) { return "qc.plan." + caseId; }

  function measuresCatalog() {
    return Object.prototype.toString.call(window.MEASURES) === "[object Array]" ? window.MEASURES : [];
  }

  function readPlanSelection(caseId) {
    var raw = readJSON(planKey(caseId), []);
    if (Object.prototype.toString.call(raw) !== "[object Array]") return [];
    var known = {};
    measuresCatalog().forEach(function (m) { known[m.id] = true; });
    return raw.filter(function (id, i) {
      return typeof id === "string" && known[id] && raw.indexOf(id) === i;
    });
  }

  function writePlanSelection(caseId, ids) { writeJSON(planKey(caseId), ids || []); }

  function measuresForDx(dxId) {
    var order = { observe: 0, intervene: 1, educate: 2 };
    return measuresCatalog().filter(function (m) { return m.dxId === dxId; }).sort(function (a, b) {
      return (order[a.type] || 0) - (order[b.type] || 0);
    });
  }

  function planStats(caseId) {
    var selected = readDxSelection(caseId);
    var done = readPlanSelection(caseId);
    var total = 0, completed = 0;
    selected.forEach(function (dxId) {
      measuresForDx(dxId).forEach(function (m) {
        total++;
        if (done.indexOf(m.id) >= 0) completed++;
      });
    });
    return { total: total, completed: completed, selected: selected.length };
  }

  /* ---------- 计划执行：审计存储（localStorage["qc.planExec." + caseId]） ---------- */
  function planExecKey(caseId) { return PLAN_EXEC_STORAGE_PREFIX + caseId; }

  function readPlanExec(caseId) {
    var list = readJSON(planExecKey(caseId), []);
    return Object.prototype.toString.call(list) === "[object Array]" ? list.filter(function (e) {
      return e && e.id && e.caseId === caseId;
    }) : [];
  }

  function writePlanExec(caseId, list) {
    writeJSON(planExecKey(caseId), Array.isArray(list) ? list : []);
  }

  /* 记录归一化会丢弃 provenance 扩展字段；按审计条目回填，保证记录自身可追溯。 */
  function hydratePlanExecProvenance(caseId, doc) {
    if (!doc || !Array.isArray(doc.records)) return;
    var audits = readPlanExec(caseId);
    if (!audits.length) return;
    var byRecord = {};
    audits.forEach(function (a) { if (a.recordId) byRecord[a.recordId] = a; });
    doc.records.forEach(function (r) {
      var a = byRecord[r.record_id];
      if (!a || !r.provenance || r.provenance.source !== "plan_exec") return;
      r.provenance.dxId = a.dxId;
      r.provenance.measureIds = (a.measureIds || []).slice();
      r.provenance.operator = a.operator;
      r.provenance.execTime = a.time;
    });
  }

  function planExecTermHits(text) {
    var s = String(text || "");
    var hits = {};
    PLAN_ORDER_TERMS.forEach(function (group, idx) {
      if (group.some(function (t) { return s.indexOf(t) >= 0; })) hits[idx] = true;
    });
    return hits;
  }

  function relatedOrdersForMeasures(c, measures) {
    var hits = {};
    (measures || []).forEach(function (m) {
      var h = planExecTermHits(m.text);
      Object.keys(h).forEach(function (k) { hits[k] = true; });
    });
    if (!Object.keys(hits).length) return [];
    return (c.orders || []).filter(function (o) {
      var oh = planExecTermHits(o.content);
      return Object.keys(hits).some(function (k) { return oh[k]; });
    });
  }

  function planExecLowerBound(c, measures) {
    var admission = String(c.admission || "");
    var admissionTime = parseDateTimeValue(admission);
    var related = relatedOrdersForMeasures(c, measures);
    var order = null, orderTime = null;
    related.forEach(function (o) {
      var t = parseDateTimeValue(o.start);
      if (t && (!orderTime || t.getTime() > orderTime.getTime())) {
        order = o;
        orderTime = t;
      }
    });
    return { admission: admission, admissionTime: admissionTime, order: order, orderTime: orderTime, related: related };
  }

  function dxCaseWithDocs(c) {
    /* 引擎只读；传入当前工作区有效文书，避免读到旧快照 */
    var out = Object.assign({}, c);
    out.documents = {
      admission: getDoc(c.id, "admission"),
      nursing: getDoc(c.id, "nursing"),
      education: getDoc(c.id, "education"),
      discharge: getDoc(c.id, "discharge")
    };
    return out;
  }

  function severityMeta(sev) {
    return {
      critical: { label: "阻断", cls: "sev-critical", icon: "alert" },
      major: { label: "重要", cls: "sev-major", icon: "alert" },
      minor: { label: "提示", cls: "sev-minor", icon: "info" }
    }[sev] || { label: "提示", cls: "sev-minor", icon: "info" };
  }

  var T05_CITATION_GAPS = ["CITE-005", "CITE-010", "CITE-014", "CITE-015", "CITE-017"];

  var AI_FOCUS_OPTIONS = [
    { key: "closure", label: "闭环完整性" },
    { key: "education_specific", label: "宣教具体性" },
    { key: "contradiction", label: "前后矛盾" },
    { key: "timeliness", label: "记录时效" },
    { key: "specialty", label: "专科要点" }
  ];

  var INTAKE_STRUCTURE = [
    { label: "入院护理评估单", level: "必备", hint: "一般资料、既往史、过敏史、身体评估、风险筛查" },
    { label: "护理问题/护理诊断列表", level: "多数医院保留", hint: "优先顺序与个体化问题" },
    { label: "入院护理记录/护理计划", level: "视情况", hint: "目标、观察要点、护理重点" },
    { label: "首次护理记录", level: "必备", hint: "入院状态、主要病情、已落实措施" },
    { label: "病程/病情护理记录", level: "必备", hint: "动态观察、报告、执行、评价、宣教" },
    { label: "医嘱执行记录/签名", level: "必备", hint: "执行时间、执行者、关键参数" },
    { label: "生命体征单", level: "必备", hint: "T/P/R/BP/SpO₂/疼痛趋势" },
    { label: "专项风险评估单", level: "必备筛查", hint: "Braden、Morse、疼痛、营养、VTE、管路" },
    { label: "健康教育/出院指导", level: "常规必备", hint: "对象、内容、理解程度、复诊" },
    { label: "危重监护记录", level: "危重必备", hint: "意识、瞳孔、出入量、抢救过程" },
    { label: "手术/转科/交接记录", level: "按场景", hint: "术前术后、转科交接、抢救" },
    { label: "出院护理小结", level: "多数医院必备", hint: "主要问题、转归、随访" }
  ];

  var INTAKE_SAMPLE = [
    "模拟护理记录（非真实患者）",
    "姓名：示例患者  性别：男  年龄：68岁  科室：心内科  床号：12-3  住院号：SIM-001",
    "入院时间：2026-11-21 08:00",
    "记录时间：2026-11-21 14:00",
    "意识：清楚",
    "生命体征：T 36.8℃，P 98次/分，R 22次/分，BP 142/86mmHg，SpO2 92%",
    "氧疗：鼻导管 2L/min",
    "皮肤：完整，无压红",
    "导管：无",
    "病情观察：患者活动后气促，双下肢轻度水肿，听诊肺部湿啰音。",
    "报告医师：10:20 报告值班医师，医嘱予利尿、吸氧、记录出入量。",
    "执行医嘱：遵医嘱予呋塞米口服，低盐饮食，记录24小时出入量。",
    "效果评价：胸闷较前缓解，SpO2 92%，尿量600ml，双下肢水肿较前减轻。",
    "健康教育：告知每日体重监测、低盐饮食及复诊要点，患者表示理解。",
    "护理问题：气体交换受损，与心力衰竭、肺淤血有关。",
    "护理措施：协助半卧位，吸氧，记录出入量，观察利尿效果。",
    "护理结果：症状缓解，生命体征平稳，继续观察。",
    "护士签名：王护士"
  ].join("\n");

  var EVIDENCE_META = {
    verified: { label: "已核对", badge: "badge-good" },
    partial: { label: "部分核对", badge: "badge-warning" },
    pending: { label: "待核验", badge: "badge-warning" },
    missing: { label: "依据不足", badge: "badge-danger" },
    case_fact: { label: "病例事实", badge: "badge-brand" },
    rule_only: { label: "规则判定", badge: "badge-neutral" }
  };

  var DEFAULT_BOUNDARY = "仅供护理文书质控与记录辅助；需护士核对；不构成诊断、处方或剂量建议。";
  var CLINICAL_BOUNDARY = {
    not_diagnosis: true,
    not_prescription: true,
    not_dosage: true,
    not_replace_clinician: true,
    institutional_authority: "以医嘱和本院/本科室规范为准",
    disclaimer: DEFAULT_BOUNDARY
  };

  function findingEvidence(f) {
    var source = f.source && typeof f.source === "object" ? f.source : null;
    var clinicalMeta = f.clinicalRuleMeta || clinicalRuleMetaFor(f);
    if (clinicalMeta) {
      return {
        title: clinicalMeta.source,
        version: "教材（第7版）",
        year: "",
        link: clinicalMeta.page || "【待核对】",
        status: "pending",
        label: EVIDENCE_META.pending.label,
        badge: EVIDENCE_META.pending.badge,
        needs: true,
        claimAllowed: false,
        boundary: DEFAULT_BOUNDARY
      };
    }
    var status = f.evidence_status || (source ? (source.kind === "case_fact" ? "case_fact" : "pending") : "rule_only");
    var meta = EVIDENCE_META[status] || EVIDENCE_META.pending;
    var boundary = f.clinical_boundary && f.clinical_boundary.disclaimer
      ? f.clinical_boundary.disclaimer
      : DEFAULT_BOUNDARY;
    return {
      title: source ? (source.title || "未提供来源") : (f.source === "document" ? ("qc.js 规则 " + f.ruleId) : (f.source || ("qc.js 规则 " + f.ruleId))),
      version: source ? (source.version || "【待核对】") : "【待核对】",
      year: source ? (source.year || "") : "",
      link: source ? (source.link_or_section || "【待核对】") : (f.source === "document" ? ("qc.js · " + f.ruleId) : (f.source || ("qc.js · " + f.ruleId))),
      status: status,
      label: meta.label,
      badge: meta.badge,
      needs: typeof f.needs_verification === "boolean" ? f.needs_verification : true,
      claimAllowed: f.claim_allowed === true,
      boundary: boundary
    };
  }

  function findingKey(f) {
    return [f.ruleId, f.field || "", f.span || f.message || ""].join("|");
  }

  function setFindingStatus(f, status, reason) {
    State.findingState[findingKey(f)] = { status: status, reason: reason || "", at: new Date().toISOString() };
    saveFindingState();
  }

  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(State.toastTimer);
    State.toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast("已复制到剪贴板"); }
      catch (e) { toast("复制失败，请手动选择文本"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast("已复制到剪贴板"); }).catch(fallback);
    } else {
      fallback();
    }
  }

  function downloadJSON(filename, obj) {
    var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  /* ---------- 本地数据导出/导入（迁移用） ---------- */
  var LOCAL_DATA_KEYS = [
    "qc.docs", "qc.findingState", "qc.theme", "qc.clock",
    "qc.aiEnabled", "qc.caseId", "qc.docType"
  ];

  function exportLocalData() {
    var data = {};
    var count = 0;
    LOCAL_DATA_KEYS.forEach(function (k) {
      var v = localStorage.getItem(k);
      if (v !== null && v !== "") {
        data[k] = v;
        count += 1;
      }
    });
    if (!count) {
      toast("当前没有可导出的本地编辑");
      return;
    }
    var date = new Date().toISOString().slice(0, 10);
    downloadJSON("护理质控本地数据_" + date + ".json", {
      app: "nursing-qc-demo",
      version: 1,
      exportedAt: new Date().toISOString(),
      note: "仅包含模拟文书的本地编辑；不包含 API Key、代码或真实患者数据。",
      data: data
    });
    toast("已导出本地数据");
  }

  function importLocalData(file) {
    if (!file) return;
    if (!window.confirm("导入会覆盖当前浏览器里的本地编辑（文书、质控状态、主题、时钟、AI 开关），确定吗？")) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var payload = JSON.parse(String(reader.result));
        var data = payload && payload.data ? payload.data : payload;
        if (!data || typeof data !== "object") throw new Error("文件格式不正确");
        var count = 0;
        LOCAL_DATA_KEYS.forEach(function (k) {
          if (!Object.prototype.hasOwnProperty.call(data, k)) return;
          var v = data[k];
          var str;
          if (k === "qc.theme") {
            str = (v === "dark" || v === "light") ? v : "light";
          } else if (k === "qc.aiEnabled") {
            str = (v === false || v === "0" || v === "false") ? "0" : "1";
          } else {
            str = typeof v === "string" ? v : JSON.stringify(v);
          }
          localStorage.setItem(k, str);
          count += 1;
        });
        if (!count) throw new Error("文件里没有可识别的数据");

        State.docs = readJSON("qc.docs", {});
        State.findingState = readJSON("qc.findingState", {});
        State.theme = localStorage.getItem("qc.theme") || State.theme;
        State.clock = localStorage.getItem("qc.clock") || State.clock;
        State.aiEnabled = localStorage.getItem("qc.aiEnabled") !== "0";
        State.caseId = localStorage.getItem("qc.caseId") || State.caseId;
        State.docType = localStorage.getItem("qc.docType") || State.docType;
        State.evalResults = null;
        State.lastQC = null;

        applyTheme();
        render();
        refreshAIStatus();
        toast("导入成功，共 " + count + " 项");
      } catch (e) {
        toast("导入失败：" + e.message);
      }
    };
    reader.onerror = function () { toast("读取文件失败"); };
    reader.readAsText(file);
  }

  /* ---------- 质控数据 ---------- */
  function scaleResultsForDoc(doc) {
    if (!window.Scales || !doc || !doc.fields) return [];
    return window.Scales.results(doc.fields.scaleAnswers || {});
  }

  /* 规则 A06/A07/A08 仍读 case.assessments；只在运行时叠加量表派生分数，不改 qc.js。 */
  function applyScaleScores(c, doc) {
    if (!window.Scales || !doc || doc.docType !== "admission") return c;
    var results = scaleResultsForDoc(doc);
    var complete = results.filter(function (r) { return r.complete; });
    if (!complete.length) return c;
    var assessments = Object.assign({}, c.assessments || {});
    complete.forEach(function (r) {
      if (r.id === "M-MORSE") assessments.morse = r.score;
      if (r.id === "M-BRADEN") assessments.braden = r.score;
      if (r.id === "M-NRS2002") assessments.nrs2002 = r.score;
    });
    return Object.assign({}, c, { assessments: assessments });
  }

  function runFor(caseId, docType) {
    var c = caseById(caseId);
    var doc = getDoc(caseId, docType);
    return QC.run(applyScaleScores(c, doc), docType, doc);
  }

  /* 质量分析页的聚合口径：11 个常规/演示病例 × 入院评估 + 护理记录两类文书
     （docs/页面说明书.md §6；不含健康教育/出院指导），
     复用工作台同一套 buildLayeredFindings（文书规则 + 临床规则 + 去重），
     因此 KPI 数字、分组条数与明细行同源同数。 */
  var QUALITY_DOC_TYPES = ["admission", "nursing"];

  function qualityFindings() {
    var out = [];
    DATA.cases.forEach(function (c) {
      QUALITY_DOC_TYPES.forEach(function (dt) {
        var doc = getDoc(c.id, dt);
        buildLayeredFindings(c, dt, doc).forEach(function (f) {
          out.push(Object.assign({}, f, {
            caseId: f.caseId || c.id,
            docType: f.docType || dt
          }));
        });
      });
    });
    return out;
  }

  function allFindings() {
    return qualityFindings();
  }

  function countBySeverity(findings) {
    var c = { critical: 0, major: 0, minor: 0 };
    findings.forEach(function (f) { c[f.severity] = (c[f.severity] || 0) + 1; });
    return c;
  }

  function countByType(findings) {
    var map = {};
    findings.forEach(function (f) {
      var key = f.errorType || clinicalIssueType(f);
      map[key] = (map[key] || 0) + 1;
    });
    return Object.keys(map).map(function (k) {
      return { label: k, value: map[k], display: String(map[k]) };
    }).sort(function (a, b) { return b.value - a.value; });
  }

  function buildTasks() {
    var tasks = [];
    var now = State.clock;
    DATA.cases.forEach(function (c) {
      [["admission", "完成入院护理评估"], ["nursing", "完成首次护理记录"]].forEach(function (pair) {
        var doc = getDoc(c.id, pair[0]);
        if (doc.status === "submitted") return;
        var due = DATA.addHours(c.admission, 8);
        tasks.push({
          caseId: c.id,
          docType: pair[0],
          title: pair[1],
          due: due,
          status: taskStatus(due, now),
          case: c
        });
      });

      if (window.Scales) {
        var admission = getDoc(c.id, "admission");
        var results = scaleResultsForDoc(admission);
        var completedAt = (admission.fields && admission.fields.scaleCompletedAt) || {};
        results.forEach(function (r) {
          if (!r.complete || !r.reassessHours) return;
          var base = completedAt[r.id];
          if (!base) return;
          var due = DATA.addHours(base, r.reassessHours);
          tasks.push({
            caseId: c.id,
            docType: "admission",
            title: "复评 " + r.tool + "（" + r.levelLabel + "）",
            due: due,
            dueBase: "scale_completed_at",
            scaleCompletedAt: base,
            status: taskStatus(due, now),
            case: c,
            source: "scale",
            scaleResult: r
          });
        });
      }
    });
    tasks.sort(function (a, b) {
      var rank = { overdue: 0, soon: 1, pending: 2 };
      return rank[a.status] - rank[b.status] || new Date(a.due) - new Date(b.due);
    });
    return tasks;
  }

  /* ---------- 表单组件 ---------- */
  function textField(label, key, value, opts) {
    opts = opts || {};
    return '<label class="field' + (opts.full ? ' field-full' : '') + '">' +
      '<span class="field-label">' + esc(label) + (opts.required ? ' <em class="req">*</em>' : '') + '</span>' +
      '<input class="input" type="' + (opts.type || "text") + '" data-field="' + esc(key) + '" value="' + esc(value) + '"' +
      (opts.inputmode ? ' inputmode="' + esc(opts.inputmode) + '"' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '>' +
      (opts.hint ? '<span class="field-hint">' + esc(opts.hint) + '</span>' : '') +
      '</label>';
  }

  function textareaField(label, key, value, opts) {
    opts = opts || {};
    return '<label class="field field-full">' +
      '<span class="field-label">' + esc(label) + (opts.required ? ' <em class="req">*</em>' : '') + '</span>' +
      '<textarea class="input textarea" rows="' + (opts.rows || 4) + '" data-field="' + esc(key) + '"' +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '>' + esc(value) + '</textarea>' +
      (opts.hint ? '<span class="field-hint">' + esc(opts.hint) + '</span>' : '') +
      '</label>';
  }

  function selectField(label, key, value, options, opts) {
    opts = opts || {};
    var html = '<label class="field' + (opts.full ? ' field-full' : '') + '">' +
      '<span class="field-label">' + esc(label) + '</span>' +
      '<select class="input select" data-field="' + esc(key) + '">';
    options.forEach(function (o) {
      var v = typeof o === "string" ? o : o.value;
      var t = typeof o === "string" ? o : o.label;
      html += '<option value="' + esc(v) + '"' + (String(value) === String(v) ? " selected" : "") + '>' + esc(t) + '</option>';
    });
    html += '</select></label>';
    return html;
  }

  /* ---------- 工作台（护理程序总览） ---------- */

  function riskLevelClass(label) {
    if (!label) return "none";
    if (label.indexOf("高") === 0) return "high";
    if (label.indexOf("中") === 0) return "medium";
    if (label.indexOf("低") === 0) return "low";
    return "none";
  }

  /* 量表分级只读 scales.js 的阈值定义，不在首页另立阈值。 */
  function scaleLevelLabel(id, score, fallback) {
    if (window.Scales) {
      var def = window.Scales.get(id);
      if (def && Array.isArray(def.levels)) {
        for (var i = 0; i < def.levels.length; i++) {
          var lv = def.levels[i];
          if (lv.min !== undefined && score < lv.min) continue;
          if (lv.max !== undefined && score > lv.max) continue;
          return lv.levelLabel;
        }
      }
    }
    return fallback || "";
  }

  function riskItemHTML(label, score, levelLabel) {
    var cls = riskLevelClass(levelLabel);
    return '<div class="risk-item"><span class="rk">' + esc(label) + '</span>' +
      '<span class="risk-lv ' + cls + '">' + esc(String(score)) + (levelLabel ? ' · ' + esc(levelLabel) : '') + '</span></div>';
  }

  function ruleBasisText(ruleId) {
    var clinical = window.ClinicalRules && window.ClinicalRules.RULES && window.ClinicalRules.RULES[ruleId];
    if (clinical) return clinicalCitation(clinical);
    var kb = (typeof window !== "undefined" && window.KB) ? window.KB : null;
    if (kb && Array.isArray(kb.ruleMeta) && Array.isArray(kb.citations)) {
      var meta = kb.ruleMeta.filter(function (m) { return m && m.rule_id === ruleId; })[0];
      var refs = meta && Array.isArray(meta.citation_refs) ? meta.citation_refs : [];
      for (var i = 0; i < refs.length; i++) {
        var ref = refs[i];
        var cite = kb.citations.filter(function (x) { return x && x.id === ref; })[0];
        if (cite) return (cite.title || "未命名来源") + " · " + (cite.locator || "【定位待补】");
      }
    }
    var rule = QC.RULES[ruleId];
    return rule ? (rule.source + "（规则库，页码待核对）") : "【未获取】";
  }

  function findingBasisText(f) {
    var clinical = clinicalRuleMetaFor(f);
    if (clinical) return clinicalCitation(clinical);
    return ruleBasisText(f.ruleId);
  }

  function overviewFindings(c) {
    var out = [];
    var seen = {};
    ["nursing", "admission"].forEach(function (docType) {
      var doc = getDoc(c.id, docType);
      buildLayeredFindings(c, docType, doc).forEach(function (f) {
        var key = f.ruleId + "|" + f.title;
        if (seen[key]) return;
        seen[key] = 1;
        out.push(Object.assign({}, f, { docType: docType }));
      });
    });
    return out;
  }

  function overviewTodoHTML(f, c) {
    var meta = severityMeta(f.severity);
    var tier = ruleTier(f.ruleId);
    var tierLabel = tier === "clinical" ? "临床规则" : tier === "extension" ? "扩展规则" : "文书规则";
    var mergedIds = [f.ruleId].concat(f.mergedFrom || []);
    var uniqueIds = mergedIds.filter(function (id, idx) { return mergedIds.indexOf(id) === idx; });
    // 只有真正合并了「不同规则」才显示徽标：mergedFrom 可能仅含自身规则号，不能按长度判断
    var merged = uniqueIds.length > 1;
    var mergedLabel = "已合并：" + uniqueIds.join(" + ");
    var basis = findingBasisText(f);
    var hitText = f.span ? ("「" + String(f.span) + "」") : (f.field ? ("字段：" + f.field) : "规则级触发（无具体字段）");
    return '<div class="todo-item">' +
      '<div class="todo-main">' +
      '<div class="todo-top">' +
      '<span class="sev ' + meta.cls + '">' + esc(meta.label) + '</span>' +
      '<span class="mono">' + esc(f.ruleId) + '</span>' +
      '<span class="chip-t">' + tierLabel + '</span>' +
      (merged ? '<span class="badge-merged">' + esc(mergedLabel) + '</span>' : '') +
      '</div>' +
      '<p class="todo-title">' + esc(f.title) + '</p>' +
      '<div class="todo-src" title="依据：' + esc(basis) + '">依据：' + esc(basis) + '</div>' +
      '<div class="todo-hit muted small" title="命中位置">命中：' + esc(hitText) + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-task" data-case="' + esc(c.id) + '" data-doc="' + esc(f.docType) + '">查看</button>' +
      '</div>';
  }

  function overviewStepHTML(num, label, sub, cls, href) {
    var bubble = cls === "done" ? "✓" : cls === "filled" ? "•" : String(num);
    var inner = '<span class="bubble" aria-hidden="true">' + bubble + '</span>' +
      '<span class="step-text"><span class="t">' + esc(label) + '</span><span class="s">' + esc(sub) + '</span></span>';
    if (href) return '<a class="step ' + cls + '" href="' + esc(href) + '">' + inner + '</a>';
    return '<span class="step ' + cls + '" aria-disabled="true">' + inner + '</span>';
  }

  /* ---------- 病程状态机（只读展示；不产生 finding，不参与评测） ---------- */
  function stateMachineInference(c) {
    if (!window.StateMachine || typeof window.StateMachine.infer !== "function") return null;
    try { return window.StateMachine.infer(c); } catch (e) { return null; }
  }

  function stateCodeClass(code) {
    if (code === "H4" || code === "H3") return " state-code-bad";
    if (code === "H2" || code === "A1") return " state-code-warn";
    if (code === "UNKNOWN") return " state-code-unknown";
    return "";
  }

  function stateEvidenceText(entry, max) {
    var list = (entry && Array.isArray(entry.evidence)) ? entry.evidence : [];
    return list.slice(0, max || 3).map(function (s) { return esc(s); }).join("；");
  }

  function stateNowHTML(sm) {
    var cur = sm.current || {};
    var unknown = cur.state === "UNKNOWN";
    return '<div class="state-now">' +
      '<span class="state-code' + stateCodeClass(cur.state) + '">' + esc(cur.state || "UNKNOWN") + '</span>' +
      '<div class="state-now-main"><strong>' + esc(cur.label || "无法判定") + '</strong>' +
      (unknown ? '<span class="state-conf">缺数据不猜</span>' : '<span class="state-conf">置信度 ' + Math.round((cur.confidence || 0) * 100) + '%</span>') +
      '</div></div>' +
      '<div class="state-basis"><span class="state-basis-label">依据</span><span>' + stateEvidenceText(cur, 3) + '</span></div>';
  }

  function stateTimelineHTML(sm) {
    if (!sm.timeline || !sm.timeline.length) return "";
    var items = sm.timeline.map(function (e, i) {
      var isCurrent = i === sm.timeline.length - 1;
      return '<li class="state-node' + (isCurrent ? " is-current" : "") + '">' +
        '<span class="state-node-time">' + esc(fmtDT(e.time)) + '</span>' +
        '<span class="state-node-dot" aria-hidden="true"></span>' +
        '<span class="state-node-main"><span class="state-node-label">' + esc(e.label) +
        ' <span class="mono">' + esc(e.state) + '</span></span>' +
        '<span class="state-node-ev">' + stateEvidenceText(e, 2) + '</span></span></li>';
    }).join("");
    return '<details class="state-timeline" data-state-timeline>' +
      '<summary><span>状态时间轴</span><span class="state-timeline-count">' + sm.timeline.length + ' 个节点</span></summary>' +
      '<ol class="state-track">' + items + '</ol></details>';
  }

  function stateGapsHTML(sm) {
    if (!sm.gaps || !sm.gaps.length) return "";
    return '<div class="state-gaps"><span class="state-gaps-label">判定缺口</span>' +
      '<ul>' + sm.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join("") + '</ul></div>';
  }

  function overviewAbnormalLabs(c) {
    var labLabels = { potassium: "血钾", sodium: "血钠", creatinine: "肌酐", bnp: "BNP", ctni: "肌钙蛋白", inr: "INR", platelet: "血小板" };
    var examLabels = { lvef: "LVEF", sixmwt: "6MWT" };
    var parts = [];
    function collect(labels, group) {
      Object.keys(group || {}).forEach(function (key) {
        var item = group[key];
        if (!item || item.value === undefined || !labels[key]) return;
        if (item.flag !== "low" && item.flag !== "high") return;
        parts.push(labels[key] + " " + item.value + (item.unit ? item.unit : "") + (item.flag === "low" ? " ↓" : " ↑"));
      });
    }
    collect(labLabels, c.labs);
    collect(examLabels, c.exams);
    return parts;
  }

  function miniKpi(label, value, foot) {
    return '<div class="mini-kpi"><div class="lb">' + esc(label) + '</div>' +
      '<div class="vl">' + esc(value) + '</div>' +
      '<div class="ft">' + esc(foot) + '</div></div>';
  }

  /* ---------- 总览 · 病例选择条 / 病例浏览 / 自定义病例 ---------- */
  function customCaseMissingFields(c) {
    var missing = [];
    var baseName = String(c.name || "").replace(/（自定义）$/, "").trim();
    if (!baseName || baseName === "未命名") missing.push("姓名");
    if (!(Number(c.age) > 0)) missing.push("年龄");
    if (!String(c.diagnosis || "").trim()) missing.push("诊断");
    if (!String(c.chiefComplaint || "").trim()) missing.push("主诉");
    var v = (c.vitals && c.vitals.latest) || {};
    if (!(Number(v.spo2) > 0) || !(Number(v.hr) > 0) || !(Number(v.sbp) > 0)) missing.push("生命体征");
    if (!String(c.nurseLevel || "").trim() || c.nurseLevel === "未填") missing.push("护理级别");
    if (!String(c.severity || "").trim() || c.severity === "未填") missing.push("病情");
    return missing;
  }

  function caseRiskChips(c) {
    var out = [];
    var v = (c.vitals && c.vitals.latest) || {};
    var spo2 = Number(v.spo2);
    var potassium = c.labs && c.labs.potassium;
    var text = String(c.chiefComplaint || "") + " " + String(c.diagnosis || "");
    if (spo2 > 0 && spo2 < 95) out.push({ text: "SpO₂ " + spo2 + "%", tone: "bad" });
    if (potassium && potassium.value !== undefined && (potassium.flag === "low" || potassium.flag === "high")) {
      out.push({ text: "血钾 " + potassium.value, tone: "bad" });
    }
    if (/胸痛|心绞痛|心肌梗死|ACS|STEMI|NSTEMI/i.test(text)) out.push({ text: "胸痛", tone: "bad" });
    if (c.severity === "危重" || c.severity === "加重") out.push({ text: c.severity === "危重" ? "病情危重" : "病情加重", tone: "warn" });
    if (c.edema) out.push({ text: "水肿", tone: "warn" });
    var nyha = c.assessments && c.assessments.nyha;
    if (nyha && nyha !== "—") out.push({ text: "NYHA " + String(nyha).replace(/\s*级$/, ""), tone: "warn" });
    return out.slice(0, 2);
  }

  function casePickHTML(c) {
    var active = c.id === State.caseId;
    var chips = caseRiskChips(c).map(function (chip) {
      return '<span class="case-chip ' + chip.tone + '">' + esc(chip.text) + '</span>';
    });
    if (c.custom) chips.unshift('<span class="case-chip custom">自定义 · 未纳入评测</span>');
    var missing = c.custom ? (c.missingFields || customCaseMissingFields(c)) : [];
    if (missing.length) chips.push('<span class="case-chip warn">缺项 ' + missing.length + '</span>');
    return '<div class="case-pick' + (active ? " active" : "") + '" role="button" tabindex="0" data-action="pick-case" data-case="' + esc(c.id) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
      (c.custom
        ? '<button type="button" class="case-pick-x" data-action="delete-custom-case" data-case="' + esc(c.id) + '" aria-label="删除自定义病例">' + icon("x", 12) + '</button>'
        : '') +
      '<div class="case-pick-name">' + esc(c.name) + '</div>' +
      '<div class="case-pick-dx">' + esc(c.diagnosis || "未提供诊断") + '</div>' +
      '<div class="case-pick-tags">' + chips.join("") + '</div>' +
      '</div>';
  }

  function caseStripHTML() {
    var cases = allCases();
    var customCount = cases.length - DATA.cases.length;
    return '<section class="case-strip">' +
      '<div class="case-strip-head">' +
      '<h2>选择患者</h2>' +
      '<span class="case-strip-sub">' + cases.length + ' 个病例 · ' + DATA.cases.length + ' 内置 + ' + customCount + ' 自定义 · 点击即切换</span>' +
      '<span class="case-strip-all">病例库数据与 #/cases 路由保留</span>' +
      '</div>' +
      '<div class="case-strip-grid">' +
      cases.map(casePickHTML).join("") +
      '<button type="button" class="case-pick case-pick-add" data-action="import-case">' +
      '<strong>＋ 导入 / 新建病例</strong><span>粘贴完整记录或手工新建</span>' +
      '</button>' +
      '</div></section>';
  }

  function caseBrowserHTML(c) {
    var v = (c.vitals && c.vitals.latest) || {};
    var spo2 = Number(v.spo2) || 0;
    var hr = Number(v.hr) || 0;
    var rr = Number(v.rr) || 0;
    var sbp = Number(v.sbp) || 0;
    var dbp = Number(v.dbp) || 0;
    var edema = typeof c.edema === "string" ? c.edema : (c.edema ? "有" : "无");
    var vitalItems = [
      { label: "SpO₂", value: spo2 ? spo2 + "%" : "—", bad: spo2 > 0 && spo2 < 95 },
      { label: "HR", value: hr ? String(hr) : "—", bad: hr > 0 && (hr > 100 || hr < 60) },
      { label: "R", value: rr ? String(rr) : "—", bad: rr > 0 && rr > 22 },
      { label: "BP", value: (sbp || dbp) ? sbp + "/" + dbp : "—", bad: sbp > 0 && (sbp >= 140 || sbp < 90) },
      { label: "水肿", value: edema, bad: !!c.edema }
    ];
    var vitalsHtml = vitalItems.map(function (item) {
      return '<span class="' + (item.bad ? "bad" : "") + '">' + esc(item.label) + ' <b>' + esc(item.value) + '</b></span>';
    }).join("");
    var checks = [];
    function addCheck(label, obj) {
      if (!obj || obj.value === undefined) return;
      var abnormal = obj.flag === "low" || obj.flag === "high";
      checks.push({ label: label, value: label + " " + obj.value + (obj.unit ? " " + obj.unit : "") + (obj.flag === "low" ? " ↓" : obj.flag === "high" ? " ↑" : ""), abnormal: abnormal });
    }
    addCheck("BNP", c.labs && c.labs.bnp);
    addCheck("血钾", c.labs && c.labs.potassium);
    addCheck("LVEF", c.exams && c.exams.lvef);
    addCheck("6MWT", c.exams && c.exams.sixmwt);
    var missing = c.custom ? (c.missingFields || customCaseMissingFields(c)) : [];

    return '<section class="card overview-card case-browser">' +
      '<h3>病例浏览 <span class="card-sub">医生病历摘要 · 只读</span></h3>' +
      '<div class="case-browser-sec"><div class="case-browser-label">主诉</div>' +
      '<div class="case-browser-text">' + esc(c.chiefComplaint || "未提供") + '</div></div>' +
      '<div class="case-browser-sec"><div class="case-browser-label">诊断</div>' +
      '<div class="case-browser-dx">' + esc(c.diagnosis || "未提供") + '</div></div>' +
      '<div class="case-browser-sec"><div class="case-browser-label">核心体征</div>' +
      '<div class="case-browser-vitals">' + vitalsHtml + '</div></div>' +
      (checks.length
        ? '<div class="case-browser-sec"><div class="case-browser-label">关键检查</div>' +
          '<div class="case-browser-checks">' + checks.map(function (item) {
            return '<span class="' + (item.abnormal ? "bad" : "") + '">' + esc(item.value) + '</span>';
          }).join(" · ") + '</div></div>'
        : '') +
      (missing.length
        ? '<p class="case-browser-missing">缺项：' + esc(missing.join(" / ")) + ' · 进入工作台后将按规则提示补录</p>'
        : '') +
      '<p class="status-note">来源：病例记录；只读，不参与质控判定</p>' +
      '</section>';
  }

  function selectCase(id) {
    var c = caseById(id);
    if (!c) return;
    State.caseId = c.id;
    localStorage.setItem("qc.caseId", c.id);
    render();
  }

  function saveCustomCase(base, providedDocs) {
    var cleanName = String(base.name || "未命名").replace(/（自定义）$/, "").trim() || "未命名";
    var id = "CUSTOM-" + Date.now();
    var docs = providedDocs || {};
    var caseObj = Object.assign({}, base, {
      id: id,
      custom: true,
      name: cleanName + "（自定义）",
      scenario: base.scenario === "PCI" ? "PCI" : "HF",
      age: Number(base.age) || 0,
      sex: base.sex || "未填",
      department: base.department || "心内科",
      nurseLevel: base.nurseLevel || "未填",
      severity: base.severity || "未填",
      allergy: base.allergy || "未提供",
      comorbidities: Array.isArray(base.comorbidities) ? base.comorbidities : [],
      orders: Array.isArray(base.orders) ? base.orders : [],
      events: Array.isArray(base.events) ? base.events : [],
      edema: base.edema === undefined ? false : base.edema,
      assessments: Object.assign({ braden: 0, morse: 0, barthel: 0, gcs: 0, nrs2002: 0, nyha: "—" }, base.assessments || {}),
      vitals: {
        latest: Object.assign({ time: "", temp: 0, hr: 0, rr: 0, sbp: 0, dbp: 0, spo2: 0, pain: 0, weight: 0 }, (base.vitals && base.vitals.latest) || {}),
        history: (base.vitals && Array.isArray(base.vitals.history)) ? base.vitals.history.slice() : []
      },
      io: base.io || null
    });
    caseObj.admission = caseObj.admission || State.clock || DEFAULT_CLOCK;
    if (!caseObj.vitals.latest.time) caseObj.vitals.latest.time = caseObj.admission;
    if (!caseObj.vitals.history.length) caseObj.vitals.history = [caseObj.vitals.latest];
    var buildSource = caseObj.io ? caseObj : Object.assign({}, caseObj, {
      io: { period: "未记录", hours: 0, intake: 0, output: 0, urine: 0, total: 0 }
    });
    ["nursing", "admission", "education", "discharge"].forEach(function (docType) {
      if (!docs[docType]) docs[docType] = DATA.buildDoc(buildSource, docType);
    });
    caseObj.documents = docs;
    caseObj.missingFields = customCaseMissingFields(caseObj);

    var list = readCustomCases();
    list.push(caseObj);
    writeCustomCases(list);

    State.caseId = caseObj.id;
    localStorage.setItem("qc.caseId", caseObj.id);
    closeModal();
    render();
    toast("已创建病例：" + caseObj.name + (caseObj.missingFields.length ? "（缺项 " + caseObj.missingFields.length + " 项）" : ""));
  }

  function createCaseFromPaste() {
    var ta = $("[data-case-paste]");
    var text = ta ? String(ta.value || "") : "";
    if (!text.trim()) { toast("请先粘贴一份模拟护理记录"); return; }
    var parsed = parseIntakeText(text);
    saveCustomCase(parsed.caseObj || {}, { nursing: parsed.doc });
  }

  function createCaseFromManual() {
    function field(name) {
      var el = $('[data-case-field="' + name + '"]');
      return el ? String(el.value || "").trim() : "";
    }
    function num(name) {
      var n = parseFloat(field(name));
      return isFinite(n) ? n : 0;
    }
    var chiefComplaint = field("chiefComplaint");
    var diagnosis = field("diagnosis");
    var bp = field("bp").match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    var now = State.clock || DEFAULT_CLOCK;
    var scenario = /胸痛|心绞痛|心肌梗死|梗死|PCI|冠脉|支架/.test(diagnosis + " " + chiefComplaint) ? "PCI" : "HF";
    var base = {
      scenario: scenario,
      name: field("name") || "未命名",
      age: num("age"),
      sex: field("sex") || "未填",
      admission: now,
      diagnosis: diagnosis,
      department: "心内科",
      nurseLevel: field("nurseLevel") || "未填",
      severity: field("severity") || "未填",
      allergy: "未提供",
      comorbidities: [],
      chiefComplaint: chiefComplaint,
      edema: /水肿/.test(chiefComplaint),
      vitals: {
        latest: {
          time: now,
          temp: num("temp"),
          hr: num("hr"),
          rr: num("rr"),
          sbp: bp ? Number(bp[1]) : 0,
          dbp: bp ? Number(bp[2]) : 0,
          spo2: num("spo2"),
          pain: 0,
          weight: 0
        },
        history: []
      },
      io: null,
      assessments: { braden: 0, morse: 0, barthel: 0, gcs: 0, nrs2002: 0, nyha: "—" },
      orders: [],
      events: []
    };
    saveCustomCase(base);
  }

  function switchCaseTab(tab) {
    $$("[data-case-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-case-panel") !== tab;
    });
    $$("[data-case-tab]").forEach(function (btn) {
      var on = btn.getAttribute("data-case-tab") === tab;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$("[data-case-submit]").forEach(function (btn) {
      btn.hidden = btn.getAttribute("data-case-submit") !== tab;
    });
  }

  function showCaseImportModal() {
    openModal(
      '<div class="modal-head"><div><div class="eyebrow">病例来源</div><h2>导入 / 新建病例</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body">' +
      '<p class="case-import-note"><strong>自定义病例仅保存在本机浏览器</strong>，标注「自定义 · 未纳入评测」，不会写入内置病例数据或评测集。请只使用模拟数据，勿粘贴真实患者信息。</p>' +
      '<div class="case-tabs" role="tablist" aria-label="病例录入方式">' +
      '<button type="button" class="case-tab active" role="tab" aria-selected="true" data-action="case-tab" data-case-tab="paste">粘贴完整记录</button>' +
      '<button type="button" class="case-tab" role="tab" aria-selected="false" data-action="case-tab" data-case-tab="manual">手动新建</button>' +
      '</div>' +
      '<div class="case-tab-panel" data-case-panel="paste">' +
      '<p class="form-note">复用现有记录解析逻辑：姓名、性别、年龄、诊断、主诉、生命体征等会尽量自动识别。</p>' +
      '<textarea class="input textarea case-paste-textarea" data-case-paste placeholder="在此粘贴一份模拟护理记录（含姓名/诊断/主诉/生命体征等字段）…"></textarea>' +
      '<div class="case-paste-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="case-paste-sample">填充示例记录</button>' +
      '<span class="muted small">解析失败时仍保存，缺项会标记。</span></div>' +
      '</div>' +
      '<div class="case-tab-panel" data-case-panel="manual" hidden>' +
      '<div class="form-grid">' +
      '<label class="field"><span class="field-label">姓名</span><input class="input" data-case-field="name" placeholder="如：示例患者"></label>' +
      '<label class="field"><span class="field-label">性别</span><select class="input select" data-case-field="sex"><option value="">未填</option><option value="男">男</option><option value="女">女</option></select></label>' +
      '<label class="field"><span class="field-label">年龄</span><input class="input" type="number" min="0" max="120" data-case-field="age"></label>' +
      '<label class="field"><span class="field-label">护理级别</span><select class="input select" data-case-field="nurseLevel"><option value="">未填</option><option>一级护理</option><option>二级护理</option><option>三级护理</option></select></label>' +
      '<label class="field field-full"><span class="field-label">诊断</span><input class="input" data-case-field="diagnosis" placeholder="如：慢性心力衰竭急性加重"></label>' +
      '<label class="field field-full"><span class="field-label">主诉</span><input class="input" data-case-field="chiefComplaint" placeholder="如：活动后气促 1 周，伴双下肢水肿"></label>' +
      '<label class="field"><span class="field-label">病情</span><select class="input select" data-case-field="severity"><option value="">未填</option><option>稳定</option><option>加重</option><option>危重</option></select></label>' +
      '<label class="field"><span class="field-label">T（℃）</span><input class="input" type="number" step="0.1" data-case-field="temp"></label>' +
      '<label class="field"><span class="field-label">P（次/分）</span><input class="input" type="number" data-case-field="hr"></label>' +
      '<label class="field"><span class="field-label">R（次/分）</span><input class="input" type="number" data-case-field="rr"></label>' +
      '<label class="field"><span class="field-label">BP（mmHg）</span><input class="input" data-case-field="bp" placeholder="如：142/86"></label>' +
      '<label class="field"><span class="field-label">SpO₂（%）</span><input class="input" type="number" data-case-field="spo2"></label>' +
      '</div>' +
      '<p class="form-note">姓名、诊断、主诉、生命体征可留空；保存后会标记缺项，进入工作台将按规则自然提示补录。</p>' +
      '</div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="case-create-paste" data-case-submit="paste">生成并用此病例</button>' +
      '<button type="button" class="btn btn-primary" data-action="case-create-manual" data-case-submit="manual" hidden>创建并用此病例</button>' +
      '</div>'
    );
  }

  function deleteCustomCase(id) {
    var target = readCustomCases().filter(function (c) { return c.id === id; })[0];
    if (!target) return;
    if (!window.confirm("删除自定义病例「" + target.name + "」？此操作不可撤销。")) return;
    writeCustomCases(readCustomCases().filter(function (c) { return c.id !== id; }));
    Object.keys(State.docs).forEach(function (key) {
      if (key.indexOf(id + ":") === 0) delete State.docs[key];
    });
    saveDocs();
    localStorage.removeItem("qc.dx." + id);
    localStorage.removeItem("qc.plan." + id);
    if (State.caseId === id) {
      State.caseId = DATA.cases[0].id;
      localStorage.setItem("qc.caseId", State.caseId);
    }
    render();
    toast("已删除自定义病例");
  }

  function renderDashboard() {
    var c = caseById(State.caseId);
    State.caseId = c.id;
    var admissionDoc = getDoc(c.id, "admission");
    var nursingDoc = getDoc(c.id, "nursing");
    var dischargeDoc = getDoc(c.id, "discharge");
    var records = (nursingDoc && Array.isArray(nursingDoc.records)) ? nursingDoc.records.length : 0;
    var assessmentDone = admissionDoc.status === "submitted";
    var implementationDone = nursingDoc.status === "submitted";
    var evaluationDone = dischargeDoc.status === "submitted";
    var currentStage = !assessmentDone ? "assessment" : !implementationDone ? "implementation" : !evaluationDone ? "evaluation" : "";

    var v = c.vitals.latest;
    var a = c.assessments || {};
    var io = c.io;
    var abnormal = overviewAbnormalLabs(c);

    var admissionWhen = admissionDoc.fields && admissionDoc.fields.recordedAt ? fmtDT(admissionDoc.fields.recordedAt) : "";
    var assessmentSub = assessmentDone ? ("已提交" + (admissionWhen ? " · " + admissionWhen : "")) : "草稿 · 未提交";
    var implementationSub = records > 0 ? ("记录 " + records + " 条" + (implementationDone ? " · 已提交" : " · 草稿")) : "暂无记录";

    var assessmentCls = assessmentDone ? "done" : currentStage === "assessment" ? "now" : "pending";
    var implementationCls = implementationDone ? "done"
      : currentStage === "implementation" ? "now"
        : records > 0 ? "filled" : "pending";
    var base = "#/workspace/" + encodeURIComponent(c.id);

    var spO2Cls = v.spo2 < 95 ? " bad" : "";
    var severityCls = c.severity === "危重" ? " bad" : c.severity === "加重" ? " warn" : "";
    var severityTextCls = c.severity === "危重" ? "v-bad" : c.severity === "加重" ? "v-warn" : "";
    var potassium = c.labs && c.labs.potassium;
    var nyhaText = a.nyha && a.nyha !== "—" ? "NYHA " + a.nyha : "未评估";

    var findings = overviewFindings(c).slice(0, 3);
    var smState = stateMachineInference(c);
    var dxCount = readDxSelection(c.id).length;
    var plan = planStats(c.id);
    var planStarted = dxCount > 0 && plan.completed > 0;
    var planSub = planStarted ? "措施已开始执行" : dxCount > 0 ? "待勾选措施" : "待制定";
    var planCls = planStarted ? "done" : "now";
    var labsHtml = labsExamsHTML(c);
    var totalRules = Object.keys(QC.RULES).length;
    var coreRules = window.RULE_TIERS && Array.isArray(window.RULE_TIERS.core) ? window.RULE_TIERS.core.length : 57;
    var extRules = window.RULE_TIERS && Array.isArray(window.RULE_TIERS.extension) ? window.RULE_TIERS.extension.length : 10;
    var clinicalKeys = window.ClinicalRules && window.ClinicalRules.RULES ? Object.keys(window.ClinicalRules.RULES) : [];
    var clinicalRules = clinicalKeys.length || 8;
    var clinicalRange = clinicalKeys.length ? (clinicalKeys[0] + "–" + clinicalKeys[clinicalKeys.length - 1]) : "C01–C08";

    return caseStripHTML() +
      '<div class="overview-toolbar">' +
      '<div><div class="eyebrow">护理程序总览</div>' +
      '<div class="clock-note">虚拟时钟 ' + esc(fmtFullDT(State.clock)) + ' · 当前病例 ' + esc(c.id) + '</div></div>' +
      '<div class="head-actions">' +
      '<button type="button" class="btn btn-secondary" data-action="clock-advance">' + icon("clock") + ' 快进 4 小时</button>' +
      '<button type="button" class="btn btn-primary" data-action="go-workspace">' + icon("edit") + ' 进入实施记录</button>' +
      '</div></div>' +

      '<section class="overview-patient">' +
      '<div class="avatar" aria-hidden="true">' + esc(c.name.slice(0, 1)) + '</div>' +
      '<div class="op-main"><div class="op-name">' + esc(c.name) + ' · ' + c.age + ' 岁 · ' + esc(c.sex) + '</div>' +
      '<div class="op-meta">' + esc(c.id) + ' · 住院号 ' + esc(c.mrn || c.id) + (c.bed ? ' · ' + esc(c.bed) + ' 床' : '') +
      ' · ' + esc(c.department) + ' · ' + esc(c.nurseLevel) + ' · 入院 ' + esc(fmtFullDT(c.admission)) + '</div></div>' +
      '<div class="op-tags">' +
      '<span class="tag' + severityCls + '">' + esc(c.diagnosis) + '</span>' +
      '<span class="tag">' + esc(nyhaText) + '</span>' +
      '<span class="tag' + spO2Cls + '">SpO₂ ' + v.spo2 + '%</span>' +
      (potassium && potassium.value !== undefined ? '<span class="tag' + (potassium.flag === "low" || potassium.flag === "high" ? " warn" : "") + '">血钾 ' + potassium.value + '</span>' : '') +
      '</div></section>' +

      '<nav class="steps" aria-label="护理程序步骤">' +
      overviewStepHTML(1, "评估", assessmentSub, assessmentCls, base + "/admission") +
      '<span class="step-line" aria-hidden="true"></span>' +
      overviewStepHTML(2, "诊断", dxCount ? ("已选 " + dxCount + " 条") : "待确认", dxCount ? "done" : "now", "#/diagnosis") +
      '<span class="step-line" aria-hidden="true"></span>' +
      overviewStepHTML(3, "计划", planSub, planCls, "#/plan") +
      '<span class="step-line" aria-hidden="true"></span>' +
      overviewStepHTML(4, "实施", implementationSub, implementationCls, base + "/nursing") +
      '<span class="step-line" aria-hidden="true"></span>' +
      overviewStepHTML(5, "评价", "质量分析与评测可用", "now", "#/quality") +
      '</nav>' +

      '<div class="overview-grid overview-grid-4">' +
      caseBrowserHTML(c) +
      '<section class="card overview-card state-card"><h3>当前状态 <span class="card-sub">' +
      (smState && smState.current && smState.current.time ? esc(fmtDT(smState.current.time)) + ' 更新 · 只读推断' : '只读推断') +
      '</span></h3>' +
      (smState
        ? stateNowHTML(smState) + stateTimelineHTML(smState) + stateGapsHTML(smState)
        : '<p class="status-note">状态机未加载，无法展示病程状态。</p>') +
      '<dl class="kv">' +
      '<div><dt>护理级别</dt><dd>' + esc(c.nurseLevel) + '</dd></div>' +
      '<div><dt>病情</dt><dd class="' + severityTextCls + '">' + esc(c.severity) + '</dd></div>' +
      '<div><dt>心功能</dt><dd>' + esc(nyhaText) + '</dd></div>' +
      '<div><dt>生命体征</dt><dd>SpO₂ ' + v.spo2 + '% · HR ' + v.hr + ' · BP ' + v.sbp + '/' + v.dbp + '</dd></div>' +
      '<div><dt>体重</dt><dd>' + v.weight + ' kg</dd></div>' +
      (abnormal.length ? '<div><dt>检验/检查</dt><dd>' + esc(abnormal.join(" · ")) + '</dd></div>' : '') +
      '</dl>' +
      (io ? '<div class="io-note"><span>出入量（' + esc(io.period) + '）</span><b>入 ' + io.intake + ' / 出 ' + io.output + ' ml</b></div>' : '') +
      '<p class="status-note">生命体征与评估来自当前病例；检验数值以报告为准，系统不判读结果。</p>' +
      '</section>' +

      '<section class="card overview-card"><h3>风险雷达 <span class="card-sub">量表只读</span></h3>' +
      '<div class="risk-grid">' +
      riskItemHTML("跌倒（Morse）", a.morse, scaleLevelLabel("M-MORSE", a.morse, DATA.morseLabel(a.morse))) +
      riskItemHTML("压疮（Braden）", a.braden, scaleLevelLabel("M-BRADEN", a.braden, DATA.bradenLabel(a.braden))) +
      riskItemHTML("营养（NRS2002）", a.nrs2002, scaleLevelLabel("M-NRS2002", a.nrs2002, "")) +
      '</div>' +
      '<p class="status-note">分级阈值来自量表定义；仅作护理风险提示，需护士核对。</p>' +
      '</section>' +

      '<section class="card overview-card"><h3>待办 <span class="card-sub">' + (findings.length ? findings.length + " 项" : "暂无") + '</span></h3>' +
      (findings.length
        ? '<div class="todo-list">' + findings.map(function (f) { return overviewTodoHTML(f, c); }).join("") + '</div>' +
          '<p class="todo-note">取自当前病例的规则检出（前 3 条），每条附规则号与依据。</p>'
        : '<div class="overview-empty"><strong>暂无待办</strong><p>当前病例的文书未触发规则。可进入实施记录继续书写。</p></div>') +
      '</section></div>' +

      '<div class="overview-grid overview-grid-2">' +
      '<section class="card overview-card overview-labs"><h3>检验与检查 <span class="card-sub">只读 · 不判读结果</span></h3>' +
      (labsHtml || '<div class="overview-empty"><strong>暂无检验与检查数据</strong><p>该病例未录入检验/检查结果，数值以报告为准。</p></div>') +
      '</section>' +
      '<section class="card overview-card"><h3>评测口径 <span class="card-sub">与临床规则分开计分</span></h3>' +
      '<div class="mini-kpis">' +
      miniKpi("文书规则", String(totalRules), "core " + coreRules + " · 扩展 " + extRules) +
      miniKpi("临床规则", String(clinicalRules), clinicalRange + " · 不参与 P/R") +
      miniKpi("core 检出", "49/50", "P 90.7% · R 98.0% · F1 0.9423") +
      miniKpi("扩展检出", "29", "H06–H10 · P06–P10") +
      '</div>' +
      '<p class="todo-note">干净文书误报 0 · 只读展示，口径与评测中心一致，不在首页重算。</p>' +
      '</section></div>';
  }

  function knowledgeCardStats() {
    var kb = (typeof window !== "undefined" && window.KB) ? window.KB : null;
    if (kb && Array.isArray(kb.knowledge) && kb.knowledge.length) {
      var cards = kb.knowledge;
      var cited = cards.filter(function (k) { return Array.isArray(k.citation_refs) && k.citation_refs.length > 0; }).length;
      return { total: cards.length, cited: cited, pending: Math.max(0, cards.length - cited), fallback: false };
    }
    var fallback = Array.isArray(DATA.knowledge) ? DATA.knowledge : [];
    var citedFallback = fallback.filter(function (k) { return Array.isArray(k.citation_refs) && k.citation_refs.length > 0; }).length;
    return { total: fallback.length, cited: citedFallback, pending: Math.max(0, fallback.length - citedFallback), fallback: true };
  }

  function evidenceLoopHTML() {
    var aiRun = State.aiEvalResults;
    var aiValue = aiRun ? (aiRun.metrics.valid + " 条建议") : "待运行";
    var aiFoot = aiRun ? "结果需护士核对" : "可在评测中心运行";
    var kb = (typeof window !== "undefined" && window.KB) ? window.KB : null;
    var citeCount = kb && Array.isArray(kb.citations) ? kb.citations.length : 0;
    var cardCount = kb && Array.isArray(kb.knowledge)
      ? kb.knowledge.filter(function (k) { return Array.isArray(k.citation_refs) && k.citation_refs.length > 0; }).length
      : 0;
    var gapCount = T05_CITATION_GAPS.length;
    var citeValue = citeCount ? (citeCount + " 条元数据") : "待补";
    var citeFoot = citeCount
      ? (cardCount + "/37 卡有引用" + (gapCount ? " · " + gapCount + " 条待补" : " · 无缺口"))
      : "来源 / locator 人工核对";
    var steps = [
      { k: "01", title: "规则质控", value: Object.keys(QC.RULES).length + " 条规则", foot: "8 类检查 · 已就绪", tone: "good" },
      { k: "02", title: "AI 语义补充", value: aiValue, foot: aiFoot, tone: aiRun ? "warning" : "neutral" },
      { k: "03", title: "引用台账", value: citeValue, foot: citeFoot, tone: gapCount ? "warning" : "good" },
      { k: "04", title: "护士核对", value: "待启动", foot: "每条建议需人工确认", tone: "warning" }
    ];
    return '<section class="evidence-loop">' +
      '<div class="evidence-loop-head"><div><div class="eyebrow">证据闭环</div><h2>规则 → AI → 引用 → 护士核对</h2></div>' +
      '<span class="badge badge-neutral">演示状态</span></div>' +
      '<div class="evidence-steps">' + steps.map(function (s) {
        return '<div class="evidence-step ' + s.tone + '">' +
          '<span class="step-k">' + s.k + '</span>' +
          '<strong>' + esc(s.title) + '</strong>' +
          '<div class="step-v">' + esc(s.value) + '</div>' +
          '<div class="step-f">' + esc(s.foot) + '</div>' +
          '</div>';
      }).join("") + '</div></section>';
  }

  function kpi(label, value, foot, tone) {
    return '<div class="kpi"><div class="kpi-label">' + esc(label) + '</div>' +
      '<div class="kpi-value">' + esc(value) + '</div>' +
      '<div class="kpi-foot ' + (tone === "danger" ? "text-danger" : "") + '">' + esc(foot || "") + '</div></div>';
  }

  function taskRow(t) {
    var meta = {
      overdue: { label: "已逾期", cls: "badge-danger", icon: "alert" },
      soon: { label: "即将到期", cls: "badge-warning", icon: "clock" },
      pending: { label: "待完成", cls: "badge-neutral", icon: "clock" }
    }[t.status];
    return '<div class="task-row">' +
      '<div class="task-icon ' + t.status + '">' + icon(meta.icon, 17) + '</div>' +
      '<div class="task-main"><strong>' + esc(t.case.name) + ' · ' + esc(t.title) + '</strong>' +
      '<span>' + esc(t.case.id) + ' · 截止 ' + esc(fmtDT(t.due)) + ' · ' + esc(relativeDue(t.due)) + '</span></div>' +
      '<span class="badge ' + meta.cls + '">' + meta.label + '</span>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="open-task" data-case="' + esc(t.caseId) + '" data-doc="' + esc(t.docType) + '">打开</button>' +
      '</div>';
  }

  function emptyState(title, sub) {
    return '<div class="empty"><div class="empty-icon">' + icon("check", 22) + '</div><strong>' + esc(title) + '</strong><p>' + esc(sub || "") + '</p></div>';
  }

  /* ---------- 评价分析（合并页：质量分析页签内容） ---------- */
  var QUALITY_DOC_LABELS = {
    admission: "入院评估",
    nursing: "护理记录",
    education: "健康教育",
    discharge: "出院指导"
  };
  var QUALITY_SEV_ORDER = ["critical", "major", "minor"];

  function qualitySevBucket(severity) {
    if (severity === "blocker") return "critical";
    return QUALITY_SEV_ORDER.indexOf(severity) >= 0 ? severity : "minor";
  }

  function qualitySevLabel(severity) {
    if (severity === "blocker") return "阻断";
    return severityMeta(severity).label;
  }

  /* 明细「依据」列：临床规则用 source + page，文书规则用 source 文本 + 规则号。 */
  function qualityFindingBasis(f) {
    var meta = f.clinicalRuleMeta || clinicalRuleMetaFor(f);
    if (meta) return String(meta.source || "临床规则") + (meta.page ? " " + meta.page : "");
    if (f.source && typeof f.source === "object") {
      return (f.source.title || "未提供来源") + (f.source.link_or_section ? " · " + f.source.link_or_section : "");
    }
    if (typeof f.source === "string" && f.source && f.source !== "document") return f.source;
    return "规则 " + (f.ruleId || "");
  }

  function kpiFilterButton(label, value, foot, tone, filter, active) {
    return '<button type="button" class="kpi kpi-filter' + (active ? " on" : "") + '" data-action="quality-sev" data-filter="' + esc(filter) + '" aria-pressed="' + (active ? "true" : "false") + '" title="' + esc(label + " " + value + " 条，点击筛选") + '">' +
      '<div class="kpi-label">' + esc(label) + '</div>' +
      '<div class="kpi-value">' + esc(value) + '</div>' +
      '<div class="kpi-foot' + (tone === "danger" ? " text-danger" : "") + '">' + esc(foot || "") + '</div></button>';
  }

  function qualityIssueRow(f) {
    var m = severityMeta(f.severity);
    var merged = (f.mergedFrom || []).filter(function (id) { return id !== f.ruleId; });
    var tierLabel = f.tier === "clinical" ? "临床规则" : f.tier === "extension" ? "扩展规则" : "文书规则";
    var tierCls = f.tier === "clinical" ? "clinical" : f.tier === "extension" ? "extension" : "core";
    return '<tr class="issue-row">' +
      '<td><span class="sev ' + m.cls + '">' + esc(qualitySevLabel(f.severity)) + '</span></td>' +
      '<td class="mono">' + esc(f.caseId) + '</td>' +
      '<td>' + esc(QUALITY_DOC_LABELS[f.docType] || docLabel(f.docType)) + '</td>' +
      '<td class="mono">' + esc(f.ruleId) + '<span class="rule-tier ' + tierCls + '">' + tierLabel + '</span>' +
      (merged.length ? '<span class="issue-merged"> + ' + esc(merged.join(", ")) + '</span>' : '') + '</td>' +
      '<td><div class="issue-title">' + esc(f.title) + '</div><div class="issue-desc">' + esc(f.message) + '</div></td>' +
      '<td><span class="issue-basis"><strong>依据：</strong>' + esc(qualityFindingBasis(f)) + '</span></td>' +
      '<td><button type="button" class="btn btn-sm btn-secondary" data-action="quality-open" data-case="' + esc(f.caseId) + '" data-doc="' + esc(f.docType) + '">去处理 →</button></td>' +
      '</tr>';
  }

  function qualityBodyHTML() {
    var all = allFindings();
    var sev = countBySeverity(all);
    var criticalTotal = (sev.critical || 0) + (sev.blocker || 0);

    /* KPI 口径拆分：按 finding 的 tier 动态统计，不写死数字。
       文书规则 = core + extension；临床规则 = clinical（不进 P/R）。 */
    var tierCounts = { core: 0, extension: 0, clinical: 0 };
    all.forEach(function (f) {
      var key = f.tier === "clinical" ? "clinical" : f.tier === "extension" ? "extension" : "core";
      tierCounts[key] += 1;
    });
    var docRuleCount = tierCounts.core + tierCounts.extension;
    var breakdownText = tierCounts.clinical
      ? "总问题 " + all.length + " = 文书规则 " + docRuleCount + " 条 + 临床规则 " + tierCounts.clinical + " 条（临床规则不参与 P/R）"
      : "总问题 " + all.length + " = 文书规则 " + docRuleCount + " 条";
    var byType = countByType(all);
    var maxType = byType.reduce(function (m, t) { return Math.max(m, t.value); }, 1);

    var byCase = DATA.cases.map(function (c) {
      var fs = all.filter(function (f) { return f.caseId === c.id; });
      var s = countBySeverity(fs);
      return { case: c, count: fs.length, critical: s.critical, major: s.major, minor: s.minor };
    });
    var maxCase = byCase.reduce(function (m, x) { return Math.max(m, x.count); }, 1);

    var ruleMap = {};
    all.forEach(function (f) {
      if (!ruleMap[f.ruleId]) {
        ruleMap[f.ruleId] = { ruleId: f.ruleId, title: f.title, count: 0, severity: f.severity };
      }
      ruleMap[f.ruleId].count += 1;
    });
    var rules = Object.keys(ruleMap).map(function (k) { return ruleMap[k]; })
      .sort(function (a, b) { return b.count - a.count; });

    var typeBars = byType.map(function (t) {
      return { label: t.label, value: t.value, display: String(t.value), hint: t.value + " 条" };
    });
    var caseBars = byCase.map(function (x) {
      return {
        label: x.case.id + " " + x.case.name.replace("（模拟）", ""),
        value: x.count,
        display: String(x.count),
        hint: x.critical + " 阻断 / " + x.major + " 重要 / " + x.minor + " 提示"
      };
    });

    /* 筛选状态：严重度与病例叠加；再次点击已选项取消。 */
    var activeSev = ["all", "critical", "major", "minor"].indexOf(State.qualitySev) >= 0 ? State.qualitySev : "all";
    var activeCase = DATA.cases.some(function (c) { return c.id === State.qualityCase; }) ? State.qualityCase : "all";
    var filtered = all.filter(function (f) {
      if (activeSev !== "all" && qualitySevBucket(f.severity) !== activeSev) return false;
      if (activeCase !== "all" && f.caseId !== activeCase) return false;
      return true;
    });

    var caseCounts = {};
    DATA.cases.forEach(function (c) { caseCounts[c.id] = 0; });
    all.forEach(function (f) { if (caseCounts[f.caseId] !== undefined) caseCounts[f.caseId] += 1; });

    var caseChips = '<button type="button" class="case-chip' + (activeCase === "all" ? " on" : "") + '" data-action="quality-case" data-case="all" aria-pressed="' + (activeCase === "all" ? "true" : "false") + '">全部病例 <b>' + all.length + '</b></button>' +
      DATA.cases.map(function (c) {
        return '<button type="button" class="case-chip' + (activeCase === c.id ? " on" : "") + '" data-action="quality-case" data-case="' + esc(c.id) + '" aria-pressed="' + (activeCase === c.id ? "true" : "false") + '" title="' + esc(c.id + " · " + c.name + " · " + caseCounts[c.id] + " 条") + '">' +
          esc(c.id) + ' <b>' + caseCounts[c.id] + '</b></button>';
      }).join("");

    var groups = QUALITY_SEV_ORDER.map(function (key) {
      var groupRows = filtered.filter(function (f) { return qualitySevBucket(f.severity) === key; });
      groupRows.sort(function (a, b) {
        if (a.caseId !== b.caseId) return a.caseId < b.caseId ? -1 : 1;
        var da = QUALITY_DOC_TYPES.indexOf(a.docType);
        var db = QUALITY_DOC_TYPES.indexOf(b.docType);
        if (da !== db) return da - db;
        return String(a.ruleId).localeCompare(String(b.ruleId));
      });
      return { key: key, rows: groupRows };
    }).filter(function (g) { return g.rows.length; });

    var detailHTML = groups.length
      ? '<div class="table-wrap"><table class="table issue-table"><thead><tr><th>级别</th><th>病例</th><th>文书</th><th>规则</th><th>问题</th><th>依据</th><th>操作</th></tr></thead><tbody>' +
        groups.map(function (g) {
          return '<tr class="issue-group"><td colspan="7"><span class="issue-group-label">' + esc(qualitySevLabel(g.key)) + ' 级 · ' + g.rows.length + ' 条</span></td></tr>' +
            g.rows.map(qualityIssueRow).join("");
        }).join("") +
        '</tbody></table></div>'
      : '<div class="quality-empty">当前筛选下没有问题</div>';

    var filterText = (activeCase === "all" ? "全部病例" : activeCase) + " · " +
      (activeSev === "all" ? "全部问题" : qualitySevLabel(activeSev) + " 级");

    var typeTable = '<details class="table-details"><summary>表格视图</summary><div class="table-wrap"><table class="table">' +
      '<thead><tr><th>问题类型</th><th class="num">数量</th></tr></thead><tbody>' +
      (byType.length
        ? byType.map(function (t) { return '<tr><td>' + esc(t.label) + '</td><td class="num">' + t.value + '</td></tr>'; }).join("")
        : '<tr><td colspan="2" class="muted">暂无数据</td></tr>') +
      '</tbody></table></div></details>';

    var caseRows = byCase.map(function (x) {
      return '<tr><td class="mono">' + esc(x.case.id) + '</td><td>' + esc(x.case.name) + '</td>' +
        '<td class="num">' + x.count + '</td><td class="num">' + x.critical + '</td>' +
        '<td class="num">' + x.major + '</td><td class="num">' + x.minor + '</td></tr>';
    }).join("");

    var ruleRows = rules.length
      ? rules.map(function (r) {
        var m = severityMeta(r.severity);
        return '<tr><td class="mono">' + esc(r.ruleId) + '</td><td>' + esc(r.title) + '</td>' +
          '<td><span class="sev ' + m.cls + '">' + m.label + '</span></td><td class="num">' + r.count + '</td></tr>';
      }).join("")
      : '<tr><td colspan="4" class="muted">暂无规则命中</td></tr>';

    return '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>口径：</strong>统计单位是 finding 实例，数据来自模拟病例与当前文书；这是规则引擎输出，不是临床质量指标。</div></div>' +
      '<div class="kpi-row">' +
      kpiFilterButton("总问题", all.length, "当前所有演示文书", "", "all", activeSev === "all") +
      kpiFilterButton("阻断", criticalTotal, "需优先处理", criticalTotal ? "danger" : "", "critical", activeSev === "critical") +
      kpiFilterButton("重要", sev.major, "需核对修改", "", "major", activeSev === "major") +
      kpiFilterButton("提示", sev.minor, "建议完善", "", "minor", activeSev === "minor") +
      '</div>' +
      '<p class="quality-scope quality-breakdown">' + icon("info", 14) + ' ' + esc(breakdownText) + '</p>' +
      '<p class="quality-scope">' + icon("info", 14) + ' 口径：入院评估 + 护理记录 × 11 病例；不含健康教育/出院指导。</p>' +
      '<p class="quality-scope">' + icon("info", 14) + ' 这是全科视角（全部病例的入院评估与护理记录）；单患者问题请看「实施记录」右侧实时质控。</p>' +
      '<div class="quality-filterbar">' +
      '<span>当前筛选：<b>' + esc(filterText) + '</b></span>' +
      '<span>（' + filtered.length + ' 条）</span>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="quality-clear">清除筛选</button>' +
      '</div>' +
      '<section class="card quality-case-card"><div class="card-head"><div><div class="eyebrow">按病例看</div><h2>病例筛选</h2></div>' +
      '<span class="badge badge-neutral">' + DATA.cases.length + ' 个病例</span></div>' +
      '<div class="quality-case-chips">' + caseChips + '</div></section>' +
      '<section class="card quality-issues"><div class="card-head"><div><div class="eyebrow">问题明细</div><h2>逐条问题与处理入口</h2></div>' +
      '<span class="badge badge-neutral">' + filtered.length + ' / ' + all.length + ' 条</span></div>' +
      '<p class="muted small">聚合 11 个病例 × 2 类文书（入院评估 / 护理记录）的规则结果，KPI 与下表同源同数；点「去处理」跳到对应文书的实时质控。</p>' +
      detailHTML + '</section>' +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">问题类型</div><h2>分布</h2></div>' +
      '<span class="badge badge-neutral">共 ' + all.length + ' 条</span></div>' +
      (byType.length ? Charts.bars(typeBars, { max: maxType, ariaLabel: "质控问题类型分布" }) : emptyState("暂无问题", "当前文书未触发规则。")) +
      typeTable + '</section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">按病例</div><h2>问题数量</h2></div>' +
      '<span class="badge badge-neutral">' + DATA.cases.length + ' 个病例</span></div>' +
      (byCase.some(function (x) { return x.count > 0; })
        ? Charts.bars(caseBars, { max: maxCase, ariaLabel: "按病例的质控问题数量" })
        : emptyState("暂无问题", "当前文书未触发规则。")) +
      '<div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>病例</th><th>姓名</th><th class="num">总数</th><th class="num">阻断</th><th class="num">重要</th><th class="num">提示</th></tr></thead><tbody>' +
      caseRows + '</tbody></table></div></section>' +
      '</div>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">规则命中</div><h2>哪条规则最常触发</h2></div>' +
      '<span class="badge badge-neutral">' + rules.length + ' 条规则命中</span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>编号</th><th>规则</th><th>级别</th><th class="num">命中</th></tr></thead><tbody>' +
      ruleRows + '</tbody></table></div></section>';
  }

  function renderCases() {
    var filtered = filterCases();
    return '<div class="page-head"><div><div class="eyebrow">病例库</div><h1>模拟病例</h1>' +
      '<p class="lead">全部为人工编写的教学病例，不含真实患者信息。选择病例进入文书质控工作台。</p></div>' +
      '<div class="head-actions"><button type="button" class="btn btn-secondary" data-action="go-dashboard">' + icon("dashboard") + ' 返回工作台</button></div></div>' +
      '<div class="filter-row">' +
      '<label class="search-box">' + icon("search", 17) + '<input type="search" data-case-search placeholder="搜索姓名、诊断、病例编号" value="' + esc(State.caseQuery) + '"></label>' +
      '<select class="input select filter-select" data-case-filter>' +
      option("all", "全部病种", State.caseFilter) + option("HF", "心力衰竭", State.caseFilter) + option("PCI", "冠心病 / PCI", State.caseFilter) +
      '</select>' +
      '<span class="muted small" id="case-count">' + filtered.length + ' 个病例</span>' +
      '</div>' +
      '<div class="case-grid" id="case-grid">' + (filtered.length ? filtered.map(caseCard).join("") : emptyState("没有匹配的病例", "试试更换关键词或筛选条件。")) + '</div>';
  }

  function filterCases() {
    var q = (State.caseQuery || "").trim().toLowerCase();
    return DATA.cases.filter(function (c) {
      if (State.caseFilter !== "all" && c.scenario !== State.caseFilter) return false;
      if (!q) return true;
      return (c.name + " " + c.diagnosis + " " + c.id + " " + c.chiefComplaint).toLowerCase().indexOf(q) >= 0;
    });
  }

  function option(value, label, current) {
    return '<option value="' + esc(value) + '"' + (String(current) === String(value) ? " selected" : "") + '>' + esc(label) + '</option>';
  }

  function caseCard(c) {
    var fCount = runFor(c.id, "admission").length + runFor(c.id, "nursing").length;
    var v = c.vitals.latest;
    var scenario = c.scenario === "HF" ? "心力衰竭" : "冠心病 / PCI";
    return '<article class="case-card">' +
      '<div class="case-top"><span class="badge badge-brand">' + scenario + '</span>' +
      '<span class="muted small mono">' + esc(c.id) + '</span></div>' +
      '<h3>' + esc(c.name) + '</h3>' +
      '<p class="case-diagnosis">' + esc(c.diagnosis) + '</p>' +
      '<div class="case-meta"><span>' + c.age + ' 岁 · ' + esc(c.sex) + '</span><span>' + esc(c.nurseLevel) + '</span><span>' + esc(c.severity) + '</span></div>' +
      '<div class="case-vitals">' +
      '<span><b>' + v.hr + '</b> 次/分</span><span><b>' + v.sbp + '/' + v.dbp + '</b> mmHg</span><span><b>' + v.spo2 + '</b>% SpO₂</span>' +
      '</div>' +
      '<div class="case-foot">' +
      '<span class="badge ' + (fCount ? "badge-warning" : "badge-good") + '">' + fCount + ' 条质控问题</span>' +
      '<span class="muted small">' + esc(fmtDT(c.admission)) + ' 入院</span>' +
      '</div>' +
      '<button type="button" class="btn btn-secondary btn-block" data-action="open-case" data-case="' + esc(c.id) + '">打开工作台 ' + icon("chevron", 15) + '</button>' +
      '</article>';
  }

  /* ---------- 文书质控工作台 ---------- */
  function ruleTier(ruleId) {
    if (window.RULE_TIERS) {
      if (window.RULE_TIERS.core && window.RULE_TIERS.core.indexOf(ruleId) >= 0) return "core";
      if (window.RULE_TIERS.extension && window.RULE_TIERS.extension.indexOf(ruleId) >= 0) return "extension";
      if (window.RULE_TIERS.clinical && window.RULE_TIERS.clinical.indexOf(ruleId) >= 0) return "clinical";
    }
    return "core";
  }

  function issueTypeFor(f) {
    if (window.RULE_ISSUE_MAP) return window.RULE_ISSUE_MAP.map(f.ruleId, f.errorType);
    return f.issueType || "not_recorded";
  }

  function clinicalRuleMetaFor(f) {
    if (!window.ClinicalRules || !f) return null;
    var ids = [f.ruleId].concat(f.mergedFrom || []);
    for (var i = 0; i < ids.length; i++) {
      var meta = window.ClinicalRules.RULES && window.ClinicalRules.RULES[ids[i]];
      if (meta) return meta;
    }
    return null;
  }

  function buildLayeredFindings(c, docType, doc) {
    if (!window.FindingPipeline || !window.ClinicalRules) return QC.run(c, docType, doc);
    var meta = { caseId: c.id, docType: docType };
    var qcList = QC.run(c, docType, doc).map(function (f) {
      return window.FindingPipeline.normalize({
        id: f.id, ruleId: f.ruleId,
        tier: ruleTier(f.ruleId),
        source: f.source || "document",
        caseId: c.id, docType: docType,
        field: f.field || "",
        issueType: issueTypeFor(f),
        severity: f.severity,
        title: f.title,
        message: f.message,
        suggestion: f.suggestion,
        evidence: f.evidence || null,
        valueSignature: "", recordId: f.recordId || ""
      }, meta);
    });
    var clinicalList = window.ClinicalRules.run(c, docType, doc).findings.map(function (f) {
      return window.FindingPipeline.normalize(f, meta);
    });
    // 无临床规则时保留文书 finding 原数量，避免改变常规病例的既有展示（V5）。
    var kept = clinicalList.length
      ? window.FindingPipeline.dedupe(qcList.concat(clinicalList)).kept
      : qcList;
    kept.forEach(function (f) {
      var clinicalMeta = clinicalRuleMetaFor(f);
      if (clinicalMeta) f.clinicalRuleMeta = clinicalMeta;
    });
    kept.clinicalCount = clinicalList.length;
    return kept;
  }

  function clinicalCitation(meta) {
    if (!meta) return "";
    var source = String(meta.source || "");
    var base = source.match(/^[^（]+（[^，）]+/);
    return (base ? base[0] + "）" : source) + (meta.page || "");
  }

  function renderWorkspace() {
    var r = State.route;
    var c = caseById(r.caseId || State.caseId);
    State.caseId = c.id;
    var docType = ["admission", "nursing", "education", "discharge", "temp", "io"].indexOf(r.docType) >= 0 ? r.docType : "nursing";
    State.docType = docType;
    localStorage.setItem("qc.caseId", c.id);
    localStorage.setItem("qc.docType", docType);
    var currentKey = docKey(c.id, docType);
    if (State.aiFindingsKey && State.aiFindingsKey !== currentKey) {
      State.aiFindings = [];
      State.aiFindingsKey = null;
      State.aiUncertainties = [];
      State.aiBlocked = [];
    }
    var isTemp = docType === "temp";
    var isIo = docType === "io";
    var doc = (isTemp || isIo) ? null : getDoc(c.id, docType);
    if (docType === "nursing") syncRecordSelection(c.id, doc);
    var findings = (isTemp || isIo) ? [] : buildLayeredFindings(c, docType, doc);
    State.lastQC = findings;

    return '<div class="workspace-head">' +
      '<div><div class="eyebrow">文书质控 · ' + esc(c.id) + '</div>' +
      '<h1>' + esc(c.name) + '</h1>' +
      '<p class="lead">' + esc(c.diagnosis) + ' · ' + esc(c.nurseLevel) + ' · ' + esc(c.allergy) + ' · 床号 ' + esc(c.bed || '—') + ' · 住院号 ' + esc(c.mrn || c.id) + '</p></div>' +
      '<div class="workspace-tools">' +
      '<label class="select-inline"><span class="sr-only">选择病例</span><select class="input select" data-select-case>' +
      DATA.cases.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === c.id ? " selected" : "") + '>' + esc(x.id + " · " + x.name) + '</option>'; }).join("") +
      '</select></label>' +
      '<button type="button" class="btn btn-primary" data-action="go-nursing-edit">' + icon("edit") + ' 编辑护理记录</button>' +
      '<button type="button" class="btn btn-secondary" data-action="go-cases">' + icon("folder") + ' 病例库</button>' +
      '</div></div>' +
      '<div class="tabs" role="tablist">' +
      tab("admission", "入院护理评估", docType) + tab("nursing", "护理记录（连续病程）", docType) +
      tab("education", "健康教育记录", docType) + tab("discharge", "出院指导", docType) + tab("temp", "体温单", docType) + tab("io", "出入量", docType) +
      '<span class="tabs-note">' + icon("clock", 14) + ' 演示时钟 ' + esc(fmtDT(State.clock)) + '</span>' +
      '</div>' +
      (isTemp || isIo ? "" : correctionDocBannerHTML(c.id, docType)) +
      (isTemp || isIo
        ? '<div class="workspace-grid"><section class="workspace-main" style="grid-column:1/-1;min-width:0">' + (isTemp ? window.TempChart.render(c) : window.IoView.render(c)) + '</section></div>'
        : docType === "nursing"
          ? clinicalWorkspaceHTML(c, doc, findings)
          : '<div class="workspace-grid">' +
            '<aside class="workspace-side">' + caseSummary(c) + '</aside>' +
            '<section class="workspace-main">' + editorHTML(c, docType, doc) + '</section>' +
            '<aside class="workspace-qc" id="qc-panel">' + qcPanelHTML(c, docType, doc, findings) + '</aside>' +
            '</div>' + correctionLogHTML(c.id));
  }

  function tab(key, label, current) {
    return '<button type="button" class="tab' + (current === key ? " active" : "") + '" data-action="select-doc" data-doc="' + key + '" role="tab" aria-selected="' + (current === key) + '">' + esc(label) + '</button>';
  }

  function labsExamsHTML(c) {
    if (!c || (!c.labs && !c.exams)) return "";
    var labs = c.labs || {}, exams = c.exams || {};
    var labLabels = { potassium: "血钾", sodium: "血钠", creatinine: "肌酐", bnp: "BNP", ctni: "肌钙蛋白", inr: "INR", platelet: "血小板" };
    var examLabels = { lvef: "LVEF", sixmwt: "6MWT" };
    function arrow(flag) { return flag === "low" ? " ↓" : flag === "high" ? " ↑" : ""; }
    function item(label, obj) {
      if (!obj || obj.value === undefined) return "";
      return label + " " + obj.value + (obj.unit ? " " + obj.unit : "") + arrow(obj.flag);
    }
    var labParts = Object.keys(labLabels).map(function (k) { return item(labLabels[k], labs[k]); }).filter(Boolean);
    var examParts = Object.keys(examLabels).map(function (k) { return item(examLabels[k], exams[k]); }).filter(Boolean);
    if (!labParts.length && !examParts.length) return "";
    return '<div class="labs-exams" data-labs-exams style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">' +
      '<div class="subhead">检验与检查</div>' +
      (labParts.length ? '<div class="small"><strong>检验：</strong>' + labParts.map(esc).join(" · ") + '</div>' : '') +
      (examParts.length ? '<div class="small"><strong>检查：</strong>' + examParts.map(esc).join(" · ") + '</div>' : '') +
      '<div class="muted small" style="margin-top:4px">依据：数值以检验/检查报告为准；本系统不判读结果，仅用于提示记录完整性</div>' +
      '</div>';
  }

  function caseSummary(c) {
    var v = c.vitals.latest;
    var a = c.assessments;
    var riskChips = [
      "Braden " + a.braden + "（" + DATA.bradenLabel(a.braden) + "）",
      "Morse " + a.morse + "（" + DATA.morseLabel(a.morse) + "）",
      "Barthel " + a.barthel,
      "GCS " + a.gcs,
      "NRS2002 " + a.nrs2002,
      a.nyha && a.nyha !== "—" ? "NYHA " + a.nyha : null
    ].filter(Boolean);

    return '<div class="card patient-card">' +
      '<div class="patient-head"><div class="avatar">' + esc(c.name.slice(0, 1)) + '</div>' +
      '<div><h3>' + esc(c.name) + '</h3><div class="muted small">' + esc(c.id) + ' · ' + c.age + ' 岁 · ' + esc(c.sex) + '</div></div></div>' +
      '<div class="badge-row"><span class="badge badge-brand">' + (c.scenario === "HF" ? "心力衰竭" : "冠心病 / PCI") + '</span>' +
      '<span class="badge badge-neutral">' + esc(c.nurseLevel) + '</span>' +
      '<span class="badge ' + (c.severity === "危重" ? "badge-danger" : c.severity === "稳定" ? "badge-good" : "badge-warning") + '">' + esc(c.severity) + '</span></div>' +
      '<dl class="kv">' +
      kv("床号", c.bed || "—") +
      kv("住院号", c.mrn || c.id) +
      kv("主诉", c.chiefComplaint) +
      kv("过敏史", c.allergy) +
      kv("合并症", c.comorbidities.join("、")) +
      kv("入院", fmtFullDT(c.admission)) +
      '</dl>' +
      '<div class="subhead">最近生命体征 <span class="muted small">' + esc(fmtDT(v.time)) + '</span></div>' +
      '<div class="vitals-grid">' +
      vital("体温", v.temp + "℃") + vital("心率", v.hr + " 次/分") + vital("呼吸", v.rr + " 次/分") +
      vital("血压", v.sbp + "/" + v.dbp) + vital("SpO₂", v.spo2 + "%") + vital("疼痛", v.pain + " 分") +
      vital("体重", v.weight + " kg") +
      '</div>' +
      '<div class="subhead">风险评估</div>' +
      '<div class="chips">' + riskChips.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join("") + '</div>' +
      '<details class="mini-details"><summary>医嘱 ' + c.orders.length + ' 条</summary><div class="order-list">' +
      c.orders.map(function (o) {
        return '<div class="order-item"><span class="mono small">' + esc(o.id) + '</span><span>' + esc(o.content) + '</span></div>';
      }).join("") + '</div></details>' +
      '<details class="mini-details"><summary>护理事件</summary><div class="timeline">' +
      c.events.map(function (e) {
        return '<div class="timeline-item"><span class="timeline-time">' + esc(fmtDT(e.time)) + '</span><span>' + esc(e.text) + '</span></div>';
      }).join("") + '</div></details>' +
      (c.io ? '<div class="io-note"><span>出入量（' + esc(c.io.period) + '）</span><b>入 ' + c.io.intake + ' / 出 ' + c.io.output + ' ml</b></div>' : '') +
      labsExamsHTML(c) +
      '</div>';
  }

  function kv(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function vital(label, value) {
    return '<div class="vital"><span class="vital-label">' + esc(label) + '</span><b class="vital-value">' + esc(value) + '</b></div>';
  }

  async function extractDocxText(buffer) {
    var bytes = new Uint8Array(buffer);
    var dv = new DataView(buffer);
    var eocd = -1;
    var min = Math.max(0, bytes.length - 65557);
    for (var i = bytes.length - 22; i >= min; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("不是有效的 docx 文件");
    var count = dv.getUint16(eocd + 10, true);
    var p = dv.getUint32(eocd + 16, true);
    var target = null;
    var dec = new TextDecoder("utf-8");
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var commentLen = dv.getUint16(p + 32, true);
      var name = dec.decode(bytes.slice(p + 46, p + 46 + nameLen));
      if (name === "word/document.xml") {
        target = { offset: dv.getUint32(p + 42, true) };
        break;
      }
      p += 46 + nameLen + extraLen + commentLen;
    }
    if (!target) throw new Error("docx 中没有 word/document.xml");
    var lh = target.offset;
    if (dv.getUint32(lh, true) !== 0x04034b50) throw new Error("docx 本地文件头异常");
    var method = dv.getUint16(lh + 8, true);
    var compSize = dv.getUint32(lh + 18, true);
    var lnameLen = dv.getUint16(lh + 26, true);
    var lextraLen = dv.getUint16(lh + 28, true);
    var start = lh + 30 + lnameLen + lextraLen;
    var data = bytes.slice(start, start + compSize);
    var xml;
    if (method === 0) {
      xml = dec.decode(data);
    } else if (method === 8 && typeof DecompressionStream !== "undefined") {
      var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      xml = await new Response(stream).text();
    } else {
      throw new Error("docx 压缩格式暂不支持");
    }
    return xml
      .replace(/<w:tab\/>/g, "\t")
      .replace(/<\/w:p>/g, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .trim();
  }

  function parseIntakeText(text) {
    var t = String(text || "").replace(/\r\n/g, "\n");
    function grab(label) {
      var re = new RegExp("(?:^|[\\n\\s，,；;])(?:" + label + ")\\s*[：:]\\s*([^\\n]+)", "i");
      var m = t.match(re);
      return m ? m[1].trim() : "";
    }
    function toIso(v) {
      var m = String(v || "").match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
      return m ? (m[1] + "-" + m[2] + "-" + m[3] + "T" + m[4] + ":" + m[5]) : "";
    }
    var vitalsText = grab("生命体征");
    function vital(re, fallback) {
      var m = vitalsText.match(re);
      return m ? Number(m[1]) : fallback;
    }
    var bp = vitalsText.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    var recordedAt = toIso(grab("记录时间"));
    var admission = toIso(grab("入院时间")) || recordedAt;
    var temp = vital(/(?:^|[,\s，；])(?:T|体温)\s*([0-9.]+)/i, 0);
    var hr = vital(/(?:^|[,\s，；])(?:P|HR|脉搏)\s*([0-9]+)/i, 0);
    var rr = vital(/(?:^|[,\s，；])(?:R|RR|呼吸)\s*([0-9]+)/i, 0);
    var spo2 = vital(/(?:SpO2|SPO2|血氧饱和度|血氧)\s*([0-9.]+)/i, 0);
    var idLine = t.split("\n").filter(function (line) { return /姓名|性别|年龄|床号|住院号/.test(line); })[0] || "";
    function idField(label) {
      var m = idLine.match(new RegExp(label + "\\s*[：:]\\s*([^\\s，,；;]+)"));
      return m ? m[1].trim() : "";
    }
    var name = idField("姓名") || "自主录入（模拟）";
    var sex = idField("性别") || "未填";
    var age = Number((idField("年龄") || "").replace(/[^0-9]/g, "")) || 0;
    var bed = idField("床号") || "";
    var mrn = idField("住院号") || "";
    var department = idField("科室") || "心内科";
    var diagnosis = grab("诊断") || "未提供（模拟）";
    var chief = grab("主诉") || grab("病情观察") || "自主录入模拟记录";
    var scenario = /PCI|支架|冠脉|心肌梗死/i.test(t) ? "PCI" : "HF";
    var latest = {
      time: recordedAt || admission || "",
      temp: temp, hr: hr, rr: rr,
      sbp: bp ? Number(bp[1]) : 0,
      dbp: bp ? Number(bp[2]) : 0,
      spo2: spo2, pain: 0, weight: 0
    };
    var caseObj = {
      id: "MANUAL-001", scenario: scenario, name: name, age: age, sex: sex,
      bed: bed, mrn: mrn,
      admission: admission, diagnosis: diagnosis, department: department,
      nurseLevel: "未填", severity: "自主录入", allergy: grab("过敏史") || "未提供",
      comorbidities: [], chiefComplaint: chief, edema: /水肿/.test(t),
      vitals: { latest: latest, history: [latest] },
      io: { period: admission, hours: 0, intake: 0, output: 0, urine: 0, total: 0 },
      assessments: { braden: 0, morse: 0, barthel: 0, gcs: 0, nrs2002: 0, nyha: "—" },
      orders: [], events: []
    };
    /* 标准 records 结构：临床规则（C 段）与 records 工具依赖 vitals 嵌套/oxygen_therapy。 */
    var signature = grab("护士签名") || grab("签名") || "";
    var signTime = grab("签名时间") || "";
    var consciousness = grab("意识") || "";
    var observation = grab("病情观察") || "";
    var reportedTo = grab("报告医师") || "";
    var reportTime = (reportedTo.match(/(\d{1,2}:\d{2})/) || [])[1] || "";
    var oxygenTherapy = grab("氧疗") || "";
    var skin = grab("皮肤") || "";
    var catheter = grab("导管") || "";
    var measures = [grab("护理措施"), grab("执行医嘱")].filter(Boolean);
    var outcomeText = [grab("效果评价"), grab("护理结果")].filter(Boolean).join("；");
    var education = grab("健康教育") || "";
    var understanding = /理解/.test(education) ? "表示理解" : "";
    var vitals = {
      T: temp ? String(temp) : "",
      P: hr ? String(hr) : "",
      R: rr ? String(rr) : "",
      BP: bp ? bp[1] + "/" + bp[2] : "",
      SpO2: spo2 ? String(spo2) : ""
    };
    var hasVitals = !!(vitals.T || vitals.P || vitals.R || vitals.BP || vitals.SpO2);
    var missingFields = [];
    if (!recordedAt) missingFields.push("time");
    if (!consciousness) missingFields.push("consciousness");
    if (!hasVitals) missingFields.push("vitals");
    if (!observation) missingFields.push("observation_report");
    if (!reportedTo && observation) missingFields.push("reported_to");
    if (!measures.length) missingFields.push("intervention");
    if (!outcomeText) missingFields.push("outcome");
    if (!education) missingFields.push("education");
    if (!signature) missingFields.push("signer");
    if (!signTime && signature) missingFields.push("sign_time");

    var doc = {
      docType: "nursing", status: "draft",
      fields: {
        recordedAt: recordedAt,
        shift: "",
        signature: signature,
        isFirst: "true",
        problem: grab("护理问题") || "",
        intervention: grab("护理措施") || grab("执行医嘱") || "",
        outcome: grab("护理结果") || grab("效果评价") || ""
      },
      records: [{
        record_id: "REC-001",
        time: recordedAt,
        shift: "",
        consciousness: consciousness,
        vitals: vitals,
        oxygen_therapy: oxygenTherapy,
        skin: skin,
        catheter: catheter,
        observation_report: {
          symptom: observation,
          finding: "",
          reported_to: reportedTo,
          report_time: reportTime
        },
        intervention: { orders_executed: [], nursing_measures: measures },
        evaluation_education: {
          outcome: outcomeText,
          education: education,
          audience: "",
          understanding: understanding,
          family_informed: /家属/.test(t)
        },
        missing_fields: missingFields,
        status: "draft",
        signer: signature,
        sign_time: signTime,
        provenance: { source: "intake-parse", legacy: false }
      }],
      text: t
    };
    return { caseObj: caseObj, doc: doc, parsed: {
      name: name, sex: sex, age: age, department: department,
      bed: bed, mrn: mrn,
      admission: admission, recordedAt: recordedAt,
      consciousness: grab("意识"), vitals: vitalsText,
      signature: grab("护士签名") || grab("签名"), diagnosis: diagnosis
    }};
  }

  function runIntakeQC() {
    if (!State.intakeText.trim()) { toast("请先粘贴一份模拟护理记录"); return; }
    var parsed = parseIntakeText(State.intakeText);
    State.intakeMeta = parsed.parsed;
    State.intakeFindings = QC.run(parsed.caseObj, "nursing", parsed.doc);
    State.intakeAnalysis = window.NursingAnalyzer
      ? window.NursingAnalyzer.analyze(State.intakeText, { findings: State.intakeFindings })
      : null;
    render();
    toast("自主质控已运行");
  }

  function analysisIssueCard(x) {
    return '<article class="analysis-issue">' +
      '<div class="analysis-issue-top"><span class="badge badge-neutral">' + esc(x.module) + '</span>' +
      '<span class="mono small">' + esc(x.ruleId) + '</span>' +
      '<span class="badge badge-warning">' + esc(x.defect_type || "record_missing") + '</span>' +
      '<span class="badge badge-warning">需人工复核</span>' +
      (x.crossModule ? '<span class="badge badge-brand">需跨模块核实</span>' : '') + '</div>' +
      '<h3>' + esc(x.defect) + '</h3>' +
      '<p><strong>时间位置：</strong>' + esc(x.time) + '</p>' +
      '<p><strong>病历证据：</strong>' + esc(x.evidence) + '</p>' +
      '<p><strong>可能缺陷：</strong>' + esc(x.defect) + '；需结合上下文判断。</p>' +
      '<p><strong>修改建议：</strong>' + esc(x.suggestion) + '</p>' +
      '<p class="muted small"><strong>关联规则：</strong>' + esc(x.ruleId) + ' · ' + esc(x.basis) + '</p>' +
      '<p class="muted small"><strong>边界：</strong>' + esc(x.boundary || "仅基于当前护理记录文本；需人工复核。") + '</p>' +
      '</article>';
  }

  function analysisHTML(a) {
    if (!a) return emptyState("等待运行", "粘贴模拟病历后点击“运行质控”，生成七步分析报告。");
    var modules = a.modules.map(function (m) {
      return '<span class="analysis-chip ' + (m.status === "present" ? "present" : "missing") + '">' +
        (m.status === "present" ? "✓ " : "! ") + esc(m.name) + '</span>';
    }).join("");
    var fields = a.fields.map(function (f) {
      var mark = f.status === "empty"
        ? '<span class="badge badge-warning">字段未填写</span>'
        : (f.status === "vague"
          ? '<span class="badge badge-warning">内容空泛</span>'
          : '<span class="badge badge-good">内容具体</span>');
      return '<tr><td>' + esc(f.module) + '</td><td>' + esc(f.label) + '</td><td>' + esc(f.value || "—") + '</td><td class="mono">' + esc(f.time || "—") + '</td><td>' + esc(f.recorder || "—") + '</td><td>' + mark + '</td></tr>';
    }).join("");
    var timeline = a.timeline.length
      ? '<ol class="analysis-timeline">' + a.timeline.map(function (x) {
        return '<li><time class="mono">' + esc(x.time || "时间未填") + '</time><span>' + esc(x.event) + '</span></li>';
      }).join("") + '</ol>'
      : '<p class="muted small">未解析到带时间的病程事件。</p>';
    var context = a.context.map(function (c) {
      return '<span class="analysis-chip ' + (c.found ? "present" : "missing") + '" title="' + esc(c.evidence) + '">' +
        (c.found ? "✓ " : "— ") + esc(c.name) + '</span>';
    }).join("");
    var loops = a.loops.map(function (l) {
      return '<tr><td>' + esc(l.chain) + '</td><td>' + esc(l.observation) + '</td><td>' + esc(l.report) + '</td><td>' + esc(l.execution) + '</td><td>' + esc(l.evaluation) + '</td><td>' + esc(l.education) + '</td>' +
        '<td><span class="badge ' + (l.status === "closed" ? "badge-good" : "badge-warning") + '">' + (l.status === "closed" ? "闭环完整" : "缺口：" + esc(l.missing.join("、")) ) + '</span></td></tr>';
    }).join("");
    var issues = a.issues.length
      ? a.issues.map(analysisIssueCard).join("")
      : '<p class="muted small">未生成疑似问题；仍需人工核对。</p>';
    return '<div class="analysis-grid">' +
      '<section class="card analysis-card"><div class="card-head"><div><div class="eyebrow">步骤 1</div><h2>病历结构识别</h2></div><span class="badge badge-neutral">' + a.modules.filter(function (m) { return m.status === "present"; }).length + '/' + a.modules.length + '</span></div><div class="analysis-chips">' + modules + '</div></section>' +
      '<section class="card analysis-card analysis-wide"><div class="card-head"><div><div class="eyebrow">步骤 2</div><h2>字段提取</h2></div><span class="badge badge-neutral">' + a.fields.length + ' 项</span></div><div class="table-wrap"><table class="table analysis-fields"><thead><tr><th>模块</th><th>字段</th><th>值</th><th>时间</th><th>记录者</th><th>状态</th></tr></thead><tbody>' + fields + '</tbody></table></div></section>' +
      '<section class="card analysis-card analysis-wide"><div class="card-head"><div><div class="eyebrow">步骤 3</div><h2>时间线</h2></div><span class="badge badge-neutral">' + a.timeline.length + ' 个事件</span></div>' + timeline + '</section>' +
      '<section class="card analysis-card"><div class="card-head"><div><div class="eyebrow">步骤 4</div><h2>临床语境</h2></div><span class="badge badge-neutral">心衰 / 冠心病</span></div><div class="analysis-chips">' + context + '</div></section>' +
      '<section class="card analysis-card analysis-wide"><div class="card-head"><div><div class="eyebrow">步骤 5</div><h2>闭环关系</h2></div><span class="badge badge-warning">观察—报告—执行—评价—宣教</span></div><div class="table-wrap"><table class="table analysis-loop"><thead><tr><th>链路</th><th>观察</th><th>报告</th><th>执行</th><th>评价</th><th>宣教</th><th>状态</th></tr></thead><tbody>' + loops + '</tbody></table></div></section>' +
      '<section class="card analysis-card analysis-wide"><div class="card-head"><div><div class="eyebrow">步骤 6</div><h2>疑似问题</h2></div><span class="badge badge-warning">' + a.issues.length + ' 项</span></div><div class="analysis-issues">' + issues + '</div></section>' +
      '<section class="card analysis-card analysis-wide"><div class="card-head"><div><div class="eyebrow">步骤 7</div><h2>边界说明</h2></div><span class="badge badge-neutral">研究阶段</span></div><ul class="analysis-boundary">' + a.boundary.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></section>' +
      '</div>';
  }

  function renderIntake() {
    var parsed = State.intakeMeta;
    var findings = State.intakeFindings;
    var analysis = State.intakeAnalysis;
    var summary = parsed
      ? '<div class="intake-summary">' +
        '<span><strong>姓名</strong>' + esc(parsed.name) + '</span>' +
        '<span><strong>性别/年龄</strong>' + esc(parsed.sex) + ' · ' + esc(parsed.age || "—") + '</span>' +
        '<span><strong>床号/住院号</strong>' + esc(parsed.bed || "—") + ' · ' + esc(parsed.mrn || "—") + '</span>' +
        '<span><strong>科室</strong>' + esc(parsed.department) + '</span>' +
        '<span><strong>入院</strong>' + esc(parsed.admission || "未解析") + '</span>' +
        '<span><strong>记录</strong>' + esc(parsed.recordedAt || "未解析") + '</span>' +
        '<span><strong>签名</strong>' + esc(parsed.signature || "未解析") + '</span>' +
        '</div>'
      : '<p class="muted small">粘贴后点击“运行质控”，系统会解析身份、生命体征与病程链。</p>';
    var structure = INTAKE_STRUCTURE.map(function (x) {
      return '<tr><td>' + esc(x.label) + '</td><td><span class="badge badge-neutral">' + esc(x.level) + '</span></td><td class="muted small">' + esc(x.hint) + '</td></tr>';
    }).join("");
    return '<div class="page-head"><div><div class="eyebrow">自主质控 · 文本导入</div><h1>把整份护理记录贴进来</h1>' +
      '<p class="intake-standalone-note">' + icon("info", 15) + ' 独立检验工具：粘贴任意一份护理记录即可质控，不绑定现有病例、不写入患者档案。</p>' +
      '<p class="lead">支持粘贴或导入 .txt / .md / .docx 文本；PDF 暂不支持。不接收真实患者数据。先输出临床疑似问题，结构、字段、时间线与七步分析放在折叠研究视图。</p></div>' +
      '<div class="head-actions"><span class="badge badge-warning">仅模拟数据</span></div></div>' +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>边界：</strong>只处理模拟文本；不自动写入正式病历；不构成诊断、处方或剂量建议。解析不到的项目会留空并参与质控提示。</div></div>' +
      '<div class="intake-grid">' +
      '<section class="card intake-editor"><div class="card-head"><div><div class="eyebrow">输入</div><h2>模拟护理记录</h2></div>' +
      '<span class="badge badge-neutral">TXT / MD / DOCX</span></div>' +
      '<label class="intake-file">导入文本文件<input id="intake-file" type="file" accept=".txt,.md,.docx,text/plain"></label>' +
      '<textarea class="input textarea intake-textarea" data-intake-text rows="20" placeholder="粘贴完整模拟护理记录：身份、时间、意识、生命体征、氧疗、皮肤、导管、病情观察、报告医师、执行医嘱、效果评价、健康教育、签名。">' + esc(State.intakeText) + '</textarea>' +
      '<div class="editor-actions intake-actions"><div class="editor-actions-left">' +
      '<button type="button" class="btn btn-secondary" data-action="fill-intake-sample">填入示例</button>' +
      '<button type="button" class="btn btn-ghost" data-action="clear-intake">清空</button></div>' +
      '<div class="editor-actions-right"><button type="button" class="btn btn-primary" data-action="run-intake-qc">运行分析</button></div></div>' +
      '</section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">结构化核对</div><h2>解析结果</h2></div>' +
      '<span class="badge badge-neutral">' + (analysis ? "已分析" : "待运行") + '</span></div>' + summary +
      '<p class="muted small">病历结构参考（不是本页自动判定）：</p>' +
      '<div class="table-wrap"><table class="table intake-structure"><thead><tr><th>项目</th><th>要求</th><th>说明</th></tr></thead><tbody>' + structure + '</tbody></table></div>' +
      '</section></div>' +
      '<section class="card clinical-intake-issues" style="margin-top:16px"><div class="card-head"><div><div class="eyebrow">临床疑似问题</div><h2>需要人工复核的条目</h2></div>' +
      '<span class="badge badge-warning">' + (analysis ? analysis.issues.length : 0) + ' 项</span></div>' +
      '<p class="muted small">仅显示护理使用者需要处理的疑似问题；不判定护士失职、医疗事故或护理责任。</p>' +
      '<div class="analysis-issues">' + (analysis && analysis.issues.length ? analysis.issues.map(analysisIssueCard).join("") : emptyState("等待运行", "粘贴模拟病历后点击“运行分析”。")) + '</div></section>' +
      '<details class="research-view"><summary>研究 / 调试视图：结构识别、字段提取、时间线、临床语境、闭环关系、七步分析</summary>' +
      '<div class="research-view-body">' + analysisHTML(analysis) + '</div></details>';
  }

  function docLabel(docType) {
    if (docType === "admission") return "入院评估";
    if (docType === "nursing") return "护理记录（连续病程）";
    if (docType === "education") return "健康教育记录";
    if (docType === "discharge") return "出院指导";
    if (docType === "temp") return "体温单";
    if (docType === "io") return "出入量";
    return "护理记录";
  }

  function showTempPoint(caseId, index) {
    var c = caseById(caseId);
    var p = window.TempChart ? window.TempChart.rows(c)[index] : null;
    if (!p) return;
    openModal('<div class="modal-head"><div><div class="eyebrow">体温单数据点</div><h2>' + esc(fmtFullDT(p.time)) + '</h2></div>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="modal-close">关闭</button></div>' +
      '<div class="kv" style="margin-top:12px">' +
      '<div><dt>体温</dt><dd>' + esc(p.T !== null ? p.T + "℃" : "—") + '</dd></div>' +
      '<div><dt>脉搏/心率</dt><dd>' + esc(p.P !== null ? p.P + " 次/分" : "—") + '</dd></div>' +
      '<div><dt>呼吸</dt><dd>' + esc(p.R !== null ? p.R + " 次/分" : "—") + '</dd></div>' +
      '<div><dt>血压</dt><dd>' + esc(p.BP || "—") + '</dd></div>' +
      '<div><dt>SpO₂</dt><dd>' + esc(p.SpO2 !== null ? p.SpO2 + "%" : "—") + '</dd></div>' +
      '<div><dt>来源</dt><dd class="mono">' + esc(p.recordId) + '</dd></div>' +
      '</div>');
  }

  function editorHTML(c, docType, doc) {
    if (docType === "admission") return admissionEditor(c, doc);
    if (docType === "education") return educationEditor(c, doc);
    if (docType === "discharge") return dischargeEditor(c, doc);
    return nursingEditor(c, doc);
  }

  function editorHead(title, sub, doc) {
    var status = doc.status === "submitted" ? '<span class="badge badge-good">已提交</span>' : '<span class="badge badge-warning">草稿</span>';
    return '<div class="editor-head"><div><div class="eyebrow">' + esc(sub) + '</div><h2>' + esc(title) + '</h2></div>' + status + '</div>';
  }

  function scaleSelectHTML(def, item, answers) {
    var current = answers[item.key];
    var opts = '<option value="">未选</option>' + item.options.map(function (opt) {
      return option(String(opt.v), opt.t + "（" + opt.v + "分）", current);
    }).join("");
    return '<label class="field"><span class="field-label">' + esc(item.label) + ' <em class="req">*</em></span>' +
      '<select class="input select" data-scale-tool="' + esc(def.id) + '" data-scale-item="' + esc(item.key) + '">' +
      opts + '</select></label>';
  }

  function scaleResultHTML(result, completedAt) {
    if (!result.complete) {
      return '<div class="callout callout-warn" style="margin:8px 0 0">' +
        icon("alert", 15) + '<div><strong>未评估</strong>：还需选择 ' + result.missingItems.length + ' 项（' +
        esc(result.missingItems.join("、")) + '）。</div></div>';
    }
    var badge = result.level === "high" ? "badge-danger" : result.level === "medium" ? "badge-warning" : "badge-good";
    var hit = result.hitItems.map(function (x) {
      return '<span class="chip">' + esc(x.label) + " " + x.score + "分·" + esc(x.text) + '</span>';
    }).join("");
    var measures = result.measures.length
      ? '<div class="chips" style="margin-top:6px">' + result.measures.map(function (m) { return '<span class="chip">' + esc(m) + '</span>'; }).join("") + '</div>'
      : "";
    var reassess = "";
    if (result.reassessHours) {
      var due = completedAt ? DATA.addHours(completedAt, result.reassessHours) : "";
      reassess = '<div class="muted small" style="margin-top:6px">复评：' + result.reassessHours + ' 小时内' +
        '（基准：量表评估完成时间' + (completedAt ? " " + esc(fmtFullDT(completedAt)) : "") + '；截止' + (due ? " " + esc(fmtFullDT(due)) : "按完成时间计算") + '）</div>';
    }
    return '<div style="margin-top:8px"><span class="badge ' + badge + '">' + result.score + ' 分 · ' + esc(result.levelLabel) + '</span>' +
      '<div class="muted small" style="margin-top:6px">命中条目：</div><div class="chips">' + (hit || '<span class="muted small">无</span>') + '</div>' +
      measures + reassess + '</div>';
  }

  function scaleBlockHTML(toolId, doc) {
    if (!window.Scales) return "";
    var def = window.Scales.get(toolId);
    if (!def) return "";
    var answers = (doc.fields.scaleAnswers || {})[toolId] || {};
    var result = window.Scales.score(toolId, answers);
    var completedAt = (doc.fields.scaleCompletedAt || {})[toolId];
    return '<div style="border:1px solid var(--border);border-radius:10px;padding:12px;min-width:0">' +
      '<div class="card-head" style="padding:0;margin-bottom:8px"><div><strong>' + esc(def.tool) + '</strong>' +
      '<div class="muted small">逐条目勾选，自动计分</div></div></div>' +
      '<div class="form-grid form-grid-1">' + def.items.map(function (item) {
        return scaleSelectHTML(def, item, answers);
      }).join("") + '</div>' +
      '<div data-scale-status="' + esc(toolId) + '">' + scaleResultHTML(result, completedAt) + '</div>' +
      '</div>';
  }

  function scaleNoticeHTML(doc) {
    var incomplete = window.Scales ? window.Scales.results(doc.fields.scaleAnswers || {}).filter(function (r) { return !r.complete; }) : [];
    if (!incomplete.length) return "";
    return '<div class="callout callout-warn" style="margin:0 0 10px" data-scale-notice>' + icon("alert", 15) +
      '<div><strong>量表未评估</strong>：' + incomplete.length + ' 个量表仍需勾选。此提示不生成规则 finding；新增 A10「量表评估未完成」规则待办。</div></div>';
  }

  function scaleSectionHTML(doc) {
    return '<div class="form-section"><h3>风险评估量表</h3>' +
      '<p class="muted small" style="margin:0 0 10px">逐条目勾选；完成计分后自动分级并引用 measures.json 的措施。复评基准为「量表评估完成时间」。</p>' +
      '<div data-scale-notice-wrap>' + scaleNoticeHTML(doc) + '</div>' +
      '<div class="grid grid-3">' +
      scaleBlockHTML("M-BRADEN", doc) +
      scaleBlockHTML("M-MORSE", doc) +
      scaleBlockHTML("M-NRS2002", doc) +
      '</div></div>';
  }

  function admissionEditor(c, doc) {
    var d = doc.fields;
    return '<div class="card editor-card">' + editorHead("入院护理评估单", "结构化录入 · 实时质控", doc) +
      '<form class="form" onsubmit="return false">' +
      '<div class="form-section"><h3>基本信息</h3><div class="form-grid">' +
      textField("意识状态", "consciousness", d.consciousness, { required: true, placeholder: "如：清楚" }) +
      textField("过敏史", "allergy", d.allergy, { required: true, placeholder: "如：青霉素过敏 / 无" }) +
      textField("皮肤情况", "skin", d.skin, { required: true, full: true }) +
      '</div></div>' +
      scaleSectionHTML(doc) +
      '<div class="form-section"><h3>生命体征</h3><div class="form-grid">' +
      textField("体温（℃）", "temperature", d.temperature, { required: true, inputmode: "decimal" }) +
      textField("心率（次/分）", "heartRate", d.heartRate, { required: true, inputmode: "numeric" }) +
      textField("呼吸（次/分）", "respiration", d.respiration, { required: true, inputmode: "numeric" }) +
      textField("血压（mmHg）", "bloodPressure", d.bloodPressure, { required: true, placeholder: "收缩压/舒张压" }) +
      textField("SpO₂（%）", "spo2", d.spo2, { required: true, inputmode: "numeric" }) +
      textField("疼痛评分（0–10）", "pain", d.pain, { required: true, inputmode: "numeric" }) +
      textField("体重（kg）", "weight", d.weight, { required: true, inputmode: "decimal" }) +
      '</div></div>' +
      '<div class="form-section"><h3>饮食与宣教</h3><div class="form-grid">' +
      textField("饮食", "diet", d.diet, {}) +
      textareaField("健康教育", "education", d.education, { full: true, rows: 3, hint: "记录宣教内容与患者/家属理解情况。" }) +
      '</div></div>' +
      '<div class="form-section"><h3>签名与时间</h3><div class="form-grid">' +
      textField("记录时间", "recordedAt", d.recordedAt, { type: "datetime-local", required: true }) +
      textField("签名", "signature", d.signature, { required: true, placeholder: "护士全名" }) +
      '</div></div>' +
      editorActions() +
      '</form></div>';
  }

  function clinicalAnalysisText(c, doc) {
    var records = Array.isArray(doc.records) ? doc.records : [];
    var lines = [
      "姓名：" + c.name,
      "性别：" + c.sex,
      "年龄：" + c.age + "岁",
      "科室：" + c.department,
      "床号：" + (c.bed || "未填"),
      "住院号：" + (c.mrn || c.id),
      "入院时间：" + c.admission,
      "诊断：" + c.diagnosis,
      "主诉：" + c.chiefComplaint
    ];
    records.forEach(function (r) {
      var v = r.vitals || {};
      var obs = r.observation_report || {};
      var inter = r.intervention || {};
      var ev = r.evaluation_education || {};
      lines.push("记录时间：" + r.time);
      lines.push("意识：" + r.consciousness);
      lines.push("生命体征：T " + v.T + "℃，P " + v.P + "次/分，R " + v.R + "次/分，BP " + v.BP + "mmHg，SpO2 " + v.SpO2 + "%");
      lines.push("氧疗：" + r.oxygen_therapy);
      lines.push("皮肤：" + r.skin_catheter);
      lines.push("导管：" + r.skin_catheter);
      lines.push("病情观察：" + (obs.symptom || "") + (obs.finding ? "；" + obs.finding : ""));
      lines.push("报告医师：" + (obs.reported_to || "未记录") + (obs.report_time ? " " + obs.report_time : "") + (obs.doctor_feedback ? "；" + obs.doctor_feedback : ""));
      lines.push("执行医嘱：" + (inter.nursing_measures || []).join("；"));
      lines.push("护理措施：" + (inter.nursing_measures || []).join("；"));
      lines.push("效果评价：" + (ev.outcome || "未记录"));
      lines.push("健康教育：" + (ev.education || "未记录"));
      lines.push("护理结果：" + (ev.outcome || "未记录"));
      lines.push("护士签名：" + (r.signer || "未记录"));
    });
    return lines.join("\n");
  }

  function clinicalTimelineHTML(c, doc) {
    var records = Array.isArray(doc.records) ? doc.records.slice() : [];
    records.sort(function (a, b) { return String(a.time || "").localeCompare(String(b.time || "")); });
    if (!records.length) {
      return emptyState("暂无病程记录", "点击上方“新增一条护理记录”开始。") +
        '<div class="empty-action"><button type="button" class="btn btn-primary" data-action="add-record">+ 新增一条护理记录</button></div>';
    }
    var hasDraft = records.some(function (r) { return r.provenance && r.provenance.source === "record_draft"; });
    return (hasDraft ? '<p class="muted small record-draft-note">【事实草稿】由 seed 事实推导；评价 / 告知 / 签名留空，需护士填写。</p>' : '') +
      '<div class="clinical-timeline">' + records.map(function (r, idx) {
      var v = r.vitals || {};
      var obs = r.observation_report || {};
      var inter = r.intervention || {};
      var ev = r.evaluation_education || {};
      var missing = (r.missing_fields || []).length;
      var editing = State.editingRecordId === r.record_id;
      var selected = State.selectedRecordId === r.record_id;
      var chain = '' +
        '<div class="clinical-chain-block"><span>观察</span><p>' + esc(obs.symptom || "未记录") + (obs.finding ? '；' + esc(obs.finding) : '') + '</p></div>' +
        '<div class="clinical-chain-block"><span>报告</span><p>' + esc(obs.reported_to || "未记录") + (obs.report_time ? ' · ' + esc(obs.report_time) : '') + (obs.doctor_feedback ? '；' + esc(obs.doctor_feedback) : '') + '</p></div>' +
        '<div class="clinical-chain-block"><span>执行</span><p>' + esc((inter.nursing_measures || []).join("；") || "未记录") + '</p></div>' +
        '<div class="clinical-chain-block"><span>评价</span><p>' + esc(ev.outcome || "未记录") + '</p></div>' +
        '<div class="clinical-chain-block"><span>告知</span><p>' + esc(ev.education || "未记录") + '</p></div>';
      return '<article class="clinical-event' + (editing ? " editing" : "") + (selected ? " selected" : "") + '" data-action="select-record" data-record-id="' + esc(r.record_id) + '"' + (selected ? ' aria-current="true"' : '') + '>' +
        '<header><div><span class="clinical-index">' + String(idx + 1).padStart(2, "0") + '</span><time class="mono">' + esc(fmtDT(r.time)) + '</time></div>' +
        '<div class="clinical-event-badges"><span class="badge badge-neutral">' + esc(r.consciousness || "意识未填") + '</span>' +
        (r.provenance && r.provenance.source === "plan_exec" ? '<span class="badge badge-good">【计划执行】</span>' : '') +
        (r.provenance && r.provenance.source === "record_draft" ? '<span class="badge badge-brand" title="草稿 · 由事实推导，评价需护士填写">【事实草稿】</span>' : '') +
        '<span class="badge ' + (missing ? "badge-warning" : "badge-good") + '">' + (missing ? "缺项 " + missing : "字段完整") + '</span>' +
        '<button type="button" class="btn btn-sm btn-secondary" data-action="edit-record" data-record-id="' + esc(r.record_id) + '">' + (editing ? "编辑中" : "编辑") + '</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-action="delete-record" data-record-id="' + esc(r.record_id) + '">删除</button></div></header>' +
        '<div class="clinical-vitals"><span>T ' + esc(v.T) + '</span><span>P ' + esc(v.P) + '</span><span>R ' + esc(v.R) + '</span><span>BP ' + esc(v.BP) + '</span><span>SpO₂ ' + esc(v.SpO2) + '</span><span>氧疗：' + esc(r.oxygen_therapy || "未填") + '</span></div>' +
        '<div class="clinical-chain">' + chain + '</div>' +
        '<footer><span>皮肤/导管：' + esc(r.skin_catheter || "未记录") + '</span><span>签名：' + esc(r.signer || "未签名") + '</span></footer>' +
        planExecMarkHTML(r) +
        correctionRecordMarkHTML(c.id, r.record_id) +
        (editing ? recordInlineEditorHTML(r) : '') +
        '</article>';
    }).join("") + '</div>';
  }

  function clinicalOrdersHTML(c, doc) {
    var records = Array.isArray(doc.records) ? doc.records : [];
    var rows = (c.orders || []).map(function (o) {
      var linked = records.filter(function (r) {
        var orders = (r.intervention && r.intervention.orders_executed) || [];
        if (orders.some(function (x) { return x.order_id === o.id || (x.order_text && (x.order_text.indexOf(o.content) >= 0 || o.content.indexOf(x.order_text) >= 0)); })) return true;
        var measures = ((r.intervention && r.intervention.nursing_measures) || []).join(" ");
        return measures.indexOf(o.content.slice(0, 8)) >= 0;
      })[0] || null;
      var executed = linked ? (linked.sign_time || linked.time || linked.observation_report.report_time || "") : "";
      var executor = linked ? linked.signer : "";
      var evaluation = linked ? linked.evaluation_education.outcome : "";
      var status = linked ? (evaluation ? "已执行/已评价" : "已执行/待评价") : "待核实";
      return '<tr><td class="mono">' + esc(o.id) + '</td><td>' + esc(o.content) + '</td><td>' + esc(o.start) + '</td>' +
        '<td>' + esc(executed || "—") + '</td><td>' + esc(executor || "—") + '</td>' +
        '<td>' + (linked ? esc(linked.record_id) : '<span class="badge badge-warning">需跨模块核实</span>') + '</td>' +
        '<td>' + esc(evaluation || "待核实") + '</td>' +
        '<td><span class="badge ' + (status === "已执行/已评价" ? "badge-good" : "badge-warning") + '">' + esc(status) + '</span></td></tr>';
    }).join("");
    return '<section class="card clinical-orders"><div class="card-head"><div><div class="eyebrow">医嘱执行</div><h2>医嘱与护理记录对应</h2></div>' +
      '<span class="badge badge-neutral">' + (c.orders || []).length + ' 条</span></div>' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div>未在护理记录中找到执行证据的医嘱标记“待核实/需跨模块核实”，不直接判定为未执行。</div></div>' +
      '<div class="table-wrap"><table class="table order-exec-table"><thead><tr><th>编号</th><th>医嘱内容</th><th>开立时间</th><th>执行时间</th><th>执行者</th><th>对应护理记录</th><th>效果评价</th><th>状态</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="muted">暂无医嘱。</td></tr>') + '</tbody></table></div></section>';
  }

  function recordToolbarHTML(doc) {
    var records = (doc && doc.records) || [];
    var selected = State.selectedRecordId && records.filter(function (r) { return r.record_id === State.selectedRecordId; })[0];
    return '<div class="record-toolbar">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="add-record">+ 新增一条护理记录</button>' +
      '<button type="button" class="btn btn-sm btn-danger" data-action="delete-selected-record"' + (selected ? "" : " disabled") + '>删除当前选中</button>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="ai-qc">AI 语义检查</button>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="iv-calc">滴速计算</button>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="record-draft">按节点生成草稿</button>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="generate">生成草稿</button>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="go-intake">手动粘贴整份记录</button>' +
      '<span class="muted small">编辑记录内容请用记录行内「编辑」；顶部按钮只对整条记录操作（新增/删除）</span>' +
      '</div>';
  }

  function ivCalcModalHTML() {
    return '<div class="modal-head"><div><div class="eyebrow">工具 · 只换算，不给临床速度建议</div><h2>输液滴速计算</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>口径：</strong>按“总量 ÷ 时长”换算 ml/h，再按滴系数换算滴/min；结果仅供记录参考，速度调整以医嘱和机构规范为准。</div></div>' +
      '<div class="form-grid">' +
      '<label class="field"><span>输液总量（ml）</span><input class="input" type="number" min="0" step="1" data-iv-calc="total" placeholder="如 500"></label>' +
      '<label class="field"><span>输注时长（小时）</span><input class="input" type="number" min="0" step="0.5" data-iv-calc="hours" placeholder="如 5"></label>' +
      '<label class="field"><span>滴系数（滴/ml）</span><select class="input select" data-iv-calc="dropFactor">' +
      '<option value="10">10</option><option value="15" selected>15（常用）</option><option value="20">20</option><option value="60">60</option>' +
      '</select></label>' +
      '</div>' +
      '<div class="callout" data-iv-calc-result>输入总量与时长后点击「计算」。</div>' +
      '<p class="muted small">提示：成人一般 40–60 滴/min；老年、心衰、含钾液、血管扩张药等应遵医嘱控制速度。本工具不产生质控提示。</p>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-secondary" data-action="iv-calc-run">计算</button>' +
      '<button type="button" class="btn btn-primary" data-action="iv-calc-insert" disabled>插入当前记录</button></div>';
  }

  function showIvCalcModal() {
    ivCalcLast = null;
    openModal(ivCalcModalHTML());
  }

  function runIvCalc() {
    var totalEl = document.querySelector('[data-iv-calc="total"]');
    var hoursEl = document.querySelector('[data-iv-calc="hours"]');
    var factorEl = document.querySelector('[data-iv-calc="dropFactor"]');
    var out = document.querySelector("[data-iv-calc-result]");
    var insertBtn = document.querySelector('[data-action="iv-calc-insert"]');
    if (!out || !window.IVCalc) return;
    var r = window.IVCalc.compute(totalEl ? totalEl.value : "", hoursEl ? hoursEl.value : "", factorEl ? factorEl.value : 15);
    if (!r.ok) {
      ivCalcLast = null;
      out.className = "callout callout-warn";
      out.textContent = "无法计算：" + r.reason;
      if (insertBtn) insertBtn.disabled = true;
      return;
    }
    ivCalcLast = r;
    out.className = "callout callout-info";
    out.innerHTML = '<strong>输注速度 ' + esc(String(r.mlPerHour)) + ' ml/h</strong> · 滴速约 <strong>' + esc(String(r.dropsPerMin)) + ' 滴/min</strong>' +
      '<div class="muted small">滴系数 ' + esc(String(r.dropFactor)) + ' 滴/ml；插入前请核对医嘱。</div>';
    if (insertBtn) insertBtn.disabled = false;
  }

  function insertIvCalcResult() {
    if (!ivCalcLast || !ivCalcLast.ok) { toast("请先完成计算"); return; }
    var doc = getDoc(State.caseId, "nursing");
    var text = "输注速度 " + ivCalcLast.mlPerHour + " ml/h（滴速约 " + ivCalcLast.dropsPerMin + " 滴/min，滴系数 " + ivCalcLast.dropFactor + "）";
    var records = doc.records || [];
    if (records.length) {
      var target = records.filter(function (r) { return r.record_id === State.selectedRecordId; })[0] || records[records.length - 1];
      target.intervention = target.intervention || { orders_executed: [], nursing_measures: [] };
      if (!Array.isArray(target.intervention.nursing_measures)) target.intervention.nursing_measures = [];
      target.intervention.nursing_measures.push(text);
      toast("已插入 " + target.record_id + " 的护理措施；请核对后保存");
    } else if (doc.fields) {
      doc.fields.intervention = [doc.fields.intervention, text].filter(Boolean).join("；");
      toast("已插入当前护理记录；请核对后保存");
    } else {
      toast("当前文书没有可插入的护理记录");
      return;
    }
    saveDocs();
    closeModal();
    render();
  }

  /* ---------- 按节点生成草稿（B 生成层接入；只读 seed 事实） ---------- */
  function recordDraftSeed(c) {
    var events = Array.isArray(c.events) ? c.events : [];
    var history = (c.vitals && Array.isArray(c.vitals.history)) ? c.vitals.history : [];
    var nodes = [];
    var seen = {};
    events.forEach(function (e, i) {
      if (!e || !e.time) return;
      var key = String(e.time);
      if (seen[key]) return;
      seen[key] = true;
      nodes.push({ id: "E" + (i + 1), time: key, event: String(e.text || "") });
    });
    history.forEach(function (v, i) {
      if (!v || !v.time) return;
      var key = String(v.time);
      if (seen[key]) return;
      seen[key] = true;
      nodes.push({ id: "V" + (i + 1), time: key, event: "" });
    });
    nodes.sort(function (a, b) {
      return String(a.time).localeCompare(String(b.time));
    });
    return {
      id: c.id,
      nodes: nodes,
      orders: Array.isArray(c.orders) ? c.orders : [],
      vitals: { latest: c.vitals && c.vitals.latest, history: history }
    };
  }

  function recordDraftValue(rec) {
    var obs = rec.observation_report || {};
    var inter = rec.intervention || {};
    var observation = [obs.symptom, obs.finding].filter(Boolean).join("；");
    var orders = (inter.orders_executed || []).map(function (o) { return o.order_text; });
    /* 医嘱在 orders_executed 与 nursing_measures 各出现一次；预览按“医嘱 + 非医嘱措施”去重展示。 */
    var extra = (inter.nursing_measures || []).filter(function (m) {
      return orders.indexOf(m) < 0 && !/^遵医嘱：/.test(m);
    });
    var execText = orders.concat(extra).filter(Boolean).join("；");
    return { observation: observation, exec: execText };
  }

  function showRecordDraftModal() {
    if (!window.RecordDraft) { toast("草稿生成器未加载"); return; }
    var c = caseById(State.caseId);
    if (State.docType !== "nursing") { toast("请在「护理记录（连续病程）」页使用"); return; }
    var seed = recordDraftSeed(c);
    if (!seed.nodes.length) { toast("当前病例没有可生成的节点（events / 生命体征历史为空）"); return; }
    var res = window.RecordDraft.draft(seed);
    var doc = getDoc(State.caseId, "nursing");
    var existingTimes = {};
    (doc.records || []).forEach(function (r) { existingTimes[String(r.time)] = true; });

    var rows = res.records.map(function (rec, i) {
      var val = recordDraftValue(rec);
      var exists = !!existingTimes[String(rec.time)];
      return '<tr>' +
        '<td><input type="checkbox" data-record-draft-node="' + i + '"' + (exists ? "" : " checked") + '></td>' +
        '<td class="mono">' + esc(rec.time) + (exists ? '<br><span class="muted small">已有同时刻记录</span>' : '') + '</td>' +
        '<td>' + (val.observation ? esc(val.observation) : '<span class="muted">seed 无观察事实（留空）</span>') + '</td>' +
        '<td>' + (val.exec ? esc(val.exec) : '<span class="muted">无有效医嘱/措施</span>') + '</td>' +
        '<td class="muted">评价 / 告知 / 签名<br>护士填写</td>' +
        '</tr>';
    }).join("");

    var gapNote = (res.gaps || []).filter(function (g) { return g.indexOf("护士填写") < 0; }).length
      ? '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>生成器提示：</strong><ul class="plain-list">' +
        res.gaps.filter(function (g) { return g.indexOf("护士填写") < 0; }).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join("") +
        '</ul></div></div>'
      : "";

    openModal(
      '<div class="modal-head"><div><div class="eyebrow">B 生成层 · 只读 seed 事实</div><h2>按节点生成草稿</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>草稿 · 由事实推导，评价需护士填写。</strong>观察逐字取病程节点，执行取该时刻有效医嘱；不生成诊断结论、剂量建议或未记录的症状。评价 / 告知 / 签名一律留空，写入后由质控提示补正。</div></div>' +
      '<div class="table-wrap"><table class="table record-draft-table"><thead><tr><th>生成</th><th>时间</th><th>观察（seed，只读）</th><th>执行（有效医嘱/措施，只读）</th><th>评价 / 告知 / 签名</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="5" class="muted">无可生成节点。</td></tr>') +
      '</tbody></table></div>' +
      gapNote +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div>确认后写入草稿记录（<span class="mono">provenance.source = record_draft</span>），仍需护士核对、补充评价并签名；不自动签名。</div></div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="record-draft-apply">确认生成</button></div>'
    );
  }

  function applyRecordDraft() {
    var c = caseById(State.caseId);
    var doc = getDoc(State.caseId, "nursing");
    var seed = recordDraftSeed(c);
    var res = window.RecordDraft.draft(seed);
    var picked = {};
    $$('[data-record-draft-node]').forEach(function (box) {
      if (box.checked) picked[Number(box.getAttribute("data-record-draft-node"))] = true;
    });
    var added = 0;
    res.records.forEach(function (rec, i) {
      if (!picked[i]) return;
      var copy = JSON.parse(JSON.stringify(rec));
      copy.record_id = nextNursingRecordId(doc);
      copy.provenance = { source: "record_draft" };
      var fieldMap = rec.provenance || null;
      var norm = window.NursingRecords.normalizeRecord(copy, (doc.records || []).length);
      /* 护士字段必须为空：生成器不得代填评价/告知/签名。 */
      norm.evaluation_education = { outcome: "", education: "", audience: "", understanding: "", family_informed: false };
      norm.signer = "";
      norm.sign_time = "";
      norm.missing_fields = norm.missing_fields.filter(function (f) { return ["outcome", "education", "signer", "sign_time"].indexOf(f) < 0; });
      norm.missing_fields.push("outcome", "education", "signer");
      norm.draft_provenance = fieldMap;
      doc.records = doc.records || [];
      doc.records.push(norm);
      doc.records_deleted_all = false;
      State.selectedRecordId = norm.record_id;
      added += 1;
    });
    if (!added) { toast("未选择任何节点"); return; }
    doc.status = "draft";
    saveDocs();
    closeModal();
    render();
    runLiveQC();
    toast("已生成 " + added + " 条草稿记录；评价 / 告知 / 签名请护士填写");
  }

  function clinicalWorkspaceHTML(c, doc, findings) {
    var analysis = window.NursingAnalyzer
      ? window.NursingAnalyzer.analyze(clinicalAnalysisText(c, doc), { findings: findings })
      : null;
    var records = doc.records || [];
    var selected = State.selectedRecordId && records.filter(function (r) { return r.record_id === State.selectedRecordId; })[0];
    return '<div class="clinical-overview">' + caseSummary(c) + '</div>' +
      '<div class="clinical-toolbar card"><strong>护理记录</strong>' +
      recordToolbarHTML(doc) + '</div>' +
      '<div class="clinical-main-grid"><section class="card clinical-record-card"><div class="card-head"><div><div class="eyebrow">病程时间轴</div><h2>观察 → 报告 → 执行 → 评价 → 告知</h2></div><span class="badge badge-neutral">' + records.length + ' 条记录' + (selected ? ' · 选中 ' + esc(selected.record_id) : '') + '</span></div>' + clinicalTimelineHTML(c, doc) + '</section>' +
      '<aside class="clinical-qc" id="qc-panel">' + qcPanelHTML(c, "nursing", doc, findings) + '</aside></div>' +
      clinicalOrdersHTML(c, doc) +
      '<details class="research-view"><summary>研究 / 调试视图：结构识别、字段提取、时间线与七步分析</summary>' +
      '<div class="research-view-body">' + (analysis ? analysisHTML(analysis) : emptyState("分析未启用", "NursingAnalyzer 未加载。")) + '</div></details>' +
      correctionLogHTML(c.id);
  }

  function recordInlineEditorHTML(r) {
    var v = r.vitals || {};
    var obs = r.observation_report || {};
    var inter = r.intervention || {};
    var ev = r.evaluation_education || {};
    var orders = (inter.orders_executed || []).map(function (o) {
      return [o.order_id, o.order_text, o.executed_at, o.executor].join(" | ");
    }).join("\n");
    function inp(label, key, value, opts) {
      opts = opts || {};
      return '<label class="field' + (opts.full ? " field-full" : "") + '"><span>' + esc(label) + '</span>' +
        '<input class="input" data-record-input="' + key + '" value="' + esc(value || "") + '"' + (opts.type ? ' type="' + opts.type + '"' : '') + '></label>';
    }
    function area(label, key, value, rows) {
      return '<label class="field field-full"><span>' + esc(label) + '</span><textarea class="input textarea" rows="' + (rows || 2) + '" data-record-input="' + key + '">' + esc(value || "") + '</textarea></label>';
    }
    return '<div class="record-inline-editor">' +
      '<input type="hidden" data-record-editor-id value="' + esc(r.record_id) + '">' +
      '<div class="record-inline-head"><strong>正在编辑 ' + esc(r.record_id) + '</strong><span class="muted small">保存后自动运行规则质控</span></div>' +
      '<div class="form-grid">' +
      inp("记录时间", "time", r.time, { type: "datetime-local" }) + inp("意识", "consciousness", r.consciousness) +
      inp("签名", "signer", r.signer) + inp("签名时间", "sign_time", r.sign_time, { type: "datetime-local" }) +
      inp("T（℃）", "vitals.T", v.T) + inp("P（次/分）", "vitals.P", v.P) +
      inp("R（次/分）", "vitals.R", v.R) + inp("BP（mmHg）", "vitals.BP", v.BP) +
      inp("SpO₂（%）", "vitals.SpO2", v.SpO2) + inp("氧疗", "oxygen_therapy", r.oxygen_therapy) +
      '</div>' +
      area("皮肤 / 导管 / 管路 / 引流", "skin_catheter", r.skin_catheter, 2) +
      '<div class="form-grid">' +
      area("症状 / 主诉", "observation_report.symptom", obs.symptom, 2) +
      area("客观发现", "observation_report.finding", obs.finding, 2) +
      inp("报告对象", "observation_report.reported_to", obs.reported_to) +
      inp("报告时间", "observation_report.report_time", obs.report_time, { type: "datetime-local" }) +
      area("医师意见 / 后续处理", "observation_report.doctor_feedback", obs.doctor_feedback, 2) +
      '</div>' +
      area("护理措施（每行一条）", "nursing_measures", (inter.nursing_measures || []).join("\n"), 3) +
      area("执行医嘱（每行：医嘱号 | 内容 | 时间 | 执行者）", "orders_executed", orders, 2) +
      '<div class="form-grid">' +
      area("效果评价", "evaluation_education.outcome", ev.outcome, 2) +
      area("健康教育 / 告知", "evaluation_education.education", ev.education, 2) +
      inp("告知对象", "evaluation_education.audience", ev.audience) +
      inp("理解程度", "evaluation_education.understanding", ev.understanding) +
      '</div>' +
      '<div class="record-inline-actions"><button type="button" class="btn btn-ghost" data-action="cancel-record">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="save-record">保存并运行质控</button></div>' +
      '</div>';
  }

  function nursingEditor(c, doc) {
    syncRecordSelection(c.id, doc);
    var records = Array.isArray(doc.records) && doc.records.length ? doc.records : [];
    var rows = records.map(function (r) {
      var v = r.vitals || {};
      var obs = r.observation_report || {};
      var inter = r.intervention || {};
      var ev = r.evaluation_education || {};
      var measures = (inter.nursing_measures || []).join("；");
      var orders = (inter.orders_executed || []).map(function (o) { return o.order_text || o.order_id; }).join("；");
      var missing = (r.missing_fields || []).length ? '<span class="badge badge-warning">缺项 ' + r.missing_fields.length + '</span>' : '<span class="badge badge-good">完整</span>';
      var editOpen = State.editingRecordId === r.record_id;
      var selected = State.selectedRecordId === r.record_id;
      var row = '<tr class="' + [editOpen ? "record-row-editing" : "", selected ? "record-row-selected" : ""].filter(Boolean).join(" ") + '" data-action="select-record" data-record-id="' + esc(r.record_id) + '"' + (selected ? ' aria-current="true"' : '') + '>' +
        '<td class="record-action"><div class="record-row-actions"><button type="button" class="btn btn-sm btn-secondary" data-action="edit-record" data-record-id="' + esc(r.record_id) + '">' + (editOpen ? "编辑中" : "编辑") + '</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-action="delete-record" data-record-id="' + esc(r.record_id) + '">删除</button></div></td>' +
        '<td class="mono nursing-time">' + esc(r.time) + '</td>' +
        '<td>' + esc(r.consciousness) + '</td>' +
        '<td class="mono">' + esc(v.T) + ' / ' + esc(v.P) + ' / ' + esc(v.R) + ' / ' + esc(v.BP) + ' / ' + esc(v.SpO2) + '</td>' +
        '<td>' + esc(r.oxygen_therapy) + '</td>' +
        '<td>' + esc(r.skin_catheter) + '</td>' +
        '<td>' + esc(obs.symptom) + (obs.finding ? '<br><span class="muted small">' + esc(obs.finding) + '</span>' : '') + '<br><span class="muted small">报告：' + esc(obs.reported_to || "未记录") + (obs.doctor_feedback ? '；' + esc(obs.doctor_feedback) : '') + '</span></td>' +
        '<td>' + esc(measures) + (orders ? '<br><span class="muted small">医嘱：' + esc(orders) + '</span>' : '') + '</td>' +
        '<td>' + esc(ev.outcome) + '<br><span class="muted small">告知：' + esc(ev.education || "未记录") + '</span></td>' +
        '<td>' + esc(r.signer) + '<br>' + missing + '</td>' +
        '</tr>';
      if (editOpen) {
        row += '<tr class="record-edit-row"><td colspan="10">' + recordInlineEditorHTML(r) + '</td></tr>';
      }
      return row;
    }).join("");
    return '<div class="card editor-card">' + editorHead("护理记录（连续病程）", "观察 → 报告 → 执行 → 评价 → 宣教", doc) +
      '<div class="patient-strip">' +
      '<strong>' + esc(c.name) + '</strong><span>' + esc(c.sex) + ' · ' + esc(c.age) + ' 岁</span>' +
      '<span>' + esc(c.department) + '</span><span class="mono">床号 ' + esc(c.bed || "—") + ' · 住院号 ' + esc(c.mrn || c.id) + '</span>' +
      '<span>入院：' + esc(fmtDT(c.admission)) + '</span></div>' +
      recordToolbarHTML(doc) +
      '<div class="nursing-flow-wrap"><table class="nursing-flow">' +
      '<thead><tr><th>操作</th><th>时间</th><th>意识</th><th>T / P / R / BP / SpO₂</th><th>氧疗</th><th>皮肤 / 导管</th><th>病情观察 / 报告</th><th>执行 / 措施</th><th>效果评价 / 告知</th><th>签名</th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="10" class="muted">暂无连续记录。点击“新增一条护理记录”开始。</td></tr>') + '</tbody></table></div>' +
      '<p class="form-note">点击第一列“编辑”会在当前行展开编辑面板；保存后立即重新运行规则质控。</p>' +
      editorActions() +
      '</div>';
  }

  function recordEditorHTML(r) {
    var v = r.vitals || {};
    var obs = r.observation_report || {};
    var inter = r.intervention || {};
    var ev = r.evaluation_education || {};
    var orders = (inter.orders_executed || []).map(function (o) {
      return [o.order_id, o.order_text, o.executed_at, o.executor].join(" | ");
    }).join("\n");
    function inp(label, key, value, opts) {
      opts = opts || {};
      return '<label class="field' + (opts.full ? " field-full" : "") + '"><span>' + esc(label) + '</span>' +
        '<input class="input" data-record-input="' + key + '" value="' + esc(value || "") + '"' + (opts.type ? ' type="' + opts.type + '"' : '') + '></label>';
    }
    function area(label, key, value, rows) {
      return '<label class="field field-full"><span>' + esc(label) + '</span><textarea class="input textarea" rows="' + (rows || 3) + '" data-record-input="' + key + '">' + esc(value || "") + '</textarea></label>';
    }
    return '<div class="modal-head"><div><div class="eyebrow" data-record-editor-title="' + esc(r.record_id) + '">连续病程 · ' + esc(r.record_id) + '</div><h2>编辑护理记录</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body"><form class="form" onsubmit="return false">' +
      '<div class="form-section"><h3>时间与身份</h3><div class="form-grid">' +
      inp("记录时间", "time", r.time, { type: "datetime-local" }) +
      inp("班次", "shift", r.shift) +
      inp("意识", "consciousness", r.consciousness) +
      inp("签名", "signer", r.signer) +
      inp("签名时间", "sign_time", r.sign_time, { type: "datetime-local" }) +
      '</div></div>' +
      '<div class="form-section"><h3>生命体征与专项观察</h3><div class="form-grid">' +
      inp("T（℃）", "vitals.T", v.T) + inp("P（次/分）", "vitals.P", v.P) +
      inp("R（次/分）", "vitals.R", v.R) + inp("BP（mmHg）", "vitals.BP", v.BP) +
      inp("SpO₂（%）", "vitals.SpO2", v.SpO2) +
      inp("氧疗", "oxygen_therapy", r.oxygen_therapy, { full: true }) +
      area("皮肤 / 导管 / 管路 / 引流", "skin_catheter", r.skin_catheter, 2) +
      '</div></div>' +
      '<div class="form-section"><h3>观察与报告</h3><div class="form-grid">' +
      area("症状 / 主诉", "observation_report.symptom", obs.symptom, 2) +
      area("客观发现", "observation_report.finding", obs.finding, 2) +
      inp("报告对象", "observation_report.reported_to", obs.reported_to) +
      inp("报告时间", "observation_report.report_time", obs.report_time, { type: "datetime-local" }) +
      area("医师意见 / 后续处理", "observation_report.doctor_feedback", obs.doctor_feedback, 2) +
      '</div></div>' +
      '<div class="form-section"><h3>执行措施</h3><div class="form-grid form-grid-1">' +
      area("护理措施（每行一条）", "nursing_measures", (inter.nursing_measures || []).join("\n"), 4) +
      area("执行医嘱（每行：医嘱号 | 内容 | 时间 | 执行者）", "orders_executed", orders, 3) +
      '</div></div>' +
      '<div class="form-section"><h3>效果评价与告知</h3><div class="form-grid">' +
      area("效果评价", "evaluation_education.outcome", ev.outcome, 2) +
      area("健康教育 / 告知", "evaluation_education.education", ev.education, 2) +
      inp("告知对象", "evaluation_education.audience", ev.audience) +
      inp("理解程度", "evaluation_education.understanding", ev.understanding) +
      '<label class="field"><span>家属已知情</span><select class="input select" data-record-input="evaluation_education.family_informed"><option value="false"' + (!ev.family_informed ? " selected" : "") + '>否/未记录</option><option value="true"' + (ev.family_informed ? " selected" : "") + '>是</option></select></label>' +
      '</div></div>' +
      '</form></div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="save-record">保存记录</button></div>';
  }

  function showRecordEditor(recordId) {
    var doc = getDoc(State.caseId, "nursing");
    var r = (doc.records || []).filter(function (x) { return x.record_id === recordId; })[0];
    if (!r) { toast("未找到该记录"); return; }
    State.editingRecordId = recordId;
    render();
    var row = document.querySelector(".record-edit-row");
    if (row) row.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addNursingRecord() {
    var doc = getDoc(State.caseId, "nursing");
    var seq = (doc.records || []).length + 1;
    var id = "REC-" + String(seq).padStart(3, "0");
    var v = caseById(State.caseId).vitals.latest;
    var blank = window.NursingRecords.normalizeRecord({
      record_id: id,
      time: v.time,
      consciousness: "",
      vitals: { T: "", P: "", R: "", BP: "", SpO2: "" },
      oxygen_therapy: "",
      skin_catheter: "",
      observation_report: {},
      intervention: {},
      evaluation_education: {},
      signer: "",
      sign_time: ""
    }, seq - 1);
    doc.records = doc.records || [];
    doc.records_deleted_all = false;
    doc.records.push(blank);
    State.editingRecordId = id;
    State.selectedRecordId = id;
    saveDocs();
    render();
    var row = document.querySelector(".record-edit-row");
    if (row) row.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function selectNursingRecord(recordId) {
    if (!recordId || State.selectedRecordId === recordId) return;
    var doc = getDoc(State.caseId, "nursing");
    var record = (doc.records || []).filter(function (r) { return r.record_id === recordId; })[0];
    if (!record) return;
    State.selectedRecordId = recordId;
    render();
  }

  function deleteNursingRecord(recordId) {
    var doc = getDoc(State.caseId, "nursing");
    var records = doc.records || [];
    var index = -1;
    for (var i = 0; i < records.length; i++) {
      if (records[i].record_id === recordId) { index = i; break; }
    }
    if (index < 0) { toast("未找到该记录"); return; }
    if (!window.confirm(DELETE_RECORD_CONFIRM)) return;
    var wasSelected = State.selectedRecordId === recordId;
    records.splice(index, 1);
    doc.records = records;
    doc.records_deleted_all = records.length === 0;
    doc.legacy = doc.legacy || {};
    doc.legacy.pio = window.NursingRecords.derivePio(records);
    doc.legacy.read_only = true;
    doc.status = "draft";
    if (State.editingRecordId === recordId) State.editingRecordId = null;
    if (wasSelected) {
      State.selectedRecordId = null;
      var next = records[index] || records[index - 1];
      if (next) State.selectedRecordId = next.record_id;
    }
    saveDocs();
    render();
    toast("已删除 " + recordId + "，质控已更新");
  }

  function saveRecordEditor() {
    var doc = getDoc(State.caseId, "nursing");
    var hidden = document.querySelector("[data-record-editor-id]");
    var rid = hidden ? hidden.value : "";
    var r = (doc.records || []).filter(function (x) { return x.record_id === rid; })[0];
    if (!r) { toast("未找到记录"); return; }
    function val(key) { var el = document.querySelector('[data-record-input="' + key + '"]'); return el ? el.value.trim() : ""; }
    r.time = val("time"); r.shift = val("shift"); r.consciousness = val("consciousness");
    r.vitals = { T: val("vitals.T"), P: val("vitals.P"), R: val("vitals.R"), BP: val("vitals.BP"), SpO2: val("vitals.SpO2") };
    r.oxygen_therapy = val("oxygen_therapy"); r.skin_catheter = val("skin_catheter");
    r.observation_report = {
      symptom: val("observation_report.symptom"),
      finding: val("observation_report.finding"),
      reported_to: val("observation_report.reported_to"),
      report_time: val("observation_report.report_time"),
      doctor_feedback: val("observation_report.doctor_feedback")
    };
    r.intervention = {
      nursing_measures: val("nursing_measures").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean),
      orders_executed: val("orders_executed").split(/\n+/).map(function (line) {
        var p = line.split("|").map(function (x) { return x.trim(); });
        return { order_id: p[0] || "", order_text: p[1] || "", executed_at: p[2] || "", executor: p[3] || "" };
      }).filter(function (o) { return o.order_text || o.order_id; })
    };
    r.evaluation_education = {
      outcome: val("evaluation_education.outcome"),
      education: val("evaluation_education.education"),
      audience: val("evaluation_education.audience"),
      understanding: val("evaluation_education.understanding"),
      family_informed: val("evaluation_education.family_informed") === "true"
    };
    r.signer = val("signer"); r.sign_time = val("sign_time");
    var index = (doc.records || []).indexOf(r);
    doc.records[index] = window.NursingRecords.normalizeRecord(r, index);
    doc.legacy = doc.legacy || {};
    doc.legacy.pio = window.NursingRecords.derivePio(doc.records);
    doc.legacy.read_only = true;
    doc.status = "draft";
    State.editingRecordId = null;
    saveDocs();
    render();
    toast("护理记录已保存，质控已更新");
  }

  function educationEditor(c, doc) {
    var d = doc.fields;
    return '<div class="card editor-card">' + editorHead("健康教育记录", "对象 / 主题 / 内容 / 理解程度", doc) +
      '<form class="form" onsubmit="return false">' +
      '<div class="form-section"><h3>基本信息</h3><div class="form-grid">' +
      textField("记录时间", "recordedAt", d.recordedAt, { type: "datetime-local", required: true }) +
      textField("教育对象", "audience", d.audience, { required: true, placeholder: "患者 / 家属" }) +
      textField("教育方法", "method", d.method, { placeholder: "口头讲解 / 示范 / 回授法" }) +
      textField("签名", "signature", d.signature, { required: true, placeholder: "护士全名" }) +
      '</div></div>' +
      '<div class="form-section"><h3>教育内容</h3><div class="form-grid form-grid-1">' +
      textField("教育主题", "topic", d.topic, { required: true, full: true, placeholder: "如：心力衰竭日常管理" }) +
      textareaField("教育内容", "content", d.content, { required: true, rows: 6, hint: "写清具体宣教内容，不要只写“已宣教”。" }) +
      textareaField("患者/家属理解程度", "understanding", d.understanding, { required: true, rows: 3, hint: "通过回授法/复述确认；未理解时写再次宣教计划。" }) +
      '</div></div>' +
      editorActions() +
      '</form></div>';
  }

  function dischargeEditor(c, doc) {
    var d = doc.fields;
    return '<div class="card editor-card">' + editorHead("出院指导", "用药 / 饮食 / 活动 / 复诊 / 警示症状", doc) +
      '<form class="form" onsubmit="return false">' +
      '<div class="form-section"><h3>基本信息</h3><div class="form-grid">' +
      textField("记录时间", "recordedAt", d.recordedAt, { type: "datetime-local", required: true }) +
      textField("教育对象", "audience", d.audience, { required: true, placeholder: "患者 / 家属" }) +
      textField("签名", "signature", d.signature, { required: true, placeholder: "护士全名" }) +
      '</div></div>' +
      '<div class="form-section"><h3>出院指导内容</h3><div class="form-grid form-grid-1">' +
      textareaField("用药指导", "medication", d.medication, { required: true, rows: 3, hint: "写清按医嘱服药、观察要点；不要给新剂量。" }) +
      textareaField("饮食", "diet", d.diet, { required: true, rows: 2 }) +
      textareaField("活动", "activity", d.activity, { required: true, rows: 2 }) +
      textareaField("复诊", "followUp", d.followUp, { required: true, rows: 2, hint: "写清复诊时间/预约方式；不要编造具体日期。" }) +
      textareaField("警示症状", "warningSigns", d.warningSigns, { required: true, rows: 2, hint: "写清需要立即就医的具体症状。" }) +
      textareaField("患者/家属理解程度", "understanding", d.understanding, { required: true, rows: 2, hint: "通过回授法/复述确认；未理解时写再次指导计划。" }) +
      '</div></div>' + editorActions() + '</form></div>';
  }

  function editorActions() {
    return '<div class="editor-actions">' +
      '<div class="editor-actions-left">' +
      '<button type="button" class="btn btn-primary" data-action="run-qc">' + icon("activity") + ' 运行质控</button>' +
      '<button type="button" class="btn btn-secondary" data-action="ai-qc">' + icon("sparkles") + ' AI 语义检查</button>' +
      '<button type="button" class="btn btn-secondary" data-action="generate">' + icon("sparkles") + ' 生成草稿</button>' +
      '</div>' +
      '<div class="editor-actions-right">' +
      '<span class="save-state" id="save-state">修改会自动保存到本机</span>' +
      '<button type="button" class="btn btn-ghost" data-action="save-doc">保存</button>' +
      '<button type="button" class="btn btn-ghost" data-action="submit-doc">标记已提交</button>' +
      '</div></div>';
  }

  function qcPanelHTML(c, docType, doc, findings) {
    var key = docKey(c.id, docType);
    var aiFindings = (State.aiFindingsKey === key) ? (State.aiFindings || []) : [];
    var all = sortFindingsByFocus((findings || []).concat(aiFindings), State.aiFocus);
    var counts = countBySeverity(all);
    var filter = State.qcFilter;
    var visible = filter === "all" ? all : all.filter(function (f) { return f.severity === filter; });
    var focused = State.aiFocus.length ? visible.filter(function (f) { return focusMatches(f, State.aiFocus); }) : visible;
    var other = State.aiFocus.length ? visible.filter(function (f) { return !focusMatches(f, State.aiFocus); }) : [];
    var filterLabels = { all: "全部", critical: "阻断", major: "重要", minor: "提示" };
    var focusHTML = '<div class="qc-focus" style="margin:0 0 10px;padding:9px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2)"><div class="qc-focus-title" style="margin-bottom:6px;color:var(--ink-3);font-size:10px;font-weight:650">本次关注点</div><div class="qc-focus-options" style="display:flex;flex-wrap:wrap;gap:5px">' +
      AI_FOCUS_OPTIONS.map(function (o) {
        return '<label class="qc-focus-option" style="display:inline-flex;align-items:center;gap:3px;padding:3px 6px;border:1px solid var(--border);border-radius:5px;background:var(--surface);color:var(--ink-2);font-size:10px;cursor:pointer"><input type="checkbox" data-focus="' + esc(o.key) + '"' + (State.aiFocus.indexOf(o.key) >= 0 ? " checked" : "") + '> ' + esc(o.label) + '</label>';
      }).join("") + '</div>' +
      '<input class="input qc-focus-input" data-focus-instruction maxlength="100" style="margin-top:7px;font-size:10.5px" value="' + esc(State.aiInstruction) + '" placeholder="补充要求（≤100字，只影响关注与排序）"></div>';
    var aiNotes = (State.aiFindingsKey === key) ? (State.aiUncertainties || []) : [];
    var aiBlocked = (State.aiFindingsKey === key) ? (State.aiBlocked || []) : [];
    var clinicalCount = (findings && typeof findings.clinicalCount === "number")
      ? findings.clinicalCount
      : ((window.ClinicalRules && doc) ? window.ClinicalRules.run(c, docType, doc).findings.length : 0);
    var layeredSub = '文书规则 ' + Object.keys(QC.RULES).length + ' 条 · 临床规则 ' +
      (window.RULE_TIERS && window.RULE_TIERS.clinical ? window.RULE_TIERS.clinical.length : 0) +
      ' 条 · 本次临床规则检出 ' + clinicalCount + ' 条（不参与 P/R）';
    var scaleCards = "";
    if (docType === "admission" && window.Scales) {
      var scaleDone = scaleResultsForDoc(doc).filter(function (r) { return r.complete && r.measures.length; });
      if (scaleDone.length) {
        scaleCards = '<details class="table-details" open style="margin:0 0 8px"><summary>量表措施卡（来自 measures.json） · ' + scaleDone.length + '</summary>' +
          scaleDone.map(function (r) {
            return '<div style="padding:7px 0;border-top:1px solid var(--border)"><strong>' + esc(r.tool) + ' ' + r.score + ' 分 · ' + esc(r.levelLabel) + '</strong>' +
              '<div class="chips" style="margin-top:5px">' + r.measures.map(function (m) { return '<span class="chip">' + esc(m) + '</span>'; }).join("") + '</div></div>';
          }).join("") + '</details>';
      }
    }
    var listHTML = focused.length ? focused.map(findingCard).join("") : emptyState("当前筛选下没有问题", "可以切换筛选条件，或继续完善文书。");
    if (other.length) {
      listHTML += '<details class="qc-focus-other" style="margin-top:8px"><summary style="cursor:pointer;color:var(--ink-3);font-size:10.5px">其他类别（未命中本次关注点） · ' + other.length + '</summary><div class="qc-list">' + other.map(findingCard).join("") + '</div></details>';
    }
    return '<div class="qc-head"><div><div class="eyebrow">实时质控</div><h2>' + all.length + ' 条问题</h2></div>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="run-qc">' + icon("refresh", 15) + ' 重跑</button></div>' +
      focusHTML +
      (aiFindings.length ? '<div class="muted small" style="margin:-2px 0 8px">其中 AI 语义 ' + aiFindings.length + ' 条 · 来自模型，需护士核对</div>' : '') +
      (aiNotes.length ? '<details class="table-details" style="margin:0 0 8px"><summary>AI 语义说明（' + aiNotes.length + '）</summary><ul class="plain-list small">' + aiNotes.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join("") + '</ul></details>' : '') +
      (aiBlocked.length ? '<details class="table-details" style="margin:0 0 8px"><summary>已拦截内容（' + aiBlocked.length + '）</summary><ul class="plain-list small">' + aiBlocked.map(function (b) { return '<li>' + esc(b.reason || b.text || "越界内容已拦截") + '</li>'; }).join("") + '</ul></details>' : '') +
      '<div class="muted small" data-layered-kpi style="margin:-2px 0 8px">' + esc(layeredSub) + '</div>' +
      scaleCards +
      '<div class="qc-counts">' +
      ['all', 'critical', 'major', 'minor'].map(function (k) {
        var n = k === "all" ? all.length : counts[k];
        return '<button type="button" class="qc-count qc-' + k + (filter === k ? " active" : "") + '" data-action="qc-filter" data-filter="' + k + '">' +
          filterLabels[k] + ' <b>' + n + '</b></button>';
      }).join("") +
      '</div>' +
      '<div class="qc-list">' + listHTML + '</div>' +
      '<div class="qc-foot">' + icon("info", 14) + ' 规则与 AI 语义结果仅供参考，请护士核对确认；不构成诊断、处方或剂量建议。</div>';
  }

  function clinicalIssueType(f) {
    var text = String((f.title || "") + " " + (f.message || "") + " " + (f.errorType || ""));
    if (/矛盾/.test(text)) return "前后矛盾";
    if (/闭环/.test(text)) return "闭环未形成";
    if (/健康教育|宣教/.test(text)) return "宣教空泛";
    if (/缺失|未记录|未填写|遗漏|漏记/.test(text)) return "记录缺失";
    return "需人工复核";
  }

  function clinicalCrossModule(f) {
    return /报告医师|报告医生|医嘱|医师|跨模块|体温单|评估单/.test(String((f.message || "") + " " + (f.field || "")));
  }

  function focusMatches(f, focus) {
    var text = String((f && (f.message || f.title || f.content)) || "");
    var checks = {
      closure: /闭环|观察|报告|执行|评价|告知|签名|缺项|闭环未形成/,
      education_specific: /健康教育|宣教|理解|复述|告知/,
      contradiction: /矛盾|不一致|冲突|前后/,
      timeliness: /时限|时间|超时|逾期|日期|记录时间|签名时间/,
      specialty: /心衰|PCI|胸痛|胸闷|水肿|穿刺|SpO2|呼吸困难|皮肤|心律|专科/
    };
    return (focus || []).some(function (key) { return checks[key] && checks[key].test(text); });
  }

  function sortFindingsByFocus(findings, focus) {
    if (!focus || !focus.length) return findings || [];
    return (findings || []).slice().sort(function (a, b) {
      return (focusMatches(b, focus) ? 1 : 0) - (focusMatches(a, focus) ? 1 : 0);
    });
  }

  function findingCard(f) {
    var m = severityMeta(f.severity);
    var key = findingKey(f);
    var st = State.findingState[key];
    var ev = findingEvidence(f);
    var clinicalMeta = f.clinicalRuleMeta || clinicalRuleMetaFor(f);
    var citation = clinicalCitation(clinicalMeta);
    var tierLabel = f.tier === "clinical" ? "临床规则" : (f.tier === "extension" ? "扩展规则" : "文书规则");
    var mergedLabels = [];
    (f.mergedFrom || []).forEach(function (ruleId) {
      var label = ruleTier(ruleId) === "clinical" ? "临床规则" : (ruleTier(ruleId) === "extension" ? "扩展规则" : "文书规则");
      if (mergedLabels.indexOf(label) < 0) mergedLabels.push(label);
    });
    var mergedHTML = (f.mergedFrom && f.mergedFrom.length > 1)
      ? '<span class="badge badge-brand" data-merged-badge="' + esc(f.mergedFrom.join(",")) + '">已合并：' + esc(mergedLabels.join(" + ")) + '</span>'
      : "";
    var statusHTML = st ? '<span class="finding-status">' + (st.status === "accepted" ? "已采纳" : st.status === "ignored" ? "已忽略" : "") + '</span>' : "";
    return '<article class="finding ' + m.cls + '">' +
      '<div class="finding-top"><span class="sev ' + m.cls + '">' + icon(m.icon, 13) + ' ' + m.label + '</span>' +
      (f.ai ? '<span class="badge badge-brand">AI 语义</span>' : '<span class="finding-rule mono">' + esc(f.ruleId) + '</span><span class="badge badge-neutral">' + esc(tierLabel) + '</span>') +
      mergedHTML +
      '<span class="badge badge-neutral">' + esc(clinicalIssueType(f)) + '</span>' +
      (clinicalCrossModule(f) ? '<span class="badge badge-brand">需跨模块核实</span>' : '') + statusHTML + '</div>' +
      '<h3>' + esc(f.title) + '</h3>' +
      '<p class="finding-message">' + esc(f.message) + '</p>' +
      (f.span ? '<blockquote class="finding-quote">' + esc(f.span) + '</blockquote>' : '') +
      '<div class="finding-suggestion">' + icon("sparkles", 15) + '<div><strong>修改建议</strong><p>' + esc(f.suggestion) + '</p></div></div>' +
      (citation ? '<div class="finding-citation" data-clinical-citation><strong>依据：</strong>' + esc(citation) + '</div>' : '') +
      '<div class="finding-source finding-evidence">' +
      '<div><strong>来源：</strong>' + esc(ev.title) + '</div>' +
      '<div><strong>版本：</strong>' + esc(ev.version) + (ev.year && ev.year !== ev.version ? '（' + esc(ev.year) + '）' : '') + '</div>' +
      '<div><strong>链接/章节：</strong>' + esc(ev.link) + '</div>' +
      '<div class="badge-row" style="margin:5px 0">' +
      '<span class="badge ' + ev.badge + '">证据状态：' + esc(ev.label) + '</span>' +
      '<span class="badge ' + (ev.needs ? "badge-warning" : "badge-good") + '">待核验：' + (ev.needs ? "是" : "否") + '</span>' +
      (ev.claimAllowed ? '' : '<span class="badge badge-danger">不可作为临床结论</span>') +
      '</div>' +
      '<div class="finding-boundary">临床边界：' + esc(ev.boundary) + '</div>' +
      '</div>' +
      '<div class="finding-actions">' +
      (!f.ai && correctionRuleAllowed(f.ruleId) ? '<button type="button" class="btn btn-sm btn-primary" data-action="open-correction" data-id="' + esc(f.id) + '">补正草稿</button>' : '') +
      (f.field ? '<button type="button" class="btn btn-sm btn-secondary" data-action="focus-field" data-field="' + esc(f.field) + '">定位</button>' : '') +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="accept-finding" data-id="' + esc(f.id) + '">采纳</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="ignore-finding" data-id="' + esc(f.id) + '">忽略</button>' +
      '</div></article>';
  }

  /* ============================================================
     补正助手（仅格式类：N02 / N03 / N16 / E03 / D03）
     红线：不生成临床事实、不自动签名、不改写原记录时间；
           字段默认空，只能插入当前记录中已有且带来源的事实。
     ============================================================ */
  function correctionStorageKey(caseId) {
    return CORRECTION_STORAGE_PREFIX + caseId;
  }

  function readCorrections(caseId) {
    var list = readJSON(correctionStorageKey(caseId), []);
    return Object.prototype.toString.call(list) === "[object Array]" ? list.filter(function (e) {
      return e && e.id && e.caseId === caseId;
    }) : [];
  }

  function writeCorrections(caseId, list) {
    writeJSON(correctionStorageKey(caseId), Array.isArray(list) ? list : []);
  }

  function correctionRuleAllowed(ruleId) {
    return !!CORRECTION_RULES[ruleId];
  }

  function correctionFindingById(id) {
    return (State.lastQC || []).concat(State.aiFindings || []).filter(function (f) {
      return f && f.id === id;
    })[0] || null;
  }

  function correctionDocTypeLabel(docType) {
    return {
      nursing: "护理记录",
      education: "健康教育记录",
      discharge: "出院指导",
      admission: "入院护理评估"
    }[docType] || docType || "护理文书";
  }

  function cloneValue(v) {
    if (v === undefined) return undefined;
    if (v === null) return null;
    if (typeof v === "object") return JSON.parse(JSON.stringify(v));
    return v;
  }

  function getPathValue(obj, path) {
    var parts = String(path || "").split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur === undefined || cur === null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function setPathValue(obj, path, value) {
    var parts = String(path || "").split(".");
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    return obj;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatLocalMinute(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function currentLocalMinute() {
    return formatLocalMinute(new Date());
  }

  function parseDateTimeValue(raw) {
    var m = String(raw || "").match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T\s]+(\d{1,2})[:：时](\d{1,2})(?:[:：分](\d{1,2}))?)?/);
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    var hh = m[4] !== undefined ? Number(m[4]) : 0;
    var mm = m[5] !== undefined ? Number(m[5]) : 0;
    var ss = m[6] !== undefined ? Number(m[6]) : 0;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return null;
    var date = new Date(y, mo - 1, d, hh, mm, ss);
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return date;
  }

  function normalizeTimeSuggestion(raw) {
    var parsed = parseDateTimeValue(raw);
    if (!parsed) return "";
    var m = String(raw || "").match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[T\s]+(\d{1,2})[:：时](\d{1,2}))?/);
    /* 原值缺少小时/分钟时，不凭猜测补 00:00，避免改变时间含义。 */
    if (!m || m[4] === undefined || m[5] === undefined) return "";
    return formatLocalMinute(parsed);
  }

  function correctionTimeMeaningSame(raw, normalized) {
    var a = parseDateTimeValue(raw);
    var b = parseDateTimeValue(normalized);
    if (!a || !b) return false;
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() && a.getDate() === b.getDate() &&
      a.getHours() === b.getHours() && a.getMinutes() === b.getMinutes();
  }

  function correctionSpec(f) {
    var field = String(f.field || "");
    var docType = f.docType || State.docType || "nursing";
    var m = field.match(/^(REC-[^.]+)\.(.+)$/);
    var recordId = m ? m[1] : "";
    var path = m ? m[2] : field;
    var docLevel = !recordId;
    var ruleId = f.ruleId;

    if (ruleId === "N16" || ruleId === "E03" || ruleId === "D03") {
      var timeDoc = getDoc(State.caseId, docType);
      return {
        kind: "time-format", docLevel: true, recordId: "", path: "recordedAt", docType: docType,
        fieldLabel: ruleId === "N16" ? "护理记录时间" : (ruleId === "E03" ? "健康教育记录时间" : "出院指导时间"),
        original: String((timeDoc.fields || {}).recordedAt || ""),
        suggestion: normalizeTimeSuggestion((timeDoc.fields || {}).recordedAt || "")
      };
    }

    if (ruleId === "N03") {
      return {
        kind: "sign", docLevel: docLevel, recordId: recordId, path: path, docType: docType,
        fieldLabel: docLevel ? "签名" : "签名 + 签名时间"
      };
    }

    /* N02：按缺失字段映射到具体路径；记录级与文书级（旧版 PIO）分开处理。 */
    if (docLevel) {
      var docMap = {
        problem: { label: "P 护理问题", multiline: true, placeholder: "填写该记录对应的护理问题；不要编造不存在的诊断或病情。" },
        intervention: { label: "I 护理措施", multiline: true, placeholder: "每行一条实际执行的护理措施；不要编造未执行内容。" },
        outcome: { label: "O 护理结果", multiline: true, placeholder: "填写实际观察到的结果；不要用模板语句伪装完成。" },
        recordedAt: { label: "记录时间", kind: "datetime" }
      };
      var dm = docMap[path] || { label: path || "待补字段", multiline: true, placeholder: "填写实际内容；不要编造临床事实。" };
      return {
        kind: dm.kind || "text", docLevel: true, recordId: "", path: path, docType: docType,
        fieldLabel: dm.label, multiline: dm.multiline, placeholder: dm.placeholder
      };
    }

    var recordMap = {
      outcome: { path: "evaluation_education.outcome", label: "效果评价", multiline: true, placeholder: "填写本次护理措施后患者实际出现的反应与评价；不要套用模板或编造事实。" },
      education: { path: "evaluation_education.education", label: "健康教育 / 告知", multiline: true, placeholder: "填写实际向患者/家属告知的内容与理解情况；不要套用模板。" },
      observation_report: { path: "observation_report.symptom", label: "病情观察", multiline: true, placeholder: "填写本次实际观察到的症状、体征或客观发现；不要编造。" },
      reported_to: { path: "observation_report.reported_to", label: "报告医师", multiline: false, placeholder: "填写实际报告的医师/岗位；未报告请留空并在记录中说明。" },
      intervention: { path: "intervention.nursing_measures", label: "护理措施（每行一条）", multiline: true, placeholder: "每行一条实际执行的护理措施；不要编造未执行内容。" },
      consciousness: { path: "consciousness", label: "意识", multiline: false, placeholder: "如：清楚" },
      time: { path: "time", label: "记录时间", kind: "datetime" },
      vitals: { label: "生命体征", kind: "vitals" }
    };
    var rm = recordMap[path] || { path: path, label: path || "待补字段", multiline: true, placeholder: "填写实际内容；不要编造临床事实。" };
    return {
      kind: rm.kind || "text", docLevel: false, recordId: recordId, path: rm.path, docType: docType,
      fieldLabel: rm.label, multiline: rm.multiline, placeholder: rm.placeholder
    };
  }

  function correctionTargetRecord(ctx) {
    if (!ctx || !ctx.recordId) return null;
    var doc = getDoc(ctx.caseId, ctx.docType);
    return (doc.records || []).filter(function (r) { return r.record_id === ctx.recordId; })[0] || null;
  }

  function correctionOriginalTime(ctx) {
    var doc = getDoc(ctx.caseId, ctx.docType);
    if (ctx.recordId) {
      var rec = (doc.records || []).filter(function (r) { return r.record_id === ctx.recordId; })[0];
      return rec ? String(rec.time || "") : "";
    }
    return String((doc.fields || {}).recordedAt || "");
  }

  function correctionOriginalValue(spec, doc, record) {
    if (spec.kind === "time-format") return String((doc.fields || {}).recordedAt || "");
    if (spec.kind === "sign") {
      if (record) return { signer: String(record.signer || ""), sign_time: String(record.sign_time || "") };
      return { signature: String((doc.fields || {}).signature || ""), sign_time: "" };
    }
    if (spec.kind === "vitals") return cloneValue((record && record.vitals) || {});
    if (record) return getPathValue(record, spec.path);
    return getPathValue(doc.fields || {}, spec.path);
  }

  function correctionBasisHTML(f) {
    var kb = window.KB || {};
    var meta = (kb.ruleMeta || []).filter(function (r) { return r.rule_id === f.ruleId; })[0];
    var refs = meta && Array.isArray(meta.citation_refs) ? meta.citation_refs : [];
    var lines = refs.map(function (id) {
      var cite = (kb.citations || []).filter(function (c) { return c.id === id; })[0];
      if (!cite) return "";
      return esc(cite.title || "未命名来源") + " · " + esc(cite.locator || "【定位待补】");
    }).filter(Boolean);
    return '<div class="correction-basis"><strong>依据：</strong>' +
      (lines.length ? lines.join("；") : esc(f.source || "【未获取】")) + '</div>' +
      '<div class="correction-rule-line">规则：<span class="mono">' + esc(f.ruleId) + '</span> · ' + esc(f.source || "") + '</div>';
  }

  function correctionFacts(record) {
    if (!record) return [];
    var v = record.vitals || {};
    var obs = record.observation_report || {};
    var inter = record.intervention || {};
    var source = "本记录 " + fmtDT(record.time);
    var facts = [];
    function add(text) { if (text) facts.push({ text: text, source: source }); }
    if (v.SpO2) add("SpO₂ " + v.SpO2 + "%");
    if (v.R) add("呼吸 " + v.R + " 次/分");
    if (v.P) add("心率 " + v.P + " 次/分");
    if (v.BP) add("血压 " + v.BP + " mmHg");
    if (v.T) add("体温 " + v.T + "℃");
    if (record.oxygen_therapy) add("氧疗：" + record.oxygen_therapy);
    if (obs.symptom) add("症状：" + obs.symptom);
    if (obs.finding) add("客观发现：" + obs.finding);
    if (obs.reported_to) add("已报告：" + obs.reported_to + (obs.report_time ? " " + fmtDT(obs.report_time) : ""));
    (inter.nursing_measures || []).forEach(function (m) { add("措施：" + m); });
    return facts;
  }

  function correctionFactsHTML(record) {
    var facts = correctionFacts(record);
    if (!facts.length) {
      return '<div class="correction-block"><div class="correction-label">可插入已有事实</div>' +
        '<p class="muted small">当前记录没有可用于插入的既有事实。系统不会自动编造。</p></div>';
    }
    return '<div class="correction-block"><div class="correction-label">可插入已有事实（带来源）' +
      '<span class="correction-label-note">仅列当前记录已有字段</span></div>' +
      '<div class="correction-facts">' + facts.map(function (x) {
        return '<button type="button" class="correction-fact" data-action="correction-fact" data-fact="' + esc(x.text) + '">' +
          '<span class="correction-fact-text">' + esc(x.text) + '</span>' +
          '<span class="correction-fact-src">← ' + esc(x.source) + '</span>' +
          '<span class="correction-src-tag">来源</span></button>';
      }).join("") + '</div>' +
      '<p class="correction-hint">点一下插入到待补字段；系统只插入记录里已有的事实，不补写未记录的病情。</p></div>';
  }

  function correctionVitalInputsHTML() {
    var defs = [["T", "体温（℃）"], ["P", "心率（次/分）"], ["R", "呼吸（次/分）"], ["BP", "血压（mmHg）"], ["SpO2", "SpO₂（%）"]];
    return '<div class="correction-vitals">' + defs.map(function (d) {
      return '<label class="correction-vital-field"><span>' + esc(d[1]) + '</span>' +
        '<input class="input" type="text" data-correction-vital="' + d[0] + '" value="" placeholder="留空表示不补"></label>';
    }).join("") + '</div>';
  }

  function correctionModalHTML(f, spec, record, original, nowValue, operator) {
    var sev = severityMeta(f.severity);
    var targetLabel = record
      ? '<span class="mono">' + esc(record.record_id) + '</span> · 原记录时间 ' + esc(fmtDT(record.time))
      : '文书字段 · ' + esc(correctionDocTypeLabel(spec.docType)) + '（无独立 record_id）';
    var body = '<div class="correction-callout">系统只提供字段与引导，<strong>不替你写临床事实</strong>；无来源的内容必须由护士填写。补记不改原记录时间，也不自动签名。</div>' +
      '<div class="correction-block"><div class="correction-label">问题与依据</div>' +
      '<p class="correction-message">' + esc(f.message || "") + '</p>' +
      '<p class="correction-suggestion">' + esc(f.suggestion || "") + '</p>' +
      correctionBasisHTML(f) + '</div>' +
      '<div class="correction-block"><div class="correction-label">目标记录</div>' +
      '<div class="correction-target">' + targetLabel + '<span class="correction-scope">仅修改此目标，不跨记录</span></div></div>';

    if (spec.kind === "text") {
      var inputHTML = spec.multiline
        ? '<textarea class="input textarea" id="correction-value" data-correction-input="value" rows="4" placeholder="' + esc(spec.placeholder || "填写实际内容；不要编造临床事实。") + '"></textarea>'
        : '<input class="input" type="text" id="correction-value" data-correction-input="value" value="" placeholder="' + esc(spec.placeholder || "填写实际内容；不要编造临床事实。") + '">';
      body += '<div class="correction-block correction-need"><label class="correction-label" for="correction-value">待补字段：' + esc(spec.fieldLabel) +
        ' <span class="correction-required">必须护士填写</span></label>' + inputHTML +
        '<p class="correction-hint">该字段默认空，不预填任何临床事实；填写内容将作为补记写入当前记录。</p></div>';
    } else if (spec.kind === "datetime") {
      body += '<div class="correction-block correction-need"><label class="correction-label" for="correction-value">待补字段：' + esc(spec.fieldLabel) +
        ' <span class="correction-required">必须护士填写</span></label>' +
        '<input class="input" type="datetime-local" id="correction-value" data-correction-input="value" value="">' +
        '<p class="correction-hint">该时间原值缺失，请按实际发生时间手动填写；不自动生成。</p></div>';
    } else if (spec.kind === "vitals") {
      body += '<div class="correction-block correction-need"><div class="correction-label">待补字段：生命体征 <span class="correction-required">至少填写一项</span></div>' +
        correctionVitalInputsHTML() +
        '<p class="correction-hint">只填写实际测得的值；留空项保持原状，不补写。</p></div>';
    } else if (spec.kind === "sign") {
      var existing = record ? (record.signer ? '当前记录签名：' + esc(record.signer) + '（仅供核对，不自动填入）' : "当前记录未签名") : "文书当前签名：" + esc((original && original.signature) || "未签名");
      body += '<div class="correction-block correction-need"><label class="correction-label" for="correction-signature">签名姓名 <span class="correction-required">必须手动输入</span></label>' +
        '<input class="input" type="text" id="correction-signature" data-correction-input="signatureName" value="" placeholder="护士全名（不自动代签）" autocomplete="off">' +
        '<p class="correction-hint">' + existing + '。系统不预填签名，必须由操作人手动输入。</p></div>' +
        '<div class="correction-block correction-need"><label class="correction-label" for="correction-sign-time">签名时间 <span class="correction-required">必须填写</span></label>' +
        '<input class="input" type="datetime-local" id="correction-sign-time" data-correction-input="signTime" value="' + esc(nowValue) + '">' +
        '<p class="correction-hint">签名时间用于责任追溯；不会改动原记录时间。</p></div>';
    } else if (spec.kind === "time-format") {
      var hasSuggestion = !!spec.suggestion;
      body += '<div class="correction-block"><div class="correction-label">原值 → 规范建议值' +
        (hasSuggestion ? '<span class="correction-label-note">由原值规整，不改变时间含义</span>' : '') + '</div>' +
        '<div class="correction-time-compare"><div><span class="correction-time-cap">原值</span><code>' + esc(spec.original || "未记录") + '</code></div>' +
        '<div><span class="correction-time-cap">建议值</span><code class="correction-time-ok">' + esc(spec.suggestion || "【无法规整】") + '</code></div></div>' +
        '<label class="correction-label" for="correction-normalized">确认后替换为</label>' +
        '<input class="input" type="datetime-local" id="correction-normalized" data-correction-input="normalized" value="' + esc(spec.suggestion) + '"' + (hasSuggestion ? " readonly" : "") + '>' +
        '<p class="correction-hint">' + (hasSuggestion
          ? '只把「YYYY-MM-DD HH:MM」格式规整，不改变原时间点；确认后仅替换该文书的时间字段。'
          : '原值缺少可识别的分钟信息，系统不会猜测补 00:00；请在原记录中人工核对后再改。') + '</p></div>';
    }

    if (f.ruleId === "N02" && record) body += correctionFactsHTML(record);

    body += '<div class="correction-block"><label class="correction-label" for="correction-noted-at">补记时间</label>' +
      '<input class="input" type="datetime-local" id="correction-noted-at" data-correction-input="notedAt" value="' + esc(nowValue) + '">' +
      '<div class="correction-time-hint" data-correction-time-hint></div></div>' +
      '<div class="correction-block"><label class="correction-label" for="correction-operator">操作人 <span class="correction-required">必填</span></label>' +
      '<input class="input" type="text" id="correction-operator" data-correction-input="operator" value="' + esc(operator) + '" placeholder="本次补记的操作人姓名" autocomplete="off">' +
      '<p class="correction-hint">默认上次填写值；签名姓名必须单独手动输入，不由操作人自动代签。</p></div>';

    return '<div class="modal-head correction-modal-head"><div><div class="eyebrow">补正助手 · 仅格式补正 · ' + esc(correctionDocTypeLabel(spec.docType)) + '</div>' +
      '<h2>补正草稿 · ' + esc(f.title || "") + '</h2></div>' +
      '<div class="correction-head-meta"><span class="sev ' + sev.cls + '">' + esc(sev.label) + '</span>' +
      '<span class="finding-rule mono">' + esc(f.ruleId) + '</span>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div></div>' +
      '<div class="modal-body correction-body">' + body + '</div>' +
      '<div class="modal-foot correction-foot"><span class="correction-state" data-correction-state></span>' +
      '<button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="correction-confirm" disabled>确认补记</button></div>';
  }

  function openCorrectionModal(findingId) {
    var f = correctionFindingById(findingId);
    if (!f || !correctionRuleAllowed(f.ruleId) || f.ai) { toast("该规则不支持补正草稿"); return; }
    var spec = correctionSpec(f);
    var doc = getDoc(State.caseId, spec.docType);
    var record = spec.recordId ? (doc.records || []).filter(function (r) { return r.record_id === spec.recordId; })[0] : null;
    if (spec.recordId && !record) { toast("未找到目标记录，无法补正"); return; }
    correctionCtx = { finding: f, spec: spec, caseId: State.caseId, docType: spec.docType, recordId: spec.recordId };
    var original = correctionOriginalValue(spec, doc, record);
    var operator = localStorage.getItem(CORRECTION_OPERATOR_KEY) || "";
    openModal(correctionModalHTML(f, spec, record, original, currentLocalMinute(), operator));
    updateCorrectionState();
    var focusEl = document.querySelector('[data-correction-input="value"], [data-correction-input="signatureName"], [data-correction-input="normalized"], [data-correction-vital]');
    if (focusEl) focusEl.focus();
  }

  function correctionValidity() {
    if (!correctionCtx) return { ok: false, reason: "补正上下文已失效，请重新打开。" };
    var spec = correctionCtx.spec;
    var operatorEl = document.querySelector('[data-correction-input="operator"]');
    var notedEl = document.querySelector('[data-correction-input="notedAt"]');
    var operator = operatorEl ? operatorEl.value.trim() : "";
    var notedAt = notedEl ? notedEl.value : "";
    var notedTime = parseDateTimeValue(notedAt);
    var originalRaw = correctionOriginalTime(correctionCtx);
    var originalTime = parseDateTimeValue(originalRaw);
    if (!notedTime) return { ok: false, reason: "请选择补记时间。", originalRaw: originalRaw };
    if (originalTime && notedTime.getTime() < originalTime.getTime()) {
      return { ok: false, reason: "补记时间不得早于原记录时间 " + fmtDT(originalRaw) + "。", early: true, originalRaw: originalRaw };
    }
    if (!operator) return { ok: false, reason: "请填写操作人（必填）。", originalRaw: originalRaw };
    if (spec.kind === "text") {
      var val = document.querySelector('[data-correction-input="value"]');
      if (!val || !val.value.trim()) return { ok: false, reason: "待补字段为空，必须由护士填写后才能确认。", originalRaw: originalRaw };
    } else if (spec.kind === "datetime") {
      var dv = document.querySelector('[data-correction-input="value"]');
      if (!dv || !dv.value) return { ok: false, reason: "请填写记录时间。", originalRaw: originalRaw };
      if (!parseDateTimeValue(dv.value)) return { ok: false, reason: "记录时间格式无法识别。", originalRaw: originalRaw };
    } else if (spec.kind === "vitals") {
      var anyVital = Array.prototype.slice.call(document.querySelectorAll("[data-correction-vital]")).some(function (el) { return el.value.trim(); });
      if (!anyVital) return { ok: false, reason: "请至少填写一项生命体征。", originalRaw: originalRaw };
    } else if (spec.kind === "sign") {
      var sig = document.querySelector('[data-correction-input="signatureName"]');
      if (!sig || !sig.value.trim()) return { ok: false, reason: "请手动输入签名姓名；系统不自动代签。", originalRaw: originalRaw };
      var st = document.querySelector('[data-correction-input="signTime"]');
      if (!st || !st.value) return { ok: false, reason: "请填写签名时间。", originalRaw: originalRaw };
      if (!parseDateTimeValue(st.value)) return { ok: false, reason: "签名时间格式无法识别。", originalRaw: originalRaw };
    } else if (spec.kind === "time-format") {
      var nv = document.querySelector('[data-correction-input="normalized"]');
      if (!nv || !nv.value) return { ok: false, reason: "没有可用的规范时间值，请人工核对原记录。", originalRaw: originalRaw };
      if (!correctionTimeMeaningSame(spec.original, nv.value)) return { ok: false, reason: "规范值与原始时间含义不一致，请人工核对。", originalRaw: originalRaw };
    }
    return { ok: true, originalRaw: originalRaw };
  }

  function updateCorrectionState() {
    var v = correctionValidity();
    var btn = document.querySelector('[data-action="correction-confirm"]');
    if (btn) btn.disabled = !v.ok;
    var hint = document.querySelector("[data-correction-time-hint]");
    if (hint) {
      var early = v.early;
      var originalText = v.originalRaw ? fmtDT(v.originalRaw) : "未知";
      hint.className = "correction-time-hint " + (early ? "correction-time-bad" : "correction-time-good");
      hint.innerHTML = early
        ? icon("alert", 13) + " 补记时间早于原记录时间 " + esc(originalText) + "，已禁用「确认补记」。"
        : icon("shield", 13) + " 不得早于原记录时间 " + esc(originalText) + "；补记会标注【补记】+ 补记时间 + 操作人。";
    }
    var state = document.querySelector("[data-correction-state]");
    if (state) state.textContent = v.ok ? "字段已就绪，确认后写入记录与审计日志。" : v.reason;
  }

  function insertCorrectionFact(el) {
    var fact = el ? (el.getAttribute("data-fact") || "") : "";
    var ta = document.querySelector('[data-correction-input="value"]');
    if (!ta || !fact) return;
    var cur = String(ta.value || "").trim();
    if (!cur) ta.value = fact + "。";
    else ta.value = cur.replace(/[；;。\s]+$/, "") + "；" + fact + "。";
    updateCorrectionState();
    ta.focus();
  }

  function correctionWriteEntry(ctx, doc, record, writes, displayBefore, displayAfter, originalRecordTime) {
    var operatorEl = document.querySelector('[data-correction-input="operator"]');
    var notedEl = document.querySelector('[data-correction-input="notedAt"]');
    var operator = operatorEl ? operatorEl.value.trim() : "";
    var notedAt = notedEl ? notedEl.value : "";
    return {
      id: "COR-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      caseId: ctx.caseId,
      docType: ctx.docType,
      ruleId: ctx.finding.ruleId,
      findingId: ctx.finding.id,
      findingTitle: ctx.finding.title || "",
      recordId: ctx.recordId || "",
      docLevel: !ctx.recordId,
      fieldPath: writes.map(function (w) { return w.path; }).join(","),
      fieldLabel: ctx.spec.fieldLabel,
      writes: writes.map(function (w) {
        return { path: w.path, before: cloneValue(w.before), after: cloneValue(w.after) };
      }),
      displayBefore: displayBefore,
      displayAfter: displayAfter,
      operator: operator,
      notedAt: notedAt,
      originalRecordTime: originalRecordTime,
      status: "active",
      createdAt: new Date().toISOString()
    };
  }

  function confirmCorrection() {
    if (!correctionCtx) { toast("补正上下文已失效，请重新打开"); return; }
    var v = correctionValidity();
    if (!v.ok) { toast(v.reason || "补正信息不完整"); return; }
    var ctx = correctionCtx;
    var spec = ctx.spec;
    var doc = getDoc(ctx.caseId, ctx.docType);
    var record = ctx.recordId ? (doc.records || []).filter(function (r) { return r.record_id === ctx.recordId; })[0] : null;
    if (ctx.recordId && !record) { toast("未找到目标记录"); return; }
    var writes = [];
    var displayBefore = "";
    var displayAfter = "";
    var target = record || (doc.fields || {});
    var originalRecordTime = record ? String(record.time || "") : String((doc.fields || {}).recordedAt || "");

    if (spec.kind === "text") {
      var valEl = document.querySelector('[data-correction-input="value"]');
      var value = valEl ? valEl.value.trim() : "";
      var before = getPathValue(target, spec.path);
      var after = value;
      if (spec.path === "intervention.nursing_measures") {
        after = value.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      }
      setPathValue(target, spec.path, after);
      writes.push({ path: spec.path, before: before, after: after });
      displayBefore = before === undefined || before === "" || (Array.isArray(before) && !before.length) ? "（空）" : (Array.isArray(before) ? before.join("；") : String(before));
      displayAfter = Array.isArray(after) ? after.join("；") : after;
    } else if (spec.kind === "datetime") {
      var dtEl = document.querySelector('[data-correction-input="value"]');
      var dtValue = dtEl ? dtEl.value : "";
      var dtBefore = record ? record.time : (doc.fields || {}).recordedAt;
      setPathValue(target, spec.path, dtValue);
      writes.push({ path: spec.path, before: dtBefore, after: dtValue });
      displayBefore = dtBefore ? String(dtBefore) : "（空）";
      displayAfter = dtValue;
    } else if (spec.kind === "vitals") {
      var vitals = record ? (record.vitals || {}) : {};
      var changes = [];
      var labels = { T: "体温", P: "心率", R: "呼吸", BP: "血压", SpO2: "SpO₂" };
      var beforeParts = ["T", "P", "R", "BP", "SpO2"].map(function (k) { return vitals[k] ? labels[k] + " " + vitals[k] : ""; }).filter(Boolean);
      displayBefore = beforeParts.length ? beforeParts.join(" / ") : "（空）";
      Array.prototype.slice.call(document.querySelectorAll("[data-correction-vital]")).forEach(function (el) {
        var key = el.getAttribute("data-correction-vital");
        var vv = el.value.trim();
        if (!vv) return;
        var b = vitals[key] === undefined ? "" : vitals[key];
        setPathValue(record, "vitals." + key, vv);
        writes.push({ path: "vitals." + key, before: b, after: vv });
        changes.push(labels[key] + " " + vv);
      });
      displayAfter = changes.join(" / ");
    } else if (spec.kind === "sign") {
      var nameEl = document.querySelector('[data-correction-input="signatureName"]');
      var signTimeEl = document.querySelector('[data-correction-input="signTime"]');
      var signName = nameEl ? nameEl.value.trim() : "";
      var signTime = signTimeEl ? signTimeEl.value : "";
      if (record) {
        var bSigner = record.signer === undefined ? "" : record.signer;
        var bSignTime = record.sign_time === undefined ? "" : record.sign_time;
        record.signer = signName;
        record.sign_time = signTime;
        writes.push({ path: "signer", before: bSigner, after: signName });
        writes.push({ path: "sign_time", before: bSignTime, after: signTime });
        displayBefore = (bSigner || "未签名") + " / " + (bSignTime || "未记录");
      } else {
        var bSig = (doc.fields || {}).signature === undefined ? "" : doc.fields.signature;
        var bSigTime = (doc.fields || {}).signTime === undefined ? "" : doc.fields.signTime;
        if (!doc.fields) doc.fields = {};
        doc.fields.signature = signName;
        doc.fields.signTime = signTime;
        writes.push({ path: "signature", before: bSig, after: signName });
        writes.push({ path: "signTime", before: bSigTime, after: signTime });
        displayBefore = (bSig || "未签名") + " / " + (bSigTime || "未记录");
      }
      displayAfter = signName + " / " + fmtDT(signTime);
    } else if (spec.kind === "time-format") {
      var nEl = document.querySelector('[data-correction-input="normalized"]');
      var normalized = nEl ? nEl.value : "";
      var tBefore = (doc.fields || {}).recordedAt || "";
      if (!doc.fields) doc.fields = {};
      doc.fields.recordedAt = normalized;
      writes.push({ path: "recordedAt", before: tBefore, after: normalized });
      displayBefore = tBefore || "（空）";
      displayAfter = tBefore + " → " + normalized;
    }

    if (!writes.length) { toast("没有可写入的字段"); return; }
    var entry = correctionWriteEntry(ctx, doc, record, writes, displayBefore, displayAfter, originalRecordTime);
    var list = readCorrections(ctx.caseId);
    list.push(entry);
    writeCorrections(ctx.caseId, list);
    localStorage.setItem(CORRECTION_OPERATOR_KEY, entry.operator);
    doc.status = "draft";
    saveDocs();
    closeModal();
    render();
    toast("已写入补记：原记录时间未改动，可在「补正记录」中撤销");
  }

  function undoCorrection(entryId) {
    var caseId = State.caseId;
    var list = readCorrections(caseId);
    var entry = list.filter(function (e) { return e.id === entryId; })[0];
    if (!entry) { toast("未找到补正记录"); return; }
    if (entry.status !== "active") { toast("该补正记录已撤销"); return; }
    var doc = getDoc(entry.caseId, entry.docType);
    var record = entry.recordId ? (doc.records || []).filter(function (r) { return r.record_id === entry.recordId; })[0] : null;
    if (entry.recordId && !record) { toast("目标记录已不存在，无法撤销"); return; }
    var target = record || (doc.fields || {});
    (entry.writes || []).forEach(function (w) {
      var restore = w.before === undefined || w.before === null ? "" : cloneValue(w.before);
      setPathValue(target, w.path, restore);
    });
    entry.status = "undone";
    entry.undoneAt = currentLocalMinute();
    entry.undoneBy = localStorage.getItem(CORRECTION_OPERATOR_KEY) || entry.operator || "";
    writeCorrections(caseId, list);
    doc.status = "draft";
    saveDocs();
    render();
    toast("已撤销补记，字段恢复原值；审计条目保留");
  }

  function correctionLogHTML(caseId) {
    var entries = readCorrections(caseId).slice().sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
    var rows = entries.map(function (e) {
      var active = e.status === "active";
      return '<tr class="' + (active ? "correction-row-active" : "correction-row-undone") + '">' +
        '<td class="mono">' + esc(fmtDT(e.notedAt)) + '</td>' +
        '<td><span class="mono">' + esc(e.ruleId || "") + '</span><br><span class="muted small">' + esc(e.findingTitle || "") + '</span></td>' +
        '<td>' + esc(e.fieldLabel || e.fieldPath || "") + (e.recordId
          ? '<br><span class="muted small mono">' + esc(e.recordId) + '</span>'
          : '<br><span class="muted small">' + esc(correctionDocTypeLabel(e.docType)) + ' · 文书字段</span>') + '</td>' +
        '<td class="correction-written">' + esc(e.displayAfter || "") + '</td>' +
        '<td>' + esc(e.operator || "") + '</td>' +
        '<td>' + (active
          ? '<span class="correction-status correction-status-active"><span class="pill-dot"></span>已补记 · 可撤销</span><br><button type="button" class="btn btn-sm btn-ghost" data-action="correction-undo" data-correction-id="' + esc(e.id) + '">撤销</button>'
          : '<span class="correction-status correction-status-undone">已撤销</span>' + (e.undoneAt ? '<br><span class="muted small">' + esc(fmtDT(e.undoneAt)) + '</span>' : '')) +
        '</td></tr>';
    }).join("");
    return '<details class="correction-log" id="correction-log"' + (entries.length ? " open" : "") + '>' +
      '<summary>补正记录 <span class="badge badge-neutral">' + entries.length + ' 条</span>' +
      '<span class="correction-log-note">仅 N02 / N03 / N16 / E03 / D03 · 不生成临床事实 · 可撤销</span></summary>' +
      (entries.length
        ? '<div class="table-wrap"><table class="table correction-table"><thead><tr><th>补记时间</th><th>问题</th><th>字段</th><th>写入内容</th><th>操作人</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="correction-log-foot">' + icon("shield", 13) + ' 补记不修改原记录时间；每条补记都带【补记】标记、补记时间与操作人，可回溯、可撤销。</p>'
        : '<p class="correction-empty">暂无补正记录。补正助手只处理格式类缺失，不会自动生成临床事实。</p>') +
      '</details>';
  }

  function correctionRecordMarkHTML(caseId, recordId) {
    var entries = readCorrections(caseId).filter(function (e) {
      return e.status === "active" && e.recordId === recordId;
    });
    if (!entries.length) return "";
    return entries.map(function (e) {
      return '<div class="correction-mark"><span class="correction-tag">【补记】</span>' +
        '<span>补记时间 ' + esc(fmtDT(e.notedAt)) + ' · 操作人 ' + esc(e.operator || "") +
        ' · 字段：' + esc(e.fieldLabel || "") + ' · 原记录时间 ' + esc(fmtDT(e.originalRecordTime)) + ' 未改动</span>' +
        '<button type="button" class="btn btn-sm btn-ghost correction-undo-inline" data-action="correction-undo" data-correction-id="' + esc(e.id) + '">撤销</button></div>';
    }).join("");
  }

  function correctionDocBannerHTML(caseId, docType) {
    var entries = readCorrections(caseId).filter(function (e) {
      return e.status === "active" && e.docLevel && e.docType === docType;
    });
    if (!entries.length) return "";
    return entries.map(function (e) {
      return '<div class="correction-banner"><span class="correction-tag">【补记】</span>' +
        '<span><strong>' + esc(e.fieldLabel || "") + '</strong> 已补记 · 补记时间 ' + esc(fmtDT(e.notedAt)) +
        ' · 操作人 ' + esc(e.operator || "") + ' · 原记录时间 ' + esc(fmtDT(e.originalRecordTime)) + ' 未改动</span>' +
        '<button type="button" class="btn btn-sm btn-ghost correction-undo-inline" data-action="correction-undo" data-correction-id="' + esc(e.id) + '">撤销</button></div>';
    }).join("");
  }

  /* ============================================================
     计划执行（护理计划 → 记录草稿）
     红线：只把已勾选措施转成草稿；观察/评价默认空，不生成临床事实；
           执行人必须手动填写；执行时间不得早于入院/相关医嘱；可撤销、留痕。
     ============================================================ */
  function planExecFacts(c) {
    var facts = [];
    var seen = {};
    function add(text, source) {
      if (!text || seen[text]) return;
      seen[text] = true;
      facts.push({ text: text, source: source });
    }
    var v = (c.vitals && c.vitals.latest) || null;
    if (v) {
      var vsrc = "病例生命体征" + (v.time ? " " + fmtDT(v.time) : "");
      if (v.spo2 !== undefined && v.spo2 !== "") add("SpO₂ " + v.spo2 + "%", vsrc);
      if (v.hr !== undefined && v.hr !== "") add("心率 " + v.hr + " 次/分", vsrc);
      if (v.rr !== undefined && v.rr !== "") add("呼吸 " + v.rr + " 次/分", vsrc);
      if (v.sbp !== undefined && v.dbp !== undefined && v.sbp !== "") add("血压 " + v.sbp + "/" + v.dbp + " mmHg", vsrc);
      if (v.temp !== undefined && v.temp !== "") add("体温 " + v.temp + "℃", vsrc);
      if (v.weight !== undefined && v.weight !== "") add("体重 " + v.weight + " kg", vsrc);
      if (v.pain !== undefined && v.pain !== "") add("疼痛评分 " + v.pain + " 分", vsrc);
    }
    var a = c.assessments || {};
    if (a.braden !== undefined && a.braden !== "—") add("Braden " + a.braden + " 分", "病例评估");
    if (a.morse !== undefined && a.morse !== "—") add("Morse " + a.morse + " 分", "病例评估");
    if (a.barthel !== undefined && a.barthel !== "—") add("Barthel " + a.barthel + " 分", "病例评估");
    if (a.nyha && a.nyha !== "—") add("NYHA " + a.nyha, "病例评估");
    var labs = c.labs || {};
    if (labs.potassium && labs.potassium.value !== undefined) add("血钾 " + labs.potassium.value + " " + (labs.potassium.unit || ""), "病例化验");
    if (labs.bnp && labs.bnp.value !== undefined) add("BNP " + labs.bnp.value + " " + (labs.bnp.unit || ""), "病例化验");
    return facts;
  }

  function planExecFactsHTML(c) {
    var facts = planExecFacts(c);
    if (!facts.length) return "";
    return '<div class="correction-block"><div class="correction-label">可插入当前病例已有事实' +
      '<span class="correction-label-note">只插入已有记录，不补写未记录内容</span></div>' +
      '<div class="correction-facts">' + facts.map(function (x) {
        return '<button type="button" class="correction-fact" data-action="plan-exec-fact" data-fact="' + esc(x.text) + '">' +
          '<span class="correction-fact-text">' + esc(x.text) + '</span>' +
          '<span class="correction-fact-src">← ' + esc(x.source) + '</span>' +
          '<span class="correction-src-tag">来源</span></button>';
      }).join("") + '</div></div>';
  }

  function planExecModalHTML(c, dx, measures, defaultTime, operator) {
    var bound = planExecLowerBound(c, measures);
    var orderText = "";
    if (bound.related.length) {
      orderText = bound.related.map(function (o) {
        return '<span class="plan-exec-order-chip">' + esc(o.id) + ' · ' + esc(o.content) + ' · ' + esc(fmtDT(o.start)) + '</span>';
      }).join("");
    }
    return '<div class="modal-head correction-modal-head"><div><div class="eyebrow">护理计划 · 计划执行 · 记录草稿</div>' +
      '<h2>生成执行记录 · ' + esc(dx.label) + '</h2></div>' +
      '<div class="correction-head-meta"><span class="badge badge-neutral">' + esc(c.id) + '</span>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div></div>' +
      '<div class="modal-body correction-body">' +
      '<div class="correction-callout">系统只把<strong>已勾选的措施</strong>转成一条记录草稿；观察与效果评价由护士填写，留空会标「待补」并进入 N02 补正流程。系统不生成临床事实、不自动签名。</div>' +
      '<div class="correction-block"><div class="correction-label">诊断</div>' +
      '<div class="correction-target"><strong>' + esc(dx.label) + '</strong>' +
      '<span class="badge-src">' + esc(dx.id) + ' · 教材 ' + esc(dxPageLabel(dx)) + '</span>' +
      '<span class="correction-scope">只写当前病例、当前诊断</span></div></div>' +
      '<div class="correction-block"><div class="correction-label">已勾选措施' +
      '<span class="correction-label-note">可取消勾选；取消的措施不写入</span></div>' +
      '<ul class="plan-exec-picks">' + measures.map(function (m) {
        return '<li class="plan-exec-pick"><label><input type="checkbox" data-plan-exec-measure="' + esc(m.id) + '" checked>' +
          '<span class="chip-t ' + measureTypeClass(m.type) + '">' + measureTypeLabel(m.type) + '</span>' +
          '<span class="plan-exec-pick-text">' + esc(m.text) + '</span>' +
          '<span class="plan-exec-pick-src">' + esc(m.source) + ' · ' + esc(m.page) + '</span></label></li>';
      }).join("") + '</ul></div>' +
      '<div class="correction-block correction-need"><label class="correction-label" for="plan-exec-time">执行时间 <span class="correction-required">必填</span></label>' +
      '<input class="input" type="datetime-local" id="plan-exec-time" data-plan-exec-time value="' + esc(defaultTime) + '">' +
      '<div class="correction-time-hint" data-plan-exec-time-hint></div>' +
      '<div class="plan-exec-orders"><span class="plan-exec-orders-label">关联医嘱</span>' +
      (orderText || '<span class="muted small">未匹配到需先开始的医嘱，仅校验入院时间。</span>') + '</div></div>' +
      '<div class="correction-block correction-need"><label class="correction-label" for="plan-exec-operator">执行人 <span class="correction-required">必须手动输入</span></label>' +
      '<input class="input" type="text" id="plan-exec-operator" data-plan-exec-operator value="' + esc(operator) + '" placeholder="护士全名（不自动代签）" autocomplete="off">' +
      '<p class="correction-hint">默认上次填写值；系统不预填签名，也不由操作人自动代签。</p></div>' +
      '<div class="correction-block"><label class="correction-label" for="plan-exec-observation">观察项（可选）</label>' +
      '<textarea class="input textarea" id="plan-exec-observation" data-plan-exec-observation rows="3" placeholder="如：SpO₂、呼吸、症状变化"></textarea>' +
      '<p class="correction-hint">默认空，不预填任何病情；可点下方已有事实插入（带来源）。</p></div>' +
      planExecFactsHTML(c) +
      '<div class="correction-block"><label class="correction-label" for="plan-exec-outcome">效果评价（可选）</label>' +
      '<textarea class="input textarea" id="plan-exec-outcome" data-plan-exec-outcome rows="3" placeholder="留空则记录标「待补」，进入 N02 补正流程"></textarea>' +
      '<p class="correction-hint">默认空，不预填；留空时 missing_fields 会包含 outcome / observation_report。</p></div>' +
      '</div>' +
      '<div class="modal-foot correction-foot"><span class="correction-state" data-plan-exec-state></span>' +
      '<button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="plan-exec-confirm" disabled>确认写入记录</button></div>';
  }

  function openPlanExecModal(dxId) {
    var c = caseById(State.caseId);
    var dx = dxCatalog().filter(function (d) { return d.id === dxId; })[0];
    if (!dx) { toast("未找到该护理诊断"); return; }
    var doneIds = readPlanSelection(c.id);
    var measures = measuresForDx(dx.id).filter(function (m) { return doneIds.indexOf(m.id) >= 0; });
    if (!measures.length) { toast("该诊断尚未勾选措施"); return; }
    planExecCtx = { caseId: c.id, dxId: dx.id, dx: dx, measures: measures };
    var operator = localStorage.getItem(PLAN_EXEC_OPERATOR_KEY) || "";
    openModal(planExecModalHTML(c, dx, measures, State.clock, operator));
    updatePlanExecState();
    var focusEl = document.querySelector("[data-plan-exec-time]");
    if (focusEl) focusEl.focus();
  }

  function planExecCheckedMeasures() {
    if (!planExecCtx) return [];
    var checked = $$("[data-plan-exec-measure]:checked").map(function (el) {
      return el.getAttribute("data-plan-exec-measure");
    });
    return planExecCtx.measures.filter(function (m) { return checked.indexOf(m.id) >= 0; });
  }

  function planExecValidity() {
    if (!planExecCtx) return { ok: false, reason: "计划执行上下文已失效，请重新打开。" };
    var c = caseById(planExecCtx.caseId);
    var checked = planExecCheckedMeasures();
    if (!checked.length) return { ok: false, reason: "请至少保留一条措施；全部取消将不会写入记录。", noMeasures: true };
    var timeEl = document.querySelector("[data-plan-exec-time]");
    var rawTime = timeEl ? timeEl.value : "";
    var time = parseDateTimeValue(rawTime);
    if (!time) return { ok: false, reason: "请选择执行时间。", rawTime: rawTime };
    var bound = planExecLowerBound(c, checked);
    if (bound.admissionTime && time.getTime() < bound.admissionTime.getTime()) {
      return { ok: false, reason: "执行时间不得早于入院时间 " + fmtDT(bound.admission) + "。", earlyAdmission: true, bound: bound, rawTime: rawTime };
    }
    if (bound.orderTime && time.getTime() < bound.orderTime.getTime()) {
      return { ok: false, reason: "执行时间不得早于相关医嘱 " + bound.order.id + " 开始时间 " + fmtDT(bound.order.start) + "。", earlyOrder: true, bound: bound, rawTime: rawTime };
    }
    var opEl = document.querySelector("[data-plan-exec-operator]");
    var operator = opEl ? opEl.value.trim() : "";
    if (!operator) return { ok: false, reason: "请填写执行人（必填）；系统不自动代签。", bound: bound, rawTime: rawTime, operator: operator };
    return { ok: true, bound: bound, rawTime: rawTime, operator: operator, measures: checked };
  }

  function updatePlanExecState() {
    var v = planExecValidity();
    var btn = document.querySelector('[data-action="plan-exec-confirm"]');
    if (btn) btn.disabled = !v.ok;
    var hint = document.querySelector("[data-plan-exec-time-hint]");
    if (hint) {
      var bound = v.bound || (planExecCtx ? planExecLowerBound(caseById(planExecCtx.caseId), planExecCheckedMeasures()) : null);
      var limitText = "";
      if (bound) {
        limitText = "不得早于入院时间 " + esc(fmtDT(bound.admission));
        if (bound.order) limitText += "；相关医嘱 " + esc(bound.order.id) + " 开始时间 " + esc(fmtDT(bound.order.start));
      }
      var bad = v.earlyAdmission || v.earlyOrder;
      hint.className = "correction-time-hint " + (bad ? "correction-time-bad" : "correction-time-good");
      hint.innerHTML = bad
        ? icon("alert", 13) + " " + esc(v.reason) + "已禁用「确认写入记录」。"
        : icon("shield", 13) + " " + limitText + "；确认后写为草稿并标注【计划执行】+ 操作人 + 执行时间。";
    }
    var state = document.querySelector("[data-plan-exec-state]");
    if (state) state.textContent = v.ok ? "字段已就绪，确认后写入护理记录与审计。观察/评价留空会标「待补」。" : v.reason;
  }

  function insertPlanExecFact(el) {
    var fact = el ? (el.getAttribute("data-fact") || "") : "";
    var ta = document.querySelector("[data-plan-exec-observation]");
    if (!ta || !fact) return;
    var cur = String(ta.value || "").trim();
    ta.value = cur ? cur.replace(/[；;。\s]+$/, "") + "；" + fact + "。" : fact + "。";
    updatePlanExecState();
    ta.focus();
  }

  function nextNursingRecordId(doc) {
    var max = 0;
    ((doc && doc.records) || []).forEach(function (r) {
      var m = String(r.record_id || "").match(/^REC-(\d+)$/);
      if (m && Number(m[1]) > max) max = Number(m[1]);
    });
    return "REC-" + String(max + 1).padStart(3, "0");
  }

  function confirmPlanExec() {
    if (!planExecCtx) { toast("计划执行上下文已失效，请重新打开"); return; }
    var v = planExecValidity();
    if (!v.ok) { toast(v.reason || "计划执行信息不完整"); return; }
    var ctx = planExecCtx;
    var c = caseById(ctx.caseId);
    var doc = getDoc(ctx.caseId, "nursing");
    var timeEl = document.querySelector("[data-plan-exec-time]");
    var observedEl = document.querySelector("[data-plan-exec-observation]");
    var outcomeEl = document.querySelector("[data-plan-exec-outcome]");
    var execTime = timeEl ? timeEl.value : "";
    var observation = observedEl ? observedEl.value.trim() : "";
    var outcome = outcomeEl ? outcomeEl.value.trim() : "";
    var measures = v.measures;
    var measureIds = measures.map(function (m) { return m.id; });
    var recordId = nextNursingRecordId(doc);
    var raw = {
      record_id: recordId,
      time: execTime,
      shift: "",
      consciousness: "",
      vitals: {},
      oxygen_therapy: "",
      skin: "",
      catheter: "",
      observation_report: { symptom: observation, finding: "", reported_to: "", report_time: "", doctor_feedback: "" },
      intervention: { orders_executed: [], nursing_measures: measures.map(function (m) { return m.text; }) },
      evaluation_education: { outcome: outcome, education: "", audience: "", understanding: "", family_informed: false },
      signer: v.operator,
      sign_time: execTime,
      provenance: { source: "plan_exec", dxId: ctx.dxId, measureIds: measureIds, legacy: false }
    };
    var record = window.NursingRecords.normalizeRecord(raw, (doc.records || []).length);
    record.status = "draft";
    record.provenance = {
      source: "plan_exec", legacy: false, dxId: ctx.dxId,
      measureIds: measureIds.slice(), operator: v.operator, execTime: execTime
    };
    doc.records = doc.records || [];
    doc.records_deleted_all = false;
    doc.records.push(record);
    doc.legacy = doc.legacy || {};
    doc.legacy.pio = window.NursingRecords.derivePio(doc.records);
    doc.legacy.read_only = true;
    doc.status = "draft";
    State.selectedRecordId = recordId;
    State.selectedRecordScope = nursingRecordScope(ctx.caseId);
    var entry = {
      id: "PE-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      caseId: ctx.caseId,
      time: execTime,
      dxId: ctx.dxId,
      dxLabel: ctx.dx.label,
      measureIds: measureIds,
      measureTexts: measures.map(function (m) { return m.text; }),
      recordId: recordId,
      operator: v.operator,
      status: "written",
      createdAt: new Date().toISOString()
    };
    var list = readPlanExec(ctx.caseId);
    list.push(entry);
    writePlanExec(ctx.caseId, list);
    localStorage.setItem(PLAN_EXEC_OPERATOR_KEY, v.operator);
    saveDocs();
    planExecCtx = null;
    closeModal();
    render();
    toast("已写入执行记录 " + recordId + "：观察/评价未填项已标记待补，可在「计划执行记录」撤销");
  }

  function undoPlanExec(entryId) {
    var caseId = State.caseId;
    var list = readPlanExec(caseId);
    var entry = list.filter(function (e) { return e.id === entryId; })[0];
    if (!entry) { toast("未找到计划执行记录"); return; }
    if (entry.status !== "written") { toast("该计划执行记录已撤销"); return; }
    var doc = getDoc(entry.caseId, "nursing");
    var records = doc.records || [];
    var nextSelected = null;
    var idx = -1;
    for (var i = 0; i < records.length; i++) {
      if (records[i].record_id === entry.recordId) { idx = i; break; }
    }
    if (idx >= 0) {
      if (State.selectedRecordId === entry.recordId) {
        nextSelected = records[idx + 1] || records[idx - 1] || null;
      }
      records.splice(idx, 1);
      doc.records = records;
      doc.records_deleted_all = records.length === 0;
      doc.legacy = doc.legacy || {};
      doc.legacy.pio = window.NursingRecords.derivePio(records);
      doc.legacy.read_only = true;
      doc.status = "draft";
      if (State.selectedRecordId === entry.recordId) {
        State.selectedRecordId = nextSelected ? nextSelected.record_id : null;
      }
    }
    entry.status = "undone";
    entry.undoneAt = currentLocalMinute();
    entry.undoneBy = localStorage.getItem(PLAN_EXEC_OPERATOR_KEY) || entry.operator || "";
    writePlanExec(caseId, list);
    saveDocs();
    render();
    toast(idx >= 0 ? "已撤销计划执行记录 " + entry.recordId + "；审计条目保留" : "记录已不存在，审计已标记撤销");
  }

  function planExecMarkHTML(r) {
    if (!r || !r.provenance || r.provenance.source !== "plan_exec") return "";
    return '<div class="plan-exec-mark"><span class="plan-exec-tag">【计划执行】</span>' +
      '<span>操作人 ' + esc(r.signer || (r.provenance && r.provenance.operator) || "") +
      ' · 执行时间 ' + esc(fmtDT(r.time)) +
      ' · 由护理计划已勾选措施生成；观察/评价未填项标「待补」</span></div>';
  }

  function planExecLogHTML(caseId) {
    var entries = readPlanExec(caseId).slice().sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
    var byDx = {};
    dxCatalog().forEach(function (d) { byDx[d.id] = d; });
    var rows = entries.map(function (e) {
      var active = e.status === "written";
      var dxLabel = e.dxLabel || (byDx[e.dxId] && byDx[e.dxId].label) || e.dxId || "";
      return '<tr class="' + (active ? "" : "correction-row-undone") + '">' +
        '<td class="mono">' + esc(fmtDT(e.time)) + '</td>' +
        '<td>' + esc(dxLabel) + '<br><span class="muted small mono">' + esc(e.dxId || "") + '</span></td>' +
        '<td class="mono">' + esc((e.measureIds || []).length) + ' 条</td>' +
        '<td class="mono">' + esc(e.recordId || "") + '</td>' +
        '<td>' + esc(e.operator || "") + '</td>' +
        '<td>' + (active
          ? '<span class="correction-status correction-status-active"><span class="pill-dot"></span>已写入 · 可撤销</span><br>' +
            '<button type="button" class="btn btn-sm btn-ghost" data-action="plan-exec-undo" data-audit-id="' + esc(e.id) + '">撤销</button>'
          : '<span class="correction-status correction-status-undone">已撤销</span>' +
            (e.undoneAt ? '<br><span class="muted small">' + esc(fmtDT(e.undoneAt)) + '</span>' : '')) +
        '</td></tr>';
    }).join("");
    return '<details class="correction-log plan-exec-log" id="plan-exec-log"' + (entries.length ? " open" : "") + '>' +
      '<summary>计划执行记录 <span class="badge badge-neutral">' + entries.length + ' 条</span>' +
      '<span class="correction-log-note">由已勾选措施生成草稿 · 观察/评价由护士填写 · 可撤销</span></summary>' +
      (entries.length
        ? '<div class="table-wrap"><table class="table correction-table plan-exec-table"><thead><tr><th>执行时间</th><th>诊断</th><th>措施数</th><th>记录号</th><th>操作人</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="correction-log-foot">' + icon("shield", 13) + ' 写入不改变计划勾选状态；撤销会删除对应记录并保留审计条目。</p>'
        : '<p class="correction-empty">尚无计划执行记录。</p>') +
      '</details>';
  }

  /* ---------- 知识库（5 页签：知识卡 / 护理诊断 / 护理措施 / 评估量表 / 规则目录） ---------- */
  var KB_TABS = ["cards", "diagnoses", "measures", "scales", "rules"];

  function kbActiveTab() {
    return KB_TABS.indexOf(State.kbTab) >= 0 ? State.kbTab : "cards";
  }

  function kbSourceCards() {
    var kb = window.KB;
    return kb && Array.isArray(kb.knowledge) ? kb.knowledge : [];
  }

  function kbTabCounts() {
    var rules = 0;
    if (window.QC && QC.RULES) rules += Object.keys(QC.RULES).length;
    if (window.ClinicalRules && window.ClinicalRules.RULES) rules += Object.keys(window.ClinicalRules.RULES).length;
    return {
      cards: kbSourceCards().length,
      diagnoses: Array.isArray(window.DIAGNOSES) ? window.DIAGNOSES.length : 0,
      measures: Array.isArray(window.MEASURES) ? window.MEASURES.length : 0,
      scales: window.KB && Array.isArray(window.KB.measures) ? window.KB.measures.length : 0,
      rules: rules
    };
  }

  function kbTokens() {
    var q = String(State.kbQuery || "").trim().toLowerCase();
    return q ? q.split(/\s+/).filter(Boolean) : [];
  }

  function kbHit(text, tokens) {
    if (!tokens.length) return true;
    var hay = String(text || "").toLowerCase();
    return tokens.every(function (t) { return hay.indexOf(t) >= 0; });
  }

  function renderKnowledge() {
    var counts = kbTabCounts();
    var tab = kbActiveTab();
    var total = counts.cards + counts.diagnoses + counts.measures + counts.scales + counts.rules;
    var defs = [
      { key: "cards", label: "知识卡", count: counts.cards },
      { key: "diagnoses", label: "护理诊断", count: counts.diagnoses },
      { key: "measures", label: "护理措施", count: counts.measures },
      { key: "scales", label: "评估量表", count: counts.scales },
      { key: "rules", label: "规则目录", count: counts.rules }
    ];
    var placeholders = {
      cards: "搜索体重、出入量、穿刺点…",
      diagnoses: "搜索诊断名称、相关因素…",
      measures: "搜索措施关键词、诊断编号…",
      scales: "搜索量表名称、风险类型…",
      rules: "搜索规则号、标题、依据来源…"
    };
    var tabBar = defs.map(function (d) {
      var active = d.key === tab;
      return '<button type="button" class="tab' + (active ? " active" : "") + '" data-action="kb-tab" data-kb-tab="' + d.key + '" role="tab" aria-selected="' + active + '">' +
        esc(d.label) + '<span class="tab-count">' + d.count + '</span></button>';
    }).join("");
    var filters = tab === "cards"
      ? '<select class="input select filter-select" data-kb-filter="scenario">' +
        option("all", "全部场景", State.kbScenario) + option("HF", "心力衰竭", State.kbScenario) + option("PCI", "冠心病 / PCI", State.kbScenario) + option("ALL", "通用文书", State.kbScenario) +
        '</select>' +
        '<select class="input select filter-select" data-kb-filter="type">' +
        option("all", "全部类型", State.kbType) + option("指南摘要", "指南摘要", State.kbType) + option("教材摘要", "教材摘要", State.kbType) +
        option("规范摘要", "规范摘要", State.kbType) + option("护理常规", "护理常规", State.kbType) + option("项目规则", "项目规则", State.kbType) +
        '</select>'
      : '<span class="kb-toolbar-hint muted small">按当前页签筛选</span>';

    return '<div class="page-head"><div><div class="eyebrow">知识库</div><h1>指南、诊断、措施与量表</h1>' +
      '<p class="lead">五个页签汇总知识卡、护理诊断、护理措施、评估量表与规则目录；每条内容标注来源，便于质控回链。</p></div>' +
      '<div class="head-actions"><span class="badge badge-neutral">' + total + ' 条 · 5 组</span>' +
      '<span class="badge badge-neutral">规则 ' + counts.rules + ' 条</span></div></div>' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>关于版权与依据：</strong>以下为学习用改写摘要，不是指南原文；引用请以正式出版物和最新版本为准。标为“未覆盖”的条目不得声称有依据。</div></div>' +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>覆盖范围：</strong>已覆盖 4 本教材（内科护理学/基础护理学/护理学导论/健康评估）+ 心衰与 ACS 指南护理要点 + 病历书写规范/护理分级；<strong>未覆盖</strong>其他专科指南、地方卫健与医院内部制度、指南更新版本，这些在知识卡中标注“未覆盖/待核对”，不假装有依据。</div></div>' +
      '<div class="filter-row kb-toolbar">' +
      '<label class="search-box">' + icon("search", 17) + '<input type="search" data-kb-search placeholder="' + esc(placeholders[tab]) + '" value="' + esc(State.kbQuery) + '"></label>' +
      filters +
      '</div>' +
      '<div class="tabs kb-tabs" role="tablist" aria-label="知识库分类">' + tabBar + '</div>' +
      '<div id="kb-tab-body">' + kbTabBodyHTML(tab) + '</div>' +
      (tab === "cards" ? citationLedgerHTML() : "");
  }

  function kbTabBodyHTML(tab) {
    if (tab === "diagnoses") return kbDiagnosesHTML();
    if (tab === "measures") return kbMeasuresHTML();
    if (tab === "scales") return kbScalesHTML();
    if (tab === "rules") return kbRulesHTML();
    return kbResultsHTML();
  }

  function kbCitationData() {
    var kb = (typeof window !== "undefined" && window.KB) ? window.KB : null;
    return {
      citations: kb && Array.isArray(kb.citations) ? kb.citations : [],
      knowledge: kb && Array.isArray(kb.knowledge) ? kb.knowledge : []
    };
  }

  function citationForCard(id) {
    var data = kbCitationData();
    var card = data.knowledge.filter(function (k) { return k.id === id; })[0];
    var refs = card && Array.isArray(card.citation_refs) ? card.citation_refs : [];
    var items = refs.map(function (ref) {
      return data.citations.filter(function (c) { return c.id === ref; })[0];
    }).filter(Boolean);
    return items;
  }

  function citationLedgerHTML() {
    var data = kbCitationData();
    var cites = data.citations;
    if (!cites.length) return "";
    var cardsWithRefs = data.knowledge.filter(function (k) {
      return Array.isArray(k.citation_refs) && k.citation_refs.length > 0;
    }).length;
    var rows = cites.map(function (c) {
      var edition = c.edition || c.version || "";
      var pages = Array.isArray(c.pages) && c.pages.length ? "；使用页：" + c.pages.join("、") : "";
      return '<tr><td class="mono">' + esc(c.id) + '</td><td>' + esc(c.title) +
        (edition ? '（' + esc(edition) + '）' : '') + '</td><td>' + esc(c.locator + pages) + '</td></tr>';
    }).join("");
    return '<section class="card kb-ledger" style="margin-top:16px">' +
      '<div class="card-head"><div><div class="eyebrow">引用台账</div><h2>依据与定位</h2></div>' +
      '<span class="badge badge-warning">' + cites.length + ' 条元数据级引用</span></div>' +
      '<div class="kb-ledger-grid">' +
      '<div><strong>' + cites.length + '</strong><span>元数据级引用</span></div>' +
      '<div><strong>' + cardsWithRefs + '/37</strong><span>知识卡有引用</span></div>' +
      '<div><strong>' + T05_CITATION_GAPS.length + '</strong><span>来源待补</span></div>' +
      '</div>' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>口径：</strong>当前为文件级/标准号级/教材章节级引用，不复制全文，不声称逐条支持。待补：' + T05_CITATION_GAPS.map(esc).join("、") + '。</div></div>' +
      '<details class="table-details"><summary>查看 ' + cites.length + ' 条引用</summary><div class="table-wrap"><table class="table">' +
      '<thead><tr><th>编号</th><th>文件/来源</th><th>定位</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>' +
      '</section>';
  }

  function kbRuleRows() {
    var out = [];
    if (window.QC && QC.RULES) {
      Object.keys(QC.RULES).forEach(function (id) {
        var m = QC.RULES[id] || {};
        out.push({ id: id, title: m.title || "", category: m.category || "", severity: m.severity || "", source: m.source || "", kind: "文书规则" });
      });
    }
    if (window.ClinicalRules && window.ClinicalRules.RULES) {
      Object.keys(window.ClinicalRules.RULES).forEach(function (id) {
        var m = window.ClinicalRules.RULES[id] || {};
        out.push({ id: id, title: m.title || "", category: m.category || "临床量化", severity: m.severity || "", source: m.source || "", kind: "临床规则" });
      });
    }
    return out;
  }

  function kbRulesHTML() {
    var rows = kbRuleRows();
    var tokens = kbTokens();
    var filtered = rows.filter(function (r) {
      return kbHit([r.id, r.title, r.category, r.severity, r.source, r.kind].join(" "), tokens);
    });
    var wl = rows.filter(function (r) { return r.kind === "文书规则"; }).length;
    var cl = rows.filter(function (r) { return r.kind === "临床规则"; }).length;
    var metaList = (window.KB && Array.isArray(window.KB.ruleMeta)) ? window.KB.ruleMeta : [];
    var withRef = metaList.filter(function (m) { return Array.isArray(m.citation_refs) && m.citation_refs.length > 0; }).length;
    var head = '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>规则目录：</strong>共 ' + rows.length + ' 条（' + wl + ' 条文书规则 + ' + cl + ' 条临床规则）；文书规则元数据 ' + metaList.length + ' 条，其中 ' + withRef + ' 条带引用来源。每条标注规则号、类别、严重度与依据来源；页码待核对的会在依据里注明，不编造。</div></div>';
    if (!filtered.length) return head + '<div class="empty">没有匹配的规则，换个关键词试试。</div>';
    var trs = filtered.map(function (r) {
      return '<tr><td class="mono">' + esc(r.id) + '</td><td>' + esc(r.title) + '</td><td>' + esc(r.category) + '</td><td>' + esc(r.severity) + '</td><td class="muted small">' + esc(r.source || "规则库") + '</td><td>' + esc(r.kind) + '</td></tr>';
    }).join("");
    return head + '<div class="table-wrap"><table class="table"><thead><tr><th>规则号</th><th>标题</th><th>类别</th><th>严重度</th><th>依据来源</th><th>类型</th></tr></thead><tbody>' + trs + '</tbody></table></div>';
  }

  function kbResultsHTML() {
    var tokens = kbTokens();
    var cards = kbSourceCards();
    var results = cards.filter(function (k) {
      if (State.kbScenario !== "all" && k.scenario !== State.kbScenario && k.scenario !== "ALL") return false;
      if (State.kbType !== "all" && k.type !== State.kbType) return false;
      return kbHit([k.id, k.title, k.source, k.text, (k.tags || []).join(" ")].join(" "), tokens);
    });
    if (!results.length) return emptyState("没有匹配的知识卡", "试试更短的关键词，或切换筛选条件。");
    var filtered = State.kbQuery || State.kbScenario !== "all" || State.kbType !== "all";
    return '<div class="kb-meta muted small">' + (filtered ? "找到 " + results.length + " 条结果" : "共 " + results.length + " 条知识卡") + '</div>' +
      '<div class="kb-grid">' + results.map(kbCard).join("") + '</div>';
  }

  function kbDiagnosisTypeLabel(d) {
    if (d.type === "risk") return "危险";
    if (d.type === "potential") return "潜在";
    return "现存";
  }

  function kbDiagnosisCard(d) {
    var applies = d.appliesTo === "HF" ? "心衰" : d.appliesTo === "CHD" ? "冠心病" : d.appliesTo === "ACS" ? "ACS" : (d.appliesTo || "通用");
    var nanda = d.nanda && d.nanda.label ? d.nanda.label + (d.nanda.note ? "（" + d.nanda.note + "）" : "") : "";
    var naming = d.naming || "";
    var namingBadge = naming === "NANDA"
      ? '<span class="badge badge-good">NANDA</span>'
      : '<span class="badge badge-warning">教材命名</span>';
    var enText = d.nanda_en || "教材命名（非 NANDA 标准标签）";
    var facts = '<dl class="kb-facts">' +
      '<div><dt>' + (d.nanda_en ? "英文名" : "命名") + '</dt><dd>' + esc(enText) + '</dd></div>' +
      '<div><dt>相关因素</dt><dd>' + esc(d.related) + '</dd></div>' +
      '<div><dt>示例目标</dt><dd>' + esc(d.goal) + '</dd></div>' +
      (nanda ? '<div><dt>NANDA-I</dt><dd>' + esc(nanda) + '</dd></div>' : '') +
        (d.nanda_code ? '<div><dt>NANDA 编码</dt><dd>' + esc(d.nanda_code) + (d.nanda_code_note ? '（' + esc(d.nanda_code_note) + '）' : '') + '</dd></div>' : '') +
      '</dl>';
    return '<article class="kb-card kb-diagnosis-card">' +
      '<div class="kb-top"><span class="badge badge-brand">' + esc(kbDiagnosisTypeLabel(d)) + '</span>' +
      '<span class="badge badge-neutral">' + esc(applies) + '</span>' +
      namingBadge +
      '<span class="mono small muted">' + esc(d.id) + '</span></div>' +
      '<h3>' + esc(d.label) + '</h3>' +
      facts +
      '<div class="kb-citation">依据：' + esc(d.source) + ' · ' + esc(dxPageLabel(d)) + '</div>' +
      '</article>';
  }

  function kbDiagnosesHTML() {
    var tokens = kbTokens();
    var all = Array.isArray(window.DIAGNOSES) ? window.DIAGNOSES : [];
    var list = all.filter(function (d) {
      return kbHit([d.id, d.label, d.related, d.goal, d.appliesTo, d.nanda_en, d.naming, d.nanda && d.nanda.label].join(" "), tokens);
    });
    if (!list.length) return emptyState("没有匹配的护理诊断", "试试更短的关键词。");
    var names = {};
    list.forEach(function (d) { names[d.label] = true; });
    return '<div class="kb-meta muted small">显示 ' + list.length + ' / ' + all.length + ' 条 · ' + Object.keys(names).length + ' 个诊断名称</div>' +
      '<div class="kb-grid">' + list.map(kbDiagnosisCard).join("") + '</div>' +
      '<p class="muted small kb-note">诊断条目为教材清单，示例目标仅用于模拟教学；诊断是否成立由护士结合评估判断。</p>';
  }

  function kbMeasureTypeLabel(type) {
    if (type === "observe") return "观察";
    if (type === "intervene") return "干预";
    if (type === "educate") return "宣教";
    return type;
  }

    function kbIndependenceLabel(k) {
      return k === "dependent" ? "依赖性" : k === "cooperative" ? "合作性" : "独立性";
    }

  function kbMeasuresHTML() {
    var tokens = kbTokens();
    var all = Array.isArray(window.MEASURES) ? window.MEASURES : [];
    var dxMap = {};
    (Array.isArray(window.DIAGNOSES) ? window.DIAGNOSES : []).forEach(function (d) { dxMap[d.id] = d; });
    var list = all.filter(function (m) {
      var dx = dxMap[m.dxId];
      return kbHit([m.id, m.dxId, m.text, m.type, m.source, dx ? dx.label : ""].join(" "), tokens);
    });
    if (!list.length) return emptyState("没有匹配的护理措施", "试试更短的关键词或诊断编号。");
    var rows = list.map(function (m) {
      var dx = dxMap[m.dxId];
      return '<tr><td class="mono">' + esc(m.id) + '</td><td>' + esc(m.text) + '</td>' +
        '<td>' + esc(dx ? (m.dxId + " " + dx.label) : m.dxId) + '</td>' +
        '<td><span class="badge badge-neutral">' + esc(kbMeasureTypeLabel(m.type)) + '</span></td>' +
          '<td><span class="badge badge-neutral">' + esc(kbIndependenceLabel(m.independence)) + '</span></td>' +
        '<td class="small muted">' + esc(m.source) + ' · ' + esc(m.page) + '</td></tr>';
    }).join("");
    return '<section class="card kb-table-card"><div class="card-head"><div><div class="eyebrow">护理措施</div><h2>按诊断组织的措施库</h2></div>' +
      '<span class="badge badge-neutral">' + list.length + ' / ' + all.length + ' 条</span></div>' +
      '<div class="table-wrap"><table class="table kb-measure-table"><thead><tr><th>编号</th><th>措施</th><th>对应诊断</th><th>类型</th><th>分类</th><th>依据</th></tr></thead><tbody>' +
      rows + '</tbody></table></div>' +
      '<p class="muted small kb-note">措施为教材转述，需按医嘱和机构规范执行；不构成剂量或治疗方案建议。</p></section>';
  }

  function kbScalesSource() {
    if (window.KB && Array.isArray(window.KB.measures) && window.KB.measures.length) return window.KB.measures;
    return Array.isArray(DATA.measures) ? DATA.measures : [];
  }

  function kbScalesHTML() {
    var tokens = kbTokens();
    var all = kbScalesSource();
    var scored = {};
    if (window.Scales && typeof window.Scales.all === "function") {
      window.Scales.all().forEach(function (d) { scored[d.tool] = true; });
    }
    var list = all.filter(function (m) {
      return kbHit([m.measure_id, m.tool, m.risk, m.source, (m.measures || []).join(" ")].join(" "), tokens);
    });
    if (!list.length) return emptyState("没有匹配的评估量表", "试试更短的关键词。");
    return '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>口径：</strong>本页展示知识库现有的 ' + all.length + ' 个量表/措施条目，不新增判定阈值；评分分级以正式量表和机构规范为准。</div></div>' +
      '<div class="kb-meta muted small">显示 ' + list.length + ' / ' + all.length + ' 个量表</div>' +
      '<div class="kb-grid">' + list.map(function (m) {
        var items = Array.isArray(m.measures) ? m.measures : [];
        return '<article class="kb-card kb-scale-card">' +
          '<div class="kb-top"><span class="badge badge-brand">评估量表</span>' +
          (scored[m.tool] ? '<span class="badge badge-good">页内可计分</span>' : '') +
          '<span class="mono small muted">' + esc(m.measure_id || m.tool) + '</span></div>' +
          '<h3>' + esc(m.tool) + '</h3>' +
          '<dl class="kb-facts"><div><dt>风险</dt><dd>' + esc(m.risk) + '</dd></div><div><dt>评分</dt><dd>' + esc(m.score) + '</dd></div></dl>' +
          (items.length ? '<div class="chips">' + items.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join("") + '</div>' : '') +
          '<div class="kb-citation">依据：' + esc(m.source) + ' · 页码未标注</div>' +
          '</article>';
      }).join("") + '</div>';
  }

  function kbCard(k) {
    var refs = citationForCard(k.id);
    var first = refs[0];
    var evidenceText = first
      ? ("依据：" + first.title + " · " + first.locator + (refs.length > 1 ? "（另见 " + (refs.length - 1) + " 条）" : ""))
      : "依据：知识库未覆盖（需人工查证）";
    var citation = "《" + k.title + "》" + (first ? "；" + first.title + " · " + first.locator : "；知识库未覆盖");
    return '<article class="kb-card">' +
      '<div class="kb-top"><span class="badge badge-brand">' + esc(k.type) + '</span>' +
      '<span class="badge badge-neutral">' + (k.scenario === "HF" ? "心衰" : k.scenario === "PCI" ? "PCI" : "通用") + '</span>' +
      '<span class="mono small muted">' + esc(k.id) + '</span></div>' +
      '<h3>' + esc(k.title) + '</h3>' +
      '<p class="kb-source">' + esc(k.source) + ' · ' + esc(k.publisher) + ' · ' + esc(k.year) +
      (k.page ? ' · 页码 ' + esc(k.page) : '') + '</p>' +
      '<p class="kb-text">' + esc(k.text) + '</p>' +
      '<div class="kb-citation">' + esc(evidenceText) + (first ? '<span class="badge badge-neutral">元数据级</span>' : '') + '</div>' +
      '<div class="chips">' + k.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join("") + '</div>' +
      '<div class="kb-foot"><span class="muted small">学习用摘要，非原文</span>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="copy-citation" data-citation="' + esc(citation) + '">' + icon("copy", 14) + ' 复制引用</button></div>' +
      '</article>';
  }

  /* ---------- 评测中心 ---------- */
  function extensionCount(r) {
    /* 数值优先取 EVAL.run().extension.findings（eval.js 的 H06-H10/P06-P10 统计）；
       若该字段未来缺失，尝试 smoke 输出的同名字段；仍无值则返回 null。 */
    var count = r && r.extension && Number(r.extension.findings);
    var source = "eval.js extension.findings";
    if (!isFinite(count) && window.SMOKE_REPORT && window.SMOKE_REPORT.extension) {
      count = Number(window.SMOKE_REPORT.extension.findings);
      source = "smoke report extension.findings";
    }
    return { count: isFinite(count) ? count : null, source: source };
  }

  function extensionNoteHTML(r) {
    var ext = extensionCount(r);
    var text = ext.count === null ? "—" : String(ext.count);
    return '<div class="callout callout-info" data-extension-note data-extension-count="' + text + '" data-extension-source="' + ext.source + '">' +
      '<div><strong>扩展检出：' + text + ' 条（新增 10 条专科规则 H06–H10 / P06–P10 的输出）</strong></div>' +
      '<div class="small">· 评测集尚无对应金标准，故不计入 P/R</div>' +
      '<div class="small">· 详见 docs/验收记录.md 与 docs/评测报告.md</div></div>';
  }

  function evaluationBodyHTML() {
    if (!State.evalResults) State.evalResults = EVAL.run();
    var r = State.evalResults;
    var o = r.overall;
    var ext = extensionCount(r);
    var extText = ext.count === null ? "—" : String(ext.count);
    var cleanRawFp = typeof r.clean.raw_fp === "number" ? r.clean.raw_fp : r.clean.fp;
    var cleanRawPer = r.clean.docs ? cleanRawFp / r.clean.docs : 0;
    var cmp = QC.compareGeneration(DATA.cases);

    var maxType = r.byType.reduce(function (m, t) { return Math.max(m, t.expected); }, 1);
    var typeBars = r.byType.map(function (t) {
      return {
        label: t.type,
        hint: t.tp + "/" + t.expected + " 检出",
        value: t.tp,
        display: t.tp + "/" + t.expected,
        title: t.type + "：检出 " + t.tp + "/" + t.expected + "，召回率 " + EVAL.pct(t.recall)
      };
    });

    return '<div class="tab-actions"><span class="muted small">内置小样本 · 可复现口径</span>' +
      '<button type="button" class="btn btn-secondary" data-action="download-eval">' + icon("download") + ' 导出 JSON</button>' +
      '<button type="button" class="btn btn-primary" data-action="rerun-eval">' + icon("refresh") + ' 重新运行</button></div>' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>口径：</strong>统计单位是 finding 实例；TP = 规则编号匹配的期望错误；FP = 未被期望匹配的规则输出；干净文书上的 FP 用于观察误报。<br><strong>指标定义：</strong>召回率 = TP /（TP + FN）；精确率 = TP /（TP + FP）；F1 = 2PR /（P + R）。<br><strong>请注意：</strong>本页是规则回归测试，用于验证规则是否按预期触发；规则与评测样本由同一团队编写，存在过拟合风险，不能据此推断临床准确率。</div></div>' +
      '<div class="kpi-row kpi-row-6">' +
      kpi("评测文书", o.docs, "含 " + o.cleanDocs + " 份干净文书") +
      kpi("注入错误", o.expected, "TP " + o.tp + " · FN " + o.fn) +
      kpi("召回率", EVAL.pct(o.recall), "检出 " + o.tp + "/" + o.expected, o.recall >= 0.8 ? "" : "danger") +
      kpi("精确率", EVAL.pct(o.precision), "FP " + o.fp + " · 仅核心规则（不含 H06–H10/P06–P10）") +
      kpi("F1", o.f1.toFixed(3), "精确率与召回率调和") +
      kpi("干净文书误报", cleanRawFp + " 条", "含扩展规则 · 平均 " + cleanRawPer.toFixed(2) + " 条/份") +
      '</div>' +
      '<div class="muted small" data-eval-caveat style="margin:-2px 0 8px">口径说明：精确率仅统计核心规则；干净文书误报统计全部规则（含扩展检出）。扩展检出的 ' + extText + ' 条无金标准，不计入 P/R。</div>' +
      extensionNoteHTML(r) +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">分类型结果</div><h2>检出数</h2></div>' +
      '<span class="badge badge-neutral">' + r.byType.length + ' 类</span></div>' +
      (typeBars.length ? Charts.bars(typeBars, { max: maxType, ariaLabel: "分错误类型检出数" }) : emptyState("暂无结果", "评测集为空。")) +
      '<details class="table-details"><summary>表格视图</summary><div class="table-wrap"><table class="table">' +
      '<thead><tr><th>错误类型</th><th class="num">期望</th><th class="num">TP</th><th class="num">FN</th><th class="num">FP</th><th class="num">精确率</th><th class="num">召回率</th><th class="num">F1</th></tr></thead><tbody>' +
      r.byType.map(function (t) {
        return '<tr><td>' + esc(t.type) + '</td><td class="num">' + t.expected + '</td><td class="num">' + t.tp + '</td><td class="num">' + t.fn + '</td><td class="num">' + t.fp + '</td>' +
          '<td class="num">' + EVAL.pct(t.precision) + '</td><td class="num">' + EVAL.pct(t.recall) + '</td><td class="num">' + t.f1.toFixed(3) + '</td></tr>';
      }).join("") +
      '</tbody></table></div></details></section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">生成质量对照</div><h2>声明支持率</h2></div>' +
      '<span class="badge badge-neutral">演示</span></div>' +
      '<div class="meters">' +
      Charts.meter({ label: "受控模板（引用 + 事实白名单）", value: cmp.grounded.rate, max: 1, display: EVAL.pct(cmp.grounded.rate), hint: cmp.grounded.supported + "/" + cmp.grounded.total + " 条声明有依据" }) +
      Charts.meter({ label: "无约束模板（模拟）", value: cmp.naive.rate, max: 1, display: EVAL.pct(cmp.naive.rate), hint: cmp.naive.supported + "/" + cmp.naive.total + " 条声明有依据" }) +
      '</div>' +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div>' + esc(cmp.note) + '</div></div>' +
      '<p class="muted small">真实研究中的幻觉率应由护士盲评或人工审核确定；本页只演示“每条声明必须绑定病例事实或知识出处”的工程方法。</p>' +
      '</section></div>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">逐条明细</div><h2>评测集与检出结果</h2></div>' +
      '<span class="muted small">生成于 ' + esc(fmtFullDT(r.generatedAt)) + '</span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>编号</th><th>文书</th><th class="num">期望</th><th class="num">检出</th><th class="num">FP</th><th class="num">FN</th><th>状态</th></tr></thead><tbody>' +
      r.rows.map(function (row) {
        var ok = row.fn === 0 && row.fp === 0;
        return '<tr><td class="mono">' + esc(row.id) + '</td><td>' + esc(row.label) + '</td><td class="num">' + row.expected + '</td><td class="num">' + row.detected + '</td>' +
          '<td class="num">' + row.fp + '</td><td class="num">' + row.fn + '</td><td><span class="badge ' + (ok ? "badge-good" : "badge-warning") + '">' + (ok ? "全部匹配" : "需复核") + '</span></td></tr>';
      }).join("") +
      '</tbody></table></div></section>' +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>局限：</strong>本评测集为内置小样本，规则由项目组编写；真实临床场景需要更大样本、护士盲评、双人标注与外部验证。不要把本页指标当作临床性能结论。</div></div>' +
      aiEvalSectionHTML();
  }

  /* 合并页：质量分析 + 评测中心。路由决定默认页签，内容与改造前一致。 */
  function renderEvaluationHub(routePage) {
    var active = routePage === "evaluation" ? "evaluation" : "quality";
    var tabs = '<div class="tabs eval-hub-tabs" role="tablist" aria-label="评价页签">' +
      '<a class="tab' + (active === "quality" ? " active" : "") + '" href="#/quality" role="tab" aria-selected="' + (active === "quality") + '">' + icon("activity", 16) + ' 质量分析</a>' +
      '<a class="tab' + (active === "evaluation" ? " active" : "") + '" href="#/evaluation" role="tab" aria-selected="' + (active === "evaluation") + '">' + icon("chart", 16) + ' 评测中心</a>' +
      '</div>';
    return '<div class="page-head"><div><div class="eyebrow">评价 · 质量分析</div><h1>质量分析与评测中心</h1>' +
      '<p class="lead">质量分析按问题类型、严重度和规则命中查看当前文书；评测中心用内置小样本回归验证规则口径。两者共用一套规则结果，统计口径互不影响。</p></div>' +
      '<div class="head-actions"><span class="badge badge-neutral">规则引擎 · 非临床质量指标</span></div></div>' +
      tabs +
      (active === "evaluation" ? evaluationBodyHTML() : qualityBodyHTML());
  }

  /* ---------- AI 语义质控批量评测 + 护士审核 ---------- */
  function aiEvalSectionHTML() {
    var r = State.aiEvalResults;
    var review = State.aiReviewResults;
    var statusText = State.aiEvalRunning ? "正在运行…" : "";
    var html = '<section class="card" style="margin-top:16px"><div class="card-head"><div><div class="eyebrow">AI 语义质控评测</div><h2>批量评测 + 护士审核</h2></div>' +
      '<span class="badge badge-neutral">' + DATA.aiEvalSet.length + ' 份模拟文书</span></div>' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div>会调用本地 AI 服务逐份做语义质控；只发送模拟病例；真实运行会产生少量 token。关键词指标只是探索性启发式，最终以护士审核为准。</div></div>' +
      '<div class="head-actions">' +
      '<button type="button" class="btn btn-primary" data-action="run-ai-eval">' + icon("activity") + ' 运行 AI 语义评测</button>' +
      '<button type="button" class="btn btn-secondary" data-action="export-ai-review">' + icon("download") + ' 导出护士审核表</button>' +
      '<button type="button" class="btn btn-secondary" data-action="import-ai-review">' + icon("plus") + ' 导入审核结果</button>' +
      '<span id="ai-eval-status" class="muted small">' + esc(statusText) + '</span>' +
      '</div><input type="file" id="ai-review-file" accept=".csv,text/csv" hidden>';

    if (!r) {
      html += '<p class="muted small">还没有批量结果。先启动本地 AI 服务，再点“运行 AI 语义评测”；没有 Key 时可用 mock 模式看流程。</p>';
    } else {
      var m = r.metrics;
      html += '<div class="kpi-row kpi-row-6" style="margin-top:14px">' +
        kpi("评测文书", m.docs, m.okDocs + " 份成功") +
        kpi("有效建议", m.valid, "删除 " + m.dropped) +
        kpi("平均延迟", m.latencyAvg ? Math.round(m.latencyAvg) + "ms" : "—", "单次 AI 检查") +
        kpi("tokens", m.tokens || "—", m.tokens ? "本次批量" : "mock 无用量") +
        kpi("关键词命中", m.matched + "/" + m.expected, "启发式，仅供参考") +
        kpi("干净文书有建议", m.cleanWithFindings + "/" + m.cleanDocs, "需护士判断是否误报", m.cleanWithFindings ? "danger" : "") +
        '</div>' +
        '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>口径：</strong>关键词命中不是准确率；干净文书上的 AI 建议也不一定是误报。最终请用护士审核表统计正确率、引用支持率和采纳率。</div></div>' +
        '<div class="table-wrap"><table class="table"><thead><tr><th>编号</th><th>文书</th><th>类型</th><th class="num">建议</th><th class="num">有效</th><th class="num">删除</th><th class="num">延迟</th><th>状态</th></tr></thead><tbody>' +
        r.items.map(function (x) {
          return '<tr><td class="mono">' + esc(x.item.id) + '</td><td>' + esc(x.item.label) + '</td><td>' + esc(docLabel(x.item.docType)) + '</td>' +
            '<td class="num">' + (x.findings || []).length + '</td><td class="num">' + ((x.validation && x.validation.findingsValid) || 0) + '</td>' +
            '<td class="num">' + ((x.validation && x.validation.findingsDropped) || 0) + '</td><td class="num">' + (x.latencyMs || "—") + '</td>' +
            '<td>' + (x.ok ? '<span class="badge badge-good">OK</span>' : '<span class="badge badge-danger">失败</span>') + '</td></tr>';
        }).join("") +
        '</tbody></table></div>' +
        '<details class="table-details" open><summary>AI 建议明细（' + m.valid + ' 条）</summary><div class="table-wrap"><table class="table"><thead><tr><th>审核编号</th><th>文书</th><th>级别</th><th>建议</th><th>依据</th></tr></thead><tbody>' +
        r.items.map(function (x) {
          return (x.findings || []).map(function (f) {
            return '<tr><td class="mono">' + esc(x.item.id + "-" + f.id) + '</td><td>' + esc(x.item.label) + '</td><td>' + esc(severityMeta(f.severity).label) + '</td>' +
              '<td>' + esc(f.message) + '</td><td class="small">' + esc(f.evidence_id || f.fact_ref || "") + '</td></tr>';
          }).join("");
        }).join("") +
        '</tbody></table></div></details>';
    }

    if (review) {
      var rm = review.metrics;
      html += '<div class="subhead">护士审核结果</div>' +
        '<div class="kpi-row kpi-row-6">' +
        kpi("已审核", rm.reviewed, "来自导入的 CSV") +
        kpi("正确", rm.correct, "护士判定") +
        kpi("错误", rm.incorrect, "护士判定", rm.incorrect ? "danger" : "") +
        kpi("精确率", EVAL.pct(rm.precision), "正确/(正确+错误)") +
        kpi("引用支持率", EVAL.pct(rm.supportRate), "是/（是+部分+否）") +
        kpi("采纳率", EVAL.pct(rm.adoptRate), "是/（是+否）") +
        '</div>' +
        '<p class="muted small">分布：正确 ' + rm.correct + ' / 错误 ' + rm.incorrect + ' / 不确定 ' + rm.uncertain +
        '；引用支持（是/部分/否）' + rm.supportYes + '/' + rm.supportPartial + '/' + rm.supportNo +
        '；采纳 ' + rm.adoptYes + '/' + rm.adoptNo + '。样本小，结论应表述为探索性。</p>';
    } else {
      html += '<p class="muted small">护士审核：先导出 CSV，让护士填写“是否正确 / 引用是否支持 / 是否采纳 / 备注”，再用“导入审核结果”计算正确率、引用支持率和采纳率。</p>';
    }

    return html + '</section>';
  }

  async function runAIEval() {
    if (isStaticDemo()) { toast(STATIC_AI_TIP); return; }
    if (State.aiEvalRunning) return;
    if (!State.ai.available || !(State.ai.configured || State.ai.mock)) {
      toast("AI 语义评测需要本地 AI 服务");
      showAISettings();
      return;
    }
    if (!State.ai.mock && !window.confirm("将调用 " + DATA.aiEvalSet.length + " 次 AI 语义质控，可能产生少量费用；只发送模拟病例。继续吗？")) return;

    State.aiEvalRunning = true;
    var status = $("#ai-eval-status");
    if (status) status.textContent = "准备运行…";
    var btn = document.querySelector('[data-action="run-ai-eval"]');
    if (btn) btn.disabled = true;

    var results = [];
    for (var i = 0; i < DATA.aiEvalSet.length; i++) {
      var item = DATA.aiEvalSet[i];
      var c = caseById(item.baseCaseId);
      var doc = getDoc(c.id, item.docType);
      var query = [c.diagnosis, docLabel(item.docType), "语义质控 指南 护理观察 措施 健康教育 出院指导"].join(" ");
      var knowledge = QC.searchKnowledge(query, c.scenario).slice(0, 6).map(function (k) {
        return { id: k.id, title: k.title, source: k.source, text: k.text };
      });
      var ruleFindings = QC.run(c, item.docType, doc).slice(0, 12).map(function (f) {
        return { ruleId: f.ruleId, title: f.title, severity: f.severity, message: f.message };
      });
      var payload = { case: c, docType: item.docType, existingDoc: doc, knowledge: knowledge, ruleFindings: ruleFindings };
      if (status) status.textContent = "正在运行 " + (i + 1) + "/" + DATA.aiEvalSet.length + "：" + item.label;

      try {
        var res = await fetch("/api/ai/qc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        var j = await res.json();
        results.push({
          item: item,
          ok: !!j.ok,
          findings: j.findings || [],
          validation: j.validation || {},
          uncertainties: j.uncertainties || [],
          blocked: j.blocked || [],
          latencyMs: j.latencyMs || 0,
          usage: j.usage || null,
          mock: !!j.mock,
          model: j.model || "",
          error: j.ok ? null : (j.message || j.error)
        });
      } catch (e) {
        results.push({ item: item, ok: false, findings: [], validation: {}, latencyMs: 0, usage: null, error: e.message });
      }
    }

    State.aiEvalResults = {
      items: results,
      metrics: summarizeAIEval(results),
      generatedAt: new Date().toISOString()
    };
    State.aiEvalRunning = false;
    render();
    toast("AI 语义评测完成：" + State.aiEvalResults.metrics.valid + " 条有效建议");
  }

  function summarizeAIEval(results) {
    var docs = results.length;
    var okDocs = 0, findings = 0, valid = 0, dropped = 0, errors = 0;
    var lat = [], tokens = 0, expected = 0, matched = 0, cleanDocs = 0, cleanWithFindings = 0;

    results.forEach(function (r) {
      if (r.ok) okDocs++;
      else errors++;
      findings += (r.findings || []).length;
      valid += (r.validation && r.validation.findingsValid) || 0;
      dropped += (r.validation && r.validation.findingsDropped) || 0;
      if (r.latencyMs) lat.push(r.latencyMs);
      if (r.usage && r.usage.total_tokens) tokens += r.usage.total_tokens;
      if (r.item.clean) {
        cleanDocs++;
        if ((r.findings || []).length) cleanWithFindings++;
      }
      (r.item.expected || []).forEach(function (exp) {
        expected++;
        var hit = (r.findings || []).some(function (f) {
          var t = String(f.message || "");
          return (exp.keywords || []).some(function (k) { return t.indexOf(k) >= 0; });
        });
        if (hit) matched++;
      });
    });

    return {
      docs: docs,
      okDocs: okDocs,
      findings: findings,
      valid: valid,
      dropped: dropped,
      errors: errors,
      latencyAvg: lat.length ? lat.reduce(function (a, b) { return a + b; }, 0) / lat.length : 0,
      tokens: tokens,
      expected: expected,
      matched: matched,
      cleanDocs: cleanDocs,
      cleanWithFindings: cleanWithFindings
    };
  }

  function downloadCSV(filename, rows) {
    if (!rows || !rows.length) return;
    var headers = Object.keys(rows[0]);
    function q(v) {
      return '"' + String(v === undefined || v === null ? "" : v).replace(/"/g, '""') + '"';
    }
    var csv = headers.map(q).join(",") + "\n" + rows.map(function (r) {
      return headers.map(function (h) { return q(r[h]); }).join(",");
    }).join("\n");
    var blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function exportAIReview() {
    var r = State.aiEvalResults;
    if (!r) { toast("请先运行 AI 语义评测"); return; }
    var rows = [];
    r.items.forEach(function (x) {
      (x.findings || []).forEach(function (f) {
        rows.push({
          "审核编号": x.item.id + "-" + f.id,
          "病例": x.item.baseCaseId,
          "文书类型": docLabel(x.item.docType),
          "严重级别": severityMeta(f.severity).label,
          "类别": f.category || "",
          "AI建议": f.message || "",
          "修改建议": f.suggestion || "",
          "依据": f.evidence_id || f.fact_ref || "",
          "引用原文": f.quote || "",
          "是否正确(是/否/不确定)": "",
          "引用是否支持(是/部分/否)": "",
          "是否采纳(是/否)": "",
          "备注": ""
        });
      });
    });
    if (!rows.length) { toast("没有可导出的 AI 建议"); return; }
    downloadCSV("AI语义质控护士审核表_" + new Date().toISOString().slice(0, 10) + ".csv", rows);
    toast("护士审核表已导出：" + rows.length + " 条");
  }

  function parseCSV(text) {
    var rows = [], row = [], cur = "", inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQ = true;
      } else if (ch === ",") {
        row.push(cur); cur = "";
      } else if (ch === "\n") {
        row.push(cur); rows.push(row); row = []; cur = "";
      } else if (ch !== "\r") {
        cur += ch;
      }
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function summarizeReview(reviews) {
    var correct = 0, incorrect = 0, uncertain = 0;
    var supportYes = 0, supportPartial = 0, supportNo = 0;
    var adoptYes = 0, adoptNo = 0;
    reviews.forEach(function (r) {
      if (r.correct === "是") correct++;
      else if (r.correct === "否") incorrect++;
      else if (r.correct === "不确定") uncertain++;
      if (r.support === "是") supportYes++;
      else if (r.support === "部分") supportPartial++;
      else if (r.support === "否") supportNo++;
      if (r.adopt === "是") adoptYes++;
      else if (r.adopt === "否") adoptNo++;
    });
    var precision = (correct + incorrect) ? correct / (correct + incorrect) : 0;
    var supportDenom = supportYes + supportPartial + supportNo;
    var supportRate = supportDenom ? supportYes / supportDenom : 0;
    var adoptDenom = adoptYes + adoptNo;
    var adoptRate = adoptDenom ? adoptYes / adoptDenom : 0;
    return {
      rows: reviews,
      metrics: {
        reviewed: reviews.length,
        correct: correct, incorrect: incorrect, uncertain: uncertain,
        precision: precision,
        supportYes: supportYes, supportPartial: supportPartial, supportNo: supportNo,
        supportRate: supportRate,
        adoptYes: adoptYes, adoptNo: adoptNo, adoptRate: adoptRate
      }
    };
  }

  function importAIReview(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var rows = parseCSV(String(reader.result));
        if (!rows.length) throw new Error("空文件");
        var headers = rows[0].map(function (h) { return String(h).replace(/^﻿/, "").trim(); });
        var iCorrect = -1, iSupport = -1, iAdopt = -1, iSeverity = -1, iComment = -1;
        headers.forEach(function (h, i) {
          if (h.indexOf("是否正确") >= 0) iCorrect = i;
          if (h.indexOf("引用是否支持") >= 0) iSupport = i;
          if (h.indexOf("是否采纳") >= 0) iAdopt = i;
          if (h.indexOf("严重级别") >= 0) iSeverity = i;
          if (h.indexOf("备注") >= 0) iComment = i;
        });
        if (iCorrect < 0) throw new Error("缺少“是否正确”列");

        var reviews = [];
        for (var i = 1; i < rows.length; i++) {
          var row = rows[i];
          if (!row || !row.length) continue;
          var correct = (row[iCorrect] || "").trim();
          var support = iSupport >= 0 ? (row[iSupport] || "").trim() : "";
          var adopt = iAdopt >= 0 ? (row[iAdopt] || "").trim() : "";
          if (!correct && !support && !adopt) continue;
          reviews.push({
            severity: iSeverity >= 0 ? (row[iSeverity] || "").trim() : "",
            correct: correct,
            support: support,
            adopt: adopt,
            comment: iComment >= 0 ? (row[iComment] || "").trim() : ""
          });
        }
        if (!reviews.length) throw new Error("还没有填写任何审核结果");
        State.aiReviewResults = summarizeReview(reviews);
        render();
        toast("已导入护士审核结果：" + reviews.length + " 条");
      } catch (e) {
        toast("导入失败：" + e.message);
      }
    };
    reader.onerror = function () { toast("读取审核文件失败"); };
    reader.readAsText(file, "utf-8");
  }

  /* ---------- 项目说明 ---------- */
  function renderAbout() {
    var ruleRows = Object.keys(QC.RULES).map(function (id) {
      var r = QC.RULES[id];
      return '<tr><td class="mono">' + esc(id) + '</td><td>' + esc(r.title) + '</td><td>' + esc(r.category) + '</td>' +
        '<td><span class="sev ' + severityMeta(r.severity).cls + '">' + severityMeta(r.severity).label + '</span></td><td class="small">' + esc(r.source) + '</td></tr>';
    }).join("");

    return '<div class="page-head"><div><div class="eyebrow">设置</div><h1>AI、数据与项目说明</h1>' +
      '<p class="lead">管理 AI 状态、导出/导入本地数据，查看项目边界、规则库与已知局限。</p></div>' +
      '<div class="head-actions"><button type="button" class="btn btn-secondary" data-action="ai-settings">' + icon("sparkles") + ' AI 设置</button>' +
      '<span class="badge badge-neutral">' + esc(DATA.meta.version) + '</span></div></div>' +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">为什么做</div><h2>目标与定位</h2></div></div>' +
      '<p>帮助护理人员减少文书遗漏、时限延误和前后矛盾；同时让使用者理解医疗 AI 产品如何定义边界、如何评测、如何解释。</p>' +
      '<ul class="check-list">' +
      '<li>' + icon("check", 16) + ' 规则优先：确定性错误用规则查，语义问题再交给模型。</li>' +
      '<li>' + icon("check", 16) + ' 证据可追溯：每条建议有规则编号和依据出处。</li>' +
      '<li>' + icon("check", 16) + ' 评测可复现：内置评测集与固定口径，可一键重跑。</li>' +
      '<li>' + icon("check", 16) + ' 边界明确：不诊断、不开处方、不给剂量、不替代护士。</li>' +
      '</ul></section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">红线</div><h2>六条安全边界</h2></div>' +
      '<span class="badge badge-danger">硬约束</span></div>' +
      '<ul class="boundary-list">' + DATA.boundaries.map(function (b) { return '<li>' + icon("shield", 15) + '<span>' + esc(b) + '</span></li>'; }).join("") + '</ul></section>' +
      '</div>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">数据管理</div><h2>导出 / 导入本地数据</h2></div>' +
      '<span class="badge badge-neutral">迁移用</span></div>' +
      '<p>导出浏览器里的模拟文书编辑、质控状态、主题、时钟和 AI 开关；不包含 API Key、代码或真实患者数据。换电脑、换 agent、换浏览器时用它带走编辑。</p>' +
      '<div class="head-actions">' +
      '<button type="button" class="btn btn-secondary" data-action="export-data">' + icon("download") + ' 导出 JSON</button>' +
      '<button type="button" class="btn btn-secondary" data-action="import-data">' + icon("plus") + ' 导入 JSON</button>' +
      '<button type="button" class="btn btn-danger" data-action="reset-data">' + icon("refresh") + ' 重置演示数据</button>' +
      '</div>' +
      '<input type="file" id="import-file" accept=".json,application/json" hidden>' +
      '<p class="muted small">导入会覆盖当前浏览器里的本地编辑；导入后页面会自动刷新状态。导出文件只含模拟数据。</p></section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">工作方式</div><h2>从病例事实到人工确认</h2></div></div>' +
      '<div class="flow">' +
      flowStep("01", "模拟病例", "结构化生命体征、医嘱、评估与事件时间线。") +
      flowStep("02", "规则质控", "完整性、时限、一致性、逻辑、规范、指南要点、安全边界。") +
      flowStep("03", "知识检索", "按病种与文书任务检索带出处的心衰/PCI 护理要点。") +
      flowStep("04", "生成与核验", "草稿逐条绑定病例事实或知识引用；护士确认后才写入。") +
      '</div></section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">规则库</div><h2>' + Object.keys(QC.RULES).length + ' 条规则</h2></div>' +
      '<span class="muted small">可在工作台实时触发</span></div>' +
      '<details class="table-details" open><summary>展开规则清单</summary><div class="table-wrap"><table class="table">' +
      '<thead><tr><th>编号</th><th>规则</th><th>类别</th><th>级别</th><th>依据</th></tr></thead><tbody>' + ruleRows + '</tbody></table></div></details></section>' +
      '<div class="grid grid-2">' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">数据</div><h2>数据与版权说明</h2></div></div>' +
      '<p>' + esc(DATA.meta.dataPolicy) + '</p>' +
      '<p class="muted small">知识库为学习用改写摘要，引用请以正式出版物为准；不随项目分发受版权保护的全文。</p>' +
      '<div class="subhead">参考来源</div><ul class="source-list">' + DATA.sources.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("") + '</ul></section>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">版本</div><h2>当前局限</h2></div></div>' +
      '<ul class="plain-list">' +
      '<li>默认可纯前端运行；AI 增强模式需要本地 Node 代理和 DeepSeek Key。</li>' +
      '<li>AI 目前只做护理记录生成，语义质控尚未实现。</li>' +
      '<li>知识库为精选摘要，未覆盖全部指南与机构规范。</li>' +
      '<li>时限默认值 8 小时仅为示例，实际以本院制度为准。</li>' +
      '<li>评测集为小样本，指标只用于演示方法，不是临床性能结论。</li>' +
      '<li>不接收真实患者数据；请勿上传任何真实病历。</li>' +
      '</ul>' +
      '</section></div>';
  }

  function flowStep(n, title, text) {
    return '<div class="flow-step"><span class="flow-num">' + n + '</span><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
  }

  /* ---------- 护理诊断页 ---------- */
  function dxTypeLabel(type) {
    return { actual: "现存", risk: "危险", potential: "潜在并发症" }[type] || "建议";
  }

  /* 诊断 page 以纯数字存储（如 "144"），展示时统一补一次 "p."，避免 p.p. 双前缀。 */
  function dxPageLabel(d) {
    var p = d && d.page ? String(d.page) : "";
    if (!p) return "页码待补";
    return /^p\./i.test(p) ? p : "p." + p;
  }

  function dxTypeClass(type) {
    return type === "risk" ? "dx-type-risk" : type === "potential" ? "dx-type-potential" : "dx-type-actual";
  }

  function dxSourceLine(d) {
    return '<div class="dx-src" data-dx-source><span class="dx-src-label">依据</span>' +
      esc(d.source) + ' · ' + esc(dxPageLabel(d)) + '</div>';
  }

  function renderDiagnosis() {
    var c = caseById(State.caseId);
    State.caseId = c.id;
    var catalog = dxCatalog();
    var byId = {};
    catalog.forEach(function (d) { byId[d.id] = d; });

    var selectedIds = readDxSelection(c.id);
    var suggestions = window.DiagnosisEngine ? window.DiagnosisEngine.suggest(dxCaseWithDocs(c)) : [];
    var smDx = stateMachineInference(c);

    var a = c.assessments || {};
    var v = (c.vitals && c.vitals.latest) || null;
    var k = c.labs && c.labs.potassium;
    var io = c.io24 || c.io;
    var nyhaText = a.nyha && a.nyha !== "—" ? "NYHA " + a.nyha : "";
    var balanceText = "";
    if (io && io.intake !== undefined && io.output !== undefined) {
      var bal = Number(io.intake) - Number(io.output);
      if (isFinite(bal)) balanceText = "出入量 " + (bal > 0 ? "+" : "") + bal + " ml";
    }

    var caseOptions = DATA.cases.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === c.id ? " selected" : "") + '>' +
        esc(x.id + " · " + x.name) + '</option>';
    }).join("");

    var cardSub = suggestions.length
      ? "共 " + suggestions.length + " 条 · 已选 " + selectedIds.length + " 条"
      : "暂无建议";

    var suggestList = suggestions.length
      ? suggestions.map(function (s) {
        var d = byId[s.id];
        if (!d) return "";
        var checked = selectedIds.indexOf(d.id) >= 0;
        return '<article class="dx-suggest' + (checked ? " selected" : "") + '" data-dx-card="' + esc(d.id) + '">' +
          '<label class="dx-check">' +
          '<input type="checkbox" data-dx-toggle="' + esc(d.id) + '"' + (checked ? " checked" : "") + ' aria-label="选择诊断 ' + esc(d.label) + '">' +
          '<span class="dx-check-mark" aria-hidden="true">' + (checked ? "✓" : "") + '</span>' +
          '</label>' +
          '<div class="dx-suggest-main">' +
          '<div class="dx-suggest-top">' +
          '<h3>' + esc(d.label) + '</h3>' +
          '<span class="chip-t ' + dxTypeClass(d.type) + '">' + esc(dxTypeLabel(d.type)) + '</span>' +
          '<span class="badge-src">教材 ' + esc(dxPageLabel(d)) + '</span>' +
          '</div>' +
          '<p class="dx-en muted small">' + esc(d.nanda_en || "教材命名（非 NANDA 标准标签）") + '</p>' +
          '<p class="dx-related">' + esc(d.related) + '</p>' +
          '<p class="dx-reason"><span class="dx-reason-label">触发原因</span>' + esc(s.reason) + '</p>' +
          dxSourceLine(d) +
          '</div></article>';
      }).join("")
      : '<div class="dx-empty"><strong>当前状态未触发建议诊断，可手动从知识库补充</strong>' +
        '<p>本批不提供手动新增入口；请先在病例与评估中完善状态数据。</p></div>';

    var chosenList = selectedIds.length
      ? selectedIds.map(function (id) {
        var d = byId[id];
        if (!d) return "";
        return '<article class="dx-chosen" data-dx-chosen="' + esc(d.id) + '">' +
          '<div class="dx-chosen-head"><h3>' + esc(d.label) + '</h3>' +
          '<button type="button" class="btn btn-sm btn-ghost" data-action="dx-unselect" data-dx-id="' + esc(d.id) + '">取消勾选</button></div>' +
          '<p class="dx-related"><span class="dx-related-label">相关因素</span>' + esc(d.related) + '</p>' +
          '<div class="dx-goal"><span class="dx-goal-label">示例目标</span><p>' + esc(d.goal) + '</p></div>' +
          dxSourceLine(d) +
          '</article>';
      }).join("")
      : '<div class="dx-empty"><strong>尚未选择诊断</strong>' +
        '<p>勾选左侧建议后，此处显示诊断相关因素、示例目标与教材依据。</p></div>';

    var retired = window.NANDA_RETIRED;
    var retiredText = retired
      ? '「' + retired.label + '（' + retired.code + '）」' + retired.note + '，不再作为建议标签，仅在此说明。'
      : '已退役标签不再作为建议。';

    return '<div class="page-head dx-head">' +
      '<div><div class="eyebrow">护理程序 · 第二步</div><h1>护理诊断</h1>' +
      '<p class="lead">建议由当前病例状态推导，逐条核对后勾选；系统不自动确认诊断，所有选择均可撤销。</p></div>' +
      '<div class="head-actions">' +
      '<label class="select-inline"><span class="sr-only">选择病例</span><select class="input select" data-dx-case>' + caseOptions + '</select></label>' +
      '<button type="button" class="btn btn-secondary" data-action="go-cases">' + icon("folder") + ' 病例与评估</button>' +
      '</div></div>' +

      '<section class="overview-patient dx-patient">' +
      '<div class="avatar" aria-hidden="true">' + esc(c.name.slice(0, 1)) + '</div>' +
      '<div class="op-main"><div class="op-name">' + esc(c.name) + ' · ' + c.age + ' 岁 · ' + esc(c.sex) + '</div>' +
      '<div class="op-meta">' + esc(c.id) + ' · 住院号 ' + esc(c.mrn || c.id) + (c.bed ? ' · ' + esc(c.bed) + ' 床' : '') +
      ' · ' + esc(c.department) + ' · 入院 ' + esc(fmtFullDT(c.admission)) + '</div></div>' +
      '<div class="op-tags">' +
      '<span class="tag">' + esc(c.diagnosis) + '</span>' +
      (nyhaText ? '<span class="tag">' + esc(nyhaText) + '</span>' : '') +
      (v && v.spo2 !== undefined ? '<span class="tag' + (Number(v.spo2) < 95 ? " bad" : "") + '">SpO₂ ' + esc(v.spo2) + '%</span>' : '') +
      (k && k.value !== undefined ? '<span class="tag' + (k.flag === "low" || k.flag === "high" ? " warn" : "") + '">血钾 ' + esc(k.value) + ' mmol/L</span>' : '') +
      (balanceText ? '<span class="tag' + (balanceText.indexOf("+") >= 0 ? " warn" : "") + '">' + esc(balanceText) + '</span>' : '') +
      '</div></section>' +

      (smDx
        ? '<section class="state-banner" data-dx-state>' +
          '<div class="state-banner-head"><span class="state-banner-kicker">当前状态 · 只读推断</span>' +
          '<a class="state-banner-link" href="#/dashboard">查看总览时间轴</a></div>' +
          stateNowHTML(smDx) +
          '<p class="state-banner-note">状态推断只用于说明病程阶段，不改变下方建议诊断；建议仍由现有诊断规则引擎生成，需护士逐条核对。</p>' +
          '</section>'
        : '') +

      '<div class="dx-grid">' +
      '<section class="card dx-panel">' +
      '<div class="card-head"><div><div class="eyebrow">左栏</div><h2>建议诊断</h2></div>' +
      '<span class="badge badge-neutral">' + esc(cardSub) + '</span></div>' +
      '<p class="dx-panel-note">建议由状态推导，需护士确认；默认全部不勾选。</p>' +
      '<div class="dx-suggest-list">' + suggestList + '</div>' +
      '</section>' +

      '<section class="card dx-panel">' +
      '<div class="card-head"><div><div class="eyebrow">右栏</div><h2>已选诊断与目标</h2></div>' +
      '<button type="button" class="btn btn-sm btn-secondary" data-action="dx-clear"' + (selectedIds.length ? "" : " disabled") + '>清空已选</button></div>' +
      '<p class="dx-panel-note">已选内容保存在本机，切换病例互不影响。</p>' +
      '<div class="dx-chosen-list">' + chosenList + '</div>' +
      '</section></div>' +

      '<section class="dx-notes">' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>建议由状态推导，需护士确认。</strong>' +
      '列表只提示可能需要关注的护理诊断；是否成立、优先顺序与目标设定由护士结合整体评估判断。</div></div>' +
      '<div class="callout">' + icon("book", 17) + '<div><strong>NANDA-I 2024–2026 对照说明。</strong>' +
      '对照为标签级参考，教材用语与 NANDA 标签可能不同；' + esc(retiredText) + '</div></div>' +
      '<div class="callout callout-warn">' + icon("shield", 17) + '<div><strong>不构成诊断或处方。</strong>' +
      '本页不输出医疗诊断、鉴别诊断、药物剂量或治疗方案，不替代护士判断。</div></div>' +
      '<p class="dx-foot">教材来源：《内科护理学》第 7 版（人民卫生出版社，2022）。related 为教材原文；goal 为示例目标，非教材原文。</p>' +
      '</section>';
  }

  /* ---------- 护理计划页 ---------- */
  function measureTypeLabel(type) {
    return { observe: "观察", intervene: "措施", educate: "宣教" }[type] || "措施";
  }

  function measureTypeClass(type) {
    return type === "observe" ? "plan-type-observe" : type === "educate" ? "plan-type-educate" : "plan-type-intervene";
  }

  function planProgressHTML(done, total, label) {
    var pct = total ? Math.round((done / total) * 100) : 0;
    return '<div class="plan-progress-wrap">' +
      '<div class="plan-progress" role="progressbar" aria-label="' + esc(label || "措施完成度") +
      '" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '">' +
      '<span class="plan-progress-fill" style="width:' + pct + '%"></span></div>' +
      '<span class="plan-progress-num">' + done + '/' + total + ' · ' + pct + '%</span></div>';
  }

  function renderPlan() {
    var c = caseById(State.caseId);
    State.caseId = c.id;
    var catalog = dxCatalog();
    var byId = {};
    catalog.forEach(function (d) { byId[d.id] = d; });

    var selectedIds = readDxSelection(c.id);
    var doneIds = readPlanSelection(c.id);
    var stats = planStats(c.id);
    var a = c.assessments || {};
    var v = (c.vitals && c.vitals.latest) || null;
    var nyhaText = a.nyha && a.nyha !== "—" ? "NYHA " + a.nyha : "";

    var caseOptions = DATA.cases.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === c.id ? " selected" : "") + '>' +
        esc(x.id + " · " + x.name) + '</option>';
    }).join("");

    var dxList = selectedIds.map(function (id) { return byId[id]; }).filter(Boolean);

    var leftItems = dxList.map(function (d) {
      var own = measuresForDx(d.id);
      var doneOwn = own.filter(function (m) { return doneIds.indexOf(m.id) >= 0; }).length;
      return '<article class="plan-dx-item" data-plan-dx="' + esc(d.id) + '">' +
        '<div class="plan-dx-head"><h3>' + esc(d.label) + '</h3><span class="badge-src">' + esc(d.id) + '</span></div>' +
        '<p class="plan-dx-meta">教材 ' + esc(dxPageLabel(d)) + ' · 措施 ' + own.length + ' 条</p>' +
        planProgressHTML(doneOwn, own.length, d.label + "措施完成度") +
        '</article>';
    }).join("");

    var groups = dxList.map(function (d) {
      var own = measuresForDx(d.id);
      var doneOwn = own.filter(function (m) { return doneIds.indexOf(m.id) >= 0; }).length;
      var items = own.map(function (m) {
        var checked = doneIds.indexOf(m.id) >= 0;
        return '<li class="plan-measure' + (checked ? " done" : "") + '" data-plan-measure="' + esc(m.id) + '">' +
          '<label class="plan-check" title="标记已执行">' +
          '<input type="checkbox" data-plan-toggle="' + esc(m.id) + '"' + (checked ? " checked" : "") +
          ' aria-label="标记已执行：' + esc(m.text) + '">' +
          '<span class="plan-check-mark" aria-hidden="true">' + (checked ? "✓" : "") + '</span>' +
          '</label>' +
          '<div class="plan-measure-main">' +
          '<div class="plan-measure-top"><span class="chip-t ' + measureTypeClass(m.type) + '">' + measureTypeLabel(m.type) + '</span>' +
          '<p class="plan-measure-text">' + esc(m.text) + '</p></div>' +
          '<div class="plan-measure-src"><span class="plan-src-label">依据</span>' + esc(m.source) + ' · ' + esc(m.page) + '</div>' +
          '</div></li>';
      }).join("");
      return '<section class="plan-group" data-plan-group="' + esc(d.id) + '">' +
        '<div class="plan-group-head">' +
        '<div class="plan-group-title"><h3>' + esc(d.label) + '</h3>' +
        '<span class="badge-src">' + esc(d.id) + ' · 教材 ' + esc(dxPageLabel(d)) + '</span></div>' +
        '<div class="plan-group-actions">' +
        (doneOwn ? '<button type="button" class="btn btn-sm btn-primary" data-action="plan-generate-record" data-dx-id="' + esc(d.id) + '">' + icon("clipboard", 14) + ' 生成执行记录</button>' : '') +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="plan-check-all" data-dx-id="' + esc(d.id) + '">全部勾选本诊断</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="plan-clear-dx" data-dx-id="' + esc(d.id) + '"' +
        (doneOwn ? "" : " disabled") + '>清空本诊断</button>' +
        '</div></div>' +
        '<ul class="plan-measure-list">' + items + '</ul></section>';
    }).join("");

    var goals = dxList.map(function (d) {
      var own = measuresForDx(d.id);
      var doneOwn = own.filter(function (m) { return doneIds.indexOf(m.id) >= 0; }).length;
      var goalText = String(d.goal || "").replace(/^【示例目标·模拟】/, "");
      return '<article class="plan-goal-item" data-plan-goal="' + esc(d.id) + '">' +
        '<div class="plan-goal-head"><h3>' + esc(d.label) + '</h3><span class="badge-src">' + esc(d.id) + '</span></div>' +
        '<div class="dx-goal"><span class="dx-goal-label">示例目标·模拟</span><p>' + esc(goalText) + '</p></div>' +
        '<p class="plan-goal-meta">措施完成 <b>' + doneOwn + ' / ' + own.length + '</b> · 目标评价：' + (own.length && doneOwn === own.length ? '措施已完成，待护士评价' : '进行中，待评价') + '</p>' +
        planProgressHTML(doneOwn, own.length, d.label + "措施完成度") +
        '</article>';
    }).join("");

    var pctAll = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

    var emptyLeft = '<div class="dx-empty plan-empty"><strong>尚未选择护理诊断</strong>' +
      '<p>先到护理诊断页勾选诊断，再回来制定措施计划。</p>' +
      '<a class="btn btn-primary plan-empty-btn" href="#/diagnosis">去护理诊断页</a></div>';

    var middleBody = groups || '<div class="dx-empty plan-empty"><strong>暂无措施清单</strong>' +
      '<p>选择护理诊断后，此处按诊断分组显示观察、措施与宣教条目。</p></div>';

    var goalsBody = goals || '<div class="dx-empty plan-empty"><strong>暂无目标与进度</strong>' +
      '<p>选择护理诊断后，此处显示示例目标与措施完成度。</p></div>';

    var printRows = dxList.map(function (d) {
      var own = measuresForDx(d.id);
      return own.map(function (m, i) {
        var checked = doneIds.indexOf(m.id) >= 0;
        return '<tr>' +
          (i === 0 ? '<td class="print-dx-cell" rowspan="' + own.length + '"><strong>' + esc(d.label) + '</strong>' +
            '<span class="print-dx-id">' + esc(d.id) + ' · ' + esc(dxPageLabel(d)) + '</span></td>' : '') +
          '<td><span class="print-type">' + measureTypeLabel(m.type) + '</span>' + esc(m.text) + '</td>' +
          '<td>' + esc(m.source) + ' · ' + esc(m.page) + '</td>' +
          '<td class="print-exec">' + (checked ? "☑ 已执行" : "☐ 未执行") + '</td>' +
          '</tr>';
      }).join("");
    }).join("");

    var printTable = '<table class="plan-print-table">' +
      '<caption>护理计划单 · 模拟数据 · 非临床使用</caption>' +
      '<thead><tr><th>诊断</th><th>措施</th><th>依据</th><th>执行</th></tr></thead>' +
      '<tbody>' + (printRows || '<tr><td colspan="4">尚未选择护理诊断，暂无可打印的措施。</td></tr>') + '</tbody></table>';

    return '<div class="page-head plan-head">' +
      '<div><div class="eyebrow">护理程序 · 第三步</div><h1>护理计划</h1>' +
      '<p class="lead">从已确认的护理诊断出发，逐条勾选已执行措施；勾选状态保存在本机，可按 A4 打印计划。</p></div>' +
      '<div class="head-actions">' +
      '<label class="select-inline"><span class="sr-only">选择病例</span><select class="input select" data-plan-case>' + caseOptions + '</select></label>' +
      '<a class="btn btn-secondary" href="#/diagnosis">' + icon("clipboard") + ' 护理诊断</a>' +
      '</div></div>' +

      '<section class="overview-patient plan-patient">' +
      '<div class="avatar" aria-hidden="true">' + esc(c.name.slice(0, 1)) + '</div>' +
      '<div class="op-main"><div class="op-name">' + esc(c.name) + ' · ' + c.age + ' 岁 · ' + esc(c.sex) + '</div>' +
      '<div class="op-meta">' + esc(c.id) + ' · 住院号 ' + esc(c.mrn || c.id) + (c.bed ? ' · ' + esc(c.bed) + ' 床' : '') +
      ' · ' + esc(c.department) + ' · 入院 ' + esc(fmtFullDT(c.admission)) + '</div></div>' +
      '<div class="op-tags">' +
      '<span class="tag">' + esc(c.diagnosis) + '</span>' +
      (nyhaText ? '<span class="tag">' + esc(nyhaText) + '</span>' : '') +
      (v && v.spo2 !== undefined ? '<span class="tag' + (Number(v.spo2) < 95 ? " bad" : "") + '">SpO₂ ' + esc(v.spo2) + '%</span>' : '') +
      '<span class="tag">已选诊断 ' + stats.selected + '</span>' +
      '</div></section>' +

      '<div class="plan-toolbar">' +
      '<div class="plan-toolbar-meta">' +
      '<span class="badge badge-neutral">措施完成 ' + stats.completed + ' / ' + stats.total + '</span>' +
      '<span class="plan-toolbar-note">勾选表示已执行，仅存本机；可随时撤销。</span></div>' +
      '<div class="head-actions">' +
      '<button type="button" class="btn btn-primary" data-action="plan-print">' + icon("download") + ' 打印计划</button>' +
      '</div></div>' +

      '<div class="plan-layout">' +
      '<aside class="card plan-col plan-selected">' +
      '<div class="card-head"><div><div class="eyebrow">左栏</div><h2>已选诊断</h2></div>' +
      '<span class="badge badge-neutral">' + stats.selected + ' 条</span></div>' +
      '<p class="plan-col-note">来自护理诊断页的已勾选诊断，切换病例互不影响。</p>' +
      '<div class="plan-dx-list">' + (leftItems || emptyLeft) + '</div>' +
      '</aside>' +

      '<section class="card plan-col plan-measures">' +
      '<div class="card-head"><div><div class="eyebrow">中栏</div><h2>措施清单</h2></div>' +
      '<span class="badge badge-neutral">观察 → 措施 → 宣教</span></div>' +
      '<p class="plan-col-note">每条措施附教材来源与页码；勾选由护士完成，系统不自动勾选。</p>' +
      '<div class="plan-group-list">' + middleBody + '</div>' +
      '</section>' +

      '<aside class="card plan-col plan-goals">' +
      '<div class="card-head"><div><div class="eyebrow">右栏</div><h2>目标与进度</h2></div>' +
      '<span class="badge badge-neutral">' + pctAll + '%</span></div>' +
      '<div class="plan-total">' +
      '<div class="plan-total-top"><span>总进度</span><b>' + stats.completed + ' / ' + stats.total + '</b></div>' +
      '<div class="plan-progress plan-progress-lg" role="progressbar" aria-label="计划总进度" aria-valuemin="0" aria-valuemax="' + stats.total + '" aria-valuenow="' + stats.completed + '">' +
      '<span class="plan-progress-fill" style="width:' + pctAll + '%"></span></div>' +
      '<p class="plan-total-note">已勾措施 / 已选诊断全部措施</p>' +
      '</div>' +
      '<div class="plan-goal-list">' + goalsBody + '</div>' +
      '</aside></div>' +

      '<div class="plan-print-block">' +
      '<section class="overview-patient plan-patient plan-patient-print">' +
      '<div class="op-main"><div class="op-name">' + esc(c.name) + ' · ' + c.age + ' 岁 · ' + esc(c.sex) + '</div>' +
      '<div class="op-meta">' + esc(c.id) + ' · 住院号 ' + esc(c.mrn || c.id) + (c.bed ? ' · ' + esc(c.bed) + ' 床' : '') +
      ' · ' + esc(c.department) + ' · 入院 ' + esc(fmtFullDT(c.admission)) + '</div></div>' +
      '<div class="op-tags"><span class="tag">' + esc(c.diagnosis) + '</span>' +
      '<span class="tag">计划时间 ' + esc(fmtFullDT(State.clock)) + '</span></div></section>' +
      printTable +
      '</div>' +
      planExecLogHTML(c.id) +
      '<p class="plan-foot">教材来源：《内科护理学》第 7 版（人民卫生出版社，2022）。措施为教材转述，执行与勾选需护士核对；不构成诊断、处方或剂量建议。</p>';
  }

  /* ---------- 渲染入口 ---------- */
  function render() {
    State.route = parseRoute();
    var r = State.route;
    if (r.page === "about") r.page = "settings";
    var html = "";
    var title = "总览";

    /* #/cases 保留兼容：病例与评估已并入总览，不再单独出页，路由不 404。 */
    if (r.page === "cases") { html = renderDashboard(); title = "总览 · 患者与评估"; }
    else if (r.page === "diagnosis") { html = renderDiagnosis(); title = "护理诊断"; }
    else if (r.page === "plan") { html = renderPlan(); title = "护理计划"; }
    else if (r.page === "workspace") { html = renderWorkspace(); title = "实施记录"; }
    else if (r.page === "intake") { html = renderIntake(); title = "自主质控"; }
    else if (r.page === "quality" || r.page === "evaluation") { html = renderEvaluationHub(r.page); title = "评价 · 质量分析"; }
    else if (r.page === "knowledge") { html = renderKnowledge(); title = "知识库"; }
    else if (r.page === "settings") { html = renderAbout(); title = "设置"; }
    else { html = renderDashboard(); title = "总览 · 患者与评估"; }

    var view = $("#view");
    if (view) view.innerHTML = html;

    var pageTitle = $("#page-title");
    if (pageTitle) pageTitle.textContent = title;

    /* #/evaluation 是「评价分析」合并页的评测页签：导航高亮仍落在评价分析。 */
    var navPage = r.page === "cases" ? "dashboard" : (r.page === "evaluation" ? "quality" : r.page);
    $$("[data-nav]").forEach(function (el) {
      var active = el.getAttribute("data-nav") === navPage;
      el.classList.toggle("active", active);
      if (active) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
    });

    if (isStaticDemo()) decorateStaticControls();

    document.title = title + " · 护序 · 心内科护理程序智能工作台";

    var key = routeKey(r);
    if (key !== State.lastRouteKey) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      State.lastRouteKey = key;
      document.body.classList.remove("nav-open");
    }
  }

  /* ---------- 交互 ---------- */
  function runLiveQC() {
    var c = caseById(State.caseId);
    var doc = getDoc(State.caseId, State.docType);
    var qcCase = applyScaleScores(c, doc);
    var findings = buildLayeredFindings(qcCase, State.docType, doc);
    State.lastQC = findings;
    var panel = $("#qc-panel");
    if (panel) panel.innerHTML = qcPanelHTML(qcCase, State.docType, doc, findings);
    var saveEl = $("#save-state");
    if (saveEl) saveEl.textContent = "已自动保存草稿";
    saveDocs();
  }

  function updateField(el) {
    var key = el.getAttribute("data-field");
    if (!key) return;
    var c = caseById(State.caseId);
    var doc = getDoc(State.caseId, State.docType);
    doc.fields[key] = el.value;
    if (doc.status === "submitted") doc.status = "draft";
    State.aiFindings = [];
    State.aiFindingsKey = null;
    State.aiUncertainties = [];
    State.aiBlocked = [];
    var saveEl = $("#save-state");
    if (saveEl) saveEl.textContent = "有未保存的修改…";
    clearTimeout(qcTimer);
    qcTimer = setTimeout(runLiveQC, 260);
  }

  function updateScaleAnswer(el) {
    if (!window.Scales) return;
    var toolId = el.getAttribute("data-scale-tool");
    var itemKey = el.getAttribute("data-scale-item");
    if (!toolId || !itemKey) return;
    var doc = getDoc(State.caseId, "admission");
    doc.fields.scaleAnswers = doc.fields.scaleAnswers || {};
    var answers = doc.fields.scaleAnswers[toolId] || {};
    if (el.value === "") delete answers[itemKey];
    else answers[itemKey] = el.value;
    doc.fields.scaleAnswers[toolId] = answers;
    var result = window.Scales.score(toolId, answers);
    var field = window.Scales.fieldFor(toolId);
    if (field) doc.fields[field] = window.Scales.resultText(result);
    doc.fields.scaleCompletedAt = doc.fields.scaleCompletedAt || {};
    if (result.complete) doc.fields.scaleCompletedAt[toolId] = State.clock;
    else delete doc.fields.scaleCompletedAt[toolId];
    var completedAt = doc.fields.scaleCompletedAt[toolId];
    /* 量表是评估单内部数据；不把已提交评估重新变成“完成入院护理评估”待办。 */
    var status = document.querySelector('[data-scale-status="' + toolId + '"]');
    if (status) status.innerHTML = scaleResultHTML(result, completedAt);
    var notice = document.querySelector('[data-scale-notice-wrap]');
    if (notice) notice.innerHTML = scaleNoticeHTML(doc);
    State.aiFindings = [];
    State.aiFindingsKey = null;
    State.aiUncertainties = [];
    State.aiBlocked = [];
    var saveEl = $("#save-state");
    if (saveEl) saveEl.textContent = "有未保存的修改…";
    clearTimeout(qcTimer);
    qcTimer = setTimeout(runLiveQC, 260);
  }

  function updateKB() {
    var box = $("#kb-tab-body");
    if (box) box.innerHTML = kbTabBodyHTML(kbActiveTab());
  }

  function updateCaseGrid() {
    var list = filterCases();
    var grid = $("#case-grid");
    if (grid) grid.innerHTML = list.length ? list.map(caseCard).join("") : emptyState("没有匹配的病例", "试试更换关键词或筛选条件。");
    var count = $("#case-count");
    if (count) count.textContent = list.length + " 个病例";
  }

  function openModal(html) {
    var root = $("#modal-root");
    if (!root) return;
    root.innerHTML = '<div class="modal-overlay" data-action="modal-close">' +
      '<div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.classList.add("modal-open");
    var focusable = root.querySelector("button, [href], input, select, textarea");
    if (focusable) focusable.focus();
  }

  function closeModal() {
    if (State.aiBusy && State.aiAbort) {
      State.aiBusy = false;
      try { State.aiAbort.abort(); } catch (e) { /* ignore */ }
      State.aiAbort = null;
    }
    var root = $("#modal-root");
    if (root) root.innerHTML = "";
    document.body.classList.remove("modal-open");
    State.pendingDraft = null;
    correctionCtx = null;
    planExecCtx = null;
  }

  /* ---------- 静态演示探测与 AI 降级 ---------- */
  function isStaticDemo() {
    return window.DEMO_STATIC === true;
  }

  function setStaticDemo(on) {
    window.DEMO_STATIC = !!on;
    if (on) {
      State.ai = { available: false, configured: false, mock: false, provider: "", model: "", checked: true };
      var banner = $("#static-banner");
      if (banner && banner.getAttribute("data-dismissed") !== "1") banner.hidden = false;
    }
    updateAIBadge();
    decorateStaticControls();
  }

  /* 每次渲染后重新标记（按钮随路由重建），保证置灰与 tooltip 不丢。 */
  function decorateStaticControls() {
    if (!isStaticDemo()) return;
    $$("[data-action]").forEach(function (el) {
      var action = el.getAttribute("data-action");
      if (!STATIC_AI_ACTIONS[action]) return;
      el.classList.add("is-static-disabled");
      el.setAttribute("aria-disabled", "true");
      el.title = STATIC_AI_TIP;
    });
  }

  function dismissStaticBanner() {
    var banner = $("#static-banner");
    if (!banner) return;
    banner.hidden = true;
    banner.setAttribute("data-dismissed", "1");
  }

  /* ---------- AI 状态与设置 ---------- */
  function refreshAIStatus() {
    if (isStaticDemo()) {
      State.ai = { available: false, configured: false, mock: false, provider: "", model: "", checked: true };
      updateAIBadge();
      return Promise.resolve(State.ai);
    }
    if (!/^https?:$/.test(location.protocol) || typeof fetch !== "function") {
      setStaticDemo(true);
      return Promise.resolve(State.ai);
    }
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () {
      try { controller.abort(); } catch (e) { /* ignore */ }
    }, HEALTH_TIMEOUT_MS) : null;
    var opts = { cache: "no-store" };
    if (controller) opts.signal = controller.signal;
    return fetch("/api/health", opts)
      .then(function (r) {
        if (!r.ok) throw new Error("health " + r.status);
        return r.json();
      })
      .then(function (h) {
        clearTimeout(timer);
        State.ai = {
          available: true,
          configured: !!h.aiConfigured,
          mock: !!h.mock,
          provider: h.provider || "",
          model: h.model || "",
          checked: true
        };
        setStaticDemo(false);
        return State.ai;
      })
      .catch(function () {
        clearTimeout(timer);
        setStaticDemo(true);
        return State.ai;
      });
  }

  function updateAIBadge() {
    var btn = $("#ai-badge");
    var txt = $("#ai-badge-text");
    if (!btn || !txt) return;
    btn.classList.remove("ai-on", "ai-mock", "ai-static", "badge-neutral");
    if (isStaticDemo()) {
      txt.textContent = "静态演示";
      btn.classList.add("ai-static");
      btn.title = STATIC_AI_TIP;
    } else if (!State.ai.available) {
      txt.textContent = "本地演示";
      btn.classList.add("badge-neutral");
      btn.title = "当前为纯前端本地模式；双击 start.bat 可启用 AI";
    } else if (State.ai.mock) {
      txt.textContent = "AI 模拟模式";
      btn.classList.add("ai-mock");
      btn.title = "未配置 API Key，正在使用本地 mock；点此查看配置";
    } else if (State.ai.configured) {
      txt.textContent = "AI 已连接";
      btn.classList.add("ai-on");
      btn.title = (State.ai.provider || "AI") + " / " + (State.ai.model || "") + "；点此查看 AI 设置";
    } else {
      txt.textContent = "AI 未配置";
      btn.classList.add("badge-neutral");
      btn.title = "本地代理已启动，但未配置 API Key；点此查看配置";
    }
  }

  function showAISettings() {
    if (isStaticDemo()) { toast(STATIC_AI_TIP); return; }
    var a = State.ai;
    var status, cls;
    if (!a.available) {
      status = '当前是<strong>纯前端本地模式</strong>。要启用 AI，请双击 <span class="mono">start.bat</span>，它会启动本地代理并打开 <span class="mono">http://localhost:8765</span>。';
      cls = "callout-warn";
    } else if (a.mock) {
      status = "本地代理已启动，但未配置 API Key，当前为 <strong>AI 模拟模式</strong>（返回 mock，不调用真实模型）。";
      cls = "callout-warn";
    } else if (a.configured) {
      status = "AI 已连接：<strong>" + esc(a.provider) + " / " + esc(a.model) + "</strong>。生成草稿时会优先调用真实模型，并做服务端引用/事实校验。";
      cls = "callout-info";
    } else {
      status = "本地代理已启动，但未配置 API Key。生成草稿仍使用本地模板。";
      cls = "callout-warn";
    }

    var meta = a.available
      ? '<dl class="ai-meta"><dt>供应商</dt><dd>' + esc(a.provider || "—") + '</dd><dt>模型</dt><dd>' + esc(a.model || "—") + '</dd><dt>Key</dt><dd>' + (a.configured ? "已配置（仅服务端）" : "未配置") + '</dd></dl>'
      : "";

    var body = '<div class="modal-head"><div><div class="eyebrow">AI 设置</div><h2>真实模型接入</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="callout ' + cls + '">' + icon("info", 17) + '<div>' + status + '</div></div>' +
      '<label class="check-row"><input type="checkbox" id="ai-enabled"' + (State.aiEnabled ? " checked" : "") + '> <span>生成文书时优先使用 AI（护理记录 / 健康教育 / 出院指导；关闭后使用本地模板）</span></label>' +
      meta +
      '<h3 class="modal-subtitle">如何配置 DeepSeek</h3>' +
      '<ol class="ai-config-list">' +
      '<li>在 DeepSeek 开放平台申请 API Key。</li>' +
      '<li>打开项目根目录的 <span class="mono">.env</span>；如果没有，把 <span class="mono">.env.example</span> 复制为 <span class="mono">.env</span>。</li>' +
      '<li>填入 <span class="mono">LLM_API_KEY=sk-...</span>，并把 <span class="mono">MOCK_LLM</span> 改为 <span class="mono">0</span>。</li>' +
      '<li>关闭“护理质控AI服务”窗口，重新双击 <span class="mono">start.bat</span>。</li>' +
      '<li>顶部显示“AI 已连接”即成功。</li>' +
      '</ol>' +
      '<div class="callout callout-info" style="margin-top:12px">' + icon("shield", 17) + '<div><strong>隐私：</strong>API Key 只保存在本机 .env，由本地 Node 代理读取，不会进入浏览器或页面源码。只有模拟病例数据会发送给模型；请勿使用真实患者数据。</div></div>' +
      (a.mock ? '<div class="callout callout-warn">' + icon("alert", 17) + '<div>想先体验 AI 流程？保持 <span class="mono">MOCK_LLM=1</span> 即可使用模拟返回；配置 Key 后改为 <span class="mono">0</span>。</div></div>' : "") +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-secondary" data-action="ai-test">' + icon("refresh", 15) + ' 测试连接</button>' +
      '<button type="button" class="btn btn-primary" data-action="modal-close">关闭</button></div>';

    openModal(body);
  }

  function testAIConnection() {
    if (isStaticDemo()) { toast(STATIC_AI_TIP); return; }
    toast("正在测试本地 AI 代理…");
    refreshAIStatus().then(function (a) {
      showAISettings();
      if (!a.available) toast("未连接本地代理，当前为本地模式");
      else if (a.mock) toast("已连接：AI 模拟模式");
      else if (a.configured) toast("已连接：" + a.provider + " / " + a.model);
      else toast("本地代理已启动，但未配置 API Key");
    });
  }

  function shouldUseAI() {
    return !isStaticDemo() && State.aiEnabled && State.ai.available && (State.ai.configured || State.ai.mock);
  }

  function loadingModalHTML() {
    var label = State.ai.mock ? "AI 模拟模式" : (State.ai.provider || "AI") + " / " + (State.ai.model || "");
    return '<div class="modal-head"><div><div class="eyebrow">AI · 生成中</div><h2>正在生成' + esc(docLabel(State.docType)) + '…</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="ai-fallback" aria-label="取消">' + icon("x") + '</button></div>' +
      '<div class="modal-body"><div class="ai-loading"><div class="spinner"></div>' +
      '<p>正在调用 <strong>' + esc(label) + '</strong>，并做引用/事实校验。</p>' +
      '<p class="muted small">通常需要几秒到几十秒。只发送本次模拟病例与知识片段，不发送真实患者数据。</p></div>' +
      '<div class="callout callout-info">' + icon("shield", 17) + '<div>如果模型超时或未配置 Key，会自动切换到本地模板，不影响演示。</div></div></div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-secondary" data-action="ai-fallback">取消，使用本地模板</button></div>';
  }

  function aiQcLoadingHTML() {
    return '<div class="modal-head"><div><div class="eyebrow">AI · 语义质控</div><h2>正在做语义检查…</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="取消">' + icon("x") + '</button></div>' +
      '<div class="modal-body"><div class="ai-loading"><div class="spinner"></div>' +
      '<p>正在检查规则可能漏掉的指南要点、表述和一致性问题。</p>' +
      '<p class="muted small">只发送模拟病例、当前文书和知识片段；不发送真实患者数据。</p></div></div>';
  }

  function startAIQC(c) {
    if (isStaticDemo()) { toast(STATIC_AI_TIP); return; }
    if (State.aiBusy) return;
    if (!State.ai.available || !(State.ai.configured || State.ai.mock)) {
      toast("AI 语义检查需要本地 AI 服务");
      showAISettings();
      return;
    }
    if (typeof fetch !== "function" || typeof AbortController === "undefined") {
      toast("浏览器不支持 AI 请求能力");
      return;
    }

    State.aiBusy = true;
    var doc = getDoc(State.caseId, State.docType);
    var key = docKey(State.caseId, State.docType);
    var ruleFindings = QC.run(c, State.docType, doc);
    var query = [c.diagnosis, docLabel(State.docType), "语义质控 指南 护理观察 措施 健康教育 出院指导"].join(" ");
    var knowledge = QC.searchKnowledge(query, c.scenario).slice(0, 6).map(function (k) {
      return { id: k.id, title: k.title, source: k.source, text: k.text };
    });
    var casePayload = {
      id: c.id, scenario: c.scenario, age: c.age, sex: c.sex, admission: c.admission,
      diagnosis: c.diagnosis, department: c.department, nurseLevel: c.nurseLevel, severity: c.severity,
      allergy: c.allergy, comorbidities: c.comorbidities, chiefComplaint: c.chiefComplaint,
      edema: c.edema, vitals: c.vitals, io: c.io, assessments: c.assessments,
      orders: c.orders, procedure: c.procedure, events: c.events
    };
    var focusInput = document.querySelector("[data-focus-instruction]");
    var instruction = focusInput ? String(focusInput.value || "") : String(State.aiInstruction || "");
    State.aiInstruction = instruction.slice(0, 100);
    var payload = {
      case: casePayload,
      docType: State.docType,
      existingDoc: doc,
      knowledge: knowledge,
      focus: (State.aiFocus || []).slice(),
      instruction: State.aiInstruction,
      ruleFindings: ruleFindings.slice(0, 12).map(function (f) {
        return { ruleId: f.ruleId, title: f.title, severity: f.severity, message: f.message };
      })
    };

    openModal(aiQcLoadingHTML());
    var controller = new AbortController();
    State.aiAbort = controller;
    var timer = setTimeout(function () { controller.abort(); }, 65000);

    fetch("/api/ai/qc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, body: j }; });
    }).then(function (res) {
      clearTimeout(timer);
      State.aiAbort = null;
      if (!res.body || !res.body.ok) {
        throw new Error((res.body && res.body.message) || ("AI 语义检查失败（HTTP " + res.status + "）"));
      }
      if (!State.aiBusy) return;
      State.aiBusy = false;
      var body = res.body;
      var mapped = (body.findings || []).map(function (f, i) {
        var id = f.id || ("AI-" + (i + 1));
        var source = f.source && typeof f.source === "object" ? f.source : {
          kind: f.fact_ref ? "case_fact" : (f.evidence_id ? "knowledge_card" : "missing"),
          title: f.fact_ref ? "病例事实" : (f.evidence_id ? "知识卡 " + f.evidence_id : "AI 语义检查（未提供来源）"),
          publisher: "",
          version: f.fact_ref ? "case-data" : "【待核对】",
          year: f.fact_ref ? "2026" : "【待核对】",
          link_or_section: f.fact_ref || f.evidence_id || "【待核对】",
          quote_short: ""
        };
        var status = f.evidence_status || (source.kind === "case_fact" ? "case_fact" : (source.kind === "missing" ? "missing" : "pending"));
        var needs = typeof f.needs_verification === "boolean" ? f.needs_verification : status !== "case_fact";
        var allowed = typeof f.claim_allowed === "boolean" ? f.claim_allowed : status === "case_fact";
        return Object.assign({}, f, {
          id: id,
          ai: true,
          ruleId: id,
          title: "AI 语义：" + (f.category || "语义问题"),
          source: source,
          evidence_status: status,
          needs_verification: needs,
          claim_allowed: allowed,
          clinical_boundary: f.clinical_boundary || CLINICAL_BOUNDARY
        });
      });
      State.aiFindings = sortFindingsByFocus(mapped, State.aiFocus);
      State.aiFindingsKey = key;
      State.aiBlocked = (body.blocked || []).slice(0, 6);
      State.aiUncertainties = (body.uncertainties || []).slice(0, 6)
        .concat(((body.validation && body.validation.dropped) || []).slice(0, 4).map(function (d) {
          return "已删除：" + d.text + "（" + d.reason + "）";
        }));
      closeModal();
      render();
      toast(mapped.length ? ("AI 语义检查完成：" + mapped.length + " 条") : "AI 语义检查完成：未发现额外问题");
    }).catch(function (err) {
      clearTimeout(timer);
      State.aiAbort = null;
      if (!State.aiBusy) return;
      State.aiBusy = false;
      closeModal();
      var msg = err.name === "AbortError" ? "请求超时" : (err.message || "未知错误");
      toast("AI 语义检查失败：" + msg);
    });
  }

  function startAIGeneration(c) {
    if (isStaticDemo()) { toast(STATIC_AI_TIP); return; }
    if (State.aiBusy) return;
    if (typeof fetch !== "function" || typeof AbortController === "undefined") {
      showDraftResult(QC.generate(c, "nursing"), { mode: "local", fallbackReason: "浏览器不支持 AI 请求能力" });
      return;
    }
    State.aiBusy = true;
    var doc = getDoc(State.caseId, State.docType);
    var query;
    if (State.docType === "education") {
      query = [c.diagnosis, c.scenario === "HF" ? "心力衰竭 健康教育" : "PCI 术后 健康教育", "宣教", "理解程度", "复诊"].join(" ");
    } else if (State.docType === "discharge") {
      query = [c.diagnosis, c.scenario === "HF" ? "心力衰竭 出院指导" : "PCI 术后 出院指导", "用药", "复诊", "警示症状"].join(" ");
    } else {
      query = [c.diagnosis, c.scenario === "HF" ? "心力衰竭 护理" : "PCI 术后 护理", "观察", "措施", "健康教育"].join(" ");
    }
    var knowledge = QC.searchKnowledge(query, c.scenario).slice(0, 5).map(function (k) {
      return { id: k.id, title: k.title, source: k.source, text: k.text };
    });
    var casePayload = {
      id: c.id, scenario: c.scenario, age: c.age, sex: c.sex, admission: c.admission,
      diagnosis: c.diagnosis, department: c.department, nurseLevel: c.nurseLevel, severity: c.severity,
      allergy: c.allergy, comorbidities: c.comorbidities, chiefComplaint: c.chiefComplaint,
      edema: c.edema, vitals: c.vitals, io: c.io, assessments: c.assessments,
      orders: c.orders, procedure: c.procedure, events: c.events
    };
    var payload = {
      case: casePayload,
      docType: State.docType,
      existingDoc: doc,
      knowledge: knowledge,
      ruleFindings: (State.lastQC || []).slice(0, 10).map(function (f) {
        return { ruleId: f.ruleId, title: f.title, severity: f.severity, message: f.message };
      })
    };

    openModal(loadingModalHTML());
    var controller = new AbortController();
    State.aiAbort = controller;
    var timer = setTimeout(function () { controller.abort(); }, 65000);

    fetch("/api/ai/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, body: j }; });
    }).then(function (res) {
      if (!res.body || !res.body.ok) {
        throw new Error((res.body && res.body.message) || ("AI 生成失败（HTTP " + res.status + "）"));
      }
      if (!res.body.result) throw new Error("AI 返回缺少结果");
      return res.body;
    }).then(function (body) {
      clearTimeout(timer);
      State.aiAbort = null;
      if (!State.aiBusy) return;
      State.aiBusy = false;
      showDraftResult(body.result, {
        mode: "ai",
        mock: !!body.mock,
        model: body.model,
        latencyMs: body.latencyMs,
        validation: body.result.validation
      });
    }).catch(function (err) {
      clearTimeout(timer);
      State.aiAbort = null;
      if (!State.aiBusy) return;
      State.aiBusy = false;
      var msg = err.name === "AbortError" ? "请求超时" : (err.message || "未知错误");
      closeModal();
      toast("AI 生成失败：" + msg + "，已切换到本地模板");
      showDraftResult(QC.generate(c, "nursing"), { mode: "local", fallbackReason: msg });
    });
  }

  function showDraftModal() {
    var c = caseById(State.caseId);
    var aiDocTypes = { nursing: true, education: true, discharge: true };
    if (aiDocTypes[State.docType] && shouldUseAI()) {
      startAIGeneration(c);
      return;
    }
    showDraftResult(QC.generate(c, State.docType), { mode: "local" });
  }

  function draftRecordsFor(c, fields) {
    var v = c.vitals.latest;
    var text = fields.intervention || "";
    return [{
      time: fields.recordedAt || v.time,
      consciousness: "清楚",
      temp: String(v.temp), hr: String(v.hr), rr: String(v.rr),
      bp: v.sbp + "/" + v.dbp, spo2: String(v.spo2),
      oxygen: /吸氧|氧疗|鼻导管/.test(text) ? "按医嘱吸氧（流量待核对）" : "未吸氧",
      skin: "待核对皮肤情况",
      catheter: /穿刺|导管|引流/.test(text) ? "待核对穿刺点/导管" : "无导管",
      observation: fields.problem || "待补充病情观察",
      report: /报告/.test(text) ? "已报告医师（待核对时间与对象）" : "需核对是否已报告医师",
      execution: text || "待补充执行措施",
      evaluation: fields.outcome || "待补充效果评价",
      education: "需核对健康教育记录",
      signature: fields.signature || "【待签名】"
    }];
  }

  function draftRecordHTML(records) {
    return '<div class="nursing-flow-wrap draft-record-preview"><table class="nursing-flow">' +
      '<thead><tr><th>时间</th><th>意识</th><th>T / P / R / BP / SpO₂</th><th>氧疗</th><th>皮肤 / 导管</th><th>观察 / 报告</th><th>执行 / 措施</th><th>评价 / 告知</th><th>签名</th></tr></thead><tbody>' +
      records.map(function (r) {
        var v = r.vitals || {};
        var obs = r.observation_report || {};
        var inter = r.intervention || {};
        var ev = r.evaluation_education || {};
        return '<tr><td class="mono">' + esc(r.time) + '</td><td>' + esc(r.consciousness) + '</td><td class="mono">' + esc(v.T) + ' / ' + esc(v.P) + ' / ' + esc(v.R) + ' / ' + esc(v.BP) + ' / ' + esc(v.SpO2) + '</td><td>' + esc(r.oxygen_therapy) + '</td><td>' + esc(r.skin_catheter) + '</td><td>' + esc(obs.symptom) + '<br><span class="muted small">报告：' + esc(obs.reported_to || "未记录") + '</span></td><td>' + esc((inter.nursing_measures || []).join("；")) + '</td><td>' + esc(ev.outcome) + '<br><span class="muted small">告知：' + esc(ev.education || "未记录") + '</span></td><td>' + esc(r.signer) + '</td></tr>';
      }).join("") + '</tbody></table></div>';
  }

  function showDraftResult(g, meta) {
    meta = meta || { mode: "local" };
    var fields = g.fields || g.pio || {};
    g.fields = fields;
    if (State.docType === "nursing" && !g.records) {
      g.records = draftRecordsFor(caseById(State.caseId), fields).map(function (r, i) {
        return window.NursingRecords ? window.NursingRecords.normalizeRecord(r, i) : r;
      });
    } else if (State.docType === "nursing" && Array.isArray(g.records) && window.NursingRecords) {
      g.records = g.records.map(function (r, i) { return window.NursingRecords.normalizeRecord(r, i); });
    }
    State.pendingDraft = g;

    var draftText = g.text || "";
    if (!draftText && fields.problem) {
      draftText = "P（护理问题）：" + fields.problem + "\n\nI（护理措施）：" + fields.intervention + "\n\nO（护理结果）：" + fields.outcome;
    }
    var draftPreview = (State.docType === "nursing" && g.records)
      ? draftRecordHTML(g.records)
      : (draftText ? '<pre class="draft-text">' + esc(draftText) + '</pre>' : '<p class="muted">本次生成将按病例事实补全表单字段。</p>');

    var claimRows = (g.claims || []).map(function (cl, i) {
      var evid = cl.evidence_id || cl.evidenceId;
      var fact = cl.fact_ref || cl.factRef;
      var quote = cl.quote || "";
      var source = evid
        ? '<span class="badge badge-brand">' + esc(evid) + '</span> <span class="small">“' + esc(quote) + '”</span>'
        : '<span class="badge badge-neutral">病例事实</span> <span class="small mono">' + esc(fact || "") + '</span>';
      return '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(cl.text) + '</td><td>' + source + '</td></tr>';
    }).join("");

    var uncertainties = (g.uncertainties || []).length
      ? '<ul class="plain-list">' + g.uncertainties.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join("") + '</ul>'
      : '<p class="muted small">未发现明显的信息缺口。</p>';

    var blocked = (g.blocked || []).length
      ? '<div class="callout callout-warn">' + icon("alert", 17) + '<div><strong>已拦截的越界内容：</strong><ul class="plain-list">' +
        g.blocked.map(function (b) {
          var t = typeof b === "string" ? b : (b.text || "");
          var r = typeof b === "object" && b.reason ? "（" + b.reason + "）" : "";
          return '<li>' + esc(t) + esc(r) + '</li>';
        }).join("") + '</ul></div></div>'
      : "";

    var v = meta.validation;
    var validationLine = v
      ? '<p class="muted small">声明 ' + v.claimsTotal + ' 条 · 通过 ' + v.claimsValid + ' 条 · 删除 ' + v.claimsDropped + ' 条</p>'
      : "";

    var eyebrow, modeLabel, callout;
    if (meta.mode === "ai") {
      eyebrow = "AI · " + (meta.mock ? "模拟模式" : "DeepSeek");
      modeLabel = meta.mock
        ? "AI 模拟模式（未配置 Key）"
        : "AI 生成 · " + (meta.model || "模型") + (meta.latencyMs ? " · " + (meta.latencyMs / 1000).toFixed(1) + "s" : "");
      callout = meta.mock
        ? "当前是 AI 模拟模式（未配置 API Key），返回的是本地 mock，不是真实模型；但仍按同样的引用/事实规则校验。"
        : "AI 输出已通过服务端引用/事实校验。每条声明都绑定了病例事实或知识原文；请逐条核对后再使用。";
    } else {
      eyebrow = "本地演示引擎";
      modeLabel = "本地模板";
      callout = (meta.fallbackReason ? "AI 不可用（" + meta.fallbackReason + "），已切换到本地模板。" : "本地模板 + 病例事实 + 知识库摘要，不调用外部大模型。") +
        " 每条声明都绑定了病例事实或知识片段；请逐条核对后再使用。";
    }

    var body = '<div class="modal-head"><div><div class="eyebrow">' + esc(eyebrow) + '</div><h2>' +
      (meta.mode === "ai" ? "AI 生成" + docLabel(State.docType) + "草稿" : "生成" + docLabel(State.docType) + "草稿") +
      '</h2></div>' +
      '<button type="button" class="btn btn-icon" data-action="modal-close" aria-label="关闭">' + icon("x") + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="callout callout-info">' + icon("info", 17) + '<div><strong>生成方式：</strong>' + esc(modeLabel) + '。' + esc(callout) + '</div></div>' +
      draftPreview +
      validationLine +
      '<h3 class="modal-subtitle">声明与依据</h3><div class="table-wrap"><table class="table"><thead><tr><th class="num">#</th><th>声明</th><th>依据</th></tr></thead><tbody>' +
      (claimRows || '<tr><td colspan="3" class="muted">本次没有返回声明。</td></tr>') +
      '</tbody></table></div>' +
      '<h3 class="modal-subtitle">不确定项</h3>' + uncertainties +
      blocked +
      '<div class="callout callout-warn">' + icon("alert", 17) + '<div>生成内容不会自动写入正式文书；点击“填入文书”后仍需护士核对、修改并签名。</div></div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="modal-close">取消</button>' +
      '<button type="button" class="btn btn-primary" data-action="apply-draft">填入文书（需核对）</button></div>';

    openModal(body);
  }

  function applyDraft() {
    var g = State.pendingDraft;
    if (!g) return;
    var fields = g.fields || g.pio || {};
    var doc = getDoc(State.caseId, State.docType);
    if (State.docType === "admission") {
      Object.keys(fields).forEach(function (k) {
        if (!doc.fields[k]) doc.fields[k] = fields[k];
      });
    } else {
      Object.keys(fields).forEach(function (k) { doc.fields[k] = fields[k]; });
    }
    if (State.docType === "nursing" && g.records) doc.records = g.records;
    doc.status = "draft";
    saveDocs();
    closeModal();
    render();
    toast("草稿已填入，请逐条核对后保存");
  }

  function acceptFinding(id) {
    var f = (State.lastQC || []).concat(State.aiFindings || []).filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    setFindingStatus(f, "accepted");
    var panel = $("#qc-panel");
    if (panel) panel.innerHTML = qcPanelHTML(caseById(State.caseId), State.docType, getDoc(State.caseId, State.docType), State.lastQC);
    toast("已采纳：" + f.title);
  }

  function ignoreFinding(id) {
    var f = (State.lastQC || []).concat(State.aiFindings || []).filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    var reason = window.prompt("忽略理由（可选，会记录在本地）：", "");
    if (reason === null) return;
    setFindingStatus(f, "ignored", reason);
    var panel = $("#qc-panel");
    if (panel) panel.innerHTML = qcPanelHTML(caseById(State.caseId), State.docType, getDoc(State.caseId, State.docType), State.lastQC);
    toast("已忽略：" + f.title);
  }

  function focusField(field) {
    var el = document.querySelector('[data-field="' + field + '"]');
    if (!el) return;
    el.focus();
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 1400);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", State.theme);
    var btn = $("#theme-toggle");
    if (btn) {
      btn.innerHTML = State.theme === "dark" ? icon("sun", 18) : icon("moon", 18);
      btn.setAttribute("aria-label", State.theme === "dark" ? "切换到浅色模式" : "切换到深色模式");
    }
  }

  function toggleTheme() {
    State.theme = State.theme === "dark" ? "light" : "dark";
    localStorage.setItem("qc.theme", State.theme);
    applyTheme();
  }

  function advanceClock() {
    State.clock = DATA.addHours(State.clock, 4);
    localStorage.setItem("qc.clock", State.clock);
    render();
    toast("演示时钟已快进到 " + fmtFullDT(State.clock));
  }

  function resetData() {
    if (!window.confirm("确定要清空本地修改并恢复演示数据吗？此操作不可撤销。")) return;
    ["qc.docs", "qc.findingState", "qc.caseId", "qc.docType", "qc.clock", "qc.theme"].forEach(function (k) {
      localStorage.removeItem(k);
    });
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf("qc.dx.") === 0 || k.indexOf(CORRECTION_STORAGE_PREFIX) === 0 || k === CORRECTION_OPERATOR_KEY) localStorage.removeItem(k);
    });
    correctionCtx = null;
    State.docs = {};
    State.findingState = {};
    State.caseId = defaultCaseId();
    State.docType = "nursing";
    State.clock = DEFAULT_CLOCK;
    State.evalResults = null;
    State.lastQC = null;
    State.theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    applyTheme();
    render();
    toast("已恢复演示数据");
  }

  function handleAction(action, el) {
    switch (action) {
      case "go-dashboard": navigate("#/dashboard"); break;
      case "go-cases": navigate("#/cases"); break;
      case "pick-case": selectCase(el.getAttribute("data-case")); break;
      case "import-case": showCaseImportModal(); break;
      case "case-tab": switchCaseTab(el.getAttribute("data-case-tab")); break;
      case "case-paste-sample": {
        var pasteEl = $("[data-case-paste]");
        if (pasteEl) { pasteEl.value = INTAKE_SAMPLE; pasteEl.focus(); }
        break;
      }
      case "case-create-paste": createCaseFromPaste(); break;
      case "case-create-manual": createCaseFromManual(); break;
      case "delete-custom-case": deleteCustomCase(el.getAttribute("data-case")); break;
      case "go-intake": navigate("#/intake"); break;
      case "go-evaluation": navigate("#/evaluation"); break;
      case "quality-sev": {
        var qSev = el.getAttribute("data-filter") || "all";
        State.qualitySev = (qSev === "all" || State.qualitySev !== qSev) ? qSev : "all";
        render();
        break;
      }
      case "quality-case": {
        var qCase = el.getAttribute("data-case") || "all";
        State.qualityCase = (qCase === "all" || State.qualityCase !== qCase) ? qCase : "all";
        render();
        break;
      }
      case "quality-clear":
        State.qualitySev = "all";
        State.qualityCase = "all";
        render();
        break;
      case "quality-open":
        goWorkspace(el.getAttribute("data-case"), el.getAttribute("data-doc"));
        break;
      case "kb-tab":
        State.kbTab = el.getAttribute("data-kb-tab") || "cards";
        localStorage.setItem("qc.kbTab", State.kbTab);
        render();
        break;
      case "fill-intake-sample":
        State.intakeText = INTAKE_SAMPLE;
        State.intakeFindings = null;
        State.intakeMeta = null;
        State.intakeAnalysis = null;
        render();
        break;
      case "clear-intake":
        State.intakeText = "";
        State.intakeFindings = null;
        State.intakeMeta = null;
        State.intakeAnalysis = null;
        render();
        break;
      case "run-intake-qc": runIntakeQC(); break;
      case "go-workspace": goWorkspace(State.caseId, State.docType); break;
      case "open-case": goWorkspace(el.getAttribute("data-case"), "nursing"); break;
      case "open-task": goWorkspace(el.getAttribute("data-case"), el.getAttribute("data-doc")); break;
      case "select-doc": {
        var dt = el.getAttribute("data-doc");
        State.docType = dt;
        localStorage.setItem("qc.docType", dt);
        goWorkspace(State.caseId, dt);
        break;
      }
      case "run-qc": runLiveQC(); toast("质控已重新运行"); break;
      case "edit-record": showRecordEditor(el.getAttribute("data-record-id")); break;
      case "select-record": selectNursingRecord(el.getAttribute("data-record-id")); break;
      case "delete-record": deleteNursingRecord(el.getAttribute("data-record-id")); break;
      case "delete-selected-record": {
        if (!State.selectedRecordId) break;
        deleteNursingRecord(State.selectedRecordId);
        break;
      }
      case "add-record": addNursingRecord(); break;
      case "iv-calc": showIvCalcModal(); break;
      case "iv-calc-run": runIvCalc(); break;
      case "iv-calc-insert": insertIvCalcResult(); break;
      case "record-draft": showRecordDraftModal(); break;
      case "record-draft-apply": applyRecordDraft(); break;
      case "cancel-record": State.editingRecordId = null; render(); break;
      case "save-record": saveRecordEditor(); break;
      case "go-nursing-edit": {
        State.docType = "nursing";
        var dn = getDoc(State.caseId, "nursing");
        State.editingRecordId = dn.records && dn.records.length ? dn.records[0].record_id : null;
        State.selectedRecordId = State.editingRecordId;
        goWorkspace(State.caseId, "nursing");
        break;
      }
      case "generate": showDraftModal(); break;
      case "ai-qc": startAIQC(caseById(State.caseId)); break;
      case "ai-settings": showAISettings(); break;
      case "ai-test": testAIConnection(); break;
      case "ai-fallback": {
        closeModal();
        showDraftResult(QC.generate(caseById(State.caseId), State.docType), { mode: "local", fallbackReason: "已取消 AI 生成" });
        break;
      }
      case "save-doc": {
        var doc = getDoc(State.caseId, State.docType);
        if (doc.status !== "submitted") doc.status = "draft";
        saveDocs();
        var s = $("#save-state"); if (s) s.textContent = "已保存到本机";
        toast("文书已保存");
        break;
      }
      case "submit-doc": {
        if (!window.confirm("标记为已提交后，该文书的待办任务将消失。确定吗？")) return;
        var d2 = getDoc(State.caseId, State.docType);
        d2.status = "submitted";
        saveDocs();
        render();
        toast("已标记为已提交");
        break;
      }
      case "qc-filter": State.qcFilter = el.getAttribute("data-filter"); {
        var panel = $("#qc-panel");
        if (panel) panel.innerHTML = qcPanelHTML(caseById(State.caseId), State.docType, getDoc(State.caseId, State.docType), State.lastQC || []);
        break;
      }
      case "accept-finding": acceptFinding(el.getAttribute("data-id")); break;
      case "ignore-finding": ignoreFinding(el.getAttribute("data-id")); break;
      case "open-correction": openCorrectionModal(el.getAttribute("data-id")); break;
      case "correction-fact": insertCorrectionFact(el); break;
      case "correction-confirm": confirmCorrection(); break;
      case "correction-undo": undoCorrection(el.getAttribute("data-correction-id")); break;
      case "focus-field": focusField(el.getAttribute("data-field")); break;
      case "clock-advance": advanceClock(); break;
      case "toggle-theme": toggleTheme(); break;
      case "copy-citation": copyText(el.getAttribute("data-citation") || ""); break;
      case "download-eval": {
        if (!State.evalResults) State.evalResults = EVAL.run();
        downloadJSON("nursing-qc-eval.json", State.evalResults);
        toast("评测结果已导出");
        break;
      }
      case "rerun-eval": State.evalResults = EVAL.run(); render(); toast("评测已重新运行"); break;
      case "run-ai-eval": runAIEval(); break;
      case "export-ai-review": exportAIReview(); break;
      case "import-ai-review": {
        var aiReviewInput = $("#ai-review-file");
        if (aiReviewInput) aiReviewInput.click();
        break;
      }
      case "dx-clear":
        writeDxSelection(State.caseId, []);
        render();
        toast("已清空当前病例的已选诊断");
        break;
      case "dx-unselect": {
        var dxId = el.getAttribute("data-dx-id");
        writeDxSelection(State.caseId, readDxSelection(State.caseId).filter(function (id) { return id !== dxId; }));
        render();
        break;
      }
      case "plan-check-all": {
        var allDxId = el.getAttribute("data-dx-id");
        var allIds = readPlanSelection(State.caseId);
        measuresForDx(allDxId).forEach(function (m) {
          if (allIds.indexOf(m.id) < 0) allIds.push(m.id);
        });
        writePlanSelection(State.caseId, allIds);
        render();
        toast("已勾选本诊断全部措施");
        break;
      }
      case "plan-clear-dx": {
        var clearDxId = el.getAttribute("data-dx-id");
        var clearOwn = {};
        measuresForDx(clearDxId).forEach(function (m) { clearOwn[m.id] = true; });
        writePlanSelection(State.caseId, readPlanSelection(State.caseId).filter(function (id) { return !clearOwn[id]; }));
        render();
        toast("已清空本诊断的已执行勾选");
        break;
      }
      case "plan-print": window.print(); break;
      case "plan-generate-record": openPlanExecModal(el.getAttribute("data-dx-id")); break;
      case "plan-exec-fact": insertPlanExecFact(el); break;
      case "plan-exec-confirm": confirmPlanExec(); break;
      case "plan-exec-undo": undoPlanExec(el.getAttribute("data-audit-id")); break;
      case "reset-data": resetData(); break;
      case "export-data": exportLocalData(); break;
      case "import-data": {
        var importInput = $("#import-file");
        if (importInput) importInput.click();
        break;
      }
      case "apply-draft": applyDraft(); break;
      case "modal-close": closeModal(); break;
      case "toggle-nav": document.body.classList.toggle("nav-open"); break;
      default: break;
    }
  }

  /* ---------- 事件 ---------- */
  document.addEventListener("click", function (e) {
    var tempPoint = e.target.closest("[data-temp-point]");
    if (tempPoint) {
      e.preventDefault();
      showTempPoint(tempPoint.getAttribute("data-temp-case"), Number(tempPoint.getAttribute("data-temp-point")));
      return;
    }
    var el = e.target.closest("[data-action]");
    if (!el) return;
    var action = el.getAttribute("data-action");
    if (action === "modal-close" && e.target.closest(".modal") && !e.target.closest("[data-action='modal-close'].btn")) {
      return;
    }
    /* 行内编辑面板内的点击不触发整条记录选中，避免丢失未保存输入。 */
    if (action === "select-record" && e.target.closest(".record-inline-editor")) return;
    if (action === "dismiss-static-banner") { e.preventDefault(); dismissStaticBanner(); return; }
    /* 静态演示：AI 入口只提示，不发起任何网络请求。 */
    if (isStaticDemo() && STATIC_AI_ACTIONS[action]) {
      e.preventDefault();
      toast(STATIC_AI_TIP);
      return;
    }
    e.preventDefault();
    handleAction(action, el);
  });

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el.matches("[data-plan-exec-time]") || el.matches("[data-plan-exec-operator]") ||
        el.matches("[data-plan-exec-observation]") || el.matches("[data-plan-exec-outcome]")) {
      updatePlanExecState();
      return;
    }
    if (el.matches("[data-correction-input]") || el.matches("[data-correction-vital]")) {
      updateCorrectionState();
      return;
    }
    if (el.matches("[data-field]")) {
      updateField(el);
      return;
    }
    if (el.matches("[data-intake-text]")) {
      State.intakeText = el.value;
      return;
    }
    if (el.matches("[data-focus-instruction]")) {
      State.aiInstruction = String(el.value || "").slice(0, 100);
      return;
    }
    if (el.matches("[data-kb-search]")) {
      State.kbQuery = el.value;
      clearTimeout(kbTimer);
      kbTimer = setTimeout(updateKB, 180);
      return;
    }
    if (el.matches("[data-case-search]")) {
      State.caseQuery = el.value;
      clearTimeout(caseTimer);
      caseTimer = setTimeout(updateCaseGrid, 180);
    }
  });

  document.addEventListener("change", async function (e) {
    var el = e.target;
    if (el.matches("[data-plan-exec-measure]") || el.matches("[data-plan-exec-time]")) {
      updatePlanExecState();
      return;
    }
    if (el.matches("[data-plan-toggle]")) {
      var planMeasureId = el.getAttribute("data-plan-toggle");
      var planIds = readPlanSelection(State.caseId);
      if (el.checked && planIds.indexOf(planMeasureId) < 0) planIds.push(planMeasureId);
      if (!el.checked) planIds = planIds.filter(function (id) { return id !== planMeasureId; });
      writePlanSelection(State.caseId, planIds);
      render();
      return;
    }
    if (el.matches("[data-plan-case]")) {
      State.caseId = el.value;
      localStorage.setItem("qc.caseId", State.caseId);
      render();
      return;
    }
    if (el.matches("[data-dx-toggle]")) {
      var dxToggleId = el.getAttribute("data-dx-toggle");
      var dxIds = readDxSelection(State.caseId);
      if (el.checked && dxIds.indexOf(dxToggleId) < 0) dxIds.push(dxToggleId);
      if (!el.checked) dxIds = dxIds.filter(function (id) { return id !== dxToggleId; });
      writeDxSelection(State.caseId, dxIds);
      render();
      return;
    }
    if (el.matches("[data-dx-case]")) {
      State.caseId = el.value;
      localStorage.setItem("qc.caseId", State.caseId);
      render();
      return;
    }
    if (el.matches("[data-scale-item]")) {
      updateScaleAnswer(el);
      return;
    }
    if (el.matches("#intake-file")) {
      var intakeFile = el.files && el.files[0];
      if (intakeFile) {
        try {
          var text;
          if (/\.docx$/i.test(intakeFile.name)) {
            text = await extractDocxText(await intakeFile.arrayBuffer());
          } else if (/\.pdf$/i.test(intakeFile.name)) {
            throw new Error("PDF 暂不支持，请粘贴文字或转为 .docx/.txt");
          } else {
            text = await intakeFile.text();
          }
          State.intakeText = text || "";
          State.intakeFindings = null;
          State.intakeMeta = null;
          State.intakeAnalysis = null;
          render();
          toast("已导入文本，可运行分析");
        } catch (err) {
          toast("导入失败：" + (err.message || "无法读取文件"));
        }
      }
      el.value = "";
      return;
    }
    if (el.matches("#import-file")) {
      var file = el.files && el.files[0];
      if (file) importLocalData(file);
      el.value = "";
      return;
    }
    if (el.matches("#ai-review-file")) {
      var reviewFile = el.files && el.files[0];
      if (reviewFile) importAIReview(reviewFile);
      el.value = "";
      return;
    }
    if (el.matches("[data-focus]")) {
      var fk = el.getAttribute("data-focus");
      var idx = State.aiFocus.indexOf(fk);
      if (el.checked && idx < 0) State.aiFocus.push(fk);
      if (!el.checked && idx >= 0) State.aiFocus.splice(idx, 1);
      render();
      return;
    }
    if (el.matches("#ai-enabled")) {
      State.aiEnabled = el.checked;
      localStorage.setItem("qc.aiEnabled", el.checked ? "1" : "0");
      toast(el.checked ? "已开启 AI 优先生成" : "已关闭 AI，使用本地模板");
      return;
    }
    if (el.matches("[data-select-case]")) {
      State.caseId = el.value;
      localStorage.setItem("qc.caseId", State.caseId);
      goWorkspace(State.caseId, State.docType);
      return;
    }
    if (el.matches("[data-case-filter]")) {
      State.caseFilter = el.value;
      updateCaseGrid();
      return;
    }
    if (el.matches("[data-kb-filter]")) {
      var key = el.getAttribute("data-kb-filter");
      if (key === "scenario") State.kbScenario = el.value;
      if (key === "type") State.kbType = el.value;
      updateKB();
    }
  });

  document.addEventListener("keydown", function (e) {
    var pick = e.target && e.target.closest ? e.target.closest('.case-pick[data-action="pick-case"]') : null;
    if (pick && e.target === pick && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      selectCase(pick.getAttribute("data-case"));
      return;
    }
    if (e.key === "Escape") {
      if (document.body.classList.contains("modal-open")) closeModal();
      document.body.classList.remove("nav-open");
    }
  });

  /* ---------- 启动 ---------- */
  function init() {
    applyTheme();
    if (!location.hash) {
      try { history.replaceState(null, "", "#/dashboard"); } catch (err) { location.hash = "#/dashboard"; }
    }
    State.route = parseRoute();
    if (State.route.page === "workspace") {
      State.caseId = State.route.caseId || State.caseId;
      State.docType = State.route.docType || State.docType;
    }
    render();
    refreshAIStatus();
    window.addEventListener("hashchange", render);

    var menu = $("#menu-toggle");
    if (menu) menu.addEventListener("click", function () { document.body.classList.toggle("nav-open"); });
    var scrim = $("#nav-scrim");
    if (scrim) scrim.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    $$(".nav-item").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.QC_APP = {
    State: State,
    render: render,
    buildLayeredFindings: buildLayeredFindings,
    exportLocalData: exportLocalData,
    importLocalData: importLocalData,
    importAIReview: importAIReview
  };
})();
