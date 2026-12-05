import jsPDF from "jspdf";

export interface CertificateParams {
  participantName: string;
  daurohTitle: string;
  daurohDate?: string | number;
  score?: number | null;
  certificateNumber?: string;
  certificateTemplateUrl?: string;
}

export function convertGoogleDriveUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  const match = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return trimmed;
}

/**
 * Renders an elegant built-in royal vector certificate in jsPDF.
 * Styled with soft ivory background, deep teal/navy frames, rich gold accents,
 * formal typography, and an official verification seal.
 */
export function drawVectorCertificate(doc: jsPDF, params: CertificateParams) {
  // 1. Soft Cream Background
  doc.setFillColor(253, 252, 248);
  doc.rect(0, 0, 800, 600, "F");

  // 2. Double Navy & Gold Frames
  doc.setDrawColor(7, 54, 75); // #07364B Navy
  doc.setLineWidth(5);
  doc.rect(20, 20, 760, 560, "D");

  doc.setDrawColor(197, 155, 39); // #C59B27 Gold
  doc.setLineWidth(1.5);
  doc.rect(26, 26, 748, 548, "D");

  doc.setDrawColor(7, 54, 75);
  doc.setLineWidth(0.5);
  doc.rect(31, 31, 738, 538, "D");

  // 3. Corner Ornaments
  const drawCorner = (x: number, y: number, xDir: number, yDir: number) => {
    doc.setDrawColor(197, 155, 39);
    doc.setLineWidth(2);
    doc.line(x, y, x + (25 * xDir), y);
    doc.line(x, y, x, y + (25 * yDir));
    doc.setFillColor(197, 155, 39);
    doc.rect(x + (3 * xDir), y + (3 * yDir), 4, 4, "F");
  };
  drawCorner(36, 36, 1, 1);
  drawCorner(764, 36, -1, 1);
  drawCorner(36, 564, 1, -1);
  drawCorner(764, 564, -1, -1);

  // 4. Institution Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(7, 54, 75);
  doc.text("PORTAL DAUROH ILMIAH SAHIL", 400, 75, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(110, 110, 110);
  doc.text("Sahabat Ilmu & Ma'had Ta'shil Ilmi", 400, 90, { align: "center" });

  // Gold Separator Bar & Center Dot
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(1.5);
  doc.line(280, 105, 520, 105);
  doc.setFillColor(197, 155, 39);
  doc.circle(400, 105, 3, "F");

  // 5. Certificate Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(7, 54, 75);
  doc.text("SERTIFIKAT KELULUSAN", 400, 150, { align: "center" });

  const certNo = params.certificateNumber || `CERT-${Date.now().toString(36).toUpperCase()}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(140, 140, 140);
  doc.text(`Nomor Registrasi: ${certNo}`, 400, 168, { align: "center" });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text("Diberikan dengan penuh takzim & penghargaan kepada:", 400, 205, { align: "center" });

  // 6. Participant Name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text((params.participantName || "Peserta Dauroh").toUpperCase(), 400, 250, { align: "center" });

  // Accent Line under Name
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(1);
  doc.line(180, 262, 620, 262);

  // 7. Dauroh Details
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(70, 70, 70);
  doc.text("Telah aktif menyimak dan dinyatakan LULUS dalam evaluasi ilmiah:", 400, 295, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(7, 54, 75);
  doc.text(`"${params.daurohTitle}"`, 400, 328, { align: "center", maxWidth: 650 });

  // Event Date
  let formattedDate = "";
  if (params.daurohDate) {
    try {
      formattedDate = new Date(params.daurohDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    } catch {
      formattedDate = String(params.daurohDate);
    }
  }
  if (formattedDate) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Diselenggarakan pada ${formattedDate}`, 400, 360, { align: "center" });
  }

  // Score if available
  if (params.score !== undefined && params.score !== null) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(22, 101, 52); // emerald-800
    doc.text(`Hasil Nilai Evaluasi: ${params.score} / 100 (LULUS)`, 400, 382, { align: "center" });
  }

  // 8. Official Seal (Center)
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(2);
  doc.setFillColor(254, 252, 240);
  doc.circle(400, 485, 32, "FD");
  doc.circle(400, 485, 28, "D");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(197, 155, 39);
  doc.text("RESMI TERVERIFIKASI", 400, 482, { align: "center" });
  doc.setFontSize(6.5);
  doc.text("PORTAL SAHIL", 400, 492, { align: "center" });

  // 9. Signature Left
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text("Sertifikat Diterbitkan Digital", 140, 465, { align: "center" });
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.5);
  doc.line(70, 505, 210, 505);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(7, 54, 75);
  doc.text("Sahabat Ilmu Official", 140, 520, { align: "center" });

  // 10. Signature Right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text("Panitia Pelaksana Dauroh", 660, 465, { align: "center" });
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.5);
  doc.line(590, 505, 730, 505);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(7, 54, 75);
  doc.text("Ma'had Ta'shil Ilmi", 660, 520, { align: "center" });
}

