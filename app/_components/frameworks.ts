import type { FrameworkId } from "./types";

export type FrameworkMeta = {
  id: FrameworkId;
  system: string;
  nameKo: string;
  nameEn: string;
  short: string;
  descriptionKo: string;
  accent: string;
};

export const FRAMEWORKS: FrameworkMeta[] = [
  {
    id: "ib-pyp",
    system: "ib",
    nameKo: "IB PYP",
    nameEn: "Primary Years Programme",
    short: "PYP",
    descriptionKo: "탐구와 초학문적 주제를 중심으로 보는 초등 과정",
    accent: "violet",
  },
  {
    id: "ib-myp",
    system: "ib",
    nameKo: "IB MYP",
    nameEn: "Middle Years Programme",
    short: "MYP",
    descriptionKo: "개념·글로벌 맥락 중심의 중등 과정",
    accent: "violet",
  },
  {
    id: "ib-dp",
    system: "ib",
    nameKo: "IB DP",
    nameEn: "Diploma Programme",
    short: "DP",
    descriptionKo: "과목 목표와 평가 연계를 보는 고등 과정",
    accent: "violet",
  },
  {
    id: "us",
    system: "us",
    nameKo: "미국",
    nameEn: "CCSS · NGSS style",
    short: "US",
    descriptionKo: "Standards → Objectives → Assessment 정렬 형식",
    accent: "blue",
  },
  {
    id: "ca-bc",
    system: "ca-bc",
    nameKo: "캐나다 BC",
    nameEn: "British Columbia Curriculum",
    short: "BC",
    descriptionKo: "Big Ideas와 핵심 역량 중심 형식",
    accent: "red",
  },
  {
    id: "uk",
    system: "uk",
    nameKo: "영국",
    nameEn: "England National Curriculum",
    short: "UK",
    descriptionKo: "WALT·WILF를 포함한 Scheme of Work 형식",
    accent: "navy",
  },
  {
    id: "au",
    system: "au",
    nameKo: "호주",
    nameEn: "Australian Curriculum v9",
    short: "AU",
    descriptionKo: "학습 영역·성취 수준·일반 역량 중심 형식",
    accent: "gold",
  },
  {
    id: "nz",
    system: "nz",
    nameKo: "뉴질랜드",
    nameEn: "New Zealand Curriculum",
    short: "NZ",
    descriptionKo: "Key Competencies 중심 형식",
    accent: "teal",
  },
  {
    id: "kr-2022",
    system: "kr-2022",
    nameKo: "대한민국",
    nameEn: "2022 개정 교육과정",
    short: "KR",
    descriptionKo: "핵심 아이디어와 과정중심평가를 담는 지도안 형식",
    accent: "green",
  },
];

export const frameworkName = (id: FrameworkId) =>
  FRAMEWORKS.find((framework) => framework.id === id)?.nameKo ?? id;

export const gradeLabels: Record<LessonInputGrade, string> = {
  "elementary-low": "초등 1–2학년",
  "elementary-high": "초등 3–6학년",
  middle: "중학교 7–9학년",
  high: "고등학교 10–12학년",
};

type LessonInputGrade =
  | "elementary-low"
  | "elementary-high"
  | "middle"
  | "high";
