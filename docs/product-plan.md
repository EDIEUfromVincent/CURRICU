# 수업 교육과정 변환기 (Curriculum Lens) — MVP 기획·구현 명세

> **문서 성격**: 본 문서는 구현 담당자가 추가 질문 없이 바로 개발에 착수할 수 있도록 작성된 단일 기획·구현 명세서입니다.
> **대상 제품**: 교사가 자신이 설계한 수업(레슨 플랜)을 입력하면, IB·Five Eyes(미국·캐나다·영국·호주·뉴질랜드)·대한민국 2022 개정 교육과정의 문서 형식으로 변환하고 나란히 비교할 수 있는 **한국어 웹 앱 MVP**.
> **작업 경로**: `/Users/vincent/Documents/opencodex-main` (vinext/Next 스타터 기반)
> **최종 수정**: 2026-07-25

---

## 목차

1. [제품 개요와 원칙](#1-제품-개요와-원칙)
2. [교육과정 선택 구조](#2-교육과정-선택-구조)
3. [핵심 사용자 흐름](#3-핵심-사용자-흐름)
4. [필드 스키마](#4-필드-스키마)
5. [변환 로직 명세 (클라이언트 템플릿/휴리스틱)](#5-변환-로직-명세)
6. [비교 기능 명세](#6-비교-기능-명세)
7. [신뢰성·면책 정책](#7-신뢰성면책-정책)
8. [화면 구성과 컴포넌트 경계](#8-화면-구성과-컴포넌트-경계)
9. [화면 카피 전문 (한국어 UI 문구)](#9-화면-카피-전문)
10. [localStorage 설계](#10-localstorage-설계)
11. [샘플 데이터 (예시 불러오기)](#11-샘플-데이터)
12. [접근성·반응형·인쇄/PDF](#12-접근성반응형인쇄pdf)
13. [기술 제약과 파일 구조](#13-기술-제약과-파일-구조)
14. [기능 목록(체크리스트)과 완료 기준](#14-기능-목록과-완료-기준)
15. [범위 제외(Non-goals)](#15-범위-제외non-goals)

---

## 1. 제품 개요와 원칙

### 1.1 문제 정의

국제학교·IB 학교·해외 파견·국내 학교를 오가는 교사, 또는 해외 교육과정 문서 형식으로 수업을 제출해야 하는 교사는 **같은 수업을 교육과정 체계마다 다른 문서 양식으로 다시 작성**해야 한다. 각 체계는 용어(성취기준 vs. Learning Outcome vs. Content Descriptor), 문서 구조(단원 계획 vs. Unit Planner), 평가 표현 방식이 모두 다르다. 이 재작성 작업은 기계적이지만 시간이 많이 들고, 체계 간 용어 대응을 모르면 시작조차 어렵다.

### 1.2 해결 방식

교사가 **자신의 수업을 한 번만 입력**하면, 앱이 선택된 각 교육과정의 **문서 형식(구조·용어·항목 배치)** 으로 재구성해 보여준다. 변환은 전적으로 **클라이언트 사이드 템플릿과 휴리스틱 매핑**으로 수행하며, 외부 AI API를 호출하지 않는다. 결과는 탭으로 전환하며 확인하고, 비교 뷰에서 나란히 대조하며, 복사·인쇄(PDF 저장)로 내보낸다.

### 1.3 핵심 원칙

| # | 원칙 | 의미 |
|---|------|------|
| P1 | **형식 변환기이지 내용 생성기가 아니다** | 앱은 사용자가 입력한 내용을 재배치·재명명할 뿐, 교육 내용을 창작하지 않는다. |
| P2 | **코드/ID를 절대 임의 생성하지 않는다** | 성취기준 코드(예: `[2국01-01]`, `CCSS.ELA-LITERACY.RL.3.1`)는 사용자가 직접 입력한 값만 표시한다. 앱이 지어내지 않는다. |
| P3 | **공식 인증이 아니다** | 모든 결과 화면·인쇄물에 면책 문구를 고정 노출한다. |
| P4 | **로컬 우선** | 모든 데이터는 브라우저 localStorage에만 저장한다. 서버 전송 없음. |
| P5 | **한국어 UI** | 모든 UI 문구는 한국어. 단, 각 교육과정의 고유 용어(예: "Central Idea")는 원어를 병기한다. |

### 1.4 대상 사용자

- **1순위**: 국제학교/IB 학교 근무 또는 이직 준비 중인 한국인 교사
- **2순위**: 해외 교육과정을 참고해 수업을 재설계하려는 국내 초·중·고 교사
- **3순위**: 교대·사대 학생, 교육과정 연구자

---

## 2. 교육과정 선택 구조

### 2.1 지원 교육과정 목록 (7개 체계, 총 9개 프레임워크)

교육과정 선택은 **2단계 구조**다: ① 체계(system) 선택 → ② 필요 시 하위 프레임워크(framework) 선택. IB만 하위 선택이 있고 나머지는 체계 = 프레임워크 1:1이다.

| 체계 ID | 표시명(한국어) | 하위 프레임워크 | 프레임워크 ID | 대표 문서 형식 |
|---------|---------------|----------------|--------------|---------------|
| `ib` | IB (International Baccalaureate) | PYP (초등, 3–12세) | `ib-pyp` | PYP Unit Planner: Transdisciplinary Theme, Central Idea, Lines of Inquiry, Key Concepts, ATL |
| | | MYP (중등, 11–16세) | `ib-myp` | MYP Unit Planner: Key/Related Concepts, Global Context, Statement of Inquiry, Inquiry Questions, Objectives/Criteria A–D |
| | | DP (고등, 16–19세) | `ib-dp` | DP Course Outline: Syllabus Component, Aims, Assessment Objectives(AO), Internal/External Assessment |
| `us` | 미국 (CCSS/NGSS식 표현) | — | `us` | Lesson Plan: Standards Alignment(사용자 입력 코드), Objectives("Students will be able to…"), Materials, Procedure, Assessment |
| `ca-bc` | 캐나다 BC (British Columbia) | — | `ca-bc` | BC Curriculum 형식: Big Ideas, Curricular Competencies, Content, Core Competencies(Communication/Thinking/Personal & Social) |
| `uk` | 영국 (England National Curriculum) | — | `uk` | Scheme of Work: Key Stage, Programme of Study 참조(사용자 입력), Learning Objectives(WALT), Success Criteria(WILF), Assessment |
| `au` | 호주 (Australian Curriculum) | — | `au` | Australian Curriculum 형식: Learning Area, Achievement Standard 관련 서술, Content Descriptions(사용자 입력 코드), General Capabilities, Cross-curriculum Priorities |
| `nz` | 뉴질랜드 (NZC) | — | `nz` | NZC 형식: Learning Area, Level(1–8), Achievement Objectives(사용자 입력), Key Competencies(5개), Values |
| `kr-2022` | 대한민국 2022 개정 교육과정 | — | `kr-2022` | 교수·학습 지도안: 성취기준(사용자 입력 코드), 핵심 아이디어, 교과 역량, 학습 목표, 교수·학습 활동, 과정중심평가 |

> **참고 — "미국: CCSS/NGSS식 표현"의 의미**: 미국은 연방 단일 교육과정이 없다. 본 앱은 CCSS(국어·수학)와 NGSS(과학)에서 통용되는 **표현 관습과 문서 구조**(Standards → Objectives → Assessment 정렬, "Students will be able to (SWBAT)" 문형)를 따르는 범용 미국식 레슨 플랜 형식을 제공한다. 실제 표준 코드는 사용자가 입력한다.

### 2.2 선택 UI 규칙

- 다중 선택 가능: 최소 1개, 최대 9개(전체) 프레임워크 동시 선택.
- 체계는 체크박스 카드로 나열. `ib` 카드를 체크하면 카드 내부에 PYP/MYP/DP 하위 체크박스가 펼쳐진다(기본값: PYP 체크).
- `kr-2022`는 기본 체크 상태로 시작한다(한국 교사 1순위 대상이므로).
- 선택 상태는 localStorage에 저장되어 재방문 시 복원된다.
- 각 카드에는 표시명, 원어명, 한 줄 설명, "이 형식의 특징" 툴팁(또는 접힘 설명)을 둔다.

### 2.3 프레임워크 메타데이터 상수 (구현용)

구현 시 아래 상수 배열을 `app/_components/frameworks.ts`(또는 `lib/frameworks.ts`)에 정의한다:

```ts
type Framework = {
  id: "ib-pyp" | "ib-myp" | "ib-dp" | "us" | "ca-bc" | "uk" | "au" | "nz" | "kr-2022";
  system: "ib" | "us" | "ca-bc" | "uk" | "au" | "nz" | "kr-2022";
  nameKo: string;        // 예: "IB PYP"
  nameEn: string;        // 예: "IB Primary Years Programme"
  descriptionKo: string; // 한 줄 설명
  standardsLabelKo: string; // 기준 코드 필드의 명칭. 예: "성취기준 코드", "Content Description 코드"
  standardsIdExample: string; // placeholder 용 예시. 예: "[6과01-01]" — 예시임을 UI에 명시
  sections: FrameworkSection[]; // 변환 결과 문서의 섹션 정의 (5장 참조)
};
```

---

## 3. 핵심 사용자 흐름

### 3.1 메인 플로우 (단일 페이지 내 단계 진행)

```
[① 수업 입력] → [② 교육과정 선택] → [③ 변환 실행] → [④ 탭 결과 확인] → [⑤ 비교] → [⑥ 복사/인쇄]
```

전체 흐름은 **단일 페이지(`app/page.tsx`) 안에서** 수직 스크롤 + 상태 전환으로 처리한다. 라우팅 추가 없음.

| 단계 | 사용자 행동 | 시스템 동작 |
|------|------------|------------|
| ① 수업 입력 | 수업 기본정보·목표·활동·평가를 폼에 입력. 또는 "예시 불러오기" 클릭 | 입력 즉시 localStorage에 자동 저장(디바운스 500ms). 필수 필드 검증 |
| ② 교육과정 선택 | 변환 대상 프레임워크 1~9개 체크 | 선택 상태 저장. 0개면 변환 버튼 비활성 |
| ③ 변환 실행 | "변환하기" 버튼 클릭 | 클라이언트 템플릿 엔진이 동기 실행(외부 호출 없음). 300ms 미만이지만 UI상 짧은 로딩 상태 표시 후 결과 영역으로 스크롤 |
| ④ 탭 결과 | 프레임워크별 탭 전환하며 변환 문서 확인. 코드 미입력 시 "코드 미입력" 배지 확인 | 탭별 문서 렌더. 각 문서 상단에 면책 배너 고정 |
| ⑤ 비교 | "비교 보기" 토글 → 2~3개 프레임워크 선택 → 나란히 비교 | 비교 테이블 렌더: 공통 개념 축(목표/기준/평가 등) 기준 행 정렬 |
| ⑥ 복사/인쇄 | 탭별 "복사" 버튼(마크다운/일반 텍스트), "인쇄" 버튼 | 클립보드 복사 + 토스트. 인쇄는 `window.print()` + 인쇄 전용 CSS (면책 문구 포함 출력) |

### 3.2 보조 플로우

- **예시 불러오기**: 빈 상태 또는 헤더 버튼에서 샘플 수업(11장) 1개를 폼에 채움. 기존 입력이 있으면 덮어쓰기 확인 다이얼로그를 먼저 띄운다.
- **초기화**: "모두 지우기" → 확인 다이얼로그 → 폼·결과·localStorage 초기화 (선택한 교육과정 설정은 유지).
- **재변환**: 폼 수정 후 결과가 이미 있으면 결과 영역에 "입력이 변경되었습니다. 다시 변환하세요." 안내 배너를 띄운다(자동 재변환하지 않음 — 사용자가 검토·확정하는 흐름 유지, P2 원칙과 일관).
- **코드 검토·확정**: 변환 결과 내 기준 코드 자리는 ① 사용자가 폼에서 입력한 코드를 그대로 표시하거나 ② 미입력 시 `코드 미입력 — 직접 확인 후 기입하세요` 플레이스홀더를 표시한다. 결과 화면에서 인라인 편집으로 코드를 추가 입력하면 폼 데이터에 역반영된다.

### 3.3 상태 다이어그램 (결과 영역)

```
idle(변환 전) ── 변환하기 ──▶ loading(≤1s 스피너) ──▶ ready(탭 결과)
   ▲                                                    │
   │◀── 모두 지우기 ────────────────────────────────────┘
ready ── 입력 변경 감지 ──▶ stale(재변환 안내 배너 + 기존 결과 유지)
loading ── 변환 함수 예외 ──▶ error(오류 카피 + 다시 시도 버튼)
```

---

## 4. 필드 스키마

모든 스키마는 TypeScript 타입으로 정의하고 localStorage 직렬화의 단일 진실원(source of truth)으로 삼는다. 버전 필드로 마이그레이션에 대비한다.

### 4.1 입력 스키마 — `LessonInput`

```ts
type LessonInput = {
  version: 1;

  // ── 수업 기본정보 ──
  basic: {
    title: string;            // 필수. 수업(단원)명
    subject: string;          // 필수. 교과/과목 (자유 입력 + 추천 목록: 국어, 수학, 과학, 사회, 영어, 예술, 체육, 기타)
    gradeBand: "elementary-low" | "elementary-high" | "middle" | "high"; // 필수. 학년군: 초저(1–2)/초고(3–6)/중(7–9)/고(10–12)
    gradeDetail: string;      // 선택. 세부 학년 표기. 예: "초등 5학년", "Year 7"
    durationLessons: number;  // 필수. 차시 수 (1–50)
    minutesPerLesson: number; // 선택. 차시당 분량(분). 기본 40
    overview: string;         // 선택. 수업 개요 (2–3문장)
    bigIdea: string;          // 선택. 핵심 아이디어/빅 아이디어 한 문장 — IB Central Idea, BC Big Ideas, 2022 핵심 아이디어의 원천
    essentialQuestions: string[]; // 선택. 탐구 질문 목록 (0–5개)
  };

  // ── 학습 목표 ──
  objectives: Array<{
    id: string;               // 로컬 uuid (crypto.randomUUID)
    text: string;             // 필수. 목표 서술. 예: "물질의 상태 변화를 입자 모형으로 설명할 수 있다."
    type: "knowledge" | "skill" | "attitude"; // 필수. 지식·이해 / 과정·기능 / 가치·태도 (2022 개정 3범주 — 타 체계 매핑의 축)
  }>;                          // 1개 이상 필수

  // ── 성취기준/표준 코드 (사용자 직접 입력 — 앱이 생성하지 않음) ──
  standards: Array<{
    id: string;
    frameworkId: Framework["id"] | "generic"; // 어느 체계의 코드인지. generic = 미지정
    code: string;             // 사용자가 입력한 코드 원문. 예: "[6과01-01]"
    description: string;      // 선택. 해당 기준의 서술 (사용자가 옮겨 적음)
  }>;                          // 0개 이상 (없어도 변환 가능하되 결과에 "코드 미입력" 표시)

  // ── 교수·학습 활동 ──
  activities: Array<{
    id: string;
    phase: "intro" | "develop" | "close"; // 필수. 도입/전개/정리
    description: string;      // 필수. 활동 서술
    minutes: number | null;   // 선택. 소요 시간(분)
    grouping: "whole" | "group" | "pair" | "individual" | null; // 선택. 전체/모둠/짝/개별
    materials: string;        // 선택. 자료·준비물
  }>;                          // 1개 이상 필수

  // ── 평가 ──
  assessments: Array<{
    id: string;
    type: "diagnostic" | "formative" | "summative"; // 필수. 진단/형성/총괄
    method: string;           // 필수. 평가 방법. 예: "관찰 체크리스트", "서술형 문항", "산출물 루브릭"
    criteria: string;         // 선택. 평가 기준/루브릭 요약
    linkedObjectiveIds: string[]; // 선택. 연계 목표 id 목록
  }>;                          // 1개 이상 필수

  updatedAt: string;          // ISO 8601. 자동 저장 시각
};
```

**필수 필드 최소 요건(변환 버튼 활성 조건)**: `basic.title`, `basic.subject`, `basic.gradeBand`, `basic.durationLessons`, 목표 1개 이상, 활동 1개 이상, 평가 1개 이상.

### 4.2 변환 결과 스키마 — `ConversionResult`

```ts
type ConversionResult = {
  version: 1;
  generatedAt: string;             // ISO 8601
  sourceHash: string;              // LessonInput의 JSON 문자열 단순 해시 — stale 감지용
  documents: ConvertedDocument[];  // 선택된 프레임워크당 1개
};

type ConvertedDocument = {
  frameworkId: Framework["id"];
  titleKo: string;                 // 문서 제목. 예: "IB PYP Unit Planner (변환 초안)"
  sections: Array<{
    key: string;                   // 예: "central-idea", "atl", "assessment"
    headingKo: string;             // 한국어 제목. 예: "중심 아이디어"
    headingEn: string;             // 원어 병기. 예: "Central Idea"
    body: SectionBody;             // 아래 참조
    sourceNote: string | null;     // 어떤 입력 필드에서 왔는지. 예: "입력한 '핵심 아이디어'를 옮김"
    needsReview: boolean;          // true면 "검토 필요" 배지 — 휴리스틱 신뢰도가 낮은 섹션
  }>;
  missingInputs: string[];         // 이 형식에서 비어 있는 입력 안내. 예: ["기준 코드 미입력", "탐구 질문 없음"]
};

type SectionBody =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; columnsKo: string[]; rows: string[][] }
  | { kind: "standards"; entries: Array<{ code: string | null; description: string }> };
    // code === null 이면 UI가 "코드 미입력 — 직접 확인 후 기입하세요" 렌더
```

### 4.3 비교 결과 스키마 — `ComparisonView`

비교는 저장하지 않고 `ConversionResult`에서 파생 계산한다(순수 함수). 스키마는 렌더링 계약으로만 정의:

```ts
type ComparisonView = {
  frameworkIds: Framework["id"][];   // 2–3개
  rows: Array<{
    conceptKey: "purpose" | "standards" | "objectives" | "inquiry" | "competencies" | "activities" | "assessment";
    conceptLabelKo: string;          // 예: "학습 목표에 해당하는 항목"
    cells: Array<{
      frameworkId: Framework["id"];
      localTermKo: string;           // 그 체계에서의 명칭. 예: "성취기준" / "Learning Objectives (WALT)"
      localTermEn: string;
      summary: string;               // 해당 문서 섹션의 요약(첫 항목 + "외 n건")
      absent: boolean;               // 이 체계에 대응 개념이 없으면 true → "해당 없음" 표시
    }>;
  }>;
};
```

### 4.4 공통 개념 축 ↔ 체계별 용어 매핑표 (비교 행의 기준)

| 개념 축 | kr-2022 | ib-pyp | ib-myp | ib-dp | us | ca-bc | uk | au | nz |
|---------|---------|--------|--------|-------|-----|-------|-----|-----|-----|
| purpose (지향) | 핵심 아이디어 | Central Idea | Statement of Inquiry | Aims | Goal | Big Ideas | Intent 요약 | Achievement Standard 관련 서술 | Learning Area 취지 |
| standards (기준) | 성취기준 | Learning Outcomes | Objectives (A–D) | Assessment Objectives | Standards (CCSS/NGSS 등) | Learning Standards | Programme of Study | Content Descriptions | Achievement Objectives |
| objectives (목표) | 학습 목표 | Lines of Inquiry 연계 목표 | Inquiry Questions 연계 목표 | Syllabus Objectives | Objectives (SWBAT) | Curricular Competencies | Learning Objectives (WALT) | Lesson Intentions | Learning Intentions |
| inquiry (탐구 질문) | 탐구 질문 | Lines of Inquiry | Inquiry Questions (F/C/D) | 해당 없음(absent) | Essential Questions | 해당 없음(absent) | Key Questions | Inquiry Questions | 해당 없음(absent) |
| competencies (역량) | 교과 역량 | ATL + Learner Profile | ATL Skills | ATL Skills | 21st Century Skills(관행) | Core Competencies | 해당 없음(absent) | General Capabilities | Key Competencies |
| activities (활동) | 교수·학습 활동 | Learning Engagements | Learning Experiences | Teaching Approaches | Procedure | Instructional Activities | Activities | Teaching Sequence | Learning Activities |
| assessment (평가) | 과정중심평가 | Assessment (Formative/Summative) | Criteria A–D 기반 과제 | IA/EA | Assessment Plan | Assessment | Success Criteria (WILF) + Assessment | Assessment | Assessment for Learning |

> "해당 없음(absent)"은 그 체계 문서 형식에 1:1 대응 항목이 없다는 뜻이며, 비교 셀에 회색 처리로 표시한다. 억지로 매핑하지 않는다.

---

## 5. 변환 로직 명세

### 5.1 아키텍처

- **순수 함수**: `convert(lesson: LessonInput, frameworkIds: FrameworkId[]): ConversionResult`. 부수효과 없음, 외부 네트워크 호출 없음, 동기 실행.
- **템플릿 방식**: 프레임워크마다 섹션 빌더 배열을 정의. 각 빌더는 `(lesson) => Section | null` — null이면 섹션 생략 대신 "입력 없음" 안내 섹션으로 대체하되 `missingInputs`에 기록.
- **파일 위치**: `app/_components/convert.ts` (단일 파일, 프레임워크별 빌더 함수 분리 export — 파일이 700줄을 넘으면 `convert/` 폴더로 분할 허용).

### 5.2 공통 휴리스틱 (전 프레임워크 공유)

| 규칙 ID | 휴리스틱 | 예 |
|---------|---------|-----|
| H1 | **목표 3범주 라우팅**: `objectives.type` 기준으로 knowledge → 내용/지식 섹션, skill → 역량/기능 섹션, attitude → 가치·태도/Learner Profile 섹션에 배치 | skill 목표는 BC의 Curricular Competencies로 |
| H2 | **활동 3단계 재라벨링**: intro/develop/close를 각 체계 관행 용어로 재명명 | us: Hook / Guided & Independent Practice / Closure |
| H3 | **평가 유형 재라벨링**: diagnostic/formative/summative를 체계 용어로 | ib-pyp: Pre-assessment / Formative / Summative |
| H4 | **문형 변환(접미어 규칙)**: 목표 문장의 어미를 체계 관행에 맞게 기계 변환. 한국어 "~할 수 있다" 유지(kr) / "학생은 …할 수 있다 (Students will be able to …)" 프레이밍(us) / "우리는 …를 배운다 (WALT: …)" 프레이밍(uk). **문장 내용 자체는 수정하지 않고 틀만 씌운다.** 자연스럽지 않을 수 있으므로 해당 섹션은 `needsReview: true` | "입자 모형으로 설명할 수 있다" → "WALT: 입자 모형으로 설명하기" |
| H5 | **빅 아이디어 승격**: `basic.bigIdea`가 있으면 purpose 축 섹션에 사용. 없으면 `basic.overview` 첫 문장을 사용하고 `needsReview: true` + sourceNote "수업 개요에서 가져옴 — 직접 다듬으세요" | |
| H6 | **기준 코드 필터링**: `standards[]`에서 `frameworkId`가 현재 문서와 일치하거나 `generic`인 항목만 표시. 다른 체계용 코드는 표시하지 않음(오적용 방지). 결과가 0개면 `{code: null}` 1행으로 "코드 미입력" 렌더 | kr 문서에 CCSS 코드를 섞지 않음 |
| H7 | **학년군 변환**: gradeBand를 체계별 표기로 변환한 **참고 표기**를 제공하되 "대략적 대응"임을 명시 | middle → "Key Stage 3 (참고)", "MYP Years 1–3 (참고)", "NZC Level 4–5 (참고)" |
| H8 | **차시 표기**: `durationLessons`·`minutesPerLesson`을 체계 표기로 | "8차시 (40분 기준)" / "8 lessons × 40 min" |

**금지 휴리스틱 (구현하지 말 것)**: 기준 코드 자동 생성·추측, 학습 내용 문장 창작, 목표 개수 늘리기, 외부 표준 DB 조회를 가장한 하드코딩 코드 목록 제공.

### 5.3 프레임워크별 섹션 구성 (변환 문서 목차)

각 문서는 아래 섹션을 이 순서로 렌더한다. `←` 는 입력 원천.

**`kr-2022` — 교수·학습 지도안 (2022 개정)**
1. 단원 개요 ← basic (title/subject/gradeDetail/차시)
2. 핵심 아이디어 ← H5
3. 성취기준 ← H6 (standards, kr-2022 + generic)
4. 교과 역량 ← H1 (skill·attitude 목표 요약, needsReview)
5. 학습 목표(지식·이해/과정·기능/가치·태도) ← H1 3범주 그대로
6. 탐구 질문 ← essentialQuestions
7. 교수·학습 활동(도입/전개/정리, 시간·형태·자료 표) ← activities
8. 과정중심평가 계획 ← H3 (assessments 표: 유형/방법/기준/연계 목표)

**`ib-pyp` — PYP Unit Planner (변환 초안)**
1. 단원 정보 (Unit Overview) ← basic + H7("PYP 학년 참고")
2. 초학문적 주제 (Transdisciplinary Theme) ← **사용자 미입력 개념** → 6개 공식 주제명을 안내 텍스트로 나열하고 "직접 선택해 기입하세요" 플레이스홀더. 자동 선택하지 않음. needsReview
3. 중심 아이디어 (Central Idea) ← H5
4. 탐구 목록 (Lines of Inquiry) ← essentialQuestions를 서술형으로 재프레이밍(H4) — 없으면 목표 상위 3개로 대체, needsReview
5. 핵심 개념 (Key Concepts) ← 미선택 안내(7개 공식 개념 나열 + 직접 선택), needsReview
6. 학습 접근 방법 (ATL) ← H1 skill 목표
7. 학습 경험 (Learning Engagements) ← H2 activities
8. 평가 (Assessment) ← H3
9. 관련 기준 (Learning Outcomes 참조) ← H6

**`ib-myp` — MYP Unit Planner (변환 초안)**
1. 단원 정보 ← basic + H7
2. 탐구 진술 (Statement of Inquiry) ← H5, needsReview
3. 탐구 질문 (Factual/Conceptual/Debatable) ← essentialQuestions를 3분류 표로 배치하되 분류는 비워두고 사용자가 지정("자동 분류하지 않습니다"), needsReview
4. 핵심·관련 개념 (Key/Related Concepts) ← 직접 선택 안내, needsReview
5. 글로벌 맥락 (Global Context) ← 6개 공식 맥락 나열 + 직접 선택 안내, needsReview
6. 목표와 평가 준거 (Objectives / Criteria A–D) ← H6 + H3. 준거 배정은 사용자 몫("A–D 배정은 과목 가이드 확인")
7. ATL ← H1 skill
8. 학습 경험 ← H2
9. 평가 과제 ← H3

**`ib-dp` — DP Course Outline (변환 초안)**
1. 과목 개요 ← basic
2. 목표 (Aims) ← H5 + knowledge 목표
3. 평가 목표 (Assessment Objectives) ← H6, 미입력 시 "과목별 AO는 IB 과목 가이드에서 확인해 기입" 안내
4. 수업 구성 (Syllabus Component 매핑) ← activities를 차시 표로, H2
5. 내부/외부 평가 연계 (IA/EA) ← H3 (summative → "IA 후보"로 표기, needsReview)

**`us` — Lesson Plan (CCSS/NGSS식)**
1. Lesson Overview ← basic + H7("Grade 참고 표기")
2. Standards Alignment ← H6 — 코드 미입력 시 "표준 코드를 corestandards.org / nextgenscience.org 에서 직접 확인해 기입하세요"
3. Learning Objectives (SWBAT) ← H4 us 프레이밍
4. Essential Questions ← essentialQuestions
5. Materials ← activities.materials 취합(중복 제거)
6. Procedure (Hook / Practice / Closure) ← H2
7. Assessment Plan ← H3
8. Differentiation ← **입력 없음 고정 안내**: "이 항목은 입력 데이터가 없어 비워 둡니다. 직접 작성하세요."

**`ca-bc` — BC Curriculum 형식**
1. 단원 정보 ← basic
2. Big Ideas ← H5
3. Curricular Competencies ← H1 skill
4. Content ← H1 knowledge
5. Core Competencies (Communication / Thinking / Personal & Social) ← H1 attitude + skill 요약을 3열 표에 배치, needsReview
6. Learning Standards 참조 ← H6
7. 활동 ← H2 / 8. 평가 ← H3

**`uk` — Scheme of Work (England NC)**
1. 단원 정보 + Key Stage 참고 ← basic + H7
2. Programme of Study 참조 ← H6
3. Learning Objectives (WALT) ← H4 uk 프레이밍
4. Success Criteria (WILF) ← assessments.criteria에서 도출("I can …" 프레이밍은 적용하지 않고 원문 유지), needsReview
5. Key Questions ← essentialQuestions
6. Lesson Sequence ← H2 (차시 표)
7. Assessment ← H3

**`au` — Australian Curriculum 형식**
1. 단원 정보 + Year Level 참고 ← basic + H7
2. Learning Area / Strand ← subject 매핑(자유 입력 그대로 표기)
3. Content Descriptions ← H6 — "코드는 v9 australiancurriculum.edu.au 에서 직접 확인"
4. Achievement Standard 관련 서술 ← H5 + knowledge 목표, needsReview
5. General Capabilities ← H1 skill·attitude, needsReview
6. Cross-curriculum Priorities ← 직접 선택 안내(3개 공식 항목 나열), needsReview
7. Teaching Sequence ← H2 / 8. Assessment ← H3

**`nz` — NZC 형식**
1. 단원 정보 + Level 참고 ← basic + H7
2. Learning Area ← subject
3. Achievement Objectives ← H6 — "코드/서술은 NZC 문서에서 직접 확인"
4. Key Competencies (5개: Thinking / Using language, symbols, and texts / Managing self / Relating to others / Participating and contributing) ← H1 skill·attitude를 5열 배치, 비는 열은 "해당 없음", needsReview
5. Values ← attitude 목표, needsReview
6. Learning Activities ← H2 / 7. Assessment for Learning ← H3

### 5.4 sourceNote·needsReview 정책

- 모든 섹션에 `sourceNote`(어느 입력에서 왔는지)를 채운다. UI는 섹션 우측에 ⓘ 아이콘 → 툴팁으로 노출.
- `needsReview: true` 섹션은 노란 "검토 필요" 배지. 기계 프레이밍(H4), 대체 원천(H5 fallback), 사용자 선택이 필요한 공식 분류(PYP 주제, MYP 맥락 등)가 대상.
- 문서 하단에 `missingInputs` 요약 박스: "이 형식을 완성하려면 다음이 더 필요합니다: …"

---

## 6. 비교 기능 명세

- 진입: 결과 영역 상단 "탭 보기 / 비교 보기" 세그먼트 토글.
- 비교 대상: 변환된 문서 중 2~3개 선택(체크박스). 1개면 안내 문구, 4개 이상 선택 불가(모바일 가독성).
- 레이아웃: 4.4의 개념 축 7행 × 선택 프레임워크 열. 첫 열은 개념 축 라벨(sticky). 셀 = `localTermKo (localTermEn)` 굵게 + 요약 2줄(말줄임) + "펼치기"로 전문 확인.
- `absent` 셀은 회색 배경 + "이 체계에는 대응 항목이 없습니다".
- 비교 뷰에도 면책 배너와 인쇄·복사 버튼 제공(복사는 마크다운 표).
- 모바일(<768px): 열 비교 대신 개념 축별 아코디언 — 축을 펼치면 프레임워크별 카드가 세로로 나열.

---

## 7. 신뢰성·면책 정책

### 7.1 원칙

1. **비공식 도구 고지**: 본 앱은 IB Organization, 각국 교육부·표준 기관과 무관하며, 어떤 결과물도 **공식 적합성 인증·승인·감수가 아니다**. 이 고지는 ① 첫 방문 안내, ② 모든 변환 문서 상단 배너, ③ 인쇄물 머리글/바닥글, ④ 푸터에 상시 노출한다.
2. **코드 무생성 원칙**: 성취기준·표준 코드(ID)는 앱이 생성·추측·자동완성하지 않는다. 오직 사용자가 입력한 코드만 표시하고, 미입력 시 "코드 미입력" 플레이스홀더를 보여준다. placeholder 예시 문자열(예: `[6과01-01]`)은 입력 안내용일 뿐 실제 값으로 삽입되지 않는다.
3. **검토·확정 주체는 사용자**: `needsReview` 배지, sourceNote, missingInputs로 "기계 변환 초안 → 교사 검토 → 확정" 흐름을 UI가 강제에 가깝게 안내한다. 인쇄 시 검토 필요 배지가 남아 있으면 인쇄 다이얼로그 전에 확인 문구를 띄운다.
4. **상표 존중**: "IB", "International Baccalaureate" 등은 각 기관의 상표임을 푸터에 명시한다.
5. **데이터 로컬 보관**: 입력 데이터는 서버로 전송되지 않고 브라우저에만 저장됨을 고지한다(공용 PC 주의 문구 포함).

### 7.2 면책 문구는 9.6에 전문 수록. 코드상 상수로 관리(`DISCLAIMER_SHORT`, `DISCLAIMER_FULL`)하여 화면·인쇄에서 동일 문자열을 재사용한다.

---

## 8. 화면 구성과 컴포넌트 경계

### 8.1 페이지 구조 (단일 페이지)

```
<Header>  앱 이름 · 한 줄 소개 · [예시 불러오기] [모두 지우기]
<DisclaimerBanner>  면책 요약(닫기 가능, 닫음 상태 저장)
<main>
  <section 1> LessonForm        — 수업 입력 (기본정보/목표/기준 코드/활동/평가 아코디언)
  <section 2> FrameworkPicker   — 교육과정 선택 카드 그리드
  <section 3> ConvertBar        — [변환하기] 버튼 + 유효성 안내
  <section 4> ResultsArea       — 탭/비교 토글 + ResultTabs | CompareView
</main>
<Footer>  면책 전문 링크(펼침) · 상표 고지 · 데이터 보관 안내
```

### 8.2 컴포넌트 경계와 파일 배치

루트 `app/page.tsx`는 서버 컴포넌트로 두고 페이지 골격·메타데이터만 담당. 상호작용 전체는 클라이언트 컴포넌트 `LessonConverterApp`이 담당한다.

| 파일 | 종류 | 책임 |
|------|------|------|
| `app/page.tsx` | RSC | metadata, `<LessonConverterApp />` 마운트 |
| `app/layout.tsx` | RSC | `lang="ko"`, 한국어 메타데이터, 폰트, globals.css |
| `app/globals.css` | CSS | Tailwind, 인쇄 CSS(`@media print`), 포커스 스타일 |
| `app/_components/LessonConverterApp.tsx` | client | 최상위 상태(입력·선택·결과·뷰 모드), localStorage 동기화, 상태 머신 |
| `app/_components/LessonForm.tsx` | client | 입력 폼 전체(내부에서 목표/활동/평가 반복 행 서브컴포넌트 정의 가능) |
| `app/_components/FrameworkPicker.tsx` | client | 체계 카드 + IB 하위 선택 |
| `app/_components/ResultTabs.tsx` | client | 탭 + `ConvertedDoc` 렌더(섹션 렌더러: text/list/table/standards) + 복사·인쇄 버튼 |
| `app/_components/CompareView.tsx` | client | 비교 테이블/아코디언 |
| `app/_components/frameworks.ts` | ts | Framework 메타데이터 상수, 4.4 매핑표 상수 |
| `app/_components/convert.ts` | ts | `convert()` 순수 함수 + 프레임워크별 빌더 |
| `app/_components/storage.ts` | ts | localStorage 읽기/쓰기/마이그레이션/해시 유틸 |
| `app/_components/sample-data.ts` | ts | 샘플 수업 (11장) |
| `app/_components/copy.ts` | ts | 모든 UI 문구·면책 상수 (i18n은 아니지만 문구 단일화) |

- 상태 관리는 React `useState`/`useReducer`만 사용. 외부 상태 라이브러리 도입 금지.
- 복사 기능: `navigator.clipboard.writeText` + 실패 시 textarea fallback. 문서→마크다운 직렬화 함수는 `convert.ts`에 동거(`toMarkdown(doc)`).

---

## 9. 화면 카피 전문

모든 문구는 `copy.ts` 상수로 구현한다. **아래 문구를 그대로 사용한다** (구현자가 임의 수정하지 않는다).

### 9.1 헤더·소개

- 앱 이름: `수업 렌즈`
- 부제: `내 수업을 세계 교육과정 형식으로`
- 한 줄 소개: `수업을 한 번 입력하면 IB, 미국, 캐나다 BC, 영국, 호주, 뉴질랜드, 한국 2022 개정 교육과정 문서 형식으로 바꿔 보여드립니다.`
- 버튼: `예시 불러오기` / `모두 지우기` / `변환하기` / `다시 변환하기` / `복사` / `인쇄` / `탭 보기` / `비교 보기`

### 9.2 입력 폼

- 섹션 제목: `1. 수업 정보 입력` · 그룹 제목: `기본 정보` / `학습 목표` / `성취기준·표준 코드 (선택)` / `교수·학습 활동` / `평가 계획`
- 필드 라벨·도움말(발췌):
  - 수업(단원)명 — placeholder `예: 물질의 상태 변화`
  - 핵심 아이디어 — 도움말 `수업 전체를 관통하는 한 문장입니다. IB의 Central Idea, BC의 Big Ideas에 해당합니다.`
  - 성취기준·표준 코드 — 도움말 `코드는 직접 입력해 주세요. 이 앱은 코드를 자동으로 만들거나 추천하지 않습니다. 공식 문서에서 확인한 코드만 기입하세요.` placeholder `예: [6과01-01] (예시 형식이며 실제 코드는 공식 문서에서 확인)`
  - 목표 유형 선택지: `지식·이해` / `과정·기능` / `가치·태도`
  - 활동 단계 선택지: `도입` / `전개` / `정리` · 수업 형태: `전체` / `모둠` / `짝` / `개별`
  - 평가 유형 선택지: `진단평가` / `형성평가` / `총괄평가`
- 반복 행 버튼: `+ 목표 추가` / `+ 코드 추가` / `+ 활동 추가` / `+ 평가 추가` / 행 삭제 aria-label `이 항목 삭제`
- 검증 메시지: `수업명을 입력해 주세요.` / `학습 목표를 1개 이상 입력해 주세요.` / `활동을 1개 이상 입력해 주세요.` / `평가를 1개 이상 입력해 주세요.` / `차시는 1에서 50 사이 숫자로 입력해 주세요.`
- 자동 저장 표시: `자동 저장됨 · {시각}` (예: `자동 저장됨 · 14:02`)

### 9.3 교육과정 선택

- 섹션 제목: `2. 변환할 교육과정 선택` · 안내: `여러 개를 골라 한 번에 변환할 수 있어요.`
- 카드 설명(각 1줄):
  - IB: `국제 바칼로레아. PYP·MYP·DP 중 프로그램을 선택하세요.`
  - 미국: `CCSS·NGSS에서 통용되는 미국식 레슨 플랜 표현을 따릅니다.`
  - 캐나다 BC: `Big Ideas와 역량 중심의 BC주 교육과정 형식입니다.`
  - 영국: `England National Curriculum 기반 Scheme of Work 형식입니다.`
  - 호주: `Australian Curriculum(v9) 문서 형식입니다.`
  - 뉴질랜드: `NZC의 Key Competencies 중심 형식입니다.`
  - 한국: `2022 개정 교육과정 교수·학습 지도안 형식입니다.`
- 0개 선택 시: `교육과정을 1개 이상 선택해 주세요.`

### 9.4 상태별 카피 (empty / loading / error / stale)

- **empty(첫 방문, 결과 없음)**: 제목 `아직 변환한 결과가 없어요` · 본문 `위에서 수업을 입력하고 교육과정을 선택한 뒤 ‘변환하기’를 눌러 주세요. 어떻게 동작하는지 궁금하다면 예시를 먼저 불러와 보세요.` · 버튼 `예시 불러오기`
- **loading(변환 중)**: `수업을 변환하고 있어요… 모든 처리는 이 브라우저 안에서만 이루어집니다.`
- **error(변환 실패)**: 제목 `변환 중 문제가 발생했어요` · 본문 `입력 내용을 처리하지 못했습니다. 입력을 확인한 뒤 다시 시도해 주세요. 문제가 계속되면 ‘모두 지우기’ 후 다시 입력해 주세요.` · 버튼 `다시 시도`
- **stale(입력 변경 후)**: `입력이 변경되었습니다. 아래 결과는 이전 입력 기준이에요. ‘다시 변환하기’를 눌러 갱신하세요.`
- **저장 실패(localStorage 불가)**: `이 브라우저에서는 자동 저장을 사용할 수 없어요(시크릿 모드이거나 저장 공간이 부족할 수 있습니다). 입력 내용은 페이지를 닫으면 사라집니다.`
- **복사 성공 토스트**: `클립보드에 복사했어요.` · 복사 실패: `복사하지 못했어요. 텍스트를 직접 선택해 복사해 주세요.`
- **덮어쓰기 확인**: `예시를 불러오면 지금 입력한 내용이 사라집니다. 계속할까요?` — `불러오기` / `취소`
- **모두 지우기 확인**: `입력과 변환 결과를 모두 지웁니다. 이 작업은 되돌릴 수 없어요. 계속할까요?` — `모두 지우기` / `취소`
- **인쇄 전 검토 확인(needsReview 잔존 시)**: `‘검토 필요’ 표시가 남아 있는 항목이 {n}개 있어요. 그대로 인쇄할까요?` — `그대로 인쇄` / `돌아가서 검토`

### 9.5 결과·비교 화면 카피

- 결과 섹션 제목: `3. 변환 결과`
- 코드 미입력 플레이스홀더: `코드 미입력 — 공식 문서에서 확인한 코드를 직접 기입하세요.`
- 검토 필요 배지: `검토 필요` · 툴팁 `기계적으로 옮긴 초안입니다. 내용을 확인하고 직접 다듬어 주세요.`
- sourceNote 툴팁 접두: `출처: ` (예: `출처: 입력한 ‘핵심 아이디어’를 옮김`)
- missingInputs 박스 제목: `이 형식을 완성하려면 다음이 더 필요해요`
- 비교 뷰 안내: `비교할 문서를 2~3개 선택하세요.` · 대응 없음 셀: `이 체계에는 대응 항목이 없습니다.`

### 9.6 면책 문구 (전문 — 상수로 구현)

- `DISCLAIMER_SHORT` (배너·인쇄 머리글):
  > `이 문서는 ‘수업 렌즈’가 기계적으로 변환한 참고용 초안입니다. IB 및 각국 교육 당국의 공식 문서·인증·승인이 아니며, 실제 제출 전 반드시 공식 교육과정 문서로 검증하세요.`
- `DISCLAIMER_FULL` (푸터 펼침·인쇄 바닥글):
  > `‘수업 렌즈’는 개인 참고용 도구로, International Baccalaureate Organization(IBO), 미국·캐나다·영국·호주·뉴질랜드의 교육 당국 및 표준 기관, 대한민국 교육부와 아무런 제휴·승인 관계가 없습니다. 변환 결과는 교육과정 적합성에 대한 인증·감수·법적 판단이 아닙니다. 성취기준·표준 코드는 사용자가 직접 입력한 값만 표시되며, 이 앱은 코드를 생성·추천하지 않습니다. 모든 결과는 사용 전 각 기관의 공식 문서로 확인해야 합니다. IB, PYP, MYP, DP 등은 IBO의 등록 상표이며, 그 밖의 명칭도 각 기관의 자산입니다. 입력한 수업 정보는 서버로 전송되지 않고 현재 브라우저(localStorage)에만 저장됩니다. 공용 컴퓨터에서는 사용 후 ‘모두 지우기’를 권장합니다.`

---

## 10. localStorage 설계

| 키 | 값 | 비고 |
|-----|-----|------|
| `lessonlens:v1:input` | `LessonInput` JSON | 폼 자동 저장 (디바운스 500ms) |
| `lessonlens:v1:frameworks` | `FrameworkId[]` JSON | 선택한 교육과정 |
| `lessonlens:v1:result` | `ConversionResult` JSON | 마지막 변환 결과 (stale 판정은 `sourceHash` 비교) |
| `lessonlens:v1:ui` | `{ disclaimerDismissed: boolean; viewMode: "tabs" | "compare"; activeTab: FrameworkId | null }` | UI 상태 |

규칙:
- 접두사 `lessonlens:v1:` 고정. 스키마 변경 시 `v2`로 새 키 사용, 구 키가 있으면 마이그레이션 함수로 이관 후 삭제.
- 모든 읽기는 `try/catch + 스키마 version 확인`. 파싱 실패 시 해당 키만 삭제하고 초기 상태로(다른 키는 보존).
- `QuotaExceededError` 등 쓰기 실패 시 9.4의 저장 실패 카피를 배너로 표시하고 메모리 상태로만 동작.
- `storage.ts` 외부에서 `localStorage` 직접 접근 금지.

---

## 11. 샘플 데이터

`sample-data.ts`에 아래 샘플 1개를 `LessonInput` 형태로 하드코딩한다. (필드 요약 — 구현 시 스키마에 맞춰 전개)

- **수업명**: 물질의 상태 변화 / **교과**: 과학 / **학년군**: 초고(3–6) · 세부 "초등 5학년" / **차시**: 8차시 × 40분
- **개요**: "물, 초콜릿, 양초 등 생활 속 물질을 관찰하며 고체·액체·기체 사이의 상태 변화를 입자 모형으로 설명하고, 상태 변화가 우리 생활에 이용되는 사례를 탐구한다."
- **핵심 아이디어**: "물질은 에너지의 출입에 따라 상태가 변하지만 그 본질은 유지된다."
- **탐구 질문**: ① "얼음이 녹아도 같은 물질일까?" ② "상태 변화는 우리 생활을 어떻게 돕는가?"
- **목표**: (지식·이해) "고체·액체·기체의 특징을 입자 배열로 비교하여 설명할 수 있다." / (과정·기능) "상태 변화 실험을 계획하고 결과를 표와 그래프로 정리할 수 있다." / (가치·태도) "실험 과정에서 안전 수칙을 지키며 협력하는 태도를 기른다."
- **기준 코드**: `frameworkId: "kr-2022"`, code `[6과01-01]`, description "온도에 따른 물질의 상태 변화를 관찰하고 …" 1건 (샘플에는 한국 코드만 넣어 H6 필터링과 "코드 미입력" 표시가 함께 시연되도록 한다 — 다른 체계 탭에서는 미입력 플레이스홀더가 보인다.)
- **활동**: 도입(10분·전체) "얼음 녹는 시간 예상하기 — 사진 관찰과 예상 발표" / 전개(60분·모둠) "초콜릿 중탕 실험으로 융해·응고 관찰, 결과 기록" 자료 "초콜릿, 중탕 기구, 온도계, 실험 기록지" / 전개(40분·짝) "입자 모형 카드로 상태 변화 표현하기" / 정리(10분·개별) "오늘 배운 상태 변화를 한 문장으로 정리해 공유"
- **평가**: 진단 "사전 개념 확인 퀴즈(구두 문답)" / 형성 "실험 기록지 관찰 체크리스트" 기준 "입자 배열 표현의 정확성, 협력 태도" / 총괄 "상태 변화 설명 글쓰기 + 루브릭" 기준 "개념 정확성·근거 제시·표현" (연계 목표: 지식·이해 목표)

이 샘플은 데모에서: 3범주 목표(H1), 3단계 활동(H2), 3유형 평가(H3), 탐구 질문 → Lines of Inquiry(PYP), 핵심 아이디어 → Central Idea/Big Ideas(H5), 한국 코드만 존재 → 타 체계 "코드 미입력"(H6·P2)을 모두 시연한다.

---

## 12. 접근성·반응형·인쇄/PDF

### 12.1 접근성 (WCAG 2.1 AA 목표)

- 시맨틱: `header/main/section/footer`, 섹션별 `h2`, 문서 섹션 `h3`. 탭은 `role="tablist"/"tab"/"tabpanel"` + 방향키 이동. 아코디언은 `button[aria-expanded]`.
- 폼: 모든 입력에 `<label>` 연결, 검증 오류는 `aria-describedby` + `role="alert"`. 토스트는 `role="status"`(aria-live polite).
- 색 대비 4.5:1 이상. "검토 필요"·"코드 미입력"은 색+텍스트 배지로 (색만으로 구분 금지).
- 키보드만으로 전 흐름 완주 가능. 포커스 링 제거 금지(`:focus-visible` 커스텀 허용).
- 변환 완료 시 결과 영역 제목으로 포커스 이동(`tabIndex={-1}` + `.focus()`), 스크린리더 사용자에게 `role="status"`로 "변환이 완료되었습니다" 알림.

### 12.2 반응형

- 브레이크포인트: 모바일 < 768px < 태블릿 < 1024px < 데스크톱.
- 모바일: 단일 컬럼, FrameworkPicker 카드 1열, 결과 탭은 가로 스크롤 탭바, 비교는 아코디언 모드(6장). 터치 타깃 최소 44×44px.
- 데스크톱: 폼 2컬럼 그리드(기본정보), 카드 3열, 비교 테이블 최대 3열 + sticky 첫 열.

### 12.3 인쇄 / PDF

- 별도 PDF 라이브러리 없이 `window.print()` + `@media print`로 "PDF로 저장" 지원. 버튼 라벨은 `인쇄` + 보조 문구 `브라우저의 ‘PDF로 저장’을 이용하세요`.
- 인쇄 CSS: 헤더 버튼·폼·피커·탭바 숨김(`print:hidden`), **현재 활성 탭 문서만** 출력(비교 뷰에서는 비교 테이블 출력). 배경색 제거, 12pt 세리프 없는 글꼴, 페이지 여백 15mm, 표는 `break-inside: avoid`.
- 모든 인쇄물 첫 페이지 상단에 `DISCLAIMER_SHORT`, 마지막에 `DISCLAIMER_FULL` + 생성 일시를 강제 포함(숨김 불가).
- 인쇄 전 needsReview 잔존 확인 다이얼로그(9.4).

---

## 13. 기술 제약과 파일 구조

### 13.1 스타터 현황과 정리 지침

현재 리포는 `site-creator-vinext-starter` (Next 16 + vinext + Tailwind 4 + Cloudflare 배포 구성). 다음을 **반드시 정리**한다:

1. `app/page.tsx`: `SkeletonPreview` import·사용 및 `codex-preview` metadata **제거**. 새 페이지로 교체.
2. `app/_sites-preview/` 디렉터리: page에서 참조 제거 후 디렉터리 삭제(스타터 전용 스켈레톤).
3. `app/layout.tsx`: `<html lang="ko">`로 변경. metadata를 `title: "수업 렌즈 — 교육과정 형식 변환기"`, description은 9.1 한 줄 소개로 교체. Geist 폰트는 유지하되 한글 렌더링은 시스템 폰트 폴백에 맡긴다(`font-family` 폴백에 `"Apple SD Gothic Neo", "Malgun Gothic", sans-serif` 추가). 외부 한글 웹폰트 추가 금지(오프라인/성능).
4. `app/chatgpt-auth.ts`, `db/`, `drizzle*`, `worker/`는 **건드리지 않는다**(스타터 인프라 — 본 앱은 사용하지 않지만 삭제 시 빌드·배포 영향 위험). DB·서버 기능을 새로 사용하지 않는다.
5. `examples/`, `tests/` 기존 파일 훼손 금지. `tests/rendered-html.test.mjs`가 빌드 산출물을 검사하므로 빌드가 깨지지 않는지 `npm test`로 확인.

### 13.2 구현 제약

- **중심 파일**: `app/page.tsx`, `app/globals.css`, `app/layout.tsx` + `app/_components/` 아래 8.2의 소형 클라이언트 컴포넌트/유틸만 추가. 새 라우트·API 라우트·서버 액션 추가 금지.
- **의존성 추가 금지**: 현 `package.json`의 패키지만 사용. 상태 라이브러리, 폼 라이브러리, PDF 라이브러리, AI SDK 설치 금지.
- **외부 네트워크 호출 금지**: fetch/AI API/외부 폰트 CDN 없음. 변환은 100% 클라이언트 순수 함수.
- **스타일**: Tailwind 유틸리티 우선, 공통 토큰(색·간격)은 `globals.css`의 CSS 변수로. 다크 모드는 MVP 범위 외(라이트 고정)이되 `color-scheme: light` 명시.
- **SSR 안전성**: localStorage 접근은 `useEffect` 이후로 한정(hydration mismatch 방지). 초기 렌더는 빈 폼 → 마운트 후 복원(복원 중 짧은 스켈레톤 허용).

### 13.3 빌드 통과 기준

- `npm run build` 무경고 통과(타입 에러 0, ESLint 에러 0).
- `npm test` (build + rendered-html 테스트) 통과.
- `npm run lint` 통과.
- 프로덕션 빌드 결과에서 첫 화면이 한국어로 렌더되고 hydration 에러가 콘솔에 없을 것.

---

## 14. 기능 목록과 완료 기준

### 14.1 기능 목록 (구현 순서 권장)

| # | 기능 | 우선순위 |
|---|------|---------|
| F1 | 스타터 정리(13.1) + 레이아웃·메타데이터 한국어화 | P0 |
| F2 | LessonInput 폼(검증·반복 행·자동 저장) | P0 |
| F3 | FrameworkPicker(IB 하위 선택 포함, 상태 저장) | P0 |
| F4 | convert() 엔진: 공통 휴리스틱 H1–H8 + 9개 프레임워크 빌더 | P0 |
| F5 | ResultTabs: 섹션 렌더러 4종, 면책 배너, needsReview/코드 미입력 표시, missingInputs | P0 |
| F6 | 복사(마크다운) + 토스트 | P0 |
| F7 | 예시 불러오기 / 모두 지우기(확인 다이얼로그) | P0 |
| F8 | stale 감지·다시 변환 | P1 |
| F9 | CompareView(테이블 + 모바일 아코디언) | P1 |
| F10 | 인쇄 CSS + 인쇄 전 확인 | P1 |
| F11 | 결과 화면 코드 인라인 편집 → 폼 역반영 | P2 |
| F12 | 접근성 마감(포커스 이동, aria, 대비 점검) | P1 |

### 14.2 수용 기준 (샘플 데이터 기준 시나리오)

1. 첫 방문 → 면책 배너 노출, empty 상태 카피 노출.
2. "예시 불러오기" → 폼이 11장 샘플로 채워지고 자동 저장 표시.
3. kr-2022 + ib-pyp + us 선택 → "변환하기" → 3개 탭 생성.
4. kr 탭: 성취기준에 `[6과01-01]` 표시. us 탭: Standards Alignment에 "코드 미입력 —" 플레이스홀더(임의 코드 없음). ib-pyp 탭: Transdisciplinary Theme가 자동 선택되지 않고 안내+검토 필요 배지.
5. 비교 보기에서 kr/pyp/us 3열 비교, inquiry 행에서 각 체계 용어 병기 확인.
6. 복사 → 클립보드에 마크다운, 토스트 확인. 인쇄 → 활성 탭 문서 + 면책 머리글/바닥글만 출력.
7. 새로고침 → 입력·선택·결과 복원, stale 아님.
8. 목표 문구 수정 → stale 배너 → 다시 변환 → 갱신.
9. `npm test` 통과.

---

## 15. 범위 제외(Non-goals)

- 외부 AI API 호출, 서버 저장, 로그인/계정, 다국어 UI(영문 UI), 표준 코드 데이터베이스 내장·검색, 자동 코드 추천, 문서 공유 링크, DOCX/HWP 내보내기, 다크 모드, 다수 수업 저장(수업 1개 슬롯만 — 다중 슬롯은 차기).
- Transdisciplinary Theme·Key Concepts·Global Context 등 **공식 분류의 자동 배정**: 항상 사용자 선택으로 남긴다(P1·P2 원칙).

---

*문서 끝. 문의는 코디네이터를 통해 전달.*
