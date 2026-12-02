import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Clock,
  Copy,
  Flame,
  Globe,
  Info,
  List,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Mate } from '../components/Mate';
import { DEMO_SCHEDULE, type EventMode, type RecruitmentEvent } from '../data/placementData';

type ViewMode = 'list' | 'calendar';

// December 2026 starts on Tuesday (index 2 in Sun-Sat) and has 31 days
const DEC_2026_START_WEEKDAY = 2;
const DEC_2026_DAYS = 31;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MS_PER_DAY = 86_400_000;

function getLocalStartOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function parseIsoDateLocal(dateIso: string): Date {
  const [year, month, day] = dateIso.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function getDaysUntil(dateIso: string, todayStartMs: number): number {
  const eventMs = getLocalStartOfDay(parseIsoDateLocal(dateIso));
  return Math.round((eventMs - todayStartMs) / MS_PER_DAY);
}

function formatCountdown(daysUntil: number): string {
  if (daysUntil === 0) return 'Today';
  if (daysUntil === 1) return 'Tomorrow';
  if (daysUntil > 1) return `in ${daysUntil} days`;
  if (daysUntil === -1) return 'Yesterday';
  return `${Math.abs(daysUntil)} days ago`;
}

function isWithin48Hours(daysUntil: number): boolean {
  return daysUntil >= 0 && daysUntil <= 2;
}

function getWeekdayShort(dateIso: string): string {
  return WEEKDAYS[parseIsoDateLocal(dateIso).getDay()] ?? '';
}

function formatTodayLabel(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getTodayIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface DateGroup {
  dateIso: string;
  date: string;
  dayOfMonth: number;
  monthLabel: string;
  weekday: string;
  daysUntil: number;
  isUrgent: boolean;
  events: RecruitmentEvent[];
}

export function SchedulePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [modeFilter, setModeFilter] = useState<'All' | EventMode>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState<number | null>(16);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayStartMs = useMemo(() => getLocalStartOfDay(today), [today]);
  const todayIso = useMemo(() => getTodayIso(today), [today]);
  const todayLabel = useMemo(() => formatTodayLabel(today), [today]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEMO_SCHEDULE.filter((evt) => {
      const matchesMode = modeFilter === 'All' || evt.mode === modeFilter;
      const matchesSearch =
        !q ||
        evt.company.toLowerCase().includes(q) ||
        evt.activity.toLowerCase().includes(q) ||
        evt.venueOrLink.toLowerCase().includes(q);
      return matchesMode && matchesSearch;
    });
  }, [modeFilter, searchQuery]);

  const eventsByDay = useMemo(() => {
    const map = new Map<number, RecruitmentEvent[]>();
    filteredEvents.forEach((evt) => {
      const existing = map.get(evt.dayOfMonth) || [];
      existing.push(evt);
      map.set(evt.dayOfMonth, existing);
    });
    return map;
  }, [filteredEvents]);

  const groupedTimeline = useMemo<DateGroup[]>(() => {
    const map = new Map<string, DateGroup>();
    const sorted = [...filteredEvents].sort((a, b) => a.dateIso.localeCompare(b.dateIso));

    sorted.forEach((evt) => {
      const existing = map.get(evt.dateIso);
      if (existing) {
        existing.events.push(evt);
      } else {
        const daysUntil = getDaysUntil(evt.dateIso, todayStartMs);
        map.set(evt.dateIso, {
          dateIso: evt.dateIso,
          date: evt.date,
          dayOfMonth: evt.dayOfMonth,
          monthLabel: evt.monthLabel,
          weekday: getWeekdayShort(evt.dateIso),
          daysUntil,
          isUrgent: isWithin48Hours(daysUntil),
          events: [evt],
        });
      }
    });

    return Array.from(map.values());
  }, [filteredEvents, todayStartMs]);

  const todayAnchorIndex = useMemo(() => {
    const idx = groupedTimeline.findIndex((group) => group.dateIso >= todayIso);
    return idx === -1 ? groupedTimeline.length : idx;
  }, [groupedTimeline, todayIso]);

  const hasUrgentEvents = useMemo(
    () => groupedTimeline.some((group) => group.isUrgent),
    [groupedTimeline]
  );

  const handleCopyLocation = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const resetFilters = () => {
    setModeFilter('All');
    setSearchQuery('');
  };

  const selectedDayEvents = selectedDay ? eventsByDay.get(selectedDay) || [] : [];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Compact Buddy System Header with small Mate */}
      <div className="flex flex-col justify-between gap-5 border-b-2 border-[#14213D]/10 pb-6 md:flex-row md:items-end">
        <div className="flex items-start gap-4">
          <div className="hidden shrink-0 rounded-2xl border-2 border-[#14213D] bg-[#CFF3E0] p-1.5 shadow-[3px_3px_0_#14213D] sm:flex">
            <Mate mood="happy" size={44} />
          </div>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
              Recruitment Schedule
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#14213D] sm:text-4xl">
              Drive calendar
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
              Every upcoming talk, aptitude test, and interview slot in one clear timeline.
            </p>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div
          role="group"
          aria-label="Schedule display mode"
          className="inline-flex self-start rounded-full border-2 border-[#14213D] bg-white p-1 shadow-[3px_3px_0_#14213D] md:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              viewMode === 'list'
                ? 'bg-[var(--college-accent)] text-white'
                : 'text-[#14213D]/80 hover:bg-[#CFF3E0]/50 hover:text-[#14213D]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              viewMode === 'calendar'
                ? 'bg-[var(--college-accent)] text-white'
                : 'text-[#14213D]/80 hover:bg-[#CFF3E0]/50 hover:text-[#14213D]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {/* Sample Schedule Notice */}
      <div
        role="note"
        className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#14213D]/15 bg-[#CFF3E0]/45 px-4 py-3 text-sm text-[#14213D]"
      >
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#1F7A5C]">
          <Info className="h-3.5 w-3.5" />
        </span>
        <p className="leading-relaxed">
          <span className="font-bold text-[#14213D]">Sample Campus Schedule:</span> Dates, timings,
          and venues shown below are sample recruitment events for reference. Confirm final slots
          through official Placement Cell notices.
        </p>
      </div>

      {/* Filter Bar */}
      <section
        aria-label="Filter schedule"
        className="buddy-card mt-5 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="schedule-search" className="sr-only">
            Search recruitment events
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14213D]/55" />
          <input
            id="schedule-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, round, or venue..."
            className="h-11 w-full rounded-full border-2 border-[#14213D] bg-[#FFF8EC] pl-11 pr-4 text-sm font-medium text-[#14213D] placeholder:text-[#14213D]/55 transition-colors focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter by mode"
            className="flex flex-wrap items-center gap-2"
          >
            {(['All', 'Online', 'On-Campus', 'Hybrid'] as const).map((mode) => {
              const active = modeFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-full border-2 px-4 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? 'border-[#14213D] bg-[#1F7A5C] text-white shadow-[2px_2px_0_#14213D]'
                      : 'border-[#14213D]/15 bg-white text-[#14213D]/80 hover:border-[#14213D]/40 hover:bg-[#CFF3E0]/35'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {(modeFilter !== 'All' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-dashed border-[#14213D]/30 px-3.5 py-1.5 text-xs font-bold text-[#1F7A5C] transition-colors hover:border-[#1F7A5C] hover:bg-[#CFF3E0]/40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {/* Main Content */}
      {filteredEvents.length === 0 ? (
        <div className="mt-8 rounded-[20px] border-2 border-[#14213D] bg-white px-6 py-12 text-center shadow-[3px_3px_0_#14213D]">
          <div className="mx-auto flex justify-center">
            <Mate mood="thinking" size={64} />
          </div>
          <p className="mt-4 font-display text-xl font-extrabold text-[#14213D]">
            No drives match that filter
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#14213D]/70">
            Try switching back to All modes or clearing your search to view every scheduled
            recruitment activity.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="buddy-pill-btn mt-5 inline-flex min-h-[44px] items-center gap-2 bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Show all events</span>
          </button>
        </div>
      ) : viewMode === 'list' ? (
        /* Clean Week-Style Timeline grouped by date with Today anchor */
        <section aria-label="Weekly drive timeline" className="mt-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14213D]/15 bg-white px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#14213D]">
                {filteredEvents.length} {filteredEvents.length === 1 ? 'drive' : 'drives'} across{' '}
                {groupedTimeline.length} {groupedTimeline.length === 1 ? 'date' : 'dates'}
              </span>
              {hasUrgentEvents && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF7A66] bg-[#FFD9D2] px-3 py-1 font-mono text-xs font-bold text-[#8F2412]">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Highlighted within 48h</span>
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-[#14213D]/75">
              Grouped chronologically by date
            </p>
          </div>

          <div className="relative pl-6 sm:pl-8">
            {/* Continuous vertical timeline rail */}
            <div
              aria-hidden="true"
              className="absolute bottom-4 left-[9px] top-3 w-0.5 border-l-2 border-dashed border-[#14213D]/25 sm:left-[11px]"
            />

            <div className="space-y-8">
              {groupedTimeline.map((group, index) => (
                <div key={group.dateIso} className="space-y-8">
                  {/* "Today" Anchor inserted chronologically */}
                  {index === todayAnchorIndex && <TodayAnchor todayLabel={todayLabel} />}

                  {/* Date Group */}
                  <div className="relative">
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-6 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#14213D] sm:-left-8 sm:h-6 sm:w-6 ${
                        group.isUrgent
                          ? 'bg-[#FF7A66]'
                          : group.daysUntil < 0
                            ? 'bg-[#E8E2D6]'
                            : 'bg-[#CFF3E0]'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          group.isUrgent
                            ? 'bg-white'
                            : group.daysUntil < 0
                              ? 'bg-[#14213D]/50'
                              : 'bg-[#1F7A5C]'
                        }`}
                      />
                    </span>

                    {/* Date Group Header Row */}
                    <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#14213D] px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wide ${
                          group.isUrgent
                            ? 'bg-[#FFD9D2] text-[#8F2412]'
                            : 'bg-[#FFF8EC] text-[#14213D]'
                        }`}
                      >
                        {group.weekday}
                      </span>

                      <h2 className="font-display text-lg font-extrabold tracking-tight text-[#14213D] sm:text-xl">
                        {group.date}
                      </h2>

                      {/* Countdown Chip */}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-mono text-xs font-bold tabular-nums ${
                          group.isUrgent
                            ? 'border-[#FF7A66] bg-[#FFD9D2] text-[#8F2412]'
                            : group.daysUntil < 0
                              ? 'border-[#14213D]/15 bg-[#E8E2D6] text-[#14213D]/70'
                              : 'border-[#14213D]/15 bg-[#CFF3E0] text-[#14213D]'
                        }`}
                      >
                        {group.isUrgent && <Clock className="h-3 w-3" />}
                        <span>{formatCountdown(group.daysUntil)}</span>
                      </span>

                      {group.isUrgent && (
                        <span className="inline-flex items-center rounded-full bg-[#FF7A66] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                          Within 48h
                        </span>
                      )}
                    </div>

                    {/* Event Cards for This Date */}
                    <div className="space-y-3.5">
                      {group.events.map((event) => (
                        <ScheduleRowCard
                          key={event.id}
                          event={event}
                          isUrgent={group.isUrgent}
                          isCopied={copiedId === event.id}
                          onCopy={handleCopyLocation}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              {/* If all scheduled events are in the past, place Today anchor at the end */}
              {todayAnchorIndex === groupedTimeline.length && (
                <TodayAnchor todayLabel={todayLabel} />
              )}
            </div>
          </div>
        </section>
      ) : (
        /* Calendar View restyled in Buddy System */
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Monthly Grid: December 2026 */}
          <div className="rounded-[20px] border-2 border-[#14213D] bg-white p-5 shadow-[3px_3px_0_#14213D] sm:p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#14213D]/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#14213D]">
                  December 2026
                </h2>
                <p className="text-xs text-[#14213D]/75">
                  Tap a highlighted date to inspect drive details
                </p>
              </div>
              <span className="rounded-full border border-[#14213D]/15 bg-[#CFF3E0] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#14213D]">
                {filteredEvents.length} events
              </span>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center font-mono text-xs font-semibold text-[#14213D]/75">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {Array.from({ length: DEC_2026_START_WEEKDAY }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-14 rounded-xl bg-[#FFF8EC]/60" />
              ))}

              {Array.from({ length: DEC_2026_DAYS }).map((_, i) => {
                const dayNum = i + 1;
                const dayEvents = eventsByDay.get(dayNum) || [];
                const hasEvents = dayEvents.length > 0;
                const isSelected = selectedDay === dayNum;
                const dayUrgent =
                  hasEvents &&
                  isWithin48Hours(getDaysUntil(dayEvents[0].dateIso, todayStartMs));

                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDay(dayNum)}
                    className={`flex h-14 flex-col items-center justify-center rounded-xl border-2 text-sm transition-all ${
                      isSelected
                        ? 'border-[#14213D] bg-[var(--college-accent)] text-white shadow-[2px_2px_0_#14213D]'
                        : dayUrgent
                          ? 'border-[#FF7A66] bg-[#FFD9D2]/70 text-[#8F2412] hover:bg-[#FFD9D2]'
                          : hasEvents
                            ? 'border-[#14213D]/25 bg-[#CFF3E0]/75 text-[#14213D] hover:border-[#14213D] hover:bg-[#CFF3E0]'
                            : 'border-transparent bg-[#FFF8EC]/45 text-[#14213D]/75 hover:border-[#14213D]/15 hover:bg-[#FFF8EC]'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold tabular-nums">{dayNum}</span>
                    {hasEvents && (
                      <span
                        className={`mt-1 max-w-full truncate px-1 text-[10px] font-bold ${
                          isSelected
                            ? 'text-[#C8F169]'
                            : dayUrgent
                              ? 'text-[#8F2412]'
                              : 'text-[#1F7A5C]'
                        }`}
                      >
                        {dayEvents[0].company}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Detail Drawer */}
          <div className="rounded-[20px] border-2 border-[#14213D] bg-white p-6 shadow-[3px_3px_0_#14213D] lg:col-span-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
              Selected Date
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold text-[#14213D]">
              {selectedDay ? `${selectedDay} December 2026` : 'Pick a date'}
            </h3>

            {selectedDayEvents.length === 0 ? (
              <div className="mt-6 border-t border-[#14213D]/10 pt-6">
                <p className="text-sm text-[#14213D]/75">
                  No recruitment activities are scheduled on this date.
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#14213D]/75">
                  Dates with drives:{' '}
                  <span className="font-mono font-semibold text-[#14213D]">
                    {Array.from(eventsByDay.keys())
                      .sort((a, b) => a - b)
                      .map((d) => `Dec ${d}`)
                      .join(', ')}
                  </span>
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5 border-t border-[#14213D]/10 pt-5">
                {selectedDayEvents.map((evt) => {
                  const evtDays = getDaysUntil(evt.dateIso, todayStartMs);
                  const evtUrgent = isWithin48Hours(evtDays);

                  return (
                    <div
                      key={evt.id}
                      className={`space-y-3 rounded-2xl border-2 p-4 ${
                        evtUrgent
                          ? 'border-[#FF7A66] bg-[#FFF4F1]'
                          : 'border-[#14213D]/15 bg-[#FFF8EC]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#1F7A5C]">
                          <span>{evt.company}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{evt.mode}</span>
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                            evtUrgent
                              ? 'border-[#FF7A66] bg-[#FFD9D2] text-[#8F2412]'
                              : 'border-[#14213D]/15 bg-[#CFF3E0] text-[#14213D]'
                          }`}
                        >
                          {formatCountdown(evtDays)}
                        </span>
                      </div>

                      <h4 className="font-display text-base font-extrabold text-[#14213D]">
                        {evt.activity}
                      </h4>

                      <div className="space-y-1.5 text-sm text-[#14213D]/80">
                        <p className="flex items-center gap-2 font-mono text-xs font-semibold tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#1F7A5C]" />
                          <span>{evt.time}</span>
                        </p>
                        <p className="flex items-start gap-2 text-xs leading-relaxed">
                          {evt.isLink ? (
                            <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F7A5C]" />
                          ) : (
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F7A5C]" />
                          )}
                          <span className="break-all font-medium text-[#14213D]">
                            {evt.venueOrLink}
                          </span>
                        </p>
                      </div>

                      {evt.notes && (
                        <p className="text-xs leading-relaxed text-[#14213D]/70">{evt.notes}</p>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyLocation(evt.id, evt.venueOrLink)}
                        className={`buddy-pill-btn inline-flex min-h-[40px] items-center gap-1.5 px-4 py-1.5 text-xs font-bold ${
                          copiedId === evt.id
                            ? 'bg-[#C8F169] text-[#14213D]'
                            : 'bg-white text-[#14213D] hover:bg-[#CFF3E0]/50'
                        }`}
                      >
                        {copiedId === evt.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>{evt.isLink ? 'Copy Meeting Link' : 'Copy Venue'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TodayAnchor({ todayLabel }: { todayLabel: string }) {
  return (
    <div
      role="status"
      aria-label={`Today anchor: ${todayLabel}`}
      className="relative flex items-center gap-3 py-1"
    >
      {/* Solid anchor dot on the timeline rail */}
      <span
        aria-hidden="true"
        className="absolute -left-6 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#14213D] bg-[#C8F169] sm:-left-8 sm:h-6 sm:w-6"
      >
        <span className="h-2 w-2 rounded-full bg-[#14213D]" />
      </span>

      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#14213D] bg-[#C8F169] px-3.5 py-1 font-mono text-xs font-bold text-[#14213D] shadow-[2px_2px_0_#14213D]">
        <span>Today</span>
        <span aria-hidden="true">&middot;</span>
        <span>{todayLabel}</span>
      </span>

      <div
        aria-hidden="true"
        className="h-0 flex-1 border-t-2 border-dashed border-[#1F7A5C]/45"
      />
    </div>
  );
}

interface ScheduleRowCardProps {
  event: RecruitmentEvent;
  isUrgent: boolean;
  isCopied: boolean;
  onCopy: (id: string, value: string) => void;
}

function ScheduleRowCard({ event, isUrgent, isCopied, onCopy }: ScheduleRowCardProps) {
  const modeChipStyle =
    event.mode === 'Online'
      ? 'bg-[#CFF3E0] text-[#14213D] border-[#14213D]/20'
      : event.mode === 'On-Campus'
        ? 'bg-[#C8F169]/70 text-[#14213D] border-[#14213D]/20'
        : 'bg-[#FFF8EC] text-[#14213D] border-[#14213D]/25';

  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-[18px] border-2 p-5 transition-all duration-200 hover:-translate-y-1 sm:flex-row sm:items-center sm:p-6 ${
        isUrgent
          ? 'border-[#FF7A66] bg-[#FFF4F1] shadow-[3px_3px_0_#FF7A66]'
          : 'border-[#14213D] bg-white shadow-[3px_3px_0_#14213D]'
      }`}
    >
      <div className="min-w-0 flex-1">
        {/* Top meta chips: Company, Mode, Time */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center rounded-md bg-[#1F7A5C] px-2.5 py-0.5 font-display text-xs font-bold text-white">
            {event.company}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${modeChipStyle}`}
          >
            {event.mode}
          </span>
          <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#14213D]/80">
            <Clock className="h-3.5 w-3.5 text-[#1F7A5C]" />
            <span>{event.time}</span>
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-extrabold tracking-tight text-[#14213D] sm:text-xl">
          {event.activity}
        </h3>

        {event.venueOrLink && (
          <p className="mt-2 flex items-start gap-2 text-xs text-[#14213D]/80 sm:text-sm">
            {event.isLink ? (
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A5C]" />
            ) : (
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A5C]" />
            )}
            <span className="break-all font-medium text-[#14213D]">{event.venueOrLink}</span>
          </p>
        )}

        {event.notes && (
          <p className="mt-2 text-xs leading-relaxed text-[#14213D]/70">{event.notes}</p>
        )}
      </div>

      {/* Action */}
      {event.venueOrLink && (
        <div className="shrink-0 sm:pl-4">
          <button
            type="button"
            onClick={() => onCopy(event.id, event.venueOrLink)}
            className={`buddy-pill-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 whitespace-nowrap px-4 py-2 text-xs font-bold sm:w-auto ${
              isCopied
                ? 'bg-[#C8F169] text-[#14213D]'
                : 'bg-white text-[#14213D] hover:bg-[#CFF3E0]/60'
            }`}
          >
            {isCopied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{event.isLink ? 'Copy Meeting Link' : 'Copy Venue'}</span>
              </>
            )}
          </button>
        </div>
      )}
    </article>
  );
}
