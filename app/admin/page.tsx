"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type Question = {
  _id?: string;
  title: string;
  subtitle?: string;
  options: { id: string; label: string }[];
  correctAnswer?: string;
  order?: number;
  active?: boolean;
  category: string;
};

export default function AdminPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [title, setTitle] = useState("");
  const [optionText, setOptionText] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [category, setCategory] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizConfig, setQuizConfig] = useState({
    quizStartTime: "",
    quizEndTime: "",
    isActive: false,
    timerEnabled: false,
  });
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [questionToDelete, setQuestionToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const verifyAuth = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/verify");
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setIsVerifying(false);
      } else {
        router.push("/admin/login");
      }
    } catch {
      console.error("Auth verification failed");
      router.push("/admin/login");
    }
  }, [router]);

  useEffect(() => {
    verifyAuth();
    fetchQuestions();
    fetchConfig();
  }, [verifyAuth]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function fetchQuestions() {
    try {
      const response = await fetch("/api/questions");
      const data = await response.json();
      setQuestions(data);
    } catch (error) {
      console.error("Failed to fetch questions:", error);
    }
  }

  async function fetchConfig() {
    try {
      const response = await fetch("/api/config");
      const data = await response.json();
      setQuizConfig({
        quizStartTime: data.quizStartTime ? new Date(data.quizStartTime).toISOString().slice(0, 16) : "",
        quizEndTime: data.quizEndTime ? new Date(data.quizEndTime).toISOString().slice(0, 16) : "",
        isActive: data.isActive || false,
        timerEnabled: data.timerEnabled || false,
      });
    } catch (error) {
      console.error("Failed to fetch config:", error);
    }
  }

  async function deleteQuestion(questionId: string) {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Remove the question from the local state
        setQuestions(questions.filter(q => q._id !== questionId));
        setQuestionToDelete(null);
        alert("Question deleted successfully!");
      } else {
        const errorData = await response.json();
        alert(`Failed to delete question: ${errorData.error}`);
      }
    } catch (error) {
      console.error("Failed to delete question:", error);
      alert("Failed to delete question. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function saveConfig() {
    setIsSavingConfig(true);
    try {
      const configData = {
        quizStartTime: quizConfig.quizStartTime ? new Date(quizConfig.quizStartTime) : null,
        quizEndTime: quizConfig.quizEndTime ? new Date(quizConfig.quizEndTime) : null,
        isActive: quizConfig.isActive,
        timerEnabled: quizConfig.timerEnabled,
      };
      
      const response = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configData),
      });
      
      if (response.ok) {
        alert("Quiz configuration saved successfully!");
      } else {
        alert("Failed to save configuration");
      }
    } catch (error) {
      console.error("Failed to save config:", error);
      alert("Failed to save configuration");
    } finally {
      setIsSavingConfig(false);
    }
  }

  async function addQuestion() {
    if (!title.trim() || !optionText.trim() || !correctAnswer || !category) {
      alert("Please fill in all fields including selecting the correct answer and category");
      return;
    }

    const opts = optionText.split("\n").filter(Boolean).map((t, i) => ({ id: `opt${i+1}`, label: t.trim() }));
    
    if (opts.length !== 4) {
      alert("Please provide exactly 4 options (one per line)");
      return;
    }

    setIsSubmitting(true);
    try {
      const body: Question = { 
        title, 
        options: opts, 
        correctAnswer,
        subtitle: "Select only one", 
        order: questions.length,
        category
      };
      const res = await fetch("/api/questions", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify(body) 
      });
    const created = await res.json();
    setQuestions(q => [...q, created]);
    setTitle("");
    setOptionText("");
      setCorrectAnswer("");
      setCategory("");
    } catch {
      alert("Failed to add question");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)]">
      {/* Loading Screen */}
      {isVerifying && (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Verifying Access</h2>
            <p className="text-gray-600">Please wait while we verify your admin credentials...</p>
          </div>
        </div>
      )}

      {/* Main Admin Dashboard */}
      {!isVerifying && (
        <>
      {/* Mobile: full-bleed image centered behind content */}
      <div className="absolute inset-0 md:hidden" aria-hidden>
            <Image src="/mosque-final.png" alt="Background" fill className="object-cover object-center opacity-100 select-none pointer-events-none" />
      </div>
      {/* Desktop: image on left with fade */}
      <div
        className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
        style={{
          WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
        }}
        aria-hidden
      >
        <Image src="/mosque-final.png" alt="Background" fill className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
      </div>

      {/* Overlays matching main page */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
      <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
      <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 40% at 50% 10%, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.0) 60%)" }} />
      <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 right-0" style={{ height: "vh", clipPath: "ellipse(130% 58% at 50% 0%)" }} />
      <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 right-0" style={{ height: "48vh", clipPath: "ellipse(140% 52% at 50% 3%)", boxShadow: "0 -8px 30px rgba(16,185,129,0.08) inset" }} />

      {/* Content */}
      <div className="relative z-10 p-3 sm:p-4 lg:p-6">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-4 sm:mb-6 lg:mb-8">
            <div className="flex justify-between items-center">
              <div className="text-center sm:text-left">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-neutral-900">Admin Dashboard</h1>
                <p className="text-xs sm:text-sm text-neutral-700 mt-1">Manage questions and view participants</p>
              </div>
              <div className="flex items-center space-x-4">
                {user && (
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900">{user.username}</p>
                    <p className="text-xs text-neutral-600 capitalize">{user.role}</p>
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {isLoggingOut ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Logging out...</span>
                    </>
                  ) : (
                    <>
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      <span>Logout</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quiz Configuration */}
          <section className="mb-4 sm:mb-6 relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[19px] sm:rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-4 sm:p-5 lg:p-6">
              <h2 className="font-medium text-neutral-900 text-sm sm:text-base mb-3 sm:mb-4">Quiz Timer Configuration</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-neutral-800">Quiz Start Time</label>
                  <input
                    type="datetime-local"
                    value={quizConfig.quizStartTime}
                    onChange={e => setQuizConfig(prev => ({ ...prev, quizStartTime: e.target.value }))}
                    className="mt-1 w-full border border-emerald-100 rounded-lg sm:rounded-xl px-3 py-2 sm:py-2.5 bg-white/80 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200 text-sm sm:text-base"
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-800">Quiz End Time</label>
                  <input
                    type="datetime-local"
                    value={quizConfig.quizEndTime}
                    onChange={e => setQuizConfig(prev => ({ ...prev, quizEndTime: e.target.value }))}
                    className="mt-1 w-full border border-emerald-100 rounded-lg sm:rounded-xl px-3 py-2 sm:py-2.5 bg-white/80 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200 text-sm sm:text-base"
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={quizConfig.timerEnabled}
                    onChange={e => setQuizConfig(prev => ({ ...prev, timerEnabled: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="text-sm text-neutral-700">Enable Timer</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={quizConfig.isActive}
                    onChange={e => setQuizConfig(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="text-sm text-neutral-700">Quiz Active</span>
                </label>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={saveConfig}
                  disabled={isSavingConfig}
                  className="px-4 sm:px-5 py-2 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg disabled:opacity-50 transition-all duration-200 hover:scale-105 active:scale-95 text-sm sm:text-base"
                >
                  {isSavingConfig ? "Saving..." : "Save Configuration"}
                </button>
              </div>
            </div>
          </section>

          {/* Main grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Create question card */}
            <div className="relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
              <div className="rounded-[19px] sm:rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-4 sm:p-5 lg:p-6">
                <h2 className="font-medium text-neutral-900 text-sm sm:text-base">Create Question</h2>
                <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                  <div>
                    <label className="text-xs text-neutral-800">Title</label>
                    <input 
                      value={title} 
                      onChange={e=>setTitle(e.target.value)} 
                      placeholder="Question title" 
                      className="mt-1 w-full border border-emerald-100 rounded-lg sm:rounded-xl px-3 py-2 sm:py-2.5 bg-white/80 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200 text-sm sm:text-base" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-neutral-800">Category</label>
                    <select 
                      value={category} 
                      onChange={e=>setCategory(e.target.value)} 
                      className="mt-1 w-full border border-emerald-100 rounded-lg sm:rounded-xl px-3 py-2 sm:py-2.5 bg-white/80 text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200 text-sm sm:text-base"
                    >
                      <option value="">Select a category</option>
                      <option value="വിവാഹം">വിവാഹം</option>
                      <option value="കുടുംബം">കുടുംബം</option>
                      <option value="ഖുർആൻ">ഖുർആൻ</option>
                      <option value="ജനറൽ">ജനറൽ</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-neutral-800">Options (exactly 4, one per line)</label>
                    <textarea 
                      value={optionText} 
                      onChange={e=>setOptionText(e.target.value)} 
                      placeholder="Option 1&#10;Option 2&#10;Option 3&#10;Option 4" 
                      className="mt-1 w-full border border-emerald-100 rounded-lg sm:rounded-xl px-3 py-2 sm:py-2.5 h-24 sm:h-32 bg-white/80 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200 resize-none text-sm sm:text-base" 
                    />
                    <div className="mt-1 text-xs text-neutral-600">
                      {optionText.split('\n').filter(Boolean).length}/4 options
                    </div>
                  </div>
                  {optionText.split('\n').filter(Boolean).length === 4 && (
                    <div className="animate-fadeIn">
                      <label className="text-xs text-neutral-800">Correct Answer</label>
                      <div className="mt-2 space-y-2">
                        {optionText.split('\n').filter(Boolean).map((option, index) => (
                          <label 
                            key={index}
                            className={`flex items-center gap-2 sm:gap-3 rounded-lg sm:rounded-xl border px-2 sm:px-3 py-2 cursor-pointer transition-all duration-200 ${
                              correctAnswer === `opt${index + 1}`
                                ? "bg-emerald-50 border-emerald-200 ring-2 ring-emerald-300/60"
                                : "bg-white/70 border-emerald-100 hover:bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="correctAnswer"
                              value={`opt${index + 1}`}
                              checked={correctAnswer === `opt${index + 1}`}
                              onChange={e => setCorrectAnswer(e.target.value)}
                              className="h-3 w-3 sm:h-4 sm:w-4 accent-emerald-600"
                            />
                            <span className="text-xs sm:text-sm text-neutral-800">{option.trim()}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-4 sm:mt-6 flex justify-end">
                  <button 
                    onClick={addQuestion} 
                    disabled={isSubmitting || !title.trim() || !optionText.trim() || !correctAnswer || !category}
                    className="px-4 sm:px-5 py-2 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg disabled:opacity-50 transition-all duration-200 hover:scale-105 active:scale-95 text-sm sm:text-base"
                  >
                    {isSubmitting ? "Adding..." : "Add Question"}
                  </button>
                </div>
              </div>
            </div>

            {/* Questions list card */}
            <div className="relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
              <div className="rounded-[19px] sm:rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-4 sm:p-5 lg:p-6">
                <h2 className="font-medium text-neutral-900 text-sm sm:text-base">Questions ({questions.length})</h2>
                <ul className="mt-3 sm:mt-4 space-y-2 sm:space-y-3 max-h-[300px] sm:max-h-[360px] overflow-auto pr-1">
                  {questions.map((q, index) => (
                    <li 
                      key={q._id} 
                      className="p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-emerald-200 bg-white/85 hover:bg-white transition-all duration-200 hover:shadow-md animate-fadeIn"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="font-medium text-neutral-900 text-sm sm:text-base">{q.title}</div>
                          <div className="text-xs text-neutral-700 mt-1">
                            {q.options?.length || 0} options • Correct: {q.correctAnswer ? q.options?.find(opt => opt.id === q.correctAnswer)?.label || 'Unknown' : 'Not set'}
                          </div>
                          <div className="text-xs text-emerald-600 mt-1">
                            Order: {q.order || 0} • Category: {q.category || 'Not set'}
                          </div>
                        </div>
                        <button
                          onClick={() => setQuestionToDelete(q._id!)}
                          className="ml-3 px-2 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors duration-200 flex-shrink-0"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                  {questions.length === 0 && (
                    <li className="text-sm text-neutral-700 p-4 text-center">No questions yet. Create your first question!</li>
                  )}
                </ul>
              </div>
            </div>
          </section>

          {/* Analytics Dashboard */}
          <section className="mt-4 sm:mt-6 relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[19px] sm:rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-4 sm:p-5 lg:p-6">
              <h2 className="font-medium text-neutral-900 text-sm sm:text-base mb-3 sm:mb-4">Analytics Dashboard</h2>
              <AnalyticsDashboard />
            </div>
          </section>

          {/* Participants table */}
          <section className="mt-4 sm:mt-6 relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[19px] sm:rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-4 sm:p-5 lg:p-6">
              <h2 className="font-medium text-neutral-900 text-sm sm:text-base">All Participants</h2>
              <div className="mt-3 sm:mt-4">
                <ParticipantsList />
              </div>
            </div>
          </section>
          {/* Disqualified participants table */}
          <section className="mt-4 sm:mt-6 relative rounded-[20px] sm:rounded-[28px] p-[1px] bg-gradient-to-br from-red-300/40 via-red-200/30 to-rose-200/20 shadow-[0_12px_30px_-11px_rgba(0,0,0,0.25)] sm:shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[19px] sm:rounded-[27px] bg-white/90 backdrop-blur-xl border border-red-200 p-4 sm:p-5 lg:p-6">
              <h2 className="font-medium text-neutral-900 text-sm sm:text-base text-red-700">Disqualified Participants</h2>
              <div className="mt-3 sm:mt-4">
                <BannedParticipantsList />
              </div>
            </div>
          </section>
        </div>
      </div>
        </>
      )}

      {/* Question Delete Confirmation Modal */}
      {questionToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full animate-scaleIn">
            <div className="text-center">
              <div className="text-red-500 text-4xl mb-4">⚠️</div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-2">Delete Question</h3>
              <p className="text-neutral-600 mb-6">
                Are you sure you want to delete this question? This action cannot be undone.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setQuestionToDelete(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 transition-colors duration-200"
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteQuestion(questionToDelete)}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors duration-200"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type Participant = { 
  _id: string; 
  name: string; 
  email: string; 
  phone: string; 
  createdAt: string;
  correctAnswers?: number;
  totalQuestions?: number;
  score?: number;
  completedAt?: string;
  submissionTime?: number;
  violationCount?: number;
  violations?: { type: string; at: string; details?: string }[];
  banned?: boolean;
  bannedReason?: string;
  bannedAt?: string;
};

function AnalyticsDashboard() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchParticipants();
  }, []);

  async function fetchParticipants() {
    try {
      const response = await fetch(`/api/participants?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-store' } });
      const data = await response.json();
      setParticipants(data);
    } catch (error) {
      console.error("Failed to fetch participants:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
        <span className="ml-2 text-neutral-600">Loading analytics...</span>
      </div>
    );
  }

  const completedParticipants = participants.filter(p => p.completedAt);
  // const bannedParticipants = participants.filter(p => p.banned); // Removed unused variable
  const totalParticipants = participants.length;
  const completionRate = totalParticipants > 0 ? Math.round((completedParticipants.length / totalParticipants) * 100) : 0;
  
  const averageScore = completedParticipants.length > 0 
    ? Math.round(completedParticipants.reduce((sum, p) => sum + (p.score || 0), 0) / completedParticipants.length)
    : 0;

  const averageTime = completedParticipants.length > 0 
    ? Math.round(completedParticipants.reduce((sum, p) => sum + (p.submissionTime || 0), 0) / completedParticipants.length)
    : 0;

  const topPerformers = completedParticipants
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 5);

  const scoreDistribution = {
    excellent: completedParticipants.filter(p => (p.score || 0) >= 80).length,
    good: completedParticipants.filter(p => (p.score || 0) >= 60 && (p.score || 0) < 80).length,
    needsImprovement: completedParticipants.filter(p => (p.score || 0) < 60).length,
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-200 animate-fadeIn">
          <div className="text-lg sm:text-2xl font-bold text-emerald-700">{totalParticipants}</div>
          <div className="text-xs text-emerald-600">Total Participants</div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-blue-200 animate-fadeIn" style={{ animationDelay: '100ms' }}>
          <div className="text-lg sm:text-2xl font-bold text-blue-700">{completionRate}%</div>
          <div className="text-xs text-blue-600">Completion Rate</div>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-purple-200 animate-fadeIn" style={{ animationDelay: '200ms' }}>
          <div className="text-lg sm:text-2xl font-bold text-purple-700">{averageScore}%</div>
          <div className="text-xs text-purple-600">Average Score</div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-orange-200 animate-fadeIn" style={{ animationDelay: '300ms' }}>
          <div className="text-lg sm:text-2xl font-bold text-orange-700">{completedParticipants.length}</div>
          <div className="text-xs text-orange-600">Completed</div>
        </div>
        <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-teal-200 animate-fadeIn" style={{ animationDelay: '400ms' }}>
          <div className="text-lg sm:text-2xl font-bold text-teal-700">
            {averageTime > 0 ? `${Math.floor(averageTime / 60)}:${(averageTime % 60).toString().padStart(2, '0')}` : '-'}
          </div>
          <div className="text-xs text-teal-600">Avg. Time</div>
        </div>
      </div>

      {/* Score Distribution */}
      <div className="bg-white/70 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-100">
        <h3 className="font-medium text-neutral-900 mb-2 sm:mb-3 text-sm sm:text-base">Score Distribution</h3>
        <div className="space-y-2 sm:space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-emerald-500"></div>
              <span className="text-xs sm:text-sm text-neutral-700">Excellent (80%+)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 sm:w-20 h-1.5 sm:h-2 bg-emerald-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-1000 ease-out"
                  style={{ width: `${completedParticipants.length > 0 ? (scoreDistribution.excellent / completedParticipants.length) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-xs font-medium text-emerald-700">{scoreDistribution.excellent}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-yellow-500"></div>
              <span className="text-xs sm:text-sm text-neutral-700">Good (60-79%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 sm:w-20 h-1.5 sm:h-2 bg-yellow-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-yellow-500 transition-all duration-1000 ease-out"
                  style={{ width: `${completedParticipants.length > 0 ? (scoreDistribution.good / completedParticipants.length) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-xs font-medium text-yellow-700">{scoreDistribution.good}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-red-500"></div>
              <span className="text-xs sm:text-sm text-neutral-700">Needs Improvement (&lt;60%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-16 sm:w-20 h-1.5 sm:h-2 bg-red-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-red-500 transition-all duration-1000 ease-out"
                  style={{ width: `${completedParticipants.length > 0 ? (scoreDistribution.needsImprovement / completedParticipants.length) * 100 : 0}%` }}
                ></div>
              </div>
              <span className="text-xs font-medium text-red-700">{scoreDistribution.needsImprovement}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Removed separate Banned Participants card to avoid duplication */}

      {/* Top Performers */}
      <div className="bg-white/70 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-100">
        <h3 className="font-medium text-neutral-900 mb-2 sm:mb-3 text-sm sm:text-base">🏆 Top Performers</h3>
        <div className="space-y-2">
          {topPerformers.map((participant, index) => (
            <div 
              key={participant._id}
              className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 animate-slideIn"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold ${
                  index === 0 ? 'bg-yellow-400 text-yellow-900' :
                  index === 1 ? 'bg-gray-300 text-gray-700' :
                  index === 2 ? 'bg-orange-400 text-orange-900' :
                  'bg-emerald-200 text-emerald-800'
                }`}>
                  {index + 1}
                </div>
                <div>
                  <div className="font-medium text-neutral-900 text-xs sm:text-sm">{participant.name}</div>
                  <div className="text-xs text-neutral-600 hidden sm:block">{participant.email}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm sm:text-lg font-bold text-emerald-700">{participant.score}%</div>
                <div className="text-xs text-neutral-600">{participant.correctAnswers}/{participant.totalQuestions}</div>
                {participant.submissionTime && (
                  <div className="text-xs text-blue-600 mt-1">
                    ⏱️ {Math.floor(participant.submissionTime / 60)}:{(participant.submissionTime % 60).toString().padStart(2, '0')}
                  </div>
                )}
              </div>
            </div>
          ))}
          {topPerformers.length === 0 && (
            <div className="text-center py-4 text-neutral-500 text-sm">
              No completed quizzes yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white/70 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-100">
        <h3 className="font-medium text-neutral-900 mb-2 sm:mb-3 text-sm sm:text-base">📈 Recent Activity</h3>
        <div className="space-y-2">
          {completedParticipants
            .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
            .slice(0, 5)
            .map((participant, index) => (
              <div 
                key={participant._id}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-emerald-50/50 transition-colors animate-fadeIn"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500"></div>
                  <span className="text-xs sm:text-sm text-neutral-700">{participant.name}</span>
                </div>
                <div className="text-xs text-neutral-500">
                  {new Date(participant.completedAt!).toLocaleDateString()}
                </div>
              </div>
            ))}
          {completedParticipants.length === 0 && (
            <div className="text-center py-4 text-neutral-500 text-sm">
              No recent activity
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ParticipantsList() {
  const [items, setItems] = useState<Participant[]>([]);
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'createdAt'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetch(`/api/participants?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-store' } })
      .then(r => r.json())
      .then((all: Participant[]) => setItems(all))
      .catch(() => {});
  }, []);

  const sortedItems = [...items].sort((a, b) => {
    let aVal, bVal;
    switch (sortBy) {
      case 'score':
        aVal = a.score || 0;
        bVal = b.score || 0;
        break;
      case 'name':
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
      case 'createdAt':
        aVal = new Date(a.createdAt).getTime();
        bVal = new Date(b.createdAt).getTime();
        break;
      default:
        return 0;
    }
    
    if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (field: 'score' | 'name' | 'createdAt') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleDelete = async (participantId: string) => {
    setIsDeleting(true);
    try {
      console.log("Deleting participant with ID:", participantId);
      console.log("Full URL:", `/api/participants/${participantId}`);
      
      const response = await fetch(`/api/participants/${participantId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);
      
      const result = await response.json();
      console.log("Response result:", result);
      
      if (response.ok) {
        setItems(items.filter(item => item._id !== participantId));
        setDeleteConfirm(null);
        alert('Participant deleted successfully!');
      } else {
        console.error("Delete failed:", result);
        alert(`Failed to delete participant: ${result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Failed to delete participant:', error);
      alert(`Failed to delete participant: ${error instanceof Error ? error.message : 'Network error'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs sm:text-sm">
        <thead>
          <tr className="text-left text-neutral-700">
            <th className="p-2 font-medium cursor-pointer hover:text-emerald-600 transition-colors" onClick={() => handleSort('name')}>
              Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
            </th>
            <th className="p-2 font-medium hidden sm:table-cell">Email</th>
            <th className="p-2 font-medium hidden md:table-cell">Phone</th>
            <th className="p-2 font-medium cursor-pointer hover:text-emerald-600 transition-colors" onClick={() => handleSort('score')}>
              Score {sortBy === 'score' && (sortOrder === 'asc' ? '↑' : '↓')}
            </th>
            <th className="p-2 font-medium">Correct</th>
            <th className="p-2 font-medium">Quiz Time</th>
            <th className="p-2 font-medium">Violations</th>
            <th className="p-2 font-medium">Status</th>
            <th className="p-2 font-medium cursor-pointer hover:text-emerald-600 transition-colors hidden lg:table-cell" onClick={() => handleSort('createdAt')}>
              Completed {sortBy === 'createdAt' && (sortOrder === 'asc' ? '↑' : '↓')}
            </th>
            <th className="p-2 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((p, index) => (
            <tr 
              key={p._id} 
              className="border-t border-emerald-100 text-neutral-900 hover:bg-emerald-50/50 transition-colors animate-fadeIn"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <td className="p-2 font-medium text-xs sm:text-sm">{p.name}</td>
              <td className="p-2 hidden sm:table-cell text-xs sm:text-sm">{p.email}</td>
              <td className="p-2 hidden md:table-cell text-xs sm:text-sm">{p.phone}</td>
              <td className="p-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  (p.score || 0) >= 80 ? 'bg-emerald-100 text-emerald-800' :
                  (p.score || 0) >= 60 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {p.score || 0}%
                </span>
              </td>
              <td className="p-2 text-xs sm:text-sm">
                {p.correctAnswers || 0}/{p.totalQuestions || 0}
              </td>
              <td className="p-2 text-xs sm:text-sm">
                {p.submissionTime ? (
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {Math.floor(p.submissionTime / 60)}:{(p.submissionTime % 60).toString().padStart(2, '0')}
                  </span>
                ) : (
                  <span className="text-neutral-500">-</span>
                )}
              </td>
              <td className="p-2 text-xs sm:text-sm">
                {p.violationCount && p.violationCount > 0 ? (
                  <div>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {p.violationCount}
                    </span>
                    {p.violations && p.violations.length > 0 && (
                      <div className="mt-1 max-w-[220px] text-[11px] text-neutral-600">
                        {p.violations.slice(-2).map((v, idx) => (
                          <div key={idx}>• {v.type} @ {new Date(v.at).toLocaleTimeString()}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-neutral-500">0</span>
                )}
              </td>
              <td className="p-2 text-xs sm:text-sm">
                {p.banned ? (
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-600 text-white" title={p.bannedReason || ''}>
                    Banned
                  </span>
                ) : (
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    Valid
                  </span>
                )}
              </td>
              <td className="p-2 hidden lg:table-cell text-xs sm:text-sm">
                {p.completedAt ? new Date(p.completedAt).toLocaleDateString() : 'Incomplete'}
              </td>
              <td className="p-2">
                <button
                  onClick={() => setDeleteConfirm(p._id)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1 rounded transition-colors duration-200"
                  title="Delete participant"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={7} className="p-4 text-center text-neutral-700 text-sm">No participants yet</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full animate-scaleIn">
            <div className="text-center">
              <div className="text-red-500 text-4xl mb-4">⚠️</div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-2">Delete Participant</h3>
              <p className="text-neutral-600 mb-6">
                Are you sure you want to delete this participant? This action cannot be undone.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 transition-colors duration-200"
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  disabled={isDeleting}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors duration-200"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BannedParticipantsList() {
  const [items, setItems] = useState<Participant[]>([]);
  const [viewViolations, setViewViolations] = useState<Participant | null>(null);

  useEffect(() => {
    fetch(`/api/participants?t=${Date.now()}`, { headers: { 'Cache-Control': 'no-store' } })
      .then(r => r.json())
      .then((all: Participant[]) => {
        const disqualified = all.filter(p => p.banned || (p.violationCount || 0) > 0);
        setItems(disqualified);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs sm:text-sm">
        <thead>
          <tr className="text-left text-neutral-700">
            <th className="p-2 font-medium">Name</th>
            <th className="p-2 font-medium hidden sm:table-cell">Email</th>
            <th className="p-2 font-medium">Reason</th>
            <th className="p-2 font-medium">Banned At</th>
            <th className="p-2 font-medium">Violations</th>
            <th className="p-2 font-medium">View</th>
          </tr>
        </thead>
        <tbody>
          {items.map((p, index) => (
            <tr
              key={p._id}
              className="border-t border-red-100 text-neutral-900 hover:bg-red-50/40 transition-colors animate-fadeIn"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <td className="p-2 font-medium text-xs sm:text-sm">{p.name}</td>
              <td className="p-2 hidden sm:table-cell text-xs sm:text-sm">{p.email}</td>
              <td className="p-2 text-xs sm:text-sm text-red-700">{p.bannedReason || 'Disqualified'}</td>
              <td className="p-2 text-xs sm:text-sm">{p.bannedAt ? new Date(p.bannedAt).toLocaleString() : '-'}</td>
              <td className="p-2 text-xs sm:text-sm">
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  {p.violationCount || 0}
                </span>
              </td>
              <td className="p-2 text-xs sm:text-sm">
                <button
                  className="px-2 py-1 rounded border border-neutral-300 hover:bg-neutral-50"
                  onClick={() => setViewViolations(p)}
                >
                  Details
                </button>
              </td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={6} className="p-4 text-center text-neutral-700 text-sm">No disqualified participants</td>
            </tr>
          )}
        </tbody>
      </table>

      {viewViolations && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full animate-scaleIn">
            <div className="text-center">
              <div className="text-red-500 text-4xl mb-2">⛔</div>
              <h3 className="text-lg font-semibold text-neutral-900 mb-1">Violation Details</h3>
              <p className="text-neutral-600 mb-4">{viewViolations.name} • {viewViolations.email}</p>
              <div className="text-left max-h-64 overflow-auto border border-neutral-200 rounded-lg p-3 bg-neutral-50">
                {(viewViolations.violations || []).length > 0 ? (
                  <ul className="text-xs text-neutral-800 space-y-1">
                    {viewViolations.violations!.map((v, i) => (
                      <li key={i}>• {v.type} — {new Date(v.at).toLocaleString()} {v.details ? `— ${v.details}` : ''}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-xs text-neutral-600">No recorded violations</div>
                )}
              </div>
              <div className="mt-4">
                <button
                  onClick={() => setViewViolations(null)}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
