import { TKDevelopmentRating } from "@/types";

export interface TKAspectDefinition {
  key: "agamaMoral" | "motorikKasar" | "motorikHalus" | "kognitif" | "bahasaHijaiyah" | "sosialEmosional" | "seniKreativitas";
  title: string;
  subtitle: string;
  color: string;
  templates: Record<TKDevelopmentRating, string>;
}

export function normalizeTKDevelopmentRating(raw?: string | null): TKDevelopmentRating {
  switch (raw) {
    case "BM":
    case "BB":
      return "BM";
    case "MM":
    case "MB":
      return "MM";
    case "M":
    case "BSH":
    case "BSB":
    default:
      return "M";
  }
}

export const TK_RATING_INFO: Record<TKDevelopmentRating, { label: string; short: string; color: string; bg: string; border: string; desc: string }> = {
  BM: {
    label: "Belum Muncul",
    short: "BM",
    color: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-950/60",
    border: "border-rose-200 dark:border-rose-800",
    desc: "Anak masih memerlukan bimbingan penuh dari guru/orang tua."
  },
  MM: {
    label: "Mulai Muncul",
    short: "MM",
    color: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/60",
    border: "border-amber-200 dark:border-amber-800",
    desc: "Anak mulai menunjukkan kemampuan dengan sedikit dorongan/contoh."
  },
  M: {
    label: "Muncul",
    short: "M",
    color: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-950/60",
    border: "border-emerald-200 dark:border-emerald-800",
    desc: "Anak sudah mampu menunjukkan kemampuan secara mandiri dan konsisten."
  }
};

export const TK_ASPECT_DEFINITIONS: TKAspectDefinition[] = [
  {
    key: "agamaMoral",
    title: "1. Nilai Agama & Moral",
    subtitle: "Al-Islam, Adab Islami, Doa Harian & Ibadah Dasar",
    color: "emerald",
    templates: {
      M: "Alhamdulillah, ananda sudah mampu membaca doa-doa harian dan surat pendek dengan baik, mempraktikkan gerakan sholat sederhana, serta membiasakan adab islami sehari-hari secara mandiri.",
      MM: "Ananda mulai mengenal doa harian dan bacaan surat pendek, masih memerlukan sedikit dorongan dan pembiasaan dari ustadzah agar lebih konsisten.",
      BM: "Ananda masih membutuhkan bimbingan intensif dalam mengenal doa-doa harian serta pembiasaan adab islami di kelas."
    }
  },
  {
    key: "motorikKasar",
    title: "2. Fisik & Motorik Kasar",
    subtitle: "Keseimbangan, Kelincahan, Melompat & Senam Anak",
    color: "blue",
    templates: {
      M: "Ananda mampu melakukan koordinasi motorik kasar dengan baik, seperti berjalan lurus, melompat dengan dua kaki, dan mengikuti gerakan fisik terarah.",
      MM: "Ananda mulai aktif dalam kegiatan fisik luar ruang, masih memerlukan latihan keseimbangan dan keberanian dalam melompat atau memanjat.",
      BM: "Ananda masih memerlukan pendampingan guru dalam aktivitas fisik motorik kasar dan melatih keseimbangan tubuh."
    }
  },
  {
    key: "motorikHalus",
    title: "3. Fisik & Motorik Halus",
    subtitle: "Memegang Pensil, Mewarnai, Menggunting & Meronce",
    color: "indigo",
    templates: {
      M: "Ananda sudah mampu memegang pensil dengan baik, melipat kertas sederhana (origami), meronce manik-manik, dan mewarnai gambar dengan cukup rapi.",
      MM: "Ananda mulai terbiasa menggunakan gunting kertas dan krayon, masih membutuhkan stimulasi kekuatan jari jemari agar lebih luwes dan rapi.",
      BM: "Ananda masih memerlukan bimbingan tangan ustadzah dalam memegang alat tulis dan mengontrol gerakan jari jemari."
    }
  },
  {
    key: "kognitif",
    title: "4. Kognitif & Logika Dasar",
    subtitle: "Mengenal Angka, Warna, Bentuk Geometri & Pola",
    color: "amber",
    templates: {
      M: "Ananda sudah mampu mengenal konsep bilangan 1-10, mencocokkan lambang angka dengan jumlah benda, serta membedakan warna primer dan sekunder.",
      MM: "Ananda mulai mengenal bentuk-bentuk dasar dan lambang bilangan, masih memerlukan bantuan dalam menghitung benda secara berurutan.",
      BM: "Ananda masih membutuhkan pendampingan konkret dalam mengenal angka 1-5 dan pengelompokan warna dasar."
    }
  },
  {
    key: "bahasaHijaiyah",
    title: "5. Bahasa & Pengenalan Hijaiyah",
    subtitle: "Kosakata, Menyimak Cerita & Pengenalan Huruf Hijaiyah",
    color: "purple",
    templates: {
      M: "Ananda mampu mengekspresikan ide dan keinginan dengan kalimat sederhana yang jelas, menyimak instruksi dengan baik, serta mengenal huruf hijaiyah dasar Alif sampai Ya.",
      MM: "Ananda mulai berani menjawab pertanyaan saat bercerita dan mulai mengenal beberapa bentuk huruf hijaiyah dengan bantuan kartu raba.",
      BM: "Ananda masih perlu dimotivasi untuk berbicara di depan kelas dan membutuhkan pengulangan dalam pengenalan huruf hijaiyah."
    }
  },
  {
    key: "sosialEmosional",
    title: "6. Sosial-Emosional & Kemandirian",
    subtitle: "Kemandirian, Berbagi, Antre & Empati Sesama Teman",
    color: "rose",
    templates: {
      M: "Ananda dapat berinteraksi dan bermain bersama teman dengan rukun, mampu merapikan mainan sendiri setelah selesai digunakan, dan menunjukkan rasa empati.",
      MM: "Ananda mulai mau bergabung dan berbagi dengan teman sebaya, masih memerlukan bimbingan dalam mengelola rasa sabar dan kemandirian meletakkan perlengkapan pribadi.",
      BM: "Ananda masih sering membutuhkan perhatian penuh ustadzah dan pendampingan untuk beradaptasi dengan lingkungan teman sebaya."
    }
  },
  {
    key: "seniKreativitas",
    title: "7. Seni & Kreativitas",
    subtitle: "Ekspresi Seni Rupa, Nasyid Islami & Prakarya",
    color: "teal",
    templates: {
      M: "Ananda antusias dalam kegiatan seni, mampu mencampur warna krayon dengan baik, dan senang mengekspresikan diri melalui karya tangan sederhana.",
      MM: "Ananda mulai tertarik dengan aktivitas mewarnai dan membentuk lilin mainan, masih memerlukan dorongan untuk menuangkan ide secara bebas.",
      BM: "Ananda masih perlu dimotivasi dan diperkenalkan dengan ragam media seni seperti finger painting dan menempel kolase."
    }
  }
];

