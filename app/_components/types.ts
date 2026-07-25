export type FrameworkId =
  | "ib-pyp"
  | "ib-myp"
  | "ib-dp"
  | "us"
  | "ca-bc"
  | "uk"
  | "au"
  | "nz"
  | "kr-2022";

export type LessonInput = {
  version: 1;
  basic: {
    title: string;
    subject: string;
    gradeBand: "elementary-low" | "elementary-high" | "middle" | "high";
    gradeDetail: string;
    durationLessons: number;
    minutesPerLesson: number;
    overview: string;
    bigIdea: string;
    essentialQuestions: string[];
  };
  objectives: Array<{
    id: string;
    text: string;
    type: "knowledge" | "skill" | "attitude";
  }>;
  standards: Array<{
    id: string;
    frameworkId: FrameworkId | "generic";
    code: string;
    description: string;
  }>;
  activities: Array<{
    id: string;
    phase: "intro" | "develop" | "close";
    description: string;
    minutes: number | null;
    grouping: "whole" | "group" | "pair" | "individual" | null;
    materials: string;
  }>;
  assessments: Array<{
    id: string;
    type: "diagnostic" | "formative" | "summative";
    method: string;
    criteria: string;
    linkedObjectiveIds: string[];
  }>;
  updatedAt: string;
};

export type SectionBody =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; columnsKo: string[]; rows: string[][] }
  | {
      kind: "standards";
      entries: Array<{ code: string | null; description: string }>;
    };

export type ConvertedSection = {
  key: string;
  headingKo: string;
  headingEn: string;
  body: SectionBody;
  sourceNote: string | null;
  needsReview: boolean;
};

export type ConvertedDocument = {
  frameworkId: FrameworkId;
  titleKo: string;
  sections: ConvertedSection[];
  missingInputs: string[];
};

export type ConversionResult = {
  version: 1;
  generatedAt: string;
  sourceHash: string;
  documents: ConvertedDocument[];
};

export type ViewMode = "tabs" | "compare";

export const emptyLesson = (): LessonInput => ({
  version: 1,
  basic: {
    title: "",
    subject: "",
    gradeBand: "elementary-high",
    gradeDetail: "",
    durationLessons: 1,
    minutesPerLesson: 40,
    overview: "",
    bigIdea: "",
    essentialQuestions: [""],
  },
  objectives: [{ id: cryptoId(), text: "", type: "knowledge" }],
  standards: [],
  activities: [
    {
      id: cryptoId(),
      phase: "intro",
      description: "",
      minutes: null,
      grouping: null,
      materials: "",
    },
  ],
  assessments: [
    {
      id: cryptoId(),
      type: "formative",
      method: "",
      criteria: "",
      linkedObjectiveIds: [],
    },
  ],
  updatedAt: new Date().toISOString(),
});

export function cryptoId() {
  if (
    typeof globalThis !== "undefined" &&
    "crypto" in globalThis &&
    typeof globalThis.crypto?.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
