import { CODE_MISSING, DISCLAIMER_SHORT } from "./copy";
import { frameworkName, gradeLabels } from "./frameworks";
import { lessonHash } from "./storage";
import type {
  ConversionResult,
  ConvertedDocument,
  ConvertedSection,
  FrameworkId,
  LessonInput,
  SectionBody,
} from "./types";

const text = (value: string): SectionBody => ({ kind: "text", text: value });
const list = (items: string[]): SectionBody => ({
  kind: "list",
  items: items.length ? items : ["입력된 내용이 없습니다."],
});
const table = (columnsKo: string[], rows: string[][]): SectionBody => ({
  kind: "table",
  columnsKo,
  rows,
});

function section(
  key: string,
  headingKo: string,
  headingEn: string,
  body: SectionBody,
  sourceNote: string,
  needsReview = false,
): ConvertedSection {
  return { key, headingKo, headingEn, body, sourceNote, needsReview };
}

const typeLabel = {
  knowledge: "지식·이해",
  skill: "과정·기능",
  attitude: "가치·태도",
} as const;
const phaseLabel = { intro: "도입", develop: "전개", close: "정리" } as const;
const groupingLabel = {
  whole: "전체",
  group: "모둠",
  pair: "짝",
  individual: "개별",
} as const;
const assessmentLabel = {
  diagnostic: "진단평가",
  formative: "형성평가",
  summative: "총괄평가",
} as const;

function purpose(lesson: LessonInput) {
  if (lesson.basic.bigIdea.trim()) {
    return {
      value: lesson.basic.bigIdea.trim(),
      note: "입력한 ‘핵심 아이디어’를 옮김",
      review: false,
    };
  }
  const fallback =
    lesson.basic.overview.trim().split(/(?<=[.!?。])\s/)[0] ||
    "핵심 아이디어를 직접 작성하세요.";
  return {
    value: fallback,
    note: "수업 개요에서 가져옴 — 직접 다듬으세요",
    review: true,
  };
}

function overview(lesson: LessonInput, frameworkId: FrameworkId) {
  const grade =
    lesson.basic.gradeDetail.trim() || gradeReference(lesson.basic.gradeBand, frameworkId);
  return table(
    ["수업(단원)", "교과", "학년·단계", "분량"],
    [
      [
        lesson.basic.title,
        lesson.basic.subject,
        grade,
        `${lesson.basic.durationLessons}차시 × ${lesson.basic.minutesPerLesson}분`,
      ],
    ],
  );
}

function gradeReference(
  band: LessonInput["basic"]["gradeBand"],
  frameworkId: FrameworkId,
) {
  const references: Record<FrameworkId, Record<typeof band, string>> = {
    "kr-2022": {
      "elementary-low": "초등 1–2학년군",
      "elementary-high": "초등 3–6학년군",
      middle: "중학교",
      high: "고등학교",
    },
    "ib-pyp": {
      "elementary-low": "PYP early years (참고)",
      "elementary-high": "PYP (참고)",
      middle: "MYP 권장 연령대 (참고)",
      high: "DP 권장 연령대 (참고)",
    },
    "ib-myp": {
      "elementary-low": "PYP 권장 연령대 (참고)",
      "elementary-high": "PYP–MYP 전환기 (참고)",
      middle: "MYP Years 1–3 (참고)",
      high: "MYP Years 4–5 (참고)",
    },
    "ib-dp": {
      "elementary-low": "DP 해당 연령 아님 (참고)",
      "elementary-high": "DP 해당 연령 아님 (참고)",
      middle: "Pre-DP (참고)",
      high: "DP Years 1–2 (참고)",
    },
    us: {
      "elementary-low": "Grades 1–2 (대략적 대응)",
      "elementary-high": "Grades 3–6 (대략적 대응)",
      middle: "Grades 7–9 (대략적 대응)",
      high: "Grades 10–12 (대략적 대응)",
    },
    "ca-bc": {
      "elementary-low": "Grades 1–2 (대략적 대응)",
      "elementary-high": "Grades 3–6 (대략적 대응)",
      middle: "Grades 7–9 (대략적 대응)",
      high: "Grades 10–12 (대략적 대응)",
    },
    uk: {
      "elementary-low": "Key Stage 1 (참고)",
      "elementary-high": "Key Stage 2 (참고)",
      middle: "Key Stage 3 (참고)",
      high: "Key Stage 4–5 (참고)",
    },
    au: {
      "elementary-low": "Years 1–2 (대략적 대응)",
      "elementary-high": "Years 3–6 (대략적 대응)",
      middle: "Years 7–9 (대략적 대응)",
      high: "Years 10–12 (대략적 대응)",
    },
    nz: {
      "elementary-low": "NZC Level 1 (참고)",
      "elementary-high": "NZC Level 2–3 (참고)",
      middle: "NZC Level 4–5 (참고)",
      high: "NZC Level 6–8 (참고)",
    },
  };
  return references[frameworkId][band] || `${gradeLabels[band]} (참고)`;
}

