import { useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { Mate } from '../components/Mate';
import { copyTextSafely, openDialogflowChat } from '../utils/dialogflowControls';

interface ChatPageProps {
  pendingQuestion?: string | null;
  onConsumePendingQuestion?: () => void;
  onOpenChat: () => Promise<boolean>;
}

const STUDENT_SUGGESTED_QUESTIONS = [
  'Which companies are currently hiring?',
  'Am I eligible for FinEdge with 7.2 CGPA?',
  'When is the TechNova aptitude test?',
] as const;

export function ChatPage({
  pendingQuestion,
  onConsumePendingQuestion,
  onOpenChat,
}: ChatPageProps) {
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [copiedQuestion, setCopiedQuestion] = useState<string | null>(null);
  const [chatUnavailableNote, setChatUnavailableNote] = useState(false);
  const [isOpeningChat, setIsOpeningChat] = useState(false);
  const [isBotThinking, setIsBotThinking] = useState(false);

  const isMateThinking = isOpeningChat || isBotThinking;

  useEffect(() => {
    const onThinkingEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ thinking?: boolean }>;
      setIsBotThinking(Boolean(customEvent.detail?.thinking));
    };
    window.addEventListener('placemate-df-thinking', onThinkingEvent);
    return () => {
      window.removeEventListener('placemate-df-thinking', onThinkingEvent);
    };
  }, []);

  const triggerOpenChat = async () => {
    setChatUnavailableNote(false);
    setIsOpeningChat(true);
    const opened = await onOpenChat();
    window.setTimeout(() => setIsOpeningChat(false), 650);
    if (!opened) {
      setChatUnavailableNote(true);
    }
  };

  useEffect(() => {
    if (pendingQuestion) {
      setSelectedQuestion(pendingQuestion);
      setIsOpeningChat(true);
      void copyTextSafely(pendingQuestion).then((copied) => {
        if (copied) {
          setCopiedQuestion(pendingQuestion);
        }
      });
      void openDialogflowChat().then((opened) => {
        window.setTimeout(() => setIsOpeningChat(false), 650);
        if (!opened) setChatUnavailableNote(true);
      });
      onConsumePendingQuestion?.();
    }
  }, [pendingQuestion, onConsumePendingQuestion]);

  const handleStartChatClick = () => {
    void triggerOpenChat();
  };

  const handleQuestionAndOpen = (question: string) => {
    setSelectedQuestion(question);
    setChatUnavailableNote(false);
    setIsOpeningChat(true);

    // Open the real Dialogflow Messenger synchronously within the user click gesture
    const openPromise = onOpenChat();

    // Copy question safely if clipboard access is available
    void copyTextSafely(question).then((copied) => {
      if (copied) {
        setCopiedQuestion(question);
        window.setTimeout(() => {
          setCopiedQuestion((curr) => (curr === question ? null : curr));
        }, 2500);
      } else {
        setCopiedQuestion(null);
      }
    });

    void openPromise.then((opened) => {
      window.setTimeout(() => setIsOpeningChat(false), 650);
      if (!opened) {
        setChatUnavailableNote(true);
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Clean Student-Facing Buddy System Header */}
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#14213D]/10 pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
            Ask Mate
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#14213D] sm:text-4xl">
            Chat with PlaceMate
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
            Your placement questions, answered instantly—ask about hiring companies, CGPA cutoffs,
            test timings, or interview prep.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartChatClick}
          className="buddy-pill-btn inline-flex min-h-[44px] self-start items-center gap-2 whitespace-nowrap bg-[var(--college-accent)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)] sm:self-auto"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>Start Chatting</span>
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Mate Chat Experience Card */}
        <div className="lg:col-span-7">
          <section
            aria-label="Start a conversation with PlaceMate"
            className="overflow-hidden rounded-[22px] border-2 border-[#14213D] bg-[#FFF8EC] shadow-[4px_4px_0_#14213D]"
          >
            {/* Forest Title Bar with Mate Badge Avatar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#14213D] bg-[#1F7A5C] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] bg-[#CFF3E0] shadow-[2px_2px_0_#14213D]">
                  <Mate mood={isMateThinking ? 'thinking' : 'happy'} size={34} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold leading-tight text-white">
                    Mate
                  </h2>
                  <p className="text-xs font-medium text-[#CFF3E0]">
                    Your PlaceMate buddy
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#14213D] bg-[#FFF8EC] px-3 py-1 font-mono text-[11px] font-bold text-[#14213D]">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isMateThinking ? 'bg-[#FF7A66]' : 'bg-[#1F7A5C]'
                  }`}
                />
                <span>{isMateThinking ? 'Thinking...' : 'Ready to chat'}</span>
              </span>
            </div>

            {/* Cream Chat Body: Welcome Bubble + 3 Pill Chips + Selected User Bubble + Thinking Mate */}
            <div className="space-y-5 bg-[#FFF8EC] p-5 sm:p-6">
              {/* Mate Welcome Bot Bubble (White with 2px Ink Border) */}
              <div className="flex items-end gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] bg-[#CFF3E0]">
                  <Mate mood="happy" size={28} animated={false} />
                </div>
                <div className="max-w-lg rounded-[18px] rounded-bl-[4px] border-2 border-[#14213D] bg-white px-4 py-3.5 text-sm leading-relaxed text-[#14213D] shadow-[2px_2px_0_#14213D]">
                  <p className="font-display text-sm font-extrabold text-[#1F7A5C]">
                    Hey there! I&apos;m Mate
                  </p>
                  <p className="mt-1">
                    I&apos;m here to help you navigate campus placements without the stress. Tap one
                    of the questions below or open the chat to ask me anything about open roles,
                    CGPA cutoffs, schedules, or interview prep.
                  </p>
                </div>
              </div>

              {/* 3 Suggested Questions as Rounded Pill Chips */}
              <div className="pl-0 sm:pl-[52px]">
                <p className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#14213D]/75">
                  Try asking Mate
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {STUDENT_SUGGESTED_QUESTIONS.map((question) => {
                    const isCopied = copiedQuestion === question;
                    return (
                      <button
                        key={question}
                        type="button"
                        onClick={() => handleQuestionAndOpen(question)}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#14213D] px-4 py-2 text-left text-xs font-bold transition-all duration-150 hover:-translate-y-0.5 sm:text-sm ${
                          isCopied
                            ? 'bg-[#C8F169] text-[#14213D] shadow-[2px_2px_0_#14213D]'
                            : 'bg-white text-[#14213D] shadow-[2px_2px_0_#14213D] hover:bg-[#CFF3E0]'
                        }`}
                      >
                        <span>{question}</span>
                        {isCopied && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Question Shown as a Forest User Bubble with White Text */}
              {selectedQuestion && (
                <div className="space-y-3 pt-1">
                  <div className="flex justify-end">
                    <div className="max-w-md rounded-[18px] rounded-br-[4px] border-2 border-[#14213D] bg-[#1F7A5C] px-4 py-3 text-sm font-medium leading-relaxed text-white shadow-[2px_2px_0_#14213D]">
                      {selectedQuestion}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleQuestionAndOpen(selectedQuestion)}
                      className={`buddy-pill-btn inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap px-4 py-1.5 text-xs font-bold ${
                        copiedQuestion === selectedQuestion
                          ? 'bg-[#C8F169] text-[#14213D]'
                          : 'bg-white text-[#14213D] hover:bg-[#CFF3E0]'
                      }`}
                    >
                      {copiedQuestion === selectedQuestion ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied — paste in chat</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy &amp; Open Chat</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Thinking-Mood Mate Bubble with Animated Dots while waiting for a live reply */}
              {isBotThinking && (
                <div className="flex items-end gap-3" role="status" aria-live="polite">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] bg-[#CFF3E0]">
                    <Mate mood="thinking" size={28} />
                  </div>
                  <div className="inline-flex items-center gap-2.5 rounded-[18px] rounded-bl-[4px] border-2 border-[#14213D] bg-white px-4 py-3 shadow-[2px_2px_0_#14213D]">
                    <span className="font-display text-xs font-extrabold text-[#14213D]">
                      Mate is thinking
                    </span>
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="buddy-thinking-dot h-2 w-2 rounded-full bg-[#1F7A5C]" />
                      <span className="buddy-thinking-dot buddy-thinking-dot-2 h-2 w-2 rounded-full bg-[#1F7A5C]" />
                      <span className="buddy-thinking-dot buddy-thinking-dot-3 h-2 w-2 rounded-full bg-[#1F7A5C]" />
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="border-t-2 border-[#14213D] bg-white px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleStartChatClick}
                  className="buddy-pill-btn inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
                >
                  <MessageSquareText className="h-4 w-4" />
                  <span>Start Chatting</span>
                </button>

                <p className="text-xs font-medium text-[#14213D]/75">
                  Or tap the Mate badge in the bottom-right corner anytime.
                </p>
              </div>

              {chatUnavailableNote && (
                <p
                  role="status"
                  className="mt-3 rounded-xl border border-[#FF7A66] bg-[#FFD9D2]/60 px-3.5 py-2 text-xs font-semibold text-[#8F2412]"
                >
                  PlaceMate chat is still loading. You can also tap the Mate icon in the
                  bottom-right corner once it appears.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Friendly Student Guide on Topics Mate Covers */}
        <aside aria-label="How PlaceMate helps students" className="lg:col-span-5">
          <div className="rounded-[22px] border-2 border-[#14213D] bg-white p-6 shadow-[4px_4px_0_#14213D] sm:p-7">
            <h2 className="font-display text-xl font-extrabold text-[#14213D]">
              How Mate can help you
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
              Ask natural, everyday questions to find placement details quickly before deadlines and
              interviews.
            </p>

            <ul className="mt-6 space-y-4 border-t-2 border-dashed border-[#14213D]/15 pt-6">
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14213D] bg-[#CFF3E0] text-[#1F7A5C] shadow-[2px_2px_0_#14213D]">
                  <Briefcase className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14213D]">
                    Companies &amp; Job Roles
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#14213D]/75">
                    Discover which companies are hiring, available full-time and internship roles,
                    packages, and job locations.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14213D] bg-[#C8F169]/75 text-[#14213D] shadow-[2px_2px_0_#14213D]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14213D]">
                    CGPA &amp; Eligibility Criteria
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#14213D]/75">
                    Check minimum CGPA requirements for specific companies and clarify campus
                    placement policies.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14213D] bg-[#CFF3E0] text-[#1F7A5C] shadow-[2px_2px_0_#14213D]">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14213D]">
                    Recruitment Schedules
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#14213D]/75">
                    Look up dates, timings, and venues for Pre-Placement Talks, aptitude tests, and
                    interview rounds.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#14213D] bg-[#FFD9D2] text-[#8F2412] shadow-[2px_2px_0_#14213D]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-[#14213D]">
                    Documents &amp; Interview Preparation
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#14213D]/75">
                    Get checklists for required interview documents, registration steps, and
                    company-specific preparation tips.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
