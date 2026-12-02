import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Layers,
  Play,
  X,
} from 'lucide-react';
import {
  GAMIFICATION_PLATFORM_PROJECT,
  Lang,
  OMNICHANNEL_WORKFLOW_PROJECT,
  PortfolioCategory,
  PortfolioProject,
} from '../data/portfolioData';

interface PortfolioBentoProps {
  lang: Lang;
  projects: PortfolioProject[];
  selectedProject: PortfolioProject | null;
  onSelectProject: (project: PortfolioProject | null) => void;
}

const FILTER_TABS: { id: PortfolioCategory; label: { th: string; en: string } }[] = [
  { id: 'all', label: { th: 'ผลงานทั้งหมด', en: 'All Works' } },
  { id: 'product', label: { th: 'ระบบ CRM และราคา', en: 'Product & CRM' } },
  { id: 'branding', label: { th: 'แบรนดิ้งและสิ่งพิมพ์', en: 'Branding & Print' } },
  { id: 'campaigns', label: { th: 'คอนเทนต์และวิดีโอ', en: 'Content & Video' } },
  { id: 'events', label: { th: 'อีเวนต์และสไลด์ขาย', en: 'Events & Decks' } },
];

function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getVideoEmbedUrl(url: string): string | null {
  if (!isSafeMediaUrl(url) || url.startsWith('/')) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      const shortsMatch = parsed.pathname.match(/^\/(?:shorts|live|embed)\/([a-zA-Z0-9_-]+)/);
      if (shortsMatch) return `https://www.youtube.com/embed/${shortsMatch[1]}`;
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (host.includes('vimeo.com')) {
      const vimeoMatch = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
      if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    if (host.includes('drive.google.com')) {
      const driveMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (driveMatch) return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
    }
  } catch {
    return null;
  }
  return null;
}

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !isSafeMediaUrl(src)) {
    return (
      <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-6 text-center text-slate-500">
        <Layers className="w-7 h-7 text-slate-400 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function ResilientVideo({
  src,
  poster,
  title,
  lang,
  interactive = false,
  autoPlay = false,
  className,
}: {
  src: string;
  poster?: string;
  title: string;
  lang: Lang;
  interactive?: boolean;
  autoPlay?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [posterReady, setPosterReady] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setFailed(false);
    setPosterReady(false);
    setPosterFailed(false);
    setIsPlaying(false);
  }, [src, poster]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || failed || !isSafeMediaUrl(src) || getVideoEmbedUrl(src)) return;

    el.muted = !interactive;
    if (!autoPlay) return;

    const tryPlay = () => {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // If unmuted autoplay in Lightbox is blocked by browser policy, mute and play immediately
          if (!el.muted) {
            el.muted = true;
            el.play().catch(() => {});
          }
        });
      }
    };

    tryPlay();
  }, [src, interactive, autoPlay, failed]);

  const embedUrl = getVideoEmbedUrl(src);

  if (embedUrl) {
    if (interactive) {
      return (
        <iframe
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-[54vh] min-h-[300px] rounded-lg border-0 bg-black"
        />
      );
    }

    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0B1221] via-[#172136] to-[#0B1221] flex flex-col items-center justify-center p-6 text-center text-white relative">
        {poster && isSafeMediaUrl(poster) && !posterFailed && (
          <img
            src={poster}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setPosterFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-2">
          <span className="w-12 h-12 rounded-full bg-[#EA580C] text-white flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold text-white/90 line-clamp-2 max-w-[240px]">
            {title}
          </span>
        </div>
      </div>
    );
  }

  if (failed || !isSafeMediaUrl(src)) {
    return (
      <div className="w-full h-full min-h-[220px] bg-gradient-to-br from-[#0B1221] via-[#152038] to-[#0B1221] flex flex-col items-center justify-center p-6 text-center text-white gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#EA580C]/20 border border-[#EA580C]/40 text-[#EA580C] flex items-center justify-center">
          <Film className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <p className="font-display text-sm sm:text-base font-bold text-white line-clamp-2">
            {title}
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            {lang === 'th'
              ? 'พื้นที่เตรียมไว้สำหรับคลิปวิดีโอโปรโมต 6 คลิป (01 – 06) พร้อมอัปเดตไฟล์ใหม่'
              : 'Promotional video reel showcase slot (01 – 06), ready for updated video files.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {poster && isSafeMediaUrl(poster) && !posterFailed && (
        <img
          src={poster}
          alt=""
          className="hidden"
          referrerPolicy="no-referrer"
          onLoad={() => setPosterReady(true)}
          onError={() => setPosterFailed(true)}
        />
      )}
      <video
        ref={videoRef}
        src={src}
        poster={poster && posterReady && !posterFailed ? poster : undefined}
        controls={interactive}
        muted={!interactive}
        loop={!interactive}
        autoPlay={autoPlay}
        playsInline
        preload="auto"
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setFailed(true)}
        className={className}
      />
      {!interactive && !isPlaying && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <span className="w-11 h-11 rounded-full bg-[#0B1221]/80 text-white flex items-center justify-center shadow-lg border border-white/20">
            <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
          </span>
        </span>
      )}
    </div>
  );
}