function standardBody(lesson: LessonInput, frameworkId: FrameworkId): SectionBody {
  const matches = lesson.standards.filter(
    (item) =>
      (item.frameworkId === frameworkId || item.frameworkId === "generic") &&
      (item.code.trim() || item.description.trim()),
  );
  return {
    kind: "standards",
    entries: matches.length
      ? matches.map((item) => ({
          code: item.code.trim() || null,
          description: item.description.trim(),
        }))
      : [{ code: null, description: "" }],
  };
}

function objectiveList(lesson: LessonInput, type?: keyof typeof typeLabel) {
  return lesson.objectives
    .filter((item) => item.text.trim() && (!type || item.type === type))
    .map((item) => (type ? item.text : `${typeLabel[item.type]} · ${item.text}`));
}

function activitiesTable(
  lesson: LessonInput,
  labels: Record<keyof typeof phaseLabel, string> = phaseLabel,
) {
  return table(
    ["단계", "활동", "시간", "형태", "자료"],
    lesson.activities
      .filter((activity) => activity.description.trim())
      .map((activity) => [
        labels[activity.phase],
        activity.description,
        activity.minutes ? `${activity.minutes}분` : "—",
        activity.grouping ? groupingLabel[activity.grouping] : "—",
        activity.materials || "—",
      ]),
  );
}

function assessmentTable(
  lesson: LessonInput,
  labels: Record<
    LessonInput["assessments"][number]["type"],
    string
  > = assessmentLabel,
) {
  return table(
    ["유형", "방법", "기준", "연계 목표"],
    lesson.assessments
      .filter((assessment) => assessment.method.trim())
      .map((assessment) => {
        const linked = lesson.objectives
          .filter((objective) =>
            assessment.linkedObjectiveIds.includes(objective.id),
          )
          .map((objective) => objective.text)
          .join(" / ");
        return [
          labels[assessment.type],
          assessment.method,
          assessment.criteria || "직접 작성",
          linked || "미지정",
        ];
      }),
  );
}

function standardMissing(lesson: LessonInput, id: FrameworkId) {
  return !lesson.standards.some(
    (item) =>
      (item.frameworkId === id || item.frameworkId === "generic") &&
      item.code.trim(),
  );
}

