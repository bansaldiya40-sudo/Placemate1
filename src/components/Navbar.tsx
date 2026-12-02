import {
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Home,
} from 'lucide-react';

export type PageId =
  | 'home'
  | 'opportunities'
  | 'eligibility'
  | 'schedule'
  | 'resources'
  | 'chat';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onAskMate?: () => void;
}

const DESKTOP_NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'opportunities', label: 'Jobs' },
  { id: 'eligibility', label: 'Can I apply?' },
  { id: 'schedule', label: 'Calendar' },
  { id: 'resources', label: 'Prep' },
];

const MOBILE_TAB_ITEMS: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'opportunities', label: 'Jobs', icon: Briefcase },
  { id: 'eligibility', label: 'Apply?', icon: CheckCircle2 },
  { id: 'schedule', label: 'Calendar', icon: CalendarDays },
  { id: 'resources', label: 'Prep', icon: BookOpen },
];

export function Navbar({ activePage, onNavigate, onAskMate }: NavbarProps) {
  const handleAskMateClick = () => {
    onNavigate('chat');
    onAskMate?.();
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#14213D]/10 bg-[#FFF8EC]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Left: PlaceMate Wordmark + White-Label College Slot */}
          <div className="flex min-w-0 shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl text-left"
              aria-label="PlaceMate Home"
            >
              <img
                src="/mate-badge-icon.svg"
                alt=""
                aria-hidden="true"
                className="h-10 w-10 shrink-0 rounded-full shadow-[2px_2px_0_#14213D] transition-transform duration-150 hover:-rotate-3"
              />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#14213D]">
                PlaceMate
              </span>
            </button>

            {/* White-label slot driven by --college-logo and --college-name */}
            <div className="hidden items-center gap-2 empty:hidden sm:flex">
              <span
                aria-hidden="true"
                className="college-brand-logo h-6 w-6 shrink-0 rounded-md empty:hidden"
                style={{ display: 'var(--college-logo-display, none)' }}
              />
              <span className="college-brand-name text-xs font-bold text-[#14213D]/70" />
            </div>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[44px] shrink-0 whitespace-nowrap px-1 text-[15px] font-bold transition-colors duration-150 ${
                    isActive
                      ? 'text-[var(--college-accent)]'
                      : 'text-[#14213D] hover:text-[var(--college-accent)]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-1.5 h-[3px] rounded-full bg-[#FF7A66]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Ask Mate Pill CTA */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={handleAskMateClick}
              className={`buddy-pill-btn inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap px-6 py-2 text-sm font-bold ${
                activePage === 'chat'
                  ? 'bg-[var(--college-accent)] text-white'
                  : 'bg-white text-[#14213D] hover:bg-[#CFF3E0]/50'
              }`}
            >
              Ask Mate
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#14213D]/15 bg-[#FFF8EC]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {MOBILE_TAB_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-bold transition-colors ${
                  isActive
                    ? 'text-[var(--college-accent)]'
                    : 'text-[#14213D]/70 hover:text-[#14213D]'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#CFF3E0] text-[#14213D]' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.25} />
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
