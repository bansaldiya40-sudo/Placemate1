import type { PageId } from './Navbar';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-[#14213D]/10 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Mission */}
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex min-h-[44px] items-center gap-2.5 rounded-xl text-left"
            >
              <img
                src="/mate-badge-icon.svg"
                alt=""
                aria-hidden="true"
                className="h-9 w-9 shrink-0 rounded-full shadow-[2px_2px_0_#14213D]"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#14213D]">
                PlaceMate
              </span>
            </button>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#14213D]/75">
              Your Smart Placement Assistant – Making your placement journey simpler,
              smarter and more organised.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[#14213D]/75">
              University Campus Placement Portal. Sample company listings and schedules are
              provided for reference—please confirm official dates and criteria with the
              Training &amp; Placement Office.
            </p>
          </div>

          {/* Quick Platform Navigation */}
          <div className="md:col-span-3">
            <h2 className="font-display text-sm font-extrabold text-[#14213D]">
              Platform
            </h2>
            <ul className="mt-3 space-y-1 text-sm font-medium text-[#14213D]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('opportunities')}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-1.5 -ml-1.5 transition-colors hover:text-[var(--college-accent)]"
                >
                  Jobs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('eligibility')}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-1.5 -ml-1.5 transition-colors hover:text-[var(--college-accent)]"
                >
                  Can I apply?
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-1.5 -ml-1.5 transition-colors hover:text-[var(--college-accent)]"
                >
                  Calendar
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="inline-flex min-h-[36px] items-center rounded-lg px-1.5 -ml-1.5 transition-colors hover:text-[var(--college-accent)]"
                >
                  Prep
                </button>
              </li>
            </ul>
          </div>

          {/* Student Support */}
          <div className="md:col-span-4">
            <h2 className="font-display text-sm font-extrabold text-[#14213D]">
              Student Support
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#14213D]/75">
              Need instant answers about visiting companies, CGPA cutoffs, test dates, or
              interview preparation? Ask Mate anytime.
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="inline-flex min-h-[40px] items-center rounded-lg px-2 -ml-2 text-sm font-bold text-[var(--college-accent)] transition-colors hover:bg-[#CFF3E0]/45 hover:text-[var(--forest-dark)]"
              >
                Ask Mate &rarr;
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#14213D]/10 pt-6 text-xs text-[#14213D]/75 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} PlaceMate University Placement Assistant.</p>
          <p>University Campus Placement Guidance</p>
        </div>
      </div>
    </footer>
  );
}
