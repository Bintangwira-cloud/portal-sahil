import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { AUTH_COOKIE_NAME, verifySessionToken } from '@/lib/server/jwt';
import { sliceBookByPages } from '@/lib/utils/book-extractor';
import { getMuqorrorById, isMuqorrorBookId } from '@/lib/muqorror-catalog';
import { getServerDb } from '@/lib/server/db';
import { doc, getDoc } from 'firebase/firestore';

export const maxDuration = 60; // Allow maximum serverless execution duration (60s)

export async function POST(req: NextRequest) {
  try {
    // 1. Authorization: Only Guru, Wali Kelas, and Admin can generate AI quizzes
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const sessionUser = token ? await verifySessionToken(token) : null;

    if (!sessionUser || (sessionUser.role !== "guru" && sessionUser.role !== "admin" && sessionUser.role !== "wali_kelas")) {
      return NextResponse.json({ error: 'Akses ditolak. Fitur AI hanya untuk Guru, Wali Kelas, dan Admin.' }, { status: 403 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ 
        error: 'GEMINI_API_KEY belum dikonfigurasi di Environment Variables server Vercel.' 
      }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const {
      text,
      bookId,
      subject,
      topic,
      startPage,
      endPage,
      numQuestions,
      quizType,
      language,
      batchIndex,
      totalBatches,
      mixCounts,
      existingQuestions,
    } = await req.json();

    let rawText = (typeof text === 'string' && text.trim()) ? text : '';
    let resolvedSubject = subject || 'Umum';

    // If bookId is provided, resolve built-in muqorror asset or fetch book content from Firestore
    if (bookId && typeof bookId === 'string') {
      if (isMuqorrorBookId(bookId)) {
        const asset = getMuqorrorById(bookId);
        if (!asset) {
          return NextResponse.json({ error: 'Kitab muqorror tidak ditemukan dalam katalog resmi.' }, { status: 404 });
        }
        try {
          const filePath = path.join(process.cwd(), 'public', 'muqorror', asset.fileName);
          rawText = fs.readFileSync(filePath, 'utf8');
          if (!subject) {
            resolvedSubject = asset.subject;
          }
        } catch (fsErr) {
          console.error('Gagal membaca file muqorror dari server:', fsErr);
          return NextResponse.json({ error: 'Berkas muqorror gagal dibaca di server.' }, { status: 500 });
        }
      } else {
        try {
          const db = getServerDb();
          const contentSnap = await getDoc(doc(db, "books_content", bookId));
          if (contentSnap.exists()) {
            const bData = contentSnap.data();
            if (bData.chunks && Array.isArray(bData.chunks) && bData.chunks.length > 0) {
              rawText = bData.chunks.join("");
            } else if (bData.content) {
              rawText = bData.content;
            }
          }
          if (!subject) {
            const metaSnap = await getDoc(doc(db, "books", bookId));
            if (metaSnap.exists()) {
              resolvedSubject = metaSnap.data().subject || "Materi Pelajaran Dauroh";
            }
          }
        } catch (dbErr) {
          console.warn("Gagal mengambil teks buku di server Firestore:", dbErr);
        }
      }
    }

    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return NextResponse.json({ error: 'Materi teks rujukan tidak ditemukan atau kosong' }, { status: 400 });
    }

    // Extract exact page range & topic from book text (handles any page markers, e.g. Halaman 70-76)
    const extraction = sliceBookByPages(rawText, startPage, endPage, topic);
    let materialText = extraction.text;
    // Cap at 120,000 chars to accommodate complete books & treatises (e.g. 35 pages matan/kitab)
    if (materialText.length > 120000) {
      materialText = materialText.slice(0, 120000);
    }

    // High performance model priority list (Fastest & high-throughput models first: Gemini 3.5 Flash Lite)
    const candidateModels = [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      "gemini-3.8-flash",
    ];

    const count = Math.min(Math.max(parseInt(numQuestions) || 10, 1), 50);

    const actualStart = extraction.startPageFound || startPage;
    const actualEnd = extraction.endPageFound || endPage;
    const pageInstruction = (actualStart && actualEnd) 
      ? `\nCakupan Halaman Rujukan: Halaman ${actualStart} sampai Halaman ${actualEnd}.\nPENTING DISTRIBUSI SOAL: Seluruh ${count} butir soal WAJIB disebar secara merata mencakup pembahasan dari Halaman ${actualStart} hingga Halaman ${actualEnd}. DILARANG hanya mengambil dari awal halaman saja; pastikan halaman tengah dan akhir juga diuji!`
      : '\nPENTING DISTRIBUSI SOAL: Butir-butir soal WAJIB disebarkan secara merata dari awal, pertengahan, hingga akhir teks rujukan. DILARANG menumpuk soal hanya di bab-bab awal!';
    const topicInstruction = topic && String(topic).trim()
      ? `\nTema / Bab Pembahasan Khusus: "${String(topic).trim()}".`
      : '';

    // Compute breakdown for 'mix' mode
    const mcCount =
      quizType === "mix"
        ? mixCounts?.mc !== undefined
          ? Math.max(0, Number(mixCounts.mc))
          : Math.max(1, Math.round(count * 0.5))
        : quizType === "mc"
        ? count
        : 0;
    const tfCount =
      quizType === "mix"
        ? mixCounts?.tf !== undefined
          ? Math.max(0, Number(mixCounts.tf))
          : Math.max(1, Math.round(count * 0.3))
        : quizType === "tf"
        ? count
        : 0;
    const shortCount =
      quizType === "mix"
        ? mixCounts?.short !== undefined
          ? Math.max(0, Number(mixCounts.short))
          : Math.max(1, count - mcCount - tfCount)
        : quizType === "short"
        ? count
        : 0;

    const typeLabel =
      quizType === 'mc'
        ? 'Pilihan Ganda 3 Opsi (A, B, C)'
        : quizType === 'tf'
        ? 'Benar/Salah (True/False)'
        : quizType === 'short'
        ? 'Jawaban Singkat / Uraian Singkat'
        : `Campuran / Mix (${mcCount} Soal Pilihan Ganda 3 Opsi A-B-C, ${tfCount} Soal Benar/Salah, dan ${shortCount} Soal Jawaban Singkat)`;

    const langInstruction = language === 'ar' ? 'Seluruh soal dan pilihan jawaban WAJIB ditulis dalam BAHASA ARAB.' : 'Seluruh soal dan pilihan jawaban ditulis dalam Bahasa Indonesia.';
    const batchContext = (batchIndex !== undefined && totalBatches !== undefined && totalBatches > 1) 
      ? `\nIni adalah paket pertanyaan ke-${batchIndex + 1} dari total ${totalBatches} paket. Pastikan membuat variasi soal yang berbeda dari materi rujukan yang disediakan.`
      : '';
    const antiDuplicationInstruction = (Array.isArray(existingQuestions) && existingQuestions.length > 0)
      ? `\n\nPENTING - PERLINDUNGAN ANTI-DUPLIKASI (DILARANG MENGULANG SOAL BERIKUT):\nBerikut adalah daftar pertanyaan yang SUDAH dibuat sebelumnya:\n${existingQuestions.slice(-25).map((q: string, i: number) => `${i + 1}. ${q}`).join('\n')}\nWAJIB: DILARANG membuat pertanyaan yang sama, mirip, atau menanyakan hal yang serupa dengan daftar di atas! Seluruh butir soal baru WAJIB menggali fakta, hikmah, atau konsep lain dari teks rujukan.`
      : '';

    const formatInstruction =
      quizType === 'mc'
        ? `[ { "type": "mc", "question": "teks pertanyaan?", "options": ["opsi A", "opsi B", "opsi C"], "answer": "A" } ]`
        : quizType === 'tf'
        ? `[ { "type": "tf", "question": "pernyataan benar atau salah", "answer": true } ]`
        : quizType === 'short'
        ? `[ { "type": "short", "question": "pertanyaan isian / jawaban singkat?", "answer": "pedoman jawaban singkat untuk pegangan ustadz" } ]`
        : `[
        { "type": "mc", "question": "teks pertanyaan pilihan ganda?", "options": ["opsi A", "opsi B", "opsi C"], "answer": "A" },
        { "type": "tf", "question": "pernyataan benar atau salah", "answer": true },
        { "type": "short", "question": "pertanyaan jawaban singkat?", "answer": "pedoman jawaban singkat untuk ustadz" }
      ]`;

    const prompt = `
      Anda adalah seorang pembuat soal ujian yang ahli dan teliti. 
      Berdasarkan teks materi rujukan berikut (Mata Pelajaran: ${resolvedSubject}):
      ${topicInstruction}
      ${pageInstruction}
      
      Tugas Anda: Buatkan persis ${quizType === 'mix' ? (mcCount + tfCount + shortCount) : count} butir soal ${typeLabel} yang bermutu tinggi, mendalam, dan tidak ambigu.
      ${langInstruction}
      ${batchContext}
      ${antiDuplicationInstruction}
      
      PENTING & WAJIB DIPATUHI:
      1. Seluruh butir soal dan pilihan jawaban WAJIB HANYA bersumber dari teks materi rujukan yang dilampirkan di bawah.
      2. ${topic && String(topic).trim() ? `Fokuskan soal secara khusus pada tema/bab "${String(topic).trim()}". DILARANG membuat soal dari tema lain yang tidak relevan.` : 'Fokuskan soal pada inti materi ilmiah, dalil syar\'i, kaidah, dan faidah yang tercantum dalam teks rujukan yang dilampirkan.'}
      3. DILARANG membuat pertanyaan di luar cakupan teks materi rujukan yang disediakan.
      4. DILARANG KERAS membuat soal tentang informasi teknis atau administratif acara kajian/dauroh (seperti: nama ustadz/pemateri/narasumber, hari/tanggal/waktu acara, tempat/lokasi/masjid, atau kontak panitia). Soal WAJIB MURNI menguji pemahaman ilmu, dalil syar'i, faidah, kaidah, dan konsep syar'i dari isi materi.
      5. DISTRIBUSI SOAL MERATA: WAJIB mengambil bahan soal secara tersebar merata dari SELURUH bagian teks materi rujukan (awal, pertengahan, dan akhir). DILARANG hanya membuat soal yang menumpuk di 1-2 bab atau halaman pertama!
      6. Untuk soal Pilihan Ganda ("type": "mc"), WAJIB hanya terdiri dari 3 pilihan jawaban ("options": ["opsi A", "opsi B", "opsi C"]) dan kunci "answer" HARUS berupa huruf kapital "A", "B", atau "C".
      7. Untuk soal Benar/Salah ("type": "tf"), kunci "answer" HARUS berupa boolean true atau false.
      8. Untuk soal Jawaban Singkat ("type": "short"), kunci "answer" berisi ringkasan jawaban singkat / kata kunci utama sebagai pedoman koreksi Ustadz.
      ${quizType === 'mix' ? `9. Susun secara berurutan: ${mcCount} butir soal "mc" (Pilihan Ganda 3 opsi A-B-C), diikuti ${tfCount} butir soal "tf" (Benar/Salah), dan ${shortCount} butir soal "short" (Jawaban Singkat).` : ''}
      9. Jangan menambahkan penjelasan tambahan atau teks pengantar/penutup apapun di luar array JSON.
      10. Jangan gunakan markdown block (\`\`\`json), cukup output JSON murni.

      Format output HARUS berupa JSON murni berbentuk ARRAY (tanpa dibungkus objek). Struktur setiap elemen array:
      ${formatInstruction}

      Teks materi rujukan:
      """
      ${materialText}
      """
    `;

    let responseText = "";
    let lastError: any = null;

    // Helper: generate with individual model timeout (12 seconds) and forced JSON schema response
    const generateWithTimeout = async (modelName: string): Promise<string> => {
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7,
        }
      });
      return Promise.race([
        model.generateContent(prompt).then(r => r.response.text()),
        new Promise<string>((_, reject) => 
          setTimeout(() => reject(new Error(`Timeout model ${modelName} melebihi 12 detik`)), 12000)
        )
      ]);
    };

    for (const modelName of candidateModels) {
      try {
        responseText = await generateWithTimeout(modelName);
        if (responseText && responseText.trim().length > 0) {
          break;
        }
      } catch (err: any) {
        console.warn(`Model ${modelName} failed or timed out:`, err.message);
        lastError = err;
      }
    }

    if (!responseText) {
      throw new Error(lastError?.message || "Semua model AI sedang sibuk. Silakan coba sesaat lagi.");
    }
    
    // Clean up potential markdown formatting or surrounding text
    let cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const jsonStart = cleanedText.indexOf('[');
    const jsonEnd = cleanedText.lastIndexOf(']');
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      cleanedText = cleanedText.substring(jsonStart, jsonEnd + 1);
    }

    try {
      let parsed = JSON.parse(cleanedText);
      let questionsArr = Array.isArray(parsed) ? parsed : (parsed.questions || []);

      // Normalize every generated question so MC strictly has 3 options (A, B, C)
      questionsArr = questionsArr.map((q: any) => {
        const qType = String(q.type || (quizType === 'mix' ? 'mc' : quizType)).toLowerCase();
        if (qType === 'short' || qType === 'isian') {
          return {
            type: 'short',
            question: String(q.question || q.text || '').trim(),
            answer: String(q.answer ?? q.correctAnswer ?? '').trim(),
          };
        }
        if (qType === 'tf' || qType === 'bs') {
          const rawAns = String(q.answer ?? '').trim().toLowerCase();
          const isTrueVal =
            typeof q.answer === 'boolean'
              ? q.answer
              : rawAns === 'true' ||
                rawAns === 'benar' ||
                rawAns === 'صحيح' ||
                rawAns === 'صح' ||
                rawAns === '1';
          return {
            type: 'tf',
            question: String(q.question || q.text || '').trim(),
            answer: isTrueVal,
          };
        }
        // Default: MC with 3 options (A, B, C)
        let opts = Array.isArray(q.options) ? q.options.slice(0, 3) : ["Pilihan A", "Pilihan B", "Pilihan C"];
        while (opts.length < 3) {
          opts.push(`Pilihan ${String.fromCharCode(65 + opts.length)}`);
        }
        let rawAns = String(q.answer || 'A').trim().toUpperCase();
        let ansLetter = 'A';
        if (rawAns === 'A' || rawAns === 'أ' || rawAns === 'ا' || rawAns === '1' || rawAns === '١') {
          ansLetter = 'A';
        } else if (rawAns === 'B' || rawAns === 'ب' || rawAns === '2' || rawAns === '٢') {
          ansLetter = 'B';
        } else if (rawAns === 'C' || rawAns === 'ج' || rawAns === '3' || rawAns === '٣') {
          ansLetter = 'C';
        } else if (['A', 'B', 'C'].includes(rawAns)) {
          ansLetter = rawAns;
        } else {
          ansLetter = 'C';
        }
        return {
          type: 'mc',
          question: String(q.question || q.text || '').trim(),
          options: opts,
          answer: ansLetter,
        };
      });

      return NextResponse.json({ questions: questionsArr });
    } catch (parseError) {
      console.error("Failed to parse JSON from Gemini:", cleanedText);
      return NextResponse.json({ error: 'Gagal memformat struktur soal dari AI. Silakan coba kembali.' }, { status: 500 });
    }

  } catch (error: any) {
    console.error("API Generate Error:", error);
    return NextResponse.json({ error: error.message || 'Terjadi kesalahan pada server AI' }, { status: 500 });
  }
}
