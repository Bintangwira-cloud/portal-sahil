import { NextRequest, NextResponse } from "next/server";
import { getServerDb } from "@/lib/server/db";
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from "firebase/firestore";
import { normalizeMediaLinks } from "@/lib/utils/media";

export const dynamic = "force-dynamic";

async function findDocByIdOrPrefix(
  collectionName: string,
  code: string
): Promise<{ id: string; data: Record<string, unknown> } | null> {
  const db = getServerDb();
  const cleanCode = code.trim();
  if (!cleanCode) return null;

  // 1. Try exact ID lookup first
  const exactSnap = await getDoc(doc(db, collectionName, cleanCode));
  if (exactSnap.exists()) {
    return { id: exactSnap.id, data: exactSnap.data() as Record<string, unknown> };
  }

  // 2. Prefix lookup on Firestore built-in documentId() index
  const prefixQuery = query(
    collection(db, collectionName),
    where(documentId(), ">=", cleanCode),
    where(documentId(), "<=", cleanCode + "\uf8ff"),
    limit(1)
  );
  const snap = await getDocs(prefixQuery);
  if (!snap.empty) {
    const first = snap.docs[0];
    return { id: first.id, data: first.data() as Record<string, unknown> };
  }

  return null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string[] } }
) {
  try {
    const slug = Array.isArray(params?.slug) ? params.slug : [];
    const origin = req.nextUrl.origin || "https://portal-sahil.vercel.app";

    if (slug.length === 0) {
      return NextResponse.redirect(new URL("/dashboard", origin));
    }

    // Case A: /r/t/{assignmentCode} -> Redirect to student assignment page
    if (slug[0] === "t" && slug[1]) {
      const foundAssign = await findDocByIdOrPrefix("assignments", slug[1]);
      if (foundAssign) {
        return NextResponse.redirect(
          new URL(`/dashboard/siswa/tugas/${foundAssign.id}`, origin),
          307
        );
      }
      return NextResponse.redirect(
        new URL(`/dashboard/siswa/tugas/${slug[1]}`, origin),
        307
      );
    }

    // Case B: /r/{journalCode} or /r/{journalCode}/{partNo} -> Redirect to recording URL
    const journalCode = slug[0];
    const partParam = slug[1] ? parseInt(slug[1], 10) : 1;
    const partIndex = Number.isFinite(partParam) && partParam >= 1 ? partParam - 1 : 0;

    const foundJournal = await findDocByIdOrPrefix("daily_progress", journalCode);
    if (foundJournal) {
      const links = normalizeMediaLinks(foundJournal.data as {
        mediaUrl?: string;
        mediaType?: string;
        durationStr?: string;
        notes?: string;
        mediaLinks?: Array<{ label?: string; url?: string; mediaType?: string; durationStr?: string }>;
      });

      if (links.length > 0) {
        const chosen = links[Math.min(partIndex, links.length - 1)] || links[0];
        if (chosen?.url && chosen.url.startsWith("http")) {
          return NextResponse.redirect(chosen.url, 307);
        }
      }
    }

    return NextResponse.redirect(new URL("/dashboard/siswa/jurnal", origin));
  } catch (error) {
    console.error("Shortlink redirect error:", error);
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }
}
