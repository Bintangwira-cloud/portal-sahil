/**
 * Utility functions for parsing, validating, and embedding media URLs (Google Drive, YouTube, Audio)
 * Portal Belajar Sahil
 */

export interface ParsedMediaInfo {
  type: "youtube" | "gdrive" | "audio" | "link" | "none";
  embedUrl: string;
  originalUrl: string;
  isValid: boolean;
  driveId?: string;
  youtubeId?: string;
  title?: string;
}

/**
 * Extracts Google Drive File ID from various share link patterns
 */
export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // Pattern 1: /file/d/{id}/...
  const matchFile = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{20,})/);
  if (matchFile && matchFile[1]) return matchFile[1];

  // Pattern 2: id={id} query param
  const matchParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (matchParam && matchParam[1]) return matchParam[1];

  // Pattern 3: drive.google.com/open?id={id}
  const matchOpen = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]{20,})/);
  if (matchOpen && matchOpen[1]) return matchOpen[1];

  return null;
}

/**
 * Extracts YouTube Video ID from standard, share, and shorts URLs
 */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // Pattern: matches youtube.com/watch?v={id}, youtu.be/{id}, youtube.com/shorts/{id}, youtube.com/embed/{id}
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  return match && match[1] ? match[1] : null;
}

/**
 * Checks if URL points directly to an audio file
 */
export function isDirectAudioUrl(url: string): boolean {
  if (!url) return false;
  const clean = url.trim().toLowerCase().split("?")[0];
  return (
    clean.endsWith(".mp3") ||
    clean.endsWith(".m4a") ||
    clean.endsWith(".wav") ||
    clean.endsWith(".aac") ||
    clean.endsWith(".ogg")
  );
}

/**
 * Analyzes any media URL and provides an embed-ready URL and type classification
 */
export function getEmbedMediaInfo(rawUrl?: string): ParsedMediaInfo {
  if (!rawUrl || typeof rawUrl !== "string") {
    return {
      type: "none",
      embedUrl: "",
      originalUrl: "",
      isValid: false,
    };
  }

  const url = rawUrl.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return {
      type: "none",
      embedUrl: "",
      originalUrl: url,
      isValid: false,
    };
  }

  // 1. Check YouTube
  const youtubeId = extractYouTubeId(url);
  if (youtubeId) {
    return {
      type: "youtube",
      embedUrl: `https://www.youtube.com/embed/${youtubeId}?rel=0`,
      originalUrl: url,
      isValid: true,
      youtubeId,
    };
  }

  // 2. Check Google Drive
  const driveId = extractGoogleDriveId(url);
  if (driveId) {
    return {
      type: "gdrive",
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      originalUrl: url,
      isValid: true,
      driveId,
    };
  }

  // 3. Check Direct Audio
  if (isDirectAudioUrl(url)) {
    return {
      type: "audio",
      embedUrl: url,
      originalUrl: url,
      isValid: true,
    };
  }

  // 4. Generic external link
  return {
    type: "link",
    embedUrl: url,
    originalUrl: url,
    isValid: true,
  };
}

export interface NormalizedMediaLink {
  label: string;
  url: string;
  mediaType?: "audio_gdrive" | "video_gdrive" | "youtube" | "link" | "gdrive" | "audio" | "none";
  durationStr?: string;
  parsed: ParsedMediaInfo;
  embed: ParsedMediaInfo;
}

/**
 * Extracts one or more HTTP/HTTPS URLs from a raw string (handles 2+ links pasted in 1 field)
 */
