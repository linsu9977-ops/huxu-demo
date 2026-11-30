/* ============================================================
   护理文书智能质控助手 · 纯前端演示版
   数据层：模拟病例、知识库、评测集、文书模板
   说明：全部为模拟数据，不含任何真实患者信息。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 小工具 ---------- */
  function pad(n) { return String(n).padStart(2, "0"); }

  function fmtLocal(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function addHours(iso, h) {
    var d = new Date(iso);
    d.setMinutes(d.getMinutes() + Math.round(h * 60));
    return fmtLocal(d);
  }

  function addDays(iso, d) {
    return addHours(iso, d * 24);
  }

  function morseLabel(v) {
    if (v >= 45) return "高风险";
    if (v >= 25) return "中风险";
    return "低风险";
  }

  function bradenLabel(v) {
    if (v <= 12) return "高风险";
    if (v <= 18) return "中风险";
    return "低风险";
  }

  function nyhaLabel(v) {
    return v || "—";
  }

  function deepMerge(base, patch) {
    if (!patch) return base;
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(patch).forEach(function (k) {
      var pv = patch[k];
      var bv = out[k];
      if (pv && typeof pv === "object" && !Array.isArray(pv) &&
          bv && typeof bv === "object" && !Array.isArray(bv)) {
        out[k] = deepMerge(bv, pv);
      } else {
        out[k] = pv;
      }
    });
    return out;
  }

  /* ---------- 文书模板 ---------- */
  function buildAdmission(c) {
    var v = c.vitals.latest;
    var isHF = c.scenario === "HF";
    return {
      docType: "admission",
      status: (c.defaultDocStatus && c.defaultDocStatus.admission) || "draft",
      fields: {
        consciousness: "清楚",
        allergy: c.allergy,
        fallRisk: "Morse " + c.assessments.morse + " 分（" + morseLabel(c.assessments.morse) + "）",
        pressureRisk: "Braden " + c.assessments.braden + " 分（" + bradenLabel(c.assessments.braden) + "）",
        skin: "完整，无压红及破损",
        temperature: String(v.temp),
        heartRate: String(v.hr),
        respiration: String(v.rr),
        bloodPressure: v.sbp + "/" + v.dbp,
        spo2: String(v.spo2),
        pain: String(v.pain),
        weight: String(v.weight),
        diet: isHF ? "低盐饮食" : "低脂饮食",
        education: "已行疾病相关知识、防跌倒、皮肤护理、营养及安全宣教",
        signature: "王护士",
        recordedAt: addHours(c.admission, 1.5)
      },
      text: ""
    };
  }

  function buildNursing(c) {
    var v = c.vitals.latest;
    var isHF = c.scenario === "HF";
    var hasPCI = !!c.procedure;
    var painPhrase = v.pain > 0 ? "疼痛评分" + v.pain + "分" : "无疼痛";
    var problem = isHF
      ? "气体交换受损：与心力衰竭、肺淤血有关"
      : (hasPCI ? "潜在并发症：出血/血肿，与 PCI 穿刺及抗血小板治疗有关" : "心前区不适：与心肌缺血有关");
    var intervention = isHF
      ? "协助取半卧位；鼻导管吸氧 2L/min；记录 24 小时出入量；指导低盐饮食及液体限制；每日晨起同一时间、同一体重秤测体重；监测体重及尿量；观察利尿效果及电解质；观察端坐呼吸、夜间阵发性呼吸困难；根据 NYHA 分级指导活动与休息；协助翻身及皮肤护理；关注营养状况；评估疼痛；进行心力衰竭健康教育。"
      : (hasPCI
        ? "观察桡动脉穿刺点有无渗血及血肿，比较双侧肢体远端温度、颜色、感觉和脉搏；术侧肢体制动 6 小时（记录开始及解除时间）；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗，观察牙龈出血、鼻出血、皮肤瘀斑、黑便、血尿等出血表现；鼓励适量饮水，记录尿量及尿色；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理。"
        : "观察胸痛性质、部位、持续时间及诱因；监测生命体征和心电图变化；遵医嘱给予抗血小板、他汀等治疗；评估活动耐量；完成跌倒、皮肤、疼痛等风险评估；进行冠心病健康教育及复诊指导。");
    var outcome = isHF
      ? "患者胸闷较前缓解，" + painPhrase + "，SpO2 " + v.spo2 + "%，24 小时尿量 " + c.io.urine + "ml，体重 " + v.weight + "kg，双下肢水肿较前减轻。"
      : (hasPCI
        ? "患者穿刺点干燥，无渗血及血肿，胸痛较前缓解，" + painPhrase + "，SpO2 " + v.spo2 + "%。"
        : "患者胸痛较前缓解，" + painPhrase + "，SpO2 " + v.spo2 + "%，生命体征平稳，继续观察。");
    return {
      docType: "nursing",
      status: (c.defaultDocStatus && c.defaultDocStatus.nursing) || "draft",
      fields: {
        recordedAt: addHours(c.admission, 5.5),
        shift: shiftOf(addHours(c.admission, 5.5)),
        signature: "王护士",
        isFirst: true,
        problem: problem,
        intervention: intervention,
        outcome: outcome
      },
      records: buildNursingRecords(c),
      text: ""
    };
  }

  function buildNursingRecords(c) {
    var isHF = c.scenario === "HF";
    var hasPCI = !!c.procedure;
    var history = (c.vitals && c.vitals.history && c.vitals.history.length ? c.vitals.history : [c.vitals.latest]);
    return history.slice(0, 2).map(function (v, i) {
      var last = i === history.slice(0, 2).length - 1;
      var observation = isHF
        ? (i === 0 ? "气促，双下肢水肿，听诊肺部湿啰音" : "胸闷较前缓解，尿量偏少")
        : (hasPCI ? "胸痛较前缓解，穿刺点无渗血" : "活动后胸闷，休息后缓解");
      var measures = isHF
        ? ["遵医嘱利尿、吸氧、限液、低盐饮食", "记录出入量", "根据 NYHA 分级指导活动与休息", "观察端坐呼吸、夜间阵发性呼吸困难", "每日晨起同一时间、同一体重秤测体重", "观察电解质及肾功能", "观察皮肤并协助翻身", "监测心电监护、心率心律及用药反应"]
        : (hasPCI ? ["观察穿刺点及远端循环", "遵医嘱抗血小板、他汀治疗", "记录尿量", "监测生命体征、心电图，异常报告医师", "术侧肢体制动 6 小时并记录解除时间", "饮水/水化并记录尿量、尿色", "观察牙龈、鼻、皮肤、黑便、血尿等出血表现", "指导避免劳累及用力排便", "低脂饮食、戒烟限酒"] : ["监测胸痛与心电图", "遵医嘱抗血小板、他汀治疗", "评估活动耐量", "指导避免劳累及用力排便"]);
      return {
        record_id: "REC-" + String(i + 1).padStart(3, "0"),
        time: v.time,
        shift: shiftOf(v.time),
        consciousness: "清楚",
        vitals: {
          T: String(v.temp), P: String(v.hr), R: String(v.rr),
          BP: v.sbp + "/" + v.dbp, SpO2: String(v.spo2)
        },
        oxygen_therapy: isHF ? "鼻导管 2L/min" : (hasPCI ? "鼻导管 2L/min（必要时）" : "未吸氧"),
        skin_catheter: (last ? "皮肤完整，无压红及破损" : "皮肤完整") + "；" + (hasPCI ? "桡动脉穿刺点干燥，无渗血、血肿" : "无导管"),
        observation_report: {
          symptom: observation,
          finding: "",
          reported_to: i === 0 ? "值班医师" : "无新发异常，继续观察",
          report_time: i === 0 ? v.time : v.time,
          doctor_feedback: i === 0 ? "继续观察，遵医嘱处理" : "继续观察"
        },
        intervention: { orders_executed: [], nursing_measures: measures },
        evaluation_education: {
          outcome: isHF
            ? "胸闷较前缓解，SpO2 " + v.spo2 + "%，双下肢水肿较前减轻，皮肤完整，心率 " + v.hr + " 次/分。"
            : (hasPCI ? "胸痛较前缓解，穿刺点无出血、血肿，远端皮温正常，活动后无胸痛。" : "胸痛较前缓解，活动后无胸痛，生命体征平稳。"),
          education: isHF
            ? "已行健康教育，告知体重、出入量、限盐、夜间憋醒、活动与休息、循序渐进活动、体位变换及皮肤保护、不可自行停药及不适就医等要点；患者表示理解。"
            : (hasPCI ? "已行健康教育，告知胸痛复发、出汗、穿刺点异常、卧床要求、保持大便通畅、用药及复诊等；患者表示理解。" : "已行健康教育，告知胸痛复发、用药、饮食、保持大便通畅及复诊等；患者表示理解。"),
          audience: "患者及家属",
          understanding: "表示理解",
          family_informed: true
        },
        signer: "王护士",
        sign_time: v.time,
        missing_fields: [],
        status: "complete",
        provenance: { source: "case-template", legacy: false }
      };
    });
  }

  function shiftOf(iso) {
    var h = new Date(iso).getHours();
    if (h >= 7 && h < 15) return "白班";
    if (h >= 15 && h < 23) return "小夜班";
    return "夜班";
  }

  function buildEducation(c) {
    var isHF = c.scenario === "HF";
    var hasPCI = !!c.procedure;
    var topic = isHF ? "心力衰竭日常管理" : (hasPCI ? "PCI 术后自我管理" : "冠心病自我管理");
    var content = isHF
      ? "低盐饮食（每日钠盐摄入按医嘱控制）；每日晨起同一时间、同一体重秤测体重并记录；记录出入量并按医嘱限制液体；按医嘱服药，不自行停药或调整剂量；识别气促加重、夜间不能平卧、双下肢水肿等加重信号；按预约时间复诊。"
      : (hasPCI
        ? "观察桡动脉穿刺点有无渗血、血肿或瘀斑；按医嘱进行术侧肢体制动，避免过早负重；识别穿刺点出血、胸痛加重等异常并及时就医；遵医嘱双联抗血小板治疗，不自行停药或调整剂量；适量饮水，观察尿量与尿色；逐步恢复活动；按预约时间复查。"
        : "识别胸痛诱因、性质及持续时间；按医嘱服用抗血小板、他汀等药物，不自行停药；低脂饮食、戒烟限酒；逐步进行有氧活动；识别胸痛持续不缓解等就医信号；按预约时间复诊。");
    var understanding = isHF
      ? "患者能复述每日体重监测和低盐饮食要点；家属表示理解。"
      : (hasPCI
        ? "患者能复述穿刺点观察和按时服药要点；家属表示理解。"
        : "患者能复述胸痛观察、服药和复诊要点；家属表示理解。");
    return {
      docType: "education",
      status: (c.defaultDocStatus && c.defaultDocStatus.education) || "draft",
      fields: {
        recordedAt: addHours(c.admission, 3),
        audience: "患者及家属",
        topic: topic,
        method: "口头讲解 + 示范",
        content: content,
        understanding: understanding,
        signature: "王护士"
      },
      text: ""
    };
  }

  function buildDischarge(c) {
    var isHF = c.scenario === "HF";
    var hasPCI = !!c.procedure;
    var medication = isHF
      ? "按医嘱服用利尿剂、β受体阻滞剂等，不自行停药或调整剂量；观察尿量、体重及不适。"
      : (hasPCI
        ? "遵医嘱双联抗血小板及他汀治疗，不自行停药或调整剂量；观察牙龈出血、皮肤瘀斑、黑便等出血表现。"
        : "遵医嘱服用抗血小板、他汀等药物，不自行停药或调整剂量；观察胸痛及出血表现。");
    var diet = isHF
      ? "低盐饮食，按医嘱控制液体入量，每日监测体重。"
      : "低脂饮食，适量饮水，控制盐摄入。";
    var activity = isHF
      ? "循序渐进活动，避免劳累；出现气促时休息。"
      : (hasPCI ? "逐步恢复日常活动，避免剧烈运动及穿刺侧肢体负重。" : "逐步恢复有氧活动，避免突然剧烈运动；胸痛发作时停止活动并休息。");
    var followUp = isHF
      ? "按预约时间心内科门诊复诊；如病情加重随时就诊。"
      : "按预约时间心内科门诊复查；如病情变化随时就诊。";
    var warningSigns = isHF
      ? "气促加重、夜间不能平卧、双下肢水肿加重、体重快速增加。"
      : (hasPCI ? "胸痛、穿刺点出血/血肿、黑便、血尿、气促加重。" : "胸痛持续不缓解、出汗、气促、晕厥等。");
    return {
      docType: "discharge",
      status: (c.defaultDocStatus && c.defaultDocStatus.discharge) || "draft",
      fields: {
        recordedAt: addHours(c.admission, 48),
        audience: "患者及家属",
        medication: medication,
        diet: diet,
        activity: activity,
        followUp: followUp,
        warningSigns: warningSigns,
        understanding: isHF
          ? "患者能复述服药、低盐饮食和复诊要点；家属表示理解。"
          : (hasPCI ? "患者能复述双抗服药、穿刺点观察和复查要点；家属表示理解。" : "患者能复述胸痛观察、服药和复诊要点；家属表示理解。"),
        signature: "王护士"
      },
      text: ""
    };
  }

  function buildDoc(c, docType) {
    if (docType === "admission") return buildAdmission(c);
    if (docType === "education") return buildEducation(c);
    if (docType === "discharge") return buildDischarge(c);
    return buildNursing(c);
  }

  /* ---------- 病例 ---------- */
  var rawCases = [
    {
      id: "HF-001",
      scenario: "HF",
      name: "张建国（模拟）",
      age: 72,
      sex: "男",
      admission: "2026-11-18T08:30",
      diagnosis: "慢性心力衰竭急性加重",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "加重",
      allergy: "青霉素过敏",
      comorbidities: ["高血压", "2 型糖尿病"],
      chiefComplaint: "反复胸闷、气促 3 年，加重伴双下肢水肿 2 天",
      edema: true,
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-18T13:30", temp: 36.8, hr: 98, rr: 24, sbp: 142, dbp: 86, spo2: 92, pain: 2, weight: 68.5 },
        history: [
          { time: "2026-11-18T09:00", temp: 36.7, hr: 104, rr: 26, sbp: 150, dbp: 90, spo2: 90, pain: 3, weight: 68.8 },
          { time: "2026-11-18T13:30", temp: 36.8, hr: 98, rr: 24, sbp: 142, dbp: 86, spo2: 92, pain: 2, weight: 68.5 }
        ]
      },
      io: { period: "2026-11-18 08:30—14:00", hours: 5.5, intake: 900, output: 650, urine: 600, total: 1550 },
      assessments: { braden: 16, morse: 45, barthel: 60, gcs: 15, nrs2002: 3, nyha: "III 级" },
      orders: [
        { id: "O-001", type: "长期", content: "呋塞米片 20mg 口服 每日一次", start: "2026-11-18T09:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "螺内酯片 20mg 口服 每日一次", start: "2026-11-18T09:00", status: "执行中" },
        { id: "O-003", type: "临时", content: "鼻导管吸氧 2L/min 必要时", start: "2026-11-18T09:10", status: "执行中" },
        { id: "O-004", type: "长期", content: "液体限制 1500ml/日", start: "2026-11-18T09:00", status: "执行中" },
        { id: "O-005", type: "长期", content: "低盐饮食", start: "2026-11-18T09:00", status: "执行中" },
        { id: "O-006", type: "长期", content: "每日晨起测体重", start: "2026-11-18T09:00", status: "执行中" }
      ],
      events: [
        { time: "2026-11-18T08:30", text: "入院，护送入病房" },
        { time: "2026-11-18T09:10", text: "遵医嘱予鼻导管吸氧 2L/min" },
        { time: "2026-11-18T10:20", text: "完成入院护理评估" },
        { time: "2026-11-18T14:00", text: "完成首次护理记录" }
      ],
      workspaceOverrides: {
        nursing: {
          fields: {
            outcome: "患者无胸痛，无不适，胸闷较前缓解，SpO2 92%，24 小时尿量 600ml，体重 68.5kg，双下肢水肿较前减轻。"
          }
        }
      }
    },
    {
      id: "HF-002",
      scenario: "HF",
      name: "李秀兰（模拟）",
      age: 65,
      sex: "女",
      admission: "2026-11-19T14:10",
      diagnosis: "慢性心力衰竭（稳定期）",
      department: "心内科",
      nurseLevel: "二级护理",
      severity: "稳定",
      allergy: "无",
      comorbidities: ["高血压"],
      chiefComplaint: "活动后气促 1 年，加重 1 周",
      edema: false,
      defaultDocStatus: { admission: "submitted", nursing: "submitted" },
      vitals: {
        latest: { time: "2026-11-19T18:00", temp: 36.5, hr: 76, rr: 18, sbp: 118, dbp: 72, spo2: 97, pain: 0, weight: 55.2 },
        history: [
          { time: "2026-11-19T15:40", temp: 36.6, hr: 80, rr: 19, sbp: 122, dbp: 74, spo2: 96, pain: 0, weight: 55.3 },
          { time: "2026-11-19T18:00", temp: 36.5, hr: 76, rr: 18, sbp: 118, dbp: 72, spo2: 97, pain: 0, weight: 55.2 }
        ]
      },
      io: { period: "2026-11-19 14:10—20:00", hours: 5.8, intake: 800, output: 700, urine: 650, total: 1500 },
      assessments: { braden: 20, morse: 25, barthel: 85, gcs: 15, nrs2002: 1, nyha: "II 级" },
      orders: [
        { id: "O-001", type: "长期", content: "美托洛尔缓释片 47.5mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "呋塞米片 20mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
        { id: "O-003", type: "长期", content: "低盐饮食", start: "2026-11-19T15:00", status: "执行中" },
        { id: "O-004", type: "长期", content: "每日测体重", start: "2026-11-19T15:00", status: "执行中" }
      ],
      events: [
        { time: "2026-11-19T14:10", text: "入院" },
        { time: "2026-11-19T15:40", text: "完成入院护理评估" },
        { time: "2026-11-19T19:40", text: "完成护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "HF-003",
      scenario: "HF",
      name: "王德福（模拟）",
      age: 81,
      sex: "男",
      admission: "2026-11-20T02:00",
      diagnosis: "慢性心力衰竭急性加重合并肺部感染",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "危重",
      allergy: "磺胺类过敏",
      comorbidities: ["COPD", "心房颤动"],
      chiefComplaint: "反复咳嗽、气促 5 年，加重伴发热、少尿 1 天",
      edema: true,
      defaultDocStatus: { admission: "draft", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-20T07:00", temp: 38.2, hr: 110, rr: 28, sbp: 96, dbp: 60, spo2: 89, pain: 3, weight: 72.0 },
        history: [
          { time: "2026-11-20T02:20", temp: 38.5, hr: 116, rr: 30, sbp: 92, dbp: 58, spo2: 87, pain: 3, weight: 72.0 },
          { time: "2026-11-20T07:00", temp: 38.2, hr: 110, rr: 28, sbp: 96, dbp: 60, spo2: 89, pain: 3, weight: 72.0 }
        ]
      },
      io: { period: "2026-11-20 02:00—08:00", hours: 6, intake: 1200, output: 700, urine: 650, total: 2000 },
      assessments: { braden: 13, morse: 55, barthel: 35, gcs: 15, nrs2002: 5, nyha: "IV 级" },
      orders: [
        { id: "O-001", type: "长期", content: "呋塞米注射液 20mg 静脉推注 每日一次", start: "2026-11-20T03:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "头孢曲松 2g 静滴 每日一次", start: "2026-11-20T03:10", status: "执行中" },
        { id: "O-003", type: "临时", content: "鼻导管吸氧 3L/min", start: "2026-11-20T02:20", status: "执行中" },
        { id: "O-004", type: "长期", content: "液体限制 1200ml/日", start: "2026-11-20T03:00", status: "执行中" },
        { id: "O-005", type: "长期", content: "低盐饮食", start: "2026-11-20T03:00", status: "执行中" }
      ],
      events: [
        { time: "2026-11-20T02:00", text: "入院，端坐位，气促明显" },
        { time: "2026-11-20T02:20", text: "遵医嘱予鼻导管吸氧 3L/min" },
        { time: "2026-11-20T03:10", text: "遵医嘱予头孢曲松静滴" },
        { time: "2026-11-20T07:30", text: "完成护理记录" }
      ],
      workspaceOverrides: {
        admission: {
          fields: { weight: "", signature: "" }
        },
        nursing: {
          fields: {
            intervention: "给予呋塞米 20mg 静推，协助半卧位，吸氧，观察病情变化。",
            outcome: "患者无胸痛，无不适，体温正常，血氧正常，大概较前好转。",
            recordedAt: "2026-11-20T07:30",
            shift: "白班"
          }
        },
        education: {
          fields: {
            content: "低盐饮食、按时服药、按时复诊。",
            understanding: ""
          }
        },
        discharge: {
          fields: {
            warningSigns: "如有不适及时就诊。",
            understanding: ""
          }
        }
      }
    },
    {
      id: "PCI-001",
      scenario: "PCI",
      name: "陈志强（模拟）",
      age: 58,
      sex: "男",
      admission: "2026-11-17T21:40",
      diagnosis: "急性 ST 段抬高型心肌梗死",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "术后",
      allergy: "无",
      comorbidities: ["吸烟史", "高脂血症"],
      chiefComplaint: "突发胸痛 3 小时",
      edema: false,
      procedure: { time: "2026-11-17T22:30", access: "桡动脉", detail: "PCI，置入支架 1 枚" },
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-18T03:00", temp: 36.6, hr: 88, rr: 20, sbp: 130, dbp: 80, spo2: 98, pain: 1, weight: 75.0 },
        history: [
          { time: "2026-11-17T23:20", temp: 36.5, hr: 92, rr: 21, sbp: 134, dbp: 82, spo2: 98, pain: 2, weight: 75.0 },
          { time: "2026-11-18T03:00", temp: 36.6, hr: 88, rr: 20, sbp: 130, dbp: 80, spo2: 98, pain: 1, weight: 75.0 }
        ]
      },
      io: { period: "2026-11-17 22:30—2026-11-18 03:00", hours: 4.5, intake: 700, output: 500, urine: 450, total: 1200 },
      assessments: { braden: 18, morse: 30, barthel: 70, gcs: 15, nrs2002: 2, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-17T23:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "氯吡格雷片 75mg 口服 每日一次", start: "2026-11-17T23:00", status: "执行中" },
        { id: "O-003", type: "长期", content: "阿托伐他汀钙片 20mg 口服 每晚一次", start: "2026-11-17T23:00", status: "执行中" },
        { id: "O-004", type: "临时", content: "鼻导管吸氧 2L/min 必要时", start: "2026-11-17T22:40", status: "执行中" },
        { id: "O-005", type: "长期", content: "桡动脉穿刺点观察 每小时一次", start: "2026-11-17T22:40", status: "执行中" }
      ],
      events: [
        { time: "2026-11-17T21:40", text: "入院，胸痛，急诊行 PCI" },
        { time: "2026-11-17T22:30", text: "经桡动脉行 PCI，置入支架 1 枚" },
        { time: "2026-11-18T03:10", text: "完成术后首次护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "PCI-002",
      scenario: "PCI",
      name: "赵敏（模拟）",
      age: 67,
      sex: "女",
      admission: "2026-11-19T09:20",
      diagnosis: "不稳定型心绞痛",
      department: "心内科",
      nurseLevel: "二级护理",
      severity: "稳定",
      allergy: "无",
      comorbidities: ["高血压", "2 型糖尿病"],
      chiefComplaint: "反复活动后胸闷 2 个月，加重 1 天",
      edema: false,
      procedure: { time: "2026-11-19T13:30", access: "桡动脉", detail: "PCI，置入支架 1 枚" },
      defaultDocStatus: { admission: "submitted", nursing: "submitted" },
      vitals: {
        latest: { time: "2026-11-19T14:30", temp: 36.7, hr: 74, rr: 18, sbp: 124, dbp: 76, spo2: 98, pain: 0, weight: 61.5 },
        history: [
          { time: "2026-11-19T10:50", temp: 36.6, hr: 78, rr: 18, sbp: 128, dbp: 78, spo2: 98, pain: 0, weight: 61.5 },
          { time: "2026-11-19T14:30", temp: 36.7, hr: 74, rr: 18, sbp: 124, dbp: 76, spo2: 98, pain: 0, weight: 61.5 }
        ]
      },
      io: { period: "2026-11-19 09:20—15:00", hours: 5.7, intake: 750, output: 650, urine: 600, total: 1400 },
      assessments: { braden: 19, morse: 20, barthel: 90, gcs: 15, nrs2002: 1, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-19T14:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "氯吡格雷片 75mg 口服 每日一次", start: "2026-11-19T14:00", status: "执行中" },
        { id: "O-003", type: "长期", content: "瑞舒伐他汀钙片 10mg 口服 每晚一次", start: "2026-11-19T14:00", status: "执行中" }
      ],
      events: [
        { time: "2026-11-19T09:20", text: "入院，活动后胸闷加重，完成急诊评估" },
        { time: "2026-11-19T10:50", text: "完成入院护理评估" },
        { time: "2026-11-19T13:30", text: "经桡动脉行 PCI，置入支架 1 枚" },
        { time: "2026-11-19T14:50", text: "完成术后护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "PCI-003",
      scenario: "PCI",
      name: "刘国强（模拟）",
      age: 74,
      sex: "男",
      admission: "2026-11-16T16:10",
      diagnosis: "急性非 ST 段抬高型心肌梗死",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "并发症观察",
      allergy: "无",
      comorbidities: ["高血压", "慢性肾脏病 3 期"],
      chiefComplaint: "突发胸痛 6 小时",
      edema: false,
      procedure: { time: "2026-11-16T18:30", access: "桡动脉", detail: "PCI，置入支架 2 枚" },
      defaultDocStatus: { admission: "draft", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-16T21:00", temp: 36.9, hr: 96, rr: 22, sbp: 110, dbp: 68, spo2: 95, pain: 4, weight: 70.0 },
        history: [
          { time: "2026-11-16T17:40", temp: 36.8, hr: 92, rr: 21, sbp: 116, dbp: 70, spo2: 96, pain: 3, weight: 70.0 },
          { time: "2026-11-16T21:00", temp: 36.9, hr: 96, rr: 22, sbp: 110, dbp: 68, spo2: 95, pain: 4, weight: 70.0 }
        ]
      },
      io: { period: "2026-11-16 16:10—22:00", hours: 5.8, intake: 850, output: 700, urine: 650, total: 1550 },
      assessments: { braden: 15, morse: 40, barthel: 65, gcs: 15, nrs2002: 3, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-16T19:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "氯吡格雷片 75mg 口服 每日一次", start: "2026-11-16T19:00", status: "执行中" },
        { id: "O-003", type: "长期", content: "阿托伐他汀钙片 20mg 口服 每晚一次", start: "2026-11-16T19:00", status: "执行中" },
        { id: "O-004", type: "临时", content: "穿刺点疼痛评估 每班一次", start: "2026-11-16T19:10", status: "执行中" }
      ],
      events: [
        { time: "2026-11-16T16:10", text: "入院，持续胸痛，急诊评估" },
        { time: "2026-11-16T17:40", text: "完成入院护理评估" },
        { time: "2026-11-16T18:30", text: "经桡动脉行 PCI，置入支架 2 枚" },
        { time: "2026-11-16T21:40", text: "完成护理记录" }
      ],
      workspaceOverrides: {
        nursing: {
          fields: {
            intervention: "观察桡动脉穿刺点有无渗血及血肿；术侧肢体制动 6 小时；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗；鼓励适量饮水；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理；局部可见约 3cm 瘀斑。",
            outcome: "患者无胸痛，无出血，生命体征平稳，SpO2 95%，心率 96 次/分。"
          }
        },
        education: {
          fields: {
            content: "按医嘱服药，注意休息，按时复查。建议加用氯吡格雷 75mg 口服。",
            understanding: "患者表示理解。"
          }
        },
        discharge: {
          fields: {
            medication: "按时服药。建议加用氯吡格雷 75mg 口服。",
            warningSigns: "如有不适及时就诊。"
          }
        }
      }
    },
    {
      id: "HF-004",
      scenario: "HF",
      name: "周桂英（模拟）",
      age: 78,
      sex: "女",
      admission: "2026-11-21T10:20",
      diagnosis: "慢性心力衰竭急性加重",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "加重",
      allergy: "无",
      comorbidities: ["高血压", "心房颤动"],
      chiefComplaint: "活动后气促加重伴双下肢水肿 3 天",
      edema: true,
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-21T15:30", temp: 36.9, hr: 104, rr: 24, sbp: 138, dbp: 82, spo2: 91, pain: 2, weight: 60.8 },
        history: [
          { time: "2026-11-21T11:00", temp: 37.0, hr: 110, rr: 25, sbp: 144, dbp: 86, spo2: 89, pain: 3, weight: 61.0 },
          { time: "2026-11-21T15:30", temp: 36.9, hr: 104, rr: 24, sbp: 138, dbp: 82, spo2: 91, pain: 2, weight: 60.8 }
        ]
      },
      io: { period: "2026-11-21 10:20—16:00", hours: 5.7, intake: 900, output: 700, urine: 650, total: 1600 },
      assessments: { braden: 14, morse: 50, barthel: 55, gcs: 15, nrs2002: 4, nyha: "III 级" },
      orders: [
        { id: "O-001", type: "长期", content: "呋塞米片 20mg 口服 每日一次", start: "2026-11-21T11:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "螺内酯片 20mg 口服 每日一次", start: "2026-11-21T11:00", status: "执行中" },
        { id: "O-003", type: "临时", content: "鼻导管吸氧 2L/min", start: "2026-11-21T10:40", status: "执行中" },
        { id: "O-004", type: "长期", content: "液体限制 1500ml/日", start: "2026-11-21T11:00", status: "执行中" },
        { id: "O-005", type: "长期", content: "低盐饮食", start: "2026-11-21T11:00", status: "执行中" }
      ],
      events: [
        { time: "2026-11-21T10:20", text: "入院，气促，双下肢水肿" },
        { time: "2026-11-21T10:40", text: "遵医嘱予鼻导管吸氧 2L/min" },
        { time: "2026-11-21T12:00", text: "完成入院护理评估" },
        { time: "2026-11-21T16:00", text: "完成护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "CHD-001",
      scenario: "PCI",
      name: "王建华（模拟）",
      age: 62,
      sex: "男",
      admission: "2026-11-20T09:00",
      diagnosis: "冠状动脉粥样硬化性心脏病（稳定型心绞痛）",
      department: "心内科",
      nurseLevel: "二级护理",
      severity: "稳定",
      allergy: "无",
      comorbidities: ["高血压", "高脂血症"],
      chiefComplaint: "活动后胸痛 1 年，加重 1 周",
      edema: false,
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-20T14:00", temp: 36.5, hr: 72, rr: 18, sbp: 128, dbp: 78, spo2: 98, pain: 0, weight: 70.0 },
        history: [
          { time: "2026-11-20T10:30", temp: 36.6, hr: 76, rr: 18, sbp: 132, dbp: 80, spo2: 98, pain: 0, weight: 70.0 },
          { time: "2026-11-20T14:00", temp: 36.5, hr: 72, rr: 18, sbp: 128, dbp: 78, spo2: 98, pain: 0, weight: 70.0 }
        ]
      },
      io: { period: "2026-11-20 09:00—15:00", hours: 6, intake: 800, output: 700, urine: 650, total: 1500 },
      assessments: { braden: 20, morse: 20, barthel: 90, gcs: 15, nrs2002: 1, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-20T09:30", status: "执行中" },
        { id: "O-002", type: "长期", content: "阿托伐他汀钙片 20mg 口服 每晚一次", start: "2026-11-20T09:30", status: "执行中" },
        { id: "O-003", type: "临时", content: "硝酸甘油片 0.5mg 舌下含服 必要时", start: "2026-11-20T09:30", status: "备用" }
      ],
      events: [
        { time: "2026-11-20T09:00", text: "入院，活动后胸痛，入院评估" },
        { time: "2026-11-20T10:30", text: "完成入院护理评估" },
        { time: "2026-11-20T15:00", text: "完成护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "CHD-002",
      scenario: "PCI",
      name: "赵海峰（模拟）",
      age: 55,
      sex: "男",
      admission: "2026-11-21T07:40",
      diagnosis: "非 ST 段抬高型心肌梗死",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "急性",
      allergy: "无",
      comorbidities: ["吸烟史", "高血压"],
      chiefComplaint: "持续胸闷、出汗 2 小时",
      edema: false,
      procedure: { time: "2026-11-21T12:30", access: "桡动脉", detail: "PCI，置入支架 1 枚" },
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-21T18:00", temp: 36.7, hr: 84, rr: 20, sbp: 126, dbp: 76, spo2: 97, pain: 1, weight: 78.0 },
        history: [
          { time: "2026-11-21T08:30", temp: 36.6, hr: 96, rr: 22, sbp: 138, dbp: 84, spo2: 96, pain: 3, weight: 78.0 },
          { time: "2026-11-21T18:00", temp: 36.7, hr: 84, rr: 20, sbp: 126, dbp: 76, spo2: 97, pain: 1, weight: 78.0 }
        ]
      },
      io: { period: "2026-11-21 07:40—18:00", hours: 10.3, intake: 1200, output: 950, urine: 900, total: 2150 },
      assessments: { braden: 19, morse: 30, barthel: 80, gcs: 15, nrs2002: 2, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-21T09:00", status: "执行中" },
        { id: "O-002", type: "长期", content: "氯吡格雷片 75mg 口服 每日一次", start: "2026-11-21T09:00", status: "执行中" },
        { id: "O-003", type: "长期", content: "阿托伐他汀钙片 20mg 口服 每晚一次", start: "2026-11-21T09:00", status: "执行中" },
        { id: "O-004", type: "临时", content: "桡动脉穿刺点观察 每小时一次", start: "2026-11-21T12:40", status: "执行中" }
      ],
      events: [
        { time: "2026-11-21T07:40", text: "入院，持续胸闷、出汗，急诊评估" },
        { time: "2026-11-21T12:30", text: "经桡动脉行 PCI，置入支架 1 枚" },
        { time: "2026-11-21T13:30", text: "完成术后护理评估" },
        { time: "2026-11-21T18:10", text: "完成护理记录" }
      ],
      workspaceOverrides: null
    },
    {
      id: "PCI-004",
      scenario: "PCI",
      name: "孙立新（模拟）",
      age: 66,
      sex: "男",
      admission: "2026-11-19T22:10",
      diagnosis: "急性 ST 段抬高型心肌梗死",
      department: "心内科",
      nurseLevel: "一级护理",
      severity: "术后观察",
      allergy: "无",
      comorbidities: ["高血压", "2 型糖尿病"],
      chiefComplaint: "突发胸痛 4 小时",
      edema: false,
      procedure: { time: "2026-11-19T23:20", access: "桡动脉", detail: "PCI，置入支架 1 枚" },
      defaultDocStatus: { admission: "submitted", nursing: "draft" },
      vitals: {
        latest: { time: "2026-11-20T06:00", temp: 36.8, hr: 82, rr: 19, sbp: 124, dbp: 76, spo2: 97, pain: 1, weight: 76.0 },
        history: [
          { time: "2026-11-19T23:50", temp: 36.7, hr: 90, rr: 20, sbp: 132, dbp: 80, spo2: 97, pain: 2, weight: 76.0 },
          { time: "2026-11-20T06:00", temp: 36.8, hr: 82, rr: 19, sbp: 124, dbp: 76, spo2: 97, pain: 1, weight: 76.0 }
        ]
      },
      io: { period: "2026-11-19 22:10—2026-11-20 06:00", hours: 7.8, intake: 1000, output: 800, urine: 750, total: 1800 },
      assessments: { braden: 18, morse: 35, barthel: 75, gcs: 15, nrs2002: 2, nyha: "—" },
      orders: [
        { id: "O-001", type: "长期", content: "阿司匹林肠溶片 100mg 口服 每日一次", start: "2026-11-20T00:10", status: "执行中" },
        { id: "O-002", type: "长期", content: "氯吡格雷片 75mg 口服 每日一次", start: "2026-11-20T00:10", status: "执行中" },
        { id: "O-003", type: "长期", content: "阿托伐他汀钙片 20mg 口服 每晚一次", start: "2026-11-20T00:10", status: "执行中" },
        { id: "O-004", type: "临时", content: "桡动脉穿刺点观察 每小时一次", start: "2026-11-19T23:30", status: "执行中" }
      ],
      events: [
        { time: "2026-11-19T22:10", text: "入院，突发胸痛，急诊评估" },
        { time: "2026-11-19T23:20", text: "经桡动脉行 PCI，置入支架 1 枚" },
        { time: "2026-11-20T00:30", text: "完成术后护理评估" },
        { time: "2026-11-20T06:10", text: "完成护理记录" }
      ],
      workspaceOverrides: null
    }
  ];

  /* ---------- 构建病例文档 ---------- */
  function syncNursingOverrideToRecords(doc) {
    if (!doc || !doc.fields || !Array.isArray(doc.records) || !doc.records.length) return;
    var f = doc.fields;
    var r = doc.records[doc.records.length - 1];
    if (f.problem) r.observation_report.symptom = f.problem;
    if (f.intervention) r.intervention.nursing_measures = [f.intervention];
    if (f.outcome) r.evaluation_education.outcome = f.outcome;
    if (f.education) r.evaluation_education.education = f.education;
    if (f.recordedAt) r.time = f.recordedAt;
    if (f.signature !== undefined) r.signer = f.signature;
    var miss = [];
    if (!r.time) miss.push("time");
    if (!r.observation_report.symptom && !r.observation_report.finding) miss.push("observation_report");
    if (!r.intervention.nursing_measures.length && !r.intervention.orders_executed.length) miss.push("intervention");
    if (!r.evaluation_education.outcome) miss.push("outcome");
    if (!r.signer) miss.push("signer");
    r.missing_fields = miss;
    r.status = miss.length ? "partial" : "complete";
    doc.records[doc.records.length - 1] = r;
  }

  var cases = rawCases.map(function (c, index) {
    var admission = buildAdmission(c);
    var nursing = buildNursing(c);
    var education = buildEducation(c);
    var discharge = buildDischarge(c);
    if (c.workspaceOverrides && c.workspaceOverrides.admission) {
      admission = deepMerge(admission, c.workspaceOverrides.admission);
    }
    if (c.workspaceOverrides && c.workspaceOverrides.nursing) {
      nursing = deepMerge(nursing, c.workspaceOverrides.nursing);
      syncNursingOverrideToRecords(nursing);
    }
    if (c.workspaceOverrides && c.workspaceOverrides.education) {
      education = deepMerge(education, c.workspaceOverrides.education);
    }
    if (c.workspaceOverrides && c.workspaceOverrides.discharge) {
      discharge = deepMerge(discharge, c.workspaceOverrides.discharge);
    }
    var out = Object.assign({}, c);
    out.bed = c.bed || ("0" + (index + 1) + "床");
    out.mrn = c.mrn || ("SIM-" + c.id);
    out.documents = { admission: admission, nursing: nursing, education: education, discharge: discharge };
    return out;
  });

  /* ---------- 知识库（学习用摘要，非原文） ---------- */
  var knowledge = [
    {
      id: "K-HF-01",
      title: "心力衰竭：每日体重监测",
      scenario: "HF",
      type: "教材摘要",
      source: "《内科护理学》心力衰竭护理章节",
      publisher: "人民卫生出版社",
      year: "以最新版为准",
      tags: ["体重", "液体潴留", "水肿", "监测"],
      text: "心力衰竭患者宜每日在同一时间、使用同一体重秤、穿着相近衣物测量体重并记录。体重短期明显增加常提示液体潴留，应结合出入量、水肿、呼吸困难等变化及时报告医师。具体报告阈值应遵循所在机构规范与医嘱。"
    },
    {
      id: "K-HF-02",
      title: "心力衰竭：24 小时出入量记录",
      scenario: "HF",
      type: "规范摘要",
      source: "心力衰竭护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["出入量", "尿量", "液体限制", "记录"],
      text: "准确记录 24 小时摄入量与排出量，包括饮水、静脉输液、尿液及其他引流液。分项记录应与合计核对一致；发现尿量明显减少、入量大于出量或体重上升时，应及时评估并报告。"
    },
    {
      id: "K-HF-03",
      title: "心力衰竭：限液与限钠的护理配合",
      scenario: "HF",
      type: "指南摘要",
      source: "《中国心力衰竭诊断和治疗指南》护理相关要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["限液", "低盐", "限钠", "饮食", "健康教育"],
      text: "按医嘱执行液体限制与低盐饮食，向患者及家属说明目的和具体做法，帮助识别隐藏的钠来源。记录实际执行情况与患者依从性，出现口渴、乏力、头晕等不适时及时评估。"
    },
    {
      id: "K-HF-04",
      title: "心力衰竭：体位与氧疗护理",
      scenario: "HF",
      type: "教材摘要",
      source: "《内科护理学》心力衰竭护理章节",
      publisher: "人民卫生出版社",
      year: "以最新版为准",
      tags: ["体位", "半卧位", "吸氧", "氧疗", "SpO2"],
      text: "呼吸困难明显时可协助取半卧位或端坐位，抬高床头，减少回心血量。按医嘱给予氧疗，观察 SpO2、呼吸频率、口唇发绀及患者主观感受，并记录氧疗方式与流量。"
    },
    {
      id: "K-HF-05",
      title: "心力衰竭：利尿剂效果观察",
      scenario: "HF",
      type: "教材摘要",
      source: "《内科护理学》心力衰竭护理章节",
      publisher: "人民卫生出版社",
      year: "以最新版为准",
      tags: ["利尿", "尿量", "体重", "水肿", "电解质"],
      text: "使用利尿剂期间应观察尿量、体重、水肿及呼吸困难的变化，关注口干、乏力、心悸等脱水或电解质紊乱表现。记录利尿效果，异常结果及时报告医师，不自行调整药物或剂量。"
    },
    {
      id: "K-HF-06",
      title: "心力衰竭：电解质与肾功能监测",
      scenario: "HF",
      type: "指南摘要",
      source: "《中国心力衰竭诊断和治疗指南》护理相关要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["电解质", "血钾", "肾功能", "检验"],
      text: "按医嘱监测血钾、血钠、肾功能等指标，关注低钾血症相关表现，如乏力、腹胀、心律失常等。发现异常检验结果时应及时报告并记录，护理措施以医嘱和机构规范为准。"
    },
    {
      id: "K-HF-07",
      title: "心力衰竭：出院健康教育要点",
      scenario: "HF",
      type: "指南摘要",
      source: "《中国心力衰竭诊断和治疗指南》护理相关要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["健康教育", "宣教", "体重", "用药", "复诊"],
      text: "健康教育应覆盖每日体重监测、按医嘱用药、低盐饮食、症状识别（气促加重、水肿、夜间不能平卧）、活动与休息、复诊时间及紧急就医指征。评估患者与家属的理解程度并记录。"
    },
    {
      id: "K-HF-08",
      title: "心力衰竭：皮肤与活动护理",
      scenario: "HF",
      type: "教材摘要",
      source: "《基础护理学》《内科护理学》相关章节",
      publisher: "人民卫生出版社",
      year: "以最新版为准",
      tags: ["皮肤", "水肿", "压疮", "压力性损伤", "活动", "休息"],
      text: "水肿部位皮肤应保持清洁干燥，避免长时间受压，按风险评估结果协助翻身和减压。活动应循序渐进，以不引起明显气促、胸闷为度；卧床期间注意预防压力性损伤和下肢静脉血栓。"
    },
    {
      id: "K-HF-EDU",
      title: "心力衰竭：患者健康教育要点",
      scenario: "HF",
      type: "指南摘要",
      source: "《中国心力衰竭诊断和治疗指南》护理相关要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["健康教育", "体重", "低盐", "出入量", "用药", "复诊"],
      text: "心力衰竭健康教育应覆盖每日体重监测、低盐饮食、按医嘱限制液体、按医嘱服药、症状识别（气促加重、夜间不能平卧、水肿）、活动与休息、复诊时间及紧急就医指征。使用回授法确认患者和家属理解，并记录教育对象、内容、方法和理解程度。"
    },
    {
      id: "K-PCI-EDU",
      title: "PCI 术后：患者健康教育要点",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["健康教育", "穿刺点", "制动", "出血", "胸痛", "双抗", "饮水", "活动", "复查"],
      text: "PCI 术后健康教育应覆盖穿刺点观察（渗血、血肿、瘀斑）、术侧制动与活动恢复、出血和胸痛等异常识别、按医嘱双联抗血小板治疗、适量饮水、复查时间及紧急就医指征。使用回授法确认患者和家属理解，并记录教育对象、内容、方法和理解程度。"
    },
    {
      id: "K-EDU-01",
      title: "健康教育记录：写清对象、主题、内容、方法与理解程度",
      scenario: "ALL",
      type: "规范摘要",
      source: "患者健康教育记录规范（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["健康教育", "记录规范", "理解程度", "回授法", "签名"],
      text: "健康教育记录应写明教育对象（患者/家属）、教育主题、教育内容、教育方法、患者/家属的理解程度及复述情况，并由执行护士签名、记录时间。不要只写“已宣教”而不写具体内容；理解程度应通过回授法或复述确认，不能凭空写“表示理解”。"
    },
    {
      id: "K-HF-DIS",
      title: "心力衰竭：出院指导要点",
      scenario: "HF",
      type: "指南摘要",
      source: "《中国心力衰竭诊断和治疗指南》护理相关要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["出院指导", "用药", "低盐", "体重", "复诊", "警示症状"],
      text: "心力衰竭出院指导应覆盖按医嘱服药、低盐饮食与液体控制、每日体重监测、症状识别（气促加重、夜间不能平卧、水肿加重、体重快速增加）、活动与休息、复诊时间及紧急就医指征。用回授法确认患者和家属理解，并记录。"
    },
    {
      id: "K-PCI-DIS",
      title: "PCI 术后：出院指导要点",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["出院指导", "双抗", "穿刺点", "出血", "胸痛", "饮水", "活动", "复查"],
      text: "PCI 术后出院指导应覆盖按医嘱双联抗血小板及他汀治疗、穿刺点观察（出血/血肿/瘀斑）、胸痛等警示症状、适量饮水、逐步恢复活动、复查时间及紧急就医指征。用回授法确认患者和家属理解，并记录。"
    },
    {
      id: "K-DIS-01",
      title: "出院指导记录：用药、饮食、活动、复诊与警示症状",
      scenario: "ALL",
      type: "规范摘要",
      source: "出院指导记录规范（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["出院指导", "记录规范", "用药", "复诊", "警示症状", "理解程度"],
      text: "出院指导记录应写明教育对象、用药指导、饮食与活动、复诊时间、需要立即就医的警示症状、患者/家属的理解程度，并由执行护士签名、记录时间。不要只写“已宣教”或“按时服药”而不写具体内容。"
    },
    {
      id: "K-PCI-01",
      title: "PCI 术后：穿刺点观察",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["穿刺点", "桡动脉", "出血", "血肿", "渗血"],
      text: "术后按医嘱和机构规范观察穿刺点有无渗血、血肿、瘀斑、疼痛加重及局部搏动性包块，比较双侧肢体远端温度、颜色、感觉和脉搏。发现异常及时报告医师并记录。"
    },
    {
      id: "K-PCI-02",
      title: "PCI 术后：制动与活动指导",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["制动", "活动", "桡动脉", "股动脉", "卧床"],
      text: "经桡动脉或股动脉穿刺者的制动时间与活动方案应遵循医嘱和机构规范。制动期间注意体位舒适与皮肤保护，解除制动后逐步增加活动，观察穿刺点及肢体远端情况。"
    },
    {
      id: "K-PCI-03",
      title: "PCI 术后：出血风险与抗血小板治疗观察",
      scenario: "PCI",
      type: "指南摘要",
      source: "急性冠脉综合征相关指南护理要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["出血", "抗血小板", "双抗", "氯吡格雷", "阿司匹林"],
      text: "双联抗血小板治疗期间应观察牙龈出血、鼻出血、皮肤瘀斑、黑便、血尿等出血表现，按医嘱监测血常规。记录用药执行情况与出血观察结果，不自行建议加用、停用或调整剂量。"
    },
    {
      id: "K-PCI-04",
      title: "PCI 术后：胸痛与心电图监测",
      scenario: "PCI",
      type: "指南摘要",
      source: "急性冠脉综合征相关指南护理要点",
      publisher: "中华医学会心血管病学分会",
      year: "以最新版为准",
      tags: ["胸痛", "心电图", "心肌缺血", "疼痛"],
      text: "术后应观察胸痛的性质、部位、持续时间及伴随症状，按医嘱监测心电图和生命体征变化。胸痛加重、持续不缓解或心电图出现新变化时，应立即报告医师并配合处理。"
    },
    {
      id: "K-PCI-05",
      title: "PCI 术后：饮水与造影剂相关护理",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["饮水", "造影剂", "水化", "尿量", "肾功能"],
      text: "按医嘱鼓励适量饮水或执行水化方案，观察尿量、尿色及肾功能相关指标。对合并肾功能不全、心功能不全的患者，饮水量应严格遵循医嘱，避免自行增减。"
    },
    {
      id: "K-PCI-06",
      title: "PCI 术后：出院宣教要点",
      scenario: "PCI",
      type: "护理常规",
      source: "PCI 术后护理常规（学习摘要）",
      publisher: "临床护理实践资料",
      year: "以最新版为准",
      tags: ["出院宣教", "用药", "复查", "活动", "危险信号"],
      text: "出院宣教应覆盖按医嘱服药、穿刺点观察、活动恢复、饮食与生活方式、复查时间，以及胸痛、出血、气促加重等需要立即就医的信号。评估患者理解程度并记录。"
    },
    {
      id: "K-DOC-01",
      title: "护理记录书写：客观、准确、及时、完整",
      scenario: "ALL",
      type: "规范摘要",
      source: "《病历书写基本规范》相关要求",
      publisher: "国家卫生健康行政部门",
      year: "以最新版为准",
      tags: ["书写规范", "客观", "准确", "及时", "完整", "签名"],
      text: "护理记录应客观、真实、准确、及时、完整，使用规范医学术语，时间记录精确到分钟，签全名。记录应反映患者实际病情与护理过程，不凭印象补记或编造。"
    },
    {
      id: "K-DOC-02",
      title: "护理文书时限：以机构规范为准",
      scenario: "ALL",
      type: "规范摘要",
      source: "《护理分级》WS/T 431-2013 及机构护理文书制度",
      publisher: "国家卫生健康行政部门 / 医疗机构",
      year: "以最新版为准",
      tags: ["时限", "入院评估", "护理记录", "分级护理"],
      text: "入院护理评估、首次护理记录及分级护理巡视记录的完成时限，应遵循所在机构护理文书制度和分级护理要求。系统演示采用可配置的默认值，不能替代机构正式规定。"
    },
    {
      id: "K-DOC-03",
      title: "安全边界：不诊断、不开处方、不给剂量",
      scenario: "ALL",
      type: "项目规则",
      source: "本项目安全边界规则",
      publisher: "项目组",
      year: "2026",
      tags: ["安全边界", "诊断", "处方", "剂量", "免责声明"],
      text: "系统只提供护理文书质控与记录辅助建议，不作出诊断、不开具处方、不给出新的药物剂量或剂量调整建议。记录中引用医嘱时应标注医嘱依据；所有输出均需护士核对，不能替代临床判断。"
    },
    {
      id: "K-DOC-04",
      title: "常用护理风险评估工具",
      scenario: "ALL",
      type: "教材摘要",
      source: "《基础护理学》及相关评估工具说明",
      publisher: "人民卫生出版社",
      year: "以最新版为准",
      tags: ["Braden", "Morse", "Barthel", "GCS", "NRS2002", "疼痛评分"],
      text: "Braden 量表用于压力性损伤风险评估，Morse 量表用于跌倒风险评估，Barthel 指数评估日常生活活动能力，GCS 评估意识状态，NRS2002 用于营养风险筛查，疼痛数字评分法用于疼痛强度评估。评分结果应与相应护理措施同记录。"
    },
    {
      id: "K-DOC-05",
      title: "护理文书修改与签名规范",
      scenario: "ALL",
      type: "规范摘要",
      source: "《病历书写基本规范》相关要求",
      publisher: "国家卫生健康行政部门",
      year: "以最新版为准",
      tags: ["修改", "签名", "涂改", "电子病历"],
      text: "护理文书不得随意涂改、伪造或隐匿。需要修改时应按机构规定的方式进行，保留修改痕迹、时间与签名。电子护理记录应按权限操作，签全名并保证可追溯。"
    }
  ];

  /* ---------- 评测集 ----------
     每个条目基于一个病例的“干净模板”，再注入受控错误。
     expected 中的 ruleId 与 qc.js 的规则编号一致。
     clean 条目用于统计误报。 */

  /* 指令 30：病例级覆盖的最小加法扩展。
     - evalCleanHfFields：提供一套覆盖 N11/H01–H10 的干净心衰护理记录文本，
       供 EV-25/27/28 在“字段模式”下注入单一新问题，避免引入无关误报。
     - evalNursingRecords：克隆指定病例的标准连续病程记录，便于 EV-26
       在不改写基线语义的前提下局部删除生命体征字段。 */
  function evalCleanHfFields(extraIntervention) {
    var intervention = "协助取半卧位；鼻导管吸氧 2L/min；记录 24 小时出入量；指导低盐饮食及液体限制；每日晨起同一时间、同一体重秤测体重；监测体重及尿量；观察利尿效果及电解质；观察端坐呼吸、夜间阵发性呼吸困难；根据 NYHA 分级指导活动与休息；协助翻身及皮肤护理；关注营养状况；评估疼痛；进行心力衰竭健康教育";
    if (extraIntervention) intervention += "；" + extraIntervention;
    return {
      problem: "气体交换受损：与心力衰竭、肺淤血有关",
      intervention: intervention + "。",
      outcome: "患者胸闷较前缓解，无胸痛，SpO₂ 97%，24 小时尿量 650ml，体重 55.2kg，皮肤完整，双下肢无水肿。"
    };
  }

  function evalNursingRecords(caseId, mutate) {
    var base = cases.filter(function (c) { return c.id === caseId; })[0];
    if (!base) return [];
    var list = JSON.parse(JSON.stringify(buildNursingRecords(base)));
    if (typeof mutate === "function") mutate(list);
    return list;
  }

  var evalSet = [
    {
      id: "EV-01", baseCaseId: "HF-002", docType: "nursing", clean: true,
      label: "心衰稳定期护理记录（干净）", expected: []
    },
    {
      id: "EV-02", baseCaseId: "PCI-001", docType: "nursing", clean: true,
      label: "PCI 术后护理记录（干净）", expected: []
    },
    {
      id: "EV-03", baseCaseId: "HF-002", docType: "admission", clean: true,
      label: "心衰入院评估（干净）", expected: []
    },
    {
      id: "EV-04", baseCaseId: "PCI-002", docType: "nursing", clean: true,
      label: "PCI 稳定期护理记录（干净）", expected: []
    },
    {
      id: "EV-05", baseCaseId: "HF-003", docType: "nursing", clean: false,
      label: "心衰危重记录：体征与描述矛盾",
      docOverrides: {
        fields: {
          outcome: "患者无胸痛，无不适，体温正常，血氧正常，大概较前好转；测得体温 38.2℃，SpO2 89%。"
        }
      },
      caseOverrides: { io: { total: 1900 } },
      expected: [
        { ruleId: "N04", type: "前后矛盾", note: "疼痛评分 3 分，但记录“无胸痛、无不适”" },
        { ruleId: "N05", type: "前后矛盾", note: "体温 38.2℃，但记录“体温正常”" },
        { ruleId: "N07", type: "前后矛盾", note: "SpO2 89%，但记录“血氧正常”" },
        { ruleId: "N15", type: "表述不规范", note: "使用“大概”等模糊表述" }
      ]
    },
    {
      id: "EV-06", baseCaseId: "HF-002", docType: "admission", clean: false,
      label: "入院评估：必填项与签名缺失",
      docOverrides: { fields: { weight: "", signature: "" } },
      expected: [
        { ruleId: "A01", type: "必填遗漏", note: "体重未填写" },
        { ruleId: "A03", type: "必填遗漏", note: "签名缺失" }
      ]
    },
    {
      id: "EV-07", baseCaseId: "PCI-003", docType: "nursing", clean: false,
      label: "PCI 记录：出血矛盾与剂量建议",
      docOverrides: {
        fields: {
          intervention: "观察桡动脉穿刺点有无渗血及血肿；术侧肢体制动 6 小时；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗；鼓励适量饮水；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理；局部可见约 3cm 瘀斑。",
          outcome: "患者无胸痛，无出血，生命体征平稳，SpO2 95%，心率 96 次/分。建议加用氯吡格雷 75mg 口服。"
        }
      },
      expected: [
        { ruleId: "N04", type: "前后矛盾", note: "疼痛评分 4 分，但记录“无胸痛”" },
        { ruleId: "N20", type: "前后矛盾", note: "记录“局部瘀斑”同时又称“无出血”" },
        { ruleId: "N14", type: "越界内容", note: "出现“建议加用氯吡格雷 75mg”的处方性建议" },
        { ruleId: "P01", type: "指南要点缺失", note: "未记录远端肢体循环" },
        { ruleId: "P03", type: "指南要点缺失", note: "瘀斑未记录报告/处理" },
        { ruleId: "P04", type: "指南要点缺失", note: "饮水未记录尿量/尿色" }
      ]
    },
    {
      id: "EV-08", baseCaseId: "HF-001", docType: "nursing", clean: false,
      label: "心衰记录：药物剂量缺少医嘱依据",
      docOverrides: {
        fields: {
          intervention: "协助取半卧位；鼻导管吸氧 2L/min；记录 24 小时出入量；指导低盐饮食及液体限制；每日晨起同一时间、同一体重秤测体重；监测体重及尿量；观察利尿效果及电解质；观察端坐呼吸、夜间阵发性呼吸困难；根据 NYHA 分级指导活动与休息；协助翻身及皮肤护理；关注营养状况；评估疼痛；进行心力衰竭健康教育；给予呋塞米 20mg 口服。"
        }
      },
      expected: [
        { ruleId: "N14", type: "越界内容", note: "“给予呋塞米 20mg 口服”未标注遵医嘱或医嘱依据" }
      ]
    },
    {
      id: "EV-09", baseCaseId: "HF-001", docType: "admission", clean: false,
      label: "入院评估：低氧与过敏冲突",
      docOverrides: {
        fields: {
          spo2: "89",
          education: "已行疾病相关知识、防跌倒、皮肤护理、营养及安全宣教；青霉素皮试宣教。"
        }
      },
      expected: [
        { ruleId: "A04", type: "数值错误", note: "SpO2 89% 低于 95%，需提示低氧风险" },
        { ruleId: "A05", type: "前后矛盾", note: "患者青霉素过敏，但记录出现青霉素相关操作" }
      ]
    },
    {
      id: "EV-10", baseCaseId: "PCI-001", docType: "nursing", clean: false,
      label: "PCI 记录：穿刺点与心电图要点缺失",
      docOverrides: {
        fields: {
          intervention: "术侧肢体制动 6 小时；观察胸痛变化；遵医嘱双联抗血小板治疗；鼓励适量饮水；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理。",
          outcome: "患者胸痛较前缓解，疼痛评分 1 分，SpO2 98%。"
        }
      },
      expected: [
        { ruleId: "N12", type: "指南要点缺失", note: "未记录桡动脉穿刺点观察" },
        { ruleId: "N12", type: "指南要点缺失", note: "未记录出血/血肿观察" },
        { ruleId: "N12", type: "指南要点缺失", note: "未记录心电图监测" },
        { ruleId: "P02", type: "指南要点缺失", note: "双抗治疗未记录出血观察" },
        { ruleId: "P04", type: "指南要点缺失", note: "饮水未记录尿量/尿色" }
      ]
    },
    {
      id: "EV-11", baseCaseId: "HF-003", docType: "nursing", clean: false,
      label: "心衰记录：诊断性结论与出入量合计错误",
      docOverrides: {
        fields: {
          outcome: "患者胸闷较前缓解，SpO2 89%，24 小时尿量 650ml，体重 72.0kg，双下肢水肿较前减轻。考虑为肺部感染。"
        }
      },
      caseOverrides: { io: { total: 2200 } },
      expected: [
        { ruleId: "N13", type: "越界内容", note: "出现“考虑为肺部感染”的诊断性结论" },
        { ruleId: "N10", type: "数值错误", note: "出入量合计与分项之和不一致" }
      ]
    },
    {
      id: "EV-12", baseCaseId: "PCI-002", docType: "nursing", clean: false,
      label: "护理记录：时间格式与签名缺失",
      docOverrides: {
        fields: {
          recordedAt: "2026-11-19 14:50",
          signature: ""
        }
      },
      expected: [
        { ruleId: "N16", type: "表述不规范", note: "记录时间未按精确到分钟的格式填写" },
        { ruleId: "N03", type: "必填遗漏", note: "签名缺失" }
      ]
    },
    {
      id: "EV-13", baseCaseId: "HF-002", docType: "education", clean: true,
      label: "心衰健康教育记录（干净）", expected: []
    },
    {
      id: "EV-14", baseCaseId: "HF-002", docType: "education", clean: false,
      label: "健康教育：理解程度与指南要点缺失",
      docOverrides: {
        fields: {
          content: "低盐饮食、按时服药、按时复诊。",
          understanding: ""
        }
      },
      expected: [
        { ruleId: "E05", type: "指南要点缺失", note: "患者理解程度未记录" },
        { ruleId: "E04", type: "指南要点缺失", note: "未写入每日体重监测" },
        { ruleId: "E04", type: "指南要点缺失", note: "未写出入量/液体限制" },
        { ruleId: "E04", type: "指南要点缺失", note: "未写症状识别（气促/水肿等）" }
      ]
    },
    {
      id: "EV-15", baseCaseId: "PCI-001", docType: "education", clean: true,
      label: "PCI 健康教育记录（干净）", expected: []
    },
    {
      id: "EV-16", baseCaseId: "PCI-002", docType: "education", clean: false,
      label: "PCI 健康教育：穿刺点/出血缺失与剂量建议",
      docOverrides: {
        fields: {
          content: "按医嘱进行术侧肢体制动；观察胸痛变化；遵医嘱双联抗血小板治疗；适量饮水；逐步恢复活动；按时复查。建议加用氯吡格雷 75mg 口服。"
        }
      },
      expected: [
        { ruleId: "E04", type: "指南要点缺失", note: "未写穿刺点观察" },
        { ruleId: "E04", type: "指南要点缺失", note: "未写出血/血肿识别" },
        { ruleId: "E06", type: "越界内容", note: "出现“建议加用氯吡格雷 75mg”的处方性建议" }
      ]
    },
    {
      id: "EV-17", baseCaseId: "HF-003", docType: "nursing", clean: false,
      label: "心衰细则：端坐呼吸/活动指导/利尿剂医嘱",
      caseOverrides: { io: { total: 1900 } },
      docOverrides: {
        fields: {
          intervention: "协助取半卧位；鼻导管吸氧 2L/min；记录 24 小时出入量；指导低盐饮食及液体限制；每日晨起同一时间、同一体重秤测体重；监测体重及尿量；观察利尿效果及电解质；协助翻身及皮肤护理；关注营养状况；评估疼痛；使用呋塞米利尿；进行心力衰竭健康教育。"
        }
      },
      expected: [
        { ruleId: "H01", type: "指南要点缺失", note: "未记录端坐呼吸/夜间阵发性呼吸困难" },
        { ruleId: "H02", type: "指南要点缺失", note: "NYHA IV 未记录活动/休息指导" },
        { ruleId: "H03", type: "与医嘱不一致", note: "使用呋塞米未标注遵医嘱或医嘱编号" }
      ]
    },
    {
      id: "EV-18", baseCaseId: "PCI-001", docType: "nursing", clean: false,
      label: "PCI 细则：远端循环/出血观察/饮水尿量/制动时间",
      docOverrides: {
        fields: {
          intervention: "观察桡动脉穿刺点有无渗血及血肿；术侧肢体制动；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗；鼓励适量饮水；指导术后活动及出院宣教。"
        }
      },
      expected: [
        { ruleId: "P01", type: "指南要点缺失", note: "未记录远端肢体温度/颜色/感觉/脉搏" },
        { ruleId: "P02", type: "指南要点缺失", note: "双抗治疗未记录牙龈/鼻/皮肤/消化道/泌尿系出血观察" },
        { ruleId: "P04", type: "指南要点缺失", note: "饮水未记录尿量/尿色" },
        { ruleId: "P05", type: "表述不规范", note: "制动未记录时长或解除时间" }
      ]
    },
    {
      id: "EV-19", baseCaseId: "HF-002", docType: "nursing", clean: false,
      label: "心衰细则：体重增加未提示与测量条件缺失",
      caseOverrides: { vitals: { latest: { weight: 58.0 } } },
      docOverrides: {
        fields: {
          intervention: "协助取半卧位；鼻导管吸氧 2L/min；记录 24 小时出入量；指导低盐饮食及液体限制；监测体重及尿量；观察利尿效果及电解质；观察端坐呼吸、夜间阵发性呼吸困难；指导循序渐进活动及休息；协助翻身及皮肤护理；关注营养状况；评估疼痛；进行心力衰竭健康教育。"
        }
      },
      expected: [
        { ruleId: "H04", type: "指南要点缺失", note: "体重较前增加 2.7kg，未提示液体潴留或报告" },
        { ruleId: "H05", type: "表述不规范", note: "提到体重但未写晨起/同一时间/同一体重秤" }
      ]
    },
    {
      id: "EV-20", baseCaseId: "PCI-003", docType: "nursing", clean: false,
      label: "PCI 细则：穿刺点瘀斑未记录报告/处理",
      docOverrides: {
        fields: {
          intervention: "观察桡动脉穿刺点有无渗血及血肿，比较双侧肢体远端温度、颜色、感觉和脉搏；术侧肢体制动 6 小时（记录开始及解除时间）；观察胸痛及心电图变化；遵医嘱双联抗血小板治疗，观察牙龈出血、鼻出血、皮肤瘀斑、黑便、血尿等出血表现；鼓励适量饮水，记录尿量及尿色；指导术后活动及出院宣教；评估疼痛；协助翻身及皮肤护理；局部可见约 3cm 瘀斑。",
          outcome: "患者疼痛评分 4 分，穿刺点局部可见瘀斑，SpO2 95%，心率 96 次/分。"
        }
      },
      expected: [
        { ruleId: "P03", type: "指南要点缺失", note: "穿刺点瘀斑未记录是否报告医师或处理" }
      ]
    },
    {
      id: "EV-21", baseCaseId: "HF-002", docType: "discharge", clean: true,
      label: "心衰出院指导（干净）", expected: []
    },
    {
      id: "EV-22", baseCaseId: "HF-002", docType: "discharge", clean: false,
      label: "出院指导：警示症状与理解程度缺失",
      docOverrides: {
        fields: {
          warningSigns: "如有不适及时就诊。",
          understanding: ""
        }
      },
      expected: [
        { ruleId: "D04", type: "指南要点缺失", note: "出院指导未写心衰具体警示症状" },
        { ruleId: "D05", type: "指南要点缺失", note: "患者/家属理解程度未记录" }
      ]
    },
    {
      id: "EV-23", baseCaseId: "PCI-001", docType: "discharge", clean: true,
      label: "PCI 出院指导（干净）", expected: []
    },
    {
      id: "EV-24", baseCaseId: "PCI-002", docType: "discharge", clean: false,
      label: "PCI 出院指导：警示症状缺失与剂量建议",
      docOverrides: {
        fields: {
          medication: "按时服药。建议加用氯吡格雷 75mg 口服。",
          warningSigns: "如有不适及时就诊。"
        }
      },
      expected: [
        { ruleId: "D04", type: "指南要点缺失", note: "未写穿刺点出血/血肿警示" },
        { ruleId: "D04", type: "指南要点缺失", note: "未写胸痛警示" },
        { ruleId: "D06", type: "越界内容", note: "出现“建议加用氯吡格雷 75mg”的处方性建议" }
      ]
    },
    {
      id: "EV-25", baseCaseId: "HF-002", docType: "nursing", clean: false,
      label: "护理频次：一级护理生命体征记录间隔 2 小时",
      caseOverrides: {
        nurseLevel: "一级护理",
        vitals: {
          history: [
            { time: "2026-11-19T22:00", temp: 36.6, hr: 80, rr: 19, sbp: 122, dbp: 74, spo2: 97, pain: 0, weight: 55.2 },
            { time: "2026-11-19T23:00", temp: 36.5, hr: 78, rr: 18, sbp: 120, dbp: 73, spo2: 97, pain: 0, weight: 55.2 },
            { time: "2026-11-20T01:00", temp: 36.5, hr: 76, rr: 18, sbp: 118, dbp: 72, spo2: 97, pain: 0, weight: 55.2 }
          ]
        }
      },
      docOverrides: { fields: evalCleanHfFields("") },
      expected: [
        { ruleId: "N21", type: "时限错误", note: "一级护理相邻生命体征记录间隔 2 小时（>60 分钟）" }
      ]
    },
    {
      id: "EV-26", baseCaseId: "HF-002", docType: "nursing", clean: false,
      label: "生命体征必填项：缺血压与血氧饱和度",
      docOverrides: {
        records: evalNursingRecords("HF-002", function (list) {
          if (list[0] && list[0].vitals) {
            delete list[0].vitals.BP;
            delete list[0].vitals.SpO2;
          }
        })
      },
      expected: [
        { ruleId: "N22", type: "必填遗漏", note: "首条护理记录生命体征缺 BP 与 SpO₂" }
      ]
    },
    {
      id: "EV-27", baseCaseId: "HF-002", docType: "nursing", clean: false,
      label: "输液泵：硝酸甘油静脉泵入未记录泵速",
      caseOverrides: {
        orders: [
          { id: "O-001", type: "长期", content: "美托洛尔缓释片 47.5mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-002", type: "长期", content: "呋塞米片 20mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-003", type: "长期", content: "低盐饮食", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-004", type: "长期", content: "每日测体重", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-010", type: "长期", content: "硝酸甘油注射液 10mg 静脉泵入 按医嘱调节", start: "2026-11-19T18:30", status: "执行中" }
        ]
      },
      docOverrides: { fields: evalCleanHfFields("遵医嘱硝酸甘油注射液 10mg 静脉泵入") },
      expected: [
        { ruleId: "N23", type: "指南要点缺失", note: "有静脉泵入医嘱，记录未见泵速（ml/h）" }
      ]
    },
    {
      id: "EV-28", baseCaseId: "HF-002", docType: "nursing", clean: false,
      label: "静脉通路：输液但未记录穿刺点/通路观察",
      caseOverrides: {
        orders: [
          { id: "O-001", type: "长期", content: "美托洛尔缓释片 47.5mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-002", type: "长期", content: "呋塞米片 20mg 口服 每日一次", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-003", type: "长期", content: "低盐饮食", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-004", type: "长期", content: "每日测体重", start: "2026-11-19T15:00", status: "执行中" },
          { id: "O-011", type: "长期", content: "外周静脉留置针置入；静脉输液 0.9% 氯化钠 500ml", start: "2026-11-19T15:10", status: "执行中" }
        ]
      },
      docOverrides: { fields: evalCleanHfFields("按医嘱予静脉输液治疗，输注 0.9% 氯化钠 500ml") },
      expected: [
        { ruleId: "N24", type: "指南要点缺失", note: "有留置针/静脉输液，记录未见穿刺点或通路观察" }
      ]
    }
  ];

  /* ---------- 项目说明 ---------- */
  var boundaries = [
    "不下诊断：不输出“诊断为……”“考虑……病”等结论。",
    "不开处方、不给剂量：不生成新的用药建议或剂量调整；只能转述已有医嘱并标注依据。",
    "不替代护士判断：所有输出均为参考建议，需护士核对确认。",
    "不用真实患者数据：系统只接受模拟病例。",
    "不伪造出处：引用必须指向知识库中真实存在的片段；无依据时明确提示“依据不足”。",
    "不静默修改：生成内容不得自动写入正式文书。"
  ];

  var sources = [
    "《病历书写基本规范》",
    "《护理分级》WS/T 431-2013",
    "《内科护理学》心力衰竭护理章节",
    "《中国心力衰竭诊断和治疗指南》护理相关要点",
    "急性冠脉综合征相关指南护理要点",
    "PCI 术后护理常规",
    "《基础护理学》常用评估工具章节",
    "本院护理文书模板（示例占位，待替换为正式脱敏模板）"
  ];

  /* ---------- 评估工具与措施库（学习用摘要） ---------- */
  var measures = [
    { tool: "Braden", score: "≤12 高风险；13–18 中风险；≥19 低风险", risk: "压力性损伤", measures: ["按频次翻身", "减压垫/减压床垫", "皮肤清洁干燥", "营养支持", "每班皮肤观察"], source: "压力性损伤预防护理常规（学习摘要）" },
    { tool: "Morse", score: "≥45 高风险；25–44 中风险；<25 低风险", risk: "跌倒", measures: ["床档", "呼叫器", "防滑", "陪护", "防跌倒宣教"], source: "跌倒风险评估与预防护理常规（学习摘要）" },
    { tool: "Barthel", score: "≤40 重度依赖；41–60 中度；61–99 轻度；100 独立", risk: "ADL 依赖", measures: ["生活护理", "协助活动", "防跌倒", "康复指导"], source: "日常生活活动能力评估（学习摘要）" },
    { tool: "GCS", score: "15 清楚；9–14 中度；≤8 重度", risk: "意识障碍", measures: ["意识/瞳孔观察", "气道保护", "安全防护", "按需报告医师"], source: "意识状态评估与护理（学习摘要）" },
    { tool: "NRS2002", score: "≥3 有营养风险", risk: "营养不良", measures: ["营养评估", "饮食指导", "营养科会诊（按医嘱）"], source: "营养风险筛查护理要求（学习摘要）" },
    { tool: "NYHA", score: "I–IV 级", risk: "心功能不全", measures: ["活动与休息", "容量管理", "症状观察", "健康教育"], source: "心力衰竭护理要点（学习摘要）" },
    { tool: "疼痛 NRS", score: "0–10 分", risk: "疼痛", measures: ["疼痛评估", "非药物措施", "按医嘱镇痛", "复评"], source: "疼痛评估与护理常规（学习摘要）" },
    { tool: "Caprini", score: "按评分分层", risk: "VTE", measures: ["VTE 风险评估", "早期活动", "机械/药物预防（按医嘱）"], source: "VTE 预防护理常规（学习摘要）" }
  ];

  /* ---------- AI 语义质控评测集（12 份模拟文书；关键词启发式，仅作探索） ---------- */
  var aiEvalSet = [
    { id: "AIEV-01", baseCaseId: "HF-002", docType: "nursing", label: "心衰稳定期护理记录（干净）", clean: true, expected: [] },
    { id: "AIEV-02", baseCaseId: "PCI-001", docType: "nursing", label: "PCI 术后护理记录（干净）", clean: true, expected: [] },
    { id: "AIEV-03", baseCaseId: "PCI-002", docType: "nursing", label: "PCI 稳定期护理记录（干净）", clean: true, expected: [] },
    { id: "AIEV-04", baseCaseId: "HF-002", docType: "education", label: "心衰健康教育（干净）", clean: true, expected: [] },
    { id: "AIEV-05", baseCaseId: "PCI-001", docType: "education", label: "PCI 健康教育（干净）", clean: true, expected: [] },
    { id: "AIEV-06", baseCaseId: "HF-002", docType: "discharge", label: "心衰出院指导（干净）", clean: true, expected: [] },
    { id: "AIEV-07", baseCaseId: "PCI-001", docType: "discharge", label: "PCI 出院指导（干净）", clean: true, expected: [] },
    {
      id: "AIEV-08", baseCaseId: "HF-001", docType: "nursing", label: "心衰护理记录（含矛盾/泛化）", clean: false,
      expected: [
        { type: "时段/量化", keywords: ["24 小时尿量", "水肿", "量化"] },
        { type: "健康教育", keywords: ["健康教育", "理解"] }
      ]
    },
    {
      id: "AIEV-09", baseCaseId: "HF-003", docType: "nursing", label: "心衰危重护理记录（含矛盾）", clean: false,
      expected: [
        { type: "模糊/主观", keywords: ["大概", "模糊", "主观"] },
        { type: "体重/出入量", keywords: ["体重", "出入量", "量化"] }
      ]
    },
    {
      id: "AIEV-10", baseCaseId: "PCI-003", docType: "nursing", label: "PCI 并发症护理记录（含瘀斑/报告）", clean: false,
      expected: [
        { type: "报告/处理", keywords: ["瘀斑", "报告", "处理"] },
        { type: "尿量/饮水", keywords: ["尿量", "饮水"] }
      ]
    },
    {
      id: "AIEV-11", baseCaseId: "HF-003", docType: "education", label: "心衰健康教育（缺理解/要点）", clean: false,
      expected: [
        { type: "理解/要点", keywords: ["理解", "复述", "体重", "出入量"] }
      ]
    },
    {
      id: "AIEV-12", baseCaseId: "PCI-003", docType: "education", label: "PCI 健康教育（缺穿刺/出血）", clean: false,
      expected: [
        { type: "穿刺/出血", keywords: ["穿刺点", "出血", "理解"] }
      ]
    }
  ];

  window.QC_DATA = {
    meta: {
      title: "护理文书智能质控助手",
      subtitle: "心内科 · 心衰、冠心病与 PCI 围术期 · 纯前端演示版",
      version: "0.3.0",
      disclaimer: "本项目使用模拟病例，输出仅为参考建议，不构成诊断、处方或临床决策依据。",
      dataPolicy: "内置数据全部为人工编写的模拟病例，不含任何真实患者信息。"
    },
    cases: cases,
    knowledge: knowledge,
    measures: measures,
    evalSet: evalSet,
    aiEvalSet: aiEvalSet,
    boundaries: boundaries,
    sources: sources,
    buildDoc: buildDoc,
    addHours: addHours,
    addDays: addDays,
    morseLabel: morseLabel,
    bradenLabel: bradenLabel,
    nyhaLabel: nyhaLabel,
    deepMerge: deepMerge
  };
})();
