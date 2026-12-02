import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_ADMIN_EMAIL = 'nychan.ch@gmail.com';
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const VIDEOS_DIR = path.resolve(PUBLIC_DIR, 'assets', 'videos');
const UPLOADS_DIR = path.resolve(PUBLIC_DIR, 'assets', 'uploads');
const TMP_UPLOADS_DIR = path.resolve(PUBLIC_DIR, '.tmp_uploads');
const PRIVATE_INQUIRIES_DIR = path.resolve(process.cwd(), 'private_uploads', 'inquiries');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MAX_UPLOAD_BYTES = 150 * 1024 * 1024;
const MAX_INQUIRY_ATTACHMENT_BYTES = 15 * 1024 * 1024;

interface FirebaseConfigFile {
  projectId?: string;
}

function loadFirebaseProjectId(): string {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfigFile;
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      return parsed.projectId.trim();
    }
  } catch {
    // Fall back to environment variables if config file is unavailable
  }
  return process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || '';
}

const projectId = loadFirebaseProjectId();
const adminApp = getApps().length
  ? getApp()
  : initializeApp(projectId ? { projectId } : undefined);
const adminAuth = getAuth(adminApp);

const ALLOWED_MEDIA_TYPES: Record<
  string,
  { ext: string; mediaType: 'video' | 'image'; targetDir: string; urlPrefix: string }
> = {
  'video/mp4': {
    ext: '.mp4',
    mediaType: 'video',
    targetDir: VIDEOS_DIR,
    urlPrefix: '/assets/videos',
  },
  'video/webm': {
    ext: '.webm',
    mediaType: 'video',
    targetDir: VIDEOS_DIR,
    urlPrefix: '/assets/videos',
  },
  'video/quicktime': {
    ext: '.mov',
    mediaType: 'video',
    targetDir: VIDEOS_DIR,
    urlPrefix: '/assets/videos',
  },
  'image/jpeg': {
    ext: '.jpg',
    mediaType: 'image',
    targetDir: UPLOADS_DIR,
    urlPrefix: '/assets/uploads',
  },
  'image/png': {
    ext: '.png',
    mediaType: 'image',
    targetDir: UPLOADS_DIR,
    urlPrefix: '/assets/uploads',
  },
  'image/webp': {
    ext: '.webp',
    mediaType: 'image',
    targetDir: UPLOADS_DIR,
    urlPrefix: '/assets/uploads',
  },
};

function sanitizeBaseName(rawHeader: string | string[] | undefined): string {
  const raw = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const base = path.basename(String(raw || 'media'), path.extname(String(raw || '')));
  const cleaned = base
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || 'media';
}

const ALLOWED_INQUIRY_ATTACHMENT_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-powerpoint': '.ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'text/plain': '.txt',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function matchesExpectedFileSignature(buf: Buffer, ext: string): boolean {
  if (buf.length === 0) return false;
  switch (ext) {
    case '.pdf':
      return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
    case '.png':
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    case '.jpg':
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case '.docx':
    case '.xlsx':
    case '.pptx':
      return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
    case '.doc':
    case '.xls':
    case '.ppt':
      return (
        buf.length >= 8 &&
        buf[0] === 0xd0 &&
        buf[1] === 0xcf &&
        buf[2] === 0x11 &&
        buf[3] === 0xe0
      );
    case '.txt':
      return !buf.subarray(0, 4096).includes(0);
    default:
      return false;
  }
}

const inquiryUploadRateWindow = new Map<string, { count: number; resetAt: number }>();

function checkInquiryUploadRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxRequests = 20;
  for (const [k, v] of inquiryUploadRateWindow.entries()) {
    if (v.resetAt <= now) inquiryUploadRateWindow.delete(k);
  }
  const existing = inquiryUploadRateWindow.get(ip);
  if (!existing || existing.resetAt <= now) {
    inquiryUploadRateWindow.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

async function verifyAdminBearer(req: Request): Promise<{ email: string; uid: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (decoded.email_verified !== true || email !== PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      return null;
    }
    return { email, uid: decoded.uid };
  } catch {
    return null;
  }
}

