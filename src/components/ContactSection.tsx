import { FormEvent, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Check,
  Copy,
  FileText,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Lang } from '../data/portfolioData';
import { SiteProfileData } from '../hooks/usePortfolioContent';
import { db } from '../lib/firebase';

export interface UploadedInquiryAttachment {
  fileId: string;
  chunkCount: number;
  storedName: string;
  fileName: string;
  mimeType: string;
  size: number;
}

const MAX_ATTACHMENT_FILES = 3;
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const CHUNK_BINARY_BYTES = 510000; // Multiple of 3 so base64 chunks stay cleanly <= 680 KB (< 1 MB Firestore limit)

const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function inferAttachmentMime(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const extMatch = lowerName.match(/\.[a-z0-9]+$/);
  const extMime = extMatch ? EXT_TO_MIME[extMatch[0]] : undefined;
  if (extMime) return extMime;
  const rawType = (file.type || '').split(';')[0].trim().toLowerCase();
  if (Object.values(EXT_TO_MIME).includes(rawType)) return rawType;
  return null;
}

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildSafeStoredName(originalName: string, mimeType: string): string {
  const extFromMap =
    Object.entries(EXT_TO_MIME).find(([, m]) => m === mimeType)?.[0] || '.bin';
  const dotIdx = originalName.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const cleanBase =
    rawBase
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'attachment';
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${Date.now()}_${suffix}_${cleanBase}${extFromMap}`;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

async function splitFileToBase64Chunks(file: File): Promise<string[]> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += CHUNK_BINARY_BYTES) {
    chunks.push(uint8ToBase64(bytes.subarray(offset, offset + CHUNK_BINARY_BYTES)));
  }
  return chunks;
}

interface ContactSectionProps {
  lang: Lang;
  profile: SiteProfileData;
  onOpenAdmin?: () => void;
}

export function ContactSection({ lang, profile, onOpenAdmin }: ContactSectionProps) {
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [message, setMessage] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const handleCopy = async (value: string, field: 'phone' | 'email') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleSelectFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setSubmitError(null);

    const incoming = Array.from(fileList);
    const nextFiles = [...selectedFiles];

    for (const file of incoming) {
      if (nextFiles.length >= MAX_ATTACHMENT_FILES) {
        setSubmitError(
          lang === 'th'
            ? `แนบไฟล์ได้สูงสุด ${MAX_ATTACHMENT_FILES} ไฟล์ต่อครั้ง`
            : `You can attach up to ${MAX_ATTACHMENT_FILES} files per inquiry.`
        );
        break;
      }

      const mimeType = inferAttachmentMime(file);
      if (!mimeType) {
        setSubmitError(
          lang === 'th'
            ? `ไฟล์ "${file.name}" ไม่รองรับ (รองรับ PDF, Word, Excel, PowerPoint, TXT, JPG, PNG, WebP)`
            : `File "${file.name}" is not supported (allowed: PDF, Word, Excel, PowerPoint, TXT, JPG, PNG, WebP).`
        );
        continue;
      }

      if (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES) {
        setSubmitError(
          lang === 'th'
            ? `ไฟล์ "${file.name}" ต้องมีขนาดไม่เกิน 5 MB`
            : `File "${file.name}" must be 5 MB or smaller.`
        );
        continue;
      }

      const duplicate = nextFiles.some(
        (existing) => existing.name === file.name && existing.size === file.size
      );
      if (!duplicate) {
        nextFiles.push(file);
      }
    }

    setSelectedFiles(nextFiles);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 120);
    const cleanCompany = company.trim().slice(0, 160);
    const cleanEmail = contactEmail.trim().slice(0, 160);
    const cleanMessage = message.trim().slice(0, 2000);
    if (!cleanName || !cleanMessage) return;

    setSubmitting(true);
    setSubmitError(null);
    setUploadStatus(null);
    try {
      const inquiryRef = doc(collection(db, 'inquiries'));
      const uploadedAttachments: UploadedInquiryAttachment[] = [];
      const chunkWriteJobs: { chunkDocId: string; fileId: string; chunkIndex: number; data: string }[] = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const mimeType = inferAttachmentMime(file);
        if (!mimeType) {
          throw new Error(`Unsupported file: ${file.name}`);
        }
        setUploadStatus(
          lang === 'th'
            ? `กำลังเตรียมไฟล์แนบ (${i + 1}/${selectedFiles.length})...`
            : `Preparing attachment (${i + 1}/${selectedFiles.length})...`
        );

        const base64Chunks = await splitFileToBase64Chunks(file);
        const fileId = `f_${Date.now()}_${i}`;
        const storedName = buildSafeStoredName(file.name, mimeType);

        base64Chunks.forEach((chunkData, chunkIdx) => {
          chunkWriteJobs.push({
            chunkDocId: `${fileId}_${chunkIdx}`,
            fileId,
            chunkIndex: chunkIdx,
            data: chunkData,
          });
        });

        uploadedAttachments.push({
          fileId,
          chunkCount: base64Chunks.length,
          storedName,
          fileName: file.name.slice(0, 180),
          mimeType,
          size: file.size,
        });
      }

      const inquiryPayload: Record<string, unknown> = {
        name: cleanName,
        company: cleanCompany,
        contactEmail: cleanEmail,
        message: cleanMessage,
        lang,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (uploadedAttachments.length > 0) {
        inquiryPayload.attachments = uploadedAttachments;
      }

      setUploadStatus(
        chunkWriteJobs.length > 0
          ? lang === 'th'
            ? `กำลังอัปโหลดไฟล์แนบ (0/${chunkWriteJobs.length})...`
            : `Uploading attachments (0/${chunkWriteJobs.length})...`
          : null
      );

      await setDoc(inquiryRef, inquiryPayload);

      for (let idx = 0; idx < chunkWriteJobs.length; idx++) {
        const job = chunkWriteJobs[idx];
        setUploadStatus(
          lang === 'th'
            ? `กำลังอัปโหลดไฟล์แนบ (${idx + 1}/${chunkWriteJobs.length})...`
            : `Uploading attachments (${idx + 1}/${chunkWriteJobs.length})...`
        );
        await setDoc(doc(db, 'inquiries', inquiryRef.id, 'chunks', job.chunkDocId), {
          fileId: job.fileId,
          chunkIndex: job.chunkIndex,
          data: job.data,
          createdAt: serverTimestamp(),
        });
      }

      setUploadStatus(null);
      setSubmitted(true);
      setSelectedFiles([]);
    } catch (err) {
      console.error('Failed to save inquiry:', err);
      setSubmitError(
        lang === 'th'
          ? 'ไม่สามารถส่งข้อความเข้าระบบได้ในขณะนี้ กรุณาลองใหม่หรือส่งผ่านแอปอีเมลโดยตรง'
          : 'Unable to submit message right now. Please try again or use your email client directly.'
      );
    } finally {
      setUploadStatus(null);
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${profile.email}?subject=${encodeURIComponent(
    `[Portfolio Inquiry] ${name || 'Opportunity'}${company ? ` - ${company}` : ''}`
  )}&body=${encodeURIComponent(message)}`;

  return (
    <footer id="contact" className="bg-[#0B1221] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Executive Contact Info & Direct PDF Links */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-8"
          >
            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#EA580C]">
                {lang === 'th' ? 'ติดต่อร่วมงานและปรึกษาโปรเจกต์' : 'Reach Out & Connect'}
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'th'
                  ? 'พร้อมขับเคลื่อนการเติบโตทางธุรกิจและสร้างโซลูชันใหม่ร่วมกับทีมของคุณ'
                  : 'Let’s Build Commercial Growth & 0-to-1 Products Together'}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                {lang === 'th'
                  ? 'ติดต่อสอบถามโอกาสการทำงาน ตำแหน่ง Sales Account Manager / Business Development หรือโปรเจกต์ที่ปรึกษาด้าน B2B SaaS, CX และ AI'
                  : 'Available for Sales Account Manager, Business Development leadership, and strategic B2B SaaS, CX & AI consulting.'}
              </p>
            </div>

            {/* Direct Contact Cards with One-Click Copy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleCopy(profile.phone.replace(/-/g, ''), 'phone')}
                className="group text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <Phone className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  {copiedField === 'phone' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-300">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'th' ? 'คัดลอกแล้ว' : 'Copied'}
                    </span>
                  ) : (
                    <Copy className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-3">
                  {lang === 'th' ? 'เบอร์โทรศัพท์' : 'Phone Number'}
                </p>
                <p className="font-mono text-base font-semibold text-white mt-0.5 tabular-nums">
                  {profile.phone}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(profile.email, 'email')}
                className="group text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <Mail className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  {copiedField === 'email' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-300">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'th' ? 'คัดลอกแล้ว' : 'Copied'}
                    </span>
                  ) : (
                    <Copy className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-3">
                  {lang === 'th' ? 'อีเมลติดต่อ' : 'Email Address'}
                </p>
                <p className="text-sm sm:text-base font-semibold text-white mt-0.5 truncate">
                  {profile.email}
                </p>
              </button>
            </div>

            {/* Address & Direct Documents */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300">
                <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{profile.address}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={profile.cvPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'th' ? 'ดาวน์โหลด CV ฉบับเต็ม (PDF)' : 'Download Full CV PDF'}</span>
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right: Direct Inquiry Form */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8"
          >
            {!submitted ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="font-display text-xl font-bold text-white">
                  {lang === 'th' ? 'ส่งข้อความถึงนิสารัตน์' : 'Send a Direct Message'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300">
                      {lang === 'th' ? 'ชื่อผู้ติดต่อ *' : 'Your Name *'}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'th' ? 'เช่น คุณสมชาย' : 'Full name'}
                      className="w-full rounded-lg bg-[#0B1221] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-company" className="block text-xs font-medium text-slate-300">
                      {lang === 'th' ? 'องค์กร / บริษัท' : 'Organization'}
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      maxLength={160}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={lang === 'th' ? 'ชื่อบริษัท' : 'Company name'}
                      className="w-full rounded-lg bg-[#0B1221] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300">
                    {lang === 'th' ? 'อีเมลสำหรับติดต่อกลับ' : 'Reply Email'}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    maxLength={160}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-lg bg-[#0B1221] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300">
                    {lang === 'th' ? 'รายละเอียดการติดต่อ *' : 'Message *'}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      lang === 'th'
                        ? 'ระบุตำแหน่งงาน โครงการ หรือช่วงเวลาที่สะดวกนัดสัมภาษณ์...'
                        : 'Share role details, project scope, or preferred interview schedule...'
                    }
                    className="w-full rounded-lg bg-[#0B1221] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#EA580C] resize-none"
                  />
                </div>

                {/* File Attachments */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="contact-attachments"
                      className="block text-xs font-medium text-slate-300"
                    >
                      {lang === 'th'
                        ? 'แนบเอกสาร / ไฟล์ประกอบ (ไม่เกิน 3 ไฟล์, ไฟล์ละไม่เกิน 5 MB)'
                        : 'Attach Documents / Briefs (up to 3 files, max 5 MB each)'}
                    </label>
                    <span className="text-[11px] text-slate-400">
                      PDF, Word, Excel, PPT, Image
                    </span>
                  </div>

                  <label
                    htmlFor="contact-attachments"
                    className={`flex items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-3 text-xs font-medium transition-colors ${
                      selectedFiles.length >= MAX_ATTACHMENT_FILES
                        ? 'border-white/10 text-slate-500 cursor-not-allowed bg-white/[0.02]'
                        : 'border-white/20 text-slate-300 hover:border-[#EA580C] hover:text-white cursor-pointer bg-[#0B1221]/60'
                    }`}
                  >
                    <Paperclip className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                    <span>
                      {selectedFiles.length >= MAX_ATTACHMENT_FILES
                        ? lang === 'th'
                          ? 'ครบจำนวนสูงสุด 3 ไฟล์แล้ว'
                          : 'Maximum 3 files attached'
                        : lang === 'th'
                          ? 'คลิกเพื่อเลือกไฟล์แนบ (JD, Brief, เอกสารโครงการ ฯลฯ)'
                          : 'Click to attach files (JD, project brief, proposal, etc.)'}
                    </span>
                    <input
                      id="contact-attachments"
                      type="file"
                      multiple
                      disabled={submitting || selectedFiles.length >= MAX_ATTACHMENT_FILES}
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        handleSelectFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  {selectedFiles.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {selectedFiles.map((file, idx) => (
                        <li
                          key={`${file.name}-${file.size}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#0B1221] border border-white/10 px-3 py-2 text-xs text-slate-200"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Paperclip className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                            <span className="truncate">{file.name}</span>
                            <span className="font-mono text-[11px] text-slate-400 shrink-0">
                              ({formatAttachmentSize(file.size)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(idx)}
                            disabled={submitting}
                            className="p-1 text-slate-400 hover:text-white rounded transition-colors cursor-pointer shrink-0"
                            aria-label={`Remove ${file.name}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {submitError && (
                  <p className="text-xs text-orange-300">{submitError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {submitting
                        ? uploadStatus ||
                          (lang === 'th' ? 'กำลังส่งข้อความ...' : 'Sending...')
                        : lang === 'th'
                          ? 'ส่งข้อความติดต่อ'
                          : 'Send Message'}
                    </span>
                  </button>

                  <a
                    href={`tel:${profile.phone.replace(/-/g, '')}`}
                    className="text-xs text-slate-400 hover:text-white transition-colors"
                  >
                    {lang === 'th' ? `หรือโทร ${profile.phone}` : `Or call ${profile.phone}`}
                  </a>
                </div>
              </form>
            ) : (
              <div className="py-8 space-y-4">
                <div className="w-10 h-10 rounded-full bg-[#EA580C]/20 text-[#EA580C] flex items-center justify-center">
                  <Check className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold text-white">
                  {lang === 'th' ? 'บันทึกข้อความเรียบร้อยแล้ว' : 'Message Received'}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {lang === 'th'
                    ? `ขอบคุณคุณ ${name} ข้อความของคุณถูกส่งเข้าระบบเรียบร้อยแล้ว หรือสามารถเปิดแอปอีเมลเพื่อส่งสำเนาถึง ${profile.email} ได้ทันที`
                    : `Thank you, ${name}. Your inquiry has been saved to our inbox. You can also send a direct email copy to ${profile.email} below.`}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-lg transition-colors"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === 'th' ? 'เปิดแอปอีเมลเพื่อส่ง' : 'Open Email Client'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setCompany('');
                      setContactEmail('');
                      setMessage('');
                      setSelectedFiles([]);
                    }}
                    className="px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'th' ? 'เขียนข้อความใหม่' : 'Send Another'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Quiet Copyright Footer + Admin Entry */}
        <div className="mt-14 pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {profile.name[lang]} · Executive Portfolio
          </p>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
              <span>{lang === 'th' ? 'ระบบหลังบ้าน · Admin' : 'Admin Portal'}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
