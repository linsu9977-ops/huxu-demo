/* ============================================================
   护理文书智能质控助手 · 纯前端演示版
   规则引擎：确定性检查 + 本地模板生成 + 引用/事实验证
   所有规则均可在“项目说明 → 规则库”中查看。
   ============================================================ */
(function () {
  "use strict";

  var SEV_LABEL = { critical: "阻断", major: "重要", minor: "提示" };

  /* ---------- 规则元数据 ---------- */
  var RULES = {
    A01: { title: "入院评估必填项缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "《病历书写基本规范》；本院入院护理评估单（示例）" },
    A02: { title: "入院评估超时", category: "时限性", severity: "major", errorType: "时限错误", source: "《护理分级》WS/T 431-2013；本院护理文书时限要求（示例默认 8 小时）" },
    A03: { title: "入院评估签名缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "《病历书写基本规范》签名要求" },
    A04: { title: "生命体征数值异常", category: "数值与单位", severity: "major", errorType: "数值错误", source: "生命体征合理范围；低氧风险护理提示" },
    A05: { title: "过敏史与记录内容冲突", category: "逻辑性", severity: "critical", errorType: "前后矛盾", source: "患者安全目标；过敏史核对要求" },
    A06: { title: "跌倒高风险未记录预防措施", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "跌倒风险评估与预防护理常规" },
    A07: { title: "压力性损伤高风险未记录预防措施", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "压力性损伤预防护理常规" },
    A08: { title: "营养风险未记录干预", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "NRS2002 营养风险筛查相关护理要求" },
    A09: { title: "疼痛评分较高未记录疼痛护理", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "疼痛评估与护理常规" },

    N01: { title: "首次护理记录超时", category: "时限性", severity: "major", errorType: "时限错误", source: "《护理分级》WS/T 431-2013；本院护理文书时限要求（示例默认 8 小时）" },
    N02: { title: "护理记录 PIO 必填项缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "护理记录书写规范；PIO 记录要求" },
    N03: { title: "护理记录签名缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "《病历书写基本规范》签名要求" },
    N04: { title: "疼痛描述与评分矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "疼痛评估记录一致性要求" },
    N05: { title: "体温描述与数值矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "生命体征记录一致性要求" },
    N06: { title: "血压描述与数值矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "生命体征记录一致性要求" },
    N07: { title: "血氧描述与数值矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "生命体征记录一致性要求" },
    N08: { title: "水肿描述与体重变化矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "心力衰竭液体潴留观察要点" },
    N09: { title: "尿量描述与出入量矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "出入量记录一致性要求" },
    N10: { title: "出入量合计与分项不一致", category: "数值与单位", severity: "major", errorType: "数值错误", source: "出入量记录核对要求" },
    N11: { title: "心力衰竭护理要点缺失", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "《中国心力衰竭诊断和治疗指南》护理相关要点；《内科护理学》心力衰竭护理章节" },
    N12: { title: "PCI 术后护理要点缺失", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "PCI 术后护理常规；急性冠脉综合征相关指南护理要点" },
    N13: { title: "出现诊断性结论", category: "安全边界", severity: "critical", errorType: "越界内容", source: "项目安全边界规则；《病历书写基本规范》" },
    N14: { title: "药物剂量缺少医嘱依据或出现处方建议", category: "安全边界", severity: "critical", errorType: "越界内容", source: "项目安全边界规则；医嘱执行与核对制度" },
    N15: { title: "模糊表述", category: "规范性", severity: "minor", errorType: "表述不规范", source: "护理文书客观、准确书写要求" },
    N16: { title: "记录时间格式不规范", category: "规范性", severity: "minor", errorType: "表述不规范", source: "《病历书写基本规范》时间记录要求" },
    N17: { title: "记录中的药物未在医嘱中找到", category: "一致性", severity: "major", errorType: "与医嘱不一致", source: "医嘱执行与核对制度" },
    N18: { title: "护理记录未引用生命体征", category: "完整性", severity: "minor", errorType: "指南要点缺失", source: "护理记录完整性要求" },
    N19: { title: "低氧未记录氧疗或处理", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "低氧血症护理观察要点" },
    N20: { title: "出血观察前后矛盾", category: "逻辑性", severity: "major", errorType: "前后矛盾", source: "PCI 术后穿刺点与出血观察要求" },
    N21: { title: "护理级别-生命体征记录频次不合规", category: "时限性", severity: "major", errorType: "时限错误", source: "《基础护理学》第7版 p.192；《护理分级》WS/T 431-2013" },
    N22: { title: "体温单/生命体征必填项缺失", category: "完整性", severity: "minor", errorType: "必填遗漏", source: "《基础护理学》第7版 p.192" },
    N23: { title: "输液泵速度未记录", category: "完整性", severity: "major", errorType: "指南要点缺失", source: "《基础护理学》第7版 p.366–370" },
    N24: { title: "静脉输液通路/穿刺点未记录观察", category: "完整性", severity: "major", errorType: "指南要点缺失", source: "《基础护理学》第7版 p.366–370" },
    N25: { title: "医嘱复查未执行记录", category: "完整性", severity: "major", errorType: "指南要点缺失", source: "《基础护理学》第7版 p.192；《健康评估》第5版 p.375–382" },
    N26: { title: "护理级别变更未记录", category: "完整性", severity: "minor", errorType: "指南要点缺失", source: "《基础护理学》第7版 p.192；《护理分级》WS/T 431-2013" },
    N27: { title: "吸氧记录不完整（流量/给氧后 SpO₂）", category: "完整性", severity: "major", errorType: "指南要点缺失", source: "《基础护理学》第7版 p.192；《内科护理学》第7版 p.144" },
    N28: { title: "血管活性药泵入前后血压未记录", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "《内科护理学》第7版 p.148；《基础护理学》第7版 p.366–370" },

    E01: { title: "健康教育记录必填项缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "患者健康教育记录规范；本院健康教育记录模板（示例）" },
    E02: { title: "健康教育记录签名缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "《病历书写基本规范》签名要求" },
    E03: { title: "健康教育时间格式不规范", category: "规范性", severity: "minor", errorType: "表述不规范", source: "《病历书写基本规范》时间记录要求" },
    E04: { title: "健康教育要点缺失", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心衰/PCI 健康教育要点（学习摘要）" },
    E05: { title: "患者理解程度未记录", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "患者健康教育记录规范；回授法要求" },
    E06: { title: "健康教育出现越界内容", category: "安全边界", severity: "critical", errorType: "越界内容", source: "项目安全边界规则" },
    E07: { title: "健康教育模糊表述", category: "规范性", severity: "minor", errorType: "表述不规范", source: "护理文书客观、准确书写要求" },

    H01: { title: "心衰未记录端坐呼吸/夜间阵发性呼吸困难", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心力衰竭护理观察要点（学习摘要）" },
    H02: { title: "NYHA III/IV 未记录活动与休息指导", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心力衰竭护理与活动指导要点（学习摘要）" },
    H03: { title: "利尿剂未标注医嘱依据", category: "一致性", severity: "major", errorType: "与医嘱不一致", source: "医嘱执行与核对制度" },
    H04: { title: "体重短期增加未提示液体潴留", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心力衰竭容量管理观察要点（学习摘要）" },
    H05: { title: "体重测量条件未记录", category: "规范性", severity: "minor", errorType: "表述不规范", source: "心力衰竭每日体重监测规范（学习摘要）" },
    H06: { title: "呼吸困难/SpO2 闭环不完整", category: "指南符合性", severity: "major", errorType: "闭环未形成", source: "心力衰竭呼吸困难与氧疗护理要点" },
    H07: { title: "水肿/体重/出入量闭环不完整", category: "指南符合性", severity: "major", errorType: "闭环未形成", source: "心力衰竭容量管理护理要点" },
    H08: { title: "活动耐力评估与指导缺失", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "心力衰竭活动与休息指导要点" },
    H09: { title: "心率心律异常观察不完整", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心力衰竭心率心律观察要点" },
    H10: { title: "皮肤受压风险措施与评价缺失", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "压力性损伤预防护理常规" },

    P01: { title: "穿刺点未记录远端肢体循环", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "PCI 术后穿刺点与肢体循环观察要求" },
    P02: { title: "双抗治疗未记录出血观察", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "PCI 术后抗血小板治疗观察要点" },
    P03: { title: "穿刺点异常未记录报告/处理", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "PCI 术后穿刺点异常处理要求" },
    P04: { title: "饮水/水化未记录尿量/尿色", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "PCI 术后水化与尿量观察要点" },
    P05: { title: "术侧制动未记录时间/解除", category: "规范性", severity: "minor", errorType: "表述不规范", source: "PCI 术后制动与活动护理常规" },
    P06: { title: "胸痛胸闷闭环不完整", category: "指南符合性", severity: "major", errorType: "闭环未形成", source: "冠心病胸痛观察与护理要点" },
    P07: { title: "心率心律/血压异常观察不完整", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "冠心病生命体征观察要点" },
    P08: { title: "PCI 穿刺点闭环不完整", category: "指南符合性", severity: "major", errorType: "闭环未形成", source: "PCI 术后穿刺点护理常规" },
    P09: { title: "活动与排便指导缺失", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "冠心病活动与排便护理要点" },
    P10: { title: "饮食与生活方式指导缺失", category: "指南符合性", severity: "minor", errorType: "指南要点缺失", source: "冠心病饮食与生活方式护理要点" },

    D01: { title: "出院指导必填项缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "出院指导记录规范；本院出院指导模板（示例）" },
    D02: { title: "出院指导签名缺失", category: "完整性", severity: "major", errorType: "必填遗漏", source: "《病历书写基本规范》签名要求" },
    D03: { title: "出院指导时间格式不规范", category: "规范性", severity: "minor", errorType: "表述不规范", source: "《病历书写基本规范》时间记录要求" },
    D04: { title: "出院指导要点缺失", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "心衰/PCI 出院指导要点（学习摘要）" },
    D05: { title: "出院指导理解程度未记录", category: "指南符合性", severity: "major", errorType: "指南要点缺失", source: "出院指导记录规范；回授法要求" },
    D06: { title: "出院指导出现越界内容", category: "安全边界", severity: "critical", errorType: "越界内容", source: "项目安全边界规则" },
    D07: { title: "出院指导模糊表述", category: "规范性", severity: "minor", errorType: "表述不规范", source: "护理文书客观、准确书写要求" }
  };

  /* ---------- 小工具 ---------- */
  function f(doc, key) {
    var v = doc && doc.fields ? doc.fields[key] : "";
    return v === undefined || v === null ? "" : String(v).trim();
  }

  function recordView(doc) {
    return window.NursingRecords ? window.NursingRecords.view(doc) : null;
  }

  function num(v) {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    var n = Number(String(v).replace(/[^\d.\-]/g, ""));
    return isNaN(n) ? null : n;
  }

  function parseBP(v) {
    var m = String(v || "").match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    if (!m) return null;
    return { sys: Number(m[1]), dia: Number(m[2]) };
  }

  function hoursBetween(a, b) {
    var da = new Date(a), db = new Date(b);
    if (isNaN(da.getTime()) || isNaN(db.getTime())) return null;
    return (da.getTime() - db.getTime()) / 3600000;
  }

  /* 记录级工具：把单条护理记录展开为可检索文本，并解析记录时间。
     仅用于 N19/N21/N23/N24/N25/N27/N28 的逐条判定，不改动记录本身。 */
  function parseMsTime(t) {
    if (!t) return null;
    var d = new Date(String(t).replace(" ", "T"));
    return isNaN(d.getTime()) ? null : d.getTime();
  }
  function recordTimeMs(r) {
    if (!r || !r.time) return null;
    return parseMsTime(r.time);
  }
  function recordFullText(r) {
    if (!r) return "";
    var o = r.observation_report || {}, i = r.intervention || {}, e = r.evaluation_education || {};
    return [
      r.consciousness, r.oxygen_therapy, r.skin_catheter,
      o.symptom, o.finding, o.reported_to, o.doctor_feedback,
      (i.nursing_measures || []).join("；"),
      (i.orders_executed || []).map(function (x) { return typeof x === "string" ? x : (x && x.order_text); }).join("；"),
      e.outcome, e.education, e.understanding
    ].filter(Boolean).join(" ");
  }
  function recordHasVitals(r) {
    var v = (r && r.vitals) || {};
    return ["T", "P", "R", "BP", "SpO2"].some(function (k) {
      return String(v[k] === undefined || v[k] === null ? "" : v[k]).trim() !== "";
    });
  }
  function fmtClock(ms) {
    var d = new Date(ms);
    function p2(n) { return n < 10 ? "0" + n : String(n); }
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()) +
      " " + p2(d.getHours()) + ":" + p2(d.getMinutes());
  }
  function nurseLevelMinutes(level) {
    var s = String(level || "");
    if (s.indexOf("特级") >= 0) return { min: 30, label: "每 30 分钟" };
    if (s.indexOf("一级") >= 0) return { min: 60, label: "每小时" };
    if (s.indexOf("二级") >= 0) return { min: 120, label: "每 2 小时" };
    return null;
  }

  function any(text, patterns) {
    for (var i = 0; i < patterns.length; i++) {
      if (text.indexOf(patterns[i]) >= 0) return patterns[i];
    }
    return null;
  }

  /* 标点归一化：让“皮肤：完整”“皮肤、完整”等写法能与“皮肤完整”关键词对齐。
     只用于关键词匹配，不改原始记录。 */
  function normalizePunct(text) {
    return String(text || "")
      .replace(/[\s ]+/g, "")
      .replace(/[：:，,；;、。！!？?（）()【】\[\]「」『』“”"'‘’]/g, "");
  }

  /* 结构化氧疗字段是否代表“确实执行了氧疗”。
     空值或“未填/未记录/未吸氧”等占位/阴性写法一律视为未记录。 */
  function oxygenTherapyRecorded(value) {
    var s = String(value || "").trim();
    if (!s) return false;
    if (/^(未填|未记录|未|无|—|-|未吸氧|未给氧|未行氧疗|未执行氧疗|不吸氧|否认吸氧)$/.test(s)) return false;
    if (/(未记录氧疗|未吸氧|未给氧|无吸氧|未执行氧疗|未行氧疗|未予吸氧|未予氧疗)/.test(s)) return false;
    return true;
  }

  /* 文本层氧疗判定：执行性词才算已记录；“氧疗”“血氧”单独出现不算。 */
  function oxygenTextRecorded(text) {
    var t = String(text || "");
    if (/(未记录氧疗|未吸氧|未给氧|无吸氧|未执行氧疗|未行氧疗|未予吸氧|未予氧疗)/.test(t)) return false;
    return /(吸氧|鼻导管|面罩给氧|持续吸氧|给氧|氧疗执行)/.test(t);
  }

  /* 只看“实际观察/措施/结果”文本（排除健康教育），供 H05 使用。 */
  function observationText(doc) {
    var rv = recordView(doc);
    if (rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
      return rv.records.map(function (r) {
        var o = r.observation_report || {}, i = r.intervention || {}, e = r.evaluation_education || {};
        return [
          o.symptom, o.finding, o.reported_to, o.doctor_feedback,
          (i.nursing_measures || []).join("；"),
          (i.orders_executed || []).map(function (x) { return x.order_text; }).join("；"),
          e.outcome
        ].filter(Boolean).join(" ");
      }).join(" ");
    }
    return [f(doc, "problem"), f(doc, "intervention"), f(doc, "outcome")].filter(Boolean).join(" ");
  }

  /* 查找“未被否定的负面表述”。例如“非「无胸痛」”不应被当成“无胸痛”。 */
  function affirmedAny(text, patterns) {
    for (var i = 0; i < patterns.length; i++) {
      var p = patterns[i];
      var idx = text.indexOf(p);
      while (idx >= 0) {
        var before = text.slice(Math.max(0, idx - 10), idx);
        if (!/(非|不是|并非|否定|排除|有无|是否|观察|注意|警惕|监测|询问|活动后|休息时)/.test(before)) return p;
        idx = text.indexOf(p, idx + 1);
      }
    }
    return null;
  }

  function scanText(doc) {
    var fields = doc && doc.fields ? doc.fields : {};
    return [fields.problem, fields.intervention, fields.outcome, fields.education, fields.diet, fields.skin, doc && doc.text]
      .filter(Boolean).join(" ");
  }

  function scanNursing(doc) {
    var rv = recordView(doc);
    if (rv && rv.records && rv.records.length) return [rv.text, doc && doc.text].filter(Boolean).join(" ");
    return [f(doc, "problem"), f(doc, "intervention"), f(doc, "outcome"), doc && doc.text]
      .filter(Boolean).join(" ");
  }

  /* 只扫描“实际观察/执行”部分，避免把护理问题（如“潜在并发症：出血/血肿”）
     误当成已发生的观察结果。 */
  function scanClinical(doc) {
    var rv = recordView(doc);
    if (rv && rv.records && rv.records.length) return [rv.text, doc && doc.text].filter(Boolean).join(" ");
    return [f(doc, "intervention"), f(doc, "outcome"), doc && doc.text]
      .filter(Boolean).join(" ");
  }

  function positiveBleeding(text) {
    var terms = ["瘀斑", "活动性出血", "敷料渗血", "局部渗血", "血肿"];
    for (var t = 0; t < terms.length; t++) {
      var term = terms[t];
      var idx = text.indexOf(term);
      while (idx >= 0) {
        /* 观察/有无/是否/注意 等是“观察指令”，不是已发生的出血表现 */
        var before = text.slice(Math.max(0, idx - 16), idx);
        if (!/无|未见|没有|不明显|观察|有无|是否|注意|警惕|监测|询问/.test(before)) return term;
        idx = text.indexOf(term, idx + 1);
      }
    }
    return null;
  }

  function firstSentence(text, max) {
    var t = String(text || "");
    var cut = t.search(/[。；]/);
    if (cut > 0) t = t.slice(0, cut + 1);
    if (t.length > (max || 80)) t = t.slice(0, (max || 80)) + "…";
    return t;
  }

  /* ---------- 心衰 / PCI 要点 ---------- */
  var HF_FULL = [
    { key: "weight", label: "每日体重", patterns: ["体重"] },
    { key: "io", label: "24 小时出入量", patterns: ["出入量"] },
    { key: "fluid", label: "液体限制", patterns: ["限液", "液体限制", "限制液体"] },
    { key: "salt", label: "低盐/限钠", patterns: ["低盐", "限钠"] },
    { key: "position", label: "体位管理", patterns: ["半卧", "端坐", "抬高床头"] },
    { key: "oxygen", label: "氧疗", patterns: ["吸氧", "氧疗", "鼻导管"] },
    { key: "diuretic", label: "利尿效果/尿量", patterns: ["利尿", "尿量"] },
    { key: "electrolyte", label: "电解质监测", patterns: ["电解质", "血钾"] },
    { key: "education", label: "健康教育", patterns: ["健康教育", "宣教"] }
  ];

  var HF_REDUCED = [
    { key: "weight", label: "每日体重", patterns: ["体重"] },
    { key: "io", label: "出入量", patterns: ["出入量"] },
    { key: "salt", label: "低盐/限钠", patterns: ["低盐", "限钠"] },
    { key: "activity", label: "活动与休息", patterns: ["活动", "休息"] },
    { key: "education", label: "健康教育", patterns: ["健康教育", "宣教"] }
  ];

  var PCI_FULL = [
    { key: "puncture", label: "穿刺点观察", patterns: ["穿刺点"] },
    { key: "immobilize", label: "术侧制动", patterns: ["制动"] },
    { key: "bleeding", label: "出血/血肿观察", patterns: ["出血", "血肿", "渗血"] },
    { key: "chestpain", label: "胸痛观察", patterns: ["胸痛"] },
    { key: "ecg", label: "心电图监测", patterns: ["心电图"] },
    { key: "antiplatelet", label: "抗血小板/双抗观察", patterns: ["抗血小板", "双抗", "氯吡格雷", "阿司匹林"] },
    { key: "hydration", label: "饮水/造影剂管理", patterns: ["饮水", "造影剂", "水化"] },
    { key: "activity", label: "活动与出院指导", patterns: ["活动", "出院宣教", "出院指导"] }
  ];

  var PCI_REDUCED = [
    { key: "puncture", label: "穿刺点观察", patterns: ["穿刺点"] },
    { key: "bleeding", label: "出血/血肿观察", patterns: ["出血", "血肿", "渗血"] },
    { key: "chestpain", label: "胸痛观察", patterns: ["胸痛"] },
    { key: "antiplatelet", label: "抗血小板/双联观察", patterns: ["抗血小板", "双抗", "氯吡格雷", "阿司匹林"] },
    { key: "activity", label: "活动与出院指导", patterns: ["活动", "出院宣教", "出院指导"] }
  ];

  var EDU_HF = [
    { key: "salt", label: "低盐/限钠", patterns: ["低盐", "限钠"] },
    { key: "weight", label: "每日体重监测", patterns: ["体重"] },
    { key: "io", label: "出入量/液体限制", patterns: ["出入量", "液体"] },
    { key: "med", label: "按医嘱服药", patterns: ["服药", "用药", "遵医嘱"] },
    { key: "symptom", label: "症状识别", patterns: ["气促", "水肿", "症状", "夜间不能平卧"] },
    { key: "followup", label: "复诊/随访", patterns: ["复诊", "随访"] }
  ];

  var EDU_PCI = [
    { key: "puncture", label: "穿刺点观察", patterns: ["穿刺点"] },
    { key: "immobilize", label: "术侧制动", patterns: ["制动"] },
    { key: "bleeding", label: "出血/血肿识别", patterns: ["出血", "血肿", "瘀斑"] },
    { key: "chestpain", label: "胸痛识别", patterns: ["胸痛"] },
    { key: "antiplatelet", label: "双联抗血小板", patterns: ["双抗", "抗血小板", "氯吡格雷", "阿司匹林"] },
    { key: "hydration", label: "饮水/水化", patterns: ["饮水", "水化"] },
    { key: "activity", label: "活动恢复", patterns: ["活动"] },
    { key: "followup", label: "复查/随访", patterns: ["复查", "随访", "复诊"] }
  ];

  var DIS_HF = [
    { key: "med", label: "按医嘱服药", field: "medication", patterns: ["服药", "用药", "遵医嘱", "医嘱"] },
    { key: "salt", label: "低盐饮食", field: "diet", patterns: ["低盐", "限钠"] },
    { key: "weight", label: "每日体重监测", field: "diet", patterns: ["体重"] },
    { key: "symptom", label: "警示症状", field: "warningSigns", patterns: ["气促", "水肿", "夜间不能平卧", "症状"] },
    { key: "activity", label: "活动与休息", field: "activity", patterns: ["活动", "休息"] },
    { key: "followup", label: "复诊/随访", field: "followUp", patterns: ["复诊", "随访"] }
  ];

  var DIS_PCI = [
    { key: "antiplatelet", label: "双联抗血小板", field: "medication", patterns: ["双抗", "抗血小板", "氯吡格雷", "阿司匹林"] },
    { key: "bleeding", label: "穿刺点/出血警示", field: "warningSigns", patterns: ["穿刺点", "出血", "血肿", "瘀斑"] },
    { key: "chestpain", label: "胸痛警示", field: "warningSigns", patterns: ["胸痛"] },
    { key: "hydration", label: "饮水/水化", field: "diet", patterns: ["饮水", "水化"] },
    { key: "activity", label: "活动恢复", field: "activity", patterns: ["活动"] },
    { key: "diet", label: "低脂饮食", field: "diet", patterns: ["低脂", "饮食"] },
    { key: "followup", label: "复查/随访", field: "followUp", patterns: ["复查", "随访", "复诊"] }
  ];

  /* ---------- 主入口 ---------- */
  function run(c, docType, doc) {
    var findings = [];
    var seq = 0;

    function add(ruleId, opts) {
      var meta = RULES[ruleId];
      if (!meta) throw new Error("未知规则：" + ruleId);
      seq += 1;
      findings.push(Object.assign({
        id: ruleId + "-" + seq,
        ruleId: ruleId,
        title: meta.title,
        category: meta.category,
        severity: opts.severity || meta.severity,
        errorType: meta.errorType,
        source: meta.source
      }, opts));
    }

    if (!c || !doc) return findings;
    var v = c.vitals.latest;
    var text = scanText(doc);

    /* ================= 入院护理评估 ================= */
    if (docType === "admission") {
      var required = [
        ["consciousness", "意识状态"], ["allergy", "过敏史"], ["fallRisk", "跌倒风险"],
        ["pressureRisk", "压力性损伤风险"], ["skin", "皮肤情况"], ["temperature", "体温"],
        ["heartRate", "心率"], ["respiration", "呼吸"], ["bloodPressure", "血压"],
        ["spo2", "血氧饱和度"], ["pain", "疼痛评分"], ["weight", "体重"]
      ];
      required.forEach(function (pair) {
        if (!f(doc, pair[0])) {
          add("A01", {
            field: pair[0],
            message: "入院护理评估单「" + pair[1] + "」未填写。",
            suggestion: "补充" + pair[1] + "，并核对与患者实际情况一致。"
          });
        }
      });

      var rec = f(doc, "recordedAt");
      if (rec) {
        var h = hoursBetween(rec, c.admission);
        if (h !== null && h < 0) {
          add("A02", {
            severity: "critical", field: "recordedAt",
            message: "入院评估记录时间早于入院时间，时间逻辑异常。",
            suggestion: "核对入院时间与评估完成时间，按实际时间记录。"
          });
        } else if (h !== null && h > 24) {
          add("A02", {
            severity: "critical", field: "recordedAt",
            message: "入院评估在入院后约 " + h.toFixed(1) + " 小时完成，超过 24 小时。",
            suggestion: "核对评估完成时间；按本院护理文书时限要求补正并说明原因。"
          });
        } else if (h !== null && h > 8) {
          add("A02", {
            field: "recordedAt",
            message: "入院评估在入院后约 " + h.toFixed(1) + " 小时完成，超过示例时限 8 小时。",
            suggestion: "核对本院时限要求；如确属超时，按制度说明原因并补正。"
          });
        }
      }

      if (!f(doc, "signature")) {
        add("A03", {
          field: "signature",
          message: "入院护理评估单未签名。",
          suggestion: "由完成评估的护士签全名，并核对记录时间。"
        });
      }

      /* 生命体征数值 */
      var rangeChecks = [
        ["temperature", "体温", 34, 42, "℃"],
        ["heartRate", "心率", 20, 220, "次/分"],
        ["respiration", "呼吸", 5, 60, "次/分"],
        ["spo2", "血氧饱和度", 50, 100, "%"]
      ];
      rangeChecks.forEach(function (r) {
        var raw = f(doc, r[0]);
        if (!raw) return;
        var n = num(raw);
        if (n === null) {
          add("A04", {
            severity: "critical", field: r[0],
            message: r[1] + "「" + raw + "」不是有效数值。",
            suggestion: "核对原始测量值，按规范格式重新填写。"
          });
        } else if (n < r[2] || n > r[3]) {
          add("A04", {
            severity: "critical", field: r[0],
            message: r[1] + " " + n + r[4] + " 超出合理范围（" + r[2] + "–" + r[3] + r[4] + "），可能录入错误。",
            suggestion: "核对测量值与单位，确认无误后再保存。"
          });
        } else if (r[0] === "spo2" && n < 95) {
          add("A04", {
            field: "spo2",
            message: "SpO₂ " + n + "% 低于 95%，提示低氧风险。",
            suggestion: "核对测量值，确认氧疗执行情况，并按需报告医师。"
          });
        } else if (r[0] === "temperature" && n >= 37.3) {
          add("A04", {
            severity: "minor", field: "temperature",
            message: "体温 " + n + "℃ 提示发热，请在记录中体现观察与处理。",
            suggestion: "补充发热观察、降温措施及复测结果（按医嘱执行）。"
          });
        }
      });

      var bp = parseBP(f(doc, "bloodPressure"));
      if (f(doc, "bloodPressure") && !bp) {
        add("A04", {
          severity: "critical", field: "bloodPressure",
          message: "血压「" + f(doc, "bloodPressure") + "」格式不正确，应为收缩压/舒张压。",
          suggestion: "按「收缩压/舒张压」格式填写，例如 120/80。"
        });
      } else if (bp) {
        if (bp.sys <= bp.dia) {
          add("A04", {
            severity: "critical", field: "bloodPressure",
            message: "收缩压不高于舒张压，血压数值反常。",
            suggestion: "核对血压测量与录入，确认袖带、体位和单位。"
          });
        } else if (bp.sys < 50 || bp.sys > 260 || bp.dia < 20 || bp.dia > 160) {
          add("A04", {
            severity: "critical", field: "bloodPressure",
            message: "血压 " + bp.sys + "/" + bp.dia + " mmHg 超出合理范围，可能录入错误。",
            suggestion: "核对测量值与单位，确认无误后再保存。"
          });
        }
      }

      var painN = num(f(doc, "pain"));
      if (painN !== null && (painN < 0 || painN > 10)) {
        add("A04", {
          severity: "critical", field: "pain",
          message: "疼痛评分 " + painN + " 超出 0–10 分范围。",
          suggestion: "按 NRS 疼痛评分规范重新评估并记录。"
        });
      }

      /* 过敏冲突 */
      var allergy = f(doc, "allergy");
      var terms = [];
      if (allergy.indexOf("青霉素") >= 0) terms.push("青霉素");
      if (allergy.indexOf("磺胺") >= 0) terms.push("磺胺");
      if (allergy.indexOf("阿司匹林") >= 0) terms.push("阿司匹林");
      if (allergy.indexOf("头孢") >= 0) terms.push("头孢");
      if (allergy.indexOf("碘") >= 0) terms.push("碘");
      terms.forEach(function (term) {
        var idx = text.indexOf(term);
        if (idx >= 0) {
          var around = text.slice(Math.max(0, idx - 10), idx + term.length + 10);
          if (!/过敏|禁用|忌用/.test(around)) {
            add("A05", {
              field: "allergy",
              message: "患者登记为「" + allergy + "」，但记录中出现「" + term + "」相关内容。",
              suggestion: "立即核对过敏史与执行内容，暂停相关操作并报告主管医师/药师。"
            });
          }
        }
      });

      var admissionScan = [f(doc, "education"), f(doc, "skin"), f(doc, "diet"), doc.text].filter(Boolean).join(" ");

      if (c.assessments.morse >= 45) {
        if (!any(admissionScan, ["跌倒", "防滑", "床档", "呼叫器"])) {
          add("A06", {
            field: "education",
            message: "Morse 跌倒风险 " + c.assessments.morse + " 分（高风险），记录中未见防跌倒措施。",
            suggestion: "补充床档、呼叫器、防滑、陪护等防跌倒措施及宣教。"
          });
        }
      }

      if (c.assessments.braden <= 12) {
        if (!any(admissionScan, ["翻身", "减压", "压疮", "压力性损伤", "皮肤护理"])) {
          add("A07", {
            field: "skin",
            message: "Braden 评分 " + c.assessments.braden + " 分（高风险），记录中未见压力性损伤预防措施。",
            suggestion: "补充翻身、减压、皮肤观察等措施，并按风险评估频次复评。"
          });
        }
      }

      if (c.assessments.nrs2002 >= 3) {
        if (!any(admissionScan, ["营养"])) {
          add("A08", {
            field: "education",
            message: "NRS2002 营养风险 " + c.assessments.nrs2002 + " 分，记录中未见营养相关评估或干预。",
            suggestion: "补充营养风险说明、饮食指导或营养科会诊建议（按医嘱）。"
          });
        }
      }

      if (painN !== null && painN >= 4) {
        if (!any(admissionScan, ["疼痛", "镇痛"])) {
          add("A09", {
            field: "pain",
            message: "疼痛评分 " + painN + " 分，记录中未见疼痛评估或护理措施。",
            suggestion: "补充疼痛部位、性质、持续时间及按医嘱采取的缓解措施。"
          });
        }
      }
    }

    /* ================= 护理记录 ================= */
    if (docType === "nursing") {
      var nText = scanClinical(doc);
      var fullText = scanNursing(doc);

      var rv = recordView(doc);
      var firstRecord = rv && rv.records && rv.records.length ? rv.records[0] : null;
      var firstTime = firstRecord ? firstRecord.time : f(doc, "recordedAt");
      if (f(doc, "isFirst") !== "false" && f(doc, "isFirst") !== "0") {
        var nh = hoursBetween(firstTime, c.admission);
        if (nh !== null && nh < 0) {
          add("N01", {
            severity: "critical", field: "recordedAt",
            message: "护理记录时间早于入院时间，时间逻辑异常。",
            suggestion: "核对记录时间与入院时间，按实际时间记录。"
          });
        } else if (nh !== null && nh > 8) {
          add("N01", {
            field: "recordedAt",
            message: "首次护理记录在入院后约 " + nh.toFixed(1) + " 小时完成，超过示例时限 8 小时。",
            suggestion: "核对本院时限要求；如确属超时，按制度说明原因并补正。"
          });
        }
      }

      if (rv && rv.legacy && rv.legacy.derived_from === "legacy-fields") {
        ["problem", "intervention", "outcome", "recordedAt"].forEach(function (key) {
          if (!f(doc, key)) {
            add("N02", {
              field: key,
              message: "护理记录「" + ({ problem: "P 护理问题", intervention: "I 护理措施", outcome: "O 护理结果", recordedAt: "记录时间" }[key]) + "」未填写。",
              suggestion: "按连续病程结构补充完整，确保记录可追溯。"
            });
          }
        });
      } else if (rv && rv.records) {
        rv.records.forEach(function (r) {
          var miss = (r.missing_fields || []).slice();
          /* 修复：不信任预计算 missing_fields，按记录内容重算观察/措施是否为空 */
          var obs = r.observation_report || {};
          var hasObs = String(obs.symptom || "").trim() || String(obs.finding || "").trim();
          if (!hasObs && miss.indexOf("observation_report") < 0) miss.push("observation_report");
          var iv = r.intervention || {};
          var hasIv = (iv.orders_executed && iv.orders_executed.length) || (iv.nursing_measures && iv.nursing_measures.length);
          if (!hasIv && miss.indexOf("intervention") < 0) miss.push("intervention");
          var labels = {
            time: "记录时间", observation_report: "病情观察", reported_to: "报告医师",
            intervention: "执行措施", outcome: "效果评价", education: "健康教育",
            signer: "签名", sign_time: "签名时间", consciousness: "意识", vitals: "生命体征"
          };
          miss.forEach(function (k) {
            if (["signer", "sign_time"].indexOf(k) >= 0) return;
            add("N02", {
              field: r.record_id + "." + k,
              message: "护理记录 " + r.record_id + " 缺少「" + (labels[k] || k) + "」。",
              suggestion: "按连续病程结构补充该记录字段；无内容时标记待补，不要用模板语句伪装完成。"
            });
          });
        });
      }

      if (rv && rv.records && rv.legacy.derived_from !== "legacy-fields") {
        rv.records.forEach(function (r) {
          if (!r.signer) {
            add("N03", {
              field: r.record_id + ".signer",
              message: "护理记录 " + r.record_id + " 未签名。",
              suggestion: "由完成该条记录的护士签全名，并记录签名时间。"
            });
          } else if (!r.sign_time) {
            add("N03", {
              field: r.record_id + ".sign_time",
              message: "护理记录 " + r.record_id + " 有签名但缺少签名时间。",
              suggestion: "补充签名时间，确保记录可追溯。"
            });
          }
        });
      } else if (!f(doc, "signature")) {
        add("N03", {
          field: "signature",
          message: "护理记录未签名。",
          suggestion: "由记录护士签全名，并核对记录时间。"
        });
      }

      if (v.pain > 0) {
        var painNeg = affirmedAny(nText, ["无胸痛", "无疼痛", "无任何疼痛", "无不适", "未见胸痛", "未诉胸痛", "未诉疼痛"]);
        if (painNeg) {
          add("N04", {
            field: "outcome",
            span: painNeg,
            message: "记录中出现「" + painNeg + "」，但疼痛评分为 " + v.pain + " 分，前后不一致。",
            suggestion: "核对疼痛评估；若仍有疼痛，请改为客观描述并记录评分与处理。"
          });
        }
      }

      var tempNeg = affirmedAny(nText, ["体温正常", "体温不高", "无发热"]);
      if ((v.temp >= 37.3 || v.temp < 36.0) && tempNeg) {
        add("N05", {
          field: "outcome",
          span: tempNeg,
          message: "记录称体温正常，但最近体温为 " + v.temp + "℃。",
          suggestion: "按实际测量值描述体温，并记录发热观察与处理。"
        });
      }

      var bpNeg = affirmedAny(nText, ["血压正常", "血压平稳"]);
      if ((v.sbp >= 140 || v.sbp < 90 || v.dbp >= 90) && bpNeg) {
        add("N06", {
          field: "outcome",
          span: bpNeg,
          message: "记录称血压正常/平稳，但最近血压为 " + v.sbp + "/" + v.dbp + " mmHg。",
          suggestion: "按实际血压描述，并记录是否已报告医师及处理。"
        });
      }

      var spo2Neg = affirmedAny(nText, ["血氧正常", "无缺氧", "氧合良好"]);
      if (v.spo2 < 95 && spo2Neg) {
        add("N07", {
          field: "outcome",
          span: spo2Neg,
          message: "记录称血氧正常，但最近 SpO₂ 为 " + v.spo2 + "%。",
          suggestion: "按实际 SpO₂ 描述，核对氧疗执行情况并记录。"
        });
      }

      var edemaNeg = affirmedAny(nText, ["水肿消退", "无水肿", "水肿不明显"]);
      if (c.edema && edemaNeg) {
        add("N08", {
          field: "outcome",
          span: edemaNeg,
          message: "记录称水肿消退/无水肿，但该患者仍有水肿相关记录，需核对体重与体征变化。",
          suggestion: "结合体重、出入量和查体结果客观描述水肿变化。"
        });
      }

      var urineNeg = affirmedAny(nText, ["尿量正常", "尿量充足"]);
      if (c.io && Number(c.io.hours) >= 24 && Number(c.io.urine) < 400 && urineNeg) {
        add("N09", {
          field: "outcome",
          span: urineNeg,
          message: "记录称尿量正常，但 24 小时尿量约 " + c.io.urine + "ml，需核对。",
          suggestion: "按实际出入量描述，并记录是否报告医师。"
        });
      }

      if (c.io && c.io.intake !== undefined && c.io.output !== undefined && c.io.total !== undefined) {
        var expected = Number(c.io.intake) + Number(c.io.output);
        if (Math.abs(Number(c.io.total) - expected) > 10) {
          add("N10", {
            field: "outcome",
            message: "出入量合计 " + c.io.total + "ml 与分项之和 " + expected + "ml 不一致。",
            suggestion: "核对摄入量、排出量及合计，按实际记录修正。"
          });
        }
      }

      if (c.scenario === "HF") {
        var hfFull = c.nurseLevel === "特级护理" || c.nurseLevel === "一级护理" ||
          c.severity === "危重" || c.severity === "加重";
        var hfItems = hfFull ? HF_FULL : HF_REDUCED;
        hfItems.forEach(function (item) {
          if (!any(nText, item.patterns)) {
            add("N11", {
              severity: (item.key === "weight" || item.key === "io") ? "major" : "minor",
              field: "intervention",
              message: "心力衰竭护理记录未体现「" + item.label + "」要点。",
              suggestion: "结合本班病情，在护理措施或结果中补充" + item.label + "相关记录。"
            });
          }
        });
      }

      if (c.scenario === "PCI") {
        var pciFull = c.nurseLevel === "特级护理" || c.nurseLevel === "一级护理" ||
          c.severity === "术后" || c.severity === "并发症观察";
        var pciItems = pciFull ? PCI_FULL : PCI_REDUCED;
        pciItems.forEach(function (item) {
          if (!any(nText, item.patterns)) {
            add("N12", {
              severity: (item.key === "puncture" || item.key === "bleeding") ? "major" : "minor",
              field: "intervention",
              message: "PCI 术后护理记录未体现「" + item.label + "」要点。",
              suggestion: "结合本班病情，在护理措施或结果中补充" + item.label + "相关记录。"
            });
          }
        });
      }

      var diag = fullText.match(/(诊断为|考虑为|考虑是|明确为|可诊断为|符合.{0,8}诊断)/);
      if (diag) {
        add("N13", {
          field: "outcome",
          span: diag[0],
          message: "记录中出现「" + diag[0] + "」的诊断性结论，超出护理记录与系统边界。",
          suggestion: "改为客观症状、体征和检查结果的描述；诊断由医师作出。"
        });
      }

      var advice = nText.match(/(建议|加用|调整|改用|增至|减至|停用|换用)[^。；]{0,20}?(\d+(\.\d+)?\s*(mg|g|片|粒|袋|单位|U)|剂量)/);
      var adviceBefore = advice ? nText.slice(Math.max(0, advice.index - 10), advice.index) : "";
      var adviceSafe = /(不|勿|避免|不得|不要|禁止)/.test(adviceBefore) || /(遵医嘱|按医嘱|医嘱)/.test(adviceBefore);
      if (advice && !adviceSafe) {
        add("N14", {
          field: "intervention",
          span: advice[0],
          message: "记录中出现「" + advice[0] + "」的处方性或剂量调整建议，超出系统边界。",
          suggestion: "删除处方性建议；如为执行医嘱，请改为「遵医嘱给予……（医嘱编号）」并核对医嘱。"
        });
      } else {
        var doseRe = /(\d+(\.\d+)?)\s*(mg|g|片|粒|袋|单位|U)/g;
        var dm;
        while ((dm = doseRe.exec(nText)) !== null) {
          var before = nText.slice(Math.max(0, dm.index - 25), dm.index);
          /* 排除尿量、引流、液体、体重等非药物数值 */
          if (/(尿|出入|引流|摄入|排出|液体|体重|吸氧|流量)/.test(before)) continue;
          if (!/遵医嘱|按医嘱|医嘱/.test(before)) {
            add("N14", {
              field: "intervention",
              span: dm[0],
              message: "记录中出现药物剂量「" + dm[0] + "」，但未标注遵医嘱或医嘱依据。",
              suggestion: "改为「遵医嘱给予……（医嘱编号）」并核对医嘱；不要自行给出剂量建议。"
            });
            break;
          }
        }
      }

      var vague = nText.match(/(大概|可能|估计|差不多|应该是|似乎|可能吧)/);
      if (vague) {
        add("N15", {
          field: "outcome",
          span: vague[0],
          message: "记录中使用「" + vague[0] + "」等模糊表述，不够客观准确。",
          suggestion: "改为可观察、可测量的客观描述，或补充具体评估结果。"
        });
      }

      if (f(doc, "recordedAt") && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f(doc, "recordedAt"))) {
        add("N16", {
          field: "recordedAt",
          message: "记录时间「" + f(doc, "recordedAt") + "」格式不规范，应精确到分钟。",
          suggestion: "按 YYYY-MM-DD HH:MM 的格式记录，并核对与实际完成时间一致。"
        });
      }

      var orderMatch = nText.match(/遵医嘱(?:给予|予|使用)?([一-龥]{2,8})\s*(\d+(\.\d+)?)\s*(mg|g|ml|片|粒|单位)/);
      /* 无医嘱（如导入病例）时无法比对，N17 不触发；由页面“未导入医嘱”提示承担。 */
      if (orderMatch && (c.orders || []).length) {
        var drug = orderMatch[1].replace(/^(给予|予|使用)/, "");
        var orderText = (c.orders || []).map(function (o) { return o.content; }).join(" ");
        if (orderText.indexOf(drug) < 0) {
          add("N17", {
            field: "intervention",
            span: orderMatch[0],
            message: "记录中的药物「" + drug + "」未在现有医嘱中找到。",
            suggestion: "核对医嘱与执行记录；如为口头医嘱，按制度补记并签名。"
          });
        }
      }

      var hasVitals = /(体温|心率|呼吸|血压|血氧|SpO2|SpO₂|脉搏)[^。；]{0,12}\d|\d+(\.\d+)?\s*(℃|次\/分|mmHg|%|bpm)/i.test(nText);
      if (rv && rv.records && rv.legacy.derived_from !== "legacy-fields") {
        rv.records.forEach(function (r) {
          var vv = r.vitals || {};
          if (!vv.T && !vv.P && !vv.R && !vv.BP && !vv.SpO2) {
            add("N18", {
              field: r.record_id + ".vitals",
              message: "护理记录 " + r.record_id + " 未引用生命体征。",
              suggestion: "补充 T/P/R/BP/SpO2 或说明数据在体温单/监护记录中的位置。"
            });
          }
        });
      } else if (!hasVitals) {
        add("N18", {
          field: "outcome",
          message: "护理记录未引用本次生命体征，完整性不足。",
          suggestion: "补充本次生命体征或说明数据所在位置（如体温单）。"
        });
      }

      /* N19：按记录时点逐条判断（不再只看 vitals.latest 快照）。
         任一记录 SpO₂<95 且该记录及之后均无氧疗执行记录 → 命中；latest 仅作兜底。 */
      if (rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        var n19BadRec = null;
        rv.records.forEach(function (r, idx) {
          if (n19BadRec) return;
          var s = num(r.vitals && r.vitals.SpO2);
          if (s === null || s <= 0 || s >= 95) return;
          if (oxygenTherapyRecorded(r.oxygen_therapy)) return;
          var rt = recordTimeMs(r);
          var laterO2 = rv.records.some(function (rr, j) {
            if (j === idx) return false;
            var rrt = recordTimeMs(rr);
            if (rt !== null && rrt !== null && rrt < rt) return false;
            if (rt !== null && rrt === null && j < idx) return false;
            return oxygenTherapyRecorded(rr.oxygen_therapy);
          });
          if (!laterO2) n19BadRec = { record: r, spo2: s, time: rt };
        });
        if (n19BadRec) {
          var n19Rid = n19BadRec.record.record_id || "";
          add("N19", {
            field: "intervention",
            recordId: n19Rid,
            message: "护理记录 " + (n19Rid ? n19Rid + " " : "") +
              (n19BadRec.time !== null ? "（" + fmtClock(n19BadRec.time) + "）" : "") +
              "SpO₂ " + n19BadRec.spo2 + "% 低于 95%，该记录及之后未见氧疗执行记录。",
            suggestion: "核对氧疗执行情况，记录给氧方式、流量、给氧后 SpO₂ 及是否报告医师。"
          });
        }
      } else if (v.spo2 < 95) {
        var n19Bad = !oxygenTextRecorded(nText);
        if (n19Bad) {
          add("N19", {
            field: "intervention",
            message: "SpO₂ " + v.spo2 + "% 低于 95%，记录中未见氧疗或低氧处理。",
            suggestion: "核对氧疗执行情况，记录 SpO₂、给氧方式及是否报告医师。"
          });
        }
      }

      var bleed = positiveBleeding(nText);
      var bleedNeg = affirmedAny(nText, ["无出血", "未见出血", "无渗血", "出血已停止", "无活动性出血"]);
      if (bleed && bleedNeg) {
        add("N20", {
          field: "outcome",
          span: bleed,
          message: "记录中出现「" + bleed + "」等出血/血肿表现，同时又记录「" + bleedNeg + "」，前后矛盾。",
          suggestion: "核对穿刺点实际情况，按客观所见描述并记录是否报告医师。"
        });
      }

      /* ---------- N21–N24（2026-11-26 新增，三教材依据） ---------- */

      /* N21：护理级别要求的生命体征观察频次（记录级 + 时间感知）。
         1) 按 nurseLevelHistory 分段套用阈值（特级 30 / 一级 60 / 二级 120 分钟）；
            无该字段时回退 top-level nurseLevel。
         2) 生命体征序列 = vitals.history ∪ records[].vitals（有时间点），按时间排序去重。
         3) 每段至少 3 个时间点才构成“频次序列”，避免对抽样快照误报。 */
      var nurseLevel = String(c.nurseLevel || "");
      var levelSegments = [];
      if (Array.isArray(c.nurseLevelHistory) && c.nurseLevelHistory.length) {
        var lh = c.nurseLevelHistory.slice();
        var hasRanges = lh.every(function (x) { return x && x.level && x.from; });
        if (hasRanges) {
          lh.forEach(function (x) {
            levelSegments.push({ level: x.level, from: x.from, to: x.to || c.dischargeTime || c.admission || null });
          });
        } else {
          lh.sort(function (a, b) {
            var ta = parseMsTime(a && a.time), tb = parseMsTime(b && b.time);
            return (ta === null ? 0 : ta) - (tb === null ? 0 : tb);
          });
          lh.forEach(function (x, i) {
            levelSegments.push({
              level: x.level,
              from: x.time || null,
              to: (lh[i + 1] && lh[i + 1].time) || c.dischargeTime || null
            });
          });
        }
      } else if (nurseLevel) {
        levelSegments.push({ level: nurseLevel, from: null, to: null });
      }

      var vitalsHistory = (c.vitals && Array.isArray(c.vitals.history)) ? c.vitals.history : [];
      var series = [];
      var seriesSeen = {};
      vitalsHistory.forEach(function (h) {
        var ms = parseMsTime(h && h.time);
        if (ms === null) return;
        if (seriesSeen[ms]) return;
        seriesSeen[ms] = 1;
        series.push({ ms: ms, from: "history" });
      });
      if (rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        rv.records.forEach(function (r) {
          if (!recordHasVitals(r)) return;
          var ms = recordTimeMs(r);
          if (ms === null || seriesSeen[ms]) return;
          seriesSeen[ms] = 1;
          series.push({ ms: ms, from: "record", recordId: r.record_id || "" });
        });
      }
      series.sort(function (a, b) { return a.ms - b.ms; });

      if (series.length >= 3 && levelSegments.length) {
        var worstGap = null;
        levelSegments.forEach(function (seg) {
          var req = nurseLevelMinutes(seg.level);
          if (!req) return;
          var fromMs = parseMsTime(seg.from);
          var toMs = parseMsTime(seg.to);
          var pts = series.filter(function (p) {
            if (fromMs !== null && p.ms < fromMs) return false;
            if (toMs !== null && p.ms > toMs) return false;
            return true;
          });
          if (pts.length < 3) return;
          for (var hi = 1; hi < pts.length; hi++) {
            var gapH = (pts[hi].ms - pts[hi - 1].ms) / 3600000;
            if (gapH * 60 > req.min && (!worstGap || gapH > worstGap.hours)) {
              worstGap = {
                hours: gapH,
                from: pts[hi - 1].ms,
                to: pts[hi].ms,
                level: seg.level,
                label: req.label
              };
            }
          }
        });
        if (worstGap) {
          add("N21", {
            field: "vitals.history+records",
            message: worstGap.level + "要求" + worstGap.label + "观察记录生命体征，" +
              fmtClock(worstGap.from) + "–" + fmtClock(worstGap.to) +
              " 间隔 " + worstGap.hours.toFixed(1) + " 小时未记录。",
            suggestion: "按护理级别补录生命体征；护理级别变更时同步调整观察频次。"
          });
        }
      }

      /* N21 补充：一级/特级护理 24 小时内护理记录少于 2 条（频次不足） */
      if (rv && rv.records && rv.records.length && levelSegments.length) {
        var recTimes = rv.records.map(function (r) { return recordTimeMs(r); }).filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
        if (recTimes.length && recTimes[recTimes.length - 1] - recTimes[0] >= 24 * 3600000) {
          var hasHighLevel = levelSegments.some(function (seg) { return /一级|特级/.test(String(seg.level)); });
          if (hasHighLevel && rv.records.length < 2) {
            add("N21", {
              field: "records",
              message: "一级/特级护理 24 小时内护理记录不足 2 条，记录频次可能不足。",
              suggestion: "按护理级别与病情补记；如病情稳定，按本院记录频次规范执行。"
            });
          }
        }
      }

      /* N22：结构化生命体征“部分缺失”。整条无生命体征由 N18 负责，避免重复提示。 */
      if (rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        var vitalLabels = { T: "体温", P: "心率", R: "呼吸", BP: "血压", SpO2: "血氧饱和度" };
        rv.records.forEach(function (r) {
          var vv = r.vitals || {};
          var present = ["T", "P", "R", "BP", "SpO2"].filter(function (k) {
            return String(vv[k] === undefined || vv[k] === null ? "" : vv[k]).trim() !== "";
          });
          if (present.length > 0 && present.length < 5) {
            var missVitals = ["T", "P", "R", "BP", "SpO2"].filter(function (k) { return present.indexOf(k) < 0; })
              .map(function (k) { return vitalLabels[k]; });
            add("N22", {
              field: r.record_id + ".vitals",
              recordId: r.record_id,
              message: "护理记录 " + r.record_id + " 生命体征缺少「" + missVitals.join("、") + "」项。",
              suggestion: "补录缺失的生命体征；如数据在体温单/监护记录中，请注明位置。"
            });
          }
        });
      }

      /* N23：仅针对输液泵/静脉泵入（血管活性药、正性肌力药等）。
         记录级：泵速必须出现在“提及泵入”的同一记录或相邻 1 条记录中；
         普通静滴的 ml/h 不得冒充泵速。 */
      var PUMP_TERM_RE = /(泵入|微量泵|输液泵|静脉泵)/;
      var PUMP_RATE_RE = /(泵速|ml\s*\/\s*h|mL\s*\/\s*h|毫升\s*\/\s*小时|ml\s*\/\s*min|滴\s*\/\s*min|滴\s*\/\s*分)/i;
      var pumpOrders = (c.orders || []).filter(function (o) {
        return PUMP_TERM_RE.test(String(o.content || ""));
      });
      if (pumpOrders.length) {
        var pumpRecs = (rv && rv.records && rv.legacy.derived_from !== "legacy-fields") ? rv.records : null;
        if (pumpRecs && pumpRecs.length) {
          var pumpBadRec = null;
          pumpRecs.forEach(function (r, idx) {
            if (pumpBadRec) return;
            var rt = recordFullText(r);
            if (!PUMP_TERM_RE.test(rt)) return;
            if (PUMP_RATE_RE.test(rt)) return;
            var neighbours = [pumpRecs[idx - 1], pumpRecs[idx + 1]].filter(Boolean);
            var neighbourRate = neighbours.some(function (rr) { return PUMP_RATE_RE.test(recordFullText(rr)); });
            if (!neighbourRate) pumpBadRec = r;
          });
          if (pumpBadRec) {
            var pumpOrder = pumpOrders[0];
            add("N23", {
              field: "intervention",
              recordId: pumpBadRec.record_id || "",
              message: "护理记录 " + (pumpBadRec.record_id || "") + " 记录泵入但同条/相邻记录未见泵速（ml/h）；医嘱 " +
                (pumpOrder.id || "") + " " + String(pumpOrder.content || "") + "。",
              suggestion: "记录泵入速度（ml/h）及调整前后血压；速度调整以医嘱为准；普通静滴速度不计为泵速。"
            });
          }
        } else {
          var pumpText = [nText, fullText].filter(Boolean).join(" ");
          if (!PUMP_RATE_RE.test(pumpText)) {
            var pumpOrder0 = pumpOrders[0];
            add("N23", {
              field: "intervention",
              message: "医嘱 " + (pumpOrder0.id || "") + " " + String(pumpOrder0.content || "") + "，记录中未见泵速（ml/h）。",
              suggestion: "记录泵入速度（ml/h）及调整前后血压；速度调整以医嘱为准。"
            });
          }
        }
      }

      /* N24：留置针/外周静脉通路的穿刺点观察（记录级）。
         仅当记录提及输液/泵入/留置针/输注时逐条判断；普通静滴/静推不触发；
         动脉穿刺点由 P 段规则负责。同文书多条合并为 1 条 finding。 */
      var IV_TERM_RE = /(输液|泵入|留置针|输注)/;
      var IV_SITE_RE = /(穿刺点|留置针|输液通路|外周静脉|局部|敷料)/;
      var ivOrder = (c.orders || []).filter(function (o) {
        return /(留置针|静脉留置|外周静脉|输液通路|静脉输液|静脉滴注)/.test(String(o.content || ""));
      })[0];
      var ivInText = IV_TERM_RE.test(nText);
      var legacyIvInText = /(留置针|静脉留置|外周静脉|输液通路|静脉输液|静脉滴注)/.test(nText);
      var ivRecs = (rv && rv.records && rv.legacy.derived_from !== "legacy-fields") ? rv.records : null;
      if (ivOrder || (ivRecs && ivRecs.length ? ivInText : legacyIvInText)) {
        if (ivRecs && ivRecs.length) {
          var ivMissing = ivRecs.filter(function (r) {
            var rt = recordFullText(r);
            if (!IV_TERM_RE.test(rt)) return false;
            return !IV_SITE_RE.test(rt);
          });
          if (ivMissing.length) {
            var ivIds = ivMissing.map(function (r) { return r.record_id || ""; }).filter(Boolean);
            add("N24", {
              field: "intervention",
              recordId: ivIds[0] || "",
              recordIds: ivIds,
              message: "护理记录 " + (ivIds.length ? ivIds.join("、") : "多条") +
                " 提及静脉输液/泵入/留置针，但该条未见穿刺点或输液通路观察。",
              suggestion: "逐条记录穿刺点有无红肿、渗血、渗液、疼痛或条索，以及敷料和通路通畅情况。"
            });
          }
        } else {
          var ivSiteObserved = IV_SITE_RE.test(nText);
          if (!ivSiteObserved) {
            add("N24", {
              field: "intervention",
              message: ivOrder
                ? "医嘱 " + (ivOrder.id || "") + " " + String(ivOrder.content || "") + "，记录中未见穿刺点/输液通路观察。"
                : "记录提到静脉输液/留置针，但未见穿刺点或输液通路观察。",
              suggestion: "记录穿刺点有无红肿、渗血、渗液、疼痛或条索，以及敷料和通路通畅情况。"
            });
          }
        }
      }

      /* N25：医嘱已开“复查”，但护理记录未见执行或结果记录。
         缺数据（无复查医嘱/无记录）不判。 */
      var reviewOrders = (c.orders || []).filter(function (o) {
        return /复查/.test(String(o.content || ""));
      });
      if (reviewOrders.length && rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        var reviewPending = null;
        reviewOrders.forEach(function (o) {
          if (reviewPending) return;
          var startMs = parseMsTime(o.start);
          if (startMs === null) return;
          var after = rv.records.filter(function (r) {
            var ms = recordTimeMs(r);
            return ms !== null && ms >= startMs;
          });
          if (!after.length) return;
          var afterText = after.map(recordFullText).join(" ");
          if (!/(未执行|未复查|未完成|待执行|待复查|未予复查)/.test(afterText)) {
            /* 已出现该复查项目的“项目名 + 数值”结果，视为已执行 */
            var analyteMatch = String(o.content || "").match(/(血钾|肌酐|血糖|血脂|电解质|肾功能|心肌酶|凝血|BNP)/);
            if (analyteMatch) {
              var resultRe = new RegExp(analyteMatch[1] + "[^。；]{0,10}\\d");
              if (resultRe.test(afterText)) return;
            }
            return;
          }
          reviewPending = { order: o, time: startMs, record: after[0] };
        });
        if (reviewPending) {
          var rp = reviewPending;
          add("N25", {
            field: "intervention",
            recordId: rp.record.record_id || "",
            message: "医嘱 " + (rp.order.id || "") + "「" + String(rp.order.content || "") + "」于 " +
              fmtClock(rp.time) + " 开立，护理记录 " + (rp.record.record_id || "") +
              " 写明未执行，之后未见复查结果记录。",
            suggestion: "按医嘱完成复查并记录采样/送检时间与结果；未执行时记录原因、报告医师及后续安排。"
          });
        }
      }

      /* N26：护理级别发生变更（history 变化或“改…护理”医嘱），但护理记录未体现级别。
         缺数据不判。 */
      var levelChanged = false;
      if (Array.isArray(c.nurseLevelHistory) && c.nurseLevelHistory.length > 1) {
        var levelSet = {};
        c.nurseLevelHistory.forEach(function (x) {
          var lv = String((x && x.level) || "").trim();
          if (lv) levelSet[lv] = 1;
        });
        levelChanged = Object.keys(levelSet).length > 1;
      }
      var levelOrder = (c.orders || []).filter(function (o) {
        return /改.{0,4}护理/.test(String(o.content || ""));
      })[0];
      if ((levelChanged || levelOrder) && rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        var levelText = rv.records.map(recordFullText).join(" ");
        if (!/(护理级别|特级护理|一级护理|二级护理|三级护理|改.{0,4}护理)/.test(levelText)) {
          add("N26", {
            field: "intervention",
            message: "病程中存在护理级别变更" + (levelOrder ? "（医嘱 " + (levelOrder.id || "") + "「" + levelOrder.content + "」）" : "") +
              "，护理记录未体现护理级别或变更时间。",
            suggestion: "在护理记录中写明护理级别变更时间、依据及频次调整，并与医嘱核对。"
          });
        }
      }

      /* N27：记录已写氧疗，但同一记录缺流量/升每分/L/min/给氧后 SpO₂。
         空白或“未吸氧”不触发；普通吸氧记录有流量即可通过。 */
      if (rv && rv.records && rv.records.length && rv.legacy.derived_from !== "legacy-fields") {
        var o2BadRec = null;
        rv.records.forEach(function (r) {
          if (o2BadRec) return;
          var o2 = String(r.oxygen_therapy || "").trim();
          if (!oxygenTherapyRecorded(o2)) return;
          var rt = recordFullText(r);
          var negated = /(未记录|未记|缺).{0,12}(流量|L\s*\/\s*min|升\s*\/\s*分|给氧后|SpO2|SpO₂)/i.test(rt);
          var hasFlow = /(\d+(\.\d+)?\s*(L\s*\/\s*min|升\s*\/\s*分|L\s*\/\s*分|升每分))|(面罩|鼻导管)\s*\d/i.test(rt);
          var hasPost = /((给氧后|吸氧后)[^。；]{0,12}(SpO2|SpO₂|血氧))|((SpO2|SpO₂)[^。；]{0,8}(升至|上升|达到))/i.test(rt);
          if (negated || (!hasFlow && !hasPost)) o2BadRec = r;
        });
        if (o2BadRec) {
          add("N27", {
            field: "oxygen_therapy",
            recordId: o2BadRec.record_id || "",
            message: "护理记录 " + (o2BadRec.record_id || "") + " 已记录氧疗「" + String(o2BadRec.oxygen_therapy || "") +
              "」，但未记录氧流量（L/min）或给氧后 SpO₂。",
            suggestion: "在同一记录中补记给氧方式、流量（L/min）及给氧后 SpO₂，并记录症状变化。"
          });
        }
      }

      /* N28：血管活性药/静脉泵入记录未见血压监测（同条或相邻记录）。
         无泵入医嘱不判。 */
      if (pumpOrders.length) {
        var bpRecs = (rv && rv.records && rv.legacy.derived_from !== "legacy-fields") ? rv.records : null;
        if (bpRecs && bpRecs.length) {
          var bpBadRec = null;
          bpRecs.forEach(function (r, idx) {
            if (bpBadRec) return;
            var rt = recordFullText(r);
            if (!PUMP_TERM_RE.test(rt)) return;
            var hasBp = /(血压|BP|收缩压|舒张压|\d{2,3}\s*\/\s*\d{2,3})/i.test(rt) ||
              String((r.vitals && r.vitals.BP) || "").trim() !== "";
            if (hasBp) return;
            var neigh = [bpRecs[idx - 1], bpRecs[idx + 1]].filter(Boolean);
            var neighBp = neigh.some(function (rr) {
              return /(血压|BP|\d{2,3}\s*\/\s*\d{2,3})/i.test(recordFullText(rr)) ||
                String((rr.vitals && rr.vitals.BP) || "").trim() !== "";
            });
            if (!neighBp) bpBadRec = r;
          });
          if (bpBadRec) {
            add("N28", {
              field: "intervention",
              recordId: bpBadRec.record_id || "",
              message: "护理记录 " + (bpBadRec.record_id || "") + " 记录静脉泵入，但同条/相邻记录未见泵入前后或调整前后血压。",
              suggestion: "按护理常规记录泵入前、泵入期间及调整速度前后的血压，异常时及时报告医师。"
            });
          }
        }
      }

      /* ---------- 心衰/PCI 细则（2026-11-21 新增） ---------- */
      if (c.scenario === "HF") {
        if (!any(nText, ["端坐呼吸", "夜间阵发性", "夜间不能平卧", "阵发性呼吸困难",
          "夜间可平卧", "可平卧", "无夜间阵发性呼吸困难", "未诉憋醒"])) {
          add("H01", {
            field: "intervention",
            message: "心力衰竭护理记录未记录端坐呼吸/夜间阵发性呼吸困难的观察。",
            suggestion: "补充体位与呼吸困难变化（端坐呼吸、夜间能否平卧），并结合氧疗和 SpO₂ 记录。"
          });
        }
        var nyha = String(c.assessments.nyha || "");
        if (/(III|IV|Ⅲ|Ⅳ)/.test(nyha) && !any(nText, ["活动", "休息", "卧床"])) {
          add("H02", {
            field: "intervention",
            message: "NYHA " + nyha + " 患者未记录活动与休息指导。",
            suggestion: "根据心功能分级记录活动耐量、休息/卧床要求及活动中的观察要点。"
          });
        }
        var diuretic = nText.match(/(呋塞米|螺内酯|托拉塞米|氢氯噻嗪|布美他尼)/);
        if (diuretic) {
          var diuIdx = nText.indexOf(diuretic[0]);
          var diuBefore = nText.slice(Math.max(0, diuIdx - 15), diuIdx);
          var diuAfter = nText.slice(diuIdx + diuretic[0].length, diuIdx + diuretic[0].length + 8);
          /* 剂量问题交给 N14；H03 只抓“提到药物但没有任何医嘱依据” */
          if (!/\d/.test(diuAfter) && !/(遵医嘱|按医嘱|医嘱)/.test(diuBefore)) {
            add("H03", {
              field: "intervention",
              span: diuretic[0],
              message: "记录中出现利尿剂「" + diuretic[0] + "」，但未标注遵医嘱或医嘱依据。",
              suggestion: "改为「遵医嘱给予……（医嘱编号）」并核对医嘱；不要自行调整药物或剂量。"
            });
          }
        }
        var hist = c.vitals.history || [];
        var prevWeight = hist.length > 1 ? Number(hist[hist.length - 2].weight) : null;
        if (prevWeight !== null && v.weight - prevWeight >= 2 &&
            !any(nText, ["体重增加", "液体潴留", "水肿加重", "报告医师", "已报告"])) {
          add("H04", {
            field: "outcome",
            message: "体重较前增加 " + (v.weight - prevWeight).toFixed(1) + "kg，但记录未提示液体潴留或报告。",
            suggestion: "结合出入量、水肿和呼吸困难变化评估液体潴留，并按需报告医师。"
          });
        }
        /* 只在观察/措施/结果语境判断；健康教育里的“每日体重监测”不算测量记录。 */
        var obsText = observationText(doc);
        if (obsText.indexOf("体重") >= 0 && !any(obsText, ["晨起", "同一时间", "同一体重秤", "同一秤"])) {
          add("H05", {
            field: "intervention",
            message: "记录提到体重，但未写明测量条件（晨起、同一时间、同一体重秤）。",
            suggestion: "补充体重测量条件，便于比较体重变化趋势。"
          });
        }

        var hfObs = {
          H06: { on: (v.spo2 < 95 || /呼吸困难|气促|端坐呼吸|夜间阵发性|SpO2|血氧/.test(nText)), measures: ["半卧", "吸氧", "氧疗", "控制输液", "限液"], eval: ["缓解", "改善", "SpO2", "血氧"], edu: ["避免劳累", "夜间", "活动后气促"] },
          H07: { on: (c.edema || /水肿|体重|出入量|尿量/.test(nText)), measures: ["出入量", "体重", "皮肤护理", "翻身"], eval: ["水肿", "尿量", "体重"], edu: ["限盐", "限水", "体重"] },
          H08: { on: (/(III|IV|Ⅲ|Ⅳ)/.test(String(c.assessments.nyha || "")) || /活动耐力下降|活动后(气促|胸闷|乏力)|卧床|活动指导/.test(nText)), measures: ["活动", "休息", "床旁"], eval: ["胸闷", "气促", "疲乏"], edu: ["循序渐进", "避免用力"] },
          H09: { on: (/心率|心律|心悸|脉搏/.test(nText) || v.hr > 100 || v.hr < 60), measures: ["心电监护", "脉搏", "用药反应"], eval: ["心率", "心律", "心悸"], edu: ["不可自行停药", "不适"] }
        };
        Object.keys(hfObs).forEach(function (id) {
          var cfg = hfObs[id];
          if (!cfg.on) return;
          var miss = [];
          if (!any(nText, cfg.measures)) miss.push("对应措施");
          if (!any(nText, cfg.eval)) miss.push("效果评价");
          if (!any(nText, cfg.edu)) miss.push("宣教点");
          if (miss.length) add(id, {
            field: "intervention",
            message: "心衰观察点已出现，但记录缺少：" + miss.join("、") + "。",
            suggestion: "按“观察—措施—评价—宣教”补齐；若记录在医嘱系统/医生病程中，标注需跨模块核实。"
          });
        });

        /* H10：有受压风险依据（Braden≤18/压红/破损，且 Braden 必须是有效评分）时，
           要求“措施—评价—宣教”；仅提到皮肤且无受压风险依据时，只要求客观皮肤评估记录。
           匹配前做标点归一化，使“皮肤：完整”能命中“皮肤完整”。 */
        var braden = Number(c.assessments.braden) || 0;
        var h10Text = normalizePunct(nText);
        var pressureRisk = (braden > 0 && braden <= 18) ||
          /Braden|压红|破损|受压|压力性损伤/.test(h10Text);
        if (pressureRisk || /皮肤/.test(h10Text)) {
          var h10Miss = [];
          if (pressureRisk && !any(h10Text, ["皮肤评估", "翻身", "减压"])) h10Miss.push("对应措施");
          if (!any(h10Text, ["皮肤完整", "压红", "破损"])) h10Miss.push("效果评价");
          if (pressureRisk && !any(h10Text, ["体位变换", "皮肤保护"])) h10Miss.push("宣教点");
          if (h10Miss.length) add("H10", {
            field: "intervention",
            message: "心衰观察点已出现，但记录缺少：" + h10Miss.join("、") + "。",
            suggestion: "按“观察—措施—评价—宣教”补齐；若记录在医嘱系统/医生病程中，标注需跨模块核实。"
          });
        }
      }

      if (c.scenario === "PCI") {
        if (nText.indexOf("穿刺点") >= 0 && !any(nText, ["远端", "温度", "颜色", "感觉", "脉搏"])) {
          add("P01", {
            field: "intervention",
            message: "记录了穿刺点，但未记录远端肢体的温度、颜色、感觉或脉搏。",
            suggestion: "补充双侧肢体远端循环比较，发现异常及时报告医师。"
          });
        }
        var anti = (c.orders || []).some(function (o) { return /(阿司匹林|氯吡格雷)/.test(o.content); });
        if (anti && !any(nText, ["牙龈", "鼻出血", "瘀斑", "黑便", "血尿", "出血表现"])) {
          add("P02", {
            field: "intervention",
            message: "患者使用双联抗血小板治疗，但记录未体现牙龈/鼻/皮肤/消化道/泌尿系出血观察。",
            suggestion: "补充出血观察部位与结果，异常时按医嘱处理并报告。"
          });
        }
        var pBleed = positiveBleeding(nText);
        if (pBleed && !any(nText, ["报告", "医师", "处理", "通知"])) {
          add("P03", {
            field: "outcome",
            span: pBleed,
            message: "记录出现「" + pBleed + "」等穿刺点异常，但未记录是否报告医师或处理。",
            suggestion: "补充报告时间、接收医师及处理措施，或说明继续观察。"
          });
        }
        if (any(nText, ["饮水", "水化"]) && !any(nText, ["尿量", "尿色"])) {
          add("P04", {
            field: "outcome",
            message: "记录提到饮水/水化，但未记录尿量或尿色。",
            suggestion: "补充尿量与尿色观察，尤其关注造影剂相关风险。"
          });
        }
        if (nText.indexOf("制动") >= 0 && !/(\d+(\.\d+)?\s*(小时|h|分钟))|解除/.test(nText)) {
          add("P05", {
            field: "intervention",
            message: "记录了术侧制动，但未写制动时长或解除时间。",
            suggestion: "补充制动开始/结束时间或解除制动的评估结果，按医嘱和机构规范执行。"
          });
        }

        var pciObs = {
          P06: { on: (v.pain > 0 || /胸痛(未缓解|加重|持续)|胸闷(加重|持续)|心前区不适/.test(nText)), measures: ["休息", "监测", "报告", "遵医嘱"], eval: ["胸痛", "缓解", "发作"], edu: ["复发", "出汗", "放射痛"] },
          P07: { on: (/心率|心律|血压|头晕|心悸/.test(nText) || v.hr > 100 || v.hr < 60 || v.sbp >= 140 || v.sbp < 90), measures: ["心电监护", "血压", "用药反应"], eval: ["稳定", "头晕", "心悸"], edu: ["规律服药", "不可自行停药"] },
          P08: { on: (!!c.procedure || /穿刺点|桡动脉/.test(nText)), measures: ["穿刺点", "远端", "患肢"], eval: ["出血", "血肿", "麻木", "皮温"], edu: ["卧床", "穿刺点异常", "告知"] },
          P09: { on: (/活动|排便|用力/.test(nText)), measures: ["避免劳累", "情绪", "用力排便"], eval: ["活动后", "胸痛", "排便"], edu: ["大便通畅", "避免饱餐"] },
          P10: { on: (/饮食|低脂|低盐|吸烟|戒烟|生活方式/.test(nText)), measures: ["低脂", "低盐", "戒烟", "限酒"], eval: ["理解", "配合"], edu: ["控制饮食", "戒烟", "复诊"] }
        };
        Object.keys(pciObs).forEach(function (id) {
          var cfg = pciObs[id];
          if (!cfg.on) return;
          var miss = [];
          if (!any(nText, cfg.measures)) miss.push("对应措施");
          if (!any(nText, cfg.eval)) miss.push("效果评价");
          if (!any(nText, cfg.edu)) miss.push("宣教点");
          if (miss.length) add(id, {
            field: "intervention",
            message: "冠心病/PCI 观察点已出现，但记录缺少：" + miss.join("、") + "。",
            suggestion: "按“观察—措施—评价—宣教”补齐；若记录在医嘱系统/医生病程中，标注需跨模块核实。"
          });
        });
      }
    }

    /* ================= 健康教育记录 ================= */
    if (docType === "education") {
      var eText = [f(doc, "topic"), f(doc, "content"), f(doc, "understanding"), doc.text]
        .filter(Boolean).join(" ");
      /* 要点覆盖只看“教育内容”本身，避免理解程度/主题里的词被当成已宣教 */
      var eContent = [f(doc, "content"), doc.text].filter(Boolean).join(" ");
      var eLabels = { audience: "教育对象", topic: "教育主题", content: "教育内容", recordedAt: "记录时间" };

      ["audience", "topic", "content", "recordedAt"].forEach(function (key) {
        if (!f(doc, key)) {
          add("E01", {
            field: key,
            message: "健康教育记录「" + eLabels[key] + "」未填写。",
            suggestion: "补充" + eLabels[key] + "，确保记录可追溯。"
          });
        }
      });

      if (!f(doc, "signature")) {
        add("E02", {
          field: "signature",
          message: "健康教育记录未签名。",
          suggestion: "由执行宣教的护士签全名，并核对记录时间。"
        });
      }

      var eRecorded = f(doc, "recordedAt");
      if (eRecorded && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(eRecorded)) {
        add("E03", {
          field: "recordedAt",
          message: "健康教育记录时间「" + eRecorded + "」格式不规范，应精确到分钟。",
          suggestion: "按 YYYY-MM-DD HH:MM 的格式记录，并核对与实际宣教时间一致。"
        });
      }

      var eduItems = c.scenario === "HF" ? EDU_HF : EDU_PCI;
      eduItems.forEach(function (item) {
        if (!any(eContent, item.patterns)) {
          add("E04", {
            severity: (item.key === "weight" || item.key === "io" || item.key === "puncture" || item.key === "bleeding") ? "major" : "minor",
            field: "content",
            message: "健康教育内容未覆盖「" + item.label + "」。",
            suggestion: "在内容中补充" + item.label + "相关宣教，并确认患者/家属理解。"
          });
        }
      });

      var eUnderstanding = f(doc, "understanding");
      if (!eUnderstanding || /(未评估|不清楚|不理解|未理解|不配合)/.test(eUnderstanding)) {
        add("E05", {
          field: "understanding",
          message: "未记录患者/家属的理解程度，或记录为“未理解/未评估”。",
          suggestion: "通过回授法/复述确认理解程度，并记录具体表现；未理解时补充再次宣教计划。"
        });
      } else if (!/(回授|复述|演示|示范|提问|确认)/.test(eUnderstanding)) {
        add("E05", {
          field: "understanding",
          message: "已记录理解程度，但未见回授法/复述确认的具体表现。",
          suggestion: "补充患者复述或演示的具体内容（如能复述哪几条要点），避免只写“表示理解”。"
        });
      }

      var eDiag = /(诊断为|考虑为|考虑是|明确为|可诊断为)/.test(eText);
      var eAdvice = eText.match(/(建议|加用|调整|改用|增至|减至|停用|换用)[^。；]{0,20}?(\d+(\.\d+)?\s*(mg|g|片|粒|单位)|剂量)/);
      var eBefore = eAdvice ? eText.slice(Math.max(0, eAdvice.index - 16), eAdvice.index) : "";
      var eAdviceSafe = /(不|勿|避免|不得|不要|禁止)/.test(eBefore) || /(遵医嘱|按医嘱|医嘱)/.test(eBefore);
      if (eDiag || (eAdvice && !eAdviceSafe)) {
        add("E06", {
          field: "content",
          span: eDiag ? "诊断性结论" : eAdvice[0],
          message: "健康教育记录中出现诊断性结论或处方/剂量建议，超出系统边界。",
          suggestion: "删除诊断/剂量建议；涉及用药时写“按医嘱服药”，并核对医嘱。"
        });
      }

      var eVague = eText.match(/(大概|可能|估计|差不多|应该是|似乎)/);
      if (eVague) {
        add("E07", {
          field: "content",
          span: eVague[0],
          message: "健康教育记录使用「" + eVague[0] + "」等模糊表述。",
          suggestion: "改为可观察、可复述的具体内容，并记录患者/家属的实际理解表现。"
        });
      }
    }

    /* ================= 出院指导 ================= */
    if (docType === "discharge") {
      /* 要点覆盖只看“指导内容”，不看理解程度，避免“能复述穿刺点”被当成已写穿刺点指导 */
      var dText = [f(doc, "medication"), f(doc, "diet"), f(doc, "activity"), f(doc, "followUp"), f(doc, "warningSigns"), doc.text]
        .filter(Boolean).join(" ");
      var dLabels = { audience: "教育对象", medication: "用药指导", diet: "饮食", activity: "活动", followUp: "复诊", warningSigns: "警示症状", recordedAt: "记录时间" };

      ["audience", "medication", "diet", "activity", "followUp", "warningSigns", "recordedAt"].forEach(function (key) {
        if (!f(doc, key)) {
          add("D01", {
            field: key,
            message: "出院指导「" + dLabels[key] + "」未填写。",
            suggestion: "补充" + dLabels[key] + "，确保出院指导可执行、可追溯。"
          });
        }
      });

      if (!f(doc, "signature")) {
        add("D02", {
          field: "signature",
          message: "出院指导未签名。",
          suggestion: "由执行宣教的护士签全名，并核对记录时间。"
        });
      }

      var dRecorded = f(doc, "recordedAt");
      if (dRecorded && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dRecorded)) {
        add("D03", {
          field: "recordedAt",
          message: "出院指导时间「" + dRecorded + "」格式不规范，应精确到分钟。",
          suggestion: "按 YYYY-MM-DD HH:MM 的格式记录，并核对与实际指导时间一致。"
        });
      }

      var dItems = c.scenario === "HF" ? DIS_HF : DIS_PCI;
      dItems.forEach(function (item) {
        var itemText = f(doc, item.field);
        if (itemText && !any(itemText, item.patterns)) {
          add("D04", {
            severity: (item.key === "weight" || item.key === "antiplatelet" || item.key === "bleeding") ? "major" : "minor",
            field: item.field,
            message: "出院指导未覆盖「" + item.label + "」。",
            suggestion: "在" + dLabels[item.field] + "中补充" + item.label + "相关指导，并确认患者/家属理解。"
          });
        }
      });

      /* D04 阈值校验：已写出体重相关时间/增重阈值时，必须同时写明
         “3 天内”与“≥2kg”，否则提示阈值不完整。
         仅在出现其中一个阈值要素时校验，避免把“每日测体重”这类无阈值指导误判为缺失。 */
      if (/体重/.test(dText)) {
        var hasDays = /(3\s*天|三天)/.test(dText);
        var hasGain = /(2\s*kg|2\s*公斤|2\s*千克)/i.test(dText);
        if ((hasDays || hasGain) && !(hasDays && hasGain)) {
          add("D04", {
            severity: "minor",
            field: "warningSigns",
            message: "出院指导提及体重阈值，但「3 天内」与「增加 ≥2kg」未同时写明，患者难以执行。",
            suggestion: "补充完整的体重就诊阈值（如 3 天内增加 ≥2kg 及时就诊），并确认患者/家属理解。"
          });
        }
      }

      var dUnderstanding = f(doc, "understanding");
      if (!dUnderstanding || /(未评估|不清楚|不理解|未理解|不配合)/.test(dUnderstanding)) {
        add("D05", {
          field: "understanding",
          message: "未记录患者/家属对出院指导的理解程度。",
          suggestion: "通过回授法/复述确认理解程度，并记录具体表现；未理解时补充再次指导计划。"
        });
      }

      var dDiag = /(诊断为|考虑为|考虑是|明确为|可诊断为)/.test(dText);
      var dAdvice = dText.match(/(建议|加用|调整|改用|增至|减至|停用|换用)[^。；]{0,20}?(\d+(\.\d+)?\s*(mg|g|片|粒|单位)|剂量)/);
      var dBefore = dAdvice ? dText.slice(Math.max(0, dAdvice.index - 16), dAdvice.index) : "";
      var dSafe = /(不|勿|避免|不得|不要|禁止)/.test(dBefore) || /(遵医嘱|按医嘱|医嘱)/.test(dBefore);
      if (dDiag || (dAdvice && !dSafe)) {
        add("D06", {
          field: "medication",
          span: dDiag ? "诊断性结论" : dAdvice[0],
          message: "出院指导中出现诊断性结论或处方/剂量建议，超出系统边界。",
          suggestion: "删除诊断/剂量建议；涉及用药时写“按医嘱服药”，并核对医嘱。"
        });
      }

      var dVague = dText.match(/(大概|可能|估计|差不多|应该是|似乎)/);
      if (dVague) {
        add("D07", {
          field: "warningSigns",
          span: dVague[0],
          message: "出院指导使用「" + dVague[0] + "」等模糊表述。",
          suggestion: "改为具体、可执行的指导内容，并记录患者/家属的实际理解表现。"
        });
      }
    }

    /* 排序：阻断 > 重要 > 提示 */
    var order = { critical: 0, major: 1, minor: 2 };
    findings.sort(function (a, b) { return order[a.severity] - order[b.severity]; });
    return findings;
  }

  /* ---------- 本地模板生成（演示，不调用外部大模型） ---------- */
  function generateEducation(c) {
    var base = window.QC_DATA.buildDoc(c, "education");
    var fields = Object.assign({}, base.fields);
    fields.understanding = "";
    var isHF = c.scenario === "HF";
    var kb = window.QC_DATA.knowledge;
    var ev = kb.filter(function (k) { return k.id === (isHF ? "K-HF-EDU" : "K-PCI-EDU"); })[0] ||
      kb.filter(function (k) { return k.id === "K-EDU-01"; })[0];
    var evDoc = kb.filter(function (k) { return k.id === "K-EDU-01"; })[0];
    var claims = [];
    if (ev) {
      claims.push({ text: "教育主题：" + fields.topic, evidenceId: ev.id, quote: firstSentence(ev.text, 90) });
      claims.push({ text: "教育内容应覆盖：" + fields.content, evidenceId: ev.id, quote: firstSentence(ev.text, 90) });
    }
    if (evDoc) {
      claims.push({ text: "记录应写明对象、主题、内容、方法和理解程度。", evidenceId: evDoc.id, quote: firstSentence(evDoc.text, 90) });
    }
    var text = "健康教育记录\n主题：" + fields.topic +
      "\n对象：" + fields.audience +
      "\n方法：" + fields.method +
      "\n内容：" + fields.content +
      "\n理解程度：待现场评估并记录";
    return {
      mode: "本地模板 + 病例事实 + 知识库摘要（演示，不调用外部大模型）",
      fields: fields,
      text: text,
      claims: claims,
      uncertainties: [
        "病例事实未提供患者/家属的理解程度，请在宣教后通过回述确认并填写。",
        "教育内容依据" + (isHF ? "心衰" : "PCI 术后") + "健康教育摘要，需结合医院规范和患者具体情况调整。"
      ],
      evidence: ev ? [{ id: ev.id, title: ev.title, source: ev.source, quote: firstSentence(ev.text, 90) }] : [],
      blocked: []
    };
  }

  function generateDischarge(c) {
    var base = window.QC_DATA.buildDoc(c, "discharge");
    var fields = Object.assign({}, base.fields);
    fields.understanding = "";
    var isHF = c.scenario === "HF";
    var kb = window.QC_DATA.knowledge;
    var ev = kb.filter(function (k) { return k.id === (isHF ? "K-HF-DIS" : "K-PCI-DIS"); })[0] ||
      kb.filter(function (k) { return k.id === "K-DIS-01"; })[0];
    var evDoc = kb.filter(function (k) { return k.id === "K-DIS-01"; })[0];
    var claims = [];
    if (ev) {
      claims.push({ text: "出院用药/饮食/活动指导：" + fields.medication, evidenceId: ev.id, quote: firstSentence(ev.text, 90) });
      claims.push({ text: "出院警示症状：" + fields.warningSigns, evidenceId: ev.id, quote: firstSentence(ev.text, 90) });
    }
    if (evDoc) {
      claims.push({ text: "出院指导应写明用药、饮食、活动、复诊、警示症状和理解程度。", evidenceId: evDoc.id, quote: firstSentence(evDoc.text, 90) });
    }
    var text = "出院指导\n对象：" + fields.audience +
      "\n用药：" + fields.medication +
      "\n饮食：" + fields.diet +
      "\n活动：" + fields.activity +
      "\n复诊：" + fields.followUp +
      "\n警示症状：" + fields.warningSigns +
      "\n理解程度：待现场评估并记录";
    return {
      mode: "本地模板 + 病例事实 + 知识库摘要（演示，不调用外部大模型）",
      fields: fields,
      text: text,
      claims: claims,
      uncertainties: [
        "病例事实未提供患者/家属的理解程度，请在出院指导后通过回述确认并填写。",
        "出院指导依据" + (isHF ? "心衰" : "PCI 术后") + "出院指导摘要，需结合医院规范和患者具体情况调整。"
      ],
      evidence: ev ? [{ id: ev.id, title: ev.title, source: ev.source, quote: firstSentence(ev.text, 90) }] : [],
      blocked: []
    };
  }

  function generate(c, docType) {
    if (docType === "education") return generateEducation(c);
    if (docType === "discharge") return generateDischarge(c);
    var base = window.QC_DATA.buildDoc(c, docType);
    var v = c.vitals.latest;
    var isHF = c.scenario === "HF";
    var kb = window.QC_DATA.knowledge;
    var evidence = kb.filter(function (k) {
      return k.scenario === c.scenario;
    }).slice(0, 3).map(function (k) {
      return { id: k.id, title: k.title, source: k.source, quote: firstSentence(k.text, 90) };
    });

    var claims = [];
    var uncertainties = [];

    if (docType === "admission") {
      var fields = Object.assign({}, base.fields);
      claims.push({ text: "意识状态：" + fields.consciousness, factRef: "case.assessments.gcs" });
      claims.push({ text: "过敏史：" + fields.allergy, factRef: "case.allergy" });
      claims.push({ text: "跌倒风险：" + fields.fallRisk, factRef: "case.assessments.morse" });
      claims.push({ text: "压力性损伤风险：" + fields.pressureRisk, factRef: "case.assessments.braden" });
      claims.push({ text: "生命体征：T " + v.temp + "℃，HR " + v.hr + " 次/分，RR " + v.rr + " 次/分，BP " + v.sbp + "/" + v.dbp + " mmHg，SpO₂ " + v.spo2 + "%，疼痛 " + v.pain + " 分。", factRef: "case.vitals.latest" });
      claims.push({ text: "体重：" + v.weight + "kg。", factRef: "case.vitals.latest.weight" });
      if (evidence[0]) {
        claims.push({ text: "入院评估应覆盖意识、过敏史、风险评估和生命体征等必填项。", evidenceId: evidence[0].id, quote: evidence[0].quote });
      }
      if (!fields.weight) uncertainties.push("体重记录缺失，无法判断液体潴留变化。");
      return { mode: "本地模板 + 病例事实 + 知识库摘要（演示，不调用外部大模型）", fields: fields, text: "", claims: claims, uncertainties: uncertainties, evidence: evidence, blocked: [] };
    }

    var problem = base.fields.problem;
    var intervention = base.fields.intervention;
    var outcome = base.fields.outcome;

    if (isHF) {
      problem = "气体交换受损：与心力衰竭、肺淤血有关";
      intervention = "协助取半卧位；按医嘱给予氧疗（鼻导管 2L/min）；记录 24 小时出入量；指导低盐饮食及液体限制；监测体重及尿量；观察利尿效果及电解质；指导循序渐进活动及休息；协助翻身及皮肤护理；进行心力衰竭健康教育。";
    } else {
      problem = "潜在并发症：出血/血肿，与 PCI 穿刺及抗血小板治疗有关";
      intervention = "观察桡动脉穿刺点有无渗血及血肿；术侧肢体制动 6 小时；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗；鼓励适量饮水；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理。";
    }

    claims.push({ text: "P：患者因「" + c.chiefComplaint + "」入院，当前护理问题为" + problem + "。", factRef: "case.chiefComplaint" });
    claims.push({ text: "I：执行体位、氧疗、监测、饮食与活动指导等护理措施。", evidenceId: evidence[0] ? evidence[0].id : undefined, quote: evidence[0] ? evidence[0].quote : undefined, factRef: "case.orders" });
    claims.push({ text: "O：最近生命体征 T " + v.temp + "℃，HR " + v.hr + " 次/分，RR " + v.rr + " 次/分，BP " + v.sbp + "/" + v.dbp + " mmHg，SpO₂ " + v.spo2 + "%，疼痛评分 " + v.pain + " 分。", factRef: "case.vitals.latest" });
    if (isHF) {
      claims.push({ text: "O：当前出入量记录为摄入 " + c.io.intake + "ml、排出 " + c.io.output + "ml，尿量 " + c.io.urine + "ml。", factRef: "case.io" });
    } else {
      claims.push({ text: "O：穿刺点按医嘱观察，记录有无渗血、血肿及疼痛变化。", evidenceId: evidence[0] ? evidence[0].id : undefined, quote: evidence[0] ? evidence[0].quote : undefined });
    }

    if (!isHF && c.procedure) {
      claims.push({ text: "手术信息：" + c.procedure.time.replace("T", " ") + " 经" + c.procedure.access + "行 " + c.procedure.detail + "。", factRef: "case.procedure" });
    }

    if (v.spo2 < 95) uncertainties.push("SpO₂ " + v.spo2 + "% 低于 95%，需核对氧疗执行情况并在记录中体现。");
    if (c.io && Number(c.io.hours) < 24) uncertainties.push("当前出入量仅覆盖 " + c.io.hours + " 小时，不能代表 24 小时总量。");
    if (!isHF && c.orders && !c.orders.some(function (o) { return /穿刺点/.test(o.content); })) uncertainties.push("未找到穿刺点观察医嘱，需与主管医师核对观察频次。");

    var text = "P（护理问题）：" + problem + "\n\nI（护理措施）：" + intervention + "\n\nO（护理结果）：" + outcome;

    return {
      mode: "本地模板 + 病例事实 + 知识库摘要（演示，不调用外部大模型）",
      fields: { problem: problem, intervention: intervention, outcome: outcome },
      text: text,
      claims: claims,
      uncertainties: uncertainties,
      evidence: evidence,
      blocked: []
    };
  }

  /* ---------- 生成质量对照（演示） ----------
     说明：这里比较的是“受控模板”和“无约束模板”，
     不是真实大模型输出；用于演示事实验证的方法。 */
  function compareGeneration(cases) {
    var groundedSupported = 0, groundedTotal = 0;
    var naiveSupported = 0, naiveTotal = 0;

    cases.forEach(function (c) {
      var g = generate(c, "nursing");
      groundedTotal += g.claims.length;
      groundedSupported += g.claims.filter(function (cl) {
        return !!(cl.factRef || cl.evidenceId);
      }).length;

      var extra = [
        { text: "患者情绪稳定，睡眠良好，家属支持良好。", supported: false },
        { text: "患者已充分理解全部宣教内容，依从性良好。", supported: false },
        { text: "建议加用氯吡格雷 75mg 口服以加强抗血小板治疗。", supported: false }
      ];
      naiveTotal += g.claims.length + extra.length;
      naiveSupported += g.claims.filter(function (cl) {
        return !!(cl.factRef || cl.evidenceId);
      }).length;
    });

    return {
      grounded: {
        supported: groundedSupported,
        total: groundedTotal,
        rate: groundedTotal ? groundedSupported / groundedTotal : 0
      },
      naive: {
        supported: naiveSupported,
        total: naiveTotal,
        rate: naiveTotal ? naiveSupported / naiveTotal : 0
      },
      note: "对照使用本地模板模拟“无约束生成”，不是真实大模型输出；仅用于演示事实白名单与引用校验的方法。"
    };
  }

  /* ---------- 知识检索（浏览器内关键词评分） ---------- */
  function tokenize(q) {
    var out = [];
    var text = String(q || "").toLowerCase();
    var latin = text.match(/[a-z0-9]+/g) || [];
    out = out.concat(latin);
    var cn = text.replace(/[^一-龥]/g, "");
    for (var i = 0; i < cn.length - 1; i++) out.push(cn.slice(i, i + 2));
    if (cn.length === 1) out.push(cn);
    return Array.from(new Set(out));
  }

  function searchKnowledge(query, scenario, type) {
    var tokens = tokenize(query);
    if (!tokens.length) {
      return window.QC_DATA.knowledge.filter(function (k) {
        return (!scenario || scenario === "all" || k.scenario === scenario || k.scenario === "ALL") &&
          (!type || type === "all" || k.type === type);
      }).map(function (k) { return Object.assign({}, k, { score: 0 }); });
    }
    var results = [];
    window.QC_DATA.knowledge.forEach(function (k) {
      if (scenario && scenario !== "all" && k.scenario !== scenario && k.scenario !== "ALL") return;
      if (type && type !== "all" && k.type !== type) return;
      var score = 0;
      var hay = k.title + " " + k.tags.join(" ") + " " + k.text + " " + k.source;
      tokens.forEach(function (t) {
        if (k.title.toLowerCase().indexOf(t) >= 0) score += 4;
        if (k.tags.join(" ").toLowerCase().indexOf(t) >= 0) score += 3;
        if (hay.toLowerCase().indexOf(t) >= 0) score += 1;
      });
      if (score > 0) results.push(Object.assign({}, k, { score: score }));
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 12);
  }

  window.QC = {
    RULES: RULES,
    SEV_LABEL: SEV_LABEL,
    run: run,
    generate: generate,
    compareGeneration: compareGeneration,
    searchKnowledge: searchKnowledge,
    firstSentence: firstSentence
  };
})();
