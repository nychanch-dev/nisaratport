import { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import {
  Lang,
  PORTFOLIO_SHOWCASES,
  PortfolioProject,
} from '../data/portfolioData';
import { db } from './firebase';

export interface UploadedMediaResult {
  url: string;
  posterUrl?: string;
  mediaType: 'video' | 'image';
  label: string;
}

export interface ProjectWithAdminFields extends PortfolioProject {
  order?: number;
  isPublished?: boolean;
}

export function slugifyProjectId(raw: string, prefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `${prefix}-${Date.now()}`;
}

export function inferMediaMimeType(file: File): string | null {
  const type = (file.type || '').toLowerCase();
  if (
    type === 'video/mp4' ||
    type === 'video/webm' ||
    type === 'video/quicktime' ||
    type === 'image/jpeg' ||
    type === 'image/png' ||
    type === 'image/webp'
  ) {
    return type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

export function buildPortfolioProjectPayload(
  proj: ProjectWithAdminFields,
  orderFallback: number
): Record<string, unknown> {
  const docId = slugifyProjectId(proj.id, 'project');
  const titleEn = proj.title.en.trim().slice(0, 240);
  const titleTh = proj.title.th.trim().slice(0, 240);
  const resolvedTitleEn = titleEn || titleTh;
  const resolvedTitleTh = titleTh || titleEn;
  const coverImage =
    proj.coverImage.trim().slice(0, 1500) || '/assets/portfolio/crm_dashboard.png';
  const coverType = proj.coverType === 'video' ? 'video' : 'image';

  const cleanedImages = proj.images
    .filter((item) => item.src.trim().length > 0)
    .slice(0, 20)
    .map((item) => {
      const entry: Record<string, unknown> = {
        src: item.src.trim().slice(0, 1500),
        type: item.type === 'video' ? 'video' : 'image',
        caption: {
          th: item.caption.th.trim().slice(0, 300),
          en: item.caption.en.trim().slice(0, 300),
        },
      };
      if (item.poster?.trim()) {
        entry.poster = item.poster.trim().slice(0, 1500);
      }
      return entry;
    });

  const payload: Record<string, unknown> = {
    id: docId,
    index: (proj.index || String(orderFallback).padStart(2, '0')).slice(0, 8),
    order: Number(proj.order) || orderFallback,
    category: proj.category,
    categoryLabelTh: proj.categoryLabel.th.trim().slice(0, 120) || 'ผลงาน',
    categoryLabelEn: proj.categoryLabel.en.trim().slice(0, 120) || 'Case Study',
    client: proj.client.trim().slice(0, 120) || 'Client',
    year: proj.year.trim().slice(0, 16) || '2026',
    titleTh: resolvedTitleTh,
    titleEn: resolvedTitleEn,
    summaryTh: proj.summary.th.trim().slice(0, 1200) || '-',
    summaryEn: proj.summary.en.trim().slice(0, 1200) || '-',
    impactTh: proj.impact.th.trim().slice(0, 300) || '-',
    impactEn: proj.impact.en.trim().slice(0, 300) || '-',
    coverImage,
    coverType,
    gridSpan: proj.gridSpan,
    isPublished: proj.isPublished ?? true,
    images:
      cleanedImages.length > 0
        ? cleanedImages
        : [
            {
              src: coverImage,
              type: coverType,
              caption: {
                th: resolvedTitleTh || 'ภาพผลงาน',
                en: resolvedTitleEn || 'Project visual',
              },
            },
          ],
    deliverables: proj.deliverables.slice(0, 10),
    updatedAt: serverTimestamp(),
  };

  if (proj.coverPoster?.trim()) {
    payload.coverPoster = proj.coverPoster.trim().slice(0, 1500);
  }
  return payload;
}

export async function uploadMediaToServer(
  file: File,
  user: User,
  lang: Lang,
  onProgress?: (percent: number) => void,
  reelSlot?: number
): Promise<UploadedMediaResult> {
  const mimeType = inferMediaMimeType(file);
  if (!mimeType) {
    throw new Error(
      lang === 'th'
        ? 'รองรับเฉพาะไฟล์วิดีโอ (.mp4, .mov, .webm) หรือรูปภาพ (.jpg, .png, .webp)'
        : 'Supported formats: MP4, MOV, WebM videos or JPG, PNG, WebP images.'
    );
  }
  if (file.size > 150 * 1024 * 1024) {
    throw new Error(
      lang === 'th'
        ? 'ไฟล์มีขนาดเกิน 150 MB กรุณาย่อไฟล์หรือใส่เป็นลิงก์ YouTube / Google Drive'
        : 'File exceeds 150 MB upload limit. Please compress or paste a YouTube / Google Drive URL.'
    );
  }

  const slotHeader: Record<string, string> =
    typeof reelSlot === 'number' && Number.isInteger(reelSlot) && reelSlot >= 1 && reelSlot <= 6
      ? { 'X-Reel-Slot': String(reelSlot) }
      : {};

  const idToken = await user.getIdToken();
  const CHUNK_SIZE = 4 * 1024 * 1024;
  const cleanLabel = file.name.replace(/\.[^.]+$/, '');
  onProgress?.(0);

  if (file.size <= CHUNK_SIZE) {
    const res = await fetch('/api/upload-media', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': mimeType,
        'X-File-Name': file.name,
        ...slotHeader,
      },
      body: file,
    });

    const data = (await res.json().catch(() => ({}))) as {
      url?: string;
      posterUrl?: string;
      mediaType?: 'video' | 'image';
      error?: string;
    };
    if (!res.ok || !data.url) {
      throw new Error(
        data.error ||
          (lang === 'th' ? 'อัปโหลดไฟล์ไม่สำเร็จ' : `Upload failed (${res.status})`)
      );
    }
    onProgress?.(100);
    return {
      url: data.url,
      posterUrl: data.posterUrl,
      mediaType: data.mediaType || (mimeType.startsWith('video/') ? 'video' : 'image'),
      label: cleanLabel,
    };
  }

  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const uploadId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  let finalData: {
    url?: string;
    posterUrl?: string;
    mediaType?: 'video' | 'image';
    error?: string;
  } = {};

  for (let idx = 0; idx < totalChunks; idx++) {
    const start = idx * CHUNK_SIZE;
    const end = Math.min(file.size, start + CHUNK_SIZE);
    const chunk = file.slice(start, end);

    const res = await fetch('/api/upload-media/chunk', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/octet-stream',
        'X-Upload-Id': uploadId,
        'X-Chunk-Index': String(idx),
        'X-Total-Chunks': String(totalChunks),
        'X-Media-Type': mimeType,
        'X-File-Name': file.name,
        ...slotHeader,
      },
      body: chunk,
    });

    const data = (await res.json().catch(() => ({}))) as {
      url?: string;
      posterUrl?: string;
      mediaType?: 'video' | 'image';
      error?: string;
    };
    if (!res.ok) {
      throw new Error(
        data.error ||
          (lang === 'th' ? 'อัปโหลดไฟล์ไม่สำเร็จ' : `Upload failed (${res.status})`)
      );
    }
    onProgress?.(Math.round(((idx + 1) / totalChunks) * 100));
    finalData = data;
  }

  if (!finalData.url) {
    throw new Error(lang === 'th' ? 'อัปโหลดไฟล์ไม่สำเร็จ' : 'Upload did not complete.');
  }

  return {
    url: finalData.url,
    posterUrl: finalData.posterUrl,
    mediaType: finalData.mediaType || (mimeType.startsWith('video/') ? 'video' : 'image'),
    label: cleanLabel,
  };
}