function buildDocument(
  lesson: LessonInput,
  frameworkId: FrameworkId,
): ConvertedDocument {
  const commonPurpose = purpose(lesson);
  const questions = lesson.basic.essentialQuestions.filter((question) =>
    question.trim(),
  );
  const missing: string[] = [];
  if (standardMissing(lesson, frameworkId)) missing.push("기준 코드 미입력");
  if (!questions.length) missing.push("탐구 질문 없음");

  const base = section(
    "overview",
    "단원 정보",
    "Unit overview",
    overview(lesson, frameworkId),
    "수업 기본 정보에서 옮김 · 학년 표기는 대략적 대응",
  );
  const standards = (headingKo: string, headingEn: string) =>
    section(
      "standards",
      headingKo,
      headingEn,
      standardBody(lesson, frameworkId),
      "이 교육과정 또는 공통으로 사용자가 직접 입력한 기준만 표시",
      standardMissing(lesson, frameworkId),
    );
  const activitySection = (
    headingKo: string,
    headingEn: string,
    labels: Record<keyof typeof phaseLabel, string> = phaseLabel,
  ) =>
    section(
      "activities",
      headingKo,
      headingEn,
      activitiesTable(lesson, labels),
      "입력한 활동을 단계별로 재배치",
    );
  const assessmentSection = (
    headingKo: string,
    headingEn: string,
    labels: Record<
      LessonInput["assessments"][number]["type"],
      string
    > = assessmentLabel,
  ) =>
    section(
      "assessment",
      headingKo,
      headingEn,
      assessmentTable(lesson, labels),
      "입력한 평가 유형·방법·기준을 재배치",
    );

  let titleKo = `${frameworkName(frameworkId)} 변환 초안`;
  let sections: ConvertedSection[] = [];

  if (frameworkId === "kr-2022") {
    titleKo = "교수·학습 지도안 (2022 개정 교육과정 변환 초안)";
    sections = [
      base,
      section(
        "purpose",
        "핵심 아이디어",
        "Key idea",
        text(commonPurpose.value),
        commonPurpose.note,
        commonPurpose.review,
      ),
      standards("성취기준", "Achievement standards"),
      section(
        "competencies",
        "교과 역량",
        "Subject competencies",
        list([
          ...objectiveList(lesson, "skill"),
          ...objectiveList(lesson, "attitude"),
        ]),
        "과정·기능 및 가치·태도 목표에서 기계적으로 옮김",
        true,
      ),
      section(
        "objectives",
        "학습 목표",
        "Learning objectives",
        list(objectiveList(lesson)),
        "입력한 목표를 3범주로 유지",
      ),
      section(
        "inquiry",
        "탐구 질문",
        "Inquiry questions",
        list(questions),
        "입력한 탐구 질문을 옮김",
      ),
      activitySection("교수·학습 활동", "Teaching and learning activities"),
      assessmentSection("과정중심평가 계획", "Process-based assessment"),
    ];
  } else if (frameworkId === "ib-pyp") {
    titleKo = "IB PYP Unit Planner (변환 초안)";
    const inquiries = questions.length
      ? questions.map((question) => `우리는 ${question.replace(/[?？]$/, "")}을/를 탐구한다.`)
      : objectiveList(lesson).slice(0, 3);
    if (!questions.length) missing.push("Lines of Inquiry 직접 검토 필요");
    missing.push("초학문적 주제 직접 선택", "핵심 개념 직접 선택");
    sections = [
      base,
      section(
        "theme",
        "초학문적 주제",
        "Transdisciplinary Theme",
        text(
          "직접 선택해 기입하세요: Who we are · Where we are in place and time · How we express ourselves · How the world works · How we organize ourselves · Sharing the planet",
        ),
        "해당 입력 없음 — 자동 선택하지 않음",
        true,
      ),
      section(
        "purpose",
        "중심 아이디어",
        "Central Idea",
        text(commonPurpose.value),
        commonPurpose.note,
        commonPurpose.review,
      ),
      section(
        "inquiry",
        "탐구 목록",
        "Lines of Inquiry",
        list(inquiries),
        questions.length
          ? "탐구 질문을 기계적으로 재프레이밍"
          : "입력한 목표에서 임시로 옮김",
        true,
      ),
      section(
        "concepts",
        "핵심 개념",
        "Key Concepts",
        text(
          "직접 선택해 기입하세요: Form · Function · Causation · Change · Connection · Perspective · Responsibility",
        ),
        "해당 입력 없음 — 자동 선택하지 않음",
        true,
      ),
      section(
        "competencies",
        "학습 접근 방법",
        "Approaches to Learning (ATL)",
        list(objectiveList(lesson, "skill")),
        "과정·기능 목표에서 옮김",
        true,
      ),
      activitySection("학습 경험", "Learning Engagements"),
      assessmentSection("평가", "Assessment", {
        diagnostic: "Pre-assessment",
        formative: "Formative",
        summative: "Summative",
      }),
      standards("관련 기준", "Learning Outcomes"),
    ];
  } else if (frameworkId === "ib-myp") {
    titleKo = "IB MYP Unit Planner (변환 초안)";
    missing.push("핵심·관련 개념 직접 선택", "글로벌 맥락 직접 선택");
    sections = [
      base,
      section(
        "purpose",
        "탐구 진술",
        "Statement of Inquiry",
        text(commonPurpose.value),
        commonPurpose.note,
        true,
      ),
      section(
        "inquiry",
        "탐구 질문",
        "Factual · Conceptual · Debatable",
        table(
          ["질문", "분류"],
          (questions.length ? questions : ["탐구 질문을 직접 입력하세요."]).map(
            (question) => [question, "직접 분류 — 자동 분류하지 않음"],
          ),
        ),
        "입력한 탐구 질문을 옮김",
        true,
      ),
      section(
        "concepts",
        "핵심·관련 개념",
        "Key & Related Concepts",
        text("과목 가이드를 확인해 핵심 개념과 관련 개념을 직접 선택하세요."),
        "해당 입력 없음 — 자동 선택하지 않음",
        true,
      ),
      section(
        "context",
        "글로벌 맥락",
        "Global Context",
        text(
          "직접 선택하세요: Identities and relationships · Orientation in space and time · Personal and cultural expression · Scientific and technical innovation · Globalization and sustainability · Fairness and development",
        ),
        "해당 입력 없음 — 자동 선택하지 않음",
        true,
      ),
      standards("목표와 평가 준거", "Objectives / Criteria A–D"),
      section(
        "competencies",
        "학습 접근 방법",
        "ATL Skills",
        list(objectiveList(lesson, "skill")),
        "과정·기능 목표에서 옮김",
        true,
      ),
      activitySection("학습 경험", "Learning Experiences"),
      assessmentSection("평가 과제", "Assessment Tasks"),
    ];
  } else if (frameworkId === "ib-dp") {
    titleKo = "IB DP Course Outline (변환 초안)";
    missing.push("과목별 Assessment Objectives 확인", "IA/EA 연계 검토");
    sections = [
      base,
      section(
        "purpose",
        "목표",
        "Aims",
        list([commonPurpose.value, ...objectiveList(lesson, "knowledge")]),
        `${commonPurpose.note} · 지식 목표를 함께 배치`,
        commonPurpose.review,
      ),
      standards("평가 목표", "Assessment Objectives"),
      activitySection("수업 구성", "Syllabus Components"),
      section(
        "assessment",
        "내부·외부 평가 연계",
        "Internal / External Assessment",
        assessmentTable(lesson, {
          diagnostic: "선행 이해 확인",
          formative: "형성 피드백",
          summative: "IA 후보 — 직접 검토",
        }),
        "평가를 기계적으로 재라벨링했으며 실제 IA/EA 배정이 아님",
        true,
      ),
    ];
  } else if (frameworkId === "us") {
    titleKo = "US Lesson Plan (CCSS/NGSS식 변환 초안)";
    sections = [
      base,
      standards("표준 정렬", "Standards Alignment"),
      section(
        "objectives",
        "학습 목표",
        "Learning Objectives (SWBAT)",
        list(
          objectiveList(lesson).map(
            (objective) => `학생은 ${objective} (Students will be able to…)`,
          ),
        ),
        "입력한 목표에 미국식 문형만 덧붙임",
        true,
      ),
      section(
        "inquiry",
        "핵심 질문",
        "Essential Questions",
        list(questions),
        "입력한 탐구 질문을 옮김",
      ),
      section(
        "materials",
        "자료",
        "Materials",
        list([
          ...new Set(
            lesson.activities
              .map((activity) => activity.materials.trim())
              .filter(Boolean),
          ),
        ]),
        "활동별 자료를 중복 제거해 모음",
      ),
      activitySection("수업 절차", "Procedure", {
        intro: "Hook",
        develop: "Guided & Independent Practice",
        close: "Closure",
      }),
      assessmentSection("평가 계획", "Assessment Plan"),
      section(
        "differentiation",
        "개별화",
        "Differentiation",
        text("이 항목은 입력 데이터가 없어 비워 둡니다. 직접 작성하세요."),
        "해당 입력 없음",
        true,
      ),
    ];
    missing.push("Differentiation 직접 작성");
  } else if (frameworkId === "ca-bc") {
    titleKo = "BC Curriculum Unit Plan (변환 초안)";
    sections = [
      base,
      section(
        "purpose",
        "빅 아이디어",
        "Big Ideas",
        text(commonPurpose.value),
        commonPurpose.note,
        commonPurpose.review,
      ),
      section(
        "objectives",
        "교육과정 역량",
        "Curricular Competencies",
        list(objectiveList(lesson, "skill")),
        "과정·기능 목표에서 옮김",
        true,
      ),
      section(
        "content",
        "내용",
        "Content",
        list(objectiveList(lesson, "knowledge")),
        "지식·이해 목표에서 옮김",
      ),
      section(
        "competencies",
        "핵심 역량",
        "Core Competencies",
        table(
          ["Communication", "Thinking", "Personal & Social"],
          [
            [
              objectiveList(lesson, "skill")[0] || "직접 검토",
              objectiveList(lesson, "skill")[1] || "직접 검토",
              objectiveList(lesson, "attitude")[0] || "직접 검토",
            ],
          ],
        ),
        "과정·기능 및 가치·태도 목표를 기계적으로 배치",
        true,
      ),
      standards("학습 기준 참조", "Learning Standards"),
      activitySection("활동", "Instructional Activities"),
      assessmentSection("평가", "Assessment"),
    ];
  } else if (frameworkId === "uk") {
    titleKo = "Scheme of Work — England NC (변환 초안)";
    sections = [
      base,
      standards("학습 프로그램 참조", "Programme of Study"),
      section(
        "objectives",
        "학습 목표",
        "Learning Objectives (WALT)",
        list(
          objectiveList(lesson).map(
            (objective) =>
              `WALT: ${objective.replace(/할 수 있다[.]?$/, "하기")}`,
          ),
        ),
        "입력한 목표에 WALT 문형을 기계적으로 적용",
        true,
      ),
      section(
        "assessment",
        "성공 기준",
        "Success Criteria (WILF)",
        list(
          lesson.assessments
            .map((assessment) => assessment.criteria)
            .filter(Boolean),
        ),
        "입력한 평가 기준을 원문 그대로 옮김",
        true,
      ),
      section(
        "inquiry",
        "핵심 질문",
        "Key Questions",
        list(questions),
        "입력한 탐구 질문을 옮김",
      ),
      activitySection("차시 구성", "Lesson Sequence"),
      assessmentSection("평가", "Assessment"),
    ];
  } else if (frameworkId === "au") {
    titleKo = "Australian Curriculum Unit Plan (변환 초안)";
    missing.push("Cross-curriculum Priorities 직접 선택");
    sections = [
      base,
      section(
        "learning-area",
        "학습 영역·스트랜드",
        "Learning Area / Strand",
        text(lesson.basic.subject),
        "입력한 교과명을 그대로 표시",
      ),
      standards("내용 기술", "Content Descriptions"),
      section(
        "purpose",
        "성취 수준 관련 서술",
        "Achievement Standard alignment",
        list([commonPurpose.value, ...objectiveList(lesson, "knowledge")]),
        "핵심 아이디어와 지식·이해 목표를 기계적으로 배치",
        true,
      ),
      section(
        "competencies",
        "일반 역량",
        "General Capabilities",
        list([
          ...objectiveList(lesson, "skill"),
          ...objectiveList(lesson, "attitude"),
        ]),
        "과정·기능 및 가치·태도 목표에서 옮김",
        true,
      ),
      section(
        "priorities",
        "범교육과정 우선순위",
        "Cross-curriculum Priorities",
        text(
          "직접 선택하세요: Aboriginal and Torres Strait Islander Histories and Cultures · Asia and Australia’s Engagement with Asia · Sustainability",
        ),
        "해당 입력 없음 — 자동 선택하지 않음",
        true,
      ),
      activitySection("수업 순서", "Teaching Sequence"),
      assessmentSection("평가", "Assessment"),
    ];
  } else {
    titleKo = "New Zealand Curriculum Unit Plan (변환 초안)";
    sections = [
      base,
      section(
        "learning-area",
        "학습 영역",
        "Learning Area",
        text(lesson.basic.subject),
        "입력한 교과명을 그대로 표시",
      ),
      standards("성취 목표", "Achievement Objectives"),
      section(
        "competencies",
        "핵심 역량",
        "Key Competencies",
        table(
          [
            "Thinking",
            "Using language, symbols & texts",
            "Managing self",
            "Relating to others",
            "Participating & contributing",
          ],
          [
            [
              objectiveList(lesson, "skill")[0] || "해당 없음",
              objectiveList(lesson, "skill")[1] || "해당 없음",
              objectiveList(lesson, "attitude")[0] || "해당 없음",
              objectiveList(lesson, "attitude")[1] || "해당 없음",
              objectiveList(lesson, "skill")[2] || "해당 없음",
            ],
          ],
        ),
        "과정·기능 및 가치·태도 목표를 기계적으로 배치",
        true,
      ),
      section(
        "values",
        "가치",
        "Values",
        list(objectiveList(lesson, "attitude")),
        "가치·태도 목표에서 옮김",
        true,
      ),
      activitySection("학습 활동", "Learning Activities"),
      assessmentSection("학습을 위한 평가", "Assessment for Learning"),
    ];
  }

  return { frameworkId, titleKo, sections, missingInputs: [...new Set(missing)] };
}

