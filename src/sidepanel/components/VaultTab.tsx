import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  FileAudio,
  FileText,
  FileVideo,
  Image as ImageIcon,
  Link2,
  Loader2,
  Maximize2,
  Paperclip,
  Trash2,
  X,
} from 'lucide-react';
import type { EvidenceCategory, EvidenceItem, EvidenceMediaType } from '../../types';
import {
  formatBytes,
  formatIST,
  getAnnexureLabel,
  readFileAsCompressedJpeg,
} from '../../lib/imageUtils';
import { generateId, MAX_LOCAL_MEDIA_BYTES } from '../../lib/vault';
import { UnlistedCompanyNotice } from './UnlistedCompanyNotice';

const EVIDENCE_CATEGORIES: EvidenceCategory[] = [
  'Invoice',
  'Job Sheet / RMA',
  'Support Chat',
  'Email Thread',
  'Proof of Defect',
  'Payment Receipt',
];

const ACCEPTED_MIME_STRING =
  'image/png,image/jpeg,image/webp,application/pdf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,video/mp4,video/webm,.png,.jpg,.jpeg,.webp,.pdf,.mp3,.m4a,.wav,.mp4,.webm';

function detectMediaType(file: File): EvidenceMediaType | null {
  const mime = (file.type || '').toLowerCase();
  const name = file.name.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(name)) return 'image';
  if (mime === 'application/pdf' || /\.pdf$/.test(name)) return 'pdf';
  if (mime.startsWith('audio/') || /\.(mp3|m4a|wav)$/.test(name)) return 'audio';
  if (mime.startsWith('video/') || /\.(mp4|webm)$/.test(name)) return 'video';
  return null;
}

const MEDIA_BADGE_META: Record<
  EvidenceMediaType,
  { label: string; icon: React.FC<{ className?: string }>; pillClass: string }
> = {
  image: {
    label: 'Image',
    icon: ImageIcon,
    pillClass: 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172554] dark:text-[#60A5FA]',
  },
  pdf: {
    label: 'PDF',
    icon: FileText,
    pillClass: 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-400',
  },
  audio: {
    label: 'Audio',
    icon: FileAudio,
    pillClass: 'bg-[#F1F5F9] text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
  },
  video: {
    label: 'Video',
    icon: FileVideo,
    pillClass: 'bg-[#F1F5F9] text-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
  },
};

interface VaultTabProps {
  caseId: string;
  evidence: EvidenceItem[];
  capturing: boolean;
  showUnlistedNotice: boolean;
  onCaptureTab: (category: EvidenceCategory) => Promise<void>;
  onAddUploadedItems: (items: EvidenceItem[]) => Promise<void>;
  onUpdateEvidence: (item: EvidenceItem) => Promise<void>;
  onDeleteEvidence: (id: string) => Promise<void>;
  onOpenLadderForUnlisted: () => void;
  onNotify: (type: 'info' | 'error', text: string) => void;
}

