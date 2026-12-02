import { useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Menu, X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Lang } from '../data/portfolioData';
import { SiteProfileData } from '../hooks/usePortfolioContent';

interface NavbarProps {
  lang: Lang;
  profile: SiteProfileData;
  onOpenAdmin?: () => void;
}

const NAV_ITEMS = [
  { id: 'works', label: { th: 'ผลงานเด่น', en: 'Works' } },
  { id: 'capabilities', label: { th: 'ความเชี่ยวชาญ', en: 'Capabilities' } },
  { id: 'experience', label: { th: 'ประสบการณ์', en: 'Experience' } },
  { id: 'credentials', label: { th: 'ทักษะและใบรับรอง', en: 'Credentials' } },
  { id: 'contact', label: { th: 'ติดต่อ', en: 'Contact' } },
];

export function Navbar({ lang, profile, onOpenAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8FAFC]/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg font-bold tracking-tight text-[#0B1221] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C] rounded"
        >
          {profile.shortBrand}
        </a>

        {/* Zone 2: Concise Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className="group relative py-1 text-slate-600 hover:text-[#0B1221] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C] rounded"
            >
              <span>{item.label[lang]}</span>
              <span className="absolute left-0 bottom-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#EA580C] transition-transform duration-200 ease-out group-hover:scale-x-100" />
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              title={lang === 'th' ? 'ระบบหลังบ้าน' : 'Admin Portal'}
              aria-label={lang === 'th' ? 'เปิดระบบหลังบ้าน' : 'Open Admin Portal'}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-[#0B1221] hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              <span className="hidden lg:inline">{lang === 'th' ? 'หลังบ้าน' : 'Admin'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1221] hover:bg-[#EA580C] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
          >
            <span>{lang === 'th' ? 'ติดต่องาน' : 'Get in Touch'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#0B1221] hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] bg-[#EA580C] origin-left"
        aria-hidden="true"
      />

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className="w-full text-left px-3 py-3 text-sm font-medium text-slate-700 hover:text-[#0B1221] hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {item.label[lang]}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
