/* 护理措施库（数据层，无判定逻辑）
   来源：《内科护理学》第 7 版（人民卫生出版社，2022）
   - 按护理诊断 id 分组，共 59 条；
   - independence：独立/依赖/合作分类，按措施文本规则生成，需护理部按本院制度核定。 */

window.MEASURES = [
  {
    "id": "M-01",
    "dxId": "DO-01",
    "type": "observe",
    "text": "观察呼吸困难程度、端坐呼吸、夜间阵发性呼吸困难与肺部啰音",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.144",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-02",
    "dxId": "DO-01",
    "type": "intervene",
    "text": "半卧位/抬高床头；SpO₂<90% 时给氧，目标 SpO₂≥95%",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.144",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-03",
    "dxId": "DO-01",
    "type": "educate",
    "text": "告知用氧安全与活动限量；活动后气促应停止并报告",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.144",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-04",
    "dxId": "DO-02",
    "type": "observe",
    "text": "每日同一时间、同一体重秤测体重（晨起排尿后、早餐前）",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-05",
    "dxId": "DO-02",
    "type": "observe",
    "text": "记录 24 小时出入量；观察水肿部位与程度",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-06",
    "dxId": "DO-02",
    "type": "intervene",
    "text": "限钠 2–3 g/d；液体入量 1.5–2.0 L/d；按医嘱用利尿剂",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-07",
    "dxId": "DO-02",
    "type": "educate",
    "text": "低盐饮食技巧；3 天内体重增加 2 kg 需报告",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-08",
    "dxId": "DO-03",
    "type": "observe",
    "text": "按 NYHA 分级评估活动耐量；活动中观察呼吸困难、胸痛、心悸",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-09",
    "dxId": "DO-03",
    "type": "intervene",
    "text": "按心功能分级安排活动量；卧床期间被动/主动活动（四肢屈伸、翻身、踝泵）",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-10",
    "dxId": "DO-03",
    "type": "educate",
    "text": "循序渐进增加活动，出现不适立即停止",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-11",
    "dxId": "DO-04",
    "type": "observe",
    "text": "观察心率心律（<60 次/分报告）、恶心呕吐、食欲下降、黄视/绿视",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-12",
    "dxId": "DO-04",
    "type": "intervene",
    "text": "严格按医嘱给药；给药前测心率；低钾时警惕中毒",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-13",
    "dxId": "DO-04",
    "type": "intervene",
    "text": "疑似中毒：立即停用洋地黄及排钾利尿剂，报告医师",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-14",
    "dxId": "DO-04",
    "type": "educate",
    "text": "不可自行加减量；出现视觉异常、恶心及时报告",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-15",
    "dxId": "DO-05",
    "type": "observe",
    "text": "观察骶尾部等受压部位及水肿部位皮肤",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-16",
    "dxId": "DO-05",
    "type": "intervene",
    "text": "定时翻身、气垫床、保持床单位清洁干燥；便盆动作轻",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-17",
    "dxId": "DO-05",
    "type": "educate",
    "text": "避免局部长期受压；穿宽松柔软衣物",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-18",
    "dxId": "DO-06",
    "type": "observe",
    "text": "观察低钾表现：乏力、腹胀、肠鸣音减弱、心电图 U 波",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-19",
    "dxId": "DO-06",
    "type": "intervene",
    "text": "遵医嘱补钾；口服补钾宜饭后；外周静脉补钾浓度按规范",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-20",
    "dxId": "DO-06",
    "type": "educate",
    "text": "富钾食物（橙汁、香蕉、枣等）；不可自行补钾",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.145",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-21",
    "dxId": "DO-07",
    "type": "observe",
    "text": "观察情绪、睡眠与对疾病的态度",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-22",
    "dxId": "DO-07",
    "type": "intervene",
    "text": "心理疏导；家属支持；必要时请心理科会诊",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "cooperative",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-23",
    "dxId": "DO-07",
    "type": "educate",
    "text": "讲解疾病知识与治疗方案，减轻不确定感",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-24",
    "dxId": "DO-08",
    "type": "observe",
    "text": "观察食欲、体重、白蛋白等营养指标",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-25",
    "dxId": "DO-08",
    "type": "intervene",
    "text": "少量多餐；低盐低脂易消化；必要时营养支持",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-26",
    "dxId": "DO-08",
    "type": "educate",
    "text": "饮食搭配与限盐技巧",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.146",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-27",
    "dxId": "DO-09",
    "type": "observe",
    "text": "观察胸痛部位、性质、程度、持续时间及伴随症状",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-28",
    "dxId": "DO-09",
    "type": "intervene",
    "text": "发作时立即停止活动、就地休息；舌下含服硝酸甘油，3–5 分钟可重复",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-29",
    "dxId": "DO-09",
    "type": "intervene",
    "text": "吸氧 2–4 L/min；监测血压、心率并做心电图",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-30",
    "dxId": "DO-09",
    "type": "educate",
    "text": "避免诱因（劳累、情绪激动、饱餐、寒冷、用力排便）；随身携带硝酸甘油",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-31",
    "dxId": "DO-10",
    "type": "observe",
    "text": "评估活动受限程度；活动中观察胸痛、呼吸困难、脉搏增快",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-32",
    "dxId": "DO-10",
    "type": "intervene",
    "text": "最大活动量以不出现心绞痛为度；规律发作可活动前含服硝酸甘油",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-33",
    "dxId": "DO-10",
    "type": "educate",
    "text": "适当运动有助于侧支循环建立；避免屏气用力动作",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-34",
    "dxId": "DO-11",
    "type": "educate",
    "text": "纠正危险因素（戒烟、控压、控脂、控糖）；控制诱发因素",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-35",
    "dxId": "DO-11",
    "type": "educate",
    "text": "识别心绞痛发作与硝酸甘油使用方法；不缓解及时就医",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-36",
    "dxId": "DO-12",
    "type": "observe",
    "text": "观察胸痛变化；监测心率心律、血压、心电图与心肌标志物",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.195",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-37",
    "dxId": "DO-12",
    "type": "intervene",
    "text": "发病 12 小时内绝对卧床；低氧时给氧",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.195",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-38",
    "dxId": "DO-12",
    "type": "intervene",
    "text": "遵医嘱镇痛（吗啡/哌替啶），观察呼吸抑制",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.195",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-39",
    "dxId": "DO-12",
    "type": "educate",
    "text": "胸痛发作立即停止活动并呼叫医护；不自行用药延误就诊",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.195",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-40",
    "dxId": "DO-13",
    "type": "observe",
    "text": "评估排便习惯、次数、性状及排便困难程度",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-41",
    "dxId": "DO-13",
    "type": "intervene",
    "text": "富含纤维素饮食、腹部按摩、开塞露/低压盐水灌肠；床边坐便器",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-42",
    "dxId": "DO-13",
    "type": "educate",
    "text": "避免用力排便；不可自行滥用缓泻剂",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-43",
    "dxId": "DO-14",
    "type": "observe",
    "text": "心电监护观察心律失常；监测血压、尿量、呼吸困难与肺部啰音",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-44",
    "dxId": "DO-14",
    "type": "intervene",
    "text": "备好急救药品与设备；发现异常立即报告医师",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-45",
    "dxId": "DO-15",
    "type": "observe",
    "text": "观察紧张、恐惧表现与睡眠情况",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-46",
    "dxId": "DO-15",
    "type": "intervene",
    "text": "解释病情与治疗方案；介绍环境；心理支持；减少干扰",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-47",
    "dxId": "DO-15",
    "type": "educate",
    "text": "指导放松方法；鼓励表达内心感受",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.196",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-48",
    "dxId": "DO-14",
    "type": "observe",
    "text": "输液期间观察泵速/滴速、穿刺点、通路通畅与输液反应",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.366–370",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-49",
    "dxId": "DO-14",
    "type": "intervene",
    "text": "按医嘱调节泵速并记录 ml/h；血管扩张药泵入前后测血压",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.366–370",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-50",
    "dxId": "DO-14",
    "type": "observe",
    "text": "留置针每日评估穿刺点（红肿/渗血/渗液/疼痛/条索）与敷料",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.366–370",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-51",
    "dxId": "DO-14",
    "type": "intervene",
    "text": "拔针后按压 3–5min 并观察局部、记录时间",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.370",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-52",
    "dxId": "DO-05",
    "type": "observe",
    "text": "压力性损伤风险评估（Braden）与受压部位皮肤观察",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "压力性损伤章【页码待核对】",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-53",
    "dxId": "DO-05",
    "type": "intervene",
    "text": "体位变换、减压装置、皮肤清洁与营养支持",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "压力性损伤章【页码待核对】",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-54",
    "dxId": "DO-16",
    "type": "observe",
    "text": "观察牙龈/皮肤/黑便/穿刺点出血，记录异常并报告",
    "source": "基础护理学（第7版，人卫，2022）；内科护理学（第7版，人卫，2022）",
    "page": "p.366–370；p.185",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-55",
    "dxId": "DO-16",
    "type": "intervene",
    "text": "双抗/抗凝按医嘱执行，出血时暂停并报告医师",
    "source": "内科护理学（第7版，人卫，2022）",
    "page": "p.185–195",
    "independence": "dependent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-56",
    "dxId": "DO-17",
    "type": "observe",
    "text": "体温、穿刺点红肿渗液、白细胞；无菌操作",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.366–370",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-57",
    "dxId": "DO-17",
    "type": "intervene",
    "text": "敷料更换、手卫生、导管护理",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "p.366–370",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-58",
    "dxId": "DO-18",
    "type": "observe",
    "text": "跌倒史、步态、头晕、利尿剂使用",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "评估章节【页码待核对】",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  },
  {
    "id": "M-59",
    "dxId": "DO-18",
    "type": "intervene",
    "text": "床挡、防滑垫、协助如厕、夜间巡视",
    "source": "基础护理学（第7版，人卫，2022）",
    "page": "评估章节【页码待核对】",
    "independence": "independent",
    "independence_note": "按措施文本规则分类，需护理部按本院制度核定"
  }
];
