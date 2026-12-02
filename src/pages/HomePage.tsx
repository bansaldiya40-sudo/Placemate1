import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
} from 'lucide-react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { CountUpNumber } from '../components/CountUpNumber';
import { Mate } from '../components/Mate';
import type { PageId } from '../components/Navbar';
import { DEMO_SCHEDULE } from '../data/placementData';
import { useCompanies } from '../hooks/useCompanies';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  onQuickChatQuestion: (question: string) => void;
}

interface MissionItem {
  id: string;
  label: string;
  targetPage: PageId;
  actionLabel: string;
}

export function HomePage({ onNavigate, onQuickChatQuestion }: HomePageProps) {
  const { companies } = useCompanies();
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});
  const [confettiKeys, setConfettiKeys] = useState<Record<string, number>>({});

  // Compute live counts strictly from loaded placement data
  const { openDrivesCount, daysToNextDeadline, upcomingEventsCount, nextTestCompany } =
    useMemo(() => {
      const openDrives = companies.filter((c) => c.status === 'Open');
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      let nearestDays: number | null = null;
      for (const drive of openDrives) {
        if (!drive.deadlineIso) continue;
        const parsed = new Date(`${drive.deadlineIso}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) continue;
        const diffDays = Math.ceil(
          (parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays >= 0 && (nearestDays === null || diffDays < nearestDays)) {
          nearestDays = diffDays;
        }
      }

      const firstScheduleEvent = DEMO_SCHEDULE[0];

      return {
        openDrivesCount: openDrives.length,
        daysToNextDeadline: nearestDays,
        upcomingEventsCount: DEMO_SCHEDULE.length,
        nextTestCompany: firstScheduleEvent?.company ?? null,
      };
    }, [companies]);

  const missions: MissionItem[] = useMemo(
    () => [
      {
        id: 'eligibility',
        label: 'Check your eligibility',
        targetPage: 'eligibility',
        actionLabel: 'Open eligibility checker',
      },
      {
        id: 'prep-test',
        label: nextTestCompany
          ? `Prep for the ${nextTestCompany} test`
          : 'Prep for an upcoming test',
        targetPage: 'schedule',
        actionLabel: 'View recruitment calendar',
      },
      {
        id: 'resume',
        label: 'Update your resume',
        targetPage: 'resources',
        actionLabel: 'Open resume guidelines',
      },
    ],
    [nextTestCompany]
  );

  const toggleMission = (missionId: string) => {
    setCompletedMissions((prev) => {
      const nextChecked = !prev[missionId];
      if (nextChecked) {
        setConfettiKeys((keys) => ({
          ...keys,
          [missionId]: (keys[missionId] ?? 0) + 1,
        }));
      }
      return { ...prev, [missionId]: nextChecked };
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      {/* Hero Section: Left Greeting + Headline + CTAs | Right Mate + Real-Data Stickers */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8"
      >
        {/* Left Column */}
        <div className="lg:col-span-6">
          {/* Mate Speech-Bubble Greeting */}
          <div className="buddy-bubble max-w-lg rounded-[20px] px-6 py-4">
            <p className="text-[15px] font-medium leading-[1.45] text-[#14213D] sm:text-base">
              {openDrivesCount > 0 ? (
                <>
                  Hey there!{' '}
                  <strong className="font-bold">
                    <CountUpNumber value={openDrivesCount} />
                  </strong>{' '}
                  {openDrivesCount === 1 ? 'campus drive is' : 'campus drives are'} open
                  right now
                  {upcomingEventsCount > 0 ? (
                    <>
                      {' '}
                      and{' '}
                      <strong className="font-bold">
                        <CountUpNumber value={upcomingEventsCount} />
                      </strong>{' '}
                      recruitment {upcomingEventsCount === 1 ? 'event is' : 'events are'}{' '}
                      on the calendar.
                    </>
                  ) : (
                    '.'
                  )}
                </>
              ) : (
                'Hey there! Check your eligibility, review your calendar, or ask Mate anything about campus placements.'
              )}
            </p>
          </div>

          {/* Display Headline */}
          <h1
            id="hero-heading"
            className="mt-8 font-display text-[2.75rem] font-extrabold leading-[1.03] tracking-[-0.02em] text-[#14213D] sm:text-[3.5rem] lg:text-[4rem]"
          >
            Placement season,
            <br />
            with a{' '}
            <span className="relative inline-block text-[var(--college-accent)]">
              buddy.
              <svg
                aria-hidden="true"
                viewBox="0 0 216 14"
                fill="none"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-[10px] w-full sm:h-[12px]"
              >
                <path
                  d="M3 8.5 Q76 5.5 148 8.5"
                  stroke="#FF7A66"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
                <path
                  d="M188 8.5 L210 8.5"
                  stroke="#FF7A66"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          {/* One-Line Subtext */}
          <p className="mt-6 max-w-md text-base leading-[1.5] text-[#14213D]/80 sm:text-[17px]">
            Find hiring companies, check your eligibility and never miss a drive date.
          </p>

          {/* Primary & Secondary Pill Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="buddy-pill-btn inline-flex min-h-[48px] items-center justify-center whitespace-nowrap bg-[var(--college-accent)] px-7 py-3 text-[15px] font-bold text-white hover:bg-[var(--forest-dark)]"
            >
              See my matches
            </button>

            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="buddy-pill-btn inline-flex min-h-[48px] items-center justify-center whitespace-nowrap bg-white px-7 py-3 text-[15px] font-bold text-[#14213D] hover:bg-[#CFF3E0]/50"
            >
              Ask Mate
            </button>
          </div>
        </div>

        {/* Right Column: Large Excited Mate Over Mint Circle + 3 Rotated Stickers */}
        <div className="flex items-center justify-center lg:col-span-6">
          <div className="relative flex h-[320px] w-full max-w-[320px] items-center justify-center sm:h-[380px] sm:max-w-[380px]">
            {/* Soft Mint Backdrop Circle */}
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full bg-[#CFF3E0]"
            />

            {/* Large Excited Mate Mascot */}
            <div className="relative z-10 -mt-2">
              <Mate
                mood="excited"
                size={215}
                className="w-[185px] sm:w-[220px]"
                label="Mate looking excited for placement season"
              />
            </div>

            {/* Sticker 1 (Top-Left, Lime): Open Drives Count */}
            {openDrivesCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="buddy-sticker absolute left-0 top-10 z-20 -rotate-6 rounded-[14px] bg-[#C8F169] px-4 py-2 text-xs font-extrabold text-[#14213D] transition-transform duration-150 hover:-rotate-3 hover:scale-[1.03] sm:left-1 sm:top-12 sm:text-sm"
              >
                <CountUpNumber value={openDrivesCount} /> open{' '}
                {openDrivesCount === 1 ? 'drive' : 'drives'}
              </button>
            )}

            {/* Sticker 2 (Right, Coral): Earliest Closing Deadline */}
            {daysToNextDeadline !== null && (
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="buddy-sticker absolute right-0 top-[44%] z-20 rotate-6 rounded-[14px] bg-[#FF7A66] px-4 py-2 text-xs font-extrabold text-[#14213D] transition-transform duration-150 hover:rotate-3 hover:scale-[1.03] sm:-right-2 sm:text-sm"
              >
                {daysToNextDeadline === 0 ? (
                  'Closing today'
                ) : (
                  <>
                    Closing in <CountUpNumber value={daysToNextDeadline} />{' '}
                    {daysToNextDeadline === 1 ? 'day' : 'days'}
                  </>
                )}
              </button>
            )}

            {/* Sticker 3 (Bottom-Left, White): Upcoming Drive Events */}
            {upcomingEventsCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="buddy-sticker absolute bottom-6 left-2 z-20 rotate-2 rounded-[14px] bg-white px-4 py-2 text-xs font-extrabold text-[#14213D] transition-transform duration-150 hover:rotate-0 hover:scale-[1.03] sm:bottom-8 sm:left-4 sm:text-sm"
              >
                <CountUpNumber value={upcomingEventsCount} />{' '}
                {upcomingEventsCount === 1 ? 'drive' : 'drives'} on calendar
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Today's Mission Row: 3 Checkable Task Cards with Confetti Celebration */}
      <section aria-labelledby="mission-heading" className="mt-14 lg:mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="mission-heading"
            className="font-display text-lg font-extrabold text-[#14213D] sm:text-xl"
          >
            Today&apos;s mission
          </h2>
          <span className="font-mono text-xs font-bold text-[#14213D]/75 tabular-nums">
            {Object.values(completedMissions).filter(Boolean).length} of {missions.length}{' '}
            done
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {missions.map((mission) => {
            const isChecked = Boolean(completedMissions[mission.id]);
            const burstKey = confettiKeys[mission.id] ?? 0;

            return (
              <div
                key={mission.id}
                className={`buddy-mission-card relative flex min-h-[72px] items-center justify-between gap-3 px-5 py-4 ${
                  isChecked ? 'bg-[#FFFDF8]' : 'bg-white'
                }`}
              >
                <ConfettiBurst burstKey={burstKey} />

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleMission(mission.id)}
                  className="flex min-h-[44px] flex-1 items-center gap-3.5 text-left"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] transition-colors duration-150 ${
                      isChecked ? 'bg-[#C8F169]' : 'bg-white'
                    }`}
                  >
                    {isChecked && (
                      <Check className="h-4 w-4 text-[#14213D]" strokeWidth={3} />
                    )}
                  </span>

                  <span
                    className={`text-[15px] font-bold leading-snug transition-colors ${
                      isChecked
                        ? 'text-[#14213D]/70 line-through'
                        : 'text-[#14213D]'
                    }`}
                  >
                    {mission.label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate(mission.targetPage)}
                  aria-label={mission.actionLabel}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#14213D]/75 transition-colors hover:bg-[#CFF3E0]/60 hover:text-[#14213D]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Explore Your Toolkit: Clean 4-Card Buddy System Grid */}
      <section aria-labelledby="toolkit-heading" className="mt-16 lg:mt-20">
        <div className="max-w-xl">
          <h2
            id="toolkit-heading"
            className="font-display text-2xl font-extrabold text-[#14213D] sm:text-[32px]"
          >
            Everything for campus drives, in one calm spot.
          </h2>
          <p className="mt-2 text-base text-[#14213D]/75">
            Jump straight into open roles, quick CGPA checks, upcoming tests, or prep checklists.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('opportunities')}
            className="buddy-card buddy-card-lift flex flex-col justify-between p-6 text-left"
          >
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#14213D] bg-[#CFF3E0] text-[#14213D]">
                <Briefcase className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-extrabold text-[#14213D]">
                Jobs &amp; Internships
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
                Compare packages, locations, and minimum CGPA across visiting companies.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--college-accent)]">
              Browse jobs <ArrowRight className="h-4 w-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('eligibility')}
            className="buddy-card buddy-card-lift flex flex-col justify-between p-6 text-left"
          >
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#14213D] bg-[#C8F169] text-[#14213D]">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-extrabold text-[#14213D]">
                Can I apply?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
                Enter your CGPA once and instantly see which campus cutoffs you clear.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--college-accent)]">
              Check CGPA <ArrowRight className="h-4 w-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="buddy-card buddy-card-lift flex flex-col justify-between p-6 text-left"
          >
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#14213D] bg-[#FFD9D2] text-[#14213D]">
                <CalendarDays className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-extrabold text-[#14213D]">
                Drive Calendar
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
                Never miss a Pre-Placement Talk, aptitude test, or interview slot.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--college-accent)]">
              See calendar <ArrowRight className="h-4 w-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="buddy-card buddy-card-lift flex flex-col justify-between p-6 text-left"
          >
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#14213D] bg-[#FFF8EC] text-[#14213D]">
                <BookOpen className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-extrabold text-[#14213D]">
                Prep &amp; Policies
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
                Resume rules, document checklists, and campus guidelines made clear.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--college-accent)]">
              Open guides <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      </section>

      {/* Ask Mate Quick Prompt Strip */}
      <section
        aria-label="Quick questions for Mate"
        className="buddy-card mt-16 flex flex-col items-start justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-8"
      >
        <div className="flex items-center gap-5">
          <Mate mood="happy" size={64} className="hidden sm:inline-block" />
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#14213D] sm:text-2xl">
              Got a quick placement question?
            </h2>
            <p className="mt-1 text-sm text-[#14213D]/75">
              Tap a prompt below or open Mate for instant help with drives and cutoffs.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {[
                'Which companies are currently hiring?',
                'When is the TechNova aptitude test?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onQuickChatQuestion(prompt)}
                  className="min-h-[40px] rounded-full border-2 border-[#14213D]/25 bg-[#FFF8EC] px-4 py-2 text-xs font-bold text-[#14213D] transition-colors hover:border-[#14213D] hover:bg-[#CFF3E0]/60"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('chat')}
          className="buddy-pill-btn inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
        >
          Ask Mate
        </button>
      </section>
    </div>
  );
}
