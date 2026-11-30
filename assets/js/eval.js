/* ============================================================
   护理文书智能质控助手 · 纯前端演示版
   评测模块：对内置小样本评测集运行规则引擎，实时计算指标

   口径说明：
   - 统计单位是“finding 实例”，不是病例。
   - TP = 规则编号匹配的期望错误；FN = 未检出的期望错误；
     FP = 未被期望匹配到的规则输出。
   - 本评测集为教学演示用小样本，不是临床验证。
   ============================================================ */
(function () {
  "use strict";

  // 规则分层：优先读 window.RULE_TIERS（assets/js/rule-tiers.js）；
  // 缺省时回退到原硬编码扩展表，保证任何加载顺序下行为一致。
  var FALLBACK_EXTENSION = { H06: 1, H07: 1, H08: 1, H09: 1, H10: 1, P06: 1, P07: 1, P08: 1, P09: 1, P10: 1 };
  var RULE_TIERS = (typeof window !== "undefined" && window.RULE_TIERS) ? window.RULE_TIERS : null;
  var EXTENSION_RULES = (function () {
    var ids = (RULE_TIERS && Array.isArray(RULE_TIERS.nonCore)) ? RULE_TIERS.nonCore : Object.keys(FALLBACK_EXTENSION);
    var map = {};
    ids.forEach(function (id) { map[id] = 1; });
    return map;
  })();

  function pct(n) {
    if (!isFinite(n)) return "—";
    return (n * 100).toFixed(1) + "%";
  }

  function safeDiv(a, b) {
    return b ? a / b : 0;
  }

  function ensure(map, type) {
    if (!map[type]) map[type] = { type: type, expected: 0, tp: 0, fn: 0, fp: 0 };
    return map[type];
  }

  function applyNursingOverrides(doc, overrides) {
    if (!overrides || !overrides.fields || !Array.isArray(doc.records) || !doc.records.length) return;
    var f = overrides.fields;
    var r = doc.records[doc.records.length - 1];
    if (!r) return;
    if (f.problem) r.observation_report.symptom = f.problem;
    if (f.intervention) r.intervention.nursing_measures = [f.intervention];
    if (f.outcome) r.evaluation_education.outcome = f.outcome;
    if (f.education) r.evaluation_education.education = f.education;
    if (f.recordedAt) r.time = f.recordedAt;
    if (f.signature !== undefined) { r.signer = f.signature; r.sign_time = f.signature ? r.sign_time : ""; }
    if (f.temperature) r.vitals.T = f.temperature;
    if (f.heartRate) r.vitals.P = f.heartRate;
    if (f.respiration) r.vitals.R = f.respiration;
    if (f.bloodPressure) r.vitals.BP = f.bloodPressure;
    if (f.spo2) r.vitals.SpO2 = f.spo2;
    if (window.NursingRecords) doc.records[doc.records.length - 1] = window.NursingRecords.normalizeRecord(r, doc.records.length - 1);
  }

  function run() {
    var data = window.QC_DATA;
    var cases = data.cases;
    var items = data.evalSet;
    var rows = [];

    items.forEach(function (item) {
      var base = cases.filter(function (c) { return c.id === item.baseCaseId; })[0];
      if (!base) return;

      var c = item.caseOverrides ? data.deepMerge(base, item.caseOverrides) : base;
      var doc = data.buildDoc(c, item.docType);
      if (item.docOverrides) {
        doc = data.deepMerge(doc, item.docOverrides);
        if (item.docType === "nursing") {
          if (item.docOverrides.fields) doc.records = [];
          else applyNursingOverrides(doc, item.docOverrides);
        }
      }
      var findings = window.QC.run(c, item.docType, doc);

      var used = {};
      var tps = [];
      var fns = [];
      var expected = item.expected || [];

      expected.forEach(function (exp) {
        var found = findings.filter(function (f) {
          return f.ruleId === exp.ruleId && !used[f.id];
        })[0];
        if (found) {
          used[found.id] = true;
          tps.push({ exp: exp, found: found });
        } else {
          fns.push(exp);
        }
      });

      var fps = findings.filter(function (f) { return !used[f.id]; });

      rows.push({
        id: item.id,
        label: item.label,
        clean: !!item.clean,
        docType: item.docType,
        expected: expected.length,
        detected: tps.length,
        fn: fns.length,
        fp: fps.length,
        coreFp: fps.filter(function (f) { return !EXTENSION_RULES[f.ruleId]; }).length,
        findings: findings,
        tps: tps,
        fns: fns,
        fps: fps,
        case: c,
        doc: doc
      });
    });

    var tp = 0, fnTotal = 0, rawFp = 0, coreFp = 0, expectedTotal = 0;
    var extensionFindings = 0;
    var extensionRuleCounts = {};
    var cleanRows = [];
    var rawCleanFp = 0, coreCleanFp = 0;

    rows.forEach(function (r) {
      tp += r.detected;
      fnTotal += r.fn;
      rawFp += r.fp;
      expectedTotal += r.expected;
      r.fps.forEach(function (f) {
        if (EXTENSION_RULES[f.ruleId]) {
          extensionFindings += 1;
          extensionRuleCounts[f.ruleId] = (extensionRuleCounts[f.ruleId] || 0) + 1;
        } else {
          coreFp += 1;
        }
      });
      if (r.clean) {
        cleanRows.push(r);
        rawCleanFp += r.fp;
        coreCleanFp += r.fps.filter(function (f) { return !EXTENSION_RULES[f.ruleId]; }).length;
      }
    });

    var precision = safeDiv(tp, tp + coreFp);
    var recall = safeDiv(tp, tp + fnTotal);
    var f1 = (precision + recall) ? 2 * precision * recall / (precision + recall) : 0;
    var rawPrecision = safeDiv(tp, tp + rawFp);
    var rawF1 = (rawPrecision + recall) ? 2 * rawPrecision * recall / (rawPrecision + recall) : 0;

    var typeMap = {};
    rows.forEach(function (r) {
      r.tps.forEach(function (t) {
        var type = t.exp.type || t.found.errorType || "未分类";
        var row = ensure(typeMap, type);
        row.expected += 1;
        row.tp += 1;
      });
      r.fns.forEach(function (exp) {
        var type = exp.type || "未分类";
        var row = ensure(typeMap, type);
        row.expected += 1;
        row.fn += 1;
      });
      r.fps.filter(function (f) { return !EXTENSION_RULES[f.ruleId]; }).forEach(function (f) {
        var type = f.errorType || "未分类";
        ensure(typeMap, type).fp += 1;
      });
    });

    var byType = Object.keys(typeMap).map(function (k) {
      var t = typeMap[k];
      var p = safeDiv(t.tp, t.tp + t.fp);
      var rr = safeDiv(t.tp, t.tp + t.fn);
      return {
        type: t.type,
        expected: t.expected,
        tp: t.tp,
        fn: t.fn,
        fp: t.fp,
        precision: p,
        recall: rr,
        f1: (p + rr) ? 2 * p * rr / (p + rr) : 0
      };
    }).sort(function (a, b) {
      return b.expected - a.expected || a.type.localeCompare(b.type, "zh");
    });

    var cleanFp = coreCleanFp;

    return {
      rows: rows,
      overall: {
        docs: rows.length,
        cleanDocs: cleanRows.length,
        expected: expectedTotal,
        tp: tp,
        fn: fnTotal,
        fp: coreFp,
        precision: precision,
        recall: recall,
        f1: f1,
        metric_scope: "core: 50条回归集，不含新增10条专科规则的扩展检出"
      },
      raw: {
        docs: rows.length,
        expected: expectedTotal,
        tp: tp,
        fn: fnTotal,
        fp: rawFp,
        precision: rawPrecision,
        recall: recall,
        f1: rawF1,
        metric_scope: "unfiltered: 含新增10条专科规则输出，不用于原50条基线"
      },
      extension: {
        findings: extensionFindings,
        rule_counts: extensionRuleCounts,
        metric_scope: "H06-H10/P06-P10 扩展检出，不参与 P/R"
      },
      clean: {
        docs: cleanRows.length,
        fp: cleanFp,
        raw_fp: rawCleanFp,
        perDoc: safeDiv(cleanFp, cleanRows.length)
      },
      byType: byType,
      generatedAt: new Date().toISOString()
    };
  }

  window.EVAL = {
    run: run,
    pct: pct
  };
})();