interface ChunkUploadSession {
  uid: string;
  mimeType: string;
  safeBase: string;
  totalChunks: number;
  nextChunkIndex: number;
  bytesWritten: number;
  stagePath: string;
  updatedAt: number;
}

const uploadSessions = new Map<string, ChunkUploadSession>();

async function cleanupExpiredSessions() {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, session] of uploadSessions.entries()) {
    if (session.updatedAt < cutoff) {
      uploadSessions.delete(id);
      await fsp.unlink(session.stagePath).catch(() => {});
    }
  }
}

const execFileAsync = promisify(execFile);

async function postProcessUploadedMedia(
  resolvedTarget: string,
  mediaSpec: { ext: string; mediaType: 'video' | 'image'; urlPrefix: string },
  finalFileName: string
): Promise<{ posterUrl?: string }> {
  if (mediaSpec.mediaType !== 'video') {
    return {};
  }

  // Re-encode large (> 16 MB) or non-MP4 clips into browser-safe yuv420p H.264 + AAC with faststart
  // so every browser and Cloud Run proxy streams them smoothly under the 32 MB response cap.
  const targetExt = path.extname(resolvedTarget).toLowerCase();
  if (targetExt === '.mp4' || targetExt === '.mov' || targetExt === '.webm') {
    const stat = await fsp.stat(resolvedTarget).catch(() => null);
    const shouldTranscode =
      (stat?.size ?? 0) > 16 * 1024 * 1024 ||
      mediaSpec.ext !== '.mp4' ||
      targetExt !== mediaSpec.ext;
    const fastTempPath = `${resolvedTarget}.fast.mp4`;
    let processed = false;

    if (shouldTranscode) {
      try {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-i',
            resolvedTarget,
            '-vf',
            "scale='min(1280,iw)':-2,format=yuv420p",
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            '24',
            '-maxrate',
            '2500k',
            '-bufsize',
            '5000k',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-movflags',
            '+faststart',
            fastTempPath,
          ],
          { timeout: 120000 }
        );
        await fsp.rename(fastTempPath, resolvedTarget);
        processed = true;
      } catch {
        await fsp.unlink(fastTempPath).catch(() => {});
      }
    }

    if (!processed && targetExt === '.mp4') {
      try {
        await execFileAsync(
          'ffmpeg',
          ['-y', '-i', resolvedTarget, '-movflags', '+faststart', '-c', 'copy', fastTempPath],
          { timeout: 30000 }
        );
        await fsp.rename(fastTempPath, resolvedTarget);
      } catch {
        await fsp.unlink(fastTempPath).catch(() => {});
      }
    }
  }

  // Generate a JPEG poster frame so cards and thumbnails render immediately
  const posterFileName = finalFileName.replace(/\.[^.]+$/, '.jpg');
  const posterPath = path.resolve(path.dirname(resolvedTarget), posterFileName);
  try {
    await execFileAsync(
      'ffmpeg',
      ['-y', '-ss', '00:00:01', '-i', resolvedTarget, '-vframes', '1', '-q:v', '3', posterPath],
      { timeout: 15000 }
    );
    return { posterUrl: `${mediaSpec.urlPrefix}/${posterFileName}` };
  } catch {
    try {
      await execFileAsync(
        'ffmpeg',
        ['-y', '-ss', '00:00:00', '-i', resolvedTarget, '-vframes', '1', '-q:v', '3', posterPath],
        { timeout: 15000 }
      );
      return { posterUrl: `${mediaSpec.urlPrefix}/${posterFileName}` };
    } catch {
      await fsp.unlink(posterPath).catch(() => {});
      return {};
    }
  }
}

