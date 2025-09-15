"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";

type QuizOption = {
  id: string;
  label: string;
};

type QuizQuestion = {
  _id: string;
  title: string;
  subtitle?: string;
  options: QuizOption[];
  correctAnswer: string;
  category: string;
};

type QuizResult = {
  correctAnswers: number;
  totalQuestions: number;
  score: number;
  rank?: number;
  isWinner?: boolean;
  winnerCategory?: string;
  submissionTime?: number;
};

type QuizConfig = {
  quizStartTime: string | null;
  quizEndTime: string | null;
  isActive: boolean;
  timerEnabled: boolean;
};

export default function Home() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [participant, setParticipant] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizTimer, setQuizTimer] = useState<number | null>(null);
  const [quizStartTime, setQuizStartTime] = useState<Date | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [violations, setViolations] = useState<{ type: string; at: string; details?: string }[]>([]);
  const [violationCount, setViolationCount] = useState(0);
  const [isDownloadingCertificate, setIsDownloadingCertificate] = useState(false);
  const [showDownloadSuccess, setShowDownloadSuccess] = useState(false);
  const [quizConfig, setQuizConfig] = useState<QuizConfig>({
    quizStartTime: null,
    quizEndTime: null,
    isActive: false,
    timerEnabled: false,
  });
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);
  const [isBanned, setIsBanned] = useState(false);
  const [bannedReason, setBannedReason] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const updateTimer = useCallback(() => {
    if (!quizConfig.quizStartTime) return;
    
    const now = new Date().getTime();
    const startTime = new Date(quizConfig.quizStartTime).getTime();
    const endTime = quizConfig.quizEndTime ? new Date(quizConfig.quizEndTime).getTime() : null;
    
    // Check if quiz has ended
    if (endTime && now > endTime) {
      setTimeLeft(null);
      return;
    }
    
    // Check if quiz has started
    if (now >= startTime) {
      setTimeLeft(null);
      return;
    }
    
    // Quiz hasn't started yet, show countdown
    const difference = startTime - now;
    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);

    setTimeLeft({ days, hours, minutes, seconds });
  }, [quizConfig.quizStartTime, quizConfig.quizEndTime]);

  const disqualifyAndSubmit = useCallback(async (triggerViolation?: { type: string; at: string; details?: string }) => {
    try {
      setIsPaused(true);
      setQuizStarted(false);
      setQuizTimer(null);

      // Compute partial score so far
      let correctCount = 0;
      questions.forEach(q => {
        if (answers[q._id] === q.correctAnswer) {
          correctCount++;
        }
      });
      // const totalAnswered = Object.keys(answers).length || 0; // Removed unused variable
      const totalQs = questions.length;
      const score = Math.round((correctCount / (totalQs || 1)) * 100);

      const submissionTime = quizStartTime ? 
        Math.floor((new Date().getTime() - quizStartTime.getTime()) / 1000) : 0;

      const reason = triggerViolation?.type === "tab_blur" || triggerViolation?.type === "window_blur"
        ? "Disqualified: left quiz tab/window"
        : "Disqualified due to violation";
      setIsBanned(true);
      setBannedReason(reason);

      const participantData = {
        ...participant!,
        answers,
        correctAnswers: correctCount,
        totalQuestions: totalQs,
        score,
        completedAt: new Date().toISOString(),
        submissionTime,
        quizStartTime: quizStartTime?.toISOString(),
        violationCount,
        violations,
        banned: true,
        bannedReason: reason,
        bannedAt: new Date().toISOString(),
      };

      // Ensure we only submit once
      if (!participant) return;

      await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(participantData),
      });
      // Clear participant to prevent re-submission loops
      setParticipant(null);

      alert("You have been disqualified for switching away from the quiz. Your participation is recorded.");

      // Lock UI
      setQuizResult({
        correctAnswers: correctCount,
        totalQuestions: totalQs,
        score,
        submissionTime,
        isWinner: false,
      });
    } catch (e) {
      console.error("Failed to auto-submit on violation", e);
    }
  }, [questions, answers, participant, quizStartTime, violationCount, violations]);

  const handleQuizTimeout = useCallback(async () => {
    // Auto submit when time runs out
    if (questions.length > 0) {
      setIsSubmitting(true);
      try {
        // Calculate score
        let correctCount = 0;
        questions.forEach(q => {
          if (answers[q._id] === q.correctAnswer) {
            correctCount++;
          }
        });
        
        const score = Math.round((correctCount / questions.length) * 100);
        
        // Calculate submission time
        const submissionTime = quizStartTime ? 
          Math.floor((new Date().getTime() - quizStartTime.getTime()) / 1000) : 0;

        // Submit participant data
        const participantData = {
          ...participant!,
          answers,
          correctAnswers: correctCount,
          totalQuestions: questions.length,
          score,
          completedAt: new Date().toISOString(),
          submissionTime,
          quizStartTime: quizStartTime?.toISOString(),
          violationCount,
          violations,
        };

        const response = await fetch("/api/participants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(participantData),
        });

        if (response.ok) {
          // Get ranking and winner information
          const allParticipants = await fetch("/api/participants").then(r => r.json());
          const sortedParticipants = allParticipants.sort((a: { score?: number }, b: { score?: number }) => (b.score || 0) - (a.score || 0));
          const rank = sortedParticipants.findIndex((p: { email: string }) => p.email === participant!.email) + 1;
          
          // Find current participant's winner status
          const currentParticipant = allParticipants.find((p: { email: string }) => p.email === participant!.email);

          setQuizResult({
            correctAnswers: correctCount,
            totalQuestions: questions.length,
            score,
            rank,
            isWinner: currentParticipant?.isWinner || false,
            winnerCategory: currentParticipant?.winnerCategory,
            submissionTime
          });
        }
      } catch (error) {
        console.error("Failed to submit quiz:", error);
        alert("Time's up! Quiz submitted automatically.");
      } finally {
        setIsSubmitting(false);
        setQuizStarted(false);
        setQuizTimer(null);
      }
    }
  }, [questions, answers, participant, quizStartTime, violationCount, violations]);

  useEffect(() => {
    fetchQuestions();
    fetchConfig();
  }, []);

  useEffect(() => {
    if (quizConfig.timerEnabled && quizConfig.quizStartTime) {
      const timer = setInterval(() => {
        updateTimer();
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [quizConfig, updateTimer]);

  // Quiz timer effect
  useEffect(() => {
    if (quizStarted && quizTimer !== null) {
      const timer = setInterval(() => {
        setQuizTimer(prev => {
          if (prev === null || prev <= 0) {
            // Time's up - auto submit quiz
            handleQuizTimeout();
            return 0;
          }
          if (isPaused) return prev;
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [quizStarted, quizTimer, isPaused, handleQuizTimeout]);

  // Anti-cheat: detect tab switch / blur, DISQUALIFY and auto-submit immediately
  useEffect(() => {
    if (!quizStarted) return;
    const handleVisibility = () => {
      if (document.hidden) {
        const v = { type: "tab_blur", at: new Date().toISOString(), details: "Tab or window hidden" };
        setViolations(prev => [...prev, v]);
        setViolationCount(c => c + 1);
        disqualifyAndSubmit(v);
      }
    };
    const handleBlur = () => {
      const v = { type: "window_blur", at: new Date().toISOString(), details: "Window lost focus" };
      setViolations(prev => [...prev, v]);
      setViolationCount(c => c + 1);
      disqualifyAndSubmit(v);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [quizStarted, disqualifyAndSubmit]);

  async function fetchQuestions() {
    try {
      console.log("Fetching questions...");
      const response = await fetch("/api/questions");
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Questions fetched:", data);
      // Use all active questions as returned by the API
      setQuestions(data);
    } catch (error) {
      console.error("Failed to fetch questions:", error);
      // Set empty array so loading stops
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchConfig() {
    try {
      const response = await fetch("/api/config");
      const data = await response.json();
      setQuizConfig({
        quizStartTime: data.quizStartTime,
        quizEndTime: data.quizEndTime,
        isActive: data.isActive,
        timerEnabled: data.timerEnabled,
      });
    } catch (error) {
      console.error("Failed to fetch config:", error);
    }
  }

  // Check if quiz is currently available (within time window)
  function isQuizAvailable() {
    if (!quizConfig.timerEnabled || !quizConfig.quizStartTime) {
      return quizConfig.isActive; // Use manual active state if timer not enabled
    }
    
    const now = new Date().getTime();
    const startTime = new Date(quizConfig.quizStartTime).getTime();
    const endTime = quizConfig.quizEndTime ? new Date(quizConfig.quizEndTime).getTime() : null;
    
    // Quiz is available if it has started and hasn't ended
    return now >= startTime && (!endTime || now <= endTime);
  }

  const current = questions[stepIndex];
  const total = questions.length;
  const isLast = stepIndex === total - 1;

  // Don't render quiz if no questions are loaded
  if (questions.length === 0) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
          <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8">
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                <span className="ml-3 text-neutral-700">Loading quiz...</span>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-6xl mb-4">📝</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">No Questions Available</h1>
                <p className="text-neutral-600 mb-6">The quiz administrator needs to add questions first.</p>
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-200 mb-6">
                  <h3 className="font-semibold text-emerald-800 mb-2">For Administrators:</h3>
                  <div className="text-sm text-emerald-700 space-y-1">
                    <div>1. Go to <strong>/admin</strong> page</div>
                    <div>2. Create questions with categories</div>
                    <div>3. Ensure questions are active</div>
                    <div>4. Refresh this page</div>
                  </div>
                </div>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Refresh Page
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  function handleSelect(optionId: string) {
    if (current) {
      setAnswers(prev => ({ ...prev, [current._id]: optionId }));
    }
  }

  async function handleNext() {
    if (!current || !answers[current._id]) return;
    
    if (isLast) {
      setIsSubmitting(true);
      try {
        // Calculate score
        let correctCount = 0;
        questions.forEach(q => {
          if (answers[q._id] === q.correctAnswer) {
            correctCount++;
          }
        });
        
        const score = Math.round((correctCount / total) * 100);
        
        // Calculate submission time
        const submissionTime = quizStartTime ? 
          Math.floor((new Date().getTime() - quizStartTime.getTime()) / 1000) : 0;

        // Submit participant data
        const participantData = {
          ...participant!,
          answers,
          correctAnswers: correctCount,
          totalQuestions: total,
          score,
          completedAt: new Date().toISOString(),
          submissionTime,
          quizStartTime: quizStartTime?.toISOString(),
          violationCount,
          violations,
        };

        const response = await fetch("/api/participants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(participantData),
        });

        if (response.ok) {
          // Get ranking and winner information
          const allParticipants = await fetch("/api/participants").then(r => r.json());
          const sortedParticipants = allParticipants.sort((a: { score?: number }, b: { score?: number }) => (b.score || 0) - (a.score || 0));
          const rank = sortedParticipants.findIndex((p: { email: string }) => p.email === participant!.email) + 1;
          
          // Find current participant's winner status
          const currentParticipant = allParticipants.find((p: { email: string }) => p.email === participant!.email);

          setQuizResult({
            correctAnswers: correctCount,
            totalQuestions: total,
            score,
            rank,
            isWinner: currentParticipant?.isWinner || false,
            winnerCategory: currentParticipant?.winnerCategory,
            submissionTime
          });
        } else {
          // Handle duplicate participant error
          const errorData = await response.json();
          if (response.status === 409 && (errorData.code === "DUPLICATE_EMAIL" || errorData.code === "DUPLICATE_PHONE")) {
            setFormError(errorData.error || "You have already participated in this quiz with this email address. Each participant can only attend once.");
            // Reset to participant form
            setParticipant(null);
            setForm({ name: "", email: "", phone: "" });
            setStepIndex(0);
            setAnswers({});
            return;
          } else {
            throw new Error(errorData.error || "Failed to submit quiz");
          }
        }
      } catch (error) {
        console.error("Failed to submit quiz:", error);
        alert("Failed to submit quiz. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    setStepIndex(i => Math.min(i + 1, total - 1));
  }

  function handleBack() {
    setStepIndex(i => Math.max(i - 1, 0));
  }

  function handleClose() {
    setStepIndex(0);
    setAnswers({});
    setParticipant(null);
    setQuizResult(null);
  }

  // Removed unused handleRestart function

  async function handleDownloadCertificate() {
    if (!participant?.email) {
      alert("Unable to download certificate. Participant information not found.");
      return;
    }

    setIsDownloadingCertificate(true);
    setShowDownloadSuccess(false);

    try {
      const response = await fetch("/api/certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: participant.email }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate certificate");
      }

      // Create blob from response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `quiz-certificate-${participant.name.replace(/\s+/g, '-')}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      // Show success animation
      setShowDownloadSuccess(true);
      
      // Hide success animation after 3 seconds
      setTimeout(() => {
        setShowDownloadSuccess(false);
      }, 3000);
      
    } catch (error) {
      console.error("Error downloading certificate:", error);
      alert("Failed to download certificate. Please try again.");
    } finally {
      setIsDownloadingCertificate(false);
    }
  }

  async function checkDuplicateParticipant(email: string, phone: string): Promise<boolean> {
    try {
      const response = await fetch("/api/participants");
      const participants = await response.json();
      
      const existingByEmail = participants.find((p: { email: string }) => p.email === email);
      const existingByPhone = participants.find((p: { phone: string }) => p.phone === phone);
      
      if (existingByEmail) {
        setFormError("You have already participated in this quiz with this email address. Each participant can only attend once.");
        return true;
      }
      
      if (existingByPhone) {
        setFormError("You have already participated in this quiz with this phone number. Each participant can only attend once.");
        return true;
      }
      
      return false;
    } catch (error) {
      console.error("Error checking duplicate participant:", error);
      return false;
    }
  }

  async function handleFormSubmit() {
    const email = form.email.trim();
    const phone = form.phone.trim();
    const name = form.name.trim();
    
    // Check for duplicates before starting quiz
    const isDuplicate = await checkDuplicateParticipant(email, phone);
    if (isDuplicate) {
      return;
    }
    
    setParticipant({ name, email, phone });
    setShowInstructions(true);
  }

  function handleStartQuiz() {
    setShowInstructions(false);
    setQuizStarted(true);
    setQuizTimer(20 * 60); // 20 minutes in seconds
    setQuizStartTime(new Date()); // Record quiz start time
  }

  if (loading) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
          <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
              <span className="ml-3 text-neutral-700">Loading quiz...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show countdown timer if quiz is not available and timer is enabled
  if (quizConfig.timerEnabled && !isQuizAvailable() && timeLeft) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-bounceIn">
              <div className="text-center">
                <div className="text-6xl mb-4">⏰</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Quiz Starting Soon!</h1>
                <p className="text-neutral-600 mb-6">The quiz will begin at the scheduled time</p>
                
                {/* Quiz Details */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-200 mb-6">
                  <h3 className="font-semibold text-emerald-800 mb-2">📋 Quiz Information</h3>
                  <div className="text-sm text-emerald-700 space-y-1">
                    <div><strong>Total Questions:</strong> {questions.length}</div>
                    <div><strong>Question Type:</strong> Multiple Choice (4 options each)</div>
                    <div><strong>Duration:</strong> {quizConfig.quizEndTime ? 
                      `${Math.round((new Date(quizConfig.quizEndTime).getTime() - new Date(quizConfig.quizStartTime!).getTime()) / (1000 * 60))} minutes` : 
                      'No time limit'
                    }</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-3 sm:p-4 border border-emerald-200">
                    <div className="text-2xl sm:text-3xl font-bold text-emerald-700">{timeLeft.days}</div>
                    <div className="text-xs sm:text-sm text-emerald-600">Days</div>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 sm:p-4 border border-blue-200">
                    <div className="text-2xl sm:text-3xl font-bold text-blue-700">{timeLeft.hours}</div>
                    <div className="text-xs sm:text-sm text-blue-600">Hours</div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-3 sm:p-4 border border-purple-200">
                    <div className="text-2xl sm:text-3xl font-bold text-purple-700">{timeLeft.minutes}</div>
                    <div className="text-xs sm:text-sm text-purple-600">Minutes</div>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-3 sm:p-4 border border-orange-200">
                    <div className="text-2xl sm:text-3xl font-bold text-orange-700">{timeLeft.seconds}</div>
                    <div className="text-xs sm:text-sm text-orange-600">Seconds</div>
                  </div>
                </div>
                
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200 mb-6">
                  <div className="text-sm text-emerald-800">
                    <strong>Quiz Start Time:</strong><br />
                    {new Date(quizConfig.quizStartTime!).toLocaleString()}
                  </div>
                  {quizConfig.quizEndTime && (
                    <div className="text-sm text-emerald-800 mt-2">
                      <strong>Quiz End Time:</strong><br />
                      {new Date(quizConfig.quizEndTime).toLocaleString()}
                    </div>
                  )}
                </div>
                
                <div className="mt-6">
                  <button
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    Refresh Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show quiz ended message if timer is enabled and quiz has ended
  if (quizConfig.timerEnabled && quizConfig.quizEndTime && new Date().getTime() > new Date(quizConfig.quizEndTime).getTime()) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-bounceIn">
              <div className="text-center">
                <div className="text-6xl mb-4">⏰</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Quiz Has Ended</h1>
                <p className="text-neutral-600 mb-6">Thank you for your participation!</p>
                
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200 mb-6">
                  <div className="text-sm text-emerald-800">
                    <strong>Quiz Period:</strong><br />
                    {new Date(quizConfig.quizStartTime!).toLocaleString()} - {new Date(quizConfig.quizEndTime!).toLocaleString()}
                  </div>
                </div>
                
                <div className="mt-6">
                  <button
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    Refresh Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show quiz not available message if timer is enabled but no start time is set
  if (quizConfig.timerEnabled && !quizConfig.quizStartTime) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-bounceIn">
              <div className="text-center">
                <div className="text-6xl mb-4">📅</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Quiz Not Scheduled</h1>
                <p className="text-neutral-600 mb-6">Please check back later for quiz availability</p>
                
                <div className="mt-6">
                  <button
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    Refresh Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (quizResult) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-bounceIn">
              <div className="text-center">
                <div className="text-6xl mb-4">🎉</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Quiz Complete!</h1>
                <p className="text-neutral-600 mb-6">Great job, {participant?.name}!</p>
                
                {/* Simple Final Result */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-6 border border-emerald-200 mb-6">
                  <div className="text-center">
                    <div className="text-4xl mb-3">🏆</div>
                    <h2 className="text-xl font-bold text-emerald-800 mb-2">Final Result</h2>
                    <p className="text-emerald-700 text-sm mb-3">
                      Thank you for participating in the quiz!
                    </p>
                    
                    {/* Winner Announcement */}
                    <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200 mb-4">
                      <div className="text-center">
                        <div className="text-2xl mb-2">🎉</div>
                        <h3 className="text-lg font-bold text-yellow-800 mb-1">Winner Announcement</h3>
                        <p className="text-yellow-700 text-sm">
                          We will announce the winner soon!
                        </p>
                      </div>
                    </div>
                    
                    {quizResult.submissionTime && (
                      <div className="bg-white/70 rounded-lg p-3 border border-emerald-200">
                        <div className="text-sm text-emerald-600 mb-1">Quiz Completion Time</div>
                        <div className="text-lg font-bold text-emerald-800">
                          {Math.floor(quizResult.submissionTime / 60)}:{(quizResult.submissionTime % 60).toString().padStart(2, '0')}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isBanned && (
                  <div className="bg-red-50 rounded-xl p-6 border border-red-200 mb-6">
                    <div className="text-center">
                      <div className="text-4xl mb-3">⛔</div>
                      <h2 className="text-xl font-bold text-red-700 mb-2">Disqualified</h2>
                      <p className="text-red-700 text-sm mb-3">
                        {bannedReason || 'You were disqualified due to a violation.'}
                      </p>
                      {violationCount > 0 && (
                        <div className="bg-white/80 rounded-lg p-3 border border-red-200 text-left">
                          <div className="text-xs text-red-700 mb-2 font-semibold">Recent violations</div>
                          <ul className="text-xs text-red-700 space-y-1 max-h-28 overflow-auto">
                            {violations.slice(-5).reverse().map((v, i) => (
                              <li key={i}>• {v.type} @ {new Date(v.at).toLocaleTimeString()}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="mt-6 flex gap-3">
                  {!isBanned && (
                    <button
                      onClick={handleDownloadCertificate}
                      disabled={isDownloadingCertificate}
                      className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-400 text-white font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
                    >
                      {isDownloadingCertificate ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <span>📜</span>
                          <span>Download Certificate</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    onClick={handleClose}
                    className="px-4 py-2 rounded-xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-all duration-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Download Success Animation Overlay
  if (showDownloadSuccess) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        {/* Confetti Animation */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 animate-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'][Math.floor(Math.random() * 5)],
                animationDelay: `${Math.random() * 0.5}s`,
                animationDuration: `${1.5 + Math.random() * 1}s`
              }}
            />
          ))}
        </div>
        
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center animate-downloadSuccess shadow-2xl border border-emerald-200">
          <div className="text-6xl mb-4 animate-bounce">🎉</div>
          <h2 className="text-2xl font-bold text-emerald-700 mb-2">Certificate Downloaded!</h2>
          <p className="text-neutral-600 mb-6">
            Your quiz certificate has been successfully downloaded to your device.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-lg p-3">
            <svg className="w-5 h-5 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span>Check your Downloads folder</span>
          </div>
        </div>
      </div>
    );
  }

  // Show instruction card
  if (showInstructions) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-bounceIn">
              <div className="text-center">
                <div className="text-6xl mb-4">📋</div>
                <h1 className="text-2xl font-bold text-neutral-900 mb-2">Quiz Instructions</h1>
                <p className="text-neutral-600 mb-6">Welcome, {participant?.name}! Please read the instructions carefully.</p>
                
                {/* Quiz Rules */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-200 mb-6 text-left">
                  <h3 className="font-semibold text-emerald-800 mb-3">📝 Quiz Rules</h3>
                  <div className="text-sm text-emerald-700 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">⏰</span>
                      <span><strong>Time Limit:</strong> 20 minutes total</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">📊</span>
                      <span><strong>Questions:</strong> {questions.length} questions total</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">🏷️</span>
                      <span><strong>Categories:</strong> 4 different categories</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">✅</span>
                      <span><strong>Format:</strong> Multiple choice (4 options each)</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">🔄</span>
                      <span><strong>Navigation:</strong> You can go back to previous questions</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-600">⚡</span>
                      <span><strong>Auto-submit:</strong> Quiz will auto-submit when time runs out</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-red-600">⛔</span>
                      <span className="text-red-700"><strong>Disqualification:</strong> Switching tabs/apps or leaving this window will immediately disqualify you and auto-submit your attempt.</span>
                    </div>
                  </div>
                </div>

                {/* Category Information */}
                <div className="bg-white/70 rounded-xl p-4 border border-emerald-100 mb-6">
                  <h3 className="font-semibold text-neutral-800 mb-3">🏷️ Question Categories</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    {['വിവാഹം', 'കുടുംബം', 'ഖുർആൻ', 'ജനറൽ'].map((category, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 bg-emerald-50 rounded-lg">
                        <span className="text-emerald-600 font-bold">{index + 1}.</span>
                        <span className="text-neutral-700">{category}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => setShowInstructions(false)}
                    className="px-4 py-2 rounded-xl border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-50 transition-all duration-200"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleStartQuiz}
                    className="flex-1 px-5 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                  >
                    Start Quiz
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center p-4 sm:p-6">
        {/* Background elements */}
        <div className="absolute inset-0 md:hidden">
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
        </div>
        <div
          className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%]"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          }}
        >
          <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
        </div>
        
        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
        <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
        <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
        
        {/* Decorative elements */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl z-10 mr-0 lg:mr-12 xl:mr-20">
          <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
            <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div className="text-xs tracking-wide text-emerald-700 font-medium">Get started</div>
              </div>

              <h1 className="mt-2 text-xl font-semibold text-neutral-900 leading-snug">Welcome</h1>
              <p className="text-sm text-neutral-600 mt-1">Please share your details to begin the quiz.</p>

              {formError && (
                <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
                  {formError}
                </div>
              )}

              <div className="mt-6 space-y-4">
                <div>
                  <label className="text-xs text-neutral-600">Name</label>
                  <input 
                    className="mt-1 w-full border border-emerald-100 rounded-xl px-3 py-2.5 bg-white/80 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200" 
                    placeholder="e.g. Mikdad" 
                    value={form.name} 
                    onChange={e=>setForm(f=>({ ...f, name: e.target.value }))} 
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-600">Email</label>
                  <input 
                    className="mt-1 w-full border border-emerald-100 rounded-xl px-3 py-2.5 bg-white/80 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200" 
                    placeholder="you@example.com" 
                    type="email" 
                    value={form.email} 
                    onChange={e=>setForm(f=>({ ...f, email: e.target.value }))} 
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-600">Phone</label>
                  <input 
                    className="mt-1 w-full border border-emerald-100 rounded-xl px-3 py-2.5 bg-white/80 text-neutral-900 placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all duration-200" 
                    placeholder="e.g. +1 555 0123" 
                    value={form.phone} 
                    onChange={e=>setForm(f=>({ ...f, phone: e.target.value }))} 
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={handleFormSubmit}
                  disabled={!form.name || !form.email || !form.phone}
                  className="px-5 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium disabled:opacity-50 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Start quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_100%,#ffffff_0%,#f6fff9_45%,#eafbf3_85%)] flex items-center justify-center lg:justify-end p-4 sm:p-6"
      onMouseMove={(e) => {
        if (typeof window !== "undefined" && window.innerWidth >= 1024) {
          const { innerWidth, innerHeight } = window;
          const x = (e.clientX - innerWidth / 2) / (innerWidth / 2);
          const y = (e.clientY - innerHeight / 2) / (innerHeight / 2);
          setParallax({ x, y });
        }
      }}
    >
      {/* Background elements */}
      <div className="absolute inset-0 md:hidden">
        <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-center opacity-100 select-none pointer-events-none" />
      </div>
      <div
        className="hidden md:block absolute inset-y-0 left-0 w-full md:w-[65%] lg:w-[55%] xl:w-[50%] will-change-transform"
        style={{
          transform: `translate3d(${parallax.x * 10}px, ${parallax.y * 6}px, 0) scale(1.08)`,
          transition: "transform 120ms linear",
          WebkitMaskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
          maskImage: "linear-gradient(to right, black 70%, rgba(0,0,0,0) 100%)",
        }}
      >
        <Image src="/mosque-final.png" alt="Background scene" fill priority className="object-cover object-left-top opacity-100 select-none pointer-events-none" />
      </div>
      
      {/* Overlays */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-900/40 via-emerald-900/20 to-transparent" />
      <div className="pointer-events-none absolute inset-0 md:hidden bg-gradient-to-b from-emerald-900/20 via-transparent to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-600/30 via-transparent to-transparent mix-blend-multiply" />
      <div className="pointer-events-none absolute inset-0 opacity-15 [background:radial-gradient(rgba(16,185,129,0.15)_1px,transparent_1px)] [background-size:18px_18px] mix-blend-overlay" />
      
      {/* Decorative elements */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-emerald-400/40 to-teal-500/30 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[360px] rounded-full bg-gradient-to-br from-lime-300/30 to-emerald-400/20 blur-3xl animate-[pulse_7s_ease-in-out_infinite]" />

      <div className="relative w-full max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl z-10 mr-0 lg:mr-12 xl:mr-20">
        <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-[28px] bg-white/10 backdrop-blur-sm shadow-sm" />
        <div className="relative rounded-[28px] p-[1px] bg-gradient-to-br from-emerald-400/50 via-emerald-300/30 to-emerald-200/20 shadow-[0_24px_60px_-22px_rgba(0,0,0,0.35)]">
          <div className="rounded-[27px] bg-white/85 backdrop-blur-xl border border-emerald-100 p-6 sm:p-8 lg:p-10 min-h-[460px]">
            <div className="flex items-center justify-between">
              <div className="flex gap-2 w-full max-w-[220px]" aria-label="progress">
                {questions.map((q, idx) => (
                  <span
                    key={q._id}
                    className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      idx < stepIndex
                        ? "bg-emerald-600"
                        : idx === stepIndex
                        ? "bg-emerald-700"
                        : "bg-emerald-200"
                    }`}
                  />
                ))}
              </div>
              {/* Quiz Timer */}
              {quizStarted && quizTimer !== null && (
                <div className="flex items-center gap-2 bg-gradient-to-r from-red-50 to-orange-50 px-3 py-1 rounded-full border border-red-200">
                  <span className="text-red-600">⏰</span>
                  <span className="text-sm font-bold text-red-700">
                    {Math.floor(quizTimer / 60)}:{(quizTimer % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              )}
              <button
                onClick={handleClose}
                aria-label="Close"
                className="h-7 w-7 grid place-items-center rounded-full hover:bg-neutral-100 text-neutral-500 transition-colors duration-200"
              >
                ×
              </button>
            </div>

            <div className="mt-6 text-xs tracking-wide text-neutral-500 font-medium">
              {`QUESTION ${String(stepIndex + 1).padStart(2, "0")}`}
            </div>
            {/* Category Display */}
            {current && current.category && (
              <div className="mt-2 inline-block px-3 py-1 bg-gradient-to-r from-emerald-100 to-teal-100 rounded-full border border-emerald-200">
                <span className="text-xs font-medium text-emerald-700">🏷️ {current.category}</span>
              </div>
            )}
            <h1 className="mt-2 text-xl font-semibold text-neutral-900 leading-snug">
              {current && current.title}
            </h1>
            {current && current.subtitle && (
              <p className="mt-4 text-xs uppercase text-neutral-600">{current.subtitle}</p>
            )}

            <div className="mt-6 space-y-3">
              {current && current.options && current.options.map((option, index) => {
                const selected = answers[current._id] === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex items-center gap-3 rounded-2xl border px-3 py-3 cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
                      selected
                        ? "bg-emerald-50 border-emerald-200 ring-2 ring-emerald-300/60"
                        : "bg-white/70 border-emerald-100 hover:bg-white"
                    }`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <input
                      type="radio"
                      name={`q-${current._id}`}
                      className="h-4 w-4 accent-emerald-600"
                      checked={selected}
                      onChange={() => handleSelect(option.id)}
                    />
                    <span className="text-sm text-neutral-800">{option.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={handleBack}
                disabled={stepIndex === 0}
                className="px-4 py-2 text-sm text-neutral-700 hover:text-neutral-900 disabled:text-neutral-300 transition-colors duration-200"
              >
                Back
              </button>

              <button
                onClick={handleNext}
                disabled={!current || !answers[current._id] || isSubmitting}
                className="px-5 py-2 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-400 text-neutral-900 font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
              >
                {isSubmitting ? "Submitting..." : isLast ? "Finish" : "Next"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}