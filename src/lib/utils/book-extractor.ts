/**
 * Utility for parsing and slicing book text content based on page numbers and topics.
 * Used by Quiz AI Generator to extract precise content from reference books.
 */

export interface PageMarker {
  pageNumber: number;
  index: number;
  matchText: string;
}

export interface SlicedBookResult {
  text: string;
  startPageFound?: number;
  endPageFound?: number;
  totalMarkers: number;
  isExtracted: boolean;
}

/**
 * Extracts page markers from text.
 * Supports various formats:
 * - "〔hlm. 12〕" (Muqorror MTI & SMA clean text format)
 * - "--- Halaman 70 [OCR Language: ar-SA] ---"
 * - "### **Halaman 165**" or "## Halaman 12"
 * - "Halaman 70" / "Hal 70" / "Hal. 70" / "Hlm 70" / "Page 70"
 * - Standalone numbers "- 70 -" or "[ 70 ]"
 */
export function extractPageMarkers(text: string): PageMarker[] {
  if (!text || typeof text !== "string") return [];

  const pages: PageMarker[] = [];
  const seenPages = new Set<number>();

  let m: RegExpExecArray | null;

  // Pattern 0: Dedicated Muqorror delimiter `〔hlm. N〕` at line start
  // Checked first so in-text mentions like "hlm. 73" never override real page delimiters
  const bracketHlmRegex = /(?:^|\r?\n)[ \t]*〔\s*(?:hlm|hal|halaman|page)\.?\s*(\d+)\s*〕[^\n\r]*/gi;
  while ((m = bracketHlmRegex.exec(text)) !== null) {
    const pageNum = parseInt(m[1], 10);
    if (!isNaN(pageNum) && pageNum > 0 && pageNum < 10000 && !seenPages.has(pageNum)) {
      pages.push({
        pageNumber: pageNum,
        index: m.index,
        matchText: m[0].trim().slice(0, 80),
      });
      seenPages.add(pageNum);
    }
  }

  // Pattern 1: Explicit page keywords (Halaman, Hal, Hlm, Page)
  // Handles prefixes like "---", "###", "**", "[", etc.
  if (pages.length === 0) {
    const explicitRegex = /(?:^|\r?\n)[^\n\r]*?\b(?:halaman|hal\.?|hlm\.?|page)\s*:?\s*(\d+)[^\n\r]*/gi;

    while ((m = explicitRegex.exec(text)) !== null) {
      const pageNum = parseInt(m[1], 10);
      if (!isNaN(pageNum) && pageNum > 0 && pageNum < 10000) {
        pages.push({
          pageNumber: pageNum,
          index: m.index,
          matchText: m[0].trim().slice(0, 80),
        });
        seenPages.add(pageNum);
      }
    }
  }

  // Pattern 2: Standalone numbers if very few explicit markers were found (e.g. books formatted as "- 12 -" or "[ 12 ]")
  if (pages.length < 3) {
    const standaloneRegex = /(?:^|\r?\n)[ \t]*(?:[-–—\[(]?[ \t]*)(\d{1,4})(?:[ \t]*[-–—\])])?[ \t]*(?=\r?\n|$)/g;
    while ((m = standaloneRegex.exec(text)) !== null) {
      const pageNum = parseInt(m[1], 10);
      if (!isNaN(pageNum) && pageNum > 0 && pageNum < 5000 && !seenPages.has(pageNum)) {
        pages.push({
          pageNumber: pageNum,
          index: m.index,
          matchText: m[0].trim(),
        });
        seenPages.add(pageNum);
      }
    }
  }

  // Sort by index in text
  pages.sort((a, b) => a.index - b.index);
  return pages;
}

/**
 * Slices a book text by start and end page numbers.
 * If page markers are found, extracts content strictly from startPage to endPage.
 * If no markers are found, attempts to locate topic keywords or falls back to safe text slice.
 */
export function sliceBookByPages(
  text: string,
  startPage?: string | number,
  endPage?: string | number,
  topic?: string
): SlicedBookResult {
  if (!text || typeof text !== "string") {
    return { text: "", totalMarkers: 0, isExtracted: false };
  }

  const sPage = typeof startPage === "number" ? startPage : parseInt(String(startPage || ""), 10);
  const ePage = typeof endPage === "number" ? endPage : parseInt(String(endPage || ""), 10);

  const markers = extractPageMarkers(text);

  // Case A: Page numbers provided and page markers exist
  if (!isNaN(sPage) && sPage > 0 && markers.length > 0) {
    // 1. Locate start marker:
    // Match exact page, or closest page <= sPage, or first marker
    let startMarker = markers.find((m) => m.pageNumber === sPage);
    if (!startMarker) {
      const priorMarkers = markers.filter((m) => m.pageNumber <= sPage);
      if (priorMarkers.length > 0) {
        startMarker = priorMarkers[priorMarkers.length - 1];
      } else {
        startMarker = markers[0];
      }
    }

    // 2. Locate end marker:
    // We want all text up to the page marker strictly AFTER targetEnd
    const targetEnd = !isNaN(ePage) && ePage >= sPage ? ePage : sPage;
    const afterMarkers = markers.filter((m) => m.pageNumber > targetEnd);
    const endIndex = afterMarkers.length > 0 ? afterMarkers[0].index : text.length;

    const startIndex = startMarker ? startMarker.index : 0;
    let sliced = text.substring(startIndex, endIndex).trim();

    // Cap at 120,000 characters to ensure safe model processing
    if (sliced.length > 120000) {
      sliced = sliced.slice(0, 120000);
    }

    if (sliced.length > 50) {
      return {
        text: sliced,
        startPageFound: startMarker?.pageNumber,
        endPageFound: afterMarkers.length > 0 ? afterMarkers[0].pageNumber - 1 : markers[markers.length - 1].pageNumber,
        totalMarkers: markers.length,
        isExtracted: true,
      };
    }
  }

  // Case B: If no page markers exist, but topic is provided, try locating the topic in text
  if (topic && topic.trim().length > 2) {
    const cleanTopic = topic.trim().toLowerCase();
    const topicIdx = text.toLowerCase().indexOf(cleanTopic);
    if (topicIdx !== -1) {
      // Extract generous window around the topic (e.g. 5,000 chars before, 35,000 chars after)
      const start = Math.max(0, topicIdx - 5000);
      const end = Math.min(text.length, start + 45000);
      const sliced = text.substring(start, end).trim();
      return {
        text: sliced,
        totalMarkers: markers.length,
        isExtracted: true,
      };
    }
  }

  // Case C: Fallback to full text capped at 120,000 characters
  return {
    text: text.slice(0, 120000).trim(),
    totalMarkers: markers.length,
    isExtracted: false,
  };
}
