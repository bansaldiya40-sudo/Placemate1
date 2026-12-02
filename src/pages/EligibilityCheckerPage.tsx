import { type CSSProperties, type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { CountUpNumber } from '../components/CountUpNumber';
import { Mate, type MateMood } from '../components/Mate';
import type { CompanyOpportunity } from '../data/placementData';
import { useCompanies } from '../hooks/useCompanies';

interface EligibilityCheckerPageProps {
  initialCompanyId?: string;
  onAskEligibilityInChat: (question: string) => void;
}

interface EligibilityResult {
  company: CompanyOpportunity;
  studentCgpa: number;
  meetsCgpa: boolean;
  difference: number;
}

export function EligibilityCheckerPage({
  initialCompanyId,
  onAskEligibilityInChat,
}: EligibilityCheckerPageProps) {
  const { companies, loading, error, refresh } = useCompanies();
  const [cgpaInput, setCgpaInput] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId || '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<EligibilityResult | null>(null);
  const [resultRenderKey, setResultRenderKey] = useState(0);
  const [confettiBurstKey, setConfettiBurstKey] = useState(0);

  useEffect(() => {
    if (companies.length === 0) return;

    if (initialCompanyId && companies.some((c) => c.id === initialCompanyId)) {
      setSelectedCompanyId(initialCompanyId);
      setResult(null);
      setValidationError(null);
      return;
    }

    if (!selectedCompanyId || !companies.some((c) => c.id === selectedCompanyId)) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [initialCompanyId, companies, selectedCompanyId]);

  const handleCheckSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = cgpaInput.trim();

    if (!raw) {
      setValidationError('Please enter your current CGPA (for example, 7.4).');
      setResult(null);
      return;
    }

    const parsed = Number(raw);
    if (Number.isNaN(parsed)) {
      setValidationError('Please enter a valid numeric CGPA value.');
      setResult(null);
      return;
    }

    if (parsed < 0 || parsed > 10) {
      setValidationError('CGPA must be between 0.0 and 10.0 on the standard 10-point scale.');
      setResult(null);
      return;
    }

    const company = companies.find((c) => c.id === selectedCompanyId);
    if (!company) {
      setValidationError('Please select a valid company from the list.');
      setResult(null);
      return;
    }

    setValidationError(null);
    setResult({
      company,
      studentCgpa: parsed,
      meetsCgpa: parsed >= company.minCgpa,
      difference: Number((parsed - company.minCgpa).toFixed(2)),
    });
    setResultRenderKey((k) => k + 1);
    if (companies.some((c) => parsed >= c.minCgpa)) {
      setConfettiBurstKey((k) => k + 1);
    }
  };

  const handleReset = () => {
    setCgpaInput('');
    setValidationError(null);
    setResult(null);
  };

  // Derive quick-try preset chips safely from the live loaded companies
  const quickTryPresets = useMemo(() => {
    return companies.slice(0, 2).map((company, idx) => {
      const sampleCgpa =
        idx === 0
          ? Math.min(10, Math.max(5.5, Number((company.minCgpa + 0.5).toFixed(1))))
          : Math.min(10, Math.max(5.0, Number((company.minCgpa - 0.3).toFixed(1))));
      return {
        id: company.id,
        cgpa: sampleCgpa.toFixed(1),
        label: `Try ${sampleCgpa.toFixed(1)} CGPA · ${company.company}`,
      };
    });
  }, [companies]);

  // Presentational derivations for Mate mood, progress ring, and "almost" encouragement
  const eligibleCompaniesCount = result
    ? companies.filter((c) => result.studentCgpa >= c.minCgpa).length
    : 0;

  const isAlmostForSelected = Boolean(
    result && !result.meetsCgpa && Math.abs(result.difference) <= 0.6
  );

  const mateMood: MateMood = result
    ? result.meetsCgpa
      ? 'excited'
      : 'worried'
    : cgpaInput.trim().length > 0
      ? 'thinking'
      : 'happy';

  // Progress ring geometry (r = 42, circumference ≈ 263.89)
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringRatio = result
    ? result.company.minCgpa > 0
      ? Math.max(0, Math.min(1, result.studentCgpa / result.company.minCgpa))
      : 1
    : 0;
  const ringTargetOffset = ringCircumference * (1 - ringRatio);
  const ringColor = result
    ? result.meetsCgpa
      ? '#1F7A5C'
      : isAlmostForSelected
        ? '#FF7A66'
        : '#8F2412'
    : '#1F7A5C';

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b-2 border-[#14213D]/10 pb-6">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
          Eligibility Check
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#14213D] sm:text-4xl">
          Can I apply?
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
          Pop in your CGPA and pick a drive — Mate will check cutoffs across campus in a
          second.
        </p>
      </div>

      {/* Main Two-Column Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Big Friendly Input Card with Mate Beside It */}
        <section
          aria-labelledby="checker-form-heading"
          className="buddy-card p-6 sm:p-7 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="checker-form-heading"
                className="font-display text-xl font-extrabold text-[#14213D]"
              >
                Your CGPA check
              </h2>
              <p className="mt-1 text-xs font-medium text-[#14213D]/75">
                Standard 10.0-point scale against published cutoffs.
              </p>
            </div>

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#CFF3E0]">
              <Mate
                mood={mateMood}
                size={64}
                label={`Mate feeling ${mateMood}`}
              />
            </div>
          </div>

          <form onSubmit={handleCheckSubmit} noValidate className="mt-6 space-y-5">
            {/* Big Friendly CGPA Field */}
            <div>
              <label
                htmlFor="cgpa-input"
                className="block text-sm font-bold text-[#14213D]"
              >
                Your Current CGPA
              </label>
              <div className="relative mt-2">
                <input
                  id="cgpa-input"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  inputMode="decimal"
                  value={cgpaInput}
                  onChange={(e) => {
                    setCgpaInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="7.40"
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={validationError ? 'cgpa-error' : 'cgpa-hint'}
                  className={`h-16 w-full rounded-[18px] border-2 px-5 pr-16 font-display text-3xl font-extrabold tabular-nums text-[#14213D] placeholder:text-[#14213D]/30 transition-colors ${
                    validationError
                      ? 'border-[#8F2412] bg-[#FFD9D2]/40'
                      : 'border-[#14213D] bg-[#FFF8EC] focus:bg-white'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#14213D]/55"
                >
                  / 10
                </span>
              </div>

              {validationError ? (
                <p
                  id="cgpa-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#8F2412]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{validationError}</span>
                </p>
              ) : (
                <p id="cgpa-hint" className="mt-1.5 text-xs text-[#14213D]/75">
                  Enter any value between 0.0 and 10.0.
                </p>
              )}
            </div>

            {/* Company Selector Pill */}
            <div>
              <label
                htmlFor="company-select"
                className="block text-sm font-bold text-[#14213D]"
              >
                Company Name
              </label>
              <select
                id="company-select"
                value={selectedCompanyId}
                disabled={companies.length === 0}
                onChange={(e) => {
                  setSelectedCompanyId(e.target.value);
                  setResult(null);
                }}
                className="mt-2 h-12 w-full rounded-full border-2 border-[#14213D]/30 bg-white px-4 text-sm font-bold text-[#14213D] transition-colors hover:border-[#14213D] disabled:opacity-60"
              >
                {companies.length === 0 ? (
                  <option value="">
                    {loading ? 'Loading live companies...' : 'No companies available'}
                  </option>
                ) : (
                  companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.company} — {company.role} ({company.status})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Pill Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={companies.length === 0}
                className="buddy-pill-btn inline-flex min-h-[48px] flex-1 items-center justify-center bg-[var(--college-accent)] px-6 py-3 text-sm font-bold text-white hover:bg-[var(--forest-dark)] disabled:opacity-60"
              >
                Check my eligibility
              </button>

              {(cgpaInput || result) && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="buddy-pill-btn inline-flex min-h-[48px] items-center justify-center gap-1.5 bg-white px-4 py-3 text-sm font-bold text-[#14213D] hover:bg-[#CFF3E0]/50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </form>

          {/* Mandatory Eligibility Disclaimer */}
          <div className="mt-6 rounded-2xl border border-[#14213D]/15 bg-[#FFF8EC] p-4 text-xs leading-relaxed text-[#14213D]/85">
            <p className="font-bold text-[#14213D]">Good to know</p>
            <p className="mt-1">
              Meeting a company’s minimum CGPA alone does{' '}
              <span className="font-bold text-[#14213D]">
                not guarantee final eligibility
              </span>
              . Programme/branch rules, active backlogs, 10th/12th scores, attendance
              norms, and company-specific shortlisting criteria may also apply.
            </p>
          </div>
        </section>

        {/* Right Column: Animated Result Panel */}
        <section aria-live="polite" className="lg:col-span-7">
          {loading && companies.length === 0 ? (
            <div className="buddy-card flex h-full flex-col justify-center p-8">
              <div className="mx-auto buddy-skeleton h-28 w-28 rounded-full" />
              <div className="mx-auto mt-6 buddy-skeleton h-6 w-56" />
              <div className="mx-auto mt-3 buddy-skeleton h-4 w-72" />
              <div className="mt-6 flex justify-center gap-3">
                <div className="buddy-skeleton h-10 w-40 rounded-full" />
                <div className="buddy-skeleton h-10 w-40 rounded-full" />
              </div>
            </div>
          ) : error && companies.length === 0 ? (
            <div
              role="alert"
              className="buddy-card flex h-full flex-col items-center justify-center p-8 text-center"
            >
              <Mate
                mood="worried"
                size={112}
                label="Mate looking worried because live company cutoffs could not load"
              />
              <h2 className="mt-5 font-display text-2xl font-extrabold text-[#14213D]">
                Couldn&apos;t load company cutoffs right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14213D]/75">
                {error}
              </p>
              <button
                type="button"
                onClick={() => {
                  void refresh(true);
                }}
                className="buddy-pill-btn mt-6 inline-flex min-h-[46px] items-center gap-2 bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Try again</span>
              </button>
            </div>
          ) : companies.length === 0 ? (
            <div className="buddy-card flex h-full flex-col items-center justify-center p-8 text-center">
              <Mate
                mood="thinking"
                size={112}
                label="Mate thinking because no campus drives are available to check"
              />
              <h2 className="mt-5 font-display text-2xl font-extrabold text-[#14213D]">
                No campus drives available yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14213D]/75">
                Once drives are added to the placement sheet, you can check your CGPA
                eligibility across every company here.
              </p>
              <button
                type="button"
                onClick={() => {
                  void refresh(true);
                }}
                className="buddy-pill-btn mt-6 inline-flex min-h-[46px] items-center gap-2 bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Refresh drives</span>
              </button>
            </div>
          ) : !result ? (
            <div className="buddy-card flex h-full flex-col items-center justify-center p-8 text-center">
              <div className="flex h-36 w-36 items-center justify-center rounded-full bg-[#CFF3E0]">
                <Mate
                  mood="happy"
                  size={112}
                  label="Mate ready to check your eligibility"
                />
              </div>
              <h2 className="mt-5 font-display text-2xl font-extrabold text-[#14213D]">
                Let&apos;s see where you shine!
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14213D]/75">
                Type your CGPA on the left and pick any company — Mate will check your
                match and show every drive you qualify for or are close to reaching.
              </p>

              {quickTryPresets.length > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  {quickTryPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const company = companies.find((c) => c.id === preset.id);
                        if (!company) return;
                        setCgpaInput(preset.cgpa);
                        setSelectedCompanyId(preset.id);
                        setValidationError(null);
                        const val = Number(preset.cgpa);
                        setResult({
                          company,
                          studentCgpa: val,
                          meetsCgpa: val >= company.minCgpa,
                          difference: Number((val - company.minCgpa).toFixed(2)),
                        });
                        setResultRenderKey((k) => k + 1);
                        if (companies.some((c) => val >= c.minCgpa)) {
                          setConfettiBurstKey((k) => k + 1);
                        }
                      }}
                      className="min-h-[44px] rounded-full border-2 border-[#14213D]/25 bg-[#FFF8EC] px-4 py-2 text-xs font-bold text-[#14213D] transition-colors hover:border-[#14213D] hover:bg-[#CFF3E0]/60"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div key={resultRenderKey} className="buddy-page-enter space-y-6">
              {/* Primary Verdict Card with Progress Ring, Mood-Reactive Mate & Confetti */}
              <div className="relative overflow-hidden rounded-[20px] border-2 border-[#14213D] bg-white p-6 shadow-[3px_3px_0_#14213D] sm:p-7">
                <ConfettiBurst burstKey={confettiBurstKey} />

                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  {/* Animated Progress Ring + Mood-Reactive Mate */}
                  <div className="flex shrink-0 items-center gap-4">
                    <div className="relative flex h-28 w-28 items-center justify-center">
                      <svg
                        viewBox="0 0 100 100"
                        className="h-28 w-28 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r={ringRadius}
                          fill="none"
                          stroke="#FFF8EC"
                          strokeWidth="10"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r={ringRadius}
                          fill="none"
                          stroke="rgba(20, 33, 61, 0.12)"
                          strokeWidth="10"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r={ringRadius}
                          fill="none"
                          stroke={ringColor}
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          style={
                            {
                              '--ring-circumference': ringCircumference,
                              '--ring-target': ringTargetOffset,
                              strokeDashoffset: ringTargetOffset,
                            } as CSSProperties
                          }
                          className="buddy-ring-progress"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-display text-xl font-extrabold tabular-nums text-[#14213D]">
                          {result.studentCgpa.toFixed(2)}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-[#14213D]/75">
                          min {result.company.minCgpa.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="sm:hidden">
                      <Mate
                        mood={result.meetsCgpa ? 'excited' : 'worried'}
                        size={74}
                        label={
                          result.meetsCgpa
                            ? 'Mate excited about your eligibility match'
                            : 'Mate cheering you on'
                        }
                      />
                    </div>
                  </div>

                  {/* Verdict Copy (Warm & Motivating) */}
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-flex items-center rounded-full border-[1.5px] border-[#14213D] px-3 py-0.5 text-xs font-extrabold ${
                        result.meetsCgpa
                          ? 'bg-[#C8F169] text-[#14213D]'
                          : isAlmostForSelected
                            ? 'bg-[#FFD9D2] text-[#8F2412]'
                            : 'bg-[#E8E2D6] text-[#14213D]/80'
                      }`}
                    >
                      {result.meetsCgpa
                        ? 'ELIGIBLE · CUTOFF CLEARED'
                        : isAlmostForSelected
                          ? `ALMOST · ${Math.abs(result.difference).toFixed(2)} CGPA AWAY`
                          : 'NOT THIS CUTOFF YET'}
                    </span>

                    <h2 className="mt-2 font-display text-2xl font-extrabold text-[#14213D]">
                      {result.company.company} — {result.company.role}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#14213D]/85">
                      {result.meetsCgpa ? (
                        <>
                          Nice work! Your CGPA of{' '}
                          <strong className="font-mono tabular-nums text-[#14213D]">
                            {result.studentCgpa.toFixed(2)}
                          </strong>{' '}
                          clears {result.company.company}’s minimum of{' '}
                          <strong className="font-mono tabular-nums text-[#14213D]">
                            {result.company.minCgpa.toFixed(1)}
                          </strong>{' '}
                          (
                          {result.difference > 0
                            ? `+${result.difference.toFixed(2)} above cutoff`
                            : 'right on the mark'}
                          ).
                        </>
                      ) : isAlmostForSelected ? (
                        <>
                          So close — you’re just{' '}
                          <strong className="font-mono tabular-nums text-[#8F2412]">
                            {Math.abs(result.difference).toFixed(2)}
                          </strong>{' '}
                          CGPA shy of {result.company.company}’s{' '}
                          <strong className="font-mono tabular-nums text-[#14213D]">
                            {result.company.minCgpa.toFixed(1)}
                          </strong>{' '}
                          cutoff! Keep going — check out the drives below where you
                          already clear the mark.
                        </>
                      ) : (
                        <>
                          You’re{' '}
                          <strong className="font-mono tabular-nums text-[#14213D]">
                            {Math.abs(result.difference).toFixed(2)}
                          </strong>{' '}
                          below {result.company.company}’s{' '}
                          <strong className="font-mono tabular-nums text-[#14213D]">
                            {result.company.minCgpa.toFixed(1)}
                          </strong>{' '}
                          cutoff right now — and that’s totally okay. Every placement
                          season has multiple paths; check your matches below or ask Mate
                          for other great-fit roles.
                        </>
                      )}
                    </p>

                    {result.company.status === 'Closed' && (
                      <p className="mt-2.5 text-xs font-bold text-[#8F2412]">
                        Heads up: applications for {result.company.company} are currently
                        closed for this cycle.
                      </p>
                    )}
                  </div>

                  {/* Desktop Mood-Reactive Mate */}
                  <div className="hidden shrink-0 sm:block">
                    <Mate
                      mood={result.meetsCgpa ? 'excited' : 'worried'}
                      size={88}
                      label={
                        result.meetsCgpa
                          ? 'Mate excited about your eligibility match'
                          : 'Mate cheering you on'
                      }
                    />
                  </div>
                </div>

                {/* Quick Metric Strip & Ask Mate Shortcut */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#14213D]/20 pt-4">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#14213D]">
                    {result.company.packageDisplay && (
                      <span className="rounded-full bg-[#CFF3E0]/60 px-3 py-1 font-mono tabular-nums">
                        {result.company.packageDisplay}
                      </span>
                    )}
                    <span className="rounded-full bg-[#FFF8EC] px-3 py-1">
                      {result.company.status}
                    </span>
                    <span className="text-[#14213D]/75">
                      Eligible for{' '}
                      <strong className="font-mono text-[#14213D]">
                        <CountUpNumber value={eligibleCompaniesCount} /> /{' '}
                        {companies.length}
                      </strong>{' '}
                      drives
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onAskEligibilityInChat(
                        `Am I eligible for ${result.company.company} with ${result.studentCgpa} CGPA?`
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--college-accent)] transition-colors hover:bg-[#CFF3E0]/50 hover:text-[var(--forest-dark)]"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    <span>Ask Mate about {result.company.company} &rarr;</span>
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#14213D]/75">
                  <strong className="text-[#14213D]">Reminder:</strong> CGPA alone
                  does not guarantee final selection.
                  {result.company.additionalNotes ? ` ${result.company.additionalNotes}` : ''}
                </p>
              </div>

              {/* Staggered Company Result Stickers */}
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-extrabold text-[#14213D]">
                    How {result.studentCgpa.toFixed(2)} CGPA stacks up across campus
                  </h3>
                  <span className="text-xs font-bold text-[#14213D]/75">
                    {eligibleCompaniesCount > 0
                      ? `You clear ${eligibleCompaniesCount} ${eligibleCompaniesCount === 1 ? 'cutoff' : 'cutoffs'}!`
                      : 'Keep building — new drives open all season'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {companies.map((company, idx) => {
                    const passes = result.studentCgpa >= company.minCgpa;
                    const gap = Number((company.minCgpa - result.studentCgpa).toFixed(2));
                    const isAlmost = !passes && gap <= 0.6;
                    const isClosed = company.status === 'Closed';
                    const isSelected = company.id === result.company.id;

                    const badgeStyle = isClosed
                      ? {
                          label: passes ? 'CLOSED · MET' : 'CLOSED',
                          className: 'bg-[#E8E2D6] text-[#14213D]/70',
                        }
                      : passes
                        ? {
                            label: 'ELIGIBLE',
                            className: 'bg-[#C8F169] text-[#14213D]',
                          }
                        : isAlmost
                          ? {
                              label: `ALMOST · ${gap.toFixed(2)} away`,
                              className: 'bg-[#FFD9D2] text-[#8F2412]',
                            }
                          : {
                              label: `${gap.toFixed(2)} to go`,
                              className: 'bg-[#E8E2D6] text-[#14213D]/75',
                            };

                    return (
                      <div
                        key={company.id}
                        style={{ animationDelay: `${idx * 65}ms` }}
                        className={`buddy-sticker buddy-sticker-pop flex flex-col justify-between rounded-[16px] bg-white p-4 transition-transform duration-150 hover:-translate-y-0.5 ${
                          isSelected ? 'ring-2 ring-[var(--college-accent)] ring-offset-2 ring-offset-[#FFF8EC]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-display text-base font-extrabold text-[#14213D]">
                              {company.company}
                            </p>
                            <p className="truncate text-xs font-medium text-[#14213D]/75">
                              {company.role}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border border-[#14213D] px-2.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${badgeStyle.className}`}
                          >
                            {badgeStyle.label}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#14213D]/15 pt-2.5 font-mono text-[11px] font-semibold tabular-nums text-[#14213D]/75">
                          <span>Min {company.minCgpa.toFixed(1)} CGPA</span>
                          <span>
                            {company.packageDisplay
                              ? `${company.packageDisplay} · ${company.status}`
                              : company.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
