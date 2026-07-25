import type { LessonInput } from "./types";

export const SAMPLE_LESSON: LessonInput = {
  version: 1,
  basic: {
    title: "물질의 상태 변화",
    subject: "과학",
    gradeBand: "elementary-high",
    gradeDetail: "초등 5학년",
    durationLessons: 8,
    minutesPerLesson: 40,
    overview:
      "물, 초콜릿, 양초 등 생활 속 물질을 관찰하며 고체·액체·기체 사이의 상태 변화를 입자 모형으로 설명하고, 상태 변화가 우리 생활에 이용되는 사례를 탐구한다.",
    bigIdea:
      "물질은 에너지의 출입에 따라 상태가 변하지만 그 본질은 유지된다.",
    essentialQuestions: [
      "얼음이 녹아도 같은 물질일까?",
      "상태 변화는 우리 생활을 어떻게 돕는가?",
    ],
  },
  objectives: [
    {
      id: "sample-objective-knowledge",
      text: "고체·액체·기체의 특징을 입자 배열로 비교하여 설명할 수 있다.",
      type: "knowledge",
    },
    {
      id: "sample-objective-skill",
      text: "상태 변화 실험을 계획하고 결과를 표와 그래프로 정리할 수 있다.",
      type: "skill",
    },
    {
      id: "sample-objective-attitude",
      text: "실험 과정에서 안전 수칙을 지키며 협력하는 태도를 기른다.",
      type: "attitude",
    },
  ],
  standards: [
    {
      id: "sample-standard-kr",
      frameworkId: "kr-2022",
      code: "[6과01-01]",
      description: "온도에 따른 물질의 상태 변화를 관찰하고 설명한다.",
    },
  ],
  activities: [
    {
      id: "sample-activity-intro",
      phase: "intro",
      description: "얼음 녹는 시간 예상하기 — 사진 관찰과 예상 발표",
      minutes: 10,
      grouping: "whole",
      materials: "상태 변화 사진",
    },
    {
      id: "sample-activity-develop-1",
      phase: "develop",
      description: "초콜릿 중탕 실험으로 융해·응고 관찰, 결과 기록",
      minutes: 60,
      grouping: "group",
      materials: "초콜릿, 중탕 기구, 온도계, 실험 기록지",
    },
    {
      id: "sample-activity-develop-2",
      phase: "develop",
      description: "입자 모형 카드로 상태 변화 표현하기",
      minutes: 40,
      grouping: "pair",
      materials: "입자 모형 카드",
    },
    {
      id: "sample-activity-close",
      phase: "close",
      description: "오늘 배운 상태 변화를 한 문장으로 정리해 공유",
      minutes: 10,
      grouping: "individual",
      materials: "",
    },
  ],
  assessments: [
    {
      id: "sample-assessment-diagnostic",
      type: "diagnostic",
      method: "사전 개념 확인 퀴즈(구두 문답)",
      criteria: "",
      linkedObjectiveIds: [],
    },
    {
      id: "sample-assessment-formative",
      type: "formative",
      method: "실험 기록지 관찰 체크리스트",
      criteria: "입자 배열 표현의 정확성, 협력 태도",
      linkedObjectiveIds: [
        "sample-objective-knowledge",
        "sample-objective-attitude",
      ],
    },
    {
      id: "sample-assessment-summative",
      type: "summative",
      method: "상태 변화 설명 글쓰기 + 루브릭",
      criteria: "개념 정확성·근거 제시·표현",
      linkedObjectiveIds: ["sample-objective-knowledge"],
    },
  ],
  updatedAt: new Date().toISOString(),
};
