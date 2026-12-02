import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PortfolioBento } from './components/PortfolioBento';
import { CapabilitiesAndExperience } from './components/CapabilitiesAndExperience';
import { ContactSection } from './components/ContactSection';
import { AdminPortal } from './components/AdminPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { usePortfolioContent } from './hooks/usePortfolioContent';
import { Lang, PortfolioProject } from './data/portfolioData';

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(
    null
  );
  const [adminMode, setAdminMode] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  );

  const { profile, projects, milestones } = usePortfolioContent();

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const syncHash = () => {
      setAdminMode(window.location.hash === '#admin');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const openAdmin = () => {
    setAdminMode(true);
    if (window.location.hash !== '#admin') {
      window.location.hash = 'admin';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeAdmin = () => {
    setAdminMode(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const resolvedSelectedProject = selectedProject
    ? projects.find((p) => p.id === selectedProject.id) || selectedProject
    : null;

  const handleOpenFeaturedWork = () => {
    if (projects.length > 0) {
      setSelectedProject(projects[0]);
    }
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {adminMode ? (
          <AdminPortal
            lang={lang}
            setLang={setLang}
            currentProfile={profile}
            onClose={closeAdmin}
          />
        ) : (
          <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B1221]">
            <Navbar lang={lang} profile={profile} onOpenAdmin={openAdmin} />
            <main className="flex-1">
              <HeroSection
                lang={lang}
                setLang={setLang}
                profile={profile}
                onOpenFeaturedWork={handleOpenFeaturedWork}
              />
              <PortfolioBento
                lang={lang}
                projects={projects}
                selectedProject={resolvedSelectedProject}
                onSelectProject={setSelectedProject}
              />
              <CapabilitiesAndExperience lang={lang} milestones={milestones} />
            </main>
            <ContactSection lang={lang} profile={profile} onOpenAdmin={openAdmin} />
          </div>
        )}
      </MotionConfig>
    </ErrorBoundary>
  );
}
