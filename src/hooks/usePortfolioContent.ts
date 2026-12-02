import { useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  CAREER_TIMELINE,
  CareerMilestone,
  PORTFOLIO_SHOWCASES,
  PortfolioProject,
  PROFILE,
} from '../data/portfolioData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface SiteProfileData {
  name: { th: string; en: string };
  shortBrand: string;
  role: { th: string; en: string };
  headline: { th: string; en: string };
  lead: { th: string; en: string };
  location: { th: string; en: string };
  phone: string;
  email: string;
  address: string;
  currentCompany: string;
  currentRole: string;
  currentPeriod: string;
  portrait: string;
  cvPdf: string;
}

export interface AdminProjectRecord extends PortfolioProject {
  order: number;
  isPublished: boolean;
}

export interface AdminMilestoneRecord extends CareerMilestone {
  order: number;
  isPublished: boolean;
}

interface PublicUploadedVideo {
  url: string;
  posterUrl?: string;
  fileName: string;
}

function resolveProjectVideos(
  rawProjects: PortfolioProject[],
  uploadedVideos: PublicUploadedVideo[],
  videosChecked: boolean
): PortfolioProject[] {
  const serverUrlSet = new Set(uploadedVideos.map((v) => v.url));
  const serverVideoByUrl = new Map(uploadedVideos.map((v) => [v.url, v]));
  const defaultVideoReels = PORTFOLIO_SHOWCASES.find((p) => p.id === 'video-reels');

  return rawProjects.map((project) => {
    const hasLocalVideoRef =
      project.coverImage.startsWith('/assets/videos/') ||
      project.images.some((img) => img.src.startsWith('/assets/videos/'));

    if (!hasLocalVideoRef) {
      return project;
    }

    if (!videosChecked) {
      if (project.id === 'video-reels' && defaultVideoReels) {
        return {
          ...project,
          coverImage: defaultVideoReels.coverImage,
          coverType: defaultVideoReels.coverType,
          coverPoster: defaultVideoReels.coverPoster,
          images: defaultVideoReels.images,
        };
      }
      return project;
    }

    if (project.id === 'video-reels' && defaultVideoReels) {
      if (uploadedVideos.length === 0) {
        return {
          ...project,
          coverImage: defaultVideoReels.coverImage,
          coverType: defaultVideoReels.coverType,
          coverPoster: defaultVideoReels.coverPoster,
          images: defaultVideoReels.images,
        };
      }

      const curatedSlots = defaultVideoReels.images
        .filter((slot) => serverUrlSet.has(slot.src))
        .map((slot) => {
          const sv = serverVideoByUrl.get(slot.src);
          return {
            ...slot,
            poster: sv?.posterUrl || slot.poster,
          };
        });

      const curatedUrlSet = new Set(curatedSlots.map((s) => s.src));
      const extraVideos = uploadedVideos
        .filter((v) => !curatedUrlSet.has(v.url))
        .map((v) => {
          const cleanName = v.fileName.replace(/^\d+_[a-f0-9]+_/i, '').replace(/\.[^.]+$/, '');
          return {
            src: v.url,
            type: 'video' as const,
            poster: v.posterUrl,
            caption: { th: cleanName, en: cleanName },
          };
        });

      const resolvedImages = [...curatedSlots, ...extraVideos];
      const leadVideo = resolvedImages[0];

      return {
        ...project,
        coverImage: leadVideo?.src || defaultVideoReels.coverImage,
        coverType: 'video',
        coverPoster: leadVideo?.poster || defaultVideoReels.coverPoster,
        images: resolvedImages.length > 0 ? resolvedImages : defaultVideoReels.images,
      };
    }

    // If the server video list was checked and no files exist on disk, clear any stale deleted uploaded URLs
    if (uploadedVideos.length === 0) {
      return {
        ...project,
        coverImage: serverUrlSet.has(project.coverImage)
          ? project.coverImage
          : '/assets/videos/reel_01.mp4',
        coverPoster: undefined,
      };
    }

    const existingValidUrls = new Set(
      project.images
        .map((img) => img.src)
        .filter((src) => src && (!src.startsWith('/assets/videos/') || serverUrlSet.has(src)))
    );
    const availableServerVideos = uploadedVideos.filter((v) => !existingValidUrls.has(v.url));

    let serverIdx = 0;
    const mappedImages = project.images.map((img) => {
      const isMissingLocal = img.src.startsWith('/assets/videos/') && !serverUrlSet.has(img.src);
      if (isMissingLocal && serverIdx < availableServerVideos.length) {
        const vid = availableServerVideos[serverIdx++];
        return {
          ...img,
          src: vid.url,
          type: 'video' as const,
          poster:
            vid.posterUrl ||
            (img.poster && (!img.poster.startsWith('/assets/videos/') || serverUrlSet.has(img.poster))
              ? img.poster
              : undefined),
        };
      }
      if (img.src.startsWith('/assets/videos/') && serverUrlSet.has(img.src)) {
        const sv = serverVideoByUrl.get(img.src);
        return {
          ...img,
          poster: sv?.posterUrl || img.poster,
        };
      }
      return img;
    });

    while (serverIdx < availableServerVideos.length && mappedImages.length < 20) {
      const vid = availableServerVideos[serverIdx++];
      const cleanName = vid.fileName.replace(/^\d+_[a-f0-9]+_/i, '').replace(/\.[^.]+$/, '');
      mappedImages.push({
        src: vid.url,
        type: 'video',
        poster: vid.posterUrl,
        caption: { th: cleanName, en: cleanName },
      });
    }

    const validImages = mappedImages.filter(
      (img) => !img.src.startsWith('/assets/videos/') || serverUrlSet.has(img.src)
    );
    const finalImages = validImages.length > 0 ? validImages : mappedImages;
    const firstValidVideo = finalImages.find((img) => img.type === 'video');

    const isMissingCover =
      project.coverImage.startsWith('/assets/videos/') && !serverUrlSet.has(project.coverImage);

    const resolvedCoverImage = isMissingCover
      ? firstValidVideo?.src || uploadedVideos[0]?.url || project.coverImage
      : project.coverImage;
    const resolvedCoverPoster =
      project.coverPoster &&
      (!project.coverPoster.startsWith('/assets/videos/') || serverUrlSet.has(project.coverPoster))
        ? project.coverPoster
        : firstValidVideo?.poster || uploadedVideos[0]?.posterUrl;

    return {
      ...project,
      coverImage: resolvedCoverImage,
      coverType: firstValidVideo || project.coverType === 'video' ? 'video' : project.coverType,
      coverPoster: resolvedCoverPoster,
      images: finalImages,
    };
  });
}

