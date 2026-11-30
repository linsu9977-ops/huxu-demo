/* ============================================================
   心内科临床量化规则（C 段）
   依据：docs/K03-规则分层与去重管道-接口设计.md
   特征：tier = clinical，不参与 core 评测（45/46 不受影响）
   数据来源：病例/文书结构化字段（评分、医嘱、时间、记录文本）
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.ClinicalRules = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // 规则元数据（每条都必须带 source/page，便于追溯）
  var RULES = {
    C01: {
      id: "C01", title: "低氧未记录氧疗", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "intervention",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 护理措施", page: "p.144",
      note: "SpO₂<90% 时应给氧；记录须体现氧疗方式与流量，目标 SpO₂≥95%"
    },
    C02: {
      id: "C02", title: "低钾结果未记录观察/处理", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "outcome",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 护理措施", page: "p.145",
      note: "利尿剂治疗期间应观察低钾表现并记录处理"
    },
    C03: {
      id: "C03", title: "BNP 结果未在记录中引用", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "outcome",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 辅助检查", page: "p.141",
      note: "BNP/NT-proBNP 属心衰重点检查，护理记录应引用结果"
    },
    C04: {
      id: "C04", title: "肌钙蛋白升高未记录胸痛/心电图观察", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "observation_report",
      source: "内科护理学（第7版，人卫，2022）冠心病 心肌标志物", page: "p.192",
      note: "ACS 应结合心肌标志物、症状与心电图动态观察"
    },
    C05: {
      id: "C05", title: "6MWT 分级与 NYHA 不一致未说明", tier: "clinical",
      severity: "minor", issueType: "value_mismatch", field: "outcome",
      source: "内科护理学（第7版，人卫，2022）心功能评估", page: "p.141",
      note: "6MWT 分级应与 NYHA 分级对应，差异需说明"
    },
    C06: {
      id: "C06", title: "PCI 术后监护时长不足", tier: "clinical",
      severity: "major", issueType: "time_interval", field: "intervention",
      source: "内科护理学（第7版，人卫，2022）冠状动脉介入性诊断及治疗", page: "p.213",
      note: "PCI 术后应按要求完成心电血压监护"
    },
    C07: {
      id: "C07", title: "洋地黄用药未记录特异性中毒观察", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "observation_report",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 洋地黄护理", page: "p.146",
      note: "洋地黄治疗期间应观察视觉异常（黄视/绿视）、胃肠道反应及血药浓度"
    },
    C08: {
      id: "C08", title: "24 小时出入量正平衡未提示", tier: "clinical",
      severity: "major", issueType: "out_of_range", field: "io24",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 体液过多护理", page: "p.145",
      note: "心衰患者应保持每日出入量负平衡约 500 ml"
    },
    C09: {
      id: "C09", title: "急症/低灌注未记录静脉通路", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "intervention",
      source: "内科护理学（第7版，人卫，2022）第三章 心力衰竭 急性加重抢救配合", page: "p.148",
      note: "急性心衰抢救应迅速开放静脉通道并记录通路建立与维护情况"
    },
    C10: {
      id: "C10", title: "低灌注未记录末梢循环观察", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "observation_report",
      source: "内科护理学（第7版，人卫，2022）第三章 心力衰竭 低血容量表现", page: "p.148",
      note: "低灌注时应观察并记录末梢温度、毛细血管再充盈、皮肤湿冷/花斑"
    },
    C11: {
      id: "C11", title: "低钾未记录富钾饮食宣教", tier: "clinical",
      severity: "minor", issueType: "not_recorded", field: "evaluation_education",
      source: "内科护理学（第7版，人卫，2022）第三章 慢性心衰 电解质平衡护理", page: "p.145",
      note: "口服补钾时应指导多补充含钾丰富食物，并记录宣教与理解情况"
    },
    C12: {
      id: "C12", title: "ACS 未记录卧床要求", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "intervention",
      source: "内科护理学（第7版，人卫，2022）冠心病 急性冠脉综合征 休息与活动", page: "p.195",
      note: "急性冠脉综合征发病 12 小时内应绝对卧床休息，记录须体现卧床要求"
    },
    C13: {
      id: "C13", title: "抗凝治疗未记录 INR/凝血观察", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "observation_report",
      source: "内科护理学（第7版，人卫，2022）冠心病 用药护理与抗凝治疗", page: "p.186、p.193",
      note: "抗凝治疗期间应监测 INR/凝血功能，并观察出血倾向"
    },
    C14: {
      id: "C14", title: "肾功能不全未记录肌酐/肾功监测", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "outcome",
      source: "内科护理学（第7版，人卫，2022）第三章 心力衰竭 辅助检查与监测", page: "p.141",
      note: "心衰治疗期间应监测电解质与肝肾功能，肌酐升高须记录随访"
    },
    C15: {
      id: "C15", title: "肌酐升高/少尿未观察记录", tier: "clinical",
      severity: "major", issueType: "not_recorded", field: "outcome",
      source: "内科护理学（第7版，人卫，2022）第三章 心力衰竭 辅助检查与监测", page: "p.141",
      note: "肌酐升高或 24h 尿量减少时应记录肾功能/尿量观察与报告处理"
    }
  };

  function num(v) {
    if (v === "" || v === null || v === undefined) return NaN;
    var n = Number(v);
    return isFinite(n) ? n : NaN;
  }
  function isBlank(s) {
    return !s || String(s).trim() === "";
  }
  function hasAny(text, terms) {
    return terms.some(function (t) { return String(text || "").indexOf(t) >= 0; });
  }
  function recordText(doc) {
    return ((doc && doc.records) || []).map(function (r) {
      var o = r.observation_report || {}, i = r.intervention || {}, e = r.evaluation_education || {};
      return [o.symptom, o.finding, o.reported_to, o.doctor_feedback,
        (i.nursing_measures || []).join(" "), (i.orders_executed || []).join(" "),
        e.outcome, e.education, e.understanding].filter(Boolean).join(" ");
    }).join(" ");
  }
  function eventText(caseData) {
    return ((caseData && caseData.events) || []).map(function (e) {
      return (e && e.text) || "";
    }).join(" ");
  }
  /* 急性冠脉证据：只有 ACS 谱系（心梗/ACS/不稳定型心绞痛）才适用「发病 12 小时内绝对卧床」要求 */
  var ACUTE_CORONARY_TERMS = ["心肌梗死", "梗死", "ACS", "STEMI", "NSTEMI", "急性冠脉综合征", "不稳定型心绞痛"];
  function isAcuteCoronary(text) {
    return hasAny(text, ACUTE_CORONARY_TERMS);
  }
  function latestVitals(caseData) {
    return (caseData && caseData.vitals && caseData.vitals.latest) || {};
  }
  function isLowPerfusion(v) {
    var sbp = num(v && v.sbp), dbp = num(v && v.dbp);
    return (isFinite(sbp) && sbp < 90) || (isFinite(dbp) && dbp < 60);
  }
  function bpText(v) {
    var parts = [];
    if (isFinite(num(v && v.sbp))) parts.push("SBP " + num(v.sbp) + " mmHg");
    if (isFinite(num(v && v.dbp))) parts.push("DBP " + num(v.dbp) + " mmHg");
    return parts.join("、");
  }
  function makeFinding(caseData, doc, rule, message, suggestion, extra) {
    return Object.assign({
      ruleId: rule.id,
      tier: "clinical",
      source: "clinical",
      caseId: (caseData && caseData.id) || "",
      docType: (doc && doc.docType) || "nursing",
      field: rule.field,
      issueType: rule.issueType,
      severity: rule.severity,
      title: rule.title,
      message: message,
      suggestion: suggestion,
      evidence: { locator: rule.page, factRef: "case.labs" },
      confidence: "high",
      inferred: false
    }, extra || {});
  }

  // C01：记录级时间感知——该条 SpO₂<90% 且 oxygen_therapy 为空，
  // 且该条及之后均无氧疗执行记录，才判未记录氧疗。
  function checkC01(caseData, doc, findings) {
    var records = (doc && doc.records) || [];
    var bad = [];
    records.forEach(function (r, idx) {
      var spo2 = num(r.vitals && r.vitals.SpO2);
      if (!isFinite(spo2) || spo2 >= 90) return;
      if (!isBlank(r.oxygen_therapy)) return;
      var laterO2 = records.some(function (rr, j) {
        if (j === idx) return false;
        if (j < idx) return false;
        return !isBlank(rr.oxygen_therapy);
      });
      if (laterO2) return;
      bad.push({ rid: r.record_id || "", spo2: spo2 });
    });
    if (!bad.length) return;
    var ids = bad.map(function (x) { return x.rid; }).filter(Boolean);
    var minSpo2 = Math.min.apply(null, bad.map(function (x) { return x.spo2; }));
    findings.push({
      ruleId: "C01",
      tier: "clinical",
      source: "clinical",
      caseId: (caseData && caseData.id) || "",
      docType: (doc && doc.docType) || "nursing",
      field: "intervention",
      issueType: "not_recorded",
      severity: RULES.C01.severity,
      title: RULES.C01.title,
      message: "记录 SpO₂ 最低 " + minSpo2 + "%（<90%），但" + (ids.length ? "记录 " + ids.join("、") : "该记录") + "未记录氧疗方式与流量",
      suggestion: "补记氧疗方式（如鼻导管）、流量与给氧后 SpO₂",
      valueSignature: "",
      recordId: ids.length ? ids[0] : "",
      evidence: {
        locator: "records[" + (ids.join(",") || "*") + "].oxygen_therapy",
        recordIds: ids,
        factRef: "records[" + (ids.join(",") || "*") + "].vitals.SpO2"
      },
      confidence: "high"
    });
  }
  // C02：低钾结果，但记录没有针对低钾的观察/处理词（“电解质”不算）
  function checkC02(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.potassium;
    if (!lab || lab.flag !== "low") return;
    var text = recordText(doc);
    if (hasAny(text, ["血钾", "低钾", "补钾"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C02,
      "检验报告提示血钾低值（" + lab.value + " " + (lab.unit || "") + "），记录未见血钾/低钾/补钾相关观察或处理。",
      "结合血钾结果记录低钾表现观察（乏力、腹胀、肠鸣音）与补钾执行情况。",
      { evidence: { locator: "case.labs.potassium", factRef: "case.labs.potassium" } }));
  }

  // C03：BNP 高值，但记录没有引用 BNP/脑钠肽/利钠肽（“心衰/水肿”不算）
  function checkC03(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.bnp;
    if (!lab || lab.flag !== "high") return;
    var text = recordText(doc);
    if (hasAny(text, ["BNP", "脑钠肽", "利钠肽"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C03,
      "检验报告提示 BNP 高值（" + lab.value + " " + (lab.unit || "") + "），记录未引用该结果。",
      "在护理记录中引用 BNP 结果，并记录心衰相关观察（呼吸困难、水肿、出入量）。",
      { evidence: { locator: "case.labs.bnp", factRef: "case.labs.bnp" } }));
  }

  // C04：肌钙蛋白高值，但记录没有胸痛/心电图/ST段观察
  function checkC04(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.ctni;
    if (!lab || lab.flag !== "high") return;
    var text = recordText(doc);
    if (hasAny(text, ["肌钙蛋白", "心电图", "ST段"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C04,
      "检验报告提示肌钙蛋白高值（" + lab.value + " " + (lab.unit || "") + "），记录未见胸痛/心电图/ST段观察。",
      "补充胸痛/胸闷、心电图监测记录，并注明已报告医师。",
      { evidence: { locator: "case.labs.ctni", factRef: "case.labs.ctni" } }));
  }

  // C05：6MWT 分级与 NYHA 不一致，且记录没有活动耐量说明
  function checkC05(caseData, doc, findings) {
    var exam = caseData && caseData.exams && caseData.exams.sixmwt;
    var value = exam && num(exam.value);
    if (!isFinite(value)) return;
    var nyhaText = String(caseData.assessments && caseData.assessments.nyha || "");
    var nyha = /IV/.test(nyhaText) ? 4 : /III/.test(nyhaText) ? 3 : /II/.test(nyhaText) ? 2 : /I/.test(nyhaText) ? 1 : null;
    if (!nyha) return;
    var match = value < 150 ? nyha === 4 : (value <= 450 ? nyha === 3 : (nyha === 1 || nyha === 2));
    if (match) return;
    var text = recordText(doc);
    if (hasAny(text, ["6分钟步行", "6MWT", "活动耐量"])) return;
    var grade = value < 150 ? "重" : (value <= 450 ? "中" : "轻");
    findings.push(makeFinding(caseData, doc, RULES.C05,
      "6MWT " + value + " m（" + grade + "）与 NYHA " + nyhaText + " 分级不一致，记录未说明差异或补充活动耐量评估。",
      "说明 6MWT 与 NYHA 分级差异的原因，或补充活动耐量评估。",
      { evidence: { locator: "case.exams.sixmwt", factRef: "case.exams.sixmwt" } }));
  }

  // C06：PCI 术后监护结束时间存在但不足 24h；monitor_end_at 缺失必须跳过
  function checkC06(caseData, doc, findings) {
    var p = caseData && caseData.procedure;
    if (!p || !p.monitor_end_at) return;
    var start = p.return_at || p.time;
    if (!start) return;
    var hours = (new Date(p.monitor_end_at) - new Date(start)) / 3600000;
    if (!isFinite(hours) || hours >= 24) return;
    findings.push(makeFinding(caseData, doc, RULES.C06,
      "PCI 术后监护记录约 " + hours.toFixed(1) + " 小时，少于 24 小时。",
      "按术后要求补足心电血压监护并记录时长。",
      { evidence: { locator: "case.procedure.monitor_end_at", factRef: "case.procedure.monitor_end_at" } }));
  }

  // C07：有洋地黄类医嘱，但记录未体现特异性中毒表现观察（视觉/胃肠道/血药浓度）
  function checkC07(caseData, doc, findings) {
    var orders = (caseData && caseData.orders) || [];
    var hit = orders.some(function (o) {
      return hasAny(o && o.content, ["地高辛", "洋地黄", "西地兰"]);
    });
    if (!hit) return;
    var text = recordText(doc);
    if (hasAny(text, ["黄视", "绿视", "视力模糊", "恶心", "呕吐", "食欲下降", "厌食", "血药浓度", "地高辛浓度"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C07,
      "使用洋地黄类药物，但记录未体现特异性中毒表现观察（视觉异常、胃肠道反应）",
      "记录黄视/绿视、恶心呕吐、食欲变化及血药浓度；异常时立即报告医师",
      { evidence: { locator: "case.orders", factRef: "case.orders" } }));
  }

  // C08：io24 存在且 >=20h，入量-出量 >=500ml，记录未提示液体潴留/正平衡
  function checkC08(caseData, doc, findings) {
    var io = caseData && caseData.io24;
    if (!io) return;
    var hours = num(io.hours), intake = num(io.intake), output = num(io.output);
    if (!isFinite(hours) || hours < 20) return;
    if (!isFinite(intake) || !isFinite(output)) return;
    var diff = intake - output;
    if (diff < 500) return;
    var text = recordText(doc);
    if (hasAny(text, ["负平衡", "正平衡", "入量大于出量", "液体潴留", "水肿加重"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C08,
      "24 小时入量 " + intake + " ml、出量 " + output + " ml，正平衡 " + diff + " ml，记录未提示液体潴留或处理",
      "结合体重、水肿与呼吸困难记录液体潴留，并按需报告医师",
      {
        valueSignature: "io24=" + diff,
        recordId: "",
        evidence: { locator: "case.io24", factRef: "case.io24" }
      }));
  }

  // C09：SBP<90 或 DBP<60（低灌注），记录不含静脉通路相关词
  function checkC09(caseData, doc, findings) {
    var v = latestVitals(caseData);
    if (!isLowPerfusion(v)) return;
    var text = recordText(doc);
    if (hasAny(text, ["静脉通路", "静脉通道", "留置针", "外周静脉"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C09,
      "血压 " + bpText(v) + " 提示低灌注，记录未见静脉通路（静脉通道/留置针/外周静脉）建立或维护。",
      "及时记录静脉通路建立部位、方式与通畅情况，保障急救给药通道。",
      { evidence: { locator: "case.vitals.latest", factRef: "case.vitals.latest" } }));
  }

  // C10：低灌注，记录不含末梢循环观察词
  function checkC10(caseData, doc, findings) {
    var v = latestVitals(caseData);
    if (!isLowPerfusion(v)) return;
    var text = recordText(doc);
    if (hasAny(text, ["末梢", "皮温", "毛细血管", "花斑", "湿冷", "肢端"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C10,
      "血压 " + bpText(v) + " 提示低灌注，记录未见末梢循环观察（末梢温度、毛细血管再充盈、花斑/湿冷）。",
      "补充末梢温度、毛细血管再充盈时间、皮肤颜色与花斑观察记录。",
      { evidence: { locator: "case.vitals.latest", factRef: "case.vitals.latest" } }));
  }

  // C11：血钾低值，记录不含富钾饮食宣教词
  function checkC11(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.potassium;
    if (!lab || lab.flag !== "low") return;
    var text = recordText(doc);
    if (hasAny(text, ["富钾", "橙汁", "香蕉", "枣", "含钾食物"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C11,
      "检验提示血钾 " + lab.value + " " + (lab.unit || "") + "（低钾），记录未见富钾饮食宣教（含钾丰富食物）。",
      "结合医嘱进行富钾饮食宣教（如橙汁、香蕉、枣等含钾丰富食物），并记录患者理解情况。",
      { evidence: { locator: "case.labs.potassium", factRef: "case.labs.potassium" } }));
  }

  // C12：急性冠脉综合征（ACS）病程，记录不含卧床要求；稳定型心绞痛不适用
  function checkC12(caseData, doc, findings) {
    var scenario = caseData && caseData.scenario;
    if (scenario !== "CHD" && scenario !== "PCI") return;
    var diagnosis = String((caseData && caseData.diagnosis) || "");
    if (hasAny(diagnosis, ["稳定型心绞痛"])) return;
    var text = recordText(doc);
    if (!isAcuteCoronary(diagnosis + " " + eventText(caseData) + " " + text)) return;
    if (hasAny(text, ["卧床", "绝对卧床", "12小时", "12h"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C12,
      "诊断/病程提示急性冠脉综合征，记录未体现发病 12 小时内绝对卧床要求。",
      "补充卧床/绝对卧床要求及活动限制的落实与宣教记录。",
      { evidence: { locator: "case.diagnosis/case.events", factRef: "case.diagnosis" } }));
  }

  // C13：有抗凝医嘱，记录不含 INR/凝血功能观察词
  function checkC13(caseData, doc, findings) {
    var orders = (caseData && caseData.orders) || [];
    var hit = null;
    orders.some(function (o) {
      if (o && hasAny(o.content, ["华法林", "达比加群", "利伐沙班", "抗凝"])) { hit = o; return true; }
      return false;
    });
    if (!hit) return;
    var text = recordText(doc);
    if (hasAny(text, ["INR", "凝血", "APTT"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C13,
      "医嘱「" + hit.content + "」为抗凝治疗，记录未见 INR/凝血功能（APTT）监测与出血观察。",
      "按医嘱监测 INR/APTT，并记录牙龈、皮肤、消化道等出血倾向观察。",
      { evidence: { locator: "case.orders", factRef: "case.orders" } }));
  }

  // C14：肌酐高值，记录不含肌酐/肾功能监测词
  function checkC14(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.creatinine;
    if (!lab || lab.flag !== "high") return;
    var text = recordText(doc);
    if (hasAny(text, ["肌酐", "肾功能", "肾功"])) return;
    findings.push(makeFinding(caseData, doc, RULES.C14,
      "检验提示肌酐升高（" + lab.value + " " + (lab.unit || "") + "），记录未见肌酐/肾功能监测与随访。",
      "结合医嘱记录肌酐复查与肾功能监测结果，关注利尿剂/洋地黄用药安全性。",
      { evidence: { locator: "case.labs.creatinine", factRef: "case.labs.creatinine" } }));
  }

  // C15：肌酐高值或 24h 尿量 <400ml，记录未体现肌酐/肾功能/尿量/少尿观察
  function checkC15(caseData, doc, findings) {
    var lab = caseData && caseData.labs && caseData.labs.creatinine;
    var creatinineHigh = !!(lab && lab.flag === "high");
    var io = (caseData && (caseData.io24 || caseData.io)) || null;
    var urine = io ? num(io.urine !== undefined ? io.urine : io.output) : NaN;
    var oliguria = isFinite(urine) && urine > 0 && urine < 400;
    if (!creatinineHigh && !oliguria) return;
    var text = recordText(doc);
    if (hasAny(text, ["肌酐", "肾功能", "肾功", "尿量", "少尿"])) return;
    var reason = creatinineHigh
      ? "检验提示肌酐升高（" + lab.value + " " + (lab.unit || "") + "）"
      : "24h 尿量 " + urine + " ml（<400ml）";
    findings.push(makeFinding(caseData, doc, RULES.C15,
      reason + "，记录未见肌酐/肾功能/尿量/少尿相关观察或报告。",
      "记录尿量、肌酐/肾功能复查结果及水肿、电解质等观察；异常时记录报告医师与处理。",
      { evidence: { locator: "case.labs.creatinine/case.io", factRef: "case.labs.creatinine" } }));
  }

  var CHECKERS = {
    C01: checkC01, C02: checkC02, C03: checkC03, C04: checkC04,
    C05: checkC05, C06: checkC06, C07: checkC07, C08: checkC08,
    C09: checkC09, C10: checkC10, C11: checkC11, C12: checkC12,
    C13: checkC13, C14: checkC14, C15: checkC15
  };

  // 对某个病例的某类文书运行全部临床规则
  function run(caseData, docType, docOverride) {
    var type = docType || "nursing";
    var doc = docOverride || (caseData && caseData.documents && caseData.documents[type]);
    var findings = [];
    Object.keys(CHECKERS).forEach(function (id) {
      CHECKERS[id](caseData, doc, findings);
    });
    return {
      findings: findings,
      ruleIds: Object.keys(RULES),
      docType: type,
      version: "1.0.0"
    };
  }

  return { RULES: RULES, run: run, version: "1.0.0" };
});