export interface MuqorrorSection {
  label: string;
  startPage: number;
  endPage: number;
}

export interface MuqorrorAsset {
  id: string;
  slug: string;
  fileName: string;
  publicPath: string;
  title: string;
  shortTitle: string;
  author: string;
  subject: string;
  subjects: string[];
  matchKeywords: string[];
  categories: ("MTI" | "SMA" | "Marwah")[];
  minPage: number;
  maxPage: number;
  totalPages: number;
  quickSections: MuqorrorSection[];
}

export const MUQORROR_ID_PREFIX = "muqorror:";

export const MUQORROR_CATALOG: MuqorrorAsset[] = [
  {
    id: "muqorror:01-khulashah-nahwiyah",
    slug: "01-khulashah-nahwiyah",
    fileName: "01-khulashah-nahwiyah.txt",
    publicPath: "/muqorror/01-khulashah-nahwiyah.txt",
    title: "Al-Khulashah An-Nahwiyah (Pengantar Nahwu)",
    shortTitle: "Khulashah Nahwiyah",
    author: "Syaikh Misyari Muhammad Al-Muthairi",
    subject: "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
    subjects: [
      "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
      "Pengantar Nahwu - Nahwu Dasar",
    ],
    matchKeywords: ["khulashah", "pengantar nahwu"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 40,
    totalPages: 40,
    quickSections: [
      { label: "Muqaddimah & Babul Kalam", startPage: 1, endPage: 7 },
      { label: "Babul Isim & Tanda-tandanya", startPage: 8, endPage: 10 },
      { label: "Babul Af'al (Madhi, Mudhari', Amr)", startPage: 11, endPage: 13 },
      { label: "Marfu'at: Fa'il & Na'ibul Fa'il", startPage: 14, endPage: 20 },
      { label: "Mubtada', Khabar & Awamil (Kana, Inna, Zhanna)", startPage: 21, endPage: 28 },
      { label: "Manshubat: Maf'ul Bihi & Dharf", startPage: 29, endPage: 34 },
      { label: "Majrurat & Tawabi'", startPage: 35, endPage: 40 },
    ],
  },
  {
    id: "muqorror:02-ajurumiyah",
    slug: "02-ajurumiyah",
    fileName: "02-ajurumiyah.txt",
    publicPath: "/muqorror/02-ajurumiyah.txt",
    title: "Matan Al-Muqaddimah Al-Ajurumiyyah",
    shortTitle: "Al-Ajurumiyyah",
    author: "Al-Imam Ibnu Ajurrum Ash-Shanhaji",
    subject: "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
    subjects: [
      "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
      "Nahwu - Nahwu Lanjutan / Mutammimah Jurumiyah",
    ],
    matchKeywords: ["ajurumiy", "jurumiy", "nahwu dasar", "nahwu lanjutan"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 65,
    totalPages: 65,
    quickSections: [
      { label: "Babul Kalam & Babul I'rab", startPage: 1, endPage: 6 },
      { label: "Alamat I'rab (Rafa', Nashab, Khafdz, Jazm)", startPage: 7, endPage: 16 },
      { label: "Babul Af'al (Nawashib & Jawazim)", startPage: 17, endPage: 18 },
      { label: "Marfu'at: Fa'il, Na'ibul Fa'il, Mubtada' Khabar", startPage: 19, endPage: 30 },
      { label: "Tawabi' (Na'at, 'Athaf, Taukid, Badal)", startPage: 31, endPage: 39 },
      { label: "Manshubat: Maf'ul, Mashdar, Dharf, Hal, Tamyiz", startPage: 40, endPage: 50 },
      { label: "Istitsna', Laa, Munada, Maf'ul Lahu & Ma'ah", startPage: 51, endPage: 60 },
      { label: "Makhfudhat Al-Asma' (Jar & Idhafah)", startPage: 61, endPage: 65 },
    ],
  },
  {
    id: "muqorror:03-mukhtashar-shorf",
    slug: "03-mukhtashar-shorf",
    fileName: "03-mukhtashar-shorf.txt",
    publicPath: "/muqorror/03-mukhtashar-shorf.txt",
    title: "Mukhtashar 'Ilm Ash-Sharfi",
    shortTitle: "Mukhtashar Sharaf",
    author: "Syaikh Abu 'Izzi Masm'in Zubaidi",
    subject: "Sharaf - Pengantar Ilmu Sharaf / Mukhtashar Ilm Sharfi",
    subjects: [
      "Sharaf - Pengantar Ilmu Sharaf / Mukhtashar Ilm Sharfi",
      "Sharaf - Tashrif / Mukhtashar Ilm Sharfi",
    ],
    matchKeywords: ["sharaf", "shorf", "tashrif", "mukhtashar"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 17,
    totalPages: 17,
    quickSections: [
      { label: "Muqaddimah, Shahih & Mu'tal", startPage: 1, endPage: 3 },
      { label: "Tsulatsi Mujarrad & Mazid", startPage: 4, endPage: 4 },
      { label: "Tashrif Ishthilahi & Lughawi", startPage: 5, endPage: 6 },
      { label: "Ruba'i Mujarrad, Mazid & Mulhaq", startPage: 7, endPage: 8 },
      { label: "Fawa'id Wazan & Ma'ani Ziyadah", startPage: 9, endPage: 10 },
      { label: "I'lal: Mudha'af, Mitsal & Ajwaf", startPage: 11, endPage: 14 },
      { label: "I'lal Naqish, Lafif & Mahmuz", startPage: 15, endPage: 17 },
    ],
  },
  {
    id: "muqorror:05-qawaid-arba-ushul-tsalatsah",
    slug: "05-qawaid-arba-ushul-tsalatsah",
    fileName: "05-qawaid-arba-ushul-tsalatsah.txt",
    publicPath: "/muqorror/05-qawaid-arba-ushul-tsalatsah.txt",
    title: "Al-Qawa'id Al-Arba' & Al-Ushul Ats-Tsalatsah",
    shortTitle: "Qawaid Arba' & Ushul Tsalatsah",
    author: "Syaikh Muhammad bin Abdul Wahhab",
    subject: "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
    subjects: [
      "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
      "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
    ],
    matchKeywords: ["ushul tsalatsah", "ushul al-tsalatsah", "qawaid al-arba", "qawaid arba", "aqidah 01", "aqidah 02"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 59,
    totalPages: 59,
    quickSections: [
      { label: "Al-Qawa'id Al-Arba': Muqaddimah & Kaidah 1–2", startPage: 1, endPage: 12 },
      { label: "Al-Qawa'id Al-Arba': Kaidah 3–4 (Syafa'at & Musyrikin)", startPage: 13, endPage: 18 },
      { label: "Ushul Tsalatsah: 4 Masalah Wajib & 3 Perkara", startPage: 19, endPage: 25 },
      { label: "Al-Ashl Al-Awwal: Mengenal Allah & Ibadah", startPage: 26, endPage: 34 },
      { label: "Al-Ashl Ats-Tsani: Mengenal Islam (Islam, Iman, Ihsan)", startPage: 35, endPage: 48 },
      { label: "Al-Ashl Ats-Tsalits: Mengenal Nabi, Dakwah & Thaghut", startPage: 49, endPage: 59 },
    ],
  },
  {
    id: "muqorror:06-talim-alahibb",
    slug: "06-talim-alahibb",
    fileName: "06-talim-alahibb.txt",
    publicPath: "/muqorror/06-talim-alahibb.txt",
    title: "Ta'lim Al-Ahibb (Syarah Hadits Arba'in An-Nawawi & Ibnu Rajab)",
    shortTitle: "Ta'lim Al-Ahibb (Arba'in)",
    author: "Syaikh Faishal bin Abdul Aziz Alu Mubarak",
    subject: "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
    subjects: ["Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah"],
    matchKeywords: ["arba'in", "arbain", "nawawi", "hadits 01", "talim", "ahibb"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 68,
    totalPages: 68,
    quickSections: [
      { label: "Muqaddimah & Hadits 1–7 (Niat, Islam-Iman, Bid'ah, Nasihat)", startPage: 1, endPage: 16 },
      { label: "Hadits 8–15 (Haramnya Darah, Halal-Haram, Akhlak)", startPage: 17, endPage: 25 },
      { label: "Hadits 16–24 (Jangan Marah, Takwa, Zalim, Sedekah)", startPage: 26, endPage: 38 },
      { label: "Hadits 25–33 (Dzikir, Kebajikan, Mengubah Kemungkaran)", startPage: 39, endPage: 48 },
      { label: "Hadits 34–42 (Mencintai karena Allah, Ihsan, Taubat)", startPage: 49, endPage: 58 },
      { label: "Hadits 43–50 (Tambahan Ibnu Rajab: Ilmu, Harta, Dzikir)", startPage: 59, endPage: 68 },
    ],
  },
  {
    id: "muqorror:07-tafsir-fatihah-qishar-mufashshal",
    slug: "07-tafsir-fatihah-qishar-mufashshal",
    fileName: "07-tafsir-fatihah-qishar-mufashshal.txt",
    publicPath: "/muqorror/07-tafsir-fatihah-qishar-mufashshal.txt",
    title: "Tafsir Al-Fatihah wa Qishar Al-Mufashshal",
    shortTitle: "Tafsir Fatihah & Qishar",
    author: "Syaikh Shalih bin Abdillah Al-Ushaimi",
    subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
    subjects: ["Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal"],
    matchKeywords: ["tafsir 01", "fatihah", "qishar", "mufashal", "mufashshal"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 106,
    totalPages: 106,
    quickSections: [
      { label: "Tafsir Surah Al-Fatihah", startPage: 1, endPage: 12 },
      { label: "Adh-Dhuha, Asy-Syarh, At-Tin & Al-Qadr", startPage: 13, endPage: 38 },
      { label: "Al-Bayyinah, Az-Zalzalah, Al-'Adiyat & Al-Qari'ah", startPage: 39, endPage: 56 },
      { label: "At-Takatsur, Al-'Ashr, Al-Humazah, Al-Fil & Quraisy", startPage: 57, endPage: 76 },
      { label: "Al-Ma'un, Al-Kautsar, Al-Kafirun, An-Nashr & Al-Masad", startPage: 77, endPage: 96 },
      { label: "Al-Ikhlas, Al-Falaq & An-Nas", startPage: 97, endPage: 106 },
    ],
  },
  {
    id: "muqorror:08-manhajus-salikin-matan",
    slug: "08-manhajus-salikin-matan",
    fileName: "08-manhajus-salikin-matan.txt",
    publicPath: "/muqorror/08-manhajus-salikin-matan.txt",
    title: "Matan Manhajus Salikin wa Taudhihul Fiqh fid Din",
    shortTitle: "Manhajus Salikin",
    author: "Syaikh Abdurrahman bin Nashir As-Sa'di",
    subject: "Fiqh 01 (Syarh Manhajus Salikin)",
    subjects: [
      "Fiqh 01 (Syarh Manhajus Salikin)",
      "Fiqh 02 (Syarh Manhajus Salikin)",
      "Fiqh 03 (Syarh Manhajus Salikin)",
      "Fiqh 04 (Syarh Manhajus Salikin)",
    ],
    matchKeywords: ["manhajus", "salikin", "fiqh 01", "fiqh 02", "fiqh 03", "fiqh 04"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 118,
    totalPages: 118,
    quickSections: [
      { label: "Kitab Thaharah (Air, Najis, Wudhu, Mandi, Tayamum)", startPage: 1, endPage: 14 },
      { label: "Kitab Shalat (Syarat, Rukun, Sujud Sahwi, Sunnah, Jumat)", startPage: 15, endPage: 33 },
      { label: "Kitab Jana'iz & Kitab Zakat", startPage: 34, endPage: 42 },
      { label: "Kitab Shiyam & Kitab Manasik (Haji, Udhiyah, Aqiqah)", startPage: 43, endPage: 57 },
      { label: "Kitab Buyu' (Jual Beli, Riba, Gadai, Syirkah, Wakaf)", startPage: 58, endPage: 75 },
      { label: "Kitab Mawarith (Faraidh/Waris) & Kitab Nikah", startPage: 76, endPage: 93 },
      { label: "Kitab Thalaq, 'Iddah, Nafkah & Hadhanah", startPage: 94, endPage: 105 },
      { label: "Kitab Jinayat, Hudud, Sumpah, Qadha & 'Itq", startPage: 106, endPage: 118 },
    ],
  },
  {
    id: "muqorror:09-syarh-munirah-sirah",
    slug: "09-syarh-munirah-sirah",
    fileName: "09-syarh-munirah-sirah.txt",
    publicPath: "/muqorror/09-syarh-munirah-sirah.txt",
    title: "Syarah Al-Munirah fi Muhimmi 'Ilmis Sirah",
    shortTitle: "Al-Munirah (Sirah)",
    author: "Syaikh Shalih bin Abdillah Al-Ushaimi",
    subject: "Sirah / Khulashah Nur Al-Yaqin",
    subjects: ["Sirah / Khulashah Nur Al-Yaqin"],
    matchKeywords: ["sirah", "munirah", "nur al-yaqin", "nabawiyah"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 30,
    totalPages: 30,
    quickSections: [
      { label: "Muqaddimah, Definisi Sirah & Nasab Nabi ﷺ", startPage: 1, endPage: 10 },
      { label: "Kelahiran, Pengasuhan & Masa Muda Nabi ﷺ", startPage: 11, endPage: 16 },
      { label: "Kenabian, Dakwah Makkah, Hijrah & Wafat Nabi ﷺ", startPage: 17, endPage: 19 },
      { label: "Istri-istri Nabi ﷺ (Ummahatul Mukminin)", startPage: 20, endPage: 23 },
      { label: "Putra-putri Nabi ﷺ & Fawa'id Ringkas", startPage: 24, endPage: 30 },
    ],
  },
  {
    id: "muqorror:10-kitabut-tauhid",
    slug: "10-kitabut-tauhid",
    fileName: "10-kitabut-tauhid.txt",
    publicPath: "/muqorror/10-kitabut-tauhid.txt",
    title: "Kitab At-Tauhid alladzi Huwa Haqqullahi 'alal 'Abid",
    shortTitle: "Kitab Tauhid",
    author: "Syaikh Muhammad bin Abdul Wahhab",
    subject: "Aqidah 03 / Syarah Kitab Tauhid",
    subjects: ["Aqidah 03 / Syarah Kitab Tauhid"],
    matchKeywords: ["kitab tauhid", "kitabut tauhid", "aqidah 03"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 305,
    totalPages: 305,
    quickSections: [
      { label: "Bab 1–8: Keutamaan Tauhid, Takut Syirik & Ruqyah/Tamimah", startPage: 1, endPage: 45 },
      { label: "Bab 9–17: Tabarruk, Dzabh, Nadzar, Istighatsah & Syafa'at", startPage: 46, endPage: 95 },
      { label: "Bab 18–26: Ghuluw terhadap Orang Shalih, Sihir & Kahanah", startPage: 96, endPage: 150 },
      { label: "Bab 27–38: Tathayyur, Nujum, Syirik Khafi & Riya'", startPage: 151, endPage: 205 },
      { label: "Bab 39–52: Mengingkari Asma wa Shifat, Kufur Nikmat & Sumpah", startPage: 206, endPage: 260 },
      { label: "Bab 53–67: Qadar, Mushawir, Melukis Makhluk & Penutup Tauhid", startPage: 261, endPage: 305 },
    ],
  },
  {
    id: "muqorror:11-ushul-fi-at-tafsir",
    slug: "11-ushul-fi-at-tafsir",
    fileName: "11-ushul-fi-at-tafsir.txt",
    publicPath: "/muqorror/11-ushul-fi-at-tafsir.txt",
    title: "Ushul fi At-Tafsir",
    shortTitle: "Ushul fi At-Tafsir",
    author: "Syaikh Muhammad bin Shalih Al-'Utsaimin",
    subject: "Tafsir 02 / Ushul Fi Tafsir",
    subjects: ["Tafsir 02 / Ushul Fi Tafsir"],
    matchKeywords: ["ushul fi tafsir", "ushul fi at-tafsir", "tafsir 02"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 70,
    totalPages: 70,
    quickSections: [
      { label: "Al-Qur'anul Karim, Nuzulul Qur'an & Makki-Madani", startPage: 1, endPage: 14 },
      { label: "Hikmah Turun Bertahap, Jam'ul Qur'an & Penulisan", startPage: 15, endPage: 25 },
      { label: "Tafsir: Makna, Kewajiban, Rujukan & Ikhtilaf Mufassirin", startPage: 26, endPage: 42 },
      { label: "Muhkam & Mutasyabih serta Sikap Ahlus Sunnah", startPage: 43, endPage: 49 },
      { label: "Al-Qasam (Sumpah), Qashash & Isra'iliyat dalam Al-Qur'an", startPage: 50, endPage: 62 },
      { label: "Dhamir dalam Al-Qur'an & Penutup", startPage: 63, endPage: 70 },
    ],
  },
  {
    id: "muqorror:12-risalah-dawah",
    slug: "12-risalah-dawah",
    fileName: "12-risalah-dawah.txt",
    publicPath: "/muqorror/12-risalah-dawah.txt",
    title: "Risalah fid Da'wah ilallah (Al-Shahwah Al-Islamiyyah)",
    shortTitle: "Risalah Da'wah Ilallah",
    author: "Syaikh Muhammad bin Shalih Al-'Utsaimin",
    subject: "Fiqh Dakwah / Risalah Fi Dakwah Ilallah",
    subjects: ["Fiqh Dakwah / Risalah Fi Dakwah Ilallah"],
    matchKeywords: ["dakwah", "dawah", "fiqh dakwah", "risalah fi dakwah"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 47,
    totalPages: 47,
    quickSections: [
      { label: "Muqaddimah & Hakikat Dakwah Ilallah", startPage: 1, endPage: 12 },
      { label: "Metode Dakwah (Hikmah, Mau'izhah Hasanah, Jidal)", startPage: 13, endPage: 20 },
      { label: "Fasal 3: Medan & Sasaran Dakwah Ilallah", startPage: 21, endPage: 30 },
      { label: "Sifat, Adab & Ilmu yang Wajib Dimiliki Da'i", startPage: 31, endPage: 40 },
      { label: "Kesabaran Da'i & Penutup", startPage: 41, endPage: 47 },
    ],
  },
  {
    id: "muqorror:13-risalah-lathifah",
    slug: "13-risalah-lathifah",
    fileName: "13-risalah-lathifah.txt",
    publicPath: "/muqorror/13-risalah-lathifah.txt",
    title: "Risalah Lathifah Jami'ah fi Ushul Al-Fiqh Al-Muhimmah",
    shortTitle: "Risalah Lathifah (Ushul Fiqh)",
    author: "Syaikh Abdurrahman bin Nashir As-Sa'di",
    subject: "Ushul Fiqh / Al-Ushul Min Ilmil Ushul",
    subjects: ["Ushul Fiqh / Al-Ushul Min Ilmil Ushul"],
    matchKeywords: ["ushul fiqh", "lathifah", "ilmil ushul"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 18,
    totalPages: 18,
    quickSections: [
      { label: "Muqaddimah & Ahkam Taklifiyah (Wajib, Sunnah, Haram, Makruh, Mubah)", startPage: 1, endPage: 5 },
      { label: "Adillah (Al-Qur'an, Sunnah) & Dalalah Lafazh", startPage: 6, endPage: 8 },
      { label: "Al-Amr, An-Nahyu & Nushush Al-Kitab was Sunnah", startPage: 9, endPage: 11 },
      { label: "Ijma', Qiyas & Qaulush Shahabi", startPage: 12, endPage: 16 },
      { label: "Qawa'id & Dhawabith Ushuliyyah-Fiqhiyyah", startPage: 17, endPage: 18 },
    ],
  },
  {
    id: "muqorror:14-wasithiyyah-matan",
    slug: "14-wasithiyyah-matan",
    fileName: "14-wasithiyyah-matan.txt",
    publicPath: "/muqorror/14-wasithiyyah-matan.txt",
    title: "Matan Al-Aqidah Al-Wasithiyyah",
    shortTitle: "Al-Aqidah Al-Wasithiyyah",
    author: "Syaikhul Islam Ibnu Taimiyyah",
    subject: "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
    subjects: ["Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah"],
    matchKeywords: ["wasithiy", "wasitiy", "aqidah 05"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 7,
    maxPage: 81,
    totalPages: 81,
    quickSections: [
      { label: "Muqaddimah & Manhaj Asma' wa Shifat dalam Al-Qur'an", startPage: 7, endPage: 37 },
      { label: "Sifat Allah dalam As-Sunnah & Sikap Wasathiyah Ahlus Sunnah", startPage: 38, endPage: 49 },
      { label: "Ma'iyyah, Ilmu, Qudrah & Ru'yatullah di Akhirat", startPage: 50, endPage: 55 },
      { label: "Iman kepada Hari Akhir, Qadar & Hakikat Iman", startPage: 56, endPage: 69 },
      { label: "Sikap terhadap Sahabat, Ahlul Bait & Karamah Wali", startPage: 70, endPage: 78 },
      { label: "Manhaj Mengikuti Sunnah, Amar Ma'ruf & Akhlak Ahlus Sunnah", startPage: 79, endPage: 81 },
    ],
  },
  {
    id: "muqorror:15-kasyf-asy-syubhat",
    slug: "15-kasyf-asy-syubhat",
    fileName: "15-kasyf-asy-syubhat.txt",
    publicPath: "/muqorror/15-kasyf-asy-syubhat.txt",
    title: "Kasyf Asy-Syubuhat",
    shortTitle: "Kasyfu Syubhat",
    author: "Syaikh Muhammad bin Abdul Wahhab",
    subject: "Aqidah 04 / Kasyfu Syubhat",
    subjects: ["Aqidah 04 / Kasyfu Syubhat"],
    matchKeywords: ["kasyf", "syubhat", "aqidah 04"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 86,
    totalPages: 86,
    quickSections: [
      { label: "Hakikat Tauhid Ibadah & Syirik Musyrikin Terdahulu", startPage: 1, endPage: 16 },
      { label: "Senjata Ahli Tauhid Melawan Musuh-Musuh Tauhid", startPage: 17, endPage: 24 },
      { label: "Bantahan Syubhat Umum & Syubhat Syafa'at", startPage: 25, endPage: 48 },
      { label: "Status Pelaku Syirik & Hukum Murtad", startPage: 49, endPage: 64 },
      { label: "Syubhat Kalimat Laa Ilaha Illallah & Banu Isra'il", startPage: 65, endPage: 78 },
      { label: "Tauhid dalam Hati, Lisan & Amalan serta Penutup", startPage: 79, endPage: 86 },
    ],
  },
  {
    id: "muqorror:16-mandzumah-qawaid-fiqhiyyah-matan-49-bait",
    slug: "16-mandzumah-qawaid-fiqhiyyah-matan-49-bait",
    fileName: "16-mandzumah-qawaid-fiqhiyyah-matan-49-bait.txt",
    publicPath: "/muqorror/16-mandzumah-qawaid-fiqhiyyah-matan-49-bait.txt",
    title: "Mandzumah Al-Qawa'id Al-Fiqhiyyah (Matan 49 Bait)",
    shortTitle: "Qawaid Fiqhiyyah (49 Bait)",
    author: "Syaikh Abdurrahman bin Nashir As-Sa'di",
    subject: "Al-Qawaid Al-Fiqhiyah / Syarah Mandhumah Al-Qawaid Al-Fiqhiyah",
    subjects: ["Al-Qawaid Al-Fiqhiyah / Syarah Mandhumah Al-Qawaid Al-Fiqhiyah"],
    matchKeywords: ["qawaid fiqhiy", "qawaid al-fiqhiy", "mandhumah", "mandzumah", "49 bait"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 4,
    maxPage: 70,
    totalPages: 70,
    quickSections: [
      { label: "Bait 1–10: Muqaddimah & Keutamaan Memahami Kaidah", startPage: 4, endPage: 12 },
      { label: "Bait 11–17: Niat, Mashalih-Mafasid & Taysir", startPage: 13, endPage: 27 },
      { label: "Bait 18–26: Keyakinan, Asal Hukum & Khatha'-Ikrah-Nisyan", startPage: 28, endPage: 38 },
      { label: "Bait 27–35: At-Tabi', 'Urf & Lafazh Umum", startPage: 39, endPage: 52 },
      { label: "Bait 36–49: Syarat Hukum, 'Illah, Syarat Aqad & Khatimah", startPage: 53, endPage: 70 },
    ],
  },
  {
    id: "muqorror:17-musthalah-hadits-103",
    slug: "17-musthalah-hadits-103",
    fileName: "17-musthalah-hadits-103.txt",
    publicPath: "/muqorror/17-musthalah-hadits-103.txt",
    title: "Mushthalah Al-Hadits (103 Halaman)",
    shortTitle: "Musthalah Hadits",
    author: "Syaikh Muhammad bin Shalih Al-'Utsaimin",
    subject: "Hadits 02 / Musthalah Hadits",
    subjects: ["Hadits 02 / Musthalah Hadits"],
    matchKeywords: ["musthalah", "mushthalah", "hadits 02"],
    categories: ["MTI", "SMA", "Marwah"],
    minPage: 1,
    maxPage: 103,
    totalPages: 103,
    quickSections: [
      { label: "Muqaddimah & Pembagian Khabar (Mutawatir & Ahad)", startPage: 1, endPage: 18 },
      { label: "Hadits Shahih, Hasan & Dha'if serta Syaratnya", startPage: 19, endPage: 37 },
      { label: "Sebab Tertolaknya Khabar (Maudhu', Matruk, Syadz, Munkar)", startPage: 38, endPage: 54 },
      { label: "Pembagian Khabar Berdasar Sandaran (Marfu', Mauquf, Maqthu')", startPage: 55, endPage: 74 },
      { label: "Tahammul wal Ada', Jarh wa Ta'dil & Isnad", startPage: 75, endPage: 103 },
    ],
  },
];

export function isMuqorrorBookId(bookId?: string | null): boolean {
  return typeof bookId === "string" && bookId.startsWith(MUQORROR_ID_PREFIX);
}

export function getMuqorrorById(bookId?: string | null): MuqorrorAsset | undefined {
  if (!bookId) return undefined;
  return MUQORROR_CATALOG.find((item) => item.id === bookId);
}

const byId = (id: string) => MUQORROR_CATALOG.find((item) => item.id === id);

/**
 * Precision matcher: memetakan nama mata pelajaran MTI/SMA secara tepat ke salah satu dari 16 kitab muqorror.
 * Menghindari tabrakan keyword ambigu seperti "ushul" (Ushul Tsalatsah vs Ushul Tafsir vs Ushul Fiqh)
 * atau "qawaid" (Qawaid Arba' vs Qawaid Fiqhiyyah).
 */
export function findMuqorrorForSubject(subject?: string | null): MuqorrorAsset | undefined {
  if (!subject || !subject.trim()) return undefined;
  const sub = subject.toLowerCase().trim();

  // 1. Exact match terhadap subject utama maupun daftar subjects alias resmi
  const exact = MUQORROR_CATALOG.find(
    (item) =>
      item.subject.toLowerCase() === sub ||
      item.subjects.some((s) => s.toLowerCase() === sub)
  );
  if (exact) return exact;

  // 2. Precision rule matching (urutan spesifik -> umum)
  // A. Tafsir 02 / Ushul fi At-Tafsir (cek sebelum Ushul Tsalatsah & Ushul Fiqh)
  if (
    sub.includes("tafsir 02") ||
    (sub.includes("ushul") && sub.includes("tafsir"))
  ) {
    return byId("muqorror:11-ushul-fi-at-tafsir");
  }

  // B. Ushul Fiqh / Risalah Lathifah (cek sebelum Ushul Tsalatsah)
  if (
    sub.includes("ushul fiqh") ||
    sub.includes("ilmil ushul") ||
    sub.includes("lathifah")
  ) {
    return byId("muqorror:13-risalah-lathifah");
  }

  // C. Al-Qawaid Al-Fiqhiyah / Mandzumah 49 Bait (cek sebelum Qawaid Arba')
  if (
    (sub.includes("qawaid") && sub.includes("fiq")) ||
    sub.includes("mandhumah") ||
    sub.includes("mandzumah")
  ) {
    return byId("muqorror:16-mandzumah-qawaid-fiqhiyyah-matan-49-bait");
  }

  // D. Aqidah 01 & 02: Al-Ushul Ats-Tsalatsah & Al-Qawa'id Al-Arba'
  if (
    sub.includes("aqidah 01") ||
    sub.includes("aqidah 02") ||
    sub.includes("tsalatsah") ||
    (sub.includes("qawaid") && sub.includes("arba")) ||
    sub === "aqidah"
  ) {
    return byId("muqorror:05-qawaid-arba-ushul-tsalatsah");
  }

  // E. Aqidah 03: Kitab At-Tauhid (hindari tertukar dengan Tahfidz Matan)
  if (
    sub.includes("aqidah 03") ||
    sub.includes("kitab tauhid") ||
    sub.includes("kitabut tauhid") ||
    (sub.includes("tauhid") && !sub.includes("tahfiz") && !sub.includes("tahfidz"))
  ) {
    return byId("muqorror:10-kitabut-tauhid");
  }

  // F. Aqidah 04: Kasyfu Syubhat
  if (sub.includes("aqidah 04") || sub.includes("kasyf") || sub.includes("syubhat")) {
    return byId("muqorror:15-kasyf-asy-syubhat");
  }

  // G. Aqidah 05: Al-Aqidah Al-Wasithiyyah
  if (sub.includes("aqidah 05") || sub.includes("wasithiy") || sub.includes("wasitiy")) {
    return byId("muqorror:14-wasithiyyah-matan");
  }

  // H. Hadits 02: Musthalah Hadits (cek sebelum Hadits umum)
  if (sub.includes("hadits 02") || sub.includes("musthalah") || sub.includes("mushthalah")) {
    return byId("muqorror:17-musthalah-hadits-103");
  }

  // I. Hadits 01: Ta'lim Al-Ahibb / Syarh Al-Arba'in
  if (
    sub.includes("hadits 01") ||
    sub.includes("arba'in") ||
    sub.includes("arbain") ||
    sub.includes("nawawi") ||
    sub.includes("talim") ||
    sub.includes("ahibb") ||
    sub === "hadits"
  ) {
    return byId("muqorror:06-talim-alahibb");
  }

  // J. Tafsir 01: Tafsir Al-Fatihah wa Qishar Al-Mufashshal
  if (
    sub.includes("tafsir 01") ||
    sub.includes("fatihah") ||
    sub.includes("qishar") ||
    sub.includes("mufash") ||
    sub === "tafsir"
  ) {
    return byId("muqorror:07-tafsir-fatihah-qishar-mufashshal");
  }

  // K. Sirah Nabawiyah (cek sebelum Khulashah Nahwiyah agar "Khulashah Nur Al-Yaqin" ke Sirah)
  if (
    sub.includes("sirah") ||
    sub.includes("munirah") ||
    sub.includes("nur al-yaqin") ||
    sub.includes("nabawiyah")
  ) {
    return byId("muqorror:09-syarh-munirah-sirah");
  }

  // L. Nahwu: Al-Ajurumiyyah vs Al-Khulashah An-Nahwiyah
  if (
    sub.includes("ajurumiy") ||
    sub.includes("jurumiy") ||
    sub.includes("nahwu dasar /") ||
    sub.includes("nahwu lanjutan")
  ) {
    return byId("muqorror:02-ajurumiyah");
  }

  if (
    sub.includes("khulashah") ||
    sub.includes("pengantar nahwu") ||
    sub === "nahwu"
  ) {
    return byId("muqorror:01-khulashah-nahwiyah");
  }

  // M. Sharaf: Mukhtashar 'Ilm Ash-Sharfi
  if (
    sub.includes("sharaf") ||
    sub.includes("shorf") ||
    sub.includes("tashrif") ||
    sub.includes("mukhtashar")
  ) {
    return byId("muqorror:03-mukhtashar-shorf");
  }

  // N. Fiqh Dakwah: Risalah fid Da'wah ilallah (cek sebelum Fiqh umum)
  if (sub.includes("dakwah") || sub.includes("dawah")) {
    return byId("muqorror:12-risalah-dawah");
  }

  // O. Fiqh 01–04: Manhajus Salikin
  if (
    sub.includes("manhaj") ||
    sub.includes("salikin") ||
    sub.includes("fiqh 01") ||
    sub.includes("fiqh 02") ||
    sub.includes("fiqh 03") ||
    sub.includes("fiqh 04") ||
    sub === "fiqh"
  ) {
    return byId("muqorror:08-manhajus-salikin-matan");
  }

  return undefined;
}

export function doesSubjectMatchMuqorror(
  subject?: string | null,
  asset?: MuqorrorAsset | null
): boolean {
  if (!subject || !asset) return false;
  const matched = findMuqorrorForSubject(subject);
  return matched?.id === asset.id;
}
