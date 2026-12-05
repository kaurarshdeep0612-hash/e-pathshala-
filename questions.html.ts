vmport React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  RotateCcw,
} from 'lucide-react';
import { QUESTION_PAPERS, SUBJECTIVE_QUESTIONS } from '../data/questionPapers';
import { PaperAttempt, QuestionPaper, SubjectiveStatus, UserProgressState } from '../types';
import { formatDuration } from '../utils/storage';

interface QuestionPapersSectionProps {
  progress: UserProgressState;
  activePaperId: string | null;
  onSelectPaper: (paperId: string | null) => void;
  onSubmitAttempt: (attempt: PaperAttempt) => void;
  onRateSubjective: (questionId: string, status: SubjectiveStatus) => void;
}

const OPTION_LETTERS = ['क', 'ख', 'ग', 'घ'] as const;

export const QuestionPapersSection: React.FC<QuestionPapersSectionProps> = ({
  progress,
  activePaperId,
  onSelectPaper,
  onSubmitAttempt,
  onRateSubjective,
}) => {
  const [subMode, setSubMode] = useState<'mcq' | 'subjective'>('mcq');
  const [examMode, setExamMode] = useState<'practice' | 'exam'>('practice');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<PaperAttempt | null>(null);

  // Subjective state
  const [revealedSubjective, setRevealedSubjective] = useState<Record<string, boolean>>({});
  const [subjectiveDrafts, setSubjectiveDrafts] = useState<Record<string, string>>({});

  const activePaper: QuestionPaper | null = useMemo(
    () => QUESTION_PAPERS.find((p) => p.id === activePaperId) ?? null,
    [activePaperId]
  );

  const startSession = (paper: QuestionPaper, mode: 'practice' | 'exam') => {
    setExamMode(mode);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedReview({});
    setSecondsLeft(paper.durationMinutes * 60);
    setElapsedSeconds(0);
    setIsPaused(false);
    setSubmittedAttempt(null);
    onSelectPaper(paper.id);
  };

  // Initialize timer if activePaperId was opened externally (e.g. from Overview CTA)
  useEffect(() => {
    if (activePaper && secondsLeft === 0 && elapsedSeconds === 0 && !submittedAttempt) {
      setSecondsLeft(activePaper.durationMinutes * 60);
      setCurrentIdx(0);
      setAnswers({});
      setMarkedReview({});
    }
  }, [activePaper, elapsedSeconds, secondsLeft, submittedAttempt]);

  const handleFinishPaper = () => {
    if (!activePaper || submittedAttempt) return;
    let score = 0;
    for (const q of activePaper.questions) {
      if (answers[q.id] === q.correctIndex) {
        score += 1;
      }
    }
    const total = activePaper.questions.length;
    const percentage = Math.round((score / total) * 100);
    const attempt: PaperAttempt = {
      id: `att-${Date.now()}`,
      paperId: activePaper.id,
      paperTitle: activePaper.title,
      category: activePaper.category,
      dateISO: new Date().toISOString(),
      score,
      totalQuestions: total,
      percentage,
      timeSpentSeconds: Math.max(1, elapsedSeconds),
      answers,
      mode: examMode,
    };
    setSubmittedAttempt(attempt);
    onSubmitAttempt(attempt);
  };

  useEffect(() => {
    if (!activePaper || submittedAttempt || isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePaper, isPaused, submittedAttempt]);

  useEffect(() => {
    if (activePaper && !submittedAttempt && secondsLeft === 0 && elapsedSeconds > 0) {
      handleFinishPaper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  // 1. Active Results & Solution Review
  if (activePaper && submittedAttempt) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs text-slate-500">
              परिणाम एवं उत्तर विश्लेषण · {activePaper.classLevel} · {activePaper.category}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {activePaper.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startSession(activePaper, examMode)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>पुनः अभ्यास करें</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedAttempt(null);
                onSelectPaper(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg min-h-[40px]"
            >
              <span>सभी प्रश्न-पत्र देखें</span>
            </button>
          </div>
        </div>

        {/* Score Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">प्राप्तांक</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-1">
              {submittedAttempt.score} / {submittedAttempt.totalQuestions}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">सटीकता प्रतिशत</p>
            <p className="font-mono-tabular text-3xl font-bold text-indigo-800 mt-1">
              {submittedAttempt.percentage}%
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">लिया गया समय</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-1">
              {formatDuration(submittedAttempt.timeSpentSeconds)}
            </p>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">प्रत्येक प्रश्न की विस्तृत व्याख्या</h2>
          {activePaper.questions.map((q, index) => {
            const chosen = submittedAttempt.answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            const isUnanswered = chosen === undefined;

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    प्रश्न {index + 1} · {q.topic}
                  </span>
                  {isUnanswered ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                      <AlertCircle className="w-4 h-4" />
                      <span>अनुत्तरित</span>
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>सही उत्तर</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                      <AlertCircle className="w-4 h-4" />
                      <span>गलत उत्तर</span>
                    </span>
                  )}
                </div>

                <p className="text-base font-semibold text-slate-900">{q.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isRightOpt = optIdx === q.correctIndex;
                    const isChosenOpt = optIdx === chosen;
                    let cls = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isRightOpt) {
                      cls = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                    } else if (isChosenOpt && !isRightOpt) {
                      cls = 'bg-rose-50 border-rose-300 text-rose-900';
                    }

                    return (
                      <div key={optIdx} className={`border rounded-lg px-4 py-2.5 text-sm ${cls}`}>
                        <span className="font-semibold mr-2">({OPTION_LETTERS[optIdx]})</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <p className="text-sm text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg px-4 py-3 leading-relaxed">
                  <strong className="text-slate-900">व्याख्या:</strong> {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. Active Interactive Test Runner (Two-Zone Sandbox Layout)
  if (activePaper) {
    const currentQuestion = activePaper.questions[currentIdx];
    const selectedAnswer = answers[currentQuestion.id];
    const showImmediateFeedback = examMode === 'practice' && selectedAnswer !== undefined;
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectPaper(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>वापस</span>
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                {activePaper.title}
              </h1>
              <p className="text-xs text-slate-500">
                {examMode === 'practice' ? 'अभ्यास मोड (तत्काल व्याख्या)' : 'परीक्षा मोड (अंत में परिणाम)'} ·{' '}
                {activePaper.classLevel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900">
              <Clock className="w-4 h-4 text-indigo-700" aria-hidden="true" />
              <span>{formatDuration(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              {isPaused ? 'जारी रखें' : 'विराम'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Zone: Question Stage */}
          <div className="lg:col-span-8 space-y-6">
            {activePaper.passage && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">पठित / अपठित गद्यांश</h2>
                <p className="text-[15px] text-slate-700 leading-[1.75]">{activePaper.passage}</p>
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  प्रश्न {currentIdx + 1} / {activePaper.questions.length} · विषय: {currentQuestion.topic}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setMarkedReview((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium min-h-[32px] ${
                    markedReview[currentQuestion.id]
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{markedReview[currentQuestion.id] ? 'समीक्षा चिह्नित' : 'समीक्षा हेतु चिह्नित करें'}</span>
                </button>
              </div>

              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswer === optIdx;
                  const isCorrectOpt = optIdx === currentQuestion.correctIndex;

                  let optClass =
                    'bg-white border-slate-300 text-slate-800 hover:border-indigo-500 hover:bg-slate-50';

                  if (showImmediateFeedback) {
                    if (isCorrectOpt) {
                      optClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                    } else if (isSelected) {
                      optClass = 'bg-rose-50 border-rose-400 text-rose-950';
                    }
                  } else if (isSelected) {
                    optClass = 'bg-indigo-50 border-indigo-700 text-indigo-950 font-medium ring-1 ring-indigo-700';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={showImmediateFeedback}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }))
                      }
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors min-h-[48px] flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${optClass}`}
                    >
                      <span className="font-semibold text-sm shrink-0 mt-0.5">
                        ({OPTION_LETTERS[optIdx]})
                      </span>
                      <span className="text-sm sm:text-base">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {showImmediateFeedback && (
                <div
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    selectedAnswer === currentQuestion.correctIndex
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    {selectedAnswer === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span>सही उत्तर!</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-rose-700" />
                        <span>
                          गलत उत्तर — सही विकल्प ({OPTION_LETTERS[currentQuestion.correctIndex]}) है।
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm leading-relaxed">{currentQuestion.explanation}</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 min-h-[40px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>पिछला प्रश्न</span>
                </button>

                {currentIdx < activePaper.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((i) => Math.min(activePaper.questions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg min-h-[40px]"
                  >
                    <span>अगला प्रश्न</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishPaper}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg min-h-[40px]"
                  >
                    <span>परीक्षा जमा करें</span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right Zone: Question Palette & Submission Controls */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">प्रश्न तालिका</h3>
              <p className="text-xs text-slate-600 font-mono-tabular">
                उत्तरित: {answeredCount} / {activePaper.questions.length}
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activePaper.questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isAns = answers[q.id] !== undefined;
                const isRev = markedReview[q.id];

                let cellCls = 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
                if (isRev) {
                  cellCls = 'bg-amber-50 text-amber-900 border-amber-400';
                } else if (isAns) {
                  cellCls = 'bg-emerald-50 text-emerald-900 border-emerald-400 font-semibold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`प्रश्न ${idx + 1}`}
                    className={`h-10 rounded-lg border text-sm font-mono-tabular transition-colors ${cellCls} ${
                      isCurr ? 'ring-2 ring-indigo-700 ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span>उत्तरित प्रश्न</span>
                <span className="font-medium text-emerald-700">हरा बॉर्डर (अंकित)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>समीक्षा हेतु</span>
                <span className="font-medium text-amber-800">पीला बॉर्डर</span>
              </div>
              <div className="flex items-center justify-between">
                <span>अनुत्तरित</span>
                <span className="font-medium text-slate-600">स्लेटी पृष्ठभूमि</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishPaper}
              className="w-full px-4 py-3 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors min-h-[44px]"
            >
              प्रश्न-पत्र समाप्त कर परिणाम देखें
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // 3. Question Papers Directory (MCQ + Subjective Tabs)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            अभ्यास प्रश्न-पत्र एवं बोर्ड परीक्षा तैयारी
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            बहुविकल्पीय (MCQ) समयबद्ध परीक्षण और वर्णनात्मक (Subjective) प्रश्नोत्तर अभ्यास
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubMode('mcq')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              subMode === 'mcq' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            बहुविकल्पीय प्रश्न-पत्र ({QUESTION_PAPERS.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('subjective')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              subMode === 'subjective'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            वर्णनात्मक बोर्ड प्रश्न ({SUBJECTIVE_QUESTIONS.length})
          </button>
        </div>
      </div>

      {subMode === 'mcq' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {QUESTION_PAPERS.map((paper) => {
            const attempts = progress.paperAttempts.filter((a) => a.paperId === paper.id);
            const bestScore =
              attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : null;

            return (
              <article
                key={paper.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {paper.classLevel} · {paper.category} · {paper.questions.length} प्रश्न ·{' '}
                      {paper.durationMinutes} मिनट
                    </span>
                    {bestScore !== null && (
                      <span className="font-mono-tabular font-semibold text-emerald-700">
                        सर्वश्रेष्ठ: {bestScore}%
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{paper.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{paper.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => startSession(paper, 'practice')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors min-h-[40px]"
                  >
                    अभ्यास मोड (तत्काल उत्तर)
                  </button>
                  <button
                    type="button"
                    onClick={() => startSession(paper, 'exam')}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
                  >
                    परीक्षा मोड (समयबद्ध)
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          {SUBJECTIVE_QUESTIONS.map((sq, index) => {
            const isRevealed = Boolean(revealedSubjective[sq.id]);
            const rating = progress.subjectiveRatings[sq.id];

            return (
              <article
                key={sq.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    प्रश्न {index + 1} · {sq.classLevel} · {sq.category} · {sq.marks} अंक
                  </span>
                  {rating === 'ready' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <BookmarkCheck className="w-4 h-4" />
                      <span>तैयार चिह्नित</span>
                    </span>
                  )}
                  {rating === 'review' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                      <AlertCircle className="w-4 h-4" />
                      <span>पुनः दोहराना है</span>
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-semibold text-slate-900">{sq.question}</h2>

                <textarea
                  rows={3}
                  value={subjectiveDrafts[sq.id] ?? ''}
                  onChange={(e) =>
                    setSubjectiveDrafts((prev) => ({ ...prev, [sq.id]: e.target.value }))
                  }
                  placeholder="स्व-अभ्यास के लिए अपना उत्तर यहाँ संक्षेप में लिखें (वैकल्पिक)..."
                  className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedSubjective((prev) => ({ ...prev, [sq.id]: !prev[sq.id] }))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg min-h-[40px]"
                  >
                    {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{isRevealed ? 'आदर्श उत्तर छिपाएँ' : 'आदर्श उत्तर व मूल्यांकन बिंदु देखें'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRateSubjective(sq.id, 'ready')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border min-h-[38px] ${
                        rating === 'ready'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      यह उत्तर तैयार है
                    </button>
                    <button
                      type="button"
                      onClick={() => onRateSubjective(sq.id, 'review')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border min-h-[38px] ${
                        rating === 'review'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      दोहराना है
                    </button>
                  </div>
                </div>

                {isRevealed && (
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-slate-900">आदर्श उत्तर</h3>
                      <p className="text-sm text-slate-800 leading-[1.75] whitespace-pre-line">
                        {sq.modelAnswer}
                      </p>
                    </div>
                    <div className="space-y-1.5 border-t border-slate-200 pt-3">
                      <h4 className="text-xs font-semibold text-slate-700">मुख्य अंक विभाजन बिंदु</h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700">
                        {sq.evaluationPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
mport React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  RotateCcw,
} from 'lucide-react';
import { QUESTION_PAPERS, SUBJECTIVE_QUESTIONS } from '../data/questionPapers';
import { PaperAttempt, QuestionPaper, SubjectiveStatus, UserProgressState } from '../types';
import { formatDuration } from '../utils/storage';

interface QuestionPapersSectionProps {
  progress: UserProgressState;
  activePaperId: string | null;
  onSelectPaper: (paperId: string | null) => void;
  onSubmitAttempt: (attempt: PaperAttempt) => void;
  onRateSubjective: (questionId: string, status: SubjectiveStatus) => void;
}

const OPTION_LETTERS = ['क', 'ख', 'ग', 'घ'] as const;

export const QuestionPapersSection: React.FC<QuestionPapersSectionProps> = ({
  progress,
  activePaperId,
  onSelectPaper,
  onSubmitAttempt,
  onRateSubjective,
}) => {
  const [subMode, setSubMode] = useState<'mcq' | 'subjective'>('mcq');
  const [examMode, setExamMode] = useState<'practice' | 'exam'>('practice');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<PaperAttempt | null>(null);

  // Subjective state
  const [revealedSubjective, setRevealedSubjective] = useState<Record<string, boolean>>({});
  const [subjectiveDrafts, setSubjectiveDrafts] = useState<Record<string, string>>({});

  const activePaper: QuestionPaper | null = useMemo(
    () => QUESTION_PAPERS.find((p) => p.id === activePaperId) ?? null,
    [activePaperId]
  );

  const startSession = (paper: QuestionPaper, mode: 'practice' | 'exam') => {
    setExamMode(mode);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedReview({});
    setSecondsLeft(paper.durationMinutes * 60);
    setElapsedSeconds(0);
    setIsPaused(false);
    setSubmittedAttempt(null);
    onSelectPaper(paper.id);
  };

  // Initialize timer if activePaperId was opened externally (e.g. from Overview CTA)
  useEffect(() => {
    if (activePaper && secondsLeft === 0 && elapsedSeconds === 0 && !submittedAttempt) {
      setSecondsLeft(activePaper.durationMinutes * 60);
      setCurrentIdx(0);
      setAnswers({});
      setMarkedReview({});
    }
  }, [activePaper, elapsedSeconds, secondsLeft, submittedAttempt]);

  const handleFinishPaper = () => {
    if (!activePaper || submittedAttempt) return;
    let score = 0;
    for (const q of activePaper.questions) {
      if (answers[q.id] === q.correctIndex) {
        score += 1;
      }
    }
    const total = activePaper.questions.length;
    const percentage = Math.round((score / total) * 100);
    const attempt: PaperAttempt = {
      id: `att-${Date.now()}`,
      paperId: activePaper.id,
      paperTitle: activePaper.title,
      category: activePaper.category,
      dateISO: new Date().toISOString(),
      score,
      totalQuestions: total,
      percentage,
      timeSpentSeconds: Math.max(1, elapsedSeconds),
      answers,
      mode: examMode,
    };
    setSubmittedAttempt(attempt);
    onSubmitAttempt(attempt);
  };

  useEffect(() => {
    if (!activePaper || submittedAttempt || isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activePaper, isPaused, submittedAttempt]);

  useEffect(() => {
    if (activePaper && !submittedAttempt && secondsLeft === 0 && elapsedSeconds > 0) {
      handleFinishPaper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  // 1. Active Results & Solution Review
  if (activePaper && submittedAttempt) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs text-slate-500">
              परिणाम एवं उत्तर विश्लेषण · {activePaper.classLevel} · {activePaper.category}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {activePaper.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startSession(activePaper, examMode)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>पुनः अभ्यास करें</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedAttempt(null);
                onSelectPaper(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg min-h-[40px]"
            >
              <span>सभी प्रश्न-पत्र देखें</span>
            </button>
          </div>
        </div>

        {/* Score Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">प्राप्तांक</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-1">
              {submittedAttempt.score} / {submittedAttempt.totalQuestions}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">सटीकता प्रतिशत</p>
            <p className="font-mono-tabular text-3xl font-bold text-indigo-800 mt-1">
              {submittedAttempt.percentage}%
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">लिया गया समय</p>
            <p className="font-mono-tabular text-3xl font-bold text-slate-900 mt-1">
              {formatDuration(submittedAttempt.timeSpentSeconds)}
            </p>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">प्रत्येक प्रश्न की विस्तृत व्याख्या</h2>
          {activePaper.questions.map((q, index) => {
            const chosen = submittedAttempt.answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            const isUnanswered = chosen === undefined;

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    प्रश्न {index + 1} · {q.topic}
                  </span>
                  {isUnanswered ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                      <AlertCircle className="w-4 h-4" />
                      <span>अनुत्तरित</span>
                    </span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>सही उत्तर</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                      <AlertCircle className="w-4 h-4" />
                      <span>गलत उत्तर</span>
                    </span>
                  )}
                </div>

                <p className="text-base font-semibold text-slate-900">{q.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isRightOpt = optIdx === q.correctIndex;
                    const isChosenOpt = optIdx === chosen;
                    let cls = 'bg-slate-50 border-slate-200 text-slate-700';
                    if (isRightOpt) {
                      cls = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                    } else if (isChosenOpt && !isRightOpt) {
                      cls = 'bg-rose-50 border-rose-300 text-rose-900';
                    }

                    return (
                      <div key={optIdx} className={`border rounded-lg px-4 py-2.5 text-sm ${cls}`}>
                        <span className="font-semibold mr-2">({OPTION_LETTERS[optIdx]})</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <p className="text-sm text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg px-4 py-3 leading-relaxed">
                  <strong className="text-slate-900">व्याख्या:</strong> {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. Active Interactive Test Runner (Two-Zone Sandbox Layout)
  if (activePaper) {
    const currentQuestion = activePaper.questions[currentIdx];
    const selectedAnswer = answers[currentQuestion.id];
    const showImmediateFeedback = examMode === 'practice' && selectedAnswer !== undefined;
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectPaper(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>वापस</span>
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                {activePaper.title}
              </h1>
              <p className="text-xs text-slate-500">
                {examMode === 'practice' ? 'अभ्यास मोड (तत्काल व्याख्या)' : 'परीक्षा मोड (अंत में परिणाम)'} ·{' '}
                {activePaper.classLevel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900">
              <Clock className="w-4 h-4 text-indigo-700" aria-hidden="true" />
              <span>{formatDuration(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg min-h-[40px]"
            >
              {isPaused ? 'जारी रखें' : 'विराम'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Zone: Question Stage */}
          <div className="lg:col-span-8 space-y-6">
            {activePaper.passage && (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">पठित / अपठित गद्यांश</h2>
                <p className="text-[15px] text-slate-700 leading-[1.75]">{activePaper.passage}</p>
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  प्रश्न {currentIdx + 1} / {activePaper.questions.length} · विषय: {currentQuestion.topic}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setMarkedReview((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium min-h-[32px] ${
                    markedReview[currentQuestion.id]
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{markedReview[currentQuestion.id] ? 'समीक्षा चिह्नित' : 'समीक्षा हेतु चिह्नित करें'}</span>
                </button>
              </div>

              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswer === optIdx;
                  const isCorrectOpt = optIdx === currentQuestion.correctIndex;

                  let optClass =
                    'bg-white border-slate-300 text-slate-800 hover:border-indigo-500 hover:bg-slate-50';

                  if (showImmediateFeedback) {
                    if (isCorrectOpt) {
                      optClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                    } else if (isSelected) {
                      optClass = 'bg-rose-50 border-rose-400 text-rose-950';
                    }
                  } else if (isSelected) {
                    optClass = 'bg-indigo-50 border-indigo-700 text-indigo-950 font-medium ring-1 ring-indigo-700';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={showImmediateFeedback}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }))
                      }
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors min-h-[48px] flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${optClass}`}
                    >
                      <span className="font-semibold text-sm shrink-0 mt-0.5">
                        ({OPTION_LETTERS[optIdx]})
                      </span>
                      <span className="text-sm sm:text-base">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {showImmediateFeedback && (
                <div
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    selectedAnswer === currentQuestion.correctIndex
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    {selectedAnswer === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span>सही उत्तर!</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-rose-700" />
                        <span>
                          गलत उत्तर — सही विकल्प ({OPTION_LETTERS[currentQuestion.correctIndex]}) है।
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm leading-relaxed">{currentQuestion.explanation}</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 min-h-[40px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>पिछला प्रश्न</span>
                </button>

                {currentIdx < activePaper.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((i) => Math.min(activePaper.questions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg min-h-[40px]"
                  >
                    <span>अगला प्रश्न</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishPaper}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg min-h-[40px]"
                  >
                    <span>परीक्षा जमा करें</span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right Zone: Question Palette & Submission Controls */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">प्रश्न तालिका</h3>
              <p className="text-xs text-slate-600 font-mono-tabular">
                उत्तरित: {answeredCount} / {activePaper.questions.length}
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activePaper.questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isAns = answers[q.id] !== undefined;
                const isRev = markedReview[q.id];

                let cellCls = 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
                if (isRev) {
                  cellCls = 'bg-amber-50 text-amber-900 border-amber-400';
                } else if (isAns) {
                  cellCls = 'bg-emerald-50 text-emerald-900 border-emerald-400 font-semibold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`प्रश्न ${idx + 1}`}
                    className={`h-10 rounded-lg border text-sm font-mono-tabular transition-colors ${cellCls} ${
                      isCurr ? 'ring-2 ring-indigo-700 ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span>उत्तरित प्रश्न</span>
                <span className="font-medium text-emerald-700">हरा बॉर्डर (अंकित)</span>
              </div>
              <div className="flex items-center justify-between">
                <span>समीक्षा हेतु</span>
                <span className="font-medium text-amber-800">पीला बॉर्डर</span>
              </div>
              <div className="flex items-center justify-between">
                <span>अनुत्तरित</span>
                <span className="font-medium text-slate-600">स्लेटी पृष्ठभूमि</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishPaper}
              className="w-full px-4 py-3 text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors min-h-[44px]"
            >
              प्रश्न-पत्र समाप्त कर परिणाम देखें
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // 3. Question Papers Directory (MCQ + Subjective Tabs)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            अभ्यास प्रश्न-पत्र एवं बोर्ड परीक्षा तैयारी
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            बहुविकल्पीय (MCQ) समयबद्ध परीक्षण और वर्णनात्मक (Subjective) प्रश्नोत्तर अभ्यास
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubMode('mcq')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              subMode === 'mcq' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            बहुविकल्पीय प्रश्न-पत्र ({QUESTION_PAPERS.length})
          </button>
          <button
            type="button"
            onClick={() => setSubMode('subjective')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              subMode === 'subjective'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            वर्णनात्मक बोर्ड प्रश्न ({SUBJECTIVE_QUESTIONS.length})
          </button>
        </div>
      </div>

      {subMode === 'mcq' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {QUESTION_PAPERS.map((paper) => {
            const attempts = progress.paperAttempts.filter((a) => a.paperId === paper.id);
            const bestScore =
              attempts.length > 0 ? Math.max(...attempts.map((a) => a.percentage)) : null;

            return (
              <article
                key={paper.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {paper.classLevel} · {paper.category} · {paper.questions.length} प्रश्न ·{' '}
                      {paper.durationMinutes} मिनट
                    </span>
                    {bestScore !== null && (
                      <span className="font-mono-tabular font-semibold text-emerald-700">
                        सर्वश्रेष्ठ: {bestScore}%
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{paper.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{paper.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => startSession(paper, 'practice')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors min-h-[40px]"
                  >
                    अभ्यास मोड (तत्काल उत्तर)
                  </button>
                  <button
                    type="button"
                    onClick={() => startSession(paper, 'exam')}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
                  >
                    परीक्षा मोड (समयबद्ध)
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          {SUBJECTIVE_QUESTIONS.map((sq, index) => {
            const isRevealed = Boolean(revealedSubjective[sq.id]);
            const rating = progress.subjectiveRatings[sq.id];

            return (
              <article
                key={sq.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    प्रश्न {index + 1} · {sq.classLevel} · {sq.category} · {sq.marks} अंक
                  </span>
                  {rating === 'ready' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <BookmarkCheck className="w-4 h-4" />
                      <span>तैयार चिह्नित</span>
                    </span>
                  )}
                  {rating === 'review' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                      <AlertCircle className="w-4 h-4" />
                      <span>पुनः दोहराना है</span>
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-semibold text-slate-900">{sq.question}</h2>

                <textarea
                  rows={3}
                  value={subjectiveDrafts[sq.id] ?? ''}
                  onChange={(e) =>
                    setSubjectiveDrafts((prev) => ({ ...prev, [sq.id]: e.target.value }))
                  }
                  placeholder="स्व-अभ्यास के लिए अपना उत्तर यहाँ संक्षेप में लिखें (वैकल्पिक)..."
                  className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedSubjective((prev) => ({ ...prev, [sq.id]: !prev[sq.id] }))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg min-h-[40px]"
                  >
                    {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{isRevealed ? 'आदर्श उत्तर छिपाएँ' : 'आदर्श उत्तर व मूल्यांकन बिंदु देखें'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRateSubjective(sq.id, 'ready')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border min-h-[38px] ${
                        rating === 'ready'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      यह उत्तर तैयार है
                    </button>
                    <button
                      type="button"
                      onClick={() => onRateSubjective(sq.id, 'review')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border min-h-[38px] ${
                        rating === 'review'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      दोहराना है
                    </button>
                  </div>
                </div>

                {isRevealed && (
                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-slate-900">आदर्श उत्तर</h3>
                      <p className="text-sm text-slate-800 leading-[1.75] whitespace-pre-line">
                        {sq.modelAnswer}
                      </p>
                    </div>
                    <div className="space-y-1.5 border-t border-slate-200 pt-3">
                      <h4 className="text-xs font-semibold text-slate-700">मुख्य अंक विभाजन बिंदु</h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-700">
                        {sq.evaluationPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
