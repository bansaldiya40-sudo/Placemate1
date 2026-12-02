import { useCallback, useEffect, useState } from 'react';
import { DialogflowMessenger } from './components/DialogflowMessenger';
import { Footer } from './components/Footer';
import { Navbar, type PageId } from './components/Navbar';
import { SeasonTrail } from './components/SeasonTrail';
import { ChatPage } from './pages/ChatPage';
import { EligibilityCheckerPage } from './pages/EligibilityCheckerPage';
import { HomePage } from './pages/HomePage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { SchedulePage } from './pages/SchedulePage';
import { CompaniesProvider } from './hooks/useCompanies';
import { openDialogflowChat } from './utils/dialogflowControls';

const VALID_PAGES: PageId[] = [
  'home',
  'opportunities',
  'eligibility',
  'schedule',
  'resources',
  'chat',
];

function getInitialPageFromHash(): PageId {
  const hash = window.location.hash.replace('#', '').toLowerCase() as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(getInitialPageFromHash);
  const [eligibilityCompanyId, setEligibilityCompanyId] = useState<string | undefined>(
    undefined
  );
  const [pendingChatQuestion, setPendingChatQuestion] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getInitialPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleOpenChat = useCallback(() => {
    return openDialogflowChat();
  }, []);

  const navigateTo = useCallback((page: PageId) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCheckEligibilityForCompany = useCallback(
    (companyId: string) => {
      setEligibilityCompanyId(companyId);
      navigateTo('eligibility');
    },
    [navigateTo]
  );

  const handleOpenChatWithQuestion = useCallback(
    (question: string) => {
      setPendingChatQuestion(question);
      navigateTo('chat');
    },
    [navigateTo]
  );

  const handleConsumePendingQuestion = useCallback(() => {
    setPendingChatQuestion(null);
  }, []);

  return (
    <>
      <CompaniesProvider>
        <div className="flex min-h-screen flex-col bg-[var(--cream)] pb-24 text-[var(--ink)] md:pb-0">
          <Navbar
            activePage={activePage}
            onNavigate={navigateTo}
            onAskMate={() => {
              void handleOpenChat();
            }}
          />
          <SeasonTrail />

          <main className="flex-1">
            <div key={activePage} className="buddy-page-enter">
              {activePage === 'home' && (
                <HomePage
                  onNavigate={navigateTo}
                  onQuickChatQuestion={handleOpenChatWithQuestion}
                />
              )}

              {activePage === 'opportunities' && (
                <OpportunitiesPage
                  onCheckEligibility={handleCheckEligibilityForCompany}
                  onAskAboutCompany={handleOpenChatWithQuestion}
                />
              )}

              {activePage === 'eligibility' && (
                <EligibilityCheckerPage
                  initialCompanyId={eligibilityCompanyId}
                  onAskEligibilityInChat={handleOpenChatWithQuestion}
                />
              )}

              {activePage === 'schedule' && <SchedulePage />}

              {activePage === 'resources' && (
                <ResourcesPage onAskQuestion={handleOpenChatWithQuestion} />
              )}

              {activePage === 'chat' && (
                <ChatPage
                  pendingQuestion={pendingChatQuestion}
                  onConsumePendingQuestion={handleConsumePendingQuestion}
                  onOpenChat={handleOpenChat}
                />
              )}
            </div>
          </main>

          <Footer onNavigate={navigateTo} />
        </div>
      </CompaniesProvider>

      <DialogflowMessenger />
    </>
  );
}
