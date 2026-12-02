import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Info,
  MapPin,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { Mate } from '../components/Mate';
import type {
  ApplicationStatus,
  CompanyOpportunity,
} from '../data/placementData';
import { useCompanies } from '../hooks/useCompanies';

interface OpportunitiesPageProps {
  onCheckEligibility: (companyId: string) => void;
  onAskAboutCompany: (question: string) => void;
}

type SortOption = 'package-desc' | 'cgpa-asc' | 'deadline-asc';

export function OpportunitiesPage({
  onCheckEligibility,
  onAskAboutCompany,
}: OpportunitiesPageProps) {
  const { companies, loading, refreshing, error, refresh } = useCompanies();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('All');
  const [selectedLocation, setSelectedLocation] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | ApplicationStatus>('All');
  const [sortBy, setSortBy] = useState<SortOption>('package-desc');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const uniqueRoles = useMemo(
    () => Array.from(new Set(companies.map((c) => c.role).filter(Boolean))),
    [companies]
  );

  const uniqueLocations = useMemo(
    () => Array.from(new Set(companies.map((c) => c.location).filter(Boolean))),
    [companies]
  );

  const filteredCompanies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = companies.filter((item) => {
      const matchesSearch =
        !query ||
        item.company.toLowerCase().includes(query) ||
        item.role.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.jobType.toLowerCase().includes(query);

      const matchesRole = selectedRole === 'All' || item.role === selectedRole;
      const matchesLocation =
        selectedLocation === 'All' || item.location === selectedLocation;
      const matchesStatus =
        selectedStatus === 'All' || item.status === selectedStatus;

      return matchesSearch && matchesRole && matchesLocation && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'package-desc') return b.packageLpa - a.packageLpa;
      if (sortBy === 'cgpa-asc') return a.minCgpa - b.minCgpa;
      return (a.deadlineIso || '9999-12-31').localeCompare(
        b.deadlineIso || '9999-12-31'
      );
    });
  }, [companies, searchQuery, selectedRole, selectedLocation, selectedStatus, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedRole !== 'All' ||
    selectedLocation !== 'All' ||
    selectedStatus !== 'All';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRole('All');
    setSelectedLocation('All');
    setSelectedStatus('All');
    setSortBy('package-desc');
  };

  const handleStatusTab = (status: 'All' | ApplicationStatus) => {
    setSelectedStatus(status);
    setIsRefreshing(true);
    window.setTimeout(() => setIsRefreshing(false), 140);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#14213D]/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
            Campus Drives
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#14213D] sm:text-4xl">
            Jobs &amp; internships
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
            Compare packages, cutoffs, and deadlines across visiting campus drives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-sm font-semibold tabular-nums text-[#14213D]/80">
            {loading && companies.length === 0
              ? 'Loading drives...'
              : `Showing ${filteredCompanies.length} of ${companies.length} drives`}
          </p>
          <button
            type="button"
            onClick={() => {
              void refresh(true);
            }}
            disabled={loading || refreshing}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-2 border-[#14213D]/25 bg-white px-3.5 py-1.5 text-xs font-bold text-[#14213D] transition-colors hover:border-[#14213D] hover:bg-[#CFF3E0]/50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading || refreshing ? 'animate-spin' : ''}`}
            />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Live Listings Notice (or non-blocking refresh error if cached companies exist) */}
      {error && companies.length > 0 ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#8F2412]/30 bg-[#FFD9D2]/60 px-4 py-3 text-sm text-[#8F2412]"
        >
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#8F2412]">
            <AlertCircle className="h-3.5 w-3.5" />
          </span>
          <p className="leading-relaxed">
            <span className="font-bold">Refresh failed:</span> {error} Showing the last
            loaded listings below.
          </p>
        </div>
      ) : (
        <div
          role="note"
          className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#14213D]/15 bg-[#CFF3E0]/45 px-4 py-3 text-sm text-[#14213D]"
        >
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[#1F7A5C]">
            <Info className="h-3.5 w-3.5" />
          </span>
          <p className="leading-relaxed">
            <span className="font-bold">Live Campus Listings:</span> Drives below sync
            directly with the campus placement database. Confirm official application links
            with the Training &amp; Placement Office.
          </p>
        </div>
      )}

      {/* Search & Pill-Style Filter Controls */}
      <section
        aria-label="Filter opportunities"
        className="buddy-card mt-6 p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Rounded Search Input */}
          <div className="relative md:col-span-4">
            <label htmlFor="opportunity-search" className="sr-only">
              Search companies, roles, or locations
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#14213D]/55" />
            <input
              id="opportunity-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role, or city..."
              className="h-11 w-full rounded-full border-2 border-[#14213D] bg-[#FFF8EC] pl-11 pr-4 text-sm font-medium text-[#14213D] placeholder:text-[#14213D]/50 transition-colors focus:bg-white"
            />
          </div>

          {/* Role Filter Pill */}
          <div className="md:col-span-3">
            <label htmlFor="role-filter" className="sr-only">
              Filter by job role
            </label>
            <select
              id="role-filter"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="h-11 w-full rounded-full border-2 border-[#14213D]/25 bg-white px-4 text-sm font-bold text-[#14213D] transition-colors hover:border-[#14213D]"
            >
              <option value="All">All Job Roles</option>
              {uniqueRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          {/* Location Filter Pill */}
          <div className="md:col-span-3">
            <label htmlFor="location-filter" className="sr-only">
              Filter by location
            </label>
            <select
              id="location-filter"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-11 w-full rounded-full border-2 border-[#14213D]/25 bg-white px-4 text-sm font-bold text-[#14213D] transition-colors hover:border-[#14213D]"
            >
              <option value="All">All Locations</option>
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Select Pill */}
          <div className="md:col-span-2">
            <label htmlFor="sort-filter" className="sr-only">
              Sort opportunities
            </label>
            <select
              id="sort-filter"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-11 w-full rounded-full border-2 border-[#14213D]/25 bg-white px-3.5 text-sm font-bold text-[#14213D] transition-colors hover:border-[#14213D]"
            >
              <option value="package-desc">Package: High–Low</option>
              <option value="cgpa-asc">Min CGPA: Low–High</option>
              <option value="deadline-asc">Deadline: Soonest</option>
            </select>
          </div>
        </div>

        {/* Status Filter Chips + Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#14213D]/10 pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14213D]/75">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Status
            </span>
            <div
              role="group"
              aria-label="Filter by application status"
              className="flex flex-wrap items-center gap-2"
            >
              {(['All', 'Open', 'Closed'] as const).map((status) => {
                const active = selectedStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleStatusTab(status)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition-all duration-150 ${
                      active
                        ? 'border-2 border-[#14213D] bg-[#C8F169] text-[#14213D] shadow-[2px_2px_0_#14213D]'
                        : 'border-2 border-[#14213D]/20 bg-[#FFF8EC] text-[#14213D]/80 hover:border-[#14213D] hover:bg-white'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--college-accent)] transition-colors hover:bg-[#CFF3E0]/50 hover:text-[var(--forest-dark)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Cards Grid / Brand Skeletons / Error State / Mate Empty State */}
      {isRefreshing || (loading && companies.length === 0) ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((skeleton) => (
            <div
              key={skeleton}
              className="h-72 rounded-[18px] border-2 border-[#14213D]/15 bg-white p-5 shadow-[3px_3px_0_rgba(20,33,61,0.12)]"
            >
              <div className="flex items-center gap-3">
                <div className="buddy-skeleton h-10 w-10" />
                <div className="flex-1 space-y-2">
                  <div className="buddy-skeleton h-5 w-28" />
                  <div className="buddy-skeleton h-3.5 w-36" />
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <div className="buddy-skeleton h-7 w-20 rounded-full" />
                <div className="buddy-skeleton h-7 w-24 rounded-full" />
              </div>
              <div className="buddy-skeleton mt-8 h-10 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : error && companies.length === 0 ? (
        <div
          role="alert"
          className="buddy-card mt-8 flex flex-col items-center px-6 py-12 text-center"
        >
          <Mate
            mood="worried"
            size={112}
            label="Mate looking worried because live listings could not load"
          />
          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#14213D]">
            Couldn&apos;t load live drives right now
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
        <div className="buddy-card mt-8 flex flex-col items-center px-6 py-12 text-center">
          <Mate
            mood="thinking"
            size={112}
            label="Mate thinking because no campus drives are posted yet"
          />
          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#14213D]">
            No campus drives posted yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14213D]/75">
            The placement sheet does not have any company listings right now. Check back
            soon or refresh once new drives are added.
          </p>
          <button
            type="button"
            onClick={() => {
              void refresh(true);
            }}
            className="buddy-pill-btn mt-6 inline-flex min-h-[46px] items-center gap-2 bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh listings</span>
          </button>
        </div>
      ) : filteredCompanies.length === 0 ? (
        <div className="buddy-card mt-8 flex flex-col items-center px-6 py-12 text-center">
          <Mate
            mood="thinking"
            size={112}
            label="Mate thinking because no matching opportunities were found"
          />
          <h2 className="mt-4 font-display text-2xl font-extrabold text-[#14213D]">
            Hmm, no drives match that combo
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14213D]/75">
            No company drives match your current search or filters. Clear your filters and
            Mate will bring back every campus opportunity.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="buddy-pill-btn mt-6 inline-flex min-h-[46px] items-center gap-2 bg-[var(--college-accent)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Clear filters</span>
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCompanies.map((item) => (
            <OpportunityCard
              key={item.id}
              item={item}
              onCheckEligibility={onCheckEligibility}
              onAskAboutCompany={onAskAboutCompany}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface OpportunityCardProps {
  item: CompanyOpportunity;
  onCheckEligibility: (companyId: string) => void;
  onAskAboutCompany: (question: string) => void;
}

function getCompanyInitials(name: string): string {
  const capitals = name.replace(/[^A-Z]/g, '');
  if (capitals.length >= 2) return capitals.slice(0, 2);
  return name.slice(0, 2).toUpperCase();
}

function getDaysUntilDeadline(deadlineIso: string): number | null {
  if (!deadlineIso) return null;
  const parsed = new Date(`${deadlineIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function OpportunityCard({
  item,
  onCheckEligibility,
  onAskAboutCompany,
}: OpportunityCardProps) {
  const isClosed = item.status === 'Closed';
  const daysLeft = getDaysUntilDeadline(item.deadlineIso);
  const isDeadlineClose = !isClosed && daysLeft !== null && daysLeft <= 7;

  // Eligibility is not available on this page, so stub reflects open / closing soon / closed
  const stubConfig = isClosed
    ? {
        label: 'CLOSED',
        className: 'bg-[#E8E2D6] text-[#14213D]/70',
      }
    : isDeadlineClose
      ? {
          label: 'CLOSING SOON',
          className: 'bg-[#FFD9D2] text-[#8F2412]',
        }
      : {
          label: 'OPEN',
          className: 'bg-[#C8F169] text-[#14213D]',
        };

  return (
    <article className="flex items-stretch overflow-hidden rounded-[18px] border-2 border-[#14213D] bg-white shadow-[3px_3px_0_#14213D] transition-transform duration-200 ease-out hover:-translate-y-1">
      {/* Left Side: Boarding Pass Main Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
        <div>
          {/* Logo Square + Company Name + Role */}
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-[#14213D] bg-[#CFF3E0] font-display text-sm font-extrabold text-[#14213D]"
            >
              {getCompanyInitials(item.company)}
            </span>

            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-extrabold leading-tight tracking-[-0.02em] text-[#14213D]">
                {item.company}
              </h2>
              {item.role && (
                <p className="mt-0.5 text-sm font-medium leading-snug text-[#14213D]/80">
                  {item.role}
                </p>
              )}
            </div>
          </div>

          {/* Type Pill */}
          {item.jobType && (
            <div className="mt-3.5">
              <span className="inline-flex items-center rounded-full border-[1.5px] border-[#14213D] bg-[#FFF8EC] px-3 py-0.5 text-xs font-bold text-[#14213D]">
                {item.jobType}
              </span>
            </div>
          )}

          {/* Package, Location & Min CGPA Chips */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {item.packageDisplay && (
              <span className="inline-flex items-center rounded-full border border-[#14213D]/20 bg-[#CFF3E0]/55 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#14213D]">
                {item.packageDisplay}
              </span>
            )}

            {item.location && (
              <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#14213D]/20 bg-[#FFF8EC] px-2.5 py-1 text-xs font-bold text-[#14213D]">
                <MapPin className="h-3 w-3 shrink-0 text-[#1F7A5C]" />
                <span className="truncate">{item.location}</span>
              </span>
            )}

            {item.minCgpa > 0 && (
              <span className="inline-flex items-center rounded-full border border-[#14213D]/15 bg-white px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-[#14213D]/80">
                Min {item.minCgpa.toFixed(1)} CGPA
              </span>
            )}
          </div>
        </div>

        {/* Bottom: Deadline Label + Existing Action Buttons */}
        <div className="mt-5 border-t border-dashed border-[#14213D]/20 pt-3.5">
          {item.deadline && (
            <p
              className={`font-mono text-xs font-semibold tabular-nums ${
                isDeadlineClose ? 'text-[#B8321F]' : 'text-[#14213D]/75'
              }`}
            >
              Deadline: {item.deadline}
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCheckEligibility(item.id)}
              className="buddy-pill-btn inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap bg-[var(--college-accent)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--forest-dark)]"
            >
              Check eligibility
            </button>

            <button
              type="button"
              onClick={() =>
                onAskAboutCompany(
                  `How should I prepare for a ${item.company} interview?`
                )
              }
              className="buddy-pill-btn inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap bg-white px-3.5 py-2 text-xs font-bold text-[#14213D] hover:bg-[#CFF3E0]/50"
            >
              <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
              <span>Ask Mate</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Side: Dashed Vertical Divider + Colour-Coded Vertical Stub */}
      <div
        aria-label={`Drive status: ${stubConfig.label}`}
        className={`flex w-10 shrink-0 items-center justify-center border-l-2 border-dashed border-[#14213D]/40 sm:w-11 ${stubConfig.className}`}
      >
        <span className="rotate-180 whitespace-nowrap font-display text-[11px] font-extrabold tracking-[0.14em] [writing-mode:vertical-rl]">
          {stubConfig.label}
        </span>
      </div>
    </article>
  );
}
