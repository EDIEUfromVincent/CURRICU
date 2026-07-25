"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { CODE_MISSING, DISCLAIMER_FULL, DISCLAIMER_SHORT } from "./copy";
import { convert, toMarkdown } from "./convert";
import { FRAMEWORKS, frameworkName, gradeLabels } from "./frameworks";
import { SAMPLE_LESSON } from "./sample-data";
import {
  clearLessonStorage,
  lessonHash,
  restoreState,
  storeFrameworks,
  storeInput,
  storeResult,
  storeUi,
} from "./storage";
import {
  cryptoId,
  emptyLesson,
  type ConvertedDocument,
  type FrameworkId,
  type LessonInput,
  type SectionBody,
  type ViewMode,
} from "./types";

type Toast = { message: string; tone: "success" | "error" } | null;

const allNonIb = FRAMEWORKS.filter((item) => item.system !== "ib");
const ibFrameworks = FRAMEWORKS.filter((item) => item.system === "ib");

export default function LessonConverterApp() {
  const [lesson, setLesson] = useState<LessonInput>(() => emptyLesson());
  const [selected, setSelected] = useState<FrameworkId[]>(["kr-2022"]);
  const [result, setResult] = useState<ReturnType<typeof convert> | null>(null);
  const [activeTab, setActiveTab] = useState<FrameworkId>("kr-2022");
  const [viewMode, setViewMode] = useState<ViewMode>("tabs");
  const [compareIds, setCompareIds] = useState<FrameworkId[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const restored = restoreState();
      if (restored.input) setLesson(restored.input);
      if (restored.frameworks?.length) setSelected(restored.frameworks);
      if (restored.result) {
        setResult(restored.result);
        setActiveTab(
          restored.ui?.activeTab &&
            restored.result.documents.some(
              (document) => document.frameworkId === restored.ui?.activeTab,
            )
            ? restored.ui.activeTab
            : restored.result.documents[0]?.frameworkId || "kr-2022",
        );
        setCompareIds(
          restored.result.documents
            .slice(0, 3)
            .map((document) => document.frameworkId),
        );
      }
      if (restored.ui) {
        setDismissed(restored.ui.disclaimerDismissed);
        setViewMode(restored.ui.viewMode);
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        storeInput(lesson);
        storeFrameworks(selected);
        setSavedAt(new Date());
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [hydrated, lesson, selected]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      storeUi({ disclaimerDismissed: dismissed, viewMode, activeTab });
    } catch {
      queueMicrotask(() => setStorageError(true));
    }
  }, [hydrated, dismissed, viewMode, activeTab]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const validation = useMemo(() => validateLesson(lesson), [lesson]);
  const stale = Boolean(result && result.sourceHash !== lessonHash(lesson));
  const activeDocument =
    result?.documents.find((document) => document.frameworkId === activeTab) ||
    result?.documents[0] ||
    null;

  function mutate(recipe: (draft: LessonInput) => void) {
    setLesson((current) => {
      const draft = structuredClone(current);
      recipe(draft);
      draft.updatedAt = new Date().toISOString();
      return draft;
    });
  }

  function loadSample() {
    const hasContent =
      lesson.basic.title.trim() ||
      lesson.objectives.some((item) => item.text.trim()) ||
      lesson.activities.some((item) => item.description.trim());
    if (
      hasContent &&
      !window.confirm(
        "예시를 불러오면 지금 입력한 내용이 사라집니다. 계속할까요?",
      )
    ) {
      return;
    }
    setLesson(structuredClone({ ...SAMPLE_LESSON, updatedAt: new Date().toISOString() }));
    setSelected(["kr-2022", "ib-pyp", "us"]);
    setResult(null);
    setStatus("idle");
    setViewMode("tabs");
    setShowErrors(false);
    window.setTimeout(
      () => document.getElementById("lesson-title")?.focus(),
      0,
    );
  }

  function clearAll() {
    if (
      !window.confirm(
        "입력과 변환 결과를 모두 지웁니다. 이 작업은 되돌릴 수 없어요. 계속할까요?",
      )
    ) {
      return;
    }
    const next = emptyLesson();
    setLesson(next);
    setResult(null);
    setStatus("idle");
    setViewMode("tabs");
    setShowErrors(false);
    try {
      clearLessonStorage();
    } catch {
      setStorageError(true);
    }
  }

  function runConversion() {
    setShowErrors(true);
    if (validation.length || !selected.length) {
      document
        .getElementById(validation[0]?.field || "framework-picker")
        ?.focus();
      return;
    }
    setStatus("loading");
    window.setTimeout(() => {
      try {
        const next = convert(lesson, selected);
        setResult(next);
        setActiveTab(next.documents[0].frameworkId);
        setCompareIds(next.documents.slice(0, 3).map((item) => item.frameworkId));
        setStatus("idle");
        try {
          storeResult(next);
        } catch {
          setStorageError(true);
        }
        window.requestAnimationFrame(() => {
          resultHeadingRef.current?.focus();
          resultHeadingRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      } catch {
        setStatus("error");
      }
    }, 360);
  }

  async function copyText(text: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      setToast({ message: "클립보드에 복사했어요.", tone: "success" });
    } catch {
      setToast({
        message: "복사하지 못했어요. 텍스트를 직접 선택해 복사해 주세요.",
        tone: "error",
      });
    }
  }

  function printDocument(document: ConvertedDocument | null) {
    const reviewCount =
      viewMode === "compare"
        ? result?.documents
            .filter((item) => compareIds.includes(item.frameworkId))
            .flatMap((item) => item.sections)
            .filter((section) => section.needsReview).length || 0
        : document?.sections.filter((section) => section.needsReview).length || 0;
    if (
      reviewCount &&
      !window.confirm(
        `‘검토 필요’ 표시가 남아 있는 항목이 ${reviewCount}개 있어요. 그대로 인쇄할까요?`,
      )
    ) {
      return;
    }
    window.print();
  }

  function updateStandard(frameworkId: FrameworkId, code: string) {
    mutate((draft) => {
      const existing = draft.standards.find(
        (item) => item.frameworkId === frameworkId,
      );
      if (existing) {
        existing.code = code;
      } else if (code.trim()) {
        draft.standards.push({
          id: cryptoId(),
          frameworkId,
          code,
          description: "",
        });
      }
    });
  }

  if (!hydrated) {
    return (
      <main className="loading-shell" aria-busy="true">
        <div className="loading-mark" aria-hidden="true">
          ㄹ
        </div>
        <p>저장된 수업을 불러오고 있어요…</p>
      </main>
    );
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="수업 렌즈 처음으로">
            <span className="brand-mark" aria-hidden="true">
              ㄹ
            </span>
            <span>
              <strong>수업 렌즈</strong>
              <small>CURRICULUM LENS</small>
            </span>
          </a>
          <nav className="header-actions" aria-label="수업 도구">
            <button className="button ghost" type="button" onClick={loadSample}>
              <span aria-hidden="true">✦</span> 예시 불러오기
            </button>
            <button className="button ghost danger" type="button" onClick={clearAll}>
              모두 지우기
            </button>
          </nav>
        </div>
      </header>

      <div id="top" />
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="pulse-dot" /> 외부 전송 없이, 이 브라우저에서만
            </p>
            <h1 id="hero-title">
              내 수업을
              <br />
              <span>세계 교육과정의 언어로.</span>
            </h1>
            <p className="hero-description">
              수업을 한 번 입력하면 IB, 미국, 캐나다 BC, 영국, 호주,
              뉴질랜드, 한국 2022 개정 교육과정 문서 형식으로 바꿔
              보여드립니다.
            </p>
            <div className="hero-points" aria-label="서비스 특징">
              <span>9개 프레임워크</span>
              <span>표준 코드 무생성</span>
              <span>로컬 자동 저장</span>
            </div>
          </div>
          <div className="lens-card" aria-hidden="true">
            <div className="lens-card-top">
              <span>LESSON INPUT</span>
              <i />
            </div>
            <div className="lesson-mini">
              <b>{lesson.basic.title || "물질의 상태 변화"}</b>
              <small>{lesson.basic.subject || "과학"} · {lesson.basic.gradeDetail || "초등 5학년"}</small>
              <div className="mini-lines">
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="lens-arrow">↓</div>
            <div className="format-grid">
              {["IB PYP", "US", "BC", "UK", "AU", "NZ", "KR 2022"].map(
                (label) => (
                  <span key={label}>{label}</span>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      {!dismissed && (
        <aside className="disclaimer-strip" aria-label="중요 안내">
          <div>
            <span className="info-icon" aria-hidden="true">
              i
            </span>
            <p>
              <strong>참고용 변환 초안입니다.</strong> {DISCLAIMER_SHORT}
            </p>
            <button
              type="button"
              className="icon-button"
              onClick={() => setDismissed(true)}
              aria-label="안내 닫기"
            >
              ×
            </button>
          </div>
        </aside>
      )}

      <main className="page-shell">
        {storageError && (
          <div className="alert error" role="alert">
            이 브라우저에서는 자동 저장을 사용할 수 없어요(시크릿 모드이거나
            저장 공간이 부족할 수 있습니다). 입력 내용은 페이지를 닫으면
            사라집니다.
          </div>
        )}

        <section className="step-section" aria-labelledby="form-heading">
          <StepHeading
            number="01"
            title="수업 정보 입력"
            description="이미 준비한 수업의 내용만 담아 주세요. 새로운 교육 내용은 만들지 않습니다."
            aside={
              savedAt ? (
                <span className="saved-status">
                  <span aria-hidden="true">✓</span> 자동 저장됨 ·{" "}
                  {savedAt.toLocaleTimeString("ko-KR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null
            }
            headingId="form-heading"
          />

          <div className="form-stack">
            <FormGroup
              title="기본 정보"
              description="수업을 식별하는 핵심 정보예요."
              icon="01"
              open
            >
              <div className="form-grid">
                <Field
                  label="수업(단원)명"
                  required
                  error={
                    showErrors && !lesson.basic.title.trim()
                      ? "수업명을 입력해 주세요."
                      : undefined
                  }
                >
                  <input
                    id="lesson-title"
                    value={lesson.basic.title}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.title = event.target.value;
                      })
                    }
                    placeholder="예: 물질의 상태 변화"
                    aria-invalid={showErrors && !lesson.basic.title.trim()}
                  />
                </Field>
                <Field label="교과/과목" required>
                  <input
                    id="lesson-subject"
                    list="subject-options"
                    value={lesson.basic.subject}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.subject = event.target.value;
                      })
                    }
                    placeholder="예: 과학"
                  />
                  <datalist id="subject-options">
                    {["국어", "수학", "과학", "사회", "영어", "예술", "체육", "기타"].map(
                      (subject) => (
                        <option key={subject} value={subject} />
                      ),
                    )}
                  </datalist>
                </Field>
                <Field label="학년군" required>
                  <select
                    value={lesson.basic.gradeBand}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.gradeBand = event.target
                          .value as LessonInput["basic"]["gradeBand"];
                      })
                    }
                  >
                    {Object.entries(gradeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="세부 학년">
                  <input
                    value={lesson.basic.gradeDetail}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.gradeDetail = event.target.value;
                      })
                    }
                    placeholder="예: 초등 5학년, Year 7"
                  />
                </Field>
                <Field
                  label="차시 수"
                  required
                  error={
                    showErrors &&
                    (lesson.basic.durationLessons < 1 ||
                      lesson.basic.durationLessons > 50)
                      ? "차시는 1에서 50 사이 숫자로 입력해 주세요."
                      : undefined
                  }
                >
                  <div className="number-with-unit">
                    <input
                      id="lesson-duration"
                      type="number"
                      min={1}
                      max={50}
                      value={lesson.basic.durationLessons}
                      onChange={(event) =>
                        mutate((draft) => {
                          draft.basic.durationLessons = Number(event.target.value);
                        })
                      }
                    />
                    <span>차시</span>
                  </div>
                </Field>
                <Field label="차시당 시간">
                  <div className="number-with-unit">
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={lesson.basic.minutesPerLesson}
                      onChange={(event) =>
                        mutate((draft) => {
                          draft.basic.minutesPerLesson = Number(event.target.value);
                        })
                      }
                    />
                    <span>분</span>
                  </div>
                </Field>
                <Field label="수업 개요" span>
                  <textarea
                    value={lesson.basic.overview}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.overview = event.target.value;
                      })
                    }
                    placeholder="수업의 맥락과 핵심 경험을 2–3문장으로 적어 주세요."
                    rows={3}
                  />
                </Field>
                <Field
                  label="핵심 아이디어"
                  hint="수업 전체를 관통하는 한 문장입니다. IB의 Central Idea, BC의 Big Ideas에 해당합니다."
                  span
                >
                  <textarea
                    value={lesson.basic.bigIdea}
                    onChange={(event) =>
                      mutate((draft) => {
                        draft.basic.bigIdea = event.target.value;
                      })
                    }
                    placeholder="예: 물질은 에너지의 출입에 따라 상태가 변하지만 그 본질은 유지된다."
                    rows={2}
                  />
                </Field>
              </div>
            </FormGroup>

            <FormGroup
              title="학습 목표"
              description="지식·이해, 과정·기능, 가치·태도로 나누면 변환 품질이 좋아져요."
              icon="02"
              open
            >
              <RepeatList
                addLabel="+ 목표 추가"
                onAdd={() =>
                  mutate((draft) => {
                    draft.objectives.push({
                      id: cryptoId(),
                      text: "",
                      type: "knowledge",
                    });
                  })
                }
                error={
                  showErrors &&
                  !lesson.objectives.some((objective) => objective.text.trim())
                    ? "학습 목표를 1개 이상 입력해 주세요."
                    : undefined
                }
              >
                {lesson.objectives.map((objective, index) => (
                  <div className="repeat-row objective-row" key={objective.id}>
                    <span className="row-number">{index + 1}</span>
                    <label className="sr-only" htmlFor={`objective-type-${objective.id}`}>
                      목표 유형
                    </label>
                    <select
                      id={`objective-type-${objective.id}`}
                      value={objective.type}
                      onChange={(event) =>
                        mutate((draft) => {
                          draft.objectives[index].type = event.target
                            .value as LessonInput["objectives"][number]["type"];
                        })
                      }
                    >
                      <option value="knowledge">지식·이해</option>
                      <option value="skill">과정·기능</option>
                      <option value="attitude">가치·태도</option>
                    </select>
                    <label className="sr-only" htmlFor={`objective-${objective.id}`}>
                      학습 목표 {index + 1}
                    </label>
                    <input
                      id={`objective-${objective.id}`}
                      value={objective.text}
                      onChange={(event) =>
                        mutate((draft) => {
                          draft.objectives[index].text = event.target.value;
                        })
                      }
                      placeholder="학생이 수업 후 할 수 있는 일을 구체적으로 적어 주세요."
                    />
                    <DeleteButton
                      disabled={lesson.objectives.length === 1}
                      onClick={() =>
                        mutate((draft) => {
                          draft.objectives.splice(index, 1);
                        })
                      }
                    />
                  </div>
                ))}
              </RepeatList>
            </FormGroup>

            <FormGroup
              title="탐구 질문"
              description="학생의 생각을 여는 질문을 최대 5개까지 적을 수 있어요."
              icon="03"
            >
              <RepeatList
                addLabel="+ 질문 추가"
                addDisabled={lesson.basic.essentialQuestions.length >= 5}
                onAdd={() =>
                  mutate((draft) => {
                    draft.basic.essentialQuestions.push("");
                  })
                }
              >
                {lesson.basic.essentialQuestions.map((question, index) => (
                  <div className="repeat-row question-row" key={`question-${index}`}>
                    <span className="row-number">Q{index + 1}</span>
                    <label className="sr-only" htmlFor={`question-${index}`}>
                      탐구 질문 {index + 1}
                    </label>
                    <input
                      id={`question-${index}`}
                      value={question}
                      onChange={(event) =>
                        mutate((draft) => {
                          draft.basic.essentialQuestions[index] =
                            event.target.value;
                        })
                      }
                      placeholder="예: 얼음이 녹아도 같은 물질일까?"
                    />
                    <DeleteButton
                      disabled={lesson.basic.essentialQuestions.length === 1}
                      onClick={() =>
                        mutate((draft) => {
                          draft.basic.essentialQuestions.splice(index, 1);
                        })
                      }
                    />
                  </div>
                ))}
              </RepeatList>
            </FormGroup>

            <FormGroup
              title="성취기준·표준 코드 (선택)"
              description="코드는 직접 입력해 주세요. 이 앱은 코드를 자동으로 만들거나 추천하지 않습니다. 공식 문서에서 확인한 코드만 기입하세요."
              icon="04"
            >
              <RepeatList
                addLabel="+ 코드 추가"
                onAdd={() =>
                  mutate((draft) => {
                    draft.standards.push({
                      id: cryptoId(),
                      frameworkId: "generic",
                      code: "",
                      description: "",
                    });
                  })
                }
                empty={
                  lesson.standards.length === 0
                    ? "코드 없이도 변환할 수 있어요. 결과에는 ‘코드 미입력’으로 표시됩니다."
                    : undefined
                }
              >
                {lesson.standards.map((standard, index) => (
                  <div className="repeat-card standard-row" key={standard.id}>
                    <div className="compact-grid">
                      <Field label="적용 교육과정">
                        <select
                          value={standard.frameworkId}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.standards[index].frameworkId = event.target
                                .value as LessonInput["standards"][number]["frameworkId"];
                            })
                          }
                        >
                          <option value="generic">공통/미지정</option>
                          {FRAMEWORKS.map((framework) => (
                            <option key={framework.id} value={framework.id}>
                              {framework.nameKo}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="코드">
                        <input
                          value={standard.code}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.standards[index].code = event.target.value;
                            })
                          }
                          placeholder="예: [6과01-01] (실제 코드는 공식 문서에서 확인)"
                        />
                      </Field>
                      <Field label="기준 설명" span>
                        <input
                          value={standard.description}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.standards[index].description =
                                event.target.value;
                            })
                          }
                          placeholder="공식 문서의 기준 서술을 직접 옮겨 적어 주세요."
                        />
                      </Field>
                    </div>
                    <DeleteButton
                      onClick={() =>
                        mutate((draft) => {
                          draft.standards.splice(index, 1);
                        })
                      }
                    />
                  </div>
                ))}
              </RepeatList>
            </FormGroup>

            <FormGroup
              title="교수·학습 활동"
              description="도입·전개·정리 순으로 활동과 시간을 적어 주세요."
              icon="05"
              open
            >
              <RepeatList
                addLabel="+ 활동 추가"
                onAdd={() =>
                  mutate((draft) => {
                    draft.activities.push({
                      id: cryptoId(),
                      phase: "develop",
                      description: "",
                      minutes: null,
                      grouping: null,
                      materials: "",
                    });
                  })
                }
                error={
                  showErrors &&
                  !lesson.activities.some((activity) =>
                    activity.description.trim(),
                  )
                    ? "활동을 1개 이상 입력해 주세요."
                    : undefined
                }
              >
                {lesson.activities.map((activity, index) => (
                  <div className="repeat-card activity-row" key={activity.id}>
                    <div className="repeat-card-head">
                      <span className={`phase-pill ${activity.phase}`}>
                        {index + 1} ·{" "}
                        {activity.phase === "intro"
                          ? "도입"
                          : activity.phase === "develop"
                            ? "전개"
                            : "정리"}
                      </span>
                      <DeleteButton
                        disabled={lesson.activities.length === 1}
                        onClick={() =>
                          mutate((draft) => {
                            draft.activities.splice(index, 1);
                          })
                        }
                      />
                    </div>
                    <div className="activity-grid">
                      <Field label="단계">
                        <select
                          value={activity.phase}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.activities[index].phase = event.target
                                .value as LessonInput["activities"][number]["phase"];
                            })
                          }
                        >
                          <option value="intro">도입</option>
                          <option value="develop">전개</option>
                          <option value="close">정리</option>
                        </select>
                      </Field>
                      <Field label="수업 형태">
                        <select
                          value={activity.grouping || ""}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.activities[index].grouping =
                                (event.target.value ||
                                  null) as LessonInput["activities"][number]["grouping"];
                            })
                          }
                        >
                          <option value="">선택 안 함</option>
                          <option value="whole">전체</option>
                          <option value="group">모둠</option>
                          <option value="pair">짝</option>
                          <option value="individual">개별</option>
                        </select>
                      </Field>
                      <Field label="시간">
                        <div className="number-with-unit">
                          <input
                            type="number"
                            min={1}
                            value={activity.minutes ?? ""}
                            onChange={(event) =>
                              mutate((draft) => {
                                draft.activities[index].minutes =
                                  event.target.value === ""
                                    ? null
                                    : Number(event.target.value);
                              })
                            }
                          />
                          <span>분</span>
                        </div>
                      </Field>
                      <Field label="활동 내용" span>
                        <textarea
                          value={activity.description}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.activities[index].description =
                                event.target.value;
                            })
                          }
                          placeholder="학생과 교사가 무엇을 하는지 구체적으로 적어 주세요."
                          rows={2}
                        />
                      </Field>
                      <Field label="자료·준비물" span>
                        <input
                          value={activity.materials}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.activities[index].materials =
                                event.target.value;
                            })
                          }
                          placeholder="예: 온도계, 실험 기록지"
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </RepeatList>
            </FormGroup>

            <FormGroup
              title="평가 계획"
              description="진단·형성·총괄평가와 목표의 연결을 확인해 주세요."
              icon="06"
              open
            >
              <RepeatList
                addLabel="+ 평가 추가"
                onAdd={() =>
                  mutate((draft) => {
                    draft.assessments.push({
                      id: cryptoId(),
                      type: "formative",
                      method: "",
                      criteria: "",
                      linkedObjectiveIds: [],
                    });
                  })
                }
                error={
                  showErrors &&
                  !lesson.assessments.some((assessment) =>
                    assessment.method.trim(),
                  )
                    ? "평가를 1개 이상 입력해 주세요."
                    : undefined
                }
              >
                {lesson.assessments.map((assessment, index) => (
                  <div className="repeat-card assessment-row" key={assessment.id}>
                    <div className="repeat-card-head">
                      <span className="phase-pill assessment">
                        평가 {index + 1}
                      </span>
                      <DeleteButton
                        disabled={lesson.assessments.length === 1}
                        onClick={() =>
                          mutate((draft) => {
                            draft.assessments.splice(index, 1);
                          })
                        }
                      />
                    </div>
                    <div className="compact-grid">
                      <Field label="평가 유형">
                        <select
                          value={assessment.type}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.assessments[index].type = event.target
                                .value as LessonInput["assessments"][number]["type"];
                            })
                          }
                        >
                          <option value="diagnostic">진단평가</option>
                          <option value="formative">형성평가</option>
                          <option value="summative">총괄평가</option>
                        </select>
                      </Field>
                      <Field label="평가 방법">
                        <input
                          value={assessment.method}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.assessments[index].method =
                                event.target.value;
                            })
                          }
                          placeholder="예: 관찰 체크리스트"
                        />
                      </Field>
                      <Field label="평가 기준" span>
                        <textarea
                          value={assessment.criteria}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.assessments[index].criteria =
                                event.target.value;
                            })
                          }
                          placeholder="관찰하거나 판단할 기준을 적어 주세요."
                          rows={2}
                        />
                      </Field>
                      <Field
                        label="연계 학습 목표"
                        hint="Mac은 ⌘, Windows는 Ctrl을 누른 채 여러 개를 선택할 수 있어요."
                        span
                      >
                        <select
                          multiple
                          value={assessment.linkedObjectiveIds}
                          onChange={(event) =>
                            mutate((draft) => {
                              draft.assessments[index].linkedObjectiveIds =
                                Array.from(event.target.selectedOptions).map(
                                  (option) => option.value,
                                );
                            })
                          }
                          className="multi-select"
                        >
                          {lesson.objectives
                            .filter((objective) => objective.text.trim())
                            .map((objective) => (
                              <option key={objective.id} value={objective.id}>
                                {objective.text}
                              </option>
                            ))}
                        </select>
                      </Field>
                    </div>
                  </div>
                ))}
              </RepeatList>
            </FormGroup>
          </div>
        </section>

        <section className="step-section" aria-labelledby="framework-heading">
          <StepHeading
            number="02"
            title="변환할 교육과정 선택"
            description="여러 개를 골라 한 번에 변환할 수 있어요."
            aside={<span className="selection-count">{selected.length}개 선택</span>}
            headingId="framework-heading"
          />

          <div
            id="framework-picker"
            className="framework-grid"
            tabIndex={selected.length ? undefined : -1}
          >
            <article
              className={`framework-card ib-card ${
                ibFrameworks.some((item) => selected.includes(item.id))
                  ? "selected"
                  : ""
              }`}
            >
              <div className="framework-top">
                <span className="framework-monogram violet">IB</span>
                <div>
                  <h3>IB</h3>
                  <p>International Baccalaureate</p>
                </div>
              </div>
              <p className="framework-description">
                국제 바칼로레아. PYP·MYP·DP 중 프로그램을 선택하세요.
              </p>
              <div className="ib-options">
                {ibFrameworks.map((framework) => (
                  <label key={framework.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(framework.id)}
                      onChange={() =>
                        setSelected((current) =>
                          current.includes(framework.id)
                            ? current.filter((id) => id !== framework.id)
                            : [...current, framework.id],
                        )
                      }
                    />
                    <span>
                      <b>{framework.short}</b>
                      <small>{framework.nameEn.replace(" Programme", "")}</small>
                    </span>
                  </label>
                ))}
              </div>
            </article>

            {allNonIb.map((framework) => {
              const checked = selected.includes(framework.id);
              return (
                <label
                  className={`framework-card ${checked ? "selected" : ""}`}
                  key={framework.id}
                >
                  <input
                    className="card-check"
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelected((current) =>
                        checked
                          ? current.filter((id) => id !== framework.id)
                          : [...current, framework.id],
                      )
                    }
                  />
                  <span className="check-visual" aria-hidden="true">
                    ✓
                  </span>
                  <div className="framework-top">
                    <span className={`framework-monogram ${framework.accent}`}>
                      {framework.short}
                    </span>
                    <div>
                      <h3>{framework.nameKo}</h3>
                      <p>{framework.nameEn}</p>
                    </div>
                  </div>
                  <span className="framework-description">
                    {framework.descriptionKo}
                  </span>
                </label>
              );
            })}
          </div>
          {showErrors && !selected.length && (
            <p className="field-error" role="alert">
              교육과정을 1개 이상 선택해 주세요.
            </p>
          )}
        </section>

        <section className="convert-panel" aria-label="변환 실행">
          <div>
            <p className="eyebrow dark">READY TO CONVERT</p>
            <h2>
              {selected.length
                ? `${selected.length}개 형식의 초안을 만들 준비가 됐어요.`
                : "변환할 교육과정을 선택해 주세요."}
            </h2>
            <p>
              외부 AI나 서버를 사용하지 않고, 입력한 내용을 템플릿과
              휴리스틱으로 재배치합니다.
            </p>
          </div>
          <button
            className="button primary large"
            type="button"
            onClick={runConversion}
            disabled={status === "loading"}
          >
            {status === "loading"
              ? "변환 중…"
              : stale
                ? "다시 변환하기"
                : "변환하기"}
            <span aria-hidden="true">→</span>
          </button>
        </section>

        <section className="step-section results-section" aria-labelledby="results-heading">
          <StepHeading
            number="03"
            title="변환 결과"
            description="탭으로 각 문서를 확인하거나 공통 개념 축으로 나란히 비교하세요."
            headingId="results-heading"
            headingRef={resultHeadingRef}
          />

          {stale && (
            <div className="alert warning" role="status">
              <strong>입력이 변경되었습니다.</strong> 아래 결과는 이전 입력
              기준이에요. ‘다시 변환하기’를 눌러 갱신하세요.
              <button className="text-button" type="button" onClick={runConversion}>
                다시 변환하기
              </button>
            </div>
          )}

          {status === "loading" ? (
            <div className="result-empty" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              <h3>수업을 변환하고 있어요…</h3>
              <p>모든 처리는 이 브라우저 안에서만 이루어집니다.</p>
            </div>
          ) : status === "error" ? (
            <div className="result-empty error-state" role="alert">
              <span className="empty-icon" aria-hidden="true">
                !
              </span>
              <h3>변환 중 문제가 발생했어요</h3>
              <p>
                입력 내용을 처리하지 못했습니다. 입력을 확인한 뒤 다시 시도해
                주세요. 문제가 계속되면 ‘모두 지우기’ 후 다시 입력해 주세요.
              </p>
              <button className="button secondary" type="button" onClick={runConversion}>
                다시 시도
              </button>
            </div>
          ) : !result ? (
            <div className="result-empty">
              <span className="empty-icon" aria-hidden="true">
                ↗
              </span>
              <h3>아직 변환한 결과가 없어요</h3>
              <p>
                위에서 수업을 입력하고 교육과정을 선택한 뒤 ‘변환하기’를 눌러
                주세요. 어떻게 동작하는지 궁금하다면 예시를 먼저 불러와 보세요.
              </p>
              <button className="button secondary" type="button" onClick={loadSample}>
                예시 불러오기
              </button>
            </div>
          ) : (
            <div className={`results-workspace mode-${viewMode}`}>
              <div className="results-toolbar no-print">
                <div className="segment-control" aria-label="결과 보기 방식">
                  <button
                    type="button"
                    className={viewMode === "tabs" ? "active" : ""}
                    onClick={() => setViewMode("tabs")}
                  >
                    탭 보기
                  </button>
                  <button
                    type="button"
                    className={viewMode === "compare" ? "active" : ""}
                    onClick={() => setViewMode("compare")}
                  >
                    비교 보기
                  </button>
                </div>
                <div className="document-actions">
                  <button
                    className="button ghost"
                    type="button"
                    onClick={() =>
                      copyText(
                        viewMode === "tabs" && activeDocument
                          ? toMarkdown(activeDocument)
                          : comparisonMarkdown(
                              result.documents.filter((document) =>
                                compareIds.includes(document.frameworkId),
                              ),
                            ),
                      )
                    }
                  >
                    복사
                  </button>
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => printDocument(activeDocument)}
                  >
                    인쇄
                  </button>
                </div>
              </div>

              {viewMode === "tabs" ? (
                <ResultTabs
                  documents={result.documents}
                  activeTab={activeTab}
                  onTab={setActiveTab}
                  onStandardChange={updateStandard}
                  generatedAt={result.generatedAt}
                />
              ) : (
                <CompareView
                  documents={result.documents}
                  selectedIds={compareIds}
                  onChange={setCompareIds}
                  generatedAt={result.generatedAt}
                />
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <div className="footer-brand">
            <span className="brand-mark" aria-hidden="true">
              ㄹ
            </span>
            <div>
              <strong>수업 렌즈</strong>
              <p>교사의 판단을 돕는 형식 변환 도구</p>
            </div>
          </div>
          <details>
            <summary>신뢰성·면책 전문 보기</summary>
            <p>{DISCLAIMER_FULL}</p>
          </details>
        </div>
        <p className="footer-note">
          입력한 수업 정보는 서버로 전송되지 않고 현재 브라우저에만 저장됩니다.
        </p>
      </footer>

      {toast && (
        <div className={`toast ${toast.tone}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </>
  );
}

function StepHeading({
  number,
  title,
  description,
  aside,
  headingId,
  headingRef,
}: {
  number: string;
  title: string;
  description: string;
  aside?: ReactNode;
  headingId: string;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="step-heading">
      <span className="step-number">{number}</span>
      <div>
        <h2 id={headingId} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          {title}
        </h2>
        <p>{description}</p>
      </div>
      {aside && <div className="step-aside">{aside}</div>}
    </div>
  );
}

function FormGroup({
  title,
  description,
  icon,
  open = false,
  children,
}: {
  title: string;
  description: string;
  icon: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="form-group" open={open}>
      <summary>
        <span className="form-group-icon">{icon}</span>
        <span>
          <b>{title}</b>
          <small>{description}</small>
        </span>
        <i aria-hidden="true">⌄</i>
      </summary>
      <div className="form-group-content">{children}</div>
    </details>
  );
}

function Field({
  label,
  hint,
  required,
  span,
  error,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  span?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className={`field ${span ? "span-2" : ""}`}>
      <span className="field-label">
        {label} {required && <em>필수</em>}
      </span>
      {hint && <small className="field-hint">{hint}</small>}
      {children}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

function RepeatList({
  addLabel,
  addDisabled,
  onAdd,
  error,
  empty,
  children,
}: {
  addLabel: string;
  addDisabled?: boolean;
  onAdd: () => void;
  error?: string;
  empty?: string;
  children: ReactNode;
}) {
  return (
    <div className="repeat-list">
      {children}
      {empty && <p className="empty-note">{empty}</p>}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="add-button"
        type="button"
        onClick={onAdd}
        disabled={addDisabled}
      >
        {addLabel}
      </button>
    </div>
  );
}

function DeleteButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="delete-button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="이 항목 삭제"
    >
      ×
    </button>
  );
}

function ResultTabs({
  documents,
  activeTab,
  onTab,
  onStandardChange,
  generatedAt,
}: {
  documents: ConvertedDocument[];
  activeTab: FrameworkId;
  onTab: (id: FrameworkId) => void;
  onStandardChange: (id: FrameworkId, code: string) => void;
  generatedAt: string;
}) {
  const activeDocument =
    documents.find((item) => item.frameworkId === activeTab) || documents[0];

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? documents.length - 1
          : event.key === "ArrowRight"
            ? (index + 1) % documents.length
            : (index - 1 + documents.length) % documents.length;
    const next = documents[nextIndex].frameworkId;
    onTab(next);
    window.document
      .getElementById(`result-tab-${next}`)
      ?.focus();
  }

  return (
    <div className="tabs-layout">
      <div className="tab-list no-print" role="tablist" aria-label="교육과정 결과">
        {documents.map((item, index) => (
          <button
            id={`result-tab-${item.frameworkId}`}
            role="tab"
            aria-selected={item.frameworkId === activeDocument.frameworkId}
            aria-controls={`result-panel-${item.frameworkId}`}
            tabIndex={item.frameworkId === activeDocument.frameworkId ? 0 : -1}
            type="button"
            key={item.frameworkId}
            onClick={() => onTab(item.frameworkId)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
          >
            <span>{FRAMEWORKS.find((meta) => meta.id === item.frameworkId)?.short}</span>
            {frameworkName(item.frameworkId)}
          </button>
        ))}
      </div>
      <ConvertedDocumentView
        document={activeDocument}
        onStandardChange={onStandardChange}
        generatedAt={generatedAt}
      />
    </div>
  );
}

function ConvertedDocumentView({
  document,
  onStandardChange,
  generatedAt,
}: {
  document: ConvertedDocument;
  onStandardChange: (id: FrameworkId, code: string) => void;
  generatedAt: string;
}) {
  return (
    <article
      className="converted-document printable-area"
      role="tabpanel"
      id={`result-panel-${document.frameworkId}`}
      aria-labelledby={`result-tab-${document.frameworkId}`}
    >
      <div className="print-disclaimer">{DISCLAIMER_SHORT}</div>
      <div className="document-header">
        <div>
          <span className="document-kicker">
            {frameworkName(document.frameworkId)} · REFERENCE DRAFT
          </span>
          <h3>{document.titleKo}</h3>
        </div>
        <span className="draft-chip">변환 초안</span>
      </div>
      <div className="document-disclaimer">
        <span aria-hidden="true">!</span>
        <p>{DISCLAIMER_SHORT}</p>
      </div>
      <div className="document-sections">
        {document.sections.map((item, index) => (
          <section className="document-section" key={item.key}>
            <div className="section-heading">
              <span className="section-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h4>{item.headingKo}</h4>
                {item.headingEn && <p>{item.headingEn}</p>}
              </div>
              <div className="section-badges">
                {item.needsReview && (
                  <span
                    className="review-badge"
                    title="기계적으로 옮긴 초안입니다. 내용을 확인하고 직접 다듬어 주세요."
                  >
                    검토 필요
                  </span>
                )}
                {item.sourceNote && (
                  <span
                    className="source-badge"
                    title={`출처: ${item.sourceNote}`}
                    aria-label={`출처: ${item.sourceNote}`}
                  >
                    i
                  </span>
                )}
              </div>
            </div>
            <SectionBodyView
              body={item.body}
              frameworkId={document.frameworkId}
              onStandardChange={onStandardChange}
            />
          </section>
        ))}
      </div>
      {document.missingInputs.length > 0 && (
        <aside className="missing-box">
          <h4>이 형식을 완성하려면 다음이 더 필요해요</h4>
          <ul>
            {document.missingInputs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </aside>
      )}
      <div className="print-footer">
        <p>{DISCLAIMER_FULL}</p>
        <p>생성 일시: {new Date(generatedAt).toLocaleString("ko-KR")}</p>
      </div>
    </article>
  );
}

function SectionBodyView({
  body,
  frameworkId,
  onStandardChange,
}: {
  body: SectionBody;
  frameworkId: FrameworkId;
  onStandardChange: (id: FrameworkId, code: string) => void;
}) {
  if (body.kind === "text") return <p className="section-text">{body.text}</p>;
  if (body.kind === "list") {
    return (
      <ul className="section-list">
        {body.items.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>
    );
  }
  if (body.kind === "standards") {
    return (
      <div className="standards-list">
        {body.entries.map((entry, index) => (
          <div className="standard-entry" key={`${entry.code}-${index}`}>
            <label>
              <span>
                {entry.code ? "사용자 입력 코드" : "코드 미입력"}
                <small className="no-print">결과에서 입력하면 원본 폼에 반영됩니다.</small>
              </span>
              <input
                defaultValue={entry.code || ""}
                placeholder={CODE_MISSING}
                onBlur={(event) =>
                  onStandardChange(frameworkId, event.target.value)
                }
                aria-label={`${frameworkName(frameworkId)} 기준 코드`}
              />
            </label>
            {entry.description && <p>{entry.description}</p>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {body.columnsKo.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={`${cell}-${cellIndex}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const concepts = [
  { key: "purpose", label: "수업의 지향·핵심 아이디어" },
  { key: "standards", label: "기준·성취기준" },
  { key: "objectives", label: "학습 목표" },
  { key: "inquiry", label: "탐구 질문" },
  { key: "competencies", label: "역량" },
  { key: "activities", label: "교수·학습 활동" },
  { key: "assessment", label: "평가" },
] as const;

const absentByFramework: Partial<Record<FrameworkId, string[]>> = {
  "ib-dp": ["inquiry"],
  "ca-bc": ["inquiry"],
  uk: ["competencies"],
  nz: ["inquiry"],
};

function findConceptSection(document: ConvertedDocument, key: string) {
  if (key === "purpose") {
    return document.sections.find((item) =>
      ["purpose", "learning-area"].includes(item.key),
    );
  }
  if (key === "objectives") {
    return document.sections.find((item) =>
      ["objectives", "content"].includes(item.key),
    );
  }
  return document.sections.find((item) => item.key === key);
}

function CompareView({
  documents,
  selectedIds,
  onChange,
  generatedAt,
}: {
  documents: ConvertedDocument[];
  selectedIds: FrameworkId[];
  onChange: (ids: FrameworkId[]) => void;
  generatedAt: string;
}) {
  const selectedDocuments = documents.filter((document) =>
    selectedIds.includes(document.frameworkId),
  );

  function toggle(id: FrameworkId) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else if (selectedIds.length < 3) {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div className="compare-view printable-area">
      <div className="print-disclaimer">{DISCLAIMER_SHORT}</div>
      <fieldset className="compare-picker no-print">
        <legend>비교할 문서를 2~3개 선택하세요.</legend>
        <div>
          {documents.map((document) => (
            <label key={document.frameworkId}>
              <input
                type="checkbox"
                checked={selectedIds.includes(document.frameworkId)}
                disabled={
                  !selectedIds.includes(document.frameworkId) &&
                  selectedIds.length >= 3
                }
                onChange={() => toggle(document.frameworkId)}
              />
              {frameworkName(document.frameworkId)}
            </label>
          ))}
        </div>
      </fieldset>
      {selectedDocuments.length < 2 ? (
        <div className="compare-empty" role="status">
          비교할 문서를 2~3개 선택하세요.
        </div>
      ) : (
        <>
          <div className="compare-table-wrap desktop-compare">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">공통 개념 축</th>
                  {selectedDocuments.map((document) => (
                    <th scope="col" key={document.frameworkId}>
                      <span>
                        {FRAMEWORKS.find(
                          (meta) => meta.id === document.frameworkId,
                        )?.short}
                      </span>
                      {frameworkName(document.frameworkId)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {concepts.map((concept) => (
                  <tr key={concept.key}>
                    <th scope="row">{concept.label}</th>
                    {selectedDocuments.map((document) => (
                      <CompareCell
                        key={document.frameworkId}
                        document={document}
                        conceptKey={concept.key}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-compare">
            {concepts.map((concept, index) => (
              <details key={concept.key} open={index === 0}>
                <summary>{concept.label}</summary>
                <div>
                  {selectedDocuments.map((document) => (
                    <article key={document.frameworkId}>
                      <h4>{frameworkName(document.frameworkId)}</h4>
                      <CompareCellContent
                        document={document}
                        conceptKey={concept.key}
                      />
                    </article>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </>
      )}
      <div className="print-footer">
        <p>{DISCLAIMER_FULL}</p>
        <p>생성 일시: {new Date(generatedAt).toLocaleString("ko-KR")}</p>
      </div>
    </div>
  );
}

function CompareCell({
  document,
  conceptKey,
}: {
  document: ConvertedDocument;
  conceptKey: string;
}) {
  return (
    <td>
      <CompareCellContent document={document} conceptKey={conceptKey} />
    </td>
  );
}

function CompareCellContent({
  document,
  conceptKey,
}: {
  document: ConvertedDocument;
  conceptKey: string;
}) {
  const absent = absentByFramework[document.frameworkId]?.includes(conceptKey);
  const section = findConceptSection(document, conceptKey);
  if (absent || !section) {
    return <p className="absent-cell">이 체계에는 대응 항목이 없습니다.</p>;
  }
  return (
    <details className="compare-cell-detail">
      <summary>
        <b>
          {section.headingKo}
          {section.headingEn && <small>{section.headingEn}</small>}
        </b>
        <span>{summarizeBody(section.body)}</span>
      </summary>
      <div className="compare-full">
        <SectionBodyView
          body={section.body}
          frameworkId={document.frameworkId}
          onStandardChange={() => undefined}
        />
      </div>
    </details>
  );
}

function summarizeBody(body: SectionBody) {
  if (body.kind === "text") return body.text;
  if (body.kind === "list") {
    return `${body.items[0] || "입력 없음"}${
      body.items.length > 1 ? ` 외 ${body.items.length - 1}건` : ""
    }`;
  }
  if (body.kind === "standards") {
    return body.entries[0]?.code || CODE_MISSING;
  }
  return body.rows[0]?.filter(Boolean).join(" · ") || "입력 없음";
}

function comparisonMarkdown(documents: ConvertedDocument[]) {
  if (documents.length < 2) return "비교할 문서를 2개 이상 선택해 주세요.";
  const header = `| 공통 개념 | ${documents
    .map((document) => frameworkName(document.frameworkId))
    .join(" | ")} |`;
  const rule = `| --- | ${documents.map(() => "---").join(" | ")} |`;
  const rows = concepts.map(
    (concept) =>
      `| ${concept.label} | ${documents
        .map((document) => {
          const absent = absentByFramework[document.frameworkId]?.includes(
            concept.key,
          );
          const section = findConceptSection(document, concept.key);
          return absent || !section
            ? "해당 없음"
            : `${section.headingKo}: ${summarizeBody(section.body)}`;
        })
        .join(" | ")} |`,
  );
  return [
    "# 교육과정 형식 비교",
    "",
    `> ${DISCLAIMER_SHORT}`,
    "",
    header,
    rule,
    ...rows,
  ].join("\n");
}

function validateLesson(lesson: LessonInput) {
  const errors: Array<{ field: string; message: string }> = [];
  if (!lesson.basic.title.trim()) {
    errors.push({ field: "lesson-title", message: "수업명을 입력해 주세요." });
  }
  if (!lesson.basic.subject.trim()) {
    errors.push({ field: "lesson-subject", message: "교과를 입력해 주세요." });
  }
  if (
    lesson.basic.durationLessons < 1 ||
    lesson.basic.durationLessons > 50
  ) {
    errors.push({
      field: "lesson-duration",
      message: "차시는 1에서 50 사이 숫자로 입력해 주세요.",
    });
  }
  if (!lesson.objectives.some((objective) => objective.text.trim())) {
    errors.push({ field: "form-heading", message: "학습 목표가 필요합니다." });
  }
  if (!lesson.activities.some((activity) => activity.description.trim())) {
    errors.push({ field: "form-heading", message: "활동이 필요합니다." });
  }
  if (!lesson.assessments.some((assessment) => assessment.method.trim())) {
    errors.push({ field: "form-heading", message: "평가가 필요합니다." });
  }
  return errors;
}