export function extractUrlsFromText(raw?: string): string[] {
  if (!raw || typeof raw !== "string") return [];
  const matches = raw.match(/https?:\/\/[^\s,;"'<>)\]]+/gi);
  if (matches && matches.length > 0) {
    return Array.from(new Set(matches.map((u) => u.trim()).filter(Boolean)));
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? [trimmed] : [];
}

/**
 * Generates a short portal redirect link for a journal recording part
 * Format: https://portal-sahil.vercel.app/r/{shortId} (single) or /r/{shortId}/{partNo} (multi-part)
 */
export function getShortRecordingUrl(
  journalId?: string,
  partNo: number = 1,
  totalParts: number = 1,
  fallbackUrl: string = ""
): string {
  if (!journalId || journalId.trim().length === 0) return fallbackUrl;
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://portal-sahil.vercel.app";
  const shortCode = journalId.trim().slice(0, 8);
  if (totalParts > 1) {
    return `${origin}/r/${shortCode}/${partNo}`;
  }
  return `${origin}/r/${shortCode}`;
}

/**
 * Generates a short portal redirect link for a student assignment/exam
 * Format: https://portal-sahil.vercel.app/r/t/{shortId}
 */
export function getShortAssignmentUrl(assignmentId?: string): string {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://portal-sahil.vercel.app";
  if (!assignmentId || assignmentId.trim().length === 0) {
    return `${origin}/dashboard/siswa/tugas`;
  }
  const shortCode = assignmentId.trim().slice(0, 8);
  return `${origin}/r/t/${shortCode}`;
}

/**
 * Normalizes single mediaUrl or multi-part mediaLinks (including multiple URLs pasted in 1 field or in notes)
 * into a clean, deduplicated list of playable links.
 */
export function normalizeMediaLinks(item?: {
  mediaUrl?: string;
  mediaType?: string;
  durationStr?: string;
  notes?: string;
  mediaLinks?: Array<{ label?: string; url?: string; mediaType?: string; durationStr?: string }>;
} | null): NormalizedMediaLink[] {
  if (!item) return [];

  const collected: Array<{
    label?: string;
    url: string;
    mediaType?: string;
    durationStr?: string;
  }> = [];
  const seenUrls = new Set<string>();

  const pushUrl = (url: string, label?: string, mediaType?: string, durationStr?: string) => {
    const clean = url.trim();
    if (!clean || seenUrls.has(clean)) return;
    seenUrls.add(clean);
    collected.push({ label, url: clean, mediaType, durationStr });
  };

  // 1. From explicit mediaLinks array (splitting if multiple URLs were pasted into a single input)
  if (Array.isArray(item.mediaLinks) && item.mediaLinks.length > 0) {
    item.mediaLinks.forEach((l) => {
      if (!l || typeof l.url !== "string") return;
      const urls = extractUrlsFromText(l.url);
      if (urls.length === 1) {
        pushUrl(urls[0], l.label, l.mediaType, l.durationStr);
      } else if (urls.length > 1) {
        urls.forEach((u, subIdx) => {
          const customLabel =
            l.label && l.label !== "Sesi Utama"
              ? `${l.label} (${subIdx + 1})`
              : undefined;
          pushUrl(u, customLabel, l.mediaType, subIdx === 0 ? l.durationStr : undefined);
        });
      }
    });
  }

  // 2. From legacy/primary mediaUrl (in case mediaUrl has additional URLs not in mediaLinks)
  if (item.mediaUrl && typeof item.mediaUrl === "string") {
    const urls = extractUrlsFromText(item.mediaUrl);
    urls.forEach((u) => {
      pushUrl(u, undefined, item.mediaType, item.durationStr);
    });
  }

  // 3. Also scan item.notes for any Google Drive or YouTube recording URLs pasted there by the teacher
  if (item.notes && typeof item.notes === "string") {
    const noteUrls = extractUrlsFromText(item.notes);
    noteUrls.forEach((u) => {
      const info = getEmbedMediaInfo(u);
      if (info.type === "gdrive" || info.type === "youtube" || info.type === "audio") {
        pushUrl(u, undefined, info.type);
      }
    });
  }

  if (collected.length === 0) return [];

  return collected.map((entry, idx) => {
    const parsedInfo = getEmbedMediaInfo(entry.url);
    const defaultLabel = collected.length > 1 ? `Bagian ${idx + 1}` : "Sesi Utama";
    const rawLabel = (entry.label || "").trim();
    const finalLabel =
      collected.length > 1 && (!rawLabel || rawLabel === "Sesi Utama")
        ? `Bagian ${idx + 1}`
        : rawLabel || defaultLabel;

    return {
      label: finalLabel,
      url: entry.url,
      mediaType: (entry.mediaType || parsedInfo.type) as NormalizedMediaLink["mediaType"],
      durationStr: entry.durationStr || (idx === 0 ? item.durationStr : undefined),
      parsed: parsedInfo,
      embed: parsedInfo,
    };
  });
}