export const DEFAULT_SITE_PROFILE: SiteProfileData = {
  ...PROFILE,
  address:
    '595/100 Felic Condo Soi Ratchadapisek 36, Chandrakasem, Chatuchak, Bangkok 10900',
  currentCompany: 'Ecloudtec (Thailand) Co., Ltd.',
  currentRole: 'Sales Account Manager & Commercial Lead',
  currentPeriod: 'June 2026 – Present',
};

export function usePortfolioContent() {
  const [profile, setProfile] = useState<SiteProfileData>(DEFAULT_SITE_PROFILE);
  const [rawProjects, setRawProjects] = useState<PortfolioProject[]>(PORTFOLIO_SHOWCASES);
  const [uploadedVideos, setUploadedVideos] = useState<PublicUploadedVideo[]>([]);
  const [videosChecked, setVideosChecked] = useState(false);
  const [milestones, setMilestones] = useState<CareerMilestone[]>(CAREER_TIMELINE);
  const [hasCloudProfile, setHasCloudProfile] = useState(false);
  const [hasCloudProjects, setHasCloudProjects] = useState(false);
  const [hasCloudMilestones, setHasCloudMilestones] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/portfolio-videos')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json() : null;
      })
      .then((data: { files?: PublicUploadedVideo[] } | null) => {
        if (active) {
          if (data && Array.isArray(data.files)) {
            setUploadedVideos(data.files);
          }
          setVideosChecked(true);
        }
      })
      .catch(() => {
        if (active) setVideosChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const profileRef = doc(db, 'site_settings', 'profile');
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (!snap.exists()) {
          setHasCloudProfile(false);
          setProfile(DEFAULT_SITE_PROFILE);
          return;
        }
        const d = snap.data();
        setHasCloudProfile(true);
        setProfile({
          name: { th: String(d.nameTh || PROFILE.name.th), en: String(d.nameEn || PROFILE.name.en) },
          shortBrand: String(d.shortBrand || PROFILE.shortBrand),
          role: { th: String(d.roleTh || PROFILE.role.th), en: String(d.roleEn || PROFILE.role.en) },
          headline: {
            th: String(d.headlineTh || PROFILE.headline.th),
            en: String(d.headlineEn || PROFILE.headline.en),
          },
          lead: { th: String(d.leadTh || PROFILE.lead.th), en: String(d.leadEn || PROFILE.lead.en) },
          location: {
            th: String(d.locationTh || PROFILE.location.th),
            en: String(d.locationEn || PROFILE.location.en),
          },
          phone: String(d.phone || PROFILE.phone),
          email: String(d.email || PROFILE.email),
          address: String(d.address || DEFAULT_SITE_PROFILE.address),
          currentCompany: String(d.currentCompany || DEFAULT_SITE_PROFILE.currentCompany),
          currentRole: String(d.currentRole || DEFAULT_SITE_PROFILE.currentRole),
          currentPeriod: String(d.currentPeriod || DEFAULT_SITE_PROFILE.currentPeriod),
          portrait: String(d.portrait || PROFILE.portrait),
          cvPdf: String(d.cvPdf || PROFILE.cvPdf),
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'site_settings/profile');
      }
    );

    const projectsQuery = query(
      collection(db, 'portfolio_projects'),
      where('isPublished', '==', true)
    );
    const unsubProjects = onSnapshot(
      projectsQuery,
      (snap) => {
        if (snap.empty) {
          setHasCloudProjects(false);
          setRawProjects(PORTFOLIO_SHOWCASES);
          return;
        }
        setHasCloudProjects(true);
        const mapped = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              order: typeof d.order === 'number' ? d.order : 999,
              project: {
                id: String(d.id || docSnap.id),
                index: String(d.index || '01'),
                category: d.category,
                categoryLabel: {
                  th: String(d.categoryLabelTh || ''),
                  en: String(d.categoryLabelEn || ''),
                },
                client: String(d.client || ''),
                year: String(d.year || ''),
                title: { th: String(d.titleTh || ''), en: String(d.titleEn || '') },
                summary: { th: String(d.summaryTh || ''), en: String(d.summaryEn || '') },
                impact: { th: String(d.impactTh || ''), en: String(d.impactEn || '') },
                coverImage: String(d.coverImage || ''),
                coverType: d.coverType === 'video' ? 'video' : 'image',
                coverPoster: d.coverPoster ? String(d.coverPoster) : undefined,
                images: Array.isArray(d.images) ? d.images : [],
                deliverables: Array.isArray(d.deliverables) ? d.deliverables : [],
                gridSpan: d.gridSpan || 'standard',
              } as PortfolioProject,
            };
          })
          .sort((a, b) => a.order - b.order)
          .map((item) => item.project);
        setRawProjects(mapped);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'portfolio_projects');
      }
    );

    const milestonesQuery = query(
      collection(db, 'career_milestones'),
      where('isPublished', '==', true)
    );
    const unsubMilestones = onSnapshot(
      milestonesQuery,
      (snap) => {
        if (snap.empty) {
          setHasCloudMilestones(false);
          setMilestones(CAREER_TIMELINE);
          return;
        }
        setHasCloudMilestones(true);
        const mapped = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              order: typeof d.order === 'number' ? d.order : 999,
              milestone: {
                id: String(d.id || docSnap.id),
                index: String(d.index || '01'),
                period: String(d.period || ''),
                company: String(d.company || ''),
                role: { th: String(d.roleTh || ''), en: String(d.roleEn || '') },
                focus: String(d.focus || ''),
                summary: { th: String(d.summaryTh || ''), en: String(d.summaryEn || '') },
                highlights: {
                  th: Array.isArray(d.highlightsTh) ? d.highlightsTh : [],
                  en: Array.isArray(d.highlightsEn) ? d.highlightsEn : [],
                },
                isCurrent: Boolean(d.isCurrent),
              } as CareerMilestone,
            };
          })
          .sort((a, b) => a.order - b.order)
          .map((item) => item.milestone);
        setMilestones(mapped);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'career_milestones');
      }
    );

    return () => {
      unsubProfile();
      unsubProjects();
      unsubMilestones();
    };
  }, []);

  const projects = useMemo(
    () => resolveProjectVideos(rawProjects, uploadedVideos, videosChecked),
    [rawProjects, uploadedVideos, videosChecked]
  );

  return {
    profile,
    projects,
    milestones,
    hasCloudProfile,
    hasCloudProjects,
    hasCloudMilestones,
  };
}