interface EvidenceCardProps {
  item: EvidenceItem;
  refBadge: string;
  onUpdate: (item: EvidenceItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onPreview: (item: EvidenceItem, refBadge: string) => void;
}

const EvidenceCard: React.FC<EvidenceCardProps> = ({
  item,
  refBadge,
  onUpdate,
  onDelete,
  onPreview,
}) => {
  const mediaType: EvidenceMediaType = item.mediaType ?? 'image';
  const isImage = mediaType === 'image';
  const meta = MEDIA_BADGE_META[mediaType];
  const TypeIcon = meta.icon;

  const [noteDraft, setNoteDraft] = useState(item.note);
  const [durationDraft, setDurationDraft] = useState(item.durationNote ?? '');
  const [cloudDraft, setCloudDraft] = useState(item.cloudLink ?? '');
  const [savedFlash, setSavedFlash] = useState(false);

  const flashSaved = () => {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  };

  const commitFields = async () => {
    const nextNote = noteDraft.trim() || item.category;
    const nextDuration = durationDraft.trim();
    const nextCloud = cloudDraft.trim();

    if (
      nextNote === item.note &&
      nextDuration === (item.durationNote ?? '') &&
      nextCloud === (item.cloudLink ?? '')
    ) {
      return;
    }

    await onUpdate({
      ...item,
      note: nextNote,
      durationNote: nextDuration || undefined,
      cloudLink: nextCloud || undefined,
    });
    flashSaved();
  };

  const handleOpenLocalBlob = () => {
    if (!item.fileBlob) return;
    const url = URL.createObjectURL(item.fileBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName || `${refBadge.toLowerCase().replace(/\s+/g, '-')}.${mediaType}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <article className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]/50">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="shrink-0 rounded-md bg-[#0F172A] px-1.5 py-0.5 font-mono text-[10px] font-medium text-white dark:bg-[#1E293B] dark:text-[#F8FAFC]">
            {refBadge}
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${meta.pillClass}`}
          >
            <TypeIcon className="h-2.5 w-2.5" />
            {meta.label}
          </span>
          <select
            aria-label={`Category for ${refBadge}`}
            value={item.category}
            onChange={(e) =>
              void onUpdate({
                ...item,
                category: e.target.value as EvidenceCategory,
              })
            }
            className="min-w-0 max-w-[125px] truncate rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#334155] outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#CBD5E1] dark:focus:border-[#3B82F6]"
          >
            {EVIDENCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => void onDelete(item.id)}
          title="Delete proof item"
          aria-label={`Delete ${refBadge}`}
          className="shrink-0 rounded-md p-1 text-[#64748B] transition hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:bg-red-950/50 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Content */}
      <div className="space-y-2 p-3">
        {isImage && item.imageDataUrl ? (
          <div className="group relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] dark:border-[#1E293B] dark:bg-[#0B1120]">
            <img
              src={item.imageDataUrl}
              alt={item.note || refBadge}
              onClick={() => onPreview(item, refBadge)}
              className="max-h-40 w-full cursor-pointer object-cover transition group-hover:opacity-95"
            />
            <button
              type="button"
              onClick={() => onPreview(item, refBadge)}
              title="Inspect full image"
              className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-[#0F172A]/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm transition hover:bg-[#0F172A]"
            >
              <Maximize2 className="h-2.5 w-2.5" />
              <span>View</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]/60">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#2563EB] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#3B82F6]">
                <TypeIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-mono text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                  {item.fileName || `${meta.label} attachment`}
                </div>
                <div className="text-[10px] tabular-lining text-[#64748B] dark:text-[#94A3B8]">
                  {formatBytes(item.sizeBytes)} •{' '}
                  {item.storedLocally && item.fileBlob
                    ? 'Saved in local vault'
                    : 'Metadata logged (>5 MB — add cloud link)'}
                </div>
              </div>
            </div>
            {item.storedLocally && item.fileBlob && (
              <button
                type="button"
                onClick={handleOpenLocalBlob}
                title="Download original file"
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[10px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#3B82F6]"
              >
                <Download className="h-3 w-3" />
                <span>Save</span>
              </button>
            )}
          </div>
        )}

        {/* 1-line factual description */}
        <div className="relative">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            onBlur={() => void commitFields()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            placeholder="1-line factual note (e.g., Invoice showing full payment)..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 pr-12 text-xs text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
          />
          {savedFlash && (
            <span className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5 text-[10px] font-semibold text-[#059669] dark:text-emerald-400">
              <Check className="h-3 w-3" />
              Saved
            </span>
          )}
        </div>

        {/* Non-image extra fields */}
        {!isImage && (
          <div className="space-y-1.5">
            <input
              type="text"
              value={durationDraft}
              onChange={(e) => setDurationDraft(e.target.value)}
              onBlur={() => void commitFields()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              placeholder={
                mediaType === 'audio' || mediaType === 'video'
                  ? 'Duration / key moment (e.g., 6m 40s — agent refuses refund at 03:12)'
                  : 'Summary (e.g., 3-page GST invoice + warranty terms)'
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
            />
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="url"
                  value={cloudDraft}
                  onChange={(e) => setCloudDraft(e.target.value)}
                  onBlur={() => void commitFields()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  placeholder="Optional Google Drive / Cloud link (clickable in PDF)"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1 pl-6 pr-2 text-[11px] text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
                />
              </div>
              {item.cloudLink && /^https?:\/\//i.test(item.cloudLink) && (
                <a
                  href={item.cloudLink}
                  target="_blank"
                  rel="noreferrer"
                  title="Open cloud link"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB] hover:bg-blue-100 dark:bg-[#172554] dark:text-[#60A5FA]"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] tabular-lining text-[#64748B] dark:text-[#94A3B8]">
          <span>{formatIST(item.timestamp)}</span>
          <span className="font-mono font-medium">{formatBytes(item.sizeBytes)}</span>
        </div>

        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full items-center gap-1 truncate text-[10px] text-[#2563EB] hover:underline dark:text-[#3B82F6]"
          >
            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{item.sourceUrl}</span>
          </a>
        )}
      </div>
    </article>
  );
};

export const VaultTab: React.FC<VaultTabProps> = ({
  caseId,
  evidence,
  capturing,
  showUnlistedNotice,
  onCaptureTab,
  onAddUploadedItems,
  onUpdateEvidence,
  onDeleteEvidence,
  onOpenLadderForUnlisted,
  onNotify,
}) => {
  const [defaultCategory, setDefaultCategory] = useState<EvidenceCategory>('Support Chat');
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [previewItem, setPreviewItem] = useState<{
    item: EvidenceItem;
    label: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedEvidence = useMemo(
    () => [...evidence].sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [evidence]
  );

  const labeledEvidence = useMemo(() => {
    let imgIdx = 0;
    let mediaIdx = 0;
    return sortedEvidence.map((item) => {
      const isImg = (item.mediaType ?? 'image') === 'image';
      const refBadge = isImg ? getAnnexureLabel(imgIdx++) : `Media #${++mediaIdx}`;
      return { item, refBadge };
    });
  }, [sortedEvidence]);

  const { imageBytes, imageCount, mediaCount } = useMemo(() => {
    let bytes = 0;
    let imgs = 0;
    let media = 0;
    for (const item of sortedEvidence) {
      if ((item.mediaType ?? 'image') === 'image') {
        imgs++;
        bytes += item.sizeBytes || 0;
      } else {
        media++;
      }
    }
    return { imageBytes: bytes, imageCount: imgs, mediaCount: media };
  }, [sortedEvidence]);

  const processFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const valid = incoming
      .map((file) => ({ file, mediaType: detectMediaType(file) }))
      .filter(
        (entry): entry is { file: File; mediaType: EvidenceMediaType } =>
          entry.mediaType !== null
      );

    if (valid.length === 0) {
      onNotify(
        'error',
        'Supported files: Images (PNG, JPG, WebP), PDFs (.pdf), Audio (.mp3, .m4a, .wav), and Videos (.mp4, .webm).'
      );
      return;
    }

    setUploading(true);
    try {
      const created: EvidenceItem[] = [];
      const baseTime = Date.now();
      let largeMediaCount = 0;

      for (let i = 0; i < valid.length; i++) {
        const { file, mediaType } = valid[i];
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const timestamp = new Date(
          file.lastModified && file.lastModified > 0
            ? file.lastModified
            : baseTime + i * 1000
        ).toISOString();

        if (mediaType === 'image') {
          const compressed = await readFileAsCompressedJpeg(file, 1400, 0.78);
          created.push({
            id: generateId('ev'),
            caseId,
            timestamp,
            category: defaultCategory,
            mediaType: 'image',
            fileName: file.name,
            mimeType: 'image/jpeg',
            storedLocally: true,
            note: cleanName || `${defaultCategory} image`,
            imageDataUrl: compressed.dataUrl,
            sizeBytes: compressed.sizeBytes,
          });
        } else {
          const fitsLocal = file.size <= MAX_LOCAL_MEDIA_BYTES;
          if (!fitsLocal) largeMediaCount++;
          const inferredCategory: EvidenceCategory =
            mediaType === 'pdf' && defaultCategory === 'Support Chat'
              ? 'Invoice'
              : defaultCategory;

          created.push({
            id: generateId('ev'),
            caseId,
            timestamp,
            category: inferredCategory,
            mediaType,
            fileName: file.name,
            mimeType: file.type || undefined,
            fileBlob: fitsLocal ? file : undefined,
            storedLocally: fitsLocal,
            note: cleanName || `${mediaType.toUpperCase()} attachment`,
            imageDataUrl: '',
            sizeBytes: file.size,
          });
        }
      }

      await onAddUploadedItems(created);
      onNotify(
        'info',
        `Added ${created.length} ${created.length === 1 ? 'file' : 'files'} to Proof Vault.${
          largeMediaCount > 0
            ? ` ${largeMediaCount} large file (>5 MB) logged by metadata — paste a Drive/cloud link on its card.`
            : ''
        }`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to process uploaded file.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-3 pb-3">
      {/* Capture & Multi-Format Upload Controls */}
      <section className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:shadow-none">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="default-evidence-category"
            className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]"
          >
            Tag new proof as:
          </label>
          <select
            id="default-evidence-category"
            value={defaultCategory}
            onChange={(e) => setDefaultCategory(e.target.value as EvidenceCategory)}
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold text-[#0F172A] outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:focus:border-[#3B82F6]"
          >
            {EVIDENCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          disabled={capturing}
          onClick={() => void onCaptureTab(defaultCategory)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-card transition hover:bg-[#1D4ED8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
        >
          {capturing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
          <span>{capturing ? 'Capturing & compressing...' : 'Capture Current Tab'}</span>
        </button>

        {/* Multi-Format Drag-and-Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-3 py-3 text-center transition ${
            isDragging
              ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#3B82F6] dark:bg-[#172554]/50'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB] hover:bg-[#EFF6FF]/50 dark:border-[#334155] dark:bg-[#0B1120]/60 dark:hover:border-[#3B82F6]'
          }`}
        >
          {uploading ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#3B82F6]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving to local vault...</span>
            </div>
          ) : (
            <>
              <Paperclip className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
              <p className="mt-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Attach Images, PDFs, Call Audio or Videos
              </p>
              <p className="mt-0.5 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                PNG/JPG auto-embed in PDF • PDF/MP3/M4A/WAV/MP4 logged with cloud links
              </p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_MIME_STRING}
            multiple
            onChange={(e) => {
              if (e.target.files?.length) {
                void processFiles(e.target.files);
                e.target.value = '';
              }
            }}
            className="hidden"
          />
        </div>
      </section>

      {/* Unlisted Company Inline Notice (above evidence list) */}
      {showUnlistedNotice && (
        <UnlistedCompanyNotice onOpenLadder={onOpenLadderForUnlisted} />
      )}

      {/* Chronological Timeline Header */}
      <div className="flex items-center justify-between px-0.5 text-[11px]">
        <span className="font-bold tracking-[-0.01em] text-[#0F172A] dark:text-[#F8FAFC]">
          Timeline ({imageCount} {imageCount === 1 ? 'Annexure' : 'Annexures'}
          {mediaCount > 0 ? ` • ${mediaCount} Media` : ''})
        </span>
        <span
          className={`font-mono text-[10px] font-medium tabular-lining ${
            imageBytes > 4.2 * 1024 * 1024
              ? 'text-[#D97706] dark:text-amber-400'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          PDF imgs: {formatBytes(imageBytes)} / 5 MB
        </span>
      </div>

      {/* Chronological Evidence Cards */}
      {labeledEvidence.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 text-center text-xs text-[#64748B] shadow-card dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
          No proof saved yet. Capture your order page, support chat, or attach invoices, call recordings, and defect videos above.
        </div>
      ) : (
        <div className="space-y-2.5">
          {labeledEvidence.map(({ item, refBadge }) => (
            <EvidenceCard
              key={item.id}
              item={item}
              refBadge={refBadge}
              onUpdate={onUpdateEvidence}
              onDelete={onDeleteEvidence}
              onPreview={(ev, label) => setPreviewItem({ item: ev, label })}
            />
          ))}
        </div>
      )}

      {/* Lightbox Image Preview */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#0B1120]/95 p-3 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="mb-2 flex items-center justify-between text-[#F8FAFC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <span className="rounded-md bg-[#2563EB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                {previewItem.label}
              </span>
              <span className="ml-2 text-xs font-medium text-[#CBD5E1]">
                {previewItem.item.category}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              aria-label="Close preview"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="flex min-h-0 flex-1 items-center justify-center overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewItem.item.imageDataUrl}
              alt={previewItem.item.note}
              className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            />
          </div>

          <div
            className="mt-2 rounded-lg border border-[#1E293B] bg-[#111827] px-3 py-2 text-[11px] text-[#F8FAFC]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-medium">{previewItem.item.note}</p>
            <p className="mt-0.5 font-mono text-[10px] tabular-lining text-[#94A3B8]">
              {formatIST(previewItem.item.timestamp)} • {formatBytes(previewItem.item.sizeBytes)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
