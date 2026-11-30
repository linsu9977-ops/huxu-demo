/* 研究阶段护理病历结构化分析器 · 零依赖 · 仅处理模拟文本 */
(function () {
  "use strict";

  var MODULES = [
    { key: "base", name: "基础信息", re: /姓名|性别|年龄|床号|住院号|科室|入院时间/ },
    { key: "admission", name: "入院评估", re: /入院护理评估|入院评估|过敏史|身体评估|既往史/ },
    { key: "risk", name: "风险评估", re: /Braden|Morse|Barthel|GCS|NRS2002|Caprini|风险评估|跌倒风险|压疮风险/ },
    { key: "problem", name: "护理问题/计划", re: /护理问题|护理诊断|护理计划|观察要点/ },
    { key: "first", name: "首次护理记录", re: /首次护理记录|首次记录/ },
    { key: "dynamic", name: "动态护理记录", re: /病情观察|护理记录|生命体征|意识|SpO2|血氧/ },
    { key: "orders", name: "医嘱执行", re: /执行医嘱|医嘱执行|执行时间|执行者|给药|输液|吸氧/ },
    { key: "vitals", name: "生命体征", re: /体温|T\s*[:：]|心率|P\s*[:：]|呼吸|R\s*[:：]|血压|BP|SpO2|血氧/ },
    { key: "special", name: "专项记录", re: /导管|引流|穿刺点|桡动脉|制动|皮肤|压疮|氧疗/ },
    { key: "education", name: "健康教育", re: /健康教育|健康宣教|宣教|回授/ },
    { key: "discharge", name: "出院指导/小结", re: /出院指导|出院小结|复诊|警示症状/ },
    { key: "handover", name: "交接/转科/手术", re: /交接|交班|转科|手术|术前|术后/ }
  ];

  var CONTEXT = [
    { key: "dyspnea", name: "呼吸困难/气促", re: /呼吸困难|气促|端坐呼吸|夜间阵发性|不能平卧/ },
    { key: "edema", name: "水肿/体重", re: /水肿|体重|液体潴留/ },
    { key: "rhythm", name: "心率/心律", re: /心率|心律|房颤|心悸/ },
    { key: "bp", name: "血压", re: /血压|BP\b/ },
    { key: "spo2", name: "血氧", re: /SpO2|血氧|氧疗|吸氧/ },
    { key: "activity", name: "活动耐力", re: /活动耐力|活动后|NYHA|休息|活动指导/ },
    { key: "io", name: "出入量", re: /出入量|尿量|液体限制|限液/ },
    { key: "skin", name: "皮肤/压力性损伤", re: /皮肤|压红|压疮|Braden|翻身/ },
    { key: "medication", name: "用药反应/出血", re: /双抗|抗血小板|出血|瘀斑|黑便|血尿|药物/ },
    { key: "chest", name: "胸痛/胸闷", re: /胸痛|胸闷|心前区|心肌缺血/ },
    { key: "access", name: "穿刺点/制动", re: /穿刺点|桡动脉|制动|远端循环|血肿/ },
    { key: "education", name: "健康指导/依从性", re: /健康教育|宣教|理解|依从|复诊/ }
  ];

  function oneLine(text, label) {
    var re = new RegExp("(?:^|[\\n\\s，,；;])(?:" + label + ")\\s*[：:]\\s*([^\\n]+)", "i");
    var m = String(text || "").match(re);
    return m ? m[1].trim() : "";
  }

  function fieldLine(text, label) {
    var v = oneLine(text, label);
    if (!v) return "";
    return v.split(/\s+(?=(?:性别|年龄|科室|床号|住院号)\s*[：:])/)[0].trim();
  }

  function parseVitals(text) {
    var line = oneLine(text, "生命体征");
    function n(re, fallback) {
      var m = line.match(re);
      return m ? Number(m[1]) : fallback;
    }
    var bp = line.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    return {
      text: line,
      temp: n(/(?:^|[,\s，；])(?:T|体温)\s*([0-9.]+)/i, 0),
      hr: n(/(?:^|[,\s，；])(?:P|HR|脉搏)\s*([0-9]+)/i, 0),
      rr: n(/(?:^|[,\s，；])(?:R|RR|呼吸)\s*([0-9]+)/i, 0),
      sbp: bp ? Number(bp[1]) : 0,
      dbp: bp ? Number(bp[2]) : 0,
      spo2: n(/(?:SpO2|血氧饱和度|血氧)\s*([0-9.]+)/i, 0)
    };
  }

  function toDate(s) {
    var m = String(s || "").match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    return isNaN(d.getTime()) ? null : d;
  }

  function iso(d) {
    function p(n) { return String(n).padStart(2, "0"); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function moduleStatus(text) {
    return MODULES.map(function (m) {
      var has = m.re.test(text);
      return { key: m.key, name: m.name, status: has ? "present" : "missing" };
    });
  }

  function extractFields(text) {
    var admission = oneLine(text, "入院时间");
    var recorded = oneLine(text, "记录时间");
    var signature = oneLine(text, "护士签名") || oneLine(text, "签名");
    var v = parseVitals(text);
    var defs = [
      ["base", "姓名", fieldLine(text, "姓名"), recorded, signature],
      ["base", "性别", fieldLine(text, "性别"), recorded, signature],
      ["base", "年龄", fieldLine(text, "年龄"), recorded, signature],
      ["base", "床号", fieldLine(text, "床号"), recorded, signature],
      ["base", "住院号", fieldLine(text, "住院号"), recorded, signature],
      ["base", "科室", fieldLine(text, "科室"), recorded, signature],
      ["admission", "入院时间", admission, admission, signature],
      ["admission", "过敏史", oneLine(text, "过敏史"), recorded, signature],
      ["risk", "Braden", oneLine(text, "Braden"), recorded, signature],
      ["risk", "Morse", oneLine(text, "Morse"), recorded, signature],
      ["risk", "NRS2002", oneLine(text, "NRS2002"), recorded, signature],
      ["problem", "护理问题", oneLine(text, "护理问题"), recorded, signature],
      ["problem", "护理计划", oneLine(text, "护理计划") || oneLine(text, "护理措施"), recorded, signature],
      ["dynamic", "意识", oneLine(text, "意识"), recorded, signature],
      ["vitals", "生命体征", v.text, recorded, signature],
      ["vitals", "体温", v.temp ? String(v.temp) : "", recorded, signature],
      ["vitals", "心率", v.hr ? String(v.hr) : "", recorded, signature],
      ["vitals", "呼吸", v.rr ? String(v.rr) : "", recorded, signature],
      ["vitals", "血压", v.sbp && v.dbp ? (v.sbp + "/" + v.dbp) : "", recorded, signature],
      ["vitals", "SpO2", v.spo2 ? String(v.spo2) : "", recorded, signature],
      ["special", "氧疗", oneLine(text, "氧疗"), recorded, signature],
      ["special", "皮肤", oneLine(text, "皮肤"), recorded, signature],
      ["special", "导管", oneLine(text, "导管"), recorded, signature],
      ["dynamic", "病情观察", oneLine(text, "病情观察"), recorded, signature],
      ["dynamic", "报告医师", oneLine(text, "报告医师"), recorded, signature],
      ["orders", "执行医嘱", oneLine(text, "执行医嘱"), recorded, signature],
      ["dynamic", "效果评价", oneLine(text, "效果评价") || oneLine(text, "护理结果"), recorded, signature],
      ["education", "健康教育", oneLine(text, "健康教育"), recorded, signature],
      ["dynamic", "护士签名", signature, recorded, signature]
    ];
    return defs.map(function (x) {
      var value = x[2] || "";
      var flags = [];
      var status = "specific";
      if (!value) {
        flags.push("empty");
        status = "empty";
      } else if (/大概|可能|估计|差不多|应该是|似乎|未见异常|不详|正常|稳定/.test(value)) {
        flags.push("vague");
        status = "vague";
      }
      return {
        module: x[0], label: x[1], value: value,
        time: x[3] || "", recorder: x[4] || "",
        flags: flags, status: status
      };
    });
  }

  function buildTimeline(text) {
    var events = [];
    String(text || "").split("\n").forEach(function (line) {
      var m = line.match(/^\s*(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})\s*[，,、:：\-]?\s*(.+)$/);
      if (m) events.push({ time: m[1].replace(" ", "T"), event: m[2].trim(), source: "line" });
    });
    var labels = ["入院时间", "记录时间", "报告医师", "执行医嘱", "效果评价", "健康教育"];
    labels.forEach(function (label) {
      var v = oneLine(text, label);
      if (v) {
        var tm = v.match(/(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})/);
        events.push({ time: tm ? tm[1].replace(" ", "T") : "", event: label + "：" + v, source: "field" });
      }
    });
    return events.sort(function (a, b) {
      var da = toDate(a.time), db = toDate(b.time);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da - db;
    });
  }

  function contextFindings(text) {
    return CONTEXT.map(function (c) {
      var m = String(text || "").match(c.re);
      return { key: c.key, name: c.name, found: !!m, evidence: m ? m[0] : "" };
    });
  }

  function inferModule(ruleId) {
    var p = String(ruleId || "").charAt(0);
    if (p === "A") return "入院评估";
    if (p === "N") return "动态护理记录";
    if (p === "E") return "健康教育";
    if (p === "H") return "心衰专项";
    if (p === "P") return "PCI 专项";
    if (p === "D") return "出院指导";
    return "护理记录";
  }

  function ruleBasis(ruleId) {
    try {
      var meta = (window.KB && window.KB.ruleMeta || []).filter(function (m) { return m.rule_id === ruleId; })[0];
      if (!meta) return "未找到规则注解，需人工复核";
      var refs = (meta.citation_refs || []).map(function (id) {
        var c = (window.KB.citations || []).filter(function (x) { return x.id === id; })[0];
        return c ? (c.title + " · " + c.locator) : id;
      });
      return refs.length ? refs.join("；") : "规则已定义，但未绑定引用";
    } catch (e) { return "引用解析失败，需人工复核"; }
  }

  function makeIssue(module, time, ruleId, evidence, defect, suggestion, crossModule, defectType) {
    return {
      module: module, time: time || "时间未填", ruleId: ruleId,
      evidence: evidence || "文本中未找到对应字段",
      defect: defect, suggestion: suggestion,
      defect_type: defectType || "record_missing",
      manualReview: true, crossModule: !!crossModule,
      boundary: "仅基于当前护理记录文本；不认定护士失职、医疗事故或护理责任。",
      basis: ruleBasis(ruleId)
    };
  }

  function analyze(text, opts) {
    opts = opts || {};
    var t = String(text || "");
    var v = parseVitals(t);
    var signature = fieldLine(t, "护士签名") || fieldLine(t, "签名");
    var recorded = oneLine(t, "记录时间");
    var admission = oneLine(t, "入院时间");
    var modules = moduleStatus(t);
    var fields = extractFields(t);
    var timeline = buildTimeline(t);
    var context = contextFindings(t);
    var loops = [];
    var issues = [];

    var observe = oneLine(t, "病情观察") || oneLine(t, "生命体征");
    var report = oneLine(t, "报告医师");
    var execute = oneLine(t, "执行医嘱") || oneLine(t, "护理措施");
    var evaluate = oneLine(t, "效果评价") || oneLine(t, "护理结果");
    var educate = oneLine(t, "健康教育");
    var missing = [];
    if (!report) missing.push("报告医师");
    if (!execute) missing.push("执行医嘱");
    if (!evaluate) missing.push("效果评价");
    if (!educate) missing.push("健康教育");
    loops.push({
      chain: "观察—报告—执行—评价—宣教",
      observation: observe || "未找到",
      report: report || "未找到",
      execution: execute || "未找到",
      evaluation: evaluate || "未找到",
      education: educate || "未找到",
      status: missing.length ? "partial" : "closed",
      missing: missing
    });

    (opts.findings || []).forEach(function (f) {
      issues.push(makeIssue(
        inferModule(f.ruleId),
        recorded,
        f.ruleId,
        f.span || f.message || "",
        f.title,
        f.suggestion || "请核对原始记录并补充。",
        false,
        f.errorType === "前后矛盾" ? "contradiction" : (f.errorType === "时限错误" ? "time_anomaly" : "record_missing")
      ));
    });

    function addIf(condition, module, ruleId, evidence, defect, suggestion, cross) {
      if (condition) issues.push(makeIssue(module, recorded, ruleId, evidence, defect, suggestion, cross));
    }
    addIf(!fieldLine(t, "姓名"), "基础信息", "A01", "未找到姓名", "基础身份信息缺失", "补充姓名、床号、住院号等基础信息。", true, "record_missing");
    addIf(!fieldLine(t, "性别") || !fieldLine(t, "年龄"), "基础信息", "A01", "性别或年龄缺失", "患者基本资料不完整", "补充性别、年龄，并与住院号核对。", true, "record_missing");
    addIf(!oneLine(t, "入院时间"), "基础信息", "A02", "未找到入院时间", "入院时间缺失", "补录入院时间，并核对首次记录时限。", true, "record_missing");
    addIf(!oneLine(t, "记录时间"), "动态护理记录", "N01", "未找到记录时间", "记录时间缺失", "补充记录时间，精确到分钟。", false, "time_anomaly");
    addIf(!v.temp && !v.hr && !v.rr && !v.sbp, "生命体征", "N18", "未找到生命体征", "护理记录未引用生命体征", "补充 T/P/R/BP/SpO2 及测量时间。", false, "record_missing");
    addIf(!signature, "动态护理记录", "N03", "未找到护士签名", "护理记录签名缺失", "由完成记录的护士签全名。", false, "signature_missing");
    addIf(!oneLine(t, "护理问题"), "护理问题/计划", "N02", "未找到护理问题", "护理问题/计划缺失", "补充主要护理问题及优先级。", true, "record_missing");
    addIf(!oneLine(t, "报告医师"), "动态护理记录", "N02", "未找到报告医师记录", "异常变化未体现报告医师", "补充报告时间、报告对象与医师意见；若在医生记录中，标注跨模块核实。", true, "loop_incomplete");
    addIf(!oneLine(t, "执行医嘱"), "医嘱执行", "N17", "未找到执行医嘱记录", "医嘱执行链缺失", "补充执行时间、执行者及关键参数；需与医嘱系统核对。", true, "loop_incomplete");
    addIf(!oneLine(t, "效果评价"), "动态护理记录", "N02", "未找到效果评价", "措施后效果未评价", "补充症状、体征或指标变化及不良反应。", false, "loop_incomplete");
    addIf(!oneLine(t, "健康教育"), "健康教育", "E04", "未找到健康教育记录", "健康教育要点缺失", "补充教育对象、内容、方法和理解程度。", false, "education_vague");
    addIf(!/Braden|Morse|NRS2002|风险评估/.test(t), "风险评估", "A06", "未找到风险评估", "风险筛查未体现", "补充 Braden、Morse、NRS2002 等评估结果；需与评估单核对。", true, "assessment_measure_mismatch");

    var boundary = [
      "本分析只基于当前护理记录文本，不能替代对医嘱系统、医生病程记录和其他护理模块的核查。",
      "若异常变化可能记录在医生病程、医嘱执行单或专项评估单中，应标注“需跨模块核实”。",
      "疑似问题仅提示可能缺陷，不认定护士失职、医疗事故或临床责任。",
      "本工具仅用于模拟病例和研究阶段演示，不构成诊断、处方、剂量建议或临床决策。"
    ];

    return {
      modules: modules,
      fields: fields,
      timeline: timeline,
      context: context,
      loops: loops,
      issues: issues,
      boundary: boundary,
      parsed: {
        admission: admission, recordedAt: recorded,
        signature: signature, vitals: v
      }
    };
  }

  window.NursingAnalyzer = { analyze: analyze, MODULES: MODULES };
})();