export const TK_SURAT_OPTIONS = [
  "Al-Fatihah",
  "An-Nas",
  "Al-Falaq",
  "Al-Ikhlas",
  "Al-Lahab",
  "An-Nashr",
  "Al-Kafirun",
  "Al-Kautsar",
  "Al-Ma'un",
  "Quraisy",
  "Al-Fil",
  "Al-Humazah",
  "Al-'Ashr",
  "At-Takatsur",
  "Al-Qari'ah",
  "Al-'Adiyat",
  "Az-Zalzalah"
];

export const TK_DOA_OPTIONS = [
  "Doa Sebelum Makan",
  "Doa Sesudah Makan",
  "Doa Sebelum Tidur",
  "Doa Bangun Tidur",
  "Doa Masuk Kamar Mandi",
  "Doa Keluar Kamar Mandi",
  "Doa Memakai Pakaian",
  "Doa Kedua Orang Tua",
  "Doa Kebaikan Dunia & Akhirat",
  "Doa Masuk Masjid",
  "Doa Keluar Masjid",
  "Doa Naik Kendaraan",
  "Doa Ketika Turun Hujan",
  "Doa Bercermin",
  "Doa Keluar Rumah"
];

export const TK_HADITS_OPTIONS = [
  "Hadits Menuntut Ilmu (Tholabul 'ilmi faridhotun...)",
  "Hadits Senyum Adalah Sedekah (Tabassumuka fi wajhi akhika...)",
  "Hadits Kebersihan (Ath-thuhuuru syathrul iimaan)",
  "Hadits Kasih Sayang (Man laa yarham laa yurham)",
  "Hadits Menjaga Lisan (Man kaana yu'minu billahi... falyaqul khoiron...)",
  "Hadits Larangan Marah (Laa taghdhob walakal jannah)",
  "Hadits Adab Makan Tangan Kanan (Kull biyamiinika...)"
];