async function startServer() {
  await fsp.mkdir(VIDEOS_DIR, { recursive: true });
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });
  await fsp.mkdir(TMP_UPLOADS_DIR, { recursive: true });
  await fsp.mkdir(PRIVATE_INQUIRIES_DIR, { recursive: true });

  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const listUploadedVideoFiles = async () => {
    const entries = await fsp.readdir(VIDEOS_DIR, { withFileTypes: true });
    const videoExts = new Set(['.mp4', '.webm', '.mov']);
    const files: {
      url: string;
      posterUrl?: string;
      fileName: string;
      size: number;
      mtimeMs: number;
    }[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!videoExts.has(ext) || entry.name.includes('.fast.')) continue;
      const fullPath = path.resolve(VIDEOS_DIR, entry.name);
      const stat = await fsp.stat(fullPath);
      const posterName = entry.name.replace(/\.[^.]+$/, '.jpg');
      const posterFullPath = path.resolve(VIDEOS_DIR, posterName);
      const hasPoster = fs.existsSync(posterFullPath);
      files.push({
        url: `/assets/videos/${entry.name}`,
        posterUrl: hasPoster ? `/assets/videos/${posterName}` : undefined,
        fileName: entry.name,
        size: stat.size,
        mtimeMs: stat.mtimeMs,
      });
    }

    files.sort((a, b) => a.mtimeMs - b.mtimeMs);
    return files;
  };

  app.get('/api/portfolio-videos', async (_req: Request, res: Response) => {
    try {
      const files = await listUploadedVideoFiles();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        files: files.map(({ url, posterUrl, fileName, mtimeMs }) => ({
          url,
          posterUrl,
          fileName,
          v: Math.round(mtimeMs),
        })),
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to list portfolio videos',
      });
    }
  });

  app.get('/api/uploaded-videos', async (req: Request, res: Response) => {
    const adminUser = await verifyAdminBearer(req);
    if (!adminUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    try {
      const files = await listUploadedVideoFiles();
      res.setHeader('Cache-Control', 'no-store');
      res.json({ files });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to list uploaded videos',
      });
    }
  });

  app.delete('/api/reel/:slot', async (req: Request, res: Response) => {
    const adminUser = await verifyAdminBearer(req);
    if (!adminUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const slot = String(req.params.slot || '').trim();
    if (!/^[1-6]$/.test(slot)) {
      res.status(400).json({ error: 'Invalid reel slot (1-6).' });
      return;
    }
    const videoTarget = path.resolve(VIDEOS_DIR, `reel_0${slot}.mp4`);
    const posterTarget = path.resolve(VIDEOS_DIR, `reel_0${slot}.jpg`);
    await fsp.unlink(videoTarget).catch(() => {});
    await fsp.unlink(posterTarget).catch(() => {});
    res.json({ ok: true, slot: Number(slot) });
  });

  // Stream video Range requests in bounded chunks (<= 4 MB per 206 response) so large MP4s never hit Cloud Run's 32 MB HTTP cap
  app.use('/assets/videos', async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const cleanRel = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    if (!cleanRel || cleanRel.includes('..') || cleanRel.includes('/')) {
      next();
      return;
    }
    const ext = path.extname(cleanRel).toLowerCase();
    const contentTypeMap: Record<string, string> = {
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
    };
    const contentType = contentTypeMap[ext];
    if (!contentType) {
      next();
      return;
    }

    const fullPath = path.resolve(VIDEOS_DIR, cleanRel);
    if (!fullPath.startsWith(VIDEOS_DIR + path.sep)) {
      next();
      return;
    }

    const stat = await fsp.stat(fullPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      next();
      return;
    }

    const fileSize = stat.size;
    const rangeHeader = req.headers.range;
    const MAX_CHUNK_BYTES = 4 * 1024 * 1024;

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache');

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
        return;
      }
      const start = match[1] ? Number(match[1]) : Math.max(0, fileSize - Number(match[2] || 0));
      const requestedEnd = match[2] ? Number(match[2]) : fileSize - 1;
      const clampedEnd = Math.min(requestedEnd, start + MAX_CHUNK_BYTES - 1, fileSize - 1);

      if (!Number.isFinite(start) || start < 0 || start >= fileSize || clampedEnd < start) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
        return;
      }

      const chunkSize = clampedEnd - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${clampedEnd}/${fileSize}`);
      res.setHeader('Content-Length', String(chunkSize));

      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(fullPath, { start, end: clampedEnd });
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else res.end();
      });
      stream.pipe(res);
      return;
    }

    next();
  });

  // Serve newly uploaded runtime assets in both dev and production
  app.use('/assets/videos', express.static(VIDEOS_DIR));
  app.use('/assets/uploads', express.static(UPLOADS_DIR));

  // Public visitor attachment upload for the contact form (stored privately outside public/)
  app.post(
    '/api/inquiry-attachment',
    express.raw({
      type: Object.keys(ALLOWED_INQUIRY_ATTACHMENT_TYPES),
      limit: '15mb',
    }),
    async (req: Request, res: Response) => {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkInquiryUploadRateLimit(clientIp)) {
        res.status(429).json({ error: 'Too many uploads. Please wait a few minutes and try again.' });
        return;
      }

      const rawContentType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = ALLOWED_INQUIRY_ATTACHMENT_TYPES[rawContentType];
      if (!ext) {
        res.status(415).json({
          error:
            'Unsupported file type. Allowed formats: PDF, Word, Excel, PowerPoint, TXT, JPG, PNG, WebP.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty attachment payload.' });
        return;
      }

      if (req.body.length > MAX_INQUIRY_ATTACHMENT_BYTES) {
        res.status(413).json({ error: 'Attachment exceeds the 15 MB limit.' });
        return;
      }

      if (!matchesExpectedFileSignature(req.body, ext)) {
        res.status(400).json({
          error: 'File contents do not match the declared file format.',
        });
        return;
      }

      const rawHeaderName = Array.isArray(req.headers['x-file-name'])
        ? req.headers['x-file-name'][0]
        : req.headers['x-file-name'];
      let decodedName = String(rawHeaderName || `attachment${ext}`);
      try {
        decodedName = decodeURIComponent(decodedName);
      } catch {
        // Use raw header string if not percent-encoded
      }
      const cleanDisplayName =
        decodedName.replace(/[\r\n\0/\\]+/g, '_').trim().slice(0, 180) || `attachment${ext}`;
      const safeBase = sanitizeBaseName(cleanDisplayName).slice(0, 40);
      const storedName = `${Date.now()}_${crypto.randomUUID().slice(0, 12)}_${safeBase}${ext}`;
      const resolvedTarget = path.resolve(PRIVATE_INQUIRIES_DIR, storedName);

      if (!resolvedTarget.startsWith(PRIVATE_INQUIRIES_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid attachment filename.' });
        return;
      }

      await fsp.writeFile(resolvedTarget, req.body);

      res.status(201).json({
        storedName,
        fileName: cleanDisplayName,
        mimeType: rawContentType,
        size: req.body.length,
      });
    }
  );

  // Admin-only download of visitor inquiry attachments
  app.get('/api/inquiry-attachment/:storedName', async (req: Request, res: Response) => {
    const adminUser = await verifyAdminBearer(req);
    if (!adminUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const storedName = String(req.params.storedName || '').trim();
    if (!/^[a-zA-Z0-9_.-]{1,180}$/.test(storedName) || storedName.includes('..')) {
      res.status(400).json({ error: 'Invalid attachment identifier.' });
      return;
    }

    const resolvedTarget = path.resolve(PRIVATE_INQUIRIES_DIR, storedName);
    if (!resolvedTarget.startsWith(PRIVATE_INQUIRIES_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid attachment path.' });
      return;
    }

    const stat = await fsp.stat(resolvedTarget).catch(() => null);
    if (!stat || !stat.isFile()) {
      res.status(404).json({ error: 'Attachment not found.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${storedName}"`);
    res.setHeader('Content-Length', String(stat.size));
    res.sendFile(resolvedTarget);
  });

  // Admin-only cleanup of visitor inquiry attachments when deleting an inquiry
  app.delete('/api/inquiry-attachment/:storedName', async (req: Request, res: Response) => {
    const adminUser = await verifyAdminBearer(req);
    if (!adminUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const storedName = String(req.params.storedName || '').trim();
    if (!/^[a-zA-Z0-9_.-]{1,180}$/.test(storedName) || storedName.includes('..')) {
      res.status(400).json({ error: 'Invalid attachment identifier.' });
      return;
    }

    const resolvedTarget = path.resolve(PRIVATE_INQUIRIES_DIR, storedName);
    if (!resolvedTarget.startsWith(PRIVATE_INQUIRIES_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid attachment path.' });
      return;
    }

    await fsp.unlink(resolvedTarget).catch(() => {});
    res.json({ ok: true });
  });

  app.post(
    '/api/upload-media',
    express.raw({
      type: [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'image/jpeg',
        'image/png',
        'image/webp',
      ],
      limit: '100mb',
    }),
    async (req: Request, res: Response) => {
      const adminUser = await verifyAdminBearer(req);
      if (!adminUser) {
        res.status(401).json({
          error: 'Unauthorized: sign in with the verified admin Google account to upload media.',
        });
        return;
      }

      const rawContentType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const mediaSpec = ALLOWED_MEDIA_TYPES[rawContentType];
      if (!mediaSpec) {
        res.status(415).json({
          error:
            'Unsupported file format. Allowed formats: MP4, WebM, MOV videos or JPG, PNG, WebP images.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty upload payload.' });
        return;
      }

      const rawSlot = String(req.headers['x-reel-slot'] || '').trim();
      const reelSlot = /^[1-6]$/.test(rawSlot) ? rawSlot : null;
      const safeBase = sanitizeBaseName(req.headers['x-file-name']);
      const uniqueSuffix = crypto.randomUUID().slice(0, 8);
      const finalFileName =
        reelSlot && mediaSpec.mediaType === 'video'
          ? `reel_0${reelSlot}.mp4`
          : `${Date.now()}_${uniqueSuffix}_${safeBase}${mediaSpec.ext}`;
      const resolvedDir = path.resolve(mediaSpec.targetDir);
      const resolvedTarget = path.resolve(resolvedDir, finalFileName);

      if (!resolvedTarget.startsWith(resolvedDir + path.sep)) {
        res.status(400).json({ error: 'Invalid upload filename.' });
        return;
      }

      const writeTempTarget = path.resolve(
        TMP_UPLOADS_DIR,
        `${Date.now()}_${uniqueSuffix}_${finalFileName}`
      );
      await fsp.writeFile(writeTempTarget, req.body);
      const { posterUrl } = await postProcessUploadedMedia(
        writeTempTarget,
        mediaSpec,
        finalFileName
      );
      await fsp.rename(writeTempTarget, resolvedTarget);
      if (posterUrl) {
        const tempPoster = path.resolve(
          path.dirname(writeTempTarget),
          finalFileName.replace(/\.[^.]+$/, '.jpg')
        );
        const destPoster = path.resolve(
          resolvedDir,
          finalFileName.replace(/\.[^.]+$/, '.jpg')
        );
        await fsp.rename(tempPoster, destPoster).catch(() => {});
      }
      const finalStat = await fsp.stat(resolvedTarget).catch(() => null);

      res.status(201).json({
        url: `${mediaSpec.urlPrefix}/${finalFileName}`,
        posterUrl,
        mediaType: mediaSpec.mediaType,
        fileName: finalFileName,
        size: finalStat?.size ?? req.body.length,
      });
    }
  );

  app.post(
    '/api/upload-media/chunk',
    express.raw({ type: 'application/octet-stream', limit: '6mb' }),
    async (req: Request, res: Response) => {
      await cleanupExpiredSessions();
      const adminUser = await verifyAdminBearer(req);
      if (!adminUser) {
        res.status(401).json({
          error: 'Unauthorized: sign in with the verified admin Google account to upload media.',
        });
        return;
      }

      const uploadId = String(req.headers['x-upload-id'] || '').trim();
      if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
        res.status(400).json({ error: 'Invalid upload session ID.' });
        return;
      }

      const chunkIndex = Number(req.headers['x-chunk-index']);
      const totalChunks = Number(req.headers['x-total-chunks']);
      if (
        !Number.isInteger(chunkIndex) ||
        !Number.isInteger(totalChunks) ||
        totalChunks < 1 ||
        totalChunks > 64 ||
        chunkIndex < 0 ||
        chunkIndex >= totalChunks
      ) {
        res.status(400).json({ error: 'Invalid chunk index or count.' });
        return;
      }

      const mimeType = String(req.headers['x-media-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const mediaSpec = ALLOWED_MEDIA_TYPES[mimeType];
      if (!mediaSpec) {
        res.status(415).json({
          error:
            'Unsupported file format. Allowed formats: MP4, WebM, MOV videos or JPG, PNG, WebP images.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty chunk payload.' });
        return;
      }

      const safeBase = sanitizeBaseName(req.headers['x-file-name']);
      const stageDir = path.resolve(TMP_UPLOADS_DIR);
      const stagePath = path.resolve(stageDir, `${uploadId}.part`);
      if (!stagePath.startsWith(stageDir + path.sep)) {
        res.status(400).json({ error: 'Invalid staging path.' });
        return;
      }

      if (chunkIndex === 0) {
        const existing = uploadSessions.get(uploadId);
        if (existing) {
          await fsp.unlink(existing.stagePath).catch(() => {});
        }
        if (req.body.length > MAX_UPLOAD_BYTES) {
          res.status(413).json({ error: 'File exceeds 150 MB upload limit.' });
          return;
        }
        await fsp.writeFile(stagePath, req.body);
        uploadSessions.set(uploadId, {
          uid: adminUser.uid,
          mimeType,
          safeBase,
          totalChunks,
          nextChunkIndex: 1,
          bytesWritten: req.body.length,
          stagePath,
          updatedAt: Date.now(),
        });
      } else {
        const session = uploadSessions.get(uploadId);
        if (
          !session ||
          session.uid !== adminUser.uid ||
          session.totalChunks !== totalChunks ||
          session.nextChunkIndex !== chunkIndex ||
          session.mimeType !== mimeType
        ) {
          res.status(400).json({ error: 'Chunk sequence mismatch. Please retry the upload.' });
          return;
        }
        if (session.bytesWritten + req.body.length > MAX_UPLOAD_BYTES) {
          uploadSessions.delete(uploadId);
          await fsp.unlink(session.stagePath).catch(() => {});
          res.status(413).json({
            error: 'File exceeds the 150 MB upload limit. Please compress the clip or link a URL.',
          });
          return;
        }
        await fsp.appendFile(session.stagePath, req.body);
        session.bytesWritten += req.body.length;
        session.nextChunkIndex += 1;
        session.updatedAt = Date.now();
      }

      const session = uploadSessions.get(uploadId);
      if (chunkIndex < totalChunks - 1) {
        res.status(200).json({ ok: true, chunkIndex, totalChunks });
        return;
      }

      const rawSlot = String(req.headers['x-reel-slot'] || '').trim();
      const reelSlot = /^[1-6]$/.test(rawSlot) ? rawSlot : null;
      const finalFileName =
        reelSlot && mediaSpec.mediaType === 'video'
          ? `reel_0${reelSlot}.mp4`
          : `${Date.now()}_${crypto.randomUUID().slice(0, 8)}_${safeBase}${mediaSpec.ext}`;
      const resolvedDir = path.resolve(mediaSpec.targetDir);
      const resolvedTarget = path.resolve(resolvedDir, finalFileName);
      if (!resolvedTarget.startsWith(resolvedDir + path.sep)) {
        uploadSessions.delete(uploadId);
        await fsp.unlink(stagePath).catch(() => {});
        res.status(400).json({ error: 'Invalid upload filename.' });
        return;
      }

      const processStagePath = path.resolve(
        TMP_UPLOADS_DIR,
        `${uploadId}_ready_${finalFileName}`
      );
      await fsp.rename(stagePath, processStagePath);
      const totalSize = session?.bytesWritten ?? req.body.length;
      uploadSessions.delete(uploadId);

      const { posterUrl } = await postProcessUploadedMedia(
        processStagePath,
        mediaSpec,
        finalFileName
      );
      await fsp.rename(processStagePath, resolvedTarget);
      if (posterUrl) {
        const tempPoster = path.resolve(
          path.dirname(processStagePath),
          finalFileName.replace(/\.[^.]+$/, '.jpg')
        );
        const destPoster = path.resolve(
          resolvedDir,
          finalFileName.replace(/\.[^.]+$/, '.jpg')
        );
        await fsp.rename(tempPoster, destPoster).catch(() => {});
      }
      const finalStat = await fsp.stat(resolvedTarget).catch(() => null);

      res.status(201).json({
        url: `${mediaSpec.urlPrefix}/${finalFileName}`,
        posterUrl,
        mediaType: mediaSpec.mediaType,
        fileName: finalFileName,
        size: finalStat?.size ?? totalSize,
      });
    }
  );

  // Express error handler for oversized uploads or malformed bodies
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: 'Upload chunk exceeds size limit. Please compress the clip or link a URL.',
      });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
