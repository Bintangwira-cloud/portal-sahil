import { ClassDefinition, SchoolCategory } from "@/types";

export const MATA_PELAJARAN_SD = [
  "Dzikir Pagi Petang & Tahfidz",
  "Dzikir dan Tahfidz",
  "Sholat Dhuha & Pembiasaan",
  "Sholat Dhuha",
  "Tahsin & Tilawah (Metode Asy-Syafi'i)",
  "Tahsin",
  "Tahsin dilanjutkan pulang",
  "Aqidah Akhlak",
  "Fiqh Ibadah Dasar",
  "Fiqh",
  "Hadits Pilihan",
  "Hadits",
  "Adab & Doa Harian",
  "Bahasa Arab SD",
  "Bahasa Arab",
  "Bahasa Indonesia",
  "Matematika",
  "IPAS (Ilmu Pengetahuan Alam & Sosial)",
  "Pendidikan Pancasila",
  "Pancasila",
  "Bahasa Inggris",
  "Bahasa Jawa",
  "PJOK (Pendidikan Jasmani & Kesehatan)",
  "PJOK",
  "Seni Rupa & Prakarya",
  "Seni",
  "Do'a, Sholat Dzuhur dan Kepulangan",
  "Do'a, Sholat Dzuhur dan Pulang",
  "Istirahat",
  "Lainnya"
];

export const MATA_PELAJARAN_SMA = [
  "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
  "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
  "Aqidah 03 / Syarah Kitab Tauhid",
  "Aqidah 04 / Kasyfu Syubhat",
  "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
  "Akhlaq-Adab / Al-Baraq Syarh Mandhumah Akhlaq",
  "Adab / Ta'dzimul Ilmi",
  "Al-Istima' Wa Tafrigh",
  "Balaghah / Syarh Durus Balaghah",
  "Fiqh 01 (Syarh Manhajus Salikin)",
  "Fiqh 02 (Syarh Manhajus Salikin)",
  "Fiqh 03 (Syarh Manhajus Salikin)",
  "Fiqh 04 (Syarh Manhajus Salikin)",
  "Fiqh Dakwah / Risalah Fi Dakwah Ilallah",
  "Fiqh Khilaf / Al-Khilaf Bainal Ulama: Asbabuhu wa Mauqifuna Minhu",
  "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
  "Hadits 02 / Musthalah Hadits",
  "Hiwar/Ta'bir",
  "Khat - Imla'",
  "Muhadharah",
  "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
  "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
  "Pengantar Nahwu - Nahwu Dasar",
  "Nahwu - Nahwu Lanjutan / Mutammimah Jurumiyah",
  "Sharaf - Pengantar Ilmu Sharaf / Mukhtashar Ilm Sharfi",
  "Sharaf - Tashrif / Mukhtashar Ilm Sharfi",
  "Sirah / Khulashah Nur Al-Yaqin",
  "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
  "Tafsir 02 / Ushul Fi Tafsir",
  "Tahfidz Al-Qur'an",
  "Tahfiz Matan / Ushul Tsalatsah, Al-Qawaid Al-Arba', Kitab Tauhid, Al-Aqidah Al-Wasithiyah, Mandhumah Ahsanul Akhlak, Matan Al-Ajuramiyah",
  "Tathbiq Qira'ah Kutub",
  "Ushul Fiqh / Al-Ushul Min Ilmil Ushul",
  "Al-Qawaid Al-Fiqhiyah / Syarah Mandhumah Al-Qawaid Al-Fiqhiyah",
  "Bahasa Indonesia",
  "Matematika",
  "Bahasa Inggris",
  "Pendidikan Pancasila",
  "Sejarah Indonesia",
  "Informatika",
  "Fisika",
  "Kimia",
  "Biologi",
  "Ekonomi, Geografi dan Sosiologi",
  "Pendidikan Kewirausahaan",
  "Seni Budaya/Prakarya",
  "Pendidikan Agama dan Budi Pekerti",
  "Olahraga",
  "Lainnya"
];

export const MATA_PELAJARAN_MTI = [
  "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
  "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
  "Aqidah 03 / Syarah Kitab Tauhid",
  "Aqidah 04 / Kasyfu Syubhat",
  "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
  "Akhlaq-Adab / Al-Baraq Syarh Mandhumah Akhlaq",
  "Adab / Ta'dzimul Ilmi",
  "Al-Istima' Wa Tafrigh",
  "Balaghah / Syarh Durus Balaghah",
  "Fiqh 01 (Syarh Manhajus Salikin)",
  "Fiqh 02 (Syarh Manhajus Salikin)",
  "Fiqh 03 (Syarh Manhajus Salikin)",
  "Fiqh 04 (Syarh Manhajus Salikin)",
  "Fiqh Dakwah / Risalah Fi Dakwah Ilallah",
  "Fiqh Khilaf / Al-Khilaf Bainal Ulama: Asbabuhu wa Mauqifuna Minhu",
  "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
  "Hadits 02 / Musthalah Hadits",
  "Hiwar/Ta'bir",
  "Khat - Imla'",
  "Muhadharah",
  "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
  "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
  "Pengantar Nahwu - Nahwu Dasar",
  "Nahwu - Nahwu Lanjutan / Mutammimah Jurumiyah",
  "Sharaf - Pengantar Ilmu Sharaf / Mukhtashar Ilm Sharfi",
  "Sharaf - Tashrif / Mukhtashar Ilm Sharfi",
  "Sirah / Khulashah Nur Al-Yaqin",
  "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
  "Tafsir 02 / Ushul Fi Tafsir",
  "Tahfidz Al-Qur'an",
  "Tahfiz Matan / Ushul Tsalatsah, Al-Qawaid Al-Arba', Kitab Tauhid, Al-Aqidah Al-Wasithiyah, Mandhumah Ahsanul Akhlak, Matan Al-Ajuramiyah",
  "Tathbiq Qira'ah Kutub",
  "Ushul Fiqh / Al-Ushul Min Ilmil Ushul",
  "Al-Qawaid Al-Fiqhiyah / Syarah Mandhumah Al-Qawaid Al-Fiqhiyah",
  "Lainnya"
];

export const MATA_PELAJARAN_DAUROH = [
  "Materi Pelajaran Dauroh",
  "Dauroh / Kajian Tematik (Bebas Jadwal)",
  "Dauroh Ilmiah",
  "Kajian Tematik Umum",
  "Dauroh Kitab / Modul Khusus"
];

export const MATA_PELAJARAN_TAHSINA = [
  "Tahsin Al-Qur'an",
  "Tajwid Dasar",
  "Talaqqi & Makharijul Huruf",
  "Lainnya"
];

export const MATA_PELAJARAN = [
  ...Array.from(new Set([...MATA_PELAJARAN_MTI, ...MATA_PELAJARAN_SMA, ...MATA_PELAJARAN_SD, ...MATA_PELAJARAN_TAHSINA]))
];

export const MATA_PELAJARAN_BANK = [
  ...MATA_PELAJARAN_DAUROH,
  ...MATA_PELAJARAN
];

export const isDaurohSubject = (subject?: string): boolean => {
  if (!subject) return false;
  const s = subject.toLowerCase();
  return (
    s.includes("dauroh") ||
    s.includes("kajian tematik") ||
    s.includes("kajian umum") ||
    s.includes("bebas jadwal")
  );
};

export const getSubjectListForCategory = (category: string): string[] => {
  if (category === "SD") return MATA_PELAJARAN_SD;
  if (category === "MTI" || category === "Marwah") return MATA_PELAJARAN_MTI;
  if (category === "SMA") return MATA_PELAJARAN_SMA;
  if (category === "Tahsina") return MATA_PELAJARAN_TAHSINA;
  if (category === "Dauroh" || category === "Umum") return MATA_PELAJARAN_DAUROH;
  return MATA_PELAJARAN;
};

export const KATEGORI_SEKOLAH: SchoolCategory[] = ["SMA", "MTI", "Marwah", "SD", "TK", "Tahsina", "Lainnya"];

export interface SubjectCurriculumInfo {
  subject: string;
  defaultBookTitle: string;
  category: ("SMA" | "MTI" | "Marwah" | "SD" | "TK")[];
  defaultPrice?: number;
}

