import { useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  Download,
  FileText,
  FolderCheck,
  Laptop,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { PLACEMENT_RESOURCES, type ResourceSection } from '../data/placementData';

interface ResourcesPageProps {
  onAskQuestion: (question: string) => void;
}

interface ResourceCategory {
  id: 'policies' | 'documents' | 'interview-prep';
  label: string;
  description: string;
  itemIds: string[];
}

const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    id: 'policies',
    label: 'Policies',
    description: 'Registration steps, campus drive conduct, and multiple-application rules.',
    itemIds: ['registration', 'policies', 'multiple-applications'],
  },
  {
    id: 'documents',
    label: 'Documents',
    description: 'Resume formatting rules and your interactive interview folder checklist.',
    itemIds: ['resume', 'documents'],
  },
  {
    id: 'interview-prep',
    label: 'Interview prep',
    description: 'Proctored test readiness and quick preparation help before your rounds.',
    itemIds: ['assessment'],
  },
];

const RESOURCE_ICONS: Record<string, LucideIcon> = {
  registration: ClipboardCheck,
  resume: FileText,
  documents: FolderCheck,
  assessment: Laptop,
  policies: ShieldCheck,
  'multiple-applications': Layers,
};

function buildDownloadableText(section: ResourceSection): string {
  const lines: string[] = [
    `PlaceMate — ${section.title}`,
    '='.repeat(section.title.length + 12),
    '',
    section.summary,
    '',
    'Key Guidelines:',
    ...section.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`),
  ];

  if (section.checklist && section.checklist.length > 0) {
    lines.push('', 'Interview Folder Checklist:', ...section.checklist.map((item) => `[ ] ${item}`));
  }

  if (section.tip) {
    lines.push('', `Practical Student Tip: ${section.tip}`);
  }

  return lines.join('\n');
}

export function ResourcesPage({ onAskQuestion }: ResourcesPageProps) {
  const [activeId, setActiveId] = useState<string>(PLACEMENT_RESOURCES[0].id);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const readerRef = useRef<HTMLElement | null>(null);

  const activeSection =
    PLACEMENT_RESOURCES.find((s) => s.id === activeId) || PLACEMENT_RESOURCES[0];

  const toggleDocItem = (label: string) => {
    setCheckedDocs((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const docChecklist =
    PLACEMENT_RESOURCES.find((s) => s.id === 'documents')?.checklist || [];
  const completedCount = docChecklist.filter((item) => checkedDocs[item]).length;

  const handleOpenGuide = (sectionId: string) => {
    setActiveId(sectionId);
    window.setTimeout(() => {
      readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleDownloadGuide = (section: ResourceSection) => {
    try {
      const content = buildDownloadableText(section);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `placemate-${section.id}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setDownloadedId(section.id);
      window.setTimeout(
        () => setDownloadedId((curr) => (curr === section.id ? null : curr)),
        1800
      );
    } catch {
      setDownloadedId(null);
    }
  };

  const activeCategory =
    RESOURCE_CATEGORIES.find((cat) => cat.itemIds.includes(activeSection.id))?.label ||
    'Placement Guide';

  const ActiveIcon = RESOURCE_ICONS[activeSection.id] || BookOpen;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-5 border-b-2 border-[#14213D]/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1F7A5C]">
            Placement Resources
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#14213D] sm:text-4xl">
            Prep, policies &amp; checklists
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
            Everything you need for registration, resume formatting, interview folders, and campus
            drive rules—organised neatly by category.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <button
            type="button"
            onClick={() => handleOpenGuide('documents')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-[#14213D] bg-[#CFF3E0] px-4 py-2 font-mono text-xs font-bold tabular-nums text-[#14213D] transition-colors hover:bg-[#C8F169]"
          >
            <FolderCheck className="h-4 w-4 text-[#1F7A5C]" />
            <span>
              {completedCount}/{docChecklist.length} docs ready
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAskQuestion('What documents should I carry for an interview?')}
            className="buddy-pill-btn inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap bg-[var(--college-accent)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--forest-dark)]"
          >
            <MessageSquareText className="h-4 w-4" />
            <span>Ask Mate</span>
          </button>
        </div>
      </section>

      {/* Categorised Resource Cards (Policies, Documents, Interview Prep) */}
      <div className="mt-8 space-y-10">
        {RESOURCE_CATEGORIES.map((category) => {
          const items = category.itemIds
            .map((id) => PLACEMENT_RESOURCES.find((r) => r.id === id))
            .filter((item): item is ResourceSection => Boolean(item));

          if (items.length === 0) return null;

          return (
            <section key={category.id} aria-labelledby={`category-${category.id}`}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2
                    id={`category-${category.id}`}
                    className="font-display text-xl font-extrabold tracking-tight text-[#14213D] sm:text-2xl"
                  >
                    {category.label}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#14213D]/70">{category.description}</p>
                </div>
                <span className="rounded-full border border-[#14213D]/15 bg-white px-3 py-1 font-mono text-xs font-semibold tabular-nums text-[#14213D]/75">
                  {items.length} {items.length === 1 ? 'guide' : 'guides'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {items.map((section) => {
                  const Icon = RESOURCE_ICONS[section.id] || BookOpen;
                  const isSelected = section.id === activeSection.id;
                  const isDownloaded = downloadedId === section.id;

                  return (
                    <article
                      key={section.id}
                      className={`flex flex-col justify-between rounded-[20px] border-2 border-[#14213D] p-5 transition-all duration-200 hover:-translate-y-1 ${
                        isSelected
                          ? 'bg-[#CFF3E0] shadow-[4px_4px_0_#14213D]'
                          : 'bg-[#E3F8EC] shadow-[3px_3px_0_#14213D] hover:bg-[#CFF3E0]/85'
                      }`}
                    >
                      <div>
                        {/* Card Top: Icon + Number / Active Pill */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#14213D] bg-white text-[#1F7A5C] shadow-[2px_2px_0_#14213D]">
                            <Icon className="h-5 w-5" />
                          </div>

                          <div className="flex items-center gap-1.5">
                            {section.id === 'documents' && docChecklist.length > 0 && (
                              <span className="rounded-full border border-[#14213D]/25 bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#14213D]">
                                {completedCount}/{docChecklist.length}
                              </span>
                            )}
                            {isSelected ? (
                              <span className="rounded-full border-2 border-[#14213D] bg-[#C8F169] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#14213D]">
                                Open
                              </span>
                            ) : (
                              <span className="rounded-full border border-[#14213D]/20 bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#14213D]/70">
                                {section.number}
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-[#14213D]">
                          {section.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/80">
                          {section.summary}
                        </p>
                      </div>

                      {/* Clear Open & Download Buttons */}
                      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#14213D]/15 pt-4">
                        <button
                          type="button"
                          onClick={() => handleOpenGuide(section.id)}
                          className={`buddy-pill-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold ${
                            isSelected
                              ? 'bg-[#1F7A5C] text-white hover:bg-[#165C45]'
                              : 'bg-white text-[#14213D] hover:bg-[#C8F169]'
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>{isSelected ? 'Reading below' : 'Open guide'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadGuide(section)}
                          aria-label={`Download ${section.title}`}
                          className={`buddy-pill-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold ${
                            isDownloaded
                              ? 'bg-[#C8F169] text-[#14213D]'
                              : 'bg-white text-[#14213D] hover:bg-[#FFF8EC]'
                          }`}
                        >
                          {isDownloaded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Download className="h-3.5 w-3.5" />
                              <span>Download</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}

                {/* Companion Interview Prep Q&A Card using existing onAskQuestion callback */}
                {category.id === 'interview-prep' && (
                  <article className="flex flex-col justify-between rounded-[20px] border-2 border-dashed border-[#14213D]/40 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#14213D]">
                    <div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#14213D] bg-[#CFF3E0] text-[#1F7A5C] shadow-[2px_2px_0_#14213D]">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-extrabold tracking-tight text-[#14213D]">
                        Need company-specific prep?
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#14213D]/75">
                        Ask Mate for role-specific interview focus areas, aptitude tips, or round
                        breakdowns anytime.
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#14213D]/10 pt-4">
                      <button
                        type="button"
                        onClick={() => onAskQuestion('How should I prepare for a TechNova interview?')}
                        className="buddy-pill-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 bg-[#FFF8EC] px-4 py-2 text-xs font-bold text-[#14213D] hover:bg-[#CFF3E0]"
                      >
                        <MessageSquareText className="h-3.5 w-3.5 text-[#1F7A5C]" />
                        <span>Ask Mate for interview tips</span>
                      </button>
                    </div>
                  </article>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Active Guide Detailed Reading View */}
      <article
        ref={readerRef}
        id="resource-reader"
        className="mt-12 scroll-mt-24 rounded-[22px] border-2 border-[#14213D] bg-white p-6 shadow-[4px_4px_0_#14213D] sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#14213D]/15 pb-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#14213D] bg-[#CFF3E0] text-[#1F7A5C] shadow-[2px_2px_0_#14213D]">
              <ActiveIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#14213D]/20 bg-[#CFF3E0] px-3 py-0.5 font-mono text-xs font-bold text-[#14213D]">
                  {activeCategory}
                </span>
                <span className="font-mono text-xs font-semibold text-[#14213D]/75">
                  Section {activeSection.number} of 06
                </span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[#14213D] sm:text-3xl">
                {activeSection.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#14213D]/75 sm:text-base">
                {activeSection.summary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleDownloadGuide(activeSection)}
            className={`buddy-pill-btn inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-xs font-bold ${
              downloadedId === activeSection.id
                ? 'bg-[#C8F169] text-[#14213D]'
                : 'bg-[#FFF8EC] text-[#14213D] hover:bg-[#CFF3E0]'
            }`}
          >
            {downloadedId === activeSection.id ? (
              <>
                <Check className="h-4 w-4" />
                <span>Saved as .txt</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download guide</span>
              </>
            )}
          </button>
        </div>

        {/* Key Guidelines */}
        <div className="mt-6">
          <h3 className="font-display text-base font-extrabold text-[#14213D]">Key Guidelines</h3>
          <ul className="mt-4 space-y-3.5">
            {activeSection.keyPoints.map((point, index) => (
              <li
                key={point}
                className="flex items-start gap-3.5 text-sm leading-relaxed text-[#14213D]/85"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] bg-[#CFF3E0] font-mono text-xs font-bold tabular-nums text-[#14213D]">
                  {index + 1}
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Interactive Student Checklist (shown on Interview Documents section) */}
        {activeSection.checklist && (
          <div className="mt-8 border-t-2 border-dashed border-[#14213D]/15 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-[#14213D]">
                Interactive Interview Folder Checklist
              </h3>
              <span className="rounded-full border-2 border-[#14213D] bg-[#C8F169] px-3 py-0.5 font-mono text-xs font-bold tabular-nums text-[#14213D]">
                {completedCount}/{activeSection.checklist.length} checked
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {activeSection.checklist.map((item) => {
                const checked = Boolean(checkedDocs[item]);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleDocItem(item)}
                    className={`flex min-h-[48px] w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-left text-sm font-medium transition-all ${
                      checked
                        ? 'border-[#14213D] bg-[#CFF3E0]/75 text-[#14213D]'
                        : 'border-[#14213D]/20 bg-[#FFF8EC]/50 text-[#14213D] hover:border-[#14213D] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#14213D] transition-colors ${
                        checked ? 'bg-[#C8F169] text-[#14213D]' : 'bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                    <span className={checked ? 'line-through opacity-75' : ''}>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Practical Tip Callout */}
        {activeSection.tip && (
          <div className="mt-7 rounded-2xl border-2 border-[#14213D] bg-[#CFF3E0]/65 p-5 text-sm text-[#14213D]">
            <p className="font-display text-sm font-extrabold text-[#14213D]">
              Practical Student Tip
            </p>
            <p className="mt-1 leading-relaxed text-[#14213D]/85">{activeSection.tip}</p>
          </div>
        )}

        {/* Contextual Chat Shortcut — preserves exact existing question prompts */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#14213D]/10 pt-5">
          <p className="text-xs font-medium text-[#14213D]/75">
            Still have a specific question about {activeSection.title.toLowerCase()}?
          </p>
          <button
            type="button"
            onClick={() =>
              onAskQuestion(
                activeSection.id === 'registration'
                  ? 'How do I register for placements?'
                  : activeSection.id === 'documents'
                    ? 'What documents should I carry for an interview?'
                    : `Tell me about university ${activeSection.title.toLowerCase()}.`
              )
            }
            className="buddy-pill-btn inline-flex min-h-[44px] items-center gap-2 bg-[var(--college-accent)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--forest-dark)]"
          >
            <span>Ask Mate in Chat</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
}
