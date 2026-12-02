import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, FileText, Globe, Play } from 'lucide-react';
import { KPI_METRICS, Lang } from '../data/portfolioData';
import { SiteProfileData } from '../hooks/usePortfolioContent';

interface HeroSectionProps {
  lang: Lang;
  setLang: (lang: Lang) => void;
  profile: SiteProfileData;
  onOpenFeaturedWork: () => void;
}

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) {
      setCount(target);
      return;
    }
    let frameId: number;
    const duration = 900;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, prefersReducedMotion]);

  return (
    <span className="font-mono tabular-nums">
      {count}
      {suffix}
    </span>
  );
}

export function HeroSection({ lang, setLang, profile, onOpenFeaturedWork }: HeroSectionProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [portraitError, setPortraitError] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 140, damping: 20 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-5, 5]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const marqueeItems = [
    '0-to-1 Product Architecture',
    'Business Workflow & UI Mockup',
    'Market Research & GTM Battlecards',
    'Custom AppSheet CRM',
    'Enterprise B2B Sales',
    'AI Vision & HR SaaS',
    'Brand Identity & Print Collateral',
    'Exhibition Procurement & Live QA',
    'Video Reels & Content Strategy',
  ];

  return (
    <section id="top" className="relative overflow-hidden bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 lg:pt-10 lg:pb-16">
        {/* Sub-header Utility Row: Unboxed Metadata + Language Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-slate-200/80">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
            <span className="font-medium text-[#0B1221]">
              {profile.location[lang]}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1221]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
              <span>Open to New Opportunities</span>
            </span>
          </div>

          <div
            className="inline-flex items-center gap-1.5 p-1.5 bg-orange-50 border border-orange-200 rounded-xl shadow-xs shrink-0"
            role="group"
            aria-label="Language switcher"
          >
            <Globe className="w-4 h-4 text-[#EA580C] ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLang('th')}
              aria-pressed={lang === 'th'}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                lang === 'th'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'bg-white text-[#0B1221] border border-orange-200/80 hover:bg-orange-100/80 hover:text-[#C2410C]'
              }`}
            >
              ภาษาไทย
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                lang === 'en'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'bg-white text-[#0B1221] border border-orange-200/80 hover:bg-orange-100/80 hover:text-[#C2410C]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-8 lg:pt-12 items-center">
          {/* Left Column: Typographic Hierarchy & Primary CTAs */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-between gap-8"
          >
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
                {lang === 'th'
                  ? 'Executive CV & Visual Portfolio · นิสารัตน์ เฉ่งทอง'
                  : 'Executive CV & Visual Portfolio · Nisarat Chengthong'}
              </p>

              <h1
                className="font-display font-bold tracking-tight text-[#0B1221] leading-[1.12] max-w-2xl"
                style={{
                  fontSize: 'clamp(2.15rem, 3.8vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                {profile.headline[lang]}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {profile.lead[lang]}
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('works');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
                >
                  <span>{lang === 'th' ? 'สำรวจผลงานทั้งหมด' : 'Explore Selected Works'}</span>
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <a
                  href={profile.cvPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1221] bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  <span>{lang === 'th' ? 'ดูประวัติย่อ CV (PDF)' : 'Resume CV (PDF)'}</span>
                </a>
              </div>

              {/* Current Leadership Role Strip */}
              <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="font-semibold text-[#0B1221]">
                    {profile.currentCompany}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.currentRole}</span>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {profile.currentPeriod}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Interactive Parallax Executive Portrait Card */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center lg:justify-end"
            style={{ perspective: 1000 }}
          >
            <motion.div
              ref={cardRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={prefersReducedMotion ? undefined : { rotateX, rotateY }}
              className="w-full max-w-[440px] rounded-2xl overflow-hidden bg-[#0B1221] border border-slate-200/80 shadow-sm flex flex-col"
            >
              <div className="relative w-full aspect-square bg-[#9A7459] overflow-hidden">
                {!portraitError ? (
                  <img
                    src={profile.portrait}
                    alt={
                      lang === 'th'
                        ? 'ภาพถ่ายทางการของ นิสารัตน์ เฉ่งทอง'
                        : 'Executive portrait of Nisarat Chengthong'
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitError(true)}
                    className="w-full h-full object-contain object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0B1221] to-[#1E293B] flex items-center justify-center p-8 text-center">
                    <div>
                      <p className="font-display text-2xl font-bold text-white">
                        {profile.name[lang]}
                      </p>
                      <p className="text-sm text-slate-300 mt-1">{profile.role[lang]}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 bg-[#0B1221] text-white flex items-center justify-between gap-4 border-t border-white/10">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-orange-300">
                    {lang === 'th' ? 'ผลงานที่โดดเด่นล่าสุด' : 'Featured Showcase'}
                  </p>
                  <p className="font-display text-lg font-semibold leading-snug truncate">
                    {profile.name[lang]}
                  </p>
                  <p className="text-xs text-slate-300 truncate">
                    AI Vision · HR SaaS · Custom AppSheet CRM
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onOpenFeaturedWork}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/15 hover:bg-[#EA580C] text-white rounded-lg border border-white/20 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{lang === 'th' ? 'ดูเคส CRM' : 'Inspect CRM'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI Row Below Hero Split */}
        <div className="mt-10 lg:mt-14 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {KPI_METRICS.map((metric, idx) => (
            <motion.div
              key={metric.value}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: 0.15 + idx * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="space-y-2"
            >
              <div
                className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${
                  idx === 2 ? 'text-[#EA580C]' : 'text-[#0B1221]'
                }`}
              >
                <AnimatedCounter target={metric.numericEnd} suffix={metric.suffix} />
              </div>
              <div
                className={`h-[2px] w-8 ${idx === 2 ? 'bg-[#0B1221]' : 'bg-[#EA580C]'}`}
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                {metric.label[lang]}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Subtle Animated Marquee Ribbon Divider */}
      <div
        className="border-y border-slate-200 bg-[#0B1221] text-slate-200 py-3 overflow-hidden"
        aria-hidden="true"
      >
        <div className="animate-marquee items-center gap-8 text-xs sm:text-sm font-medium tracking-wide">
          {[...marqueeItems, ...marqueeItems].map((item, index) => (
            <span key={`${item}-${index}`} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{item}</span>
              <span className="text-[#EA580C] font-bold">·</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
