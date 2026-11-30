/* ============================================================
   统一 Finding 管道 + 去重仲裁层
   依据：docs/K03-规则分层与去重管道-接口设计.md
   职责：把 规则引擎 / 临床量化规则 / AI 语义 三路输出统一成一种格式，
         并按「五维去重键 + 严格合并白名单」去掉重复提示。
   注意：不做智能仲裁；合并规则全部写死。
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FindingPipeline = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // 12 类问题类型（新增必须改这里，不允许规则自造字符串）
  var ISSUE_TYPES = [
    "missing_field", "not_recorded", "time_overdue", "time_interval",
    "value_mismatch", "cross_record_conflict", "out_of_range", "contraindication",
    "not_assessed", "education_vague", "terminology", "boundary_risk"
  ];

  var SEV_RANK = { critical: 4, blocker: 3, major: 2, minor: 1 };
  var SEV_ORDER = { critical: 0, blocker: 1, major: 2, minor: 3 };
  var TOP_SEV = { critical: 1, blocker: 1 };
  var seq = 0;

  /* 已知等价规则对（无方向性）：语义上是同一条问题，允许合并。
     仅限显式登记的规则对；不同规则默认不合并（见 canMerge 首条）。 */
  var EQUIVALENT_RULE_PAIRS = [["N19", "C01"]];

  function sameIssue(a, b) {
    var ra = a.ruleId || "", rb = b.ruleId || "";
    // 同一规则还要是"重复输出"（同一子问题）才允许合并：
    // N11 会分别输出体重/低盐/活动/宣教等不同子问题，消息不同，不能互相吞掉。
    if (ra && rb && ra === rb) return (a.message || "") === (b.message || "");
    return EQUIVALENT_RULE_PAIRS.some(function (p) {
      return (p[0] === ra && p[1] === rb) || (p[0] === rb && p[1] === ra);
    });
  }

  function pad(n, w) { var s = String(n); while (s.length < w) s = "0" + s; return s; }

  /* 百分比不参与自动签名：N19（92%）与 C01（86%）属于同一文书级低氧问题，
     A3 要求仍合并；具体百分比保留在 message 中展示。 */
  var NUM_UNIT = /(\d+(?:\.\d+)?)\s*(mmol\/L|ng\/mL|ng\/L|μmol\/L|×10⁹\/L|ml|mL|mmHg|次\/分|次|分|小时|h|kg|g|L|℃)/g;
  function deriveSignature(message) {
    if (!message) return "";
    var out = [], m;
    NUM_UNIT.lastIndex = 0;
    while ((m = NUM_UNIT.exec(message)) !== null) out.push(m[1] + m[2]);
    out.sort();
    return out.join("|");
  }

  function normalize(raw, meta) {
    var f = raw || {};
    meta = meta || {};
    if (ISSUE_TYPES.indexOf(f.issueType) < 0) {
      throw new Error("FindingPipeline: 非法 issueType '" + f.issueType + "'，必须使用 ISSUE_TYPES 枚举");
    }
    var ev = f.evidence || null;
    var sev = SEV_RANK[f.severity] ? f.severity : "minor";
    return {
      id: f.id || ("F-" + pad(++seq, 4)),
      ruleId: f.ruleId || "",
      tier: f.tier || meta.tier || "core",
      source: f.source || meta.source || "document",
      caseId: f.caseId || meta.caseId || "",
      docType: f.docType || meta.docType || "",
      field: f.field || "",
      issueType: f.issueType,
      severity: sev,
      title: f.title || "",
      message: f.message || "",
      suggestion: f.suggestion || "",
      evidence: ev,
      valueSignature: f.valueSignature || deriveSignature(f.message || ""),
      recordId: f.recordId || (ev && ev.recordId) || "",
      mergedFrom: f.mergedFrom ? f.mergedFrom.slice() : (f.ruleId ? [f.ruleId] : []),
      related: f.related ? f.related.slice() : [],
      confidence: f.confidence || "high",
      createdAt: f.createdAt || new Date().toISOString()
    };
  }

  function buildKey(f) {
    return [f.caseId, f.docType, f.field, f.issueType, f.valueSignature].join("|");
  }

  // 严格白名单：以下情况即使 key 相同也不合并
  function canMerge(a, b) {
    if (buildKey(a) !== buildKey(b)) return false;
    // 0) 只有同一规则或已知等价规则对才可能是"同一个问题"；
    //    不同规则即使 field/issueType/valueSignature 全同也不合并。
    if (!sameIssue(a, b)) return false;
    // 1) 双高严重度（critical 或 blocker）且描述不同 → 不互吞
    if (TOP_SEV[a.severity] && TOP_SEV[b.severity] && a.message !== b.message) return false;
    // 2) AI 与规则不合并（证据等级不同）
    if ((a.source === "ai") !== (b.source === "ai")) return false;
    // 3) 跨记录矛盾：记录不同不合并
    if (a.issueType === "cross_record_conflict" && a.recordId && b.recordId && a.recordId !== b.recordId) return false;
    // 4) 两条都带 recordId 且不同 → 不合并（宁可少合并）
    if (a.recordId && b.recordId && a.recordId !== b.recordId) return false;
    return true;
  }

  function mergeGroup(group) {
    // 先按输入顺序收集来源，保证 mergedFrom 顺序稳定、可预期
    var ids = [], from = [];
    group.forEach(function (f) {
      ids.push(f.id);
      (f.mergedFrom && f.mergedFrom.length ? f.mergedFrom : [f.ruleId]).forEach(function (r) {
        if (r && from.indexOf(r) < 0) from.push(r);
      });
    });
    // 主条取严重度最高者
    var sorted = group.slice().sort(function (a, b) { return SEV_RANK[b.severity] - SEV_RANK[a.severity]; });
    var main = sorted[0];
    main.mergedFrom = from;
    main.mergedIds = ids;
    main.duplicateCount = group.length;
    return main;
  }

  function dedupe(findings, opts) {
    opts = opts || {};
    var map = {}, order = [];
    (findings || []).forEach(function (f) {
      var key = buildKey(f);
      if (!map[key]) { map[key] = []; order.push(key); }
      map[key].push(f);
    });

    var kept = [], merged = [];
    order.forEach(function (key) {
      var group = map[key];
      if (group.length === 1) { kept.push(group[0]); return; }
      // 同 key 内再按白名单拆簇
      var clusters = [];
      group.forEach(function (f) {
        for (var i = 0; i < clusters.length; i++) {
          if (canMerge(clusters[i][0], f)) { clusters[i].push(f); return; }
        }
        clusters.push([f]);
      });
      clusters.forEach(function (c) {
        if (c.length === 1) kept.push(c[0]);
        else { kept.push(mergeGroup(c)); merged = merged.concat(c.slice(1)); }
      });
    });

    // 同病例+文书+字段、不同 issueType → 互相 related
    var byField = {};
    kept.forEach(function (f) {
      var k = f.caseId + "|" + f.docType + "|" + f.field;
      (byField[k] = byField[k] || []).push(f);
    });
    Object.keys(byField).forEach(function (k) {
      var arr = byField[k];
      if (arr.length < 2) return;
      arr.forEach(function (f) {
        f.related = arr.filter(function (x) { return x.id !== f.id; }).map(function (x) { return x.id; });
      });
    });

    kept.sort(function (a, b) { return SEV_ORDER[a.severity] - SEV_ORDER[b.severity]; });
    return { kept: kept, merged: merged, stats: summarize(kept, merged) };
  }

  function groupByField(findings) {
    var out = {};
    (findings || []).forEach(function (f) {
      var k = f.caseId + "|" + f.docType + "|" + f.field;
      (out[k] = out[k] || []).push(f);
    });
    return out;
  }

  function summarize(kept, merged) {
    kept = kept || []; merged = merged || [];
    var byTier = {}, bySeverity = {};
    kept.forEach(function (f) {
      byTier[f.tier] = (byTier[f.tier] || 0) + 1;
      bySeverity[f.severity] = (bySeverity[f.severity] || 0) + 1;
    });
    return {
      total: kept.length,
      duplicatesRemoved: merged.length,
      byTier: byTier,
      bySeverity: bySeverity
    };
  }

  function resetSeq() { seq = 0; }

  return {
    ISSUE_TYPES: ISSUE_TYPES,
    normalize: normalize,
    buildKey: buildKey,
    canMerge: canMerge,
    dedupe: dedupe,
    groupByField: groupByField,
    summarize: summarize,
    resetSeq: resetSeq
  };
});