/* 护理诊断教材清单（数据层，无判定逻辑）
   来源：《内科护理学》第 7 版（人民卫生出版社，2022）
   - 共 18 条（含 NANDA-I 标签级风险条目）；
   - nanda_code 按 NANDA-I 编码填写；不确定项标注“待核对”，不编造。 */

window.DIAGNOSES = [
  {
    "id": "DO-01",
    "label": "气体交换受损",
    "related": "与左心衰竭致肺循环淤血有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "144",
    "type": "actual",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】3 天内静息 SpO₂ 维持 ≥95%，活动后气促较前减轻",
    "nanda": {
      "label": "气体交换受损",
      "note": ""
    },
    "nanda_en": "Impaired Gas Exchange",
    "nanda_code": "00030",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-02",
    "label": "体液过多",
    "related": "与右心衰竭致体循环淤血、水钠潴留、低蛋白血症有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "144",
    "type": "actual",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】3 天内双下肢水肿减轻，24 小时出入量呈负平衡",
    "nanda": {
      "label": "体液过多",
      "note": ""
    },
    "nanda_en": "Excess Fluid Volume",
    "nanda_code": "00026",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-03",
    "label": "活动耐力下降",
    "related": "与心排血量下降有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "144",
    "type": "actual",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】住院期间活动耐力改善，NYHA 分级不恶化",
    "nanda": {
      "label": "活动无耐力",
      "note": "教材表述：活动耐力下降"
    },
    "nanda_en": "Activity Intolerance",
    "nanda_code": "00092",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-04",
    "label": "有洋地黄中毒的危险",
    "related": "与高龄、肾功能减退等高危人群使用洋地黄有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "144",
    "type": "risk",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】住院期间无洋地黄中毒表现（恶心、黄视、心律失常等）",
    "nanda": {
      "label": "有中毒的危险",
      "note": "教材表述：有洋地黄中毒的危险"
    },
    "nanda_en": "",
    "nanda_code": "待核对",
    "naming": "教材命名（非 NANDA 标准标签）",
    "nanda_note": "教材命名，无 NANDA 标准英文名",
    "nanda_code_note": "洋地黄中毒风险在 NANDA-I 中无直接对应标签，按本院所用版本核对；不作为教材页码依据。"
  },
  {
    "id": "DO-05",
    "label": "有皮肤完整性受损的危险",
    "related": "与长期卧床或强迫体位、水肿、营养不良有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "146",
    "type": "risk",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】住院期间皮肤完整，无新发压红或破损",
    "nanda": {
      "label": "有皮肤完整性受损的危险",
      "note": ""
    },
    "nanda_en": "Risk for Impaired Skin Integrity",
    "nanda_code": "00047",
    "naming": "NANDA",
    "nanda_note": "",
    "nanda_code_note": "NANDA-I 2021-2023 已将压力性损伤风险更新为 00249 Risk for Pressure Injury；按本院版本核对。"
  },
  {
    "id": "DO-06",
    "label": "有电解质失衡的危险",
    "related": "与体液过多、肾功能损害、利尿治疗有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "146",
    "type": "risk",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】住院期间血钾维持 3.5–5.5 mmol/L，无电解质失衡表现",
    "nanda": {
      "label": "有电解质失衡的危险",
      "note": ""
    },
    "nanda_en": "Risk for Electrolyte Imbalance",
    "nanda_code": "00195",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-07",
    "label": "焦虑",
    "related": "与慢性病程、病情反复发作呈加重趋势、担心疾病预后有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "146",
    "type": "actual",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】3 天内患者能表达主要担忧，焦虑情绪较前减轻",
    "nanda": {
      "label": "焦虑",
      "note": ""
    },
    "nanda_en": "Anxiety",
    "nanda_code": "00146",
    "naming": "NANDA",
    "nanda_note": "常见 NANDA-I 标签"
  },
  {
    "id": "DO-08",
    "label": "营养失调：低于机体需要量",
    "related": "与长期食欲下降有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "146",
    "type": "actual",
    "appliesTo": "HF",
    "goal": "【示例目标·模拟】住院期间每日进食量满足需要，体重无明显下降",
    "nanda": {
      "label": "营养失调：低于机体需要量",
      "note": ""
    },
    "nanda_en": "Imbalanced Nutrition: Less Than Body Requirements",
    "nanda_code": "00002",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-09",
    "label": "疼痛：胸痛",
    "related": "与心肌缺血、缺氧有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "185",
    "type": "actual",
    "appliesTo": "CHD",
    "goal": "【示例目标·模拟】住院期间胸痛发作次数减少，疼痛评分 ≤3 分",
    "nanda": {
      "label": "急性疼痛",
      "note": "教材表述：疼痛：胸痛"
    },
    "nanda_en": "Acute Pain",
    "nanda_code": "00132",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-10",
    "label": "活动耐力下降",
    "related": "与心肌氧的供需失调有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "185",
    "type": "actual",
    "appliesTo": "CHD",
    "goal": "【示例目标·模拟】住院期间活动耐量逐步提高，活动后无明显胸痛",
    "nanda": {
      "label": "活动无耐力",
      "note": "教材表述：活动耐力下降"
    },
    "nanda_en": "Activity Intolerance",
    "nanda_code": "00092",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-11",
    "label": "知识缺乏",
    "related": "缺乏纠正危险因素、控制诱发因素及预防心绞痛发作的知识",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "185",
    "type": "actual",
    "appliesTo": "CHD",
    "goal": "【示例目标·模拟】出院前患者能复述危险因素、诱发因素及心绞痛预防要点",
    "nanda": {
      "label": "知识缺乏",
      "note": ""
    },
    "nanda_en": "Deficient Knowledge",
    "nanda_code": "00126",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-12",
    "label": "疼痛：胸痛",
    "related": "与心肌缺血坏死有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "195",
    "type": "actual",
    "appliesTo": "ACS",
    "goal": "【示例目标·模拟】住院期间胸痛缓解，疼痛评分 ≤3 分，无再发胸痛",
    "nanda": {
      "label": "急性疼痛",
      "note": "教材表述：疼痛：胸痛"
    },
    "nanda_en": "Acute Pain",
    "nanda_code": "00132",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-13",
    "label": "有便秘的危险",
    "related": "与进食少、活动少、不习惯床上排便有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "195",
    "type": "risk",
    "appliesTo": "ACS",
    "goal": "【示例目标·模拟】住院期间每 1–2 天排便 1 次，无便秘发生",
    "nanda": {
      "label": "有便秘的危险",
      "note": ""
    },
    "nanda_en": "Risk for Constipation",
    "nanda_code": "00015",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-14",
    "label": "潜在并发症：心律失常、休克、急性左心衰竭、猝死",
    "related": "—（教材作为护理问题列出，无“与…有关”）",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "195",
    "type": "potential",
    "appliesTo": "ACS",
    "goal": "【示例目标·模拟】住院期间未发生心律失常、休克、急性左心衰竭或猝死",
    "nanda": {
      "label": "潜在并发症",
      "note": "NANDA-I 无同名标签，需按具体并发症拆分"
    },
    "nanda_en": "",
    "nanda_code": "N/A",
    "naming": "教材命名（非 NANDA 标准标签）",
    "nanda_note": "教材命名，无 NANDA 标准英文名",
    "nanda_code_note": "合作性问题（潜在并发症），不是 NANDA-I 独立护理诊断，无独立编码。"
  },
  {
    "id": "DO-15",
    "label": "恐惧",
    "related": "与起病急、病情危重、环境陌生等因素有关",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "195",
    "type": "actual",
    "appliesTo": "ACS",
    "goal": "【示例目标·模拟】3 天内患者能说出缓解恐惧的方法，情绪趋于平稳",
    "nanda": {
      "label": "恐惧",
      "note": ""
    },
    "nanda_en": "Fear",
    "nanda_code": "00148",
    "naming": "NANDA",
    "nanda_note": ""
  },
  {
    "id": "DO-16",
    "label": "有出血的危险",
    "related": "与双联抗血小板/抗凝治疗、动脉穿刺及术后压迫止血有关",
    "source": "NANDA-I 护理诊断：定义与分类（2024–2026 中文版，人卫）",
    "page": "",
    "type": "risk",
    "appliesTo": "PCI",
    "goal": "【示例目标·模拟】住院期间无穿刺点出血/血肿，无牙龈、皮肤、黑便等出血表现",
    "nanda": {
      "label": "有出血的危险",
      "note": "NANDA-I 标签级来源；页码与编码待核对"
    },
    "nanda_en": "Risk for Bleeding",
    "nanda_code": "00206",
    "naming": "NANDA",
    "nanda_note": "标签级来源（NANDA-I 2024–2026）；未取页码，不作为教材页码依据"
  },
  {
    "id": "DO-17",
    "label": "有感染的危险",
    "related": "与动脉穿刺/留置导管、糖尿病及卧床有关",
    "source": "NANDA-I 护理诊断：定义与分类（2024–2026 中文版，人卫）",
    "page": "",
    "type": "risk",
    "appliesTo": "PCI",
    "goal": "【示例目标·模拟】住院期间穿刺点无红肿渗液，体温正常，无感染表现",
    "nanda": {
      "label": "有感染的危险",
      "note": "NANDA-I 标签级来源；页码与编码待核对"
    },
    "nanda_en": "Risk for Infection",
    "nanda_code": "00004",
    "naming": "NANDA",
    "nanda_note": "标签级来源（NANDA-I 2024–2026）；未取页码，不作为教材页码依据"
  },
  {
    "id": "DO-18",
    "label": "有跌倒的危险",
    "related": "与高龄、使用利尿剂、术后活动受限及环境因素有关",
    "source": "NANDA-I 护理诊断：定义与分类（2024–2026 中文版，人卫）",
    "page": "",
    "type": "risk",
    "appliesTo": "HF/CHD/ACS",
    "goal": "【示例目标·模拟】住院期间不发生跌倒，患者/家属能复述防跌倒要点",
    "nanda": {
      "label": "有跌倒的危险",
      "note": "NANDA-I 标签级来源；页码与编码待核对"
    },
    "nanda_en": "Risk for Falls",
    "nanda_code": "00155",
    "naming": "NANDA",
    "nanda_note": "标签级来源（NANDA-I 2024–2026）；未取页码，不作为教材页码依据"
  }
];