/**
 * Downloads a certificate PDF.
 * If certificateTemplateUrl is valid and loads successfully, overlays text onto the template.
 * If image fails to load (CORS, 404, or invalid), seamlessly falls back to drawVectorCertificate.
 * Never alerts an error to the user.
 */
export function generateDaurohCertificate(params: CertificateParams) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [800, 600]
  });

  const savePdf = () => {
    const safeName = (params.participantName || "Peserta").replace(/[^a-zA-Z0-9]/g, "_");
    const safeTitle = (params.daurohTitle || "Dauroh").replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30);
    doc.save(`Sertifikat_${safeName}_${safeTitle}.pdf`);
  };

  const drawTemplateWithOverlay = (img: HTMLImageElement) => {
    try {
      doc.addImage(img, "JPEG", 0, 0, 800, 600);

      doc.setFontSize(24);
      doc.setTextColor(7, 54, 75);
      doc.setFont("helvetica", "bold");
      doc.text("SERTIFIKAT KEPESERTAAN", 400, 200, { align: "center" });

      doc.setFontSize(14);
      doc.setTextColor(100, 100, 100);
      doc.setFont("helvetica", "normal");
      doc.text("Diberikan kepada:", 400, 245, { align: "center" });

      doc.setFontSize(32);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.text((params.participantName || "Peserta Dauroh").toUpperCase(), 400, 295, { align: "center" });

      doc.setFontSize(14);
      doc.setFont("helvetica", "normal");
      doc.text(`Telah mengikuti kajian "${params.daurohTitle}"`, 400, 345, { align: "center", maxWidth: 680 });

      if (params.daurohDate) {
        let fDate = "";
        try {
          fDate = new Date(params.daurohDate).toLocaleDateString("id-ID");
        } catch {
          fDate = String(params.daurohDate);
        }
        doc.text(`Diselenggarakan pada tanggal ${fDate}`, 400, 375, { align: "center" });
      }

      savePdf();
    } catch {
      drawVectorCertificate(doc, params);
      savePdf();
    }
  };

  const cleanUrl = convertGoogleDriveUrl(params.certificateTemplateUrl || "");
  if (!cleanUrl) {
    drawVectorCertificate(doc, params);
    savePdf();
    return;
  }

  const img = new window.Image();
  img.crossOrigin = "Anonymous";
  let hasHandled = false;

  const timer = setTimeout(() => {
    if (!hasHandled) {
      hasHandled = true;
      drawVectorCertificate(doc, params);
      savePdf();
    }
  }, 3500);

  img.onload = () => {
    if (hasHandled) return;
    hasHandled = true;
    clearTimeout(timer);
    drawTemplateWithOverlay(img);
  };

  img.onerror = () => {
    if (hasHandled) return;
    hasHandled = true;
    clearTimeout(timer);
    drawVectorCertificate(doc, params);
    savePdf();
  };

  img.src = cleanUrl;
}

export interface TranscriptParams {
  participantName: string;
  whatsapp?: string;
  daurohTitle: string;
  daurohDate?: string | number;
  score: number;
  passingGrade: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  transcriptId?: string;
}

/**
 * Loads the official LPI Sahabat Ilmu logo (/logo.png) safely from same-origin public assets
 * and converts it to a compact PNG data URL via HTML Canvas.
 */
export const getLpiLogoDataUrl = (): Promise<string | null> => {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const maxDim = 240;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
          return;
        }
      } catch (err) {
        console.warn("Canvas logo processing error:", err);
      }
      resolve(null);
    };
    img.onerror = () => {
      console.warn("Failed to load /logo.png");
      resolve(null);
    };
    img.src = "/logo.png";
  });
};

/**
 * Generates an official, beautiful A4 Portrait Academic Evaluation Transcript PDF.
 * Pure vector text, table & official LPI crest — 100% free from external images or CORS errors.
 */
