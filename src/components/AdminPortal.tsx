import { DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Check,
  Download,
  Eye,
  EyeOff,
  Film,
  Inbox,
  Layers,
  Loader2,
  LogOut,
  Paperclip,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';
import {
  CAREER_TIMELINE,
  Lang,
  PORTFOLIO_SHOWCASES,
  PortfolioCategory,
  PortfolioProject,
  CareerMilestone,
} from '../data/portfolioData';
import { DEFAULT_SITE_PROFILE, SiteProfileData } from '../hooks/usePortfolioContent';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isPrimaryAdminUser,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from '../lib/firebase';
import {
  publishClipsToProject,
  uploadMediaToServer,
  UploadedMediaResult,
} from '../lib/mediaUpload';

interface AdminPortalProps {
  lang: Lang;
  setLang: (lang: Lang) => void;
  currentProfile: SiteProfileData;
  onClose: () => void;
}

type AdminTab = 'inquiries' | 'profile' | 'projects' | 'career';
type InquiryStatus = 'new' | 'reviewed' | 'archived';

interface InquiryAttachment {
  fileId?: string;
  chunkCount?: number;
  storedName: string;
  fileName: string;
  mimeType: string;
  size: number;
}

interface InquiryItem {
  id: string;
  name: string;
  company: string;
  contactEmail: string;
  message: string;
  lang: 'en' | 'th';
  status: InquiryStatus;
  adminNote: string;
  attachments?: InquiryAttachment[];
  createdAt?: Timestamp | null;
}

interface CloudProjectItem extends PortfolioProject {
  order: number;
  isPublished: boolean;
}

interface CloudMilestoneItem extends CareerMilestone {
  order: number;
  isPublished: boolean;
}

interface AdminDirectoryItem {
  uid: string;
  email: string;
  role: string;
}

interface UploadedServerVideo {
  url: string;
  posterUrl?: string;
  fileName: string;
  size: number;
  mtimeMs: number;
}

function slugifyId(raw: string, prefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `${prefix}-${Date.now()}`;
}

function inferMimeType(file: File): string | null {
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

function formatActionError(err: unknown, lang: Lang): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('permission-denied') || raw.includes('PERMISSION_DENIED')) {
    return lang === 'th'
      ? 'บันทึกไม่สำเร็จ: ตรวจสอบว่าเข้าสู่ระบบด้วยบัญชีผู้ดูแล และกรอกข้อมูลช่องสำคัญครบถ้วน'
      : 'Save blocked by security rules. Please ensure required fields are filled and you are signed in as admin.';
  }
  if (raw.includes('Quota exceeded')) {
    return lang === 'th'
      ? 'เกินโควต้าการใช้งาน Firestore วันนี้ กรุณาลองใหม่พรุ่งนี้'
      : 'Firestore daily quota exceeded. Please try again tomorrow.';
  }
  return raw || (lang === 'th' ? 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' : 'Failed to save changes.');
}

function buildProjectPayload(
  proj: CloudProjectItem,
  orderFallback: number
): Record<string, unknown> {
  const docId = slugifyId(proj.id, 'project');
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
    isPublished: proj.isPublished,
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

export function AdminPortal({
  lang,
  setLang,
  currentProfile,
  onClose,
}: AdminPortalProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('inquiries');
  const [toast, setToast] = useState<string | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // Profile editor state
  const [profileForm, setProfileForm] = useState<SiteProfileData>(currentProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  // Projects manager state
  const [cloudProjects, setCloudProjects] = useState<CloudProjectItem[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [serverVideos, setServerVideos] = useState<UploadedServerVideo[]>([]);
  const [serverVideosLoaded, setServerVideosLoaded] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<CloudProjectItem | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [seedingProjects, setSeedingProjects] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number>(0);
  const [quickDropActive, setQuickDropActive] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const autoLinkedVideosRef = useRef(false);

  const serverUrlSet = new Set(serverVideos.map((v) => v.url));
  const serverPosterSet = new Set(
    serverVideos.map((v) => v.posterUrl).filter((p): p is string => Boolean(p))
  );
  const isMissingLocalAsset = (url?: string): boolean => {
    if (!url || !url.startsWith('/assets/videos/')) return false;
    if (!serverVideosLoaded) return false;
    return !serverUrlSet.has(url) && !serverPosterSet.has(url);
  };

  // Career & Admin access state
  const [cloudMilestones, setCloudMilestones] = useState<CloudMilestoneItem[]>([]);
  const [editingMilestone, setEditingMilestone] = useState<CloudMilestoneItem | null>(null);
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [seedingMilestones, setSeedingMilestones] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminDirectoryItem[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const showToast = (msg: string) => {
    setActionError(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const reportOperationError = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch {
      // Logged structured error via handleFirestoreError; surface readable message in UI
    }
    setActionError(formatActionError(err, lang));
  };

  useEffect(() => {
    setProfileForm(currentProfile);
  }, [currentProfile]);

  // Monitor auth & verify admin authorization
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      if (isPrimaryAdminUser(nextUser)) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      if (nextUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Attach Firestore listeners only when auth is verified as admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    const unsubInquiries = onSnapshot(
      collection(db, 'inquiries'),
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const data = d.data();
            const rawAttachments = Array.isArray(data.attachments)
              ? (data.attachments as Record<string, unknown>[])
                  .filter(
                    (att) =>
                      att &&
                      typeof att.storedName === 'string' &&
                      typeof att.fileName === 'string'
                  )
                  .map((att) => ({
                    fileId: typeof att.fileId === 'string' ? att.fileId : undefined,
                    chunkCount: typeof att.chunkCount === 'number' ? att.chunkCount : undefined,
                    storedName: String(att.storedName),
                    fileName: String(att.fileName),
                    mimeType: String(att.mimeType || 'application/octet-stream'),
                    size: Number(att.size || 0),
                  }))
              : [];
            return {
              id: d.id,
              name: String(data.name || ''),
              company: String(data.company || ''),
              contactEmail: String(data.contactEmail || ''),
              message: String(data.message || ''),
              lang: (data.lang === 'th' ? 'th' : 'en') as 'en' | 'th',
              status: (data.status || 'new') as InquiryStatus,
              adminNote: String(data.adminNote || ''),
              attachments: rawAttachments,
              createdAt: data.createdAt ?? null,
            };
          })
          .sort((a, b) => {
            const tA = a.createdAt?.toMillis?.() ?? 0;
            const tB = b.createdAt?.toMillis?.() ?? 0;
            return tB - tA;
          });
        setInquiries(items);
        setNoteDrafts((prev) => {
          const next = { ...prev };
          for (const item of items) {
            if (next[item.id] === undefined) {
              next[item.id] = item.adminNote;
            }
          }
          return next;
        });
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
    );

    const unsubProjects = onSnapshot(
      collection(db, 'portfolio_projects'),
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              index: String(data.index || '01'),
              order: typeof data.order === 'number' ? data.order : 99,
              category: (data.category || 'product') as Exclude<PortfolioCategory, 'all'>,
              categoryLabel: {
                th: String(data.categoryLabelTh || ''),
                en: String(data.categoryLabelEn || ''),
              },
              client: String(data.client || ''),
              year: String(data.year || ''),
              title: { th: String(data.titleTh || ''), en: String(data.titleEn || '') },
              summary: { th: String(data.summaryTh || ''), en: String(data.summaryEn || '') },
              impact: { th: String(data.impactTh || ''), en: String(data.impactEn || '') },
              coverImage: String(data.coverImage || ''),
              coverType: (data.coverType === 'video' ? 'video' : 'image') as 'image' | 'video',
              coverPoster: data.coverPoster ? String(data.coverPoster) : undefined,
              images: Array.isArray(data.images) ? data.images : [],
              deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
              gridSpan: (data.gridSpan || 'standard') as 'featured' | 'tall' | 'standard',
              isPublished: Boolean(data.isPublished),
            };
          })
          .sort((a, b) => a.order - b.order);
        setCloudProjects(items);
        setProjectsLoaded(true);
      },
      (error) => {
        setProjectsLoaded(true);
        handleFirestoreError(error, OperationType.LIST, 'portfolio_projects');
      }
    );

    const unsubMilestones = onSnapshot(
      collection(db, 'career_milestones'),
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              index: String(data.index || '01'),
              order: typeof data.order === 'number' ? data.order : 99,
              period: String(data.period || ''),
              company: String(data.company || ''),
              role: { th: String(data.roleTh || ''), en: String(data.roleEn || '') },
              focus: String(data.focus || ''),
              summary: { th: String(data.summaryTh || ''), en: String(data.summaryEn || '') },
              highlights: {
                th: Array.isArray(data.highlightsTh) ? data.highlightsTh : [],
                en: Array.isArray(data.highlightsEn) ? data.highlightsEn : [],
              },
              isCurrent: Boolean(data.isCurrent),
              isPublished: Boolean(data.isPublished),
            };
          })
          .sort((a, b) => a.order - b.order);
        setCloudMilestones(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'career_milestones')
    );

    let unsubAdmins = () => {};
    if (isPrimaryAdminUser(user)) {
      unsubAdmins = onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          setAdminUsers(
            snap.docs.map((d) => ({
              uid: d.id,
              email: String(d.data().email || ''),
              role: String(d.data().role || 'admin'),
            }))
          );
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'admins')
      );
    }

    return () => {
      unsubInquiries();
      unsubProjects();
      unsubMilestones();
      unsubAdmins();
    };
  }, [authReady, user, isAdmin]);

  const refreshServerVideos = async () => {
    if (!user || !isAdmin) return;
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/uploaded-videos', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as {
        files?: UploadedServerVideo[];
      };
      if (Array.isArray(data.files)) {
        setServerVideos(data.files);
      }
      setServerVideosLoaded(true);
    } catch {
      setServerVideosLoaded(true);
    }
  };

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    void refreshServerVideos();
  }, [authReady, user, isAdmin]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleUpdateInquiry = async (
    inquiryId: string,
    status: InquiryStatus,
    adminNote: string
  ) => {
    setActionError(null);
    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), {
        status,
        adminNote: adminNote.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      showToast(lang === 'th' ? 'อัปเดตสถานะข้อความแล้ว' : 'Inquiry updated');
    } catch (err) {
      reportOperationError(err, OperationType.UPDATE, `inquiries/${inquiryId}`);
    }
  };

  const escapeCsvCell = (raw: string): string => {
    const str = String(raw || '');
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const handleExportInquiriesCsv = () => {
    if (filteredInquiries.length === 0) return;
    const headers = [
      'Date & Time',
      'Status',
      'Name',
      'Organization',
      'Reply Email',
      'Message',
      'Attachments',
      'Admin Note',
    ];
    const rows = filteredInquiries.map((item) => [
      item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : '',
      item.status,
      item.name,
      item.company,
      item.contactEmail,
      item.message,
      (item.attachments || []).map((a) => a.fileName).join(' | '),
      noteDrafts[item.id] ?? item.adminNote,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `portfolio_inquiries_${inquiryFilter}_${dateStamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast(
      lang === 'th'
        ? `ส่งออกข้อมูล ${filteredInquiries.length} รายการเป็นไฟล์ CSV แล้ว`
        : `Exported ${filteredInquiries.length} inquiries to CSV`
    );
  };

  const handleDownloadAttachment = async (att: InquiryAttachment, inquiryId: string) => {
    if (!user) return;
    setDownloadingFile(att.storedName);
    setActionError(null);
    try {
      if (att.fileId) {
        const chunkQuery = query(
          collection(db, 'inquiries', inquiryId, 'chunks'),
          where('fileId', '==', att.fileId)
        );
        const snap = await getDocs(chunkQuery);
        if (snap.empty) {
          throw new Error(
            lang === 'th' ? 'ไม่พบไฟล์แนบในฐานข้อมูล' : 'Attachment chunks not found.'
          );
        }
        const sortedChunks = snap.docs
          .map((d) => ({
            chunkIndex: Number(d.data().chunkIndex ?? 0),
            data: String(d.data().data || ''),
          }))
          .sort((a, b) => a.chunkIndex - b.chunkIndex);

        const byteArrays = sortedChunks.map((chunk) => {
          const binaryStr = atob(chunk.data);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          return bytes;
        });

        const blob = new Blob(byteArrays, {
          type: att.mimeType || 'application/octet-stream',
        });
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = att.fileName || att.storedName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        return;
      }

      const idToken = await user.getIdToken();
      const res = await fetch(
        `/api/inquiry-attachment/${encodeURIComponent(att.storedName)}`,
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            (lang === 'th' ? 'ไม่สามารถดาวน์โหลดไฟล์แนบได้' : 'Unable to download attachment.')
        );
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = att.fileName || att.storedName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    } catch (err) {
      setActionError(formatActionError(err, lang));
    } finally {
      setDownloadingFile(null);
    }
  };

  const handleDeleteInquiry = async (inquiry: InquiryItem) => {
    setActionError(null);
    try {
      const chunksSnap = await getDocs(collection(db, 'inquiries', inquiry.id, 'chunks')).catch(
        () => null
      );
      if (chunksSnap && !chunksSnap.empty) {
        const batch = writeBatch(db);
        chunksSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(doc(db, 'inquiries', inquiry.id));
        await batch.commit();
      } else {
        await deleteDoc(doc(db, 'inquiries', inquiry.id));
      }

      if (user && inquiry.attachments && inquiry.attachments.length > 0) {
        const legacyAttachments = inquiry.attachments.filter((att) => !att.fileId);
        if (legacyAttachments.length > 0) {
          const idToken = await user.getIdToken().catch(() => '');
          if (idToken) {
            await Promise.all(
              legacyAttachments.map((att) =>
                fetch(`/api/inquiry-attachment/${encodeURIComponent(att.storedName)}`, {
                  method: 'DELETE',
                  headers: { Authorization: `Bearer ${idToken}` },
                }).catch(() => {})
              )
            );
          }
        }
      }
      showToast(lang === 'th' ? 'ลบข้อความเรียบร้อย' : 'Inquiry deleted');
    } catch (err) {
      reportOperationError(err, OperationType.DELETE, `inquiries/${inquiry.id}`);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setActionError(null);
    try {
      await setDoc(doc(db, 'site_settings', 'profile'), {
        nameTh: profileForm.name.th.trim().slice(0, 120) || DEFAULT_SITE_PROFILE.name.th,
        nameEn: profileForm.name.en.trim().slice(0, 120) || DEFAULT_SITE_PROFILE.name.en,
        shortBrand: profileForm.shortBrand.trim().slice(0, 80) || DEFAULT_SITE_PROFILE.shortBrand,
        roleTh: profileForm.role.th.trim().slice(0, 200) || DEFAULT_SITE_PROFILE.role.th,
        roleEn: profileForm.role.en.trim().slice(0, 200) || DEFAULT_SITE_PROFILE.role.en,
        headlineTh: profileForm.headline.th.trim().slice(0, 240) || DEFAULT_SITE_PROFILE.headline.th,
        headlineEn: profileForm.headline.en.trim().slice(0, 240) || DEFAULT_SITE_PROFILE.headline.en,
        leadTh: profileForm.lead.th.trim().slice(0, 600) || DEFAULT_SITE_PROFILE.lead.th,
        leadEn: profileForm.lead.en.trim().slice(0, 600) || DEFAULT_SITE_PROFILE.lead.en,
        locationTh: profileForm.location.th.trim().slice(0, 120) || DEFAULT_SITE_PROFILE.location.th,
        locationEn: profileForm.location.en.trim().slice(0, 120) || DEFAULT_SITE_PROFILE.location.en,
        phone: profileForm.phone.trim().slice(0, 32) || DEFAULT_SITE_PROFILE.phone,
        email: profileForm.email.trim().slice(0, 160) || DEFAULT_SITE_PROFILE.email,
        address: profileForm.address.trim().slice(0, 300) || DEFAULT_SITE_PROFILE.address,
        currentCompany:
          profileForm.currentCompany.trim().slice(0, 160) || DEFAULT_SITE_PROFILE.currentCompany,
        currentRole:
          profileForm.currentRole.trim().slice(0, 160) || DEFAULT_SITE_PROFILE.currentRole,
        currentPeriod:
          profileForm.currentPeriod.trim().slice(0, 80) || DEFAULT_SITE_PROFILE.currentPeriod,
        portrait: profileForm.portrait.trim().slice(0, 1500) || DEFAULT_SITE_PROFILE.portrait,
        cvPdf: profileForm.cvPdf.trim().slice(0, 1500) || DEFAULT_SITE_PROFILE.cvPdf,
        updatedAt: serverTimestamp(),
      });
      showToast(lang === 'th' ? 'บันทึกข้อมูลโปรไฟล์เรียบร้อย' : 'Profile saved to cloud');
    } catch (err) {
      reportOperationError(err, OperationType.WRITE, 'site_settings/profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const uploadMediaFile = async (
    file: File
  ): Promise<{ url: string; posterUrl?: string; mediaType: 'video' | 'image' }> => {
    if (!user) {
      throw new Error(
        lang === 'th' ? 'กรุณาเข้าสู่ระบบผู้ดูแลก่อนอัปโหลดไฟล์' : 'Please sign in before uploading.'
      );
    }
    const mimeType = inferMimeType(file);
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

    const idToken = await user.getIdToken();
    const CHUNK_SIZE = 4 * 1024 * 1024;
    setUploadPercent(0);

    if (file.size <= CHUNK_SIZE) {
      const res = await fetch('/api/upload-media', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': mimeType,
          'X-File-Name': file.name,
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
      setUploadPercent(100);
      return {
        url: data.url,
        posterUrl: data.posterUrl,
        mediaType: data.mediaType || (mimeType.startsWith('video/') ? 'video' : 'image'),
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
      setUploadPercent(Math.round(((idx + 1) / totalChunks) * 100));
      finalData = data;
    }

    if (!finalData.url) {
      throw new Error(lang === 'th' ? 'อัปโหลดไฟล์ไม่สำเร็จ' : 'Upload did not complete.');
    }

    return {
      url: finalData.url,
      posterUrl: finalData.posterUrl,
      mediaType: finalData.mediaType || (mimeType.startsWith('video/') ? 'video' : 'image'),
    };
  };

  const handleSeedDefaultProjects = async () => {
    setSeedingProjects(true);
    setActionError(null);
    try {
      const batch = writeBatch(db);
      PORTFOLIO_SHOWCASES.forEach((p, idx) => {
        const docId = slugifyId(p.id, `project-${idx + 1}`);
        const payload = buildProjectPayload(
          { ...p, order: idx + 1, isPublished: true },
          idx + 1
        );
        batch.set(doc(db, 'portfolio_projects', docId), payload);
      });
      await batch.commit();
      showToast(
        lang === 'th'
          ? 'นำเข้าผลงานทั้ง 8 รายการขึ้นระบบเรียบร้อย'
          : 'Synced 8 default projects to cloud'
      );
    } catch (err) {
      reportOperationError(err, OperationType.WRITE, 'portfolio_projects');
    } finally {
      setSeedingProjects(false);
    }
  };

  const persistProject = async (proj: CloudProjectItem): Promise<boolean> => {
    setActionError(null);
    if (!proj.title.en.trim() && !proj.title.th.trim()) {
      setActionError(
        lang === 'th'
          ? 'กรุณากรอกชื่อผลงานอย่างน้อย 1 ภาษา (อังกฤษหรือไทย) ก่อนบันทึก'
          : 'Please enter a project title (English or Thai) before saving.'
      );
      return false;
    }

    setSavingProject(true);
    const docId = slugifyId(proj.id, 'project');
    try {
      const payload = buildProjectPayload(proj, cloudProjects.length + 1);
      if (cloudProjects.length === 0) {
        // Initialize all built-in projects alongside the first customized project so other works remain visible
        const batch = writeBatch(db);
        PORTFOLIO_SHOWCASES.forEach((p, idx) => {
          const defaultId = slugifyId(p.id, `project-${idx + 1}`);
          if (defaultId !== docId) {
            batch.set(
              doc(db, 'portfolio_projects', defaultId),
              buildProjectPayload({ ...p, order: idx + 1, isPublished: true }, idx + 1)
            );
          }
        });
        batch.set(doc(db, 'portfolio_projects', docId), payload);
        await batch.commit();
      } else {
        await setDoc(doc(db, 'portfolio_projects', docId), payload);
      }
      return true;
    } catch (err) {
      reportOperationError(err, OperationType.WRITE, `portfolio_projects/${docId}`);
      return false;
    } finally {
      setSavingProject(false);
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    const saved = await persistProject(editingProject);
    if (saved) {
      setEditingProject(null);
      showToast(lang === 'th' ? 'บันทึกผลงานเรียบร้อย' : 'Project saved');
    }
  };

  // Automatically repair stale/missing local video URLs in project 07 once server video list is loaded
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !isAdmin ||
      !projectsLoaded ||
      !serverVideosLoaded ||
      serverVideos.length === 0 ||
      autoLinkedVideosRef.current
    ) {
      return;
    }

    const baseList: CloudProjectItem[] =
      cloudProjects.length > 0
        ? cloudProjects
        : PORTFOLIO_SHOWCASES.map((p, idx) => ({
            ...p,
            order: idx + 1,
            isPublished: true,
          }));

    const target = baseList.find((p) => p.id === 'video-reels');
    if (!target) return;

    const hasMissingSlots =
      isMissingLocalAsset(target.coverImage) ||
      target.images.some((m) => isMissingLocalAsset(m.src));

    if (!hasMissingSlots) {
      autoLinkedVideosRef.current = true;
      return;
    }

    autoLinkedVideosRef.current = true;
    const defaultReels = PORTFOLIO_SHOWCASES.find((p) => p.id === 'video-reels');
    const serverByUrl = new Map(serverVideos.map((v) => [v.url, v]));

    // Prefer curated reel_01..reel_06 slots when those files exist on server
    if (defaultReels && defaultReels.images.some((slot) => serverByUrl.has(slot.src))) {
      const repairedImages = defaultReels.images
        .filter((slot) => serverByUrl.has(slot.src))
        .map((slot) => {
          const sv = serverByUrl.get(slot.src);
          return {
            ...slot,
            poster: sv?.posterUrl || slot.poster,
          };
        });
      const lead = repairedImages[0];
      if (!lead) return;

      const nextTarget: CloudProjectItem = {
        ...target,
        coverImage: lead.src,
        coverType: 'video',
        coverPoster: lead.poster,
        images: repairedImages,
      };
      void persistProject(nextTarget).then((ok) => {
        if (ok) {
          setEditingProject((prev) => (prev && prev.id === 'video-reels' ? nextTarget : prev));
          showToast(
            lang === 'th'
              ? `เชื่อมต่อคลิปโปรโมต ${repairedImages.length} คลิปขึ้นหน้าเว็บเรียบร้อย!`
              : `Synced ${repairedImages.length} promotional video reels live!`
          );
        }
      });
      return;
    }

    const existingValidUrls = new Set(
      target.images
        .map((m) => m.src)
        .filter((src) => src && !isMissingLocalAsset(src))
    );
    const unlinkedVideos = serverVideos.filter((v) => !existingValidUrls.has(v.url));
    if (unlinkedVideos.length === 0) return;

    const updatedImages = [...target.images];
    let linkedCount = 0;

    for (const vid of unlinkedVideos) {
      const missingIdx = updatedImages.findIndex((m) => isMissingLocalAsset(m.src));
      if (missingIdx !== -1) {
        const oldItem = updatedImages[missingIdx];
        updatedImages[missingIdx] = {
          ...oldItem,
          src: vid.url,
          type: 'video',
          poster:
            vid.posterUrl ||
            (oldItem.poster && !isMissingLocalAsset(oldItem.poster)
              ? oldItem.poster
              : undefined),
        };
        linkedCount += 1;
      } else if (updatedImages.length < 20) {
        const cleanName = vid.fileName.replace(/^\d+_[a-f0-9]+_/i, '').replace(/\.[^.]+$/, '');
        updatedImages.push({
          src: vid.url,
          type: 'video',
          poster: vid.posterUrl,
          caption: { th: cleanName, en: cleanName },
        });
        linkedCount += 1;
      }
    }

    if (linkedCount === 0) return;

    const firstValidVideo =
      serverVideos.find((v) => updatedImages.some((m) => m.src === v.url)) || serverVideos[0];
    const shouldReplaceCover = !target.coverImage || isMissingLocalAsset(target.coverImage);
    const cleanCoverPoster = shouldReplaceCover
      ? firstValidVideo.posterUrl
      : target.coverPoster && !isMissingLocalAsset(target.coverPoster)
        ? target.coverPoster
        : firstValidVideo.posterUrl;

    const nextTarget: CloudProjectItem = {
      ...target,
      coverImage: shouldReplaceCover ? firstValidVideo.url : target.coverImage,
      coverType: shouldReplaceCover ? 'video' : target.coverType,
      coverPoster: cleanCoverPoster,
      images: updatedImages,
    };

    void persistProject(nextTarget).then((ok) => {
      if (ok) {
        setEditingProject((prev) => (prev && prev.id === 'video-reels' ? nextTarget : prev));
        showToast(
          lang === 'th'
            ? `เชื่อมต่อคลิปที่อัปโหลดแล้ว ${linkedCount} คลิปขึ้นหน้าเว็บเรียบร้อย!`
            : `Linked ${linkedCount} uploaded clip(s) to project 07!`
        );
      }
    });
  }, [authReady, user, isAdmin, projectsLoaded, serverVideosLoaded, cloudProjects, serverVideos]);

  const handleToggleProjectPublished = async (proj: CloudProjectItem) => {
    setActionError(null);
    const updated: CloudProjectItem = { ...proj, isPublished: !proj.isPublished };
    const docId = slugifyId(proj.id, 'project');
    try {
      const payload = buildProjectPayload(updated, updated.order);
      if (cloudProjects.length === 0) {
        const batch = writeBatch(db);
        PORTFOLIO_SHOWCASES.forEach((p, idx) => {
          const defaultId = slugifyId(p.id, `project-${idx + 1}`);
          if (defaultId !== docId) {
            batch.set(
              doc(db, 'portfolio_projects', defaultId),
              buildProjectPayload({ ...p, order: idx + 1, isPublished: true }, idx + 1)
            );
          }
        });
        batch.set(doc(db, 'portfolio_projects', docId), payload);
        await batch.commit();
      } else {
        await setDoc(doc(db, 'portfolio_projects', docId), payload);
      }

      showToast(
        updated.isPublished
          ? lang === 'th'
            ? 'เผยแพร่ผลงานแล้ว'
            : 'Project published'
          : lang === 'th'
            ? 'ซ่อนผลงานเป็นฉบับร่างแล้ว'
            : 'Project hidden as draft'
      );
    } catch (err) {
      reportOperationError(err, OperationType.UPDATE, `portfolio_projects/${docId}`);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (cloudProjects.length === 0) {
      setActionError(
        lang === 'th'
          ? 'กดนำเข้าข้อมูลขึ้น Cloud หรือแก้ไขรายการก่อนลบ'
          : 'Sync defaults to cloud before deleting a built-in project.'
      );
      return;
    }
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'portfolio_projects', projectId));
      showToast(lang === 'th' ? 'ลบผลงานแล้ว' : 'Project deleted');
    } catch (err) {
      reportOperationError(err, OperationType.DELETE, `portfolio_projects/${projectId}`);
    }
  };

  const handleSeedDefaultMilestones = async () => {
    setSeedingMilestones(true);
    setActionError(null);
    try {
      const batch = writeBatch(db);
      CAREER_TIMELINE.forEach((m, idx) => {
        const docId = slugifyId(m.id, `milestone-${idx + 1}`);
        batch.set(doc(db, 'career_milestones', docId), {
          id: docId,
          index: m.index.slice(0, 8),
          order: idx + 1,
          period: m.period.slice(0, 80),
          company: m.company.slice(0, 160),
          roleTh: m.role.th.slice(0, 160),
          roleEn: m.role.en.slice(0, 160),
          focus: m.focus.slice(0, 240),
          summaryTh: m.summary.th.slice(0, 800),
          summaryEn: m.summary.en.slice(0, 800),
          highlightsTh: m.highlights.th.slice(0, 10),
          highlightsEn: m.highlights.en.slice(0, 10),
          isCurrent: Boolean(m.isCurrent),
          isPublished: true,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showToast(
        lang === 'th'
          ? 'นำเข้าประสบการณ์ทั้ง 6 ช่วงขึ้นระบบเรียบร้อย'
          : 'Synced 6 career milestones to cloud'
      );
    } catch (err) {
      reportOperationError(err, OperationType.WRITE, 'career_milestones');
    } finally {
      setSeedingMilestones(false);
    }
  };

  const handleSaveMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMilestone) return;
    setActionError(null);
    if (!editingMilestone.company.trim() || (!editingMilestone.role.en.trim() && !editingMilestone.role.th.trim())) {
      setActionError(
        lang === 'th'
          ? 'กรุณากรอกชื่อบริษัทและตำแหน่งงานก่อนบันทึก'
          : 'Please enter both company name and role title before saving.'
      );
      return;
    }
    setSavingMilestone(true);
    const docId = slugifyId(editingMilestone.id, 'milestone');
    try {
      await setDoc(doc(db, 'career_milestones', docId), {
        id: docId,
        index: (editingMilestone.index || '07').slice(0, 8),
        order: Number(editingMilestone.order) || cloudMilestones.length + 1,
        period: editingMilestone.period.trim().slice(0, 80) || '2026',
        company: editingMilestone.company.trim().slice(0, 160) || 'Company',
        roleTh: editingMilestone.role.th.trim().slice(0, 160) || editingMilestone.role.en.trim().slice(0, 160),
        roleEn: editingMilestone.role.en.trim().slice(0, 160) || editingMilestone.role.th.trim().slice(0, 160),
        focus: editingMilestone.focus.trim().slice(0, 240) || '-',
        summaryTh: editingMilestone.summary.th.trim().slice(0, 800) || '-',
        summaryEn: editingMilestone.summary.en.trim().slice(0, 800) || '-',
        highlightsTh: editingMilestone.highlights.th.filter(Boolean).slice(0, 10),
        highlightsEn: editingMilestone.highlights.en.filter(Boolean).slice(0, 10),
        isCurrent: editingMilestone.isCurrent,
        isPublished: editingMilestone.isPublished,
        updatedAt: serverTimestamp(),
      });
      setEditingMilestone(null);
      showToast(lang === 'th' ? 'บันทึกข้อมูลประสบการณ์เรียบร้อย' : 'Career milestone saved');
    } catch (err) {
      reportOperationError(err, OperationType.WRITE, `career_milestones/${docId}`);
    } finally {
      setSavingMilestone(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'career_milestones', milestoneId));
      showToast(lang === 'th' ? 'ลบรายการประสบการณ์แล้ว' : 'Milestone deleted');
    } catch (err) {
      reportOperationError(err, OperationType.DELETE, `career_milestones/${milestoneId}`);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim();
    if (!uid || !email || !/^[a-zA-Z0-9_-]+$/.test(uid)) return;
    setActionError(null);
    try {
      await setDoc(doc(db, 'admins', uid), {
        email: email.slice(0, 160),
        role: 'admin',
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      showToast(lang === 'th' ? 'เพิ่มสิทธิ์ผู้ดูแลระบบแล้ว' : 'Admin user added');
    } catch (err) {
      reportOperationError(err, OperationType.CREATE, `admins/${uid}`);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'admins', uid));
      showToast(lang === 'th' ? 'ลบสิทธิ์ผู้ดูแลระบบแล้ว' : 'Admin user removed');
    } catch (err) {
      reportOperationError(err, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const filteredInquiries =
    inquiryFilter === 'all'
      ? inquiries
      : inquiries.filter((item) => item.status === inquiryFilter);

  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;

  const builtInProjectsList: CloudProjectItem[] = PORTFOLIO_SHOWCASES.map((p, idx) => ({
    ...p,
    order: idx + 1,
    isPublished: true,
  }));
  const displayProjects = cloudProjects.length > 0 ? cloudProjects : builtInProjectsList;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1221] flex flex-col">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 bg-[#0B1221] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'th' ? 'กลับหน้าเว็บหลัก' : 'Back to Site'}</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
              <span className="font-display text-sm sm:text-base font-bold truncate">
                {lang === 'th' ? 'ระบบหลังบ้าน · Portfolio CMS' : 'Admin Backend · Portfolio CMS'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  lang === 'en' ? 'bg-[#EA580C] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('th')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  lang === 'th' ? 'bg-[#EA580C] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                TH
              </button>
            </div>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 hover:bg-red-500/20 text-slate-200 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {lang === 'th' ? 'ออกจากระบบ' : 'Sign Out'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[#0B1221] text-white text-xs sm:text-sm font-semibold shadow-lg border border-[#EA580C]/50 flex items-center gap-2">
            <Check className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            <span>{toast}</span>
          </div>
        )}

        {!authReady ? (
          <div className="py-20 text-center text-sm text-slate-500">
            {lang === 'th' ? 'กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...' : 'Verifying session...'}
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-6 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[#0B1221]">
                {lang === 'th' ? 'เข้าสู่ระบบหลังบ้าน' : 'Admin Portal Sign-In'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'th'
                  ? `เข้าสู่ระบบด้วยบัญชี Google (${PRIMARY_ADMIN_EMAIL}) เพื่อจัดการข้อความติดต่อ แก้ไขโปรไฟล์ ผลงาน และประวัติการทำงาน`
                  : `Sign in with your authorized Google account (${PRIMARY_ADMIN_EMAIL}) to manage inquiries, profile content, portfolio works, and career history.`}
              </p>
            </div>

            {authError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              disabled={authLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white rounded-xl transition-colors cursor-pointer"
            >
              <span>
                {authLoading
                  ? lang === 'th'
                    ? 'กำลังเข้าสู่ระบบ...'
                    : 'Signing in...'
                  : lang === 'th'
                    ? 'เข้าสู่ระบบด้วย Google'
                    : 'Sign in with Google'}
              </span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-md mx-auto mt-10 bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5 shadow-sm">
            <h1 className="font-display text-xl font-bold text-[#0B1221]">
              {lang === 'th' ? 'ไม่มีสิทธิ์เข้าถึงหลังบ้าน' : 'Unauthorized Account'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'th'
                ? `บัญชี ${user.email} ยังไม่ได้รับสิทธิ์ผู้ดูแลระบบ กรุณาเข้าสู่ระบบด้วยบัญชี ${PRIMARY_ADMIN_EMAIL}`
                : `The account ${user.email} does not have admin permissions. Please sign in with ${PRIMARY_ADMIN_EMAIL}.`}
            </p>
            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono break-all">
              UID: {user.uid}
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg cursor-pointer"
              >
                {lang === 'th' ? 'เปลี่ยนบัญชี Google' : 'Switch Account'}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0B1221] rounded-lg cursor-pointer"
              >
                {lang === 'th' ? 'ออกจากระบบ' : 'Sign Out'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Admin Header + Navigation Tabs */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-[#EA580C]">
                  {user.email}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1221]">
                  {lang === 'th' ? 'จัดการเนื้อหาและข้อความติดต่อ' : 'Content & Inquiry Management'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl self-start lg:self-auto">
                {[
                  {
                    id: 'inquiries' as AdminTab,
                    icon: Inbox,
                    label:
                      lang === 'th'
                        ? `ข้อความ (${newInquiryCount})`
                        : `Inquiries (${newInquiryCount})`,
                  },
                  {
                    id: 'profile' as AdminTab,
                    icon: UserCog,
                    label: lang === 'th' ? 'โปรไฟล์ & หน้าแรก' : 'Profile & Hero',
                  },
                  {
                    id: 'projects' as AdminTab,
                    icon: Layers,
                    label:
                      lang === 'th'
                        ? `ผลงาน (${displayProjects.length})`
                        : `Works (${displayProjects.length})`,
                  },
                  {
                    id: 'career' as AdminTab,
                    icon: Briefcase,
                    label: lang === 'th' ? 'ประสบการณ์ & สิทธิ์' : 'Career & Access',
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setActiveTab(tab.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EA580C] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1221] hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {actionError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-red-700">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{actionError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="text-xs font-semibold text-red-600 hover:text-red-800 shrink-0 cursor-pointer"
                >
                  {lang === 'th' ? 'ปิด' : 'Dismiss'}
                </button>
              </div>
            )}

            {/* TAB 1: INQUIRIES */}
            {activeTab === 'inquiries' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'new', 'reviewed', 'archived'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setInquiryFilter(status)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          inquiryFilter === status
                            ? 'bg-[#0B1221] text-white border-[#0B1221]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {status.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-xs text-slate-500">
                      {lang === 'th'
                        ? `ทั้งหมด ${filteredInquiries.length} รายการ`
                        : `Showing ${filteredInquiries.length} inquiries`}
                    </p>
                    <button
                      type="button"
                      disabled={filteredInquiries.length === 0}
                      onClick={handleExportInquiriesCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-slate-50 text-[#0B1221] border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Download className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                      <span>{lang === 'th' ? 'ส่งออก CSV (Excel)' : 'Export CSV'}</span>
                    </button>
                  </div>
                </div>

                {filteredInquiries.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
                    <Inbox className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0B1221]">
                      {lang === 'th' ? 'ยังไม่มีข้อความติดต่อในหมวดนี้' : 'No inquiries in this view'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {lang === 'th'
                        ? 'ข้อความที่ผู้เยี่ยมชมส่งจากแบบฟอร์มหน้าเว็บจะปรากฏที่นี่แบบเรียลไทม์'
                        : 'Messages submitted from the public Contact form appear here in real time.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredInquiries.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-base font-bold text-[#0B1221]">
                                {item.name}
                              </span>
                              {item.company && (
                                <span className="text-xs text-slate-500">· {item.company}</span>
                              )}
                              <span
                                className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${
                                  item.status === 'new'
                                    ? 'bg-orange-100 text-[#C2410C]'
                                    : item.status === 'reviewed'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {item.status.toUpperCase()}
                              </span>
                            </div>
                            {item.contactEmail && (
                              <p className="text-xs font-mono text-slate-500">
                                {item.contactEmail}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-slate-400">
                              {item.createdAt?.toDate
                                ? item.createdAt.toDate().toLocaleString()
                                : 'Just now'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(item)}
                              className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                              aria-label="Delete inquiry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl p-4 whitespace-pre-wrap">
                          {item.message}
                        </p>

                        {item.attachments && item.attachments.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                              <Paperclip className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                              <span>
                                {lang === 'th'
                                  ? `ไฟล์แนบ (${item.attachments.length} ไฟล์)`
                                  : `Attachments (${item.attachments.length})`}
                              </span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {item.attachments.map((att) => {
                                const sizeLabel =
                                  att.size < 1024 * 1024
                                    ? `${Math.max(1, Math.round(att.size / 1024))} KB`
                                    : `${(att.size / (1024 * 1024)).toFixed(1)} MB`;
                                const isDownloading = downloadingFile === att.storedName;
                                return (
                                  <button
                                    key={att.storedName}
                                    type="button"
                                    disabled={isDownloading}
                                    onClick={() => handleDownloadAttachment(att, item.id)}
                                    className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold bg-orange-50 hover:bg-orange-100 text-[#0B1221] border border-orange-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    {isDownloading ? (
                                      <Loader2
                                        className="w-3.5 h-3.5 text-[#EA580C] animate-spin shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Download
                                        className="w-3.5 h-3.5 text-[#EA580C] shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="max-w-[220px] truncate">{att.fileName}</span>
                                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                      ({sizeLabel})
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                          <input
                            type="text"
                            maxLength={1000}
                            value={noteDrafts[item.id] ?? item.adminNote}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              lang === 'th'
                                ? 'บันทึกโน้ตภายในสำหรับผู้ดูแล...'
                                : 'Internal admin note...'
                            }
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs text-[#0B1221] focus:outline-none focus:border-[#EA580C]"
                          />
                          <div className="flex items-center gap-2">
                            <select
                              value={item.status}
                              onChange={(e) =>
                                handleUpdateInquiry(
                                  item.id,
                                  e.target.value as InquiryStatus,
                                  noteDrafts[item.id] ?? item.adminNote
                                )
                              }
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0B1221] bg-white focus:outline-none focus:border-[#EA580C]"
                            >
                              <option value="new">New</option>
                              <option value="reviewed">Reviewed</option>
                              <option value="archived">Archived</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateInquiry(
                                  item.id,
                                  item.status,
                                  noteDrafts[item.id] ?? item.adminNote
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{lang === 'th' ? 'บันทึก' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: PROFILE & HERO EDITOR */}
            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0B1221]">
                      {lang === 'th'
                        ? 'แก้ไขข้อมูลหน้าแรกและข้อมูลติดต่อ'
                        : 'Executive Profile & Hero Content'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {lang === 'th'
                        ? 'อัปเดตแล้วจะแสดงผลบนหน้าเว็บไซต์ทันที'
                        : 'Updates sync live to the public portfolio site.'}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {savingProfile
                        ? lang === 'th'
                          ? 'กำลังบันทึก...'
                          : 'Saving...'
                        : lang === 'th'
                          ? 'บันทึกการเปลี่ยนแปลง'
                          : 'Save Profile'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FieldInput
                    label="Brand Wordmark"
                    maxLength={80}
                    value={profileForm.shortBrand}
                    onChange={(v) => setProfileForm({ ...profileForm, shortBrand: v })}
                  />
                  <FieldInput
                    label="Phone"
                    maxLength={32}
                    value={profileForm.phone}
                    onChange={(v) => setProfileForm({ ...profileForm, phone: v })}
                  />
                  <FieldInput
                    label="Name (English)"
                    maxLength={120}
                    value={profileForm.name.en}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        name: { ...profileForm.name, en: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Name (Thai)"
                    maxLength={120}
                    value={profileForm.name.th}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        name: { ...profileForm.name, th: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Role Subtitle (English)"
                    maxLength={200}
                    value={profileForm.role.en}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        role: { ...profileForm.role, en: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Role Subtitle (Thai)"
                    maxLength={200}
                    value={profileForm.role.th}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        role: { ...profileForm.role, th: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Hero Headline (English)"
                    maxLength={240}
                    value={profileForm.headline.en}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        headline: { ...profileForm.headline, en: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Hero Headline (Thai)"
                    maxLength={240}
                    value={profileForm.headline.th}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        headline: { ...profileForm.headline, th: v },
                      })
                    }
                  />
                  <FieldTextarea
                    label="Hero Summary (English)"
                    maxLength={600}
                    value={profileForm.lead.en}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        lead: { ...profileForm.lead, en: v },
                      })
                    }
                  />
                  <FieldTextarea
                    label="Hero Summary (Thai)"
                    maxLength={600}
                    value={profileForm.lead.th}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        lead: { ...profileForm.lead, th: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Current Company"
                    maxLength={160}
                    value={profileForm.currentCompany}
                    onChange={(v) => setProfileForm({ ...profileForm, currentCompany: v })}
                  />
                  <FieldInput
                    label="Current Role"
                    maxLength={160}
                    value={profileForm.currentRole}
                    onChange={(v) => setProfileForm({ ...profileForm, currentRole: v })}
                  />
                  <FieldInput
                    label="Current Period"
                    maxLength={80}
                    value={profileForm.currentPeriod}
                    onChange={(v) => setProfileForm({ ...profileForm, currentPeriod: v })}
                  />
                  <FieldInput
                    label="Public Contact Email"
                    maxLength={160}
                    value={profileForm.email}
                    onChange={(v) => setProfileForm({ ...profileForm, email: v })}
                  />
                  <FieldInput
                    label="Location (English)"
                    maxLength={120}
                    value={profileForm.location.en}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        location: { ...profileForm.location, en: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Location (Thai)"
                    maxLength={120}
                    value={profileForm.location.th}
                    onChange={(v) =>
                      setProfileForm({
                        ...profileForm,
                        location: { ...profileForm.location, th: v },
                      })
                    }
                  />
                  <FieldInput
                    label="Address"
                    maxLength={300}
                    value={profileForm.address}
                    onChange={(v) => setProfileForm({ ...profileForm, address: v })}
                  />
                  <FieldInput
                    label="CV PDF URL"
                    maxLength={1500}
                    value={profileForm.cvPdf}
                    onChange={(v) => setProfileForm({ ...profileForm, cvPdf: v })}
                  />
                  <FieldInput
                    label="Portrait Image URL"
                    maxLength={1500}
                    value={profileForm.portrait}
                    onChange={(v) => setProfileForm({ ...profileForm, portrait: v })}
                  />
                </div>
              </form>
            )}

            {/* TAB 3: PORTFOLIO PROJECTS MANAGER */}
            {activeTab === 'projects' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    {cloudProjects.length === 0
                      ? lang === 'th'
                        ? 'แสดงผลงานต้นฉบับทั้ง 8 รายการ — กด "แก้ไข" ที่รายการที่ 07 เพื่ออัปโหลดคลิปหรือวางลิงก์วิดีโอได้ทันที'
                        : 'Showing all 8 built-in works — click Edit on 07 to upload video clips or link URLs right away.'
                      : lang === 'th'
                        ? `มีผลงานบน Cloud ทั้งหมด ${cloudProjects.length} รายการ`
                        : `${cloudProjects.length} projects managed in Firestore`}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleSeedDefaultProjects}
                      disabled={seedingProjects}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border border-slate-200 hover:border-[#EA580C] text-[#0B1221] rounded-lg cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                      <span>
                        {seedingProjects
                          ? 'Syncing...'
                          : lang === 'th'
                            ? 'นำเข้าผลงานต้นฉบับ 8 ชิ้น'
                            : 'Sync 8 Default Works'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setEditingProject({
                          id: `case-${Date.now()}`,
                          index: String(displayProjects.length + 1).padStart(2, '0'),
                          order: displayProjects.length + 1,
                          category: 'campaigns',
                          categoryLabel: { th: 'คอนเทนต์และวิดีโอ', en: 'Content & Video' },
                          client: 'Client Name',
                          year: '2026',
                          title: { th: '', en: '' },
                          summary: { th: '', en: '' },
                          impact: { th: '', en: '' },
                          coverImage: '/assets/portfolio/crm_dashboard.png',
                          coverType: 'image',
                          images: [],
                          deliverables: [],
                          gridSpan: 'standard',
                          isPublished: true,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'th' ? 'เพิ่มผลงานใหม่' : 'New Project'}</span>
                    </button>
                  </div>
                </div>

                {/* One-Step Drag & Drop Instant Video Publisher for Work 07 */}
                <label
                  onDragOver={(e: DragEvent<HTMLLabelElement>) => {
                    e.preventDefault();
                    setQuickDropActive(true);
                  }}
                  onDragLeave={(e: DragEvent<HTMLLabelElement>) => {
                    e.preventDefault();
                    setQuickDropActive(false);
                  }}
                  onDrop={async (e: DragEvent<HTMLLabelElement>) => {
                    e.preventDefault();
                    setQuickDropActive(false);
                    if (!user || uploadingTarget !== null) return;
                    const droppedFiles = Array.from(e.dataTransfer.files || []).slice(0, 10);
                    if (droppedFiles.length === 0) return;
                    setUploadingTarget('quick-drop');
                    setActionError(null);
                    try {
                      const uploadedClips: UploadedMediaResult[] = [];
                      for (const file of droppedFiles) {
                        const res = await uploadMediaToServer(file, user, lang, setUploadPercent);
                        uploadedClips.push(res);
                      }
                      const videoReelsTarget =
                        displayProjects.find((p) => p.id === 'video-reels') ||
                        displayProjects[0];
                      if (videoReelsTarget) {
                        const updated = await publishClipsToProject({
                          targetProject: videoReelsTarget,
                          clips: uploadedClips,
                          hasCloudProjects: cloudProjects.length > 0,
                          orderFallback: videoReelsTarget.order || 7,
                        });
                        if (editingProject?.id === updated.id) {
                          setEditingProject({
                            ...updated,
                            order: updated.order ?? 7,
                            isPublished: updated.isPublished ?? true,
                          });
                        }
                      }
                      void refreshServerVideos();
                      showToast(
                        lang === 'th'
                          ? `อัปโหลด ${uploadedClips.length} คลิปขึ้นหน้าเว็บ 07 ทันทีเรียบร้อย!`
                          : `Published ${uploadedClips.length} clip(s) live to Work 07!`
                      );
                    } catch (err) {
                      setActionError(formatActionError(err, lang));
                    } finally {
                      setUploadingTarget(null);
                    }
                  }}
                  className={`block rounded-2xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                    quickDropActive
                      ? 'border-[#EA580C] bg-orange-50'
                      : 'border-orange-300/80 bg-orange-50/40 hover:bg-orange-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                      {uploadingTarget === 'quick-drop' ? (
                        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Film className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-[#0B1221]">
                        {uploadingTarget === 'quick-drop'
                          ? lang === 'th'
                            ? `กำลังอัปโหลดและนำคลิปขึ้นหน้าเว็บ... ${uploadPercent}%`
                            : `Uploading & publishing live... ${uploadPercent}%`
                          : lang === 'th'
                            ? 'โยนไฟล์วิดีโอมาวางตรงนี้ (หรือกดเลือกไฟล์) เพื่อนำขึ้นหน้าเว็บ 07 ทันที'
                            : 'Drop video clips here (or click to browse) to publish live to Work 07'}
                      </p>
                      <p className="text-xs text-slate-600">
                        {lang === 'th'
                          ? 'รองรับ MP4, MOV, WebM สูงสุด 150 MB · อัปโหลด แปลงไฟล์ และแสดงบนการ์ดหน้าแรกอัตโนมัติ ไม่ต้องกด Save ซ้ำ'
                          : 'Supports MP4, MOV, WebM up to 150 MB · Auto-optimizes and saves directly to your live site.'}
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    multiple
                    accept="video/mp4,video/webm,video/quicktime"
                    className="sr-only"
                    disabled={uploadingTarget !== null}
                    onChange={async (e) => {
                      const pickedFiles = Array.from(e.target.files || []).slice(0, 10);
                      e.target.value = '';
                      if (!user || pickedFiles.length === 0) return;
                      setUploadingTarget('quick-drop');
                      setActionError(null);
                      try {
                        const uploadedClips: UploadedMediaResult[] = [];
                        for (const file of pickedFiles) {
                          const res = await uploadMediaToServer(file, user, lang, setUploadPercent);
                          uploadedClips.push(res);
                        }
                        const videoReelsTarget =
                          displayProjects.find((p) => p.id === 'video-reels') ||
                          displayProjects[0];
                        if (videoReelsTarget) {
                          const updated = await publishClipsToProject({
                            targetProject: videoReelsTarget,
                            clips: uploadedClips,
                            hasCloudProjects: cloudProjects.length > 0,
                            orderFallback: videoReelsTarget.order || 7,
                          });
                          if (editingProject?.id === updated.id) {
                            setEditingProject({
                              ...updated,
                              order: updated.order ?? 7,
                              isPublished: updated.isPublished ?? true,
                            });
                          }
                        }
                        void refreshServerVideos();
                        showToast(
                          lang === 'th'
                            ? `อัปโหลด ${uploadedClips.length} คลิปขึ้นหน้าเว็บ 07 ทันทีเรียบร้อย!`
                            : `Published ${uploadedClips.length} clip(s) live to Work 07!`
                        );
                      } catch (err) {
                        setActionError(formatActionError(err, lang));
                      } finally {
                        setUploadingTarget(null);
                      }
                    }}
                  />
                </label>

                {editingProject && (
                  <form
                    onSubmit={handleSaveProject}
                    className="bg-white border-2 border-[#EA580C]/40 rounded-2xl p-6 space-y-5"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <h3 className="font-display text-lg font-bold">
                        {lang === 'th' ? 'แก้ไข / เพิ่มผลงาน' : 'Edit Portfolio Project'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setEditingProject(null);
                        }}
                        className="text-xs font-semibold text-slate-500 hover:text-[#0B1221] cursor-pointer"
                      >
                        {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FieldInput
                        label="Project Slug ID"
                        maxLength={128}
                        value={editingProject.id}
                        onChange={(v) => setEditingProject({ ...editingProject, id: v })}
                      />
                      <FieldInput
                        label="Index (e.g. 01)"
                        maxLength={8}
                        value={editingProject.index}
                        onChange={(v) => setEditingProject({ ...editingProject, index: v })}
                      />
                      <FieldInput
                        label="Sort Order"
                        type="number"
                        value={String(editingProject.order)}
                        onChange={(v) =>
                          setEditingProject({ ...editingProject, order: Number(v) || 1 })
                        }
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Category
                        </label>
                        <select
                          value={editingProject.category}
                          onChange={(e) =>
                            setEditingProject({
                              ...editingProject,
                              category: e.target.value as Exclude<PortfolioCategory, 'all'>,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                        >
                          <option value="product">product</option>
                          <option value="branding">branding</option>
                          <option value="campaigns">campaigns</option>
                          <option value="events">events</option>
                        </select>
                      </div>
                      <FieldInput
                        label="Client"
                        maxLength={120}
                        value={editingProject.client}
                        onChange={(v) => setEditingProject({ ...editingProject, client: v })}
                      />
                      <FieldInput
                        label="Year"
                        maxLength={16}
                        value={editingProject.year}
                        onChange={(v) => setEditingProject({ ...editingProject, year: v })}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldInput
                        label="Title (English)"
                        maxLength={240}
                        value={editingProject.title.en}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            title: { ...editingProject.title, en: v },
                          })
                        }
                      />
                      <FieldInput
                        label="Title (Thai)"
                        maxLength={240}
                        value={editingProject.title.th}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            title: { ...editingProject.title, th: v },
                          })
                        }
                      />
                      <FieldTextarea
                        label="Summary (English)"
                        maxLength={1200}
                        value={editingProject.summary.en}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            summary: { ...editingProject.summary, en: v },
                          })
                        }
                      />
                      <FieldTextarea
                        label="Summary (Thai)"
                        maxLength={1200}
                        value={editingProject.summary.th}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            summary: { ...editingProject.summary, th: v },
                          })
                        }
                      />
                      <FieldInput
                        label="Impact Line (English)"
                        maxLength={300}
                        value={editingProject.impact.en}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            impact: { ...editingProject.impact, en: v },
                          })
                        }
                      />
                      <FieldInput
                        label="Impact Line (Thai)"
                        maxLength={300}
                        value={editingProject.impact.th}
                        onChange={(v) =>
                          setEditingProject({
                            ...editingProject,
                            impact: { ...editingProject.impact, th: v },
                          })
                        }
                      />

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-xs font-semibold text-slate-700">
                            {lang === 'th' ? 'Cover Media (หน้าปกการ์ด)' : 'Cover Media URL'}
                          </label>
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-orange-50 hover:bg-orange-100 text-[#C2410C] border border-orange-200 rounded-md cursor-pointer">
                            {uploadingTarget === 'cover' ? (
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <Upload className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>
                              {uploadingTarget === 'cover'
                                ? lang === 'th'
                                  ? 'กำลังอัปโหลด...'
                                  : 'Uploading...'
                                : lang === 'th'
                                  ? 'อัปโหลดวิดีโอ/รูปหน้าปก'
                                  : 'Upload Cover'}
                            </span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                              className="sr-only"
                              disabled={uploadingTarget !== null}
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file || !editingProject) return;
                                setUploadingTarget('cover');
                                setActionError(null);
                                try {
                                  const uploaded = await uploadMediaFile(file);
                                  const nextCoverPoster =
                                    uploaded.posterUrl ||
                                    (editingProject.coverPoster &&
                                    !isMissingLocalAsset(editingProject.coverPoster)
                                      ? editingProject.coverPoster
                                      : undefined);
                                  const nextProject: CloudProjectItem = {
                                    ...editingProject,
                                    coverImage: uploaded.url,
                                    coverType: uploaded.mediaType,
                                    coverPoster: nextCoverPoster,
                                  };
                                  setEditingProject(nextProject);
                                  void refreshServerVideos();
                                  const saved =
                                    nextProject.title.en.trim() || nextProject.title.th.trim()
                                      ? await persistProject(nextProject)
                                      : false;
                                  showToast(
                                    saved
                                      ? lang === 'th'
                                        ? 'อัปโหลดและบันทึกหน้าปกขึ้นหน้าเว็บเรียบร้อย!'
                                        : 'Cover uploaded & saved live!'
                                      : lang === 'th'
                                        ? 'อัปโหลดหน้าปกเรียบร้อย (กรอกชื่อผลงานแล้วกด Save Project)'
                                        : 'Cover uploaded'
                                  );
                                } catch (err) {
                                  setActionError(formatActionError(err, lang));
                                } finally {
                                  setUploadingTarget(null);
                                }
                              }}
                            />
                          </label>
                        </div>
                        <input
                          type="text"
                          maxLength={1500}
                          value={editingProject.coverImage}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, coverImage: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B1221] focus:outline-none focus:border-[#EA580C]"
                        />
                        {editingProject.coverImage &&
                          !isMissingLocalAsset(editingProject.coverImage) &&
                          (editingProject.coverType === 'video' ? (
                            <video
                              src={editingProject.coverImage}
                              poster={
                                editingProject.coverPoster &&
                                !isMissingLocalAsset(editingProject.coverPoster)
                                  ? editingProject.coverPoster
                                  : undefined
                              }
                              controls
                              playsInline
                              preload="metadata"
                              className="w-full max-h-48 rounded-lg bg-black mt-2 border border-slate-200"
                            />
                          ) : (
                            <img
                              src={editingProject.coverImage}
                              alt="Cover preview"
                              className="w-full max-h-48 object-cover rounded-lg mt-2 border border-slate-200"
                            />
                          ))}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Cover Type
                          </label>
                          <select
                            value={editingProject.coverType || 'image'}
                            onChange={(e) =>
                              setEditingProject({
                                ...editingProject,
                                coverType: e.target.value as 'image' | 'video',
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                          >
                            <option value="image">image</option>
                            <option value="video">video</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Grid Span
                          </label>
                          <select
                            value={editingProject.gridSpan}
                            onChange={(e) =>
                              setEditingProject({
                                ...editingProject,
                                gridSpan: e.target.value as 'featured' | 'tall' | 'standard',
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                          >
                            <option value="featured">featured</option>
                            <option value="tall">tall</option>
                            <option value="standard">standard</option>
                          </select>
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B1221] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingProject.isPublished}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  isPublished: e.target.checked,
                                })
                              }
                              className="accent-[#EA580C]"
                            />
                            <span>Published</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Gallery / Video Reels Editor */}
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#0B1221]">
                            {lang === 'th'
                              ? 'รายการคลิปวิดีโอ / รูปภาพในแกลเลอรี (อัปโหลด MP4, MOV, WebM หรือใส่ลิงก์ YouTube / Drive)'
                              : 'Gallery Clips & Images (Upload MP4 / MOV / WebM or paste YouTube / Drive URLs)'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {lang === 'th'
                              ? 'อัปโหลดไฟล์จากเครื่องได้สูงสุดไฟล์ละ 150 MB (รวมสูงสุด 20 รายการ)'
                              : 'Upload video/image files directly (up to 150 MB each, max 20 items).'}
                          </p>
                        </div>
                        {editingProject.images.length < 20 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg cursor-pointer">
                              {uploadingTarget === 'new-clip' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>
                                {uploadingTarget === 'new-clip'
                                  ? lang === 'th'
                                    ? `กำลังอัปโหลดคลิป${uploadPercent > 0 ? ` ${uploadPercent}%` : '...'}`
                                    : `Uploading${uploadPercent > 0 ? ` ${uploadPercent}%` : '...'}`
                                  : lang === 'th'
                                    ? 'อัปโหลดไฟล์คลิป / รูป'
                                    : 'Upload Clip / Image'}
                              </span>
                              <input
                                type="file"
                                multiple
                                accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                                className="sr-only"
                                disabled={uploadingTarget !== null}
                                onChange={async (e) => {
                                  const files = Array.from(e.target.files || []);
                                  e.target.value = '';
                                  if (files.length === 0 || !editingProject) return;
                                  setUploadingTarget('new-clip');
                                  setActionError(null);
                                  try {
                                    const remainingSlots = Math.max(
                                      0,
                                      20 - editingProject.images.length
                                    );
                                    const batchFiles = files.slice(0, remainingSlots);
                                    const newItems: {
                                      src: string;
                                      poster?: string;
                                      type: 'video' | 'image';
                                      caption: { th: string; en: string };
                                    }[] = [];

                                    for (const file of batchFiles) {
                                      const uploaded = await uploadMediaFile(file);
                                      const cleanLabel = file.name.replace(/\.[^.]+$/, '');
                                      newItems.push({
                                        src: uploaded.url,
                                        poster: uploaded.posterUrl,
                                        type: uploaded.mediaType,
                                        caption: {
                                          th: cleanLabel,
                                          en: cleanLabel,
                                        },
                                      });
                                    }

                                    const updatedImages = [...editingProject.images];
                                    const remainingNew: typeof newItems = [];

                                    for (const item of newItems) {
                                      const missingIdx = updatedImages.findIndex((existing) =>
                                        isMissingLocalAsset(existing.src)
                                      );
                                      if (missingIdx !== -1) {
                                        const oldItem = updatedImages[missingIdx];
                                        updatedImages[missingIdx] = {
                                          ...oldItem,
                                          src: item.src,
                                          type: item.type,
                                          poster:
                                            item.poster ||
                                            (oldItem.poster &&
                                            !isMissingLocalAsset(oldItem.poster)
                                              ? oldItem.poster
                                              : undefined),
                                          caption:
                                            oldItem.caption.en.trim() || oldItem.caption.th.trim()
                                              ? oldItem.caption
                                              : item.caption,
                                        };
                                      } else {
                                        remainingNew.push(item);
                                      }
                                    }

                                    const mergedImages = [
                                      ...updatedImages,
                                      ...remainingNew,
                                    ].slice(0, 20);
                                    const shouldSyncCover =
                                      newItems[0]?.type === 'video' &&
                                      (!editingProject.coverImage ||
                                        isMissingLocalAsset(editingProject.coverImage) ||
                                        editingProject.coverImage ===
                                          '/assets/portfolio/crm_dashboard.png');
                                    const nextCoverPoster = shouldSyncCover
                                      ? newItems[0].poster
                                      : editingProject.coverPoster &&
                                          !isMissingLocalAsset(editingProject.coverPoster)
                                        ? editingProject.coverPoster
                                        : newItems[0]?.poster;

                                    const nextProject: CloudProjectItem = {
                                      ...editingProject,
                                      coverImage: shouldSyncCover
                                        ? newItems[0].src
                                        : editingProject.coverImage,
                                      coverType: shouldSyncCover
                                        ? 'video'
                                        : editingProject.coverType,
                                      coverPoster: nextCoverPoster,
                                      images: mergedImages,
                                    };

                                    setEditingProject(nextProject);
                                    void refreshServerVideos();

                                    const saved =
                                      nextProject.title.en.trim() || nextProject.title.th.trim()
                                        ? await persistProject(nextProject)
                                        : false;
                                    showToast(
                                      saved
                                        ? lang === 'th'
                                          ? `อัปโหลดและบันทึก ${newItems.length} ไฟล์ขึ้นหน้าเว็บเรียบร้อย!`
                                          : `Uploaded & saved ${newItems.length} file(s) live!`
                                        : lang === 'th'
                                          ? `อัปโหลด ${newItems.length} ไฟล์เรียบร้อย กด Save Project เพื่อบันทึก`
                                          : `Uploaded ${newItems.length} media file(s). Click Save Project to publish.`
                                    );
                                  } catch (err) {
                                    setActionError(formatActionError(err, lang));
                                  } finally {
                                    setUploadingTarget(null);
                                  }
                                }}
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                setEditingProject({
                                  ...editingProject,
                                  images: [
                                    ...editingProject.images,
                                    {
                                      src: '',
                                      type: editingProject.coverType || 'video',
                                      caption: { th: '', en: '' },
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0B1221] rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{lang === 'th' ? 'เพิ่มช่องวางลิงก์' : 'Add URL Slot'}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {serverVideos.length > 0 && (
                        <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-3 space-y-2">
                          <p className="text-xs font-bold text-[#0B1221]">
                            {lang === 'th'
                              ? `คลิปที่อัปโหลดบนเซิร์ฟเวอร์ (${serverVideos.length} ไฟล์)`
                              : `Uploaded Videos on Server (${serverVideos.length})`}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {serverVideos.map((vid) => {
                              const alreadyUsed =
                                editingProject.coverImage === vid.url ||
                                editingProject.images.some((m) => m.src === vid.url);
                              const sizeMb = (vid.size / (1024 * 1024)).toFixed(1);
                              const shortName = vid.fileName.replace(/^\d+_[a-f0-9]+_/i, '');
                              return (
                                <button
                                  key={vid.url}
                                  type="button"
                                  disabled={alreadyUsed || savingProject}
                                  onClick={async () => {
                                    const updatedImages = [...editingProject.images];
                                    const missingIdx = updatedImages.findIndex((m) =>
                                      isMissingLocalAsset(m.src)
                                    );
                                    const cleanTitle = shortName.replace(/\.[^.]+$/, '');
                                    if (missingIdx !== -1) {
                                      const oldItem = updatedImages[missingIdx];
                                      updatedImages[missingIdx] = {
                                        ...oldItem,
                                        src: vid.url,
                                        type: 'video',
                                        poster:
                                          vid.posterUrl ||
                                          (oldItem.poster &&
                                          !isMissingLocalAsset(oldItem.poster)
                                            ? oldItem.poster
                                            : undefined),
                                      };
                                    } else if (updatedImages.length < 20) {
                                      updatedImages.push({
                                        src: vid.url,
                                        type: 'video',
                                        poster: vid.posterUrl,
                                        caption: { th: cleanTitle, en: cleanTitle },
                                      });
                                    }
                                    const shouldSyncCover =
                                      !editingProject.coverImage ||
                                      isMissingLocalAsset(editingProject.coverImage) ||
                                      editingProject.coverImage ===
                                        '/assets/portfolio/crm_dashboard.png';
                                    const nextProject: CloudProjectItem = {
                                      ...editingProject,
                                      coverImage: shouldSyncCover
                                        ? vid.url
                                        : editingProject.coverImage,
                                      coverType: shouldSyncCover
                                        ? 'video'
                                        : editingProject.coverType,
                                      coverPoster: shouldSyncCover
                                        ? vid.posterUrl
                                        : editingProject.coverPoster,
                                      images: updatedImages,
                                    };
                                    setEditingProject(nextProject);
                                    if (
                                      nextProject.title.en.trim() ||
                                      nextProject.title.th.trim()
                                    ) {
                                      const ok = await persistProject(nextProject);
                                      if (ok) {
                                        showToast(
                                          lang === 'th'
                                            ? 'ใส่คลิปและบันทึกขึ้นหน้าเว็บเรียบร้อย!'
                                            : 'Attached clip & saved live!'
                                        );
                                      }
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                                    alreadyUsed
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default'
                                      : 'bg-white border-orange-300 text-[#C2410C] hover:bg-orange-100 cursor-pointer'
                                  }`}
                                >
                                  <Film className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span className="max-w-[180px] truncate">{shortName}</span>
                                  <span className="text-[10px] opacity-75">({sizeMb} MB)</span>
                                  <span>
                                    {alreadyUsed
                                      ? lang === 'th'
                                        ? '· ใช้งานอยู่'
                                        : '· Attached'
                                      : lang === 'th'
                                        ? '· กดใส่คลิปนี้'
                                        : '· Use Clip'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="space-y-3 max-h-[32rem] overflow-y-auto pr-1">
                        {editingProject.images.map((media, idx) => {
                          const isMissingDefaultReel = isMissingLocalAsset(media.src);
                          const slideUploadKey = `slide-${idx}`;
                          const posterUploadKey = `poster-${idx}`;
                          const isDirectVideoPreview =
                            media.type === 'video' &&
                            Boolean(media.src.trim()) &&
                            !isMissingDefaultReel &&
                            !/youtube\.com|youtu\.be|drive\.google\.com|vimeo\.com/i.test(
                              media.src
                            );
                          const cleanPoster =
                            media.poster && !isMissingLocalAsset(media.poster)
                              ? media.poster
                              : undefined;
                          return (
                            <div
                              key={idx}
                              className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-[#EA580C]">
                                    #{String(idx + 1).padStart(2, '0')}
                                  </span>
                                  {isMissingDefaultReel && (
                                    <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                                      {lang === 'th'
                                        ? 'ไฟล์เดิมหายจากการ Remix — กดอัปโหลดไฟล์ใหม่หรือวางลิงก์แทนได้'
                                        : 'Missing remixed file — upload new clip or paste URL'}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-orange-50 text-[#C2410C] border border-orange-200 rounded-md cursor-pointer">
                                    {uploadingTarget === slideUploadKey ? (
                                      <Loader2
                                        className="w-3 h-3 animate-spin"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Upload className="w-3 h-3" aria-hidden="true" />
                                    )}
                                    <span>
                                      {uploadingTarget === slideUploadKey
                                        ? lang === 'th'
                                          ? `กำลังอัปโหลด${uploadPercent > 0 ? ` ${uploadPercent}%` : '...'}`
                                          : `Uploading${uploadPercent > 0 ? ` ${uploadPercent}%` : '...'}`
                                        : lang === 'th'
                                          ? 'อัปโหลดคลิป/รูป'
                                          : 'Upload File'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp"
                                      className="sr-only"
                                      disabled={uploadingTarget !== null}
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = '';
                                        if (!file || !editingProject) return;
                                        setUploadingTarget(slideUploadKey);
                                        setActionError(null);
                                        try {
                                          const uploaded = await uploadMediaFile(file);
                                          const next = [...editingProject.images];
                                          const current = next[idx];
                                          if (!current) return;
                                          next[idx] = {
                                            ...current,
                                            src: uploaded.url,
                                            type: uploaded.mediaType,
                                            poster:
                                              uploaded.posterUrl ||
                                              (current.poster &&
                                              !isMissingLocalAsset(current.poster)
                                                ? current.poster
                                                : undefined),
                                          };
                                          const shouldSyncCover =
                                            uploaded.mediaType === 'video' &&
                                            (!editingProject.coverImage ||
                                              isMissingLocalAsset(editingProject.coverImage) ||
                                              editingProject.coverImage ===
                                                '/assets/portfolio/crm_dashboard.png');
                                          const nextCoverPoster = shouldSyncCover
                                            ? uploaded.posterUrl
                                            : editingProject.coverPoster &&
                                                !isMissingLocalAsset(editingProject.coverPoster)
                                              ? editingProject.coverPoster
                                              : uploaded.posterUrl;
                                          const nextProject: CloudProjectItem = {
                                            ...editingProject,
                                            coverImage: shouldSyncCover
                                              ? uploaded.url
                                              : editingProject.coverImage,
                                            coverType: shouldSyncCover
                                              ? 'video'
                                              : editingProject.coverType,
                                            coverPoster: nextCoverPoster,
                                            images: next,
                                          };
                                          setEditingProject(nextProject);
                                          void refreshServerVideos();
                                          const saved =
                                            nextProject.title.en.trim() ||
                                            nextProject.title.th.trim()
                                              ? await persistProject(nextProject)
                                              : false;
                                          showToast(
                                            saved
                                              ? lang === 'th'
                                                ? `อัปโหลดและบันทึก #${String(idx + 1).padStart(2, '0')} ขึ้นหน้าเว็บเรียบร้อย!`
                                                : `Uploaded & saved #${String(idx + 1).padStart(2, '0')} live!`
                                              : lang === 'th'
                                                ? `อัปโหลด #${String(idx + 1).padStart(2, '0')} สำเร็จ`
                                                : `Uploaded item #${String(idx + 1).padStart(2, '0')}`
                                          );
                                        } catch (err) {
                                          setActionError(formatActionError(err, lang));
                                        } finally {
                                          setUploadingTarget(null);
                                        }
                                      }}
                                    />
                                  </label>

                                  <label className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-md cursor-pointer">
                                    {uploadingTarget === posterUploadKey ? (
                                      <Loader2
                                        className="w-3 h-3 animate-spin"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Upload className="w-3 h-3" aria-hidden="true" />
                                    )}
                                    <span>{lang === 'th' ? 'ปกคลิป' : 'Poster'}</span>
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      className="sr-only"
                                      disabled={uploadingTarget !== null}
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = '';
                                        if (!file || !editingProject) return;
                                        setUploadingTarget(posterUploadKey);
                                        setActionError(null);
                                        try {
                                          const uploaded = await uploadMediaFile(file);
                                          const next = [...editingProject.images];
                                          const current = next[idx];
                                          if (!current) return;
                                          next[idx] = { ...current, poster: uploaded.url };
                                          const nextProject: CloudProjectItem = {
                                            ...editingProject,
                                            coverPoster:
                                              idx === 0 ||
                                              !editingProject.coverPoster ||
                                              isMissingLocalAsset(editingProject.coverPoster)
                                                ? uploaded.url
                                                : editingProject.coverPoster,
                                            images: next,
                                          };
                                          setEditingProject(nextProject);
                                          const saved =
                                            nextProject.title.en.trim() ||
                                            nextProject.title.th.trim()
                                              ? await persistProject(nextProject)
                                              : false;
                                          showToast(
                                            saved
                                              ? lang === 'th'
                                                ? 'อัปโหลดและบันทึกภาพปกคลิปเรียบร้อย!'
                                                : 'Poster uploaded & saved!'
                                              : lang === 'th'
                                                ? 'อัปโหลดภาพปกคลิปเรียบร้อย'
                                                : 'Poster image uploaded'
                                          );
                                        } catch (err) {
                                          setActionError(formatActionError(err, lang));
                                        } finally {
                                          setUploadingTarget(null);
                                        }
                                      }}
                                    />
                                  </label>

                                  <select
                                    value={media.type || 'image'}
                                    onChange={(e) => {
                                      const next = [...editingProject.images];
                                      next[idx] = {
                                        ...media,
                                        type: e.target.value as 'image' | 'video',
                                      };
                                      setEditingProject({ ...editingProject, images: next });
                                    }}
                                    className="rounded-md border border-slate-200 px-2 py-1 text-xs bg-white"
                                  >
                                    <option value="image">image</option>
                                    <option value="video">video</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = editingProject.images.filter(
                                        (_, i) => i !== idx
                                      );
                                      setEditingProject({ ...editingProject, images: next });
                                    }}
                                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                    aria-label="Remove media item"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isDirectVideoPreview && (
                                <video
                                  src={media.src}
                                  poster={cleanPoster}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full max-h-44 rounded-lg bg-black border border-slate-200"
                                />
                              )}

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  maxLength={1500}
                                  placeholder="Media URL (MP4 / YouTube / Google Drive / Vimeo / Image)"
                                  value={media.src}
                                  onChange={(e) => {
                                    const nextVal = e.target.value;
                                    const next = [...editingProject.images];
                                    next[idx] = { ...media, src: nextVal };
                                    const shouldSyncCover =
                                      media.type === 'video' &&
                                      nextVal.trim().length > 0 &&
                                      (!editingProject.coverImage ||
                                        isMissingLocalAsset(editingProject.coverImage));
                                    setEditingProject({
                                      ...editingProject,
                                      coverImage: shouldSyncCover
                                        ? nextVal.trim()
                                        : editingProject.coverImage,
                                      images: next,
                                    });
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="text"
                                  maxLength={1500}
                                  placeholder="Poster Image URL (optional)"
                                  value={media.poster || ''}
                                  onChange={(e) => {
                                    const next = [...editingProject.images];
                                    next[idx] = { ...media, poster: e.target.value };
                                    setEditingProject({ ...editingProject, images: next });
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="text"
                                  maxLength={300}
                                  placeholder="Caption (English)"
                                  value={media.caption.en}
                                  onChange={(e) => {
                                    const next = [...editingProject.images];
                                    next[idx] = {
                                      ...media,
                                      caption: { ...media.caption, en: e.target.value },
                                    };
                                    setEditingProject({ ...editingProject, images: next });
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  type="text"
                                  maxLength={300}
                                  placeholder="Caption (Thai)"
                                  value={media.caption.th}
                                  onChange={(e) => {
                                    const next = [...editingProject.images];
                                    next[idx] = {
                                      ...media,
                                      caption: { ...media.caption, th: e.target.value },
                                    };
                                    setEditingProject({ ...editingProject, images: next });
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingProject || uploadingTarget !== null}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white rounded-xl cursor-pointer"
                      >
                        <Save className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {savingProject
                            ? lang === 'th'
                              ? 'กำลังบันทึก...'
                              : 'Saving...'
                            : lang === 'th'
                              ? 'บันทึกผลงาน'
                              : 'Save Project'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#EA580C]">
                            {proj.index}
                          </span>
                          <span>· {proj.category}</span>
                          <span>· {proj.client}</span>
                          {!proj.isPublished && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                              Draft
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0B1221] truncate">
                          {proj.title[lang]}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {proj.summary[lang]}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleProjectPublished(proj)}
                          className="p-2 text-slate-500 hover:text-[#EA580C] rounded-lg hover:bg-orange-50 cursor-pointer"
                          title={proj.isPublished ? 'Hide' : 'Publish'}
                        >
                          {proj.isPublished ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setEditingProject(proj);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0B1221] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          {lang === 'th' ? 'แก้ไข' : 'Edit'}
                        </button>
                        {cloudProjects.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj.id)}
                            className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                            aria-label="Delete project"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: CAREER MILESTONES & ADMIN ACCESS */}
            {activeTab === 'career' && (
              <div className="space-y-10">
                {/* Career Milestones Section */}
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B1221]">
                        {lang === 'th' ? 'จัดการประวัติการทำงาน' : 'Career Timeline Milestones'}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {cloudMilestones.length === 0
                          ? lang === 'th'
                            ? 'กดนำเข้าข้อมูลต้นฉบับ 6 ช่วงเพื่อแก้ไขบน Cloud'
                            : 'Sync the 6 built-in career milestones to customize them in Firestore.'
                          : `${cloudMilestones.length} milestones in Firestore`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleSeedDefaultMilestones}
                        disabled={seedingMilestones}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border border-slate-200 hover:border-[#EA580C] text-[#0B1221] rounded-lg cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                        <span>
                          {seedingMilestones
                            ? 'Syncing...'
                            : lang === 'th'
                              ? 'นำเข้าประวัติงานต้นฉบับ 6 ช่วง'
                              : 'Sync 6 Default Milestones'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEditingMilestone({
                            id: `role-${Date.now()}`,
                            index: String(cloudMilestones.length + 1).padStart(2, '0'),
                            order: cloudMilestones.length + 1,
                            period: '2026 – Present',
                            company: '',
                            role: { th: '', en: '' },
                            focus: '',
                            summary: { th: '', en: '' },
                            highlights: { th: [], en: [] },
                            isCurrent: false,
                            isPublished: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'th' ? 'เพิ่มประสบการณ์' : 'New Milestone'}</span>
                      </button>
                    </div>
                  </div>

                  {editingMilestone && (
                    <form
                      onSubmit={handleSaveMilestone}
                      className="bg-white border-2 border-[#EA580C]/40 rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <h3 className="font-display text-base font-bold">
                          {lang === 'th' ? 'แก้ไขประสบการณ์ทำงาน' : 'Edit Career Milestone'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditingMilestone(null)}
                          className="text-xs font-semibold text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FieldInput
                          label="Slug ID"
                          maxLength={128}
                          value={editingMilestone.id}
                          onChange={(v) => setEditingMilestone({ ...editingMilestone, id: v })}
                        />
                        <FieldInput
                          label="Company"
                          maxLength={160}
                          value={editingMilestone.company}
                          onChange={(v) =>
                            setEditingMilestone({ ...editingMilestone, company: v })
                          }
                        />
                        <FieldInput
                          label="Period"
                          maxLength={80}
                          value={editingMilestone.period}
                          onChange={(v) =>
                            setEditingMilestone({ ...editingMilestone, period: v })
                          }
                        />
                        <FieldInput
                          label="Role (English)"
                          maxLength={160}
                          value={editingMilestone.role.en}
                          onChange={(v) =>
                            setEditingMilestone({
                              ...editingMilestone,
                              role: { ...editingMilestone.role, en: v },
                            })
                          }
                        />
                        <FieldInput
                          label="Role (Thai)"
                          maxLength={160}
                          value={editingMilestone.role.th}
                          onChange={(v) =>
                            setEditingMilestone({
                              ...editingMilestone,
                              role: { ...editingMilestone.role, th: v },
                            })
                          }
                        />
                        <FieldInput
                          label="Core Technologies / Focus"
                          maxLength={240}
                          value={editingMilestone.focus}
                          onChange={(v) =>
                            setEditingMilestone({ ...editingMilestone, focus: v })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FieldTextarea
                          label="Summary (English)"
                          maxLength={800}
                          value={editingMilestone.summary.en}
                          onChange={(v) =>
                            setEditingMilestone({
                              ...editingMilestone,
                              summary: { ...editingMilestone.summary, en: v },
                            })
                          }
                        />
                        <FieldTextarea
                          label="Summary (Thai)"
                          maxLength={800}
                          value={editingMilestone.summary.th}
                          onChange={(v) =>
                            setEditingMilestone({
                              ...editingMilestone,
                              summary: { ...editingMilestone.summary, th: v },
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingMilestone.isCurrent}
                              onChange={(e) =>
                                setEditingMilestone({
                                  ...editingMilestone,
                                  isCurrent: e.target.checked,
                                })
                              }
                              className="accent-[#EA580C]"
                            />
                            <span>Current Role</span>
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingMilestone.isPublished}
                              onChange={(e) =>
                                setEditingMilestone({
                                  ...editingMilestone,
                                  isPublished: e.target.checked,
                                })
                              }
                              className="accent-[#EA580C]"
                            />
                            <span>Published</span>
                          </label>
                        </div>

                        <button
                          type="submit"
                          disabled={savingMilestone}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-xl cursor-pointer"
                        >
                          <Save className="w-4 h-4" aria-hidden="true" />
                          <span>{savingMilestone ? 'Saving...' : 'Save Milestone'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    {cloudMilestones.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-mono text-[#EA580C]">
                            {m.index} · {m.period}
                          </p>
                          <p className="font-display font-bold text-sm text-[#0B1221] truncate">
                            {m.company} — {m.role[lang]}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingMilestone(m)}
                            className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                          >
                            {lang === 'th' ? 'แก้ไข' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMilestone(m.id)}
                            className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Owner-only Admin Directory */}
                {isPrimaryAdminUser(user) && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h2 className="font-display text-lg font-bold text-[#0B1221]">
                      {lang === 'th' ? 'จัดการสิทธิ์ผู้ดูแลเพิ่มเติม' : 'Authorized Admin Directory'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {lang === 'th'
                        ? `บัญชีหลัก (${PRIMARY_ADMIN_EMAIL}) มีสิทธิ์เข้าถึงตลอดเวลา คุณสามารถเพิ่ม Firebase UID ของผู้ดูแลอื่นได้ที่นี่`
                        : `Primary owner (${PRIMARY_ADMIN_EMAIL}) always has full access. Add additional verified Firebase UIDs below.`}
                    </p>

                    <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Firebase Auth UID"
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono"
                      />
                      <input
                        type="email"
                        required
                        placeholder="admin@email.com"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B1221] hover:bg-[#EA580C] text-white rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'th' ? 'เพิ่มผู้ดูแล' : 'Add Admin'}</span>
                      </button>
                    </form>

                    {adminUsers.length > 0 && (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                        {adminUsers.map((adm) => (
                          <div
                            key={adm.uid}
                            className="px-4 py-3 flex items-center justify-between gap-4 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#0B1221]">{adm.email}</p>
                              <p className="font-mono text-slate-500">{adm.uid}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveAdmin(adm.uid)}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  maxLength,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  maxLength?: number;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <input
        type={type}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B1221] focus:outline-none focus:border-[#EA580C]"
      />
    </div>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  maxLength?: number;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <textarea
        rows={3}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#0B1221] focus:outline-none focus:border-[#EA580C] resize-y"
      />
    </div>
  );
}