export const CURRICULUM_SUBJECT_BOOK_MAPPINGS: SubjectCurriculumInfo[] = [
  // Diniyyah / Ma'had (MTI, Marwah, SMA)
  { subject: "Aqidah 01", defaultBookTitle: "Syarah Al-Ushul Al-Tsalatsah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 65000 },
  { subject: "Aqidah 02", defaultBookTitle: "Syarah Al-Qawaid Al-Arba'", category: ["SMA", "MTI", "Marwah"], defaultPrice: 45000 },
  { subject: "Aqidah 03", defaultBookTitle: "Syarah Kitab At-Tauhid", category: ["SMA", "MTI", "Marwah"], defaultPrice: 75000 },
  { subject: "Aqidah 04", defaultBookTitle: "Kasyfu Asy-Syubuhat", category: ["SMA", "MTI", "Marwah"], defaultPrice: 50000 },
  { subject: "Aqidah 05", defaultBookTitle: "Syarah Al-Aqidah Al-Wasithiyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 85000 },
  { subject: "Akhlaq-Adab", defaultBookTitle: "Al-Baraq Syarh Mandhumah Akhlaq", category: ["SMA", "MTI", "Marwah"], defaultPrice: 55000 },
  { subject: "Adab", defaultBookTitle: "Ta'dzimul Ilmi", category: ["SMA", "MTI", "Marwah"], defaultPrice: 40000 },
  { subject: "Fiqh 01", defaultBookTitle: "Syarh Manhajus Salikin (Jilid 1)", category: ["SMA", "MTI", "Marwah"], defaultPrice: 70000 },
  { subject: "Fiqh 02", defaultBookTitle: "Syarh Manhajus Salikin (Jilid 2)", category: ["SMA", "MTI", "Marwah"], defaultPrice: 70000 },
  { subject: "Fiqh 03", defaultBookTitle: "Syarh Manhajus Salikin (Jilid 3)", category: ["SMA", "MTI", "Marwah"], defaultPrice: 70000 },
  { subject: "Fiqh 04", defaultBookTitle: "Syarh Manhajus Salikin (Jilid 4)", category: ["SMA", "MTI", "Marwah"], defaultPrice: 70000 },
  { subject: "Fiqh Dakwah", defaultBookTitle: "Risalah Fi Dakwah Ilallah", category: ["MTI", "Marwah"], defaultPrice: 45000 },
  { subject: "Fiqh Khilaf", defaultBookTitle: "Al-Khilaf Bainal Ulama: Asbabuhu wa Mauqifuna Minhu", category: ["MTI", "Marwah"], defaultPrice: 50000 },
  { subject: "Hadits 01", defaultBookTitle: "Syarh Al-Arba'in An-Nawawiyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 60000 },
  { subject: "Hadits 02", defaultBookTitle: "Taisir Musthalah Hadits", category: ["SMA", "MTI", "Marwah"], defaultPrice: 65000 },
  { subject: "Nahwu 01 (Dasar)", defaultBookTitle: "Al-Mukhtashar / Muqaddimah Al-Ajurumiyyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 55000 },
  { subject: "Nahwu 02 (Lanjutan)", defaultBookTitle: "Mutammimah Al-Ajurumiyyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 75000 },
  { subject: "Sharaf", defaultBookTitle: "Mukhtashar Ilm Ash-Sharfi & Tashrif", category: ["SMA", "MTI", "Marwah"], defaultPrice: 55000 },
  { subject: "Sirah Nabawiyah", defaultBookTitle: "Khulashah Nur Al-Yaqin", category: ["SMA", "MTI", "Marwah"], defaultPrice: 60000 },
  { subject: "Tafsir 01", defaultBookTitle: "Tafsir Al-Fatihah wa Qishar Mufashal", category: ["SMA", "MTI", "Marwah"], defaultPrice: 65000 },
  { subject: "Ushul Fiqh", defaultBookTitle: "Al-Ushul Min Ilmil Ushul", category: ["SMA", "MTI", "Marwah"], defaultPrice: 60000 },
  { subject: "Al-Qawaid Al-Fiqhiyah", defaultBookTitle: "Syarah Mandhumah Al-Qawaid Al-Fiqhiyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 55000 },
  { subject: "Balaghah", defaultBookTitle: "Syarh Durus Al-Balaghah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 65000 },
  { subject: "Al-Istima' Wa Tafrigh", defaultBookTitle: "Al-Istima' Wa At-Tafrigh Al-Lughawi", category: ["SMA", "MTI", "Marwah"], defaultPrice: 50000 },
  { subject: "Tathbiq Qira'ah Kutub", defaultBookTitle: "Tathbiq Qira'ah Kutub Ilmiyyah", category: ["SMA", "MTI", "Marwah"], defaultPrice: 50000 },
  { subject: "Khat - Imla'", defaultBookTitle: "Buku Panduan Khat & Imla'", category: ["SMA", "MTI", "Marwah"], defaultPrice: 40000 },
  { subject: "Hiwar/Ta'bir", defaultBookTitle: "Durus Al-Lughah Al-Arabiyyah", category: ["SMA", "MTI", "Marwah", "SD"], defaultPrice: 70000 },
  { subject: "Tahfidz Al-Qur'an", defaultBookTitle: "Mushaf Al-Qur'an & Buku Mutaba'ah", category: ["SMA", "MTI", "Marwah", "SD"], defaultPrice: 95000 },
  { subject: "Tahfidz Matan Ilmiah", defaultBookTitle: "Kitab Kumpulan Matan Thullabul Ilmi", category: ["SMA", "MTI", "Marwah"], defaultPrice: 65000 },

  // SD (Sahabat Ilmu Islamic Primary School)
  { subject: "Dzikir Pagi Petang & Tahfidz", defaultBookTitle: "Buku Dzikir Pagi Petang & Mutaba'ah Tahfidz", category: ["SD"], defaultPrice: 35000 },
  { subject: "Sholat Dhuha & Pembiasaan", defaultBookTitle: "Buku Panduan Sholat Dhuha & Adab", category: ["SD"], defaultPrice: 25000 },
  { subject: "Tahsin & Tilawah (Metode Asy-Syafi'i)", defaultBookTitle: "Buku Metode Asy-Syafi'i / Tahsin Tilawah SD", category: ["SD"], defaultPrice: 40000 },
  { subject: "Aqidah Akhlak", defaultBookTitle: "Buku Teks Aqidah Akhlak SD", category: ["SD"], defaultPrice: 55000 },
  { subject: "Fiqh Ibadah Dasar", defaultBookTitle: "Buku Fiqh Ibadah Dasar SD", category: ["SD"], defaultPrice: 55000 },
  { subject: "Hadits Pilihan", defaultBookTitle: "Buku Kumpulan Hadits Pilihan Anak Muslim", category: ["SD"], defaultPrice: 40000 },
  { subject: "Adab & Doa Harian", defaultBookTitle: "Buku Adab & Kumpulan Doa Harian", category: ["SD"], defaultPrice: 30000 },
  { subject: "Bahasa Arab SD", defaultBookTitle: "Buku Bahasa Arab Sahabat Ilmu SD", category: ["SD"], defaultPrice: 55000 },
  { subject: "Bahasa Jawa", defaultBookTitle: "Buku Sinau Basa Jawa SD", category: ["SD"], defaultPrice: 45000 },
  { subject: "PJOK (Pendidikan Jasmani & Kesehatan)", defaultBookTitle: "Buku Pendidikan Jasmani, Olahraga, Dan Kesehatan (PJOK) SD", category: ["SD"], defaultPrice: 50000 },
  { subject: "Seni Rupa & Prakarya", defaultBookTitle: "Buku Seni Rupa & Prakarya SD", category: ["SD"], defaultPrice: 45000 },
  { subject: "Pendidikan Pancasila", defaultBookTitle: "Buku Pendidikan Pancasila SD", category: ["SD"], defaultPrice: 50000 },
  { subject: "IPAS (Ilmu Pengetahuan Alam & Sosial)", defaultBookTitle: "Buku Teks IPAS Terpadu SD", category: ["SD"], defaultPrice: 75000 },
  { subject: "Do'a, Sholat Dzuhur dan Kepulangan", defaultBookTitle: "Buku Do'a & Adab Harian", category: ["SD"], defaultPrice: 25000 },

  // Pelajaran Umum (SMA)
  { subject: "Bahasa Indonesia", defaultBookTitle: "Buku Teks Bahasa Indonesia (Kurikulum Merdeka)", category: ["SMA", "SD"], defaultPrice: 85000 },
  { subject: "Matematika", defaultBookTitle: "Buku Matematika", category: ["SMA", "SD"], defaultPrice: 85000 },
  { subject: "Bahasa Inggris", defaultBookTitle: "English for Primary & Secondary School", category: ["SMA", "SD"], defaultPrice: 85000 },
  { subject: "Pendidikan Pancasila", defaultBookTitle: "Buku Pendidikan Pancasila SMA", category: ["SMA"], defaultPrice: 75000 },
  { subject: "Sejarah Indonesia", defaultBookTitle: "Buku Sejarah Indonesia SMA", category: ["SMA"], defaultPrice: 80000 },
  { subject: "Informatika", defaultBookTitle: "Buku Informatika & Komputer SMA", category: ["SMA"], defaultPrice: 85000 },
  { subject: "Seni Budaya/Prakarya", defaultBookTitle: "Modul Seni Budaya & Prakarya", category: ["SMA"], defaultPrice: 65000 },
  { subject: "Olahraga", defaultBookTitle: "Buku Panduan PJOK & Kebugaran", category: ["SMA"], defaultPrice: 60000 },
  { subject: "Fisika", defaultBookTitle: "Buku Fisika SMA", category: ["SMA"], defaultPrice: 90000 },
  { subject: "Kimia", defaultBookTitle: "Buku Kimia SMA", category: ["SMA"], defaultPrice: 90000 },
  { subject: "Biologi", defaultBookTitle: "Buku Biologi SMA", category: ["SMA"], defaultPrice: 90000 },
  { subject: "Ekonomi, Geografi dan Sosiologi", defaultBookTitle: "Buku Rumpun IPS Terpadu", category: ["SMA"], defaultPrice: 85000 },
  { subject: "Pendidikan Kewirausahaan", defaultBookTitle: "Modul Prakarya & Kewirausahaan (PKWU)", category: ["SMA"], defaultPrice: 65000 }
];

export const getSubjectsForCategory = (category: string): SubjectCurriculumInfo[] => {
  return CURRICULUM_SUBJECT_BOOK_MAPPINGS.filter(m => m.category.includes(category as any));
};

/**
 * Standardized taxonomy of school classes
 */
export const STANDARDIZED_CLASSES: ClassDefinition[] = [
  // SMA
  { id: "SMA-1", name: "SMA Kelas 1", category: "SMA", level: 1 },
  { id: "SMA-2", name: "SMA Kelas 2", category: "SMA", level: 2 },
  { id: "SMA-3", name: "SMA Kelas 3", category: "SMA", level: 3 },
  // MTI
  { id: "MTI-1", name: "MTI - Angkatan 1", category: "MTI", level: 1 },
  { id: "MTI-2", name: "MTI - Angkatan 2", category: "MTI", level: 2 },
  { id: "MTI-3", name: "MTI - Angkatan 3", category: "MTI", level: 3 },
  { id: "MTI-4", name: "MTI - Angkatan 4", category: "MTI", level: 4 },
  { id: "MTI-5", name: "MTI - Angkatan 5", category: "MTI", level: 5 },
  { id: "MTI-6", name: "MTI - Angkatan 6", category: "MTI", level: 6 },
  // Marwah
  { id: "MARWAH-1", name: "Marwah - Angkatan 1", category: "Marwah", level: 1 },
  { id: "MARWAH-2", name: "Marwah - Angkatan 2", category: "Marwah", level: 2 },
  { id: "MARWAH-3", name: "Marwah - Angkatan 3", category: "Marwah", level: 3 },
  { id: "MARWAH-4", name: "Marwah - Angkatan 4", category: "Marwah", level: 4 },
  { id: "MARWAH-5", name: "Marwah - Angkatan 5", category: "Marwah", level: 5 },
  { id: "MARWAH-6", name: "Marwah - Angkatan 6", category: "Marwah", level: 6 },
  // SD
  { id: "SD-1", name: "SD Kelas 1", category: "SD", level: 1 },
  { id: "SD-2", name: "SD Kelas 2", category: "SD", level: 2 },
  { id: "SD-3", name: "SD Kelas 3", category: "SD", level: 3 },
  { id: "SD-4", name: "SD Kelas 4", category: "SD", level: 4 },
  { id: "SD-5", name: "SD Kelas 5", category: "SD", level: 5 },
  { id: "SD-6", name: "SD Kelas 6", category: "SD", level: 6 },
  // TK
  { id: "TK-A1", name: "TK A1", category: "TK", level: 1 },
  { id: "TK-A2", name: "TK A2", category: "TK", level: 1 },
  { id: "TK-A", name: "TK A", category: "TK", level: 1 },
  { id: "TK-B", name: "TK B", category: "TK", level: 2 },
  // Tahsina
  { id: "TAHSINA-A", name: "Tahsina - Pra I'dad A", category: "Tahsina", level: 1 },
  { id: "TAHSINA-B", name: "Tahsina - Pra I'dad B", category: "Tahsina", level: 2 },
];

export const KELAS_SMA = ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3", "Alumni", "Lainnya"];
export const KELAS_MTI = ["MTI - Angkatan 1", "MTI - Angkatan 2", "MTI - Angkatan 3", "MTI - Angkatan 4", "MTI - Angkatan 5", "MTI - Angkatan 6", "Alumni", "Lainnya"];
export const KELAS_MARWAH = ["Marwah - Angkatan 1", "Marwah - Angkatan 2", "Marwah - Angkatan 3", "Marwah - Angkatan 4", "Marwah - Angkatan 5", "Marwah - Angkatan 6", "Alumni Marwah", "Lainnya"];
export const KELAS_SD = ["SD Kelas 1", "SD Kelas 2", "SD Kelas 3", "SD Kelas 4", "SD Kelas 5", "SD Kelas 6", "Lainnya"];
export const KELAS_TK = ["TK A1", "TK A2", "TK A", "TK B", "Lainnya"];
export const KELAS_TAHSINA = ["Tahsina - Pra I'dad A", "Tahsina - Pra I'dad B", "Lainnya"];

export const resolveBookCategory = (brand?: string, allocationValue?: string): "SMA" | "MTI" | "Marwah" | "SD" | "TK" => {
  if (brand === "SMA" || brand === "MTI" || brand === "Marwah" || brand === "SD" || brand === "TK") {
    return brand;
  }
  if (allocationValue) {
    const lower = allocationValue.toLowerCase();
    if (lower.includes("mti")) return "MTI";
    if (lower.includes("marwah")) return "Marwah";
    if (lower.includes("sma") || lower.includes("kelas")) return "SMA";
    if (lower.includes("sd")) return "SD";
    if (lower.includes("tk")) return "TK";
  }
  if (brand) {
    const bLower = brand.toLowerCase();
    if (bLower.includes("mti")) return "MTI";
    if (bLower.includes("marwah")) return "Marwah";
    if (bLower.includes("sd")) return "SD";
    if (bLower.includes("tk")) return "TK";
  }
  return "SMA";
};

export const getClassesForCategory = (category: string): string[] => {
  if (category === "SMA") return KELAS_SMA;
  if (category === "MTI") return KELAS_MTI;
  if (category === "Marwah") return KELAS_MARWAH;
  if (category === "SD") return KELAS_SD;
  if (category === "TK") return KELAS_TK;
  if (category === "Tahsina") return KELAS_TAHSINA;
  return KELAS_SMA;
};

export const KELAS_ANGKATAN = [
  ...KELAS_SMA.filter(k => !["Alumni", "Lainnya"].includes(k)),
  ...KELAS_MTI.filter(k => !["Alumni", "Lainnya"].includes(k)),
  ...KELAS_MARWAH.filter(k => !["Alumni Marwah", "Lainnya"].includes(k)),
  ...KELAS_SD.filter(k => k !== "Lainnya"),
  ...KELAS_TK.filter(k => k !== "Lainnya"),
  ...KELAS_TAHSINA.filter(k => k !== "Lainnya"),
  "Alumni",
  "Lainnya"
];

export const HARI: string[] = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

/**
 * Normalizes any legacy or inconsistent class name to its canonical taxonomy name
 */
export function normalizeClassName(rawClassName: string, category?: string): string {
  if (!rawClassName) return "Umum";
  const name = rawClassName.trim();
  const lower = name.toLowerCase();
  const cat = (category || "").toUpperCase();

  // 1. Explicit prefix checks in raw class name
  if (lower.includes("marwah")) {
    const match = lower.match(/(?:angkatan|marwah)[^\d]*(\d+)/) || lower.match(/(\d+)/);
    if (match) return `Marwah - Angkatan ${match[1]}`;
    return "Marwah - Angkatan 1";
  }

  if (lower.includes("mti")) {
    const match = lower.match(/(?:angkatan|mti)[^\d]*(\d+)/) || lower.match(/(\d+)/);
    if (match) return `MTI - Angkatan ${match[1]}`;
    return "MTI - Angkatan 1";
  }

  if (lower.includes("sma")) {
    const match = lower.match(/(?:kelas|sma)[^\d]*(\d+)/) || lower.match(/(\d+)/);
    if (match) return `SMA Kelas ${match[1]}`;
    return "SMA Kelas 1";
  }

  if (lower.includes("sd")) {
    const match = lower.match(/(?:kelas|sd)[^\d]*(\d+)/) || lower.match(/(\d+)/);
    if (match) return `SD Kelas ${match[1]}`;
    return "SD Kelas 1";
  }

  if (lower.includes("tahsina") || lower.includes("pra i'dad") || lower.includes("pra idad")) {
    if (lower.includes("b")) return "Tahsina - Pra I'dad B";
    return "Tahsina - Pra I'dad A";
  }

  if (lower.includes("tk")) {
    if (lower.includes("b")) return "TK B";
    if (lower.includes("a2") || lower.includes("a 2") || lower.includes("a-2")) return "TK A2";
    if (lower.includes("a1") || lower.includes("a 1") || lower.includes("a-1")) return "TK A1";
    return "TK A";
  }

  // 2. Disambiguate using category parameter if name is ambiguous (e.g. "Angkatan 1", "Kelas 1", "1")
  if (cat === "MARWAH") {
    const match = lower.match(/(\d+)/);
    if (match) return `Marwah - Angkatan ${match[1]}`;
    return "Marwah - Angkatan 1";
  }

  if (cat === "MTI" || lower.startsWith("angkatan")) {
    const match = lower.match(/(\d+)/);
    if (match) return `MTI - Angkatan ${match[1]}`;
    return "MTI - Angkatan 1";
  }

  if (cat === "SD") {
    const match = lower.match(/(\d+)/);
    if (match) return `SD Kelas ${match[1]}`;
    return "SD Kelas 1";
  }

  if (cat === "TAHSINA") {
    if (lower.includes("b")) return "Tahsina - Pra I'dad B";
    return "Tahsina - Pra I'dad A";
  }

  if (cat === "TK") {
    if (lower.includes("b")) return "TK B";
    if (lower.includes("a2") || lower.includes("a 2") || lower.includes("a-2")) return "TK A2";
    if (lower.includes("a1") || lower.includes("a 1") || lower.includes("a-1")) return "TK A1";
    return "TK A";
  }

  // Fallback for SMA (e.g. "Kelas 1", "Kelas 2", "Kelas 3", "1", "2", "3")
  const numMatch = lower.match(/(\d+)/);
  if (numMatch) {
    return `SMA Kelas ${numMatch[1]}`;
  }

  return name;
}

export function getCategoryFromClassName(className: string): "SMA" | "MTI" | "Marwah" | "SD" | "TK" | "Tahsina" | "Umum" {
  if (!className) return "Umum";
  const lower = className.toLowerCase();
  if (lower.includes("tahsina") || lower.includes("pra i'dad") || lower.includes("pra idad")) return "Tahsina";
  if (lower.includes("marwah")) return "Marwah";
  if (lower.includes("mti")) return "MTI";
  if (lower.includes("sma")) return "SMA";
  if (lower.includes("sd")) return "SD";
  if (lower.includes("tk")) return "TK";
  if (lower.startsWith("angkatan")) return "MTI";
  if (lower.startsWith("kelas")) return "SMA";
  return "Umum";
}

/**
 * Standardized list of Asatidzah & Teachers in Sahil (SD, SMA, MTI, Marwah)
 */
export const DAFTAR_ASATIDZAH_STANDAR = [
  // Pengajar SD Sahabat Ilmu
  "Ustadzah Maryam Dzubyan, S.E",
  "Ustadz Mohammed Shamim Hanif, Lc",
  "Ustadz Muhammad Nur Udin",
  "Ustadzah Nisa Taqina, S.Pd",
  "Ustadz Drs. Sujarwoto",
  "Ustadzah Ayunda Risma Rayisyafitri, S.Or",
  "Ustadzah Farida Nur Azizah",
  "Ustadzah Izzul Islami",
  "Ustadz Faiz",

  // Pengajar TK Sahabat Ilmu
  "Ustadzah Catur Krissetiyana, S.Pd.",
  "Ustadzah Shofuro Arrosyidah, S.Psi.",
  "Ustadzah Nailun Nada, S.Pd",
  "Ustadzah Novitasari",
  "Ustadzah Salma",

  // Pengajar SMA, MTI & Marwah
  "Ust. Uwais Dzubyan, Lc",
  "Ust. Bintang Wira Dharma, B.A",
  "Ust. Ryan Abu Ahnaf, S.Pd",
  "Ust. Dzulfikar Abu Ibrahim, S.T",
  "Ust. Abdullah",
  "Ust. Hasyim",
  "Ust. Arifin",
  "Coach Fajar",
  "Coach Bayu",
  "Coach Mohhamad",
  "Coach Rifan",
];

/**
 * Standardize Teacher/Ustadz Names across all schedules, logs, and assessments
 */
export function normalizeTeacherName(rawName: string): string {
  if (!rawName) return "-";
  const name = rawName.trim();
  if (
    name === "" ||
    name === "-" ||
    name.toLowerCase() === "kosong" ||
    name.toLowerCase() === "null" ||
    name.toLowerCase() === "undefined"
  ) {
    return "-";
  }

  // MULTI-TEACHER SUPPORT: Split by '/' to normalize each teacher separately
  if (name.includes("/")) {
    const parts = name
      .split("/")
      .map((p) => normalizeTeacherName(p.trim()))
      .filter((p) => p !== "-" && p !== "");
    if (parts.length > 0) {
      return Array.from(new Set(parts)).join(" / ");
    }
    return "-";
  }

  const lower = name.toLowerCase();

  // 1. Uwais Dzubyan (MTI - Pengampu Fiqh & Qawaid)
  if (lower.includes("uwais")) {
    return "Ust. Uwais Dzubyan, Lc";
  }

  // 2. Maryam Dzubyan (SD - Wali Kelas SD 1 & Pengampu Mapel SD)
  if (lower.includes("maryam") || lower === "um") {
    return "Ustadzah Maryam Dzubyan, S.E";
  }

  // Gendered Dzubyan surname disambiguation
  if (lower.includes("dzubyan")) {
    if (lower.includes("zah") || lower.includes("ibu") || lower.includes("bu")) {
      return "Ustadzah Maryam Dzubyan, S.E";
    }
    return "Ust. Uwais Dzubyan, Lc";
  }

  // 2. Shamim Hanif (US)
  if (lower.includes("shamim") || lower.includes("hanif") || lower === "us") {
    return "Ustadz Mohammed Shamim Hanif, Lc";
  }

  // 3. Nur Udin (UU)
  if (lower.includes("nur udin") || lower.includes("nurudin") || lower.includes("nur uddin") || lower === "uu") {
    return "Ustadz Muhammad Nur Udin";
  }

  // 4. Nisa Taqina (UN)
  if (lower.includes("nisa") || lower.includes("taqina") || lower === "un") {
    return "Ustadzah Nisa Taqina, S.Pd";
  }

  // 5. Sujarwoto (UJ)
  if (lower.includes("sujarwoto") || lower === "uj") {
    return "Ustadz Drs. Sujarwoto";
  }

  // 6. Ayunda Risma (UA)
  if (lower.includes("ayunda") || lower.includes("risma") || lower.includes("rayisyafitri") || lower === "ua") {
    return "Ustadzah Ayunda Risma Rayisyafitri, S.Or";
  }

  // 7. Farida Nur Azizah (UD)
  if (lower.includes("farida") || lower.includes("azizah") || lower === "ud") {
    return "Ustadzah Farida Nur Azizah";
  }

  // 8. Izzul Islami (UI)
  if (lower.includes("izzul") || lower.includes("islami") || lower === "ui") {
    return "Ustadzah Izzul Islami";
  }

  // 8a. Catur Krissetiyana (Kepsek TK)
  if (lower.includes("catur") || lower.includes("krissetiyana")) {
    return "Ustadzah Catur Krissetiyana, S.Pd.";
  }

  // 8b. Shofuro Arrosyidah (TK)
  if (lower.includes("shofuro") || lower.includes("arrosyidah")) {
    return "Ustadzah Shofuro Arrosyidah, S.Psi.";
  }

  // 8c. Nailun Nada (TK)
  if (lower.includes("nailun") || lower.includes("nada")) {
    return "Ustadzah Nailun Nada, S.Pd";
  }

  // 8d. Novitasari (TK)
  if (lower.includes("novita")) {
    return "Ustadzah Novitasari";
  }

  // 8e. Salma (TK)
  if (lower.includes("salma")) {
    return "Ustadzah Salma";
  }

  // 9. Faiz (UF)
  if (lower.includes("faiz") || lower === "uf") {
    return "Ustadz Faiz";
  }

  // 10. Bintang Wira Dharma, B.A aliases
  if (lower.includes("bintang")) {
    return "Ust. Bintang Wira Dharma, B.A";
  }

  // 11. Ryan Abu Ahnaf, S.Pd aliases
  if (lower.includes("ryan") || lower.includes("ahnaf")) {
    return "Ust. Ryan Abu Ahnaf, S.Pd";
  }

  // 12. Dzulfikar Abu Ibrahim, S.T aliases
  if (lower.includes("dzulfikar") || lower.includes("zulfikar") || lower.includes("abu ibrahim")) {
    return "Ust. Dzulfikar Abu Ibrahim, S.T";
  }

  // 13. Abdullah aliases
  if (lower.includes("abdullah") && !lower.includes("abu ")) {
    return "Ust. Abdullah";
  }

  // 14. Arifin aliases
  if (lower.includes("arifin")) {
    return "Ust. Arifin";
  }

  // 15. Hasyim aliases
  if (lower.includes("hasyim")) {
    return "Ust. Hasyim";
  }

  // 16. Coach aliases (Coach Fajar, Coach Bayu, Coach Mohhamad, Coach Rifan, etc.)
  if (lower.includes("fajar")) {
    return "Coach Fajar";
  }
  if (lower.includes("bayu")) {
    return "Coach Bayu";
  }
  if (lower.includes("mohhamad") || lower.includes("mohammad") || lower.includes("muhammad it") || lower.includes("mohamad")) {
    return "Coach Mohhamad";
  }
  if (lower.includes("rifan") || lower.includes("rivan")) {
    return "Coach Rifan";
  }

  // Strip prefixes: ust., ustadz, ustadzah, coach, guru, team, tim, pak, bu, ibu
  const isPak = lower.startsWith("pak") || lower.includes("pak ");
  const isCoach = lower.startsWith("coach") || lower.includes("coach ");
  const isUstadzah = lower.startsWith("ustadzah") || lower.includes("ustadzah ");
  const isBu = lower.startsWith("bu ") || lower.startsWith("ibu ");

  let clean = name
    .replace(/^(ustadzah|ustadz|ust\.|ust|coach|guru|team|tim|pak|bu|ibu)\s+/i, "")
    .replace(/\s+(dan\s+team.*|dan\s+tim.*|&\s*team.*)$/i, "")
    .trim();

  // Format to Title Case
  clean = clean
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  if (isCoach) {
    return `Coach ${clean}`;
  }
  if (isPak) {
    return `Pak ${clean}`;
  }
  if (isBu) {
    return `Bu ${clean}`;
  }
  if (isUstadzah) {
    return `Ustadzah ${clean}`;
  }

  return `Ust. ${clean}`;
}

/**
 * Single source of truth to determine whether a teacher is assigned to a schedule slot.
 * Accurately supports:
 * - Single teacher slots (exact canonical match)
 * - Multi-teacher / team teaching / halaqah slots (e.g. "Ust Maryam / Ust Izzul / Ust Farida")
 * - Teacher ID matching (slot.teacherId === user.id)
 * - Substitute teacher matching (slot.substituteTeacher)
 * - Clean name / keyword fallback for edge cases
 */
export function isTeacherAssignedToSlot(
  slotTeacherRaw?: string | null,
  userOrTeacher?: { id?: string; name?: string | null; role?: string } | string | null,
  substituteTeacherRaw?: string | null,
  slotTeacherId?: string | null
): boolean {
  if (!userOrTeacher) return false;

  const userId = typeof userOrTeacher === "object" ? userOrTeacher.id : undefined;
  const rawUserName = typeof userOrTeacher === "object" ? (userOrTeacher.name || "") : (userOrTeacher || "");

  // 1. Direct ID match
  if (slotTeacherId && userId && slotTeacherId === userId) {
    return true;
  }

  const canonicalUser = normalizeTeacherName(rawUserName);
  if (!canonicalUser || canonicalUser === "-") return false;

  const userClean = canonicalUser
    .toLowerCase()
    .replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu|bu)\s+/i, "")
    .trim();
  const rawUserLower = rawUserName
    .toLowerCase()
    .replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu|bu)\s+/i, "")
    .trim();

  const checkSingleTeacherMatch = (candidate: string): boolean => {
    if (!candidate) return false;
    const candTrim = candidate.trim();
    if (!candTrim || candTrim === "-" || candTrim.toLowerCase() === "kosong" || candTrim.toLowerCase() === "null") {
      return false;
    }

    const candNorm = normalizeTeacherName(candTrim);
    if (candNorm === canonicalUser) return true;

    // Multi-teacher split by '/'
    if (candTrim.includes("/")) {
      const parts = candTrim.split("/").map((p) => p.trim()).filter(Boolean);
      for (const p of parts) {
        if (normalizeTeacherName(p) === canonicalUser) return true;
        const pClean = normalizeTeacherName(p).toLowerCase().replace(/^(ust\.|ustadz|ustadzah|coach|pak|ibu|bu)\s+/i, "").trim();
        if (userClean && userClean.length >= 3 && pClean.includes(userClean)) return true;
        if (rawUserLower && rawUserLower.length >= 3 && pClean.includes(rawUserLower)) return true;
      }
    }

    if (candNorm.includes(" / ")) {
      const normParts = candNorm.split(" / ");
      if (normParts.includes(canonicalUser)) return true;
    }

    // Substring fallback
    const candLower = candTrim.toLowerCase();
    // Guard Maryam vs Uwais
    if (userClean.includes("maryam") && candLower.includes("uwais") && !candLower.includes("maryam")) return false;
    if (userClean.includes("uwais") && candLower.includes("maryam") && !candLower.includes("uwais")) return false;

    if (userClean && userClean.length >= 3 && candLower.includes(userClean)) return true;
    if (rawUserLower && rawUserLower.length >= 3 && candLower.includes(rawUserLower)) return true;

    return false;
  };

  if (checkSingleTeacherMatch(slotTeacherRaw || "")) return true;
  if (substituteTeacherRaw && checkSingleTeacherMatch(substituteTeacherRaw)) return true;

  return false;
}

/**
 * Returns structured Class ID (e.g. "SMA-1", "MTI-2")
 */
export function getClassId(rawClassName: string, category?: string): string {
  const canonical = normalizeClassName(rawClassName, category);
  const found = STANDARDIZED_CLASSES.find(c => c.name === canonical);
  if (found) return found.id;
  return canonical.replace(/[^a-zA-Z0-9]/g, "-").toUpperCase();
}

/**
 * Deprecated alias resolver kept for transparent backward compatibility with legacy database records
 */
export const getEquivalentClasses = (className: string): string[] => {
  if (!className) return [];
  const canonical = normalizeClassName(className);
  const rawLower = className.toLowerCase();

  const results = new Set<string>([className, canonical]);

  if (canonical === "SMA Kelas 1") {
    ["SMA Kelas 1", "Kelas 1 Angkatan 05", "SMA Angkatan 1", "SMA angkatan 1", "Kelas 1"].forEach(r => results.add(r));
  } else if (canonical === "SMA Kelas 2") {
    ["SMA Kelas 2", "Kelas 2 Angkatan 04", "SMA Angkatan 2", "SMA angkatan 2", "Kelas 2"].forEach(r => results.add(r));
  } else if (canonical === "SMA Kelas 3") {
    ["SMA Kelas 3", "Kelas 3 Angkatan 03", "SMA Angkatan 3", "SMA angkatan 3", "Kelas 3"].forEach(r => results.add(r));
  } else if (canonical.startsWith("MTI - Angkatan ")) {
    const num = canonical.replace("MTI - Angkatan ", "");
    [`MTI - Angkatan ${num}`, `Angkatan ${num}`, `MTI Angkatan ${num}`, `Angkatan ${num} (MTI)`, `MTI ${num}`, `MTI-${num}`].forEach(r => results.add(r));
  } else if (canonical.startsWith("Marwah - Angkatan ")) {
    const num = canonical.replace("Marwah - Angkatan ", "");
    [`Marwah - Angkatan ${num}`, `Angkatan ${num} Marwah`, `Marwah Angkatan ${num}`].forEach(r => results.add(r));
  }

  return Array.from(results);
};

// Struktur Sesi Jadwal (SMA, SD, TK, MTI)
export const SCHEDULE_TEMPLATES = {
  "Senin-Kamis": [
    { id: "s0", name: "Bidayatul Yaum", time: "07.30 - 08.10 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "s1", name: "Sesi 1", time: "08.15 - 09.45 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "s2", name: "Sesi 2", time: "10.15 - 11.45 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "s3", name: "Sesi 3", time: "12.30 - 14.00 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "s4", name: "Sesi 4", time: "14.00 - 15.00 WIB", target: ["SMA Kelas 1"] }, 
    { id: "s5", name: "Sesi 5", time: "15.30 - 16.30 WIB", target: ["SMA Kelas 1"] }, 
    { id: "s6", name: "Sesi 6", time: "16.30 - 17.00 WIB", target: ["SMA Kelas 1"] }, 
  ],
  "Jumat": [
    { id: "j1", name: "Sesi 1", time: "07.30 - 09.00 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "j2", name: "Sesi 2", time: "09.30 - 10.30 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "j3", name: "Sesi 3", time: "10.45 - 11.15 WIB", target: ["SMA Kelas 1", "SMA Kelas 2", "SMA Kelas 3"] },
    { id: "j4_sma", name: "Sesi 4 (SMA)", time: "13.00 - 15.00 WIB", target: ["SMA Kelas 1"] },
    { id: "j4_mti", name: "Sesi 4 (Bahasa Inggris)", time: "13.00 - 15.00 WIB", target: ["SMA Kelas 2", "SMA Kelas 3"] },
    { id: "j5", name: "Sesi 5", time: "15.30 - 16.00 WIB", target: ["SMA Kelas 1"] }, 
  ],
  "SD_Senin-Kamis": [
    { id: "sd_1", name: "Jam 1", time: "07.00 - 07.30 WIB", target: KELAS_SD },
    { id: "sd_2", name: "Jam 2", time: "07.30 - 08.00 WIB", target: KELAS_SD },
    { id: "sd_3", name: "Jam 3", time: "08.00 - 08.35 WIB", target: KELAS_SD },
    { id: "sd_4", name: "Jam 4", time: "08.35 - 09.10 WIB", target: KELAS_SD },
    { id: "sd_break", name: "Istirahat", time: "09.10 - 09.30 WIB", target: KELAS_SD },
    { id: "sd_5", name: "Jam 5", time: "09.30 - 10.05 WIB", target: KELAS_SD },
    { id: "sd_6", name: "Jam 6", time: "10.05 - 10.40 WIB", target: KELAS_SD },
    { id: "sd_7", name: "Jam 7", time: "10.40 - 11.15 WIB", target: KELAS_SD },
    { id: "sd_8", name: "Jam 8", time: "11.15 - 11.50 WIB", target: KELAS_SD },
    { id: "sd_9", name: "Jam 9", time: "11.50 - 12.10 WIB", target: KELAS_SD },
  ],
  "SD_Jumat": [
    { id: "sd_1", name: "Jam 1", time: "07.00 - 07.30 WIB", target: KELAS_SD },
    { id: "sd_2", name: "Jam 2", time: "07.30 - 08.00 WIB", target: KELAS_SD },
    { id: "sd_3", name: "Jam 3", time: "08.00 - 08.35 WIB", target: KELAS_SD },
    { id: "sd_4", name: "Jam 4", time: "08.35 - 09.10 WIB", target: KELAS_SD },
    { id: "sd_break", name: "Istirahat", time: "09.10 - 09.30 WIB", target: KELAS_SD },
    { id: "sd_5", name: "Jam 5", time: "09.30 - 10.05 WIB", target: KELAS_SD },
    { id: "sd_6", name: "Jam 6", time: "10.05 - 10.40 WIB", target: KELAS_SD },
    { id: "sd_7", name: "Jam 7", time: "10.40 - 11.00 WIB", target: KELAS_SD },
  ],
  "TK_Senin-Kamis": [
    { id: "tk_s1", name: "Sesi 1", time: "07.30 - 08.30 WIB", target: KELAS_TK },
    { id: "tk_s2", name: "Sesi 2", time: "08.30 - 09.30 WIB", target: KELAS_TK },
    { id: "tk_s3", name: "Sesi 3", time: "09.30 - 10.30 WIB", target: KELAS_TK },
  ],
  "TK_Jumat": [
    { id: "tk_j1", name: "Sesi 1", time: "07.30 - 08.30 WIB", target: KELAS_TK },
    { id: "tk_j2", name: "Sesi 2", time: "08.30 - 09.30 WIB", target: KELAS_TK },
  ],
  "Tahsina_A": [
    { id: "tahsina_pagi", name: "Sesi Pagi", time: "09.00 - 10.30 WIB", target: ["Tahsina - Pra I'dad A"] },
    { id: "tahsina_sore", name: "Sesi Sore", time: "15.30 - 17.00 WIB", target: ["Tahsina - Pra I'dad A"] },
  ],
  "Tahsina_B": [
    { id: "tahsina_pagi", name: "Sesi Pagi", time: "09.00 - 10.30 WIB", target: ["Tahsina - Pra I'dad B"] },
    { id: "tahsina_sore", name: "Sesi Sore", time: "15.30 - 17.00 WIB", target: ["Tahsina - Pra I'dad B"] },
  ]
};

export type ScheduleSlot = {
  id: string;
  name: string;
  time: string;
  target: string[];
};

export const getScheduleSlots = (day: string, className: string): ScheduleSlot[] => {
  const canonical = normalizeClassName(className);

  if (canonical.includes("Tahsina")) {
    if (canonical.includes("Pra I'dad A")) {
      if (day === "Senin" || day === "Jumat") {
        return (SCHEDULE_TEMPLATES as any)["Tahsina_A"] || [];
      }
      return [];
    }
    if (canonical.includes("Pra I'dad B")) {
      if (day === "Rabu" || day === "Kamis") {
        return (SCHEDULE_TEMPLATES as any)["Tahsina_B"] || [];
      }
      return [];
    }
    return [];
  }

  if (canonical.includes("MTI") || canonical.includes("Marwah")) {
    if (day === "Jumat") return [];
    return [
      { id: "mti_s5", name: "Sesi 5", time: "Ba'da Maghrib - Isya / 19.45 WIB", target: [canonical, className] }
    ];
  }

  if (canonical.includes("SD")) {
    const templateKey = day === "Jumat" ? "SD_Jumat" : "SD_Senin-Kamis";
    return (SCHEDULE_TEMPLATES as any)[templateKey] || [];
  }

  if (canonical.includes("TK")) {
    const templateKey = day === "Jumat" ? "TK_Jumat" : "TK_Senin-Kamis";
    return (SCHEDULE_TEMPLATES as any)[templateKey] || [];
  }

  const templateKey = day === "Jumat" ? "Jumat" : "Senin-Kamis";
  const allSlots = (SCHEDULE_TEMPLATES as any)[templateKey] || [];
  const equivalents = getEquivalentClasses(className);

  return allSlots.filter((slot: ScheduleSlot) => 
    slot.target.some(t => equivalents.includes(t) || t === canonical)
  );
};

// --- Mutabaah Tahfizh Program 5 Juz (Juz 30-26) ---
export const TAHFIZH_SEMESTERS = [
  { id: 1, juz: 30, targetPages: 23, totalWeeks: 23, name: 'Semester 1 - Juz 30' },
  { id: 2, juz: 29, targetPages: 20, totalWeeks: 20, name: 'Semester 2 - Juz 29' },
  { id: 3, juz: 28, targetPages: 20, totalWeeks: 20, name: 'Semester 3 - Juz 28' },
  { id: 4, juz: 27, targetPages: 20, totalWeeks: 20, name: 'Semester 4 - Juz 27' },
  { id: 5, juz: 26, targetPages: 20, totalWeeks: 20, name: 'Semester 5 - Juz 26' },
  { id: 6, juz: 0, targetPages: 5, totalWeeks: 1, name: 'Semester 6 - Ujian 5 Juz' }
];

export const TAHFIZH_PREDIKAT = [
  { code: 'MM', label: "Mumtaz Murtafi' (95-100)", color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { code: 'M', label: 'Mumtaz (90-94)', color: 'bg-green-100 text-green-800 border-green-200' },
  { code: 'JJ', label: 'Jayyid Jiddan (80-89)', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { code: 'J', label: 'Jayyid (70-79)', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { code: 'Mq', label: 'Maqbul (60-69)', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { code: 'R', label: 'Rasib (< 60)', color: 'bg-red-100 text-red-800 border-red-200' },
  { code: '-', label: 'Belum Setor', color: 'bg-slate-100 text-slate-500 border-slate-200' }
];

// ============================================================================
// DINIYAH & RAPOT SYAR'I HELPERS (MA'HAD TA'SHIL ILMU & SMA SAHABAT ILMU)
// ============================================================================
export const MAPEL_UMUM_KEYWORDS = [
  "bahasa indonesia",
  "matematika",
  "pendidikan pancasila",
  "pancasila",
  "sejarah indonesia",
  "sejarah",
  "informatika",
  "seni budaya",
  "seni",
  "prakarya",
  "olahraga",
  "pjok",
  "fisika",
  "kimia",
  "biologi",
  "ekonomi",
  "geografi",
  "sosiologi",
  "kewirausahaan",
  "pkwu",
  "bahasa jawa",
  "pendidikan agama",
  "budi pekerti"
];

export function isMapelUmum(subjectName: string): boolean {
  const lower = (subjectName || "").toLowerCase().trim();
  return MAPEL_UMUM_KEYWORDS.some(k => lower.includes(k));
}

export const DINIYAH_SUBJECT_BOOK_MAP: Record<string, { lessonName: string; bookName: string }> = {
  "adab penuntut ilmu": { lessonName: "Adab Penuntut Ilmu", bookName: "Mukhtashar Ta'limul Muta'alim" },
  "adab / ta'dzimul ilmi": { lessonName: "Adab", bookName: "Ta'dzimul Ilmi" },
  "ta'dzimul ilmi": { lessonName: "Adab", bookName: "Ta'dzimul Ilmi" },
  "adab": { lessonName: "Adab", bookName: "Ta'dzimul Ilmi" },
  "akhlaq-adab": { lessonName: "Akhlaq-Adab", bookName: "Al-Baraq Syarh Mandhumah Akhlaq" },
  "hadits 01": { lessonName: "Hadits 01", bookName: "Syarh Al-Arba'in An-Nawawiyah" },
  "hadits 02": { lessonName: "Hadits 02", bookName: "Mushthalah Hadits Li Ibni Utsaimin" },
  "fiqh 01": { lessonName: "Fiqh 01", bookName: "Fiqh Ibadah (Sholat)" },
  "fiqh 02": { lessonName: "Fiqh 02", bookName: "Syarh Manhajus Salikin Jilid 2" },
  "fiqh 03": { lessonName: "Fiqh 03", bookName: "Syarh Manhajus Salikin Jilid 3" },
  "fiqh 04": { lessonName: "Fiqh 04", bookName: "Syarh Manhajus Salikin Jilid 4" },
  "fiqh dakwah": { lessonName: "Fiqh Dakwah", bookName: "Risalah Fi Dakwah Ilallah" },
  "fiqh khilaf": { lessonName: "Fiqh Khilaf", bookName: "Al-Khilaf Bainal Ulama: Asbabuhu wa Mauqifuna Minhu" },
  "tatbiq qiraatil kutub": { lessonName: "Tatbiq Qiraatil Kutub", bookName: "Min Ma'alim Tauhid" },
  "tathbiq qira'ah kutub": { lessonName: "Tatbiq Qiraatil Kutub", bookName: "Min Ma'alim Tauhid" },
  "aqidah 01": { lessonName: "Aqidah 01", bookName: "Syarah Al-Ushul Al-Tsalatsah" },
  "aqidah 02": { lessonName: "Aqidah 02", bookName: "Syarah Al-Qawaid Al-Arba'" },
  "aqidah 03": { lessonName: "Aqidah 03", bookName: "Syarah Kitab At-Tauhid" },
  "aqidah 04": { lessonName: "Aqidah 04", bookName: "Kasyfu Asy-Syubuhat" },
  "aqidah 05": { lessonName: "Aqidah 05", bookName: "Syarah Al-Aqidah Al-Wasithiyah" },
  "aqidah 5": { lessonName: "Aqidah 05", bookName: "Syarah Al-Aqidah Al-Wasithiyah" },
  "pengantar nahwu": { lessonName: "Nahwu 01", bookName: "Al-Khulashah An-Nahwiyyah" },
  "nahwu dasar": { lessonName: "Nahwu Dasar", bookName: "Muqaddimah Al-Ajurumiyyah" },
  "nahwu lanjutan": { lessonName: "Nahwu Lanjutan", bookName: "Mutammimah Al-Ajurumiyyah" },
  "sharaf": { lessonName: "Sharaf", bookName: "Mukhtashar Ilm Ash-Sharfi & Tashrif" },
  "sirah nabawiyah": { lessonName: "Sirah Nabawiyah", bookName: "Khulashah Nur Al-Yaqin" },
  "tafsir 01": { lessonName: "Tafsir 01", bookName: "Tafsir Al-Fatihah wa Qishar Mufashal" },
  "tafsir 02": { lessonName: "Tafsir 02", bookName: "Ushul Fi Tafsir" },
  "ushul fiqh": { lessonName: "Ushul Fiqh", bookName: "Al-Ushul Min Ilmil Ushul" },
  "al-qawaid al-fiqhiyah": { lessonName: "Al-Qawaid Al-Fiqhiyah", bookName: "Syarah Mandhumah Al-Qawaid Al-Fiqhiyah" },
  "balaghah": { lessonName: "Balaghah", bookName: "Syarh Durus Al-Balaghah" },
  "al-istima' wa tafrigh": { lessonName: "Al-Istima' wa Tafrigh", bookName: "Maqāṭiʿ al-Masyāyikh" },
  "khat - imla'": { lessonName: "Khat - Imla'", bookName: "Buku Panduan Khat & Imla'" },
  "hiwar/ta'bir": { lessonName: "Hiwar/Ta'bir", bookName: "Durus Al-Lughah Al-Arabiyyah" },
  "bahasa inggris": { lessonName: "Bahasa Inggris", bookName: "Modul Bahasa Inggris" },
  "tahfidz al-qur'an": { lessonName: "Tahfidz Al-Qur'an", bookName: "Mushaf Al-Qur'an Al-Karim" },
  "tahfidz matan ilmiah": { lessonName: "Tahfidz Matan Ilmiah", bookName: "Matan Thullabul Ilmi" },
};

export function parseSubjectAndBook(rawSubject: string): { lessonName: string; bookName: string } {
  const clean = (rawSubject || "").trim();
  const exact = DINIYAH_SUBJECT_BOOK_MAP[clean.toLowerCase()];
  if (exact) {
    return { lessonName: exact.lessonName, bookName: exact.bookName };
  }
  
  if (clean.includes("/")) {
    const parts = clean.split("/");
    const lesson = parts[0].trim();
    const book = parts.slice(1).join("/").trim();
    return { lessonName: lesson, bookName: book };
  }

  if (clean.includes("(") && clean.includes(")")) {
    const lesson = clean.split("(")[0].trim();
    const book = clean.substring(clean.indexOf("(") + 1, clean.lastIndexOf(")")).trim();
    return { lessonName: lesson, bookName: book };
  }

  const lower = clean.toLowerCase();
  for (const [key, mapping] of Object.entries(DINIYAH_SUBJECT_BOOK_MAP)) {
    if (lower.includes(key) || key.includes(lower)) {
      return { lessonName: mapping.lessonName, bookName: mapping.bookName };
    }
  }

  return { lessonName: clean, bookName: clean };
}

export const getDiniyahPredicate = (score: number): { latin: string; arabic: string } => {
  if (score >= 97) return { latin: "Mumtaz Murtafi'", arabic: "ممتاز مرتفع" };
  if (score >= 90) return { latin: "Mumtaz", arabic: "ممتاز" };
  if (score >= 80) return { latin: "Jayyid Jiddan", arabic: "جيد جدا" };
  if (score >= 70) return { latin: "Jayyid", arabic: "جيد" };
  if (score >= 60) return { latin: "Maqbul", arabic: "مقبول" };
  return { latin: "Rasib", arabic: "راسب" };
};

/**
 * Checks if a journal entry matches the class of a scheduled slot.
 */
export function isJournalClassMatch(
  canonicalSlotClass: string,
  rawSlotClass: string,
  journal: { className?: string; kelas?: string; category?: string; [key: string]: any }
): boolean {
  const jClass = normalizeClassName(journal.className || journal.kelas || "", journal.category as any);
  const rawJClass = (journal.className || journal.kelas || "").toLowerCase();
  const cSlot = (canonicalSlotClass || "").toLowerCase();
  const rSlot = (rawSlotClass || "").toLowerCase();
  const cJ = (jClass || "").toLowerCase();

  // If journal has no class specified at all, allow as fallback
  if (!cJ && !rawJClass) return true;

  if (cJ === cSlot) return true;
  if (cJ && cSlot && (cJ.includes(cSlot) || cSlot.includes(cJ))) return true;
  if (rSlot && rawJClass && (rawJClass.includes(rSlot) || rSlot.includes(rawJClass))) return true;

  return false;
}

/**
 * Checks if a journal entry matches the subject of a scheduled slot.
 */
export function isJournalSubjectMatch(slotSubject: string, journalSubject: string): boolean {
  if (!slotSubject || !journalSubject) return false;

  const sNorm = slotSubject.toLowerCase().replace(/[/\\()\-]/g, " ").replace(/\s+/g, " ").trim();
  const jNorm = journalSubject.toLowerCase().replace(/[/\\()\-]/g, " ").replace(/\s+/g, " ").trim();

  if (sNorm === jNorm || sNorm.includes(jNorm) || jNorm.includes(sNorm)) {
    return true;
  }

  // Common religious & academic subject keywords
  const keywords = [
    "nahwu",
    "sharaf",
    "tahfidz",
    "hadits",
    "fiqh",
    "tafsir",
    "aqidah",
    "pancasila",
    "bahasa arab",
    "pjok",
    "biologi",
    "matematika",
    "sejarah",
    "english",
    "inggris",
    "imla",
    "khat",
    "khot",
    "tajwid",
    "ushul",
    "faraidh",
    "bela diri",
    "sirah",
    "adab",
    "akhlaq",
    "tafrigh",
    "istima",
    "hiwar",
    "tabir",
    "dzikir",
    "seni",
  ];

  for (const kw of keywords) {
    if (sNorm.includes(kw) && jNorm.includes(kw)) {
      return true;
    }
  }

  // Meaningful word overlap (words with at least 3 letters, excluding generic stop words)
  const stopWords = new Set(["dan", "yang", "ilm", "ilmu", "pengantar", "dasar", "kitab", "syarah", "bab"]);
  const sWords = sNorm.split(" ").filter((w) => w.length >= 3 && !stopWords.has(w));
  const hasOverlap = sWords.some((w) => jNorm.includes(w));
  if (hasOverlap) return true;

  return false;
}

export interface MatchableSlotItem {
  slotId?: string;
  slotKey?: string;
  className?: string;
  canonicalClass?: string;
  rawClassName?: string;
  subject?: string;
  [key: string]: any;
}

export interface MatchableJournalItem {
  id?: string;
  slotId?: string;
  className?: string;
  kelas?: string;
  category?: string;
  subject?: string;
  [key: string]: any;
}

/**
 * Strictly matches scheduled slots against available journals in a 1-to-1 manner.
 * A single journal document can NEVER be consumed by more than one slot.
 *
 * Matching priority:
 * Pass 1: Explicit slotId AND class match
 * Pass 2: Class AND subject match
 * Pass 3: Fallback 1-to-1 unassigned journal in the same class
 */
export function matchSlotsToJournals<T extends MatchableSlotItem, J extends MatchableJournalItem>(
  slots: T[],
  journals: J[]
): {
  filledSlots: Map<number, J>;
  usedJournalIds: Set<string>;
} {
  const filledSlots = new Map<number, J>();
  const usedJournalIds = new Set<string>();

  const getJId = (j: J, idx: number) => j.id || `journal_${idx}`;

  // Pass 1: Explicit slotId AND Class match
  slots.forEach((slot, slotIdx) => {
    if (filledSlots.has(slotIdx)) return;
    const targetSlotId = slot.slotId || slot.slotKey || "";
    if (!targetSlotId) return;

    const canonicalClass = slot.canonicalClass || normalizeClassName(slot.className || slot.rawClassName || "");
    const rawClass = slot.rawClassName || slot.className || "";

    const matchIdx = journals.findIndex((j, jIdx) => {
      const jId = getJId(j, jIdx);
      if (usedJournalIds.has(jId)) return false;
      if (!j.slotId || j.slotId !== targetSlotId) return false;
      return isJournalClassMatch(canonicalClass, rawClass, j);
    });

    if (matchIdx !== -1) {
      const matchedJournal = journals[matchIdx];
      filledSlots.set(slotIdx, matchedJournal);
      usedJournalIds.add(getJId(matchedJournal, matchIdx));
    }
  });

  // Pass 2: Class AND Subject match
  slots.forEach((slot, slotIdx) => {
    if (filledSlots.has(slotIdx)) return;

    const canonicalClass = slot.canonicalClass || normalizeClassName(slot.className || slot.rawClassName || "");
    const rawClass = slot.rawClassName || slot.className || "";

    const matchIdx = journals.findIndex((j, jIdx) => {
      const jId = getJId(j, jIdx);
      if (usedJournalIds.has(jId)) return false;
      if (!isJournalClassMatch(canonicalClass, rawClass, j)) return false;
      return isJournalSubjectMatch(slot.subject || "", j.subject || "");
    });

    if (matchIdx !== -1) {
      const matchedJournal = journals[matchIdx];
      filledSlots.set(slotIdx, matchedJournal);
      usedJournalIds.add(getJId(matchedJournal, matchIdx));
    }
  });

  // Pass 3: Fallback 1-to-1 Class match (consumes unassigned journals for this class)
  slots.forEach((slot, slotIdx) => {
    if (filledSlots.has(slotIdx)) return;

    const canonicalClass = slot.canonicalClass || normalizeClassName(slot.className || slot.rawClassName || "");
    const rawClass = slot.rawClassName || slot.className || "";

    const matchIdx = journals.findIndex((j, jIdx) => {
      const jId = getJId(j, jIdx);
      if (usedJournalIds.has(jId)) return false;
      return isJournalClassMatch(canonicalClass, rawClass, j);
    });

    if (matchIdx !== -1) {
      const matchedJournal = journals[matchIdx];
      filledSlots.set(slotIdx, matchedJournal);
      usedJournalIds.add(getJId(matchedJournal, matchIdx));
    }
  });

  return { filledSlots, usedJournalIds };
}

