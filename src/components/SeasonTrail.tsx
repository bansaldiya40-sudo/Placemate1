import { Mate } from './Mate';

const SEASON_STAGES = [
  'Registered',
  'Eligible',
  'Applications',
  'Interviews',
  'Offers',
] as const;

interface SeasonTrailProps {
  /** Zero-based index of the current placement stage (0 = Registered) */
  currentStageIndex?: number;
}

/**
 * Slim "Season Trail" progress strip persisted across pages.
 * Currently rendered as a static decorative indicator at the starting stage
 * because student registration/application progression state is not yet stored.
 */
export function SeasonTrail({ currentStageIndex = 0 }: SeasonTrailProps) {
  const safeIndex = Math.max(0, Math.min(SEASON_STAGES.length - 1, currentStageIndex));

  return (
    <div
      aria-label="Placement Season Trail"
      className="border-b border-[#14213D]/10 bg-[#FFF8EC]/90"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
        <span className="hidden shrink-0 font-display text-xs font-extrabold tracking-tight text-[#14213D]/70 sm:inline">
          Season Trail
        </span>

        <ol className="flex flex-1 items-center justify-between gap-2 sm:justify-start sm:gap-3">
          {SEASON_STAGES.map((stage, idx) => {
            const isCurrent = idx === safeIndex;
            const isPast = idx < safeIndex;

            return (
              <li
                key={stage}
                aria-current={isCurrent ? 'step' : undefined}
                className="flex shrink-0 items-center gap-2 sm:gap-3"
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold transition-colors ${
                    isCurrent
                      ? 'border-[1.5px] border-[#14213D] bg-[#C8F169] text-[#14213D] shadow-[2px_2px_0_#14213D]'
                      : isPast
                        ? 'bg-[#CFF3E0] text-[#14213D]'
                        : 'text-[#14213D]/75'
                  }`}
                >
                  {isCurrent && (
                    <Mate
                      mood="happy"
                      size={16}
                      animated={false}
                      label="Current placement stage marker"
                    />
                  )}
                  <span className="whitespace-nowrap">{stage}</span>
                </span>

                {idx < SEASON_STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="h-[2px] w-4 rounded-full bg-[#14213D]/15 sm:w-6"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