function ResilientThumb({
  src,
  isVideo,
}: {
  src?: string;
  isVideo?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || !isSafeMediaUrl(src) || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0B1221] to-[#1E293B] flex items-center justify-center">
        {isVideo ? (
          <Play className="w-3.5 h-3.5 text-[#EA580C] fill-current" aria-hidden="true" />
        ) : (
          <Layers className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <>
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      {isVideo && (
        <span className="absolute inset-0 bg-black/35 flex items-center justify-center">
          <Play className="w-3.5 h-3.5 text-white fill-current" aria-hidden="true" />
        </span>
      )}
    </>
  );
}

export function PortfolioBento({
  lang,
  projects,
  selectedProject,
  onSelectProject,
}: PortfolioBentoProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('all');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  let allProjects = projects;
  if (!allProjects.some((p) => p.id === OMNICHANNEL_WORKFLOW_PROJECT.id)) {
    allProjects = [...allProjects, OMNICHANNEL_WORKFLOW_PROJECT];
  }
  if (!allProjects.some((p) => p.id === GAMIFICATION_PLATFORM_PROJECT.id)) {
    allProjects = [...allProjects, GAMIFICATION_PLATFORM_PROJECT];
  }

  const getBottomSortOrder = (id: string) => {
    if (id === OMNICHANNEL_WORKFLOW_PROJECT.id) return 1;
    if (id === GAMIFICATION_PLATFORM_PROJECT.id) return 2;
    return 0;
  };

  const filteredProjects = (
    activeCategory === 'all'
      ? allProjects
      : allProjects.filter((item) => item.category === activeCategory)
  ).sort((a, b) => getBottomSortOrder(a.id) - getBottomSortOrder(b.id));

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedProject?.id]);

  useEffect(() => {
    if (!selectedProject) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSelectProject(null);
      } else if (e.key === 'ArrowRight') {
        setActiveSlideIndex((prev) => (prev + 1) % selectedProject.images.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveSlideIndex(
          (prev) =>
            (prev - 1 + selectedProject.images.length) % selectedProject.images.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject, onSelectProject]);

  return (
    <section id="works" className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Segmented Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
              {lang === 'th' ? 'แฟ้มสะสมผลงานจริง 01 – 10' : 'Selected Visual Case Studies 01 – 10'}
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1221]"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'th'
                ? 'ผลงานออกแบบระบบ CRM แบรนดิ้ง กลยุทธ์ราคา และแคมเปญการตลาด'
                : 'Product Architecture, Custom CRM, Brand Collateral & Revenue Campaigns'}
            </h2>
          </div>

          {/* Functional Segmented Filter Bar */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start lg:self-auto"
            role="tablist"
            aria-label={lang === 'th' ? 'หมวดหมู่ผลงาน' : 'Filter portfolio works'}
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`relative px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                    isActive
                      ? 'text-[#0B1221]'
                      : 'text-slate-600 hover:text-[#0B1221]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="portfolioFilterIndicator"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Bento Showcase Grid */}
        <motion.div
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-10"
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => {
              const isFeatured =
                activeCategory === 'all' && project.gridSpan === 'featured';

              return (
                <motion.article
                  key={project.id}
                  layout={!prefersReducedMotion}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className={`group rounded-2xl border border-slate-200 bg-[#F8FAFC] overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-1 ${
                    isFeatured ? 'lg:col-span-2 lg:grid lg:grid-cols-12' : ''
                  }`}
                >
                  {/* Visual Media Container */}
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className={`relative overflow-hidden ${
                      project.coverType === 'video' ? 'bg-slate-950' : 'bg-slate-100'
                    } text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#EA580C] ${
                      isFeatured
                        ? 'lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:h-full min-h-[240px]'
                        : 'aspect-[4/3] w-full'
                    }`}
                    aria-label={`${lang === 'th' ? 'เปิดดูรายละเอียด' : 'Inspect'} ${project.title[lang]}`}
                  >
                    {project.coverType === 'video' ? (
                      <ResilientVideo
                        src={project.coverImage}
                        poster={project.coverPoster || project.images.find((i) => i.poster)?.poster}
                        title={project.title[lang]}
                        lang={lang}
                        autoPlay
                        className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <ResilientImage
                        src={project.coverImage}
                        alt={project.title[lang]}
                        className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    )}

                    {/* Subtle Media Count Indicator */}
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-[#0B1221]/85 backdrop-blur-sm text-white text-[11px] font-mono tabular-nums rounded-md inline-flex items-center gap-1.5">
                      {project.coverType === 'video' && (
                        <Play className="w-3 h-3 fill-current text-[#EA580C]" aria-hidden="true" />
                      )}
                      <span>
                        {project.images.length}{' '}
                        {project.coverType === 'video'
                          ? lang === 'th'
                            ? 'คลิปวิดีโอ'
                            : 'videos'
                          : lang === 'th'
                            ? 'ภาพผลงาน'
                            : project.images.length === 1
                              ? 'visual'
                              : 'visuals'}
                      </span>
                    </div>
                  </button>

                  {/* Card Narrative Body */}
                  <div
                    className={`p-6 flex flex-col justify-between gap-5 bg-white ${
                      isFeatured ? 'lg:col-span-5' : 'flex-1'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Zero-Pill Unboxed Metadata */}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#EA580C] tabular-nums">
                          {project.index}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{project.categoryLabel[lang]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.client}</span>
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B1221] leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-left hover:text-[#EA580C] transition-colors cursor-pointer"
                        >
                          {project.title[lang]}
                        </button>
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {project.summary[lang]}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-500 truncate">
                        {project.impact[lang]}
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1221] hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{lang === 'th' ? 'ดูแกลเลอรี' : 'Open Case'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#0B1221]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
            onClick={() => onSelectProject(null)}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-6xl max-h-[92vh] bg-white rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12"
            >
              {/* High-Contrast Close Button */}
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-[#0B1221] text-white hover:bg-[#EA580C] transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Left: Media Viewer + Thumbnail Strip */}
              <div className="lg:col-span-8 bg-slate-950 flex flex-col justify-between p-4 sm:p-6">
                <div className="relative flex-1 min-h-[260px] sm:min-h-[400px] max-h-[56vh] flex items-center justify-center overflow-hidden rounded-xl bg-slate-900">
                  <AnimatePresence mode="wait">
                    {selectedProject.images[activeSlideIndex]?.type === 'video' ? (
                      <motion.div
                        key={selectedProject.images[activeSlideIndex]?.src}
                        initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                        transition={{ duration: 0.18 }}
                        className="w-full h-full flex items-center justify-center"
                      >
                        <ResilientVideo
                          src={selectedProject.images[activeSlideIndex]?.src || ''}
                          poster={selectedProject.images[activeSlideIndex]?.poster}
                          title={
                            selectedProject.images[activeSlideIndex]?.caption[lang] ||
                            selectedProject.title[lang]
                          }
                          lang={lang}
                          interactive
                          autoPlay
                          className="max-h-[54vh] w-auto max-w-full rounded-lg bg-black"
                        />
                      </motion.div>
                    ) : (
                      <motion.img
                        key={selectedProject.images[activeSlideIndex]?.src}
                        src={selectedProject.images[activeSlideIndex]?.src}
                        alt={selectedProject.images[activeSlideIndex]?.caption[lang] || selectedProject.title[lang]}
                        referrerPolicy="no-referrer"
                        initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                        transition={{ duration: 0.18 }}
                        className="max-h-[54vh] w-auto max-w-full object-contain rounded-lg"
                      />
                    )}
                  </AnimatePresence>

                  {selectedProject.images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIndex(
                            (prev) =>
                              (prev - 1 + selectedProject.images.length) %
                              selectedProject.images.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0B1221] shadow-md flex items-center justify-center cursor-pointer transition-colors"
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIndex(
                            (prev) => (prev + 1) % selectedProject.images.length
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0B1221] shadow-md flex items-center justify-center cursor-pointer transition-colors"
                        aria-label="Next image"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Active Caption + Thumbnail Strip */}
                <div className="pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-4 text-xs text-slate-300">
                    <p className="leading-snug">
                      {selectedProject.images[activeSlideIndex]?.caption[lang]}
                    </p>
                    <span className="font-mono tabular-nums shrink-0 text-slate-400">
                      {activeSlideIndex + 1} / {selectedProject.images.length}
                    </span>
                  </div>

                  {selectedProject.images.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {selectedProject.images.map((img, idx) => (
                        <button
                          key={`${img.src}-${idx}`}
                          type="button"
                          onClick={() => setActiveSlideIndex(idx)}
                          className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                            idx === activeSlideIndex
                              ? 'border-[#EA580C] opacity-100'
                              : 'border-transparent opacity-55 hover:opacity-90'
                          }`}
                          aria-label={`View slide ${idx + 1}`}
                        >
                          <ResilientThumb
                            src={img.type === 'video' ? img.poster : img.src}
                            isVideo={img.type === 'video'}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Executive Case Details */}
              <div className="lg:col-span-4 p-6 sm:p-8 overflow-y-auto max-h-[40vh] lg:max-h-[92vh] flex flex-col justify-between gap-6 bg-white">
                <div className="space-y-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#EA580C]">
                      {selectedProject.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProject.categoryLabel[lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProject.year}</span>
                  </div>

                  <h3
                    id="lightbox-title"
                    className="font-display text-xl sm:text-2xl font-bold text-[#0B1221] leading-snug pr-8"
                  >
                    {selectedProject.title[lang]}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedProject.summary[lang]}
                  </p>

                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    <p className="text-xs font-semibold text-[#0B1221]">
                      {lang === 'th' ? 'ขอบเขตงานและผลลัพธ์สำคัญ' : 'Key Deliverables & Execution'}
                    </p>
                    <dl className="space-y-3">
                      {selectedProject.deliverables.map((item) => (
                        <div key={item.label.en} className="space-y-0.5">
                          <dt className="text-xs font-semibold text-[#EA580C]">
                            {item.label[lang]}
                          </dt>
                          <dd className="text-sm text-slate-600 leading-snug">
                            {item.detail[lang]}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span>{selectedProject.client}</span>
                  <span className="font-mono">ESC / ← →</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