export async function generateTranscriptPdf(params: TranscriptParams) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4" // 595.28 x 841.89 pt
  });

  const pageWidth = 595.28;
  const margin = 40;
  const contentWidth = pageWidth - (margin * 2);

  // 1. Top Decorative Header Line
  doc.setFillColor(7, 54, 75); // Navy #07364B
  doc.rect(0, 0, pageWidth, 8, "F");
  doc.setFillColor(197, 155, 39); // Gold #C59B27
  doc.rect(0, 8, pageWidth, 3, "F");

  // 2. Official LPI Logo in Kop Surat
  const logoData = await getLpiLogoDataUrl();
  if (logoData) {
    try {
      doc.addImage(logoData, "PNG", margin + 6, 26, 58, 58);
    } catch (e) {
      console.warn("Error drawing logo in PDF:", e);
    }
  }

  // Kop Lembaga
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(7, 54, 75);
  doc.text("PORTAL BELAJAR SAHIL", pageWidth / 2, 45, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(197, 155, 39);
  doc.text("LPI SAHABAT ILMU & MA'HAD TA'SHIL ILMI", pageWidth / 2, 59, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Pusat Pengkajian Kitab Bersanad, Dauroh Ilmiah, & Evaluasi Pembelajaran Syar'i", pageWidth / 2, 72, { align: "center" });
  doc.text("Website: portal-sahil.vercel.app  •  Sistem Verifikasi Evaluasi Akademik", pageWidth / 2, 84, { align: "center" });

  // Divider lines
  doc.setDrawColor(7, 54, 75);
  doc.setLineWidth(1.5);
  doc.line(margin, 95, pageWidth - margin, 95);
  doc.setDrawColor(197, 155, 39);
  doc.setLineWidth(0.75);
  doc.line(margin, 98, pageWidth - margin, 98);

  // 3. Document Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text("LEMBAR HASIL EVALUASI PEMAHAMAN DAUROH", pageWidth / 2, 125, { align: "center" });

  const trxId = params.transcriptId || `TRX-${Date.now().toString(36).toUpperCase()}`;
  const printDate = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Nomor Dokumen: ${trxId}  |  Tanggal Cetak: ${printDate}`, pageWidth / 2, 140, { align: "center" });

  // 4. Student & Dauroh Profile Box
  const boxTop = 160;
  const boxHeight = 100;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(1);
  doc.roundedRect(margin, boxTop, contentWidth, boxHeight, 8, 8, "FD");

  // Box Title
  doc.setFillColor(7, 54, 75);
  doc.roundedRect(margin, boxTop, contentWidth, 24, 8, 8, "F");
  doc.rect(margin, boxTop + 14, contentWidth, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text("DATA PESERTA & PROGRAM DAUROH", margin + 14, boxTop + 16);

  // Data rows
  const rowLeft = margin + 14;
  const rowCol2 = margin + 115;

  doc.setFontSize(9);
  
  // Line 1: Nama Peserta
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Nama Lengkap", rowLeft, boxTop + 45);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`: ${(params.participantName || "Peserta Dauroh").toUpperCase()}`, rowCol2, boxTop + 45);

  // Line 2: Kontak WA
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("No. Kontak / WA", rowLeft, boxTop + 65);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`: ${params.whatsapp || "-"}`, rowCol2, boxTop + 65);

  // Line 3: Judul Dauroh
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Materi Kajian", rowLeft, boxTop + 85);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(7, 54, 75);
  const truncatedTitle = params.daurohTitle.length > 55 ? params.daurohTitle.slice(0, 52) + "..." : params.daurohTitle;
  doc.text(`: "${truncatedTitle}"`, rowCol2, boxTop + 85);

  // 5. Evaluation Score Table
  const tableTop = 280;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("RINCIAN NILAI & KETUNTASAN EVALUASI", margin, tableTop);

  // Table Header
  const thTop = tableTop + 12;
  const thHeight = 26;
  doc.setFillColor(7, 54, 75);
  doc.rect(margin, thTop, contentWidth, thHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("Komponen Evaluasi", margin + 14, thTop + 17);
  doc.text("Standar / Target", margin + 250, thTop + 17);
  doc.text("Capaian Peserta", margin + contentWidth - 14, thTop + 17, { align: "right" });

  // Table Rows
  const rows = [
    { label: "Jumlah Soal Diujikan", standard: "100%", achieved: `${params.totalQuestions} Butir Soal` },
    { label: "Jawaban Benar", standard: `Minimal ${Math.ceil((params.passingGrade / 100) * params.totalQuestions)} Soal`, achieved: `${params.correctCount} Soal Benar` },
    { label: "Kriteria Ketuntasan Minimal (KKM)", standard: `${params.passingGrade} Poin`, achieved: `KKM: ${params.passingGrade}` },
    { 
      label: "Nilai Akhir Evaluasi", 
      standard: "Skala 0 - 100", 
      achieved: `${params.score} / 100`, 
      isScore: true 
    },
    { 
      label: "Status Kelulusan Ilmiah", 
      standard: `LULUS >= ${params.passingGrade}`, 
      achieved: params.passed ? "LULUS" : "BELUM LULUS", 
      isStatus: true 
    }
  ];

  let currentY = thTop + thHeight;
  rows.forEach((r, idx) => {
    const rowH = 26;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(margin, currentY, contentWidth, rowH, "F");
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY + rowH, margin + contentWidth, currentY + rowH);

    doc.setFont("helvetica", r.isScore || r.isStatus ? "bold" : "normal");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(r.label, margin + 14, currentY + 17);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(r.standard, margin + 250, currentY + 17);

    if (r.isStatus) {
      doc.setFont("helvetica", "bold");
      if (params.passed) {
        doc.setTextColor(22, 101, 52); // emerald-800
      } else {
        doc.setTextColor(180, 83, 9); // amber-700
      }
    } else if (r.isScore) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(7, 54, 75);
    } else {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
    }
    doc.text(r.achieved, margin + contentWidth - 14, currentY + 17, { align: "right" });

    currentY += rowH;
  });

  // Table Outer Border
  doc.setDrawColor(7, 54, 75);
  doc.setLineWidth(1);
  doc.rect(margin, thTop, contentWidth, thHeight + (rows.length * 26), "D");

  // 6. Statement & Notes Box
  const noteTop = currentY + 25;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, noteTop, contentWidth, 55, 6, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(7, 54, 75);
  doc.text("KETERANGAN & LEGALITAS AKADEMIK:", margin + 14, noteTop + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text("1. Dokumen ini adalah lembar hasil evaluasi resmi yang diterbitkan secara elektronik oleh Portal Belajar Sahil.", margin + 14, noteTop + 32);
  doc.text("2. Seluruh rincian jawaban dan nilai telah tercatat di server dan dapat diverifikasi melalui nomor WhatsApp peserta.", margin + 14, noteTop + 44);

  // 7. Signature & Seal Footer
  const signTop = noteTop + 85;

  // Left: Digital System Verification
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("VERIFIKASI SISTEM DIGITAL", margin + 20, signTop);

  doc.setDrawColor(197, 155, 39);
  doc.setFillColor(254, 252, 240);
  doc.roundedRect(margin + 20, signTop + 12, 145, 52, 4, 4, "FD");

  if (logoData) {
    try {
      doc.addImage(logoData, "PNG", margin + 25, signTop + 18, 38, 38);
    } catch {}
  }

  const verifTextX = logoData ? margin + 68 : margin + 28;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(197, 155, 39);
  doc.text("TERVERIFIKASI OTOMATIS", verifTextX, signTop + 28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  doc.text("Portal Sahil Engine v2.0", verifTextX, signTop + 39);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(7, 54, 75);
  doc.text(trxId, verifTextX, signTop + 50);

  // Right: Panitia Pelaksana
  const rightColX = pageWidth - margin - 150;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Diterbitkan, ${printDate}`, rightColX + 75, signTop, { align: "center" });
  doc.text("Panitia Pelaksana Dauroh,", rightColX + 75, signTop + 14, { align: "center" });

  // Signature line
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.75);
  doc.line(rightColX, signTop + 65, rightColX + 150, signTop + 65);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(7, 54, 75);
  doc.text("Ma'had Ta'shil Ilmi", rightColX + 75, signTop + 78, { align: "center" });

  // 8. Footer Page Note
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("Portal Belajar Sahil  •  Dokumen Sah Hasil Evaluasi Peserta  •  Halaman 1 dari 1", pageWidth / 2, 815, { align: "center" });

  // Save PDF
  const safeName = (params.participantName || "Peserta").replace(/[^a-zA-Z0-9]/g, "_");
  const safeTitle = (params.daurohTitle || "Dauroh").replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30);
  doc.save(`Transkrip_Nilai_${safeName}_${safeTitle}.pdf`);
}