export function convert(
  lesson: LessonInput,
  frameworkIds: FrameworkId[],
): ConversionResult {
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    sourceHash: lessonHash(lesson),
    documents: frameworkIds.map((id) => buildDocument(lesson, id)),
  };
}

function bodyToMarkdown(body: SectionBody) {
  if (body.kind === "text") return body.text;
  if (body.kind === "list") {
    return body.items.map((item) => `- ${item}`).join("\n");
  }
  if (body.kind === "standards") {
    return body.entries
      .map((entry) => `- ${entry.code || CODE_MISSING} ${entry.description}`)
      .join("\n");
  }
  const head = `| ${body.columnsKo.join(" | ")} |`;
  const rule = `| ${body.columnsKo.map(() => "---").join(" | ")} |`;
  const rows = body.rows.map((row) => `| ${row.join(" | ")} |`).join("\n");
  return [head, rule, rows].join("\n");
}

export function toMarkdown(document: ConvertedDocument) {
  return [
    `# ${document.titleKo}`,
    "",
    `> ${DISCLAIMER_SHORT}`,
    "",
    ...document.sections.flatMap((item) => [
      `## ${item.headingKo}${item.headingEn ? ` (${item.headingEn})` : ""}`,
      "",
      bodyToMarkdown(item.body),
      "",
      item.sourceNote ? `_출처: ${item.sourceNote}_` : "",
      "",
    ]),
    document.missingInputs.length
      ? `## 이 형식을 완성하려면\n\n${document.missingInputs
          .map((item) => `- ${item}`)
          .join("\n")}`
      : "",
  ].join("\n");
}