export async function deleteReelSlotFromServer(
  slot: number,
  user: User,
  lang: Lang
): Promise<void> {
  if (!Number.isInteger(slot) || slot < 1 || slot > 6) {
    throw new Error(lang === 'th' ? 'ช่องวิดีโอไม่ถูกต้อง (1–6)' : 'Invalid reel slot (1–6).');
  }
  const idToken = await user.getIdToken();
  const res = await fetch(`/api/reel/${slot}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(
      data.error || (lang === 'th' ? 'ลบคลิปไม่สำเร็จ' : `Failed to delete reel 0${slot}.`)
    );
  }
}

export async function publishClipsToProject(params: {
  targetProject: ProjectWithAdminFields;
  clips: UploadedMediaResult[];
  hasCloudProjects: boolean;
  orderFallback: number;
}): Promise<ProjectWithAdminFields> {
  const { targetProject, clips, hasCloudProjects, orderFallback } = params;
  const updatedImages = [...targetProject.images];
  const remainingNew: PortfolioProject['images'] = [];

  for (const clip of clips) {
    const missingIdx = updatedImages.findIndex((existing) =>
      existing.src.startsWith('/assets/videos/reel_')
    );
    if (missingIdx !== -1) {
      const oldItem = updatedImages[missingIdx];
      updatedImages[missingIdx] = {
        ...oldItem,
        src: clip.url,
        type: clip.mediaType,
        poster:
          clip.posterUrl ||
          (oldItem.poster && !oldItem.poster.startsWith('/assets/videos/reel_')
            ? oldItem.poster
            : undefined),
        caption:
          oldItem.caption.en.trim() || oldItem.caption.th.trim()
            ? oldItem.caption
            : { th: clip.label, en: clip.label },
      };
    } else {
      remainingNew.push({
        src: clip.url,
        type: clip.mediaType,
        poster: clip.posterUrl,
        caption: { th: clip.label, en: clip.label },
      });
    }
  }

  const mergedImages = [...updatedImages, ...remainingNew].slice(0, 20);
  const firstVideo = clips.find((c) => c.mediaType === 'video') || clips[0];
  const shouldSyncCover =
    Boolean(firstVideo) &&
    firstVideo.mediaType === 'video' &&
    (!targetProject.coverImage ||
      targetProject.coverImage.startsWith('/assets/videos/reel_') ||
      targetProject.coverImage === '/assets/portfolio/crm_dashboard.png');

  const nextProject: ProjectWithAdminFields = {
    ...targetProject,
    coverImage: shouldSyncCover && firstVideo ? firstVideo.url : targetProject.coverImage,
    coverType: shouldSyncCover ? 'video' : targetProject.coverType,
    coverPoster:
      shouldSyncCover && firstVideo
        ? firstVideo.posterUrl
        : targetProject.coverPoster && !targetProject.coverPoster.startsWith('/assets/videos/reel_')
          ? targetProject.coverPoster
          : firstVideo?.posterUrl,
    images: mergedImages,
    isPublished: targetProject.isPublished ?? true,
  };

  const docId = slugifyProjectId(nextProject.id, 'project');
  const payload = buildPortfolioProjectPayload(nextProject, orderFallback);

  if (!hasCloudProjects) {
    const batch = writeBatch(db);
    PORTFOLIO_SHOWCASES.forEach((p, idx) => {
      const defaultId = slugifyProjectId(p.id, `project-${idx + 1}`);
      if (defaultId !== docId) {
        batch.set(
          doc(db, 'portfolio_projects', defaultId),
          buildPortfolioProjectPayload({ ...p, order: idx + 1, isPublished: true }, idx + 1)
        );
      }
    });
    batch.set(doc(db, 'portfolio_projects', docId), payload);
    await batch.commit();
  } else {
    await setDoc(doc(db, 'portfolio_projects', docId), payload);
  }

  return nextProject;
}
