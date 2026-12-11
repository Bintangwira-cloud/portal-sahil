import { Syllabus, SyllabusTopic, DailyProgress } from "@/types";
import { normalizeClassName } from "@/lib/constants";

/**
 * Data Silabus Pembelajaran Perdana:
 * Nahwu - Pengantar Mempelajari Nahwu Dasar (Al-Khulashah Nahwiyah)
 * Berlaku untuk MTI Angkatan 1 & SMA Kelas 1
 */
export const SEED_NAHWU_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah & Babul Kalam",
    subTopics: ["Ta'riful Kalam", "Aqsaamul Kalam"],
    description: "Pengertian kalam dan pembagian kalam menjadi tiga: isim, fi'il, dan huruf.",
  },
  {
    meetingNo: 2,
    title: "Baabul Isim",
    subTopics: ["Ma'rifat alaamat isim", "Ism mudzakkar muannats"],
    description: "Mengenal ciri-ciri isim dan perbedaan isim mudzakkar serta muannats.",
  },
  {
    meetingNo: 3,
    title: "Tathbiq Qiraah Kitab 1",
    subTopics: ["Latihan membaca & identifikasi isim dalam matan"],
    description: "Praktek membaca teks Arab dan mengidentifikasi isim beserta tandanya.",
  },
  {
    meetingNo: 4,
    title: "Isim Mufrad, Mutsanna, Jama' & Al-Ism Al-Ma'rifah",
    subTopics: [
      "Ma'rifat Isim Mufrad, mutsanna wa jama'",
      "Al-Ism Al-Ma'rifah: Dhomir, 'Alam, Isyarah, Alif wa Lam, Mudhaf ilaa wahidin minhaa",
    ],
    description: "Pembagian isim dari segi jumlah dan pengenalan isim ma'rifah.",
  },
  {
    meetingNo: 5,
    title: "Baabul Af'aal",
    subTopics: ["Ma'rifat Alaamat Fiil", "Anwa' Af'aal Tsalatsah"],
    description: "Tanda-tanda fi'il dan pembagian fi'il menjadi tiga bagian.",
  },
  {
    meetingNo: 6,
    title: "Ta'rif Fiil Madhi, Amr wa Mudhari'",
    subTopics: ["Ta'rif Fiil Madhi", "Fiil Amr", "Fiil Mudhari'"],
    description: "Definisi dan contoh penggunaan fi'il madhi, amr, dan mudhari'.",
  },
  {
    meetingNo: 7,
    title: "Nawashib wa Jawaazim Fi'il Mudhari' & Ta'rif Hurf",
    subTopics: ["Nawashib fi'il mudhari'", "Jawaazim fi'il mudhari'", "Ta'rif Hurf"],
    description: "Faktor-faktor penashab dan penjazem fi'il mudhari' serta definisi huruf.",
  },
  {
    meetingNo: 8,
    title: "Bab Marfu'at Asma' Sab'ah",
    subTopics: ["Daftar 7 Isim yang Dimarfu'kan secara ringkas"],
    description: "Pengenalan ringkas tujuh isim yang berkedudukan marfu'.",
  },
  {
    meetingNo: 9,
    title: "Baab Faail",
    subTopics: [
      "Ta'rif Faail",
      "Aqsam Faail: Dzohir wa Mudhmar",
      "Bayaan Faail Dzohir ma'a amtsilah",
    ],
    description: "Definisi fa'il, pembagian fa'il zhahir dan mudhmar beserta contohnya.",
  },
  {
    meetingNo: 10,
    title: "Bayaan Faail Mudhmar",
    subTopics: ["Fiihi syai' min tashrif fiil madhi"],
    description: "Rincian fa'il mudhmar dan pengenalan tashrif fi'il madhi.",
  },
  {
    meetingNo: 11,
    title: "Baab Maf'ul aladzi lam yusamma Faailuhu (Naaibul Faail)",
    subTopics: [
      "Ta'rifuhu",
      "Anwa' fi'lihi madzi majhul wa mudhari' majhul",
    ],
    description: "Definisi na'ibul fa'il dan pembentukan fi'il majhul pada madhi dan mudhari'.",
  },
  {
    meetingNo: 12,
    title: "Aqsaam Naaibil Faail",
    subTopics: ["Dzohir", "Mudhmar"],
    description: "Pembagian na'ibul fa'il zhahir dan mudhmar beserta contohnya.",
  },
  {
    meetingNo: 13,
    title: "Baabul Mubtada' wal Khabar",
    subTopics: ["Ta'rif mubtada' wa khabar", "Amtsilah mubtada' wa khabar"],
    description: "Definisi mubtada' dan khabar serta contoh-contoh dasarnya.",
  },
  {
    meetingNo: 14,
    title: "Anwa' Mubtada' Qismani",
    subTopics: [
      "Dzahir",
      "Mudhmar (fiihi syai' min tashrif dhamir)",
      "Amtsilah minhuma",
    ],
    description: "Pembagian jenis mubtada' menjadi zhahir dan mudhmar.",
  },
  {
    meetingNo: 15,
    title: "Anwa' Khabar Qismani",
    subTopics: [
      "Mufrad",
      "Ghoiru Mufrad: Jar wa majrur, Dhorf wa madhruf, Jumlah fi'liyah, Jumlah ismiyah",
    ],
    description: "Pembagian khabar menjadi mufrad dan ghoiru mufrad (syibh al-jumlah & jumlah).",
  },
  {
    meetingNo: 16,
    title: "Baab Awaamil Dakhilah ala Mubtada' wal Khabar",
    subTopics: [
      "Aqsam awamil tsalatsah: Kaana, Inna, Dhonna",
      "Amal Kaana: tarfa' ism wa tanshib khabar",
    ],
    description: "Pengenalan nawasikh mubtada' khabar dan cara kerja kaana wa akhawatuha.",
  },
  {
    meetingNo: 17,
    title: "Amal Inna wa Akhawatihaa",
    subTopics: ["Amal Inna wa akhawatihaa ma'a ma'aaniha wa amtsilatiha"],
    description: "Fungsi inna wa akhawatuha (menashabkan isim dan merafakkan khabar) serta artinya.",
  },
  {
    meetingNo: 18,
    title: "Amal Dhonna wa Akhawatihaa",
    subTopics: ["Amal Dhonna wa akhawatihaa ma'a ma'aaniha wa amtsilatiha"],
    description: "Fungsi zhanna wa akhawatuha (menashabkan mubtada' dan khabar sekaligus) dan contohnya.",
  },
  {
    meetingNo: 19,
    title: "Baab Manshubat Asma'",
    subTopics: ["Dzikru sittah minha mujmalan"],
    description: "Penyebutan ringkas isim-isim yang berkedudukan manshub.",
  },
  {
    meetingNo: 20,
    title: "Baab Maf'ul Bihi",
    subTopics: [
      "Ta'rif",
      "Aqsaam",
      "Bayaan 'an Dhamir Muttashil Manshub wa Dhamir Munfashil Manshub",
    ],
    description: "Definisi maf'ul bih, pembagiannya, serta dhamir muttashil dan munfashil manshub.",
  },
  {
    meetingNo: 21,
    title: "Baab Dharfu Zaman wa Dharfu Makaan",
    subTopics: ["Ta'rif Dharf Zaman", "Ta'rif Dharf Makaan", "Amtsilah"],
    description: "Definisi keterangan waktu dan keterangan tempat beserta contohnya.",
  },
  {
    meetingNo: 22,
    title: "Baab Majruurat Asmaa'",
    subTopics: ["Dzikru tsalatsah minha mujmalan"],
    description: "Penyebutan tiga macam isim yang berkedudukan majrur secara ringkas.",
  },
  {
    meetingNo: 23,
    title: "Majrur Bilharf",
    subTopics: ["Huruf-huruf Jar dan contoh penggunaannya"],
    description: "Mendalami macam-macam huruf jar dan pengaruhnya terhadap i'rab isim.",
  },
  {
    meetingNo: 24,
    title: "Majrur Bil Idhafah",
    subTopics: ["Konsep Mudhaf dan Mudhaf Ilaih"],
    description: "Memahami struktur idhafah dan i'rab mudhaf ilaih.",
  },
  {
    meetingNo: 25,
    title: "Majrur Bit Tawaabi'",
    subTopics: ["Baab Na'at", "Baab Athaf"],
    description: "Isim yang majrur karena mengikuti kata sebelumnya (na'at dan athaf).",
  },
  {
    meetingNo: 26,
    title: "Ikhtibaar Akhir (Ujian Akhir Nahwu)",
    subTopics: ["Evaluasi Komprehensif Seluruh Bab Nahwu Dasar"],
    description: "Ujian evaluasi akhir untuk mengukur ketuntasan kompetensi dasar ilmu nahwu peserta didik.",
  },
];

/**
 * Data Silabus Pembelajaran:
 * Ilmu Nahwu Dasar - Al-Muqaddimah Al-Ajurumiyyah (1 Semester / 48 Pertemuan)
 * Berlaku untuk jenjang MTI & SMA
 */
export const SEED_AJURUMIYYAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Baabul Kalaam",
    subTopics: ["Definisi Kalam", "Pembagian Kalam (Isim, Fi'il, Huruf)", "Ciri & Tanda Masing-Masing"],
    description: "Pembahasan definisi kalam, pembagian dan penjelasan tentang isim, fi'il, dan huruf.",
  },
  {
    meetingNo: 2,
    title: "Baabul I'raab",
    subTopics: ["Definisi I'rab", "Pembagian I'rab yang 4 (Rafa', Nashab, Khafdh, Jazm)", "Pembagian I'rab untuk Isim dan Fi'il"],
    description: "Pembahasan pembagian i'raab yang 4 serta pembagiannya untuk isim dan fi'il.",
  },
  {
    meetingNo: 3,
    title: "Bab Ma'rifat 'Alamaat I'raab: Rafa' (Dhammah & Wawu)",
    subTopics: [
      "4 Tanda Rafa': Dhammah, Wawu, Alif, Nun",
      "Dhammah pada: Isim Mufrad, Jama' Taksir, Jama' Muannats Salim, Fi'il Mudhari' Shahih Akhir",
      "Wawu pada: Jama' Mudzakkar Salim & Asma' Al-Khamsah",
    ],
    description: "Tanda-tanda i'rab rafa' dengan harakat dhammah dan huruf wawu.",
  },
  {
    meetingNo: 4,
    title: "(Lanjutan) Bab Ma'rifat 'Alamaat I'raab: Rafa' (Alif & Nun)",
    subTopics: [
      "Alif pada Isim Tatsniyah",
      "Nun pada Fi'il Mudhari' bersambung Dhamir Tatsniyah, Jama', atau Muannats Mukhatabah (Al-Af'al Al-Khamsah)",
    ],
    description: "Kelanjutan tanda i'rab rafa' dengan huruf alif dan huruf nun.",
  },
  {
    meetingNo: 5,
    title: "Bab Ma'rifat 'Alamaat I'raab: Nashab (Fathah, Alif & Kasrah)",
    subTopics: [
      "5 Tanda Nashab: Fathah, Alif, Kasrah, Ya', Hadzfu Nun",
      "Fathah pada: Isim Mufrad, Jama' Taksir, Fi'il Mudhari' Kemasukan Nawashib",
      "Alif pada Asma' Al-Khamsah",
      "Kasrah pada Jama' Muannats Salim",
    ],
    description: "Tanda-tanda i'rab nashab dengan harakat fathah, huruf alif, dan harakat kasrah.",
  },
  {
    meetingNo: 6,
    title: "(Lanjutan) Bab Ma'rifat 'Alamaat I'raab: Nashab (Ya' & Hadzf Nun)",
    subTopics: [
      "Ya' pada Isim Tatsniyah & Jama' Mudzakkar Salim",
      "Membuang Huruf Nun pada Al-Af'al Al-Khamsah",
    ],
    description: "Kelanjutan tanda i'rab nashab dengan huruf ya' dan hadzfun nun.",
  },
  {
    meetingNo: 7,
    title: "Bab Ma'rifat 'Alamaat I'raab: Khafdz/Jar (Kasrah, Ya' & Fathah)",
    subTopics: [
      "3 Tanda Jar: Kasrah, Ya', Fathah",
      "Kasrah pada: Isim Mufrad Munsharif, Jama' Taksir Munsharif, Jama' Muannats Salim",
      "Ya' pada: Asma' Al-Khamsah, Isim Tatsniyah, Jama' Mudzakkar Salim",
      "Fathah pada Isim Ghairu Munsharif",
    ],
    description: "Tanda-tanda i'rab khafdz/jar pada isim dan rincian tempatnya.",
  },
  {
    meetingNo: 8,
    title: "Bab Ma'rifat 'Alamaat I'raab: Jazm (Sukun & Hadzf)",
    subTopics: [
      "2 Tanda Jazm: Harakat Sukun & Membuang Huruf",
      "Sukun pada Fi'il Mudhari' Shahih Akhir",
      "Membuang Huruf 'Illat pada Fi'il Mudhari' Mu'tal Akhir",
      "Membuang Huruf Nun pada Al-Af'al Al-Khamsah",
    ],
    description: "Tanda-tanda i'rab jazm khusus untuk fi'il mudhari'.",
  },
  {
    meetingNo: 9,
    title: "Fashl: Mu'rabaat bil Harakaat (I'rab dengan Harakat)",
    subTopics: [
      "4 Macam Kata: Isim Mufrad, Jama' Taksir, Jama' Muannats Salim, Fi'il Mudhari'",
      "Kaidah Asal: Rafa' Dhammah, Nashab Fathah, Jar Kasrah, Jazm Sukun",
      "3 Pengecualian: Jama' Muannats Salim (Nashab Kasrah), Ghairu Munsharif (Jar Fathah), Mu'tal Akhir (Jazm Hadzf)",
    ],
    description: "Kesimpulan dan kaidah umum kata-kata yang di-i'rab dengan perubahan harakat akhir.",
  },
  {
    meetingNo: 10,
    title: "Fashl: Mu'rabaat bil Huruuf (I'rab dengan Huruf)",
    subTopics: [
      "4 Macam Kata: Isim Tatsniyah, Jama' Mudzakkar Salim, Al-Asma' Al-Khamsah, Al-Af'al Al-Khamsah",
      "Isim Tatsniyah: Rafa' Alif, Nashab & Jar Ya'",
      "Jama' Mudzakkar Salim: Rafa' Wawu, Nashab & Jar Ya'",
      "Asma' Al-Khamsah: Rafa' Wawu, Nashab Alif, Jar Ya'",
      "Af'al Al-Khamsah: Rafa' Tsubut Nun, Nashab & Jazm Hadzfu Nun",
    ],
    description: "Kesimpulan dan kaidah umum kata-kata yang di-i'rab dengan perubahan huruf.",
  },
  {
    meetingNo: 11,
    title: "Baabul Af'aal (Pembagian Fi'il & Amil Nawashib)",
    subTopics: [
      "Pembagian Fi'il menjadi 3: Madhi (Mabni Fathah), Amr (Mabni Sukun/Hadzf), Mudhari' (Mu'rab)",
      "Ciri-ciri Masing-Masing Fi'il",
      "Hukum I'rab Fi'il Mudhari'",
      "10 Amil Nawashib: An, Lan, Idzan, Kay, Lam Kay, Lam Juhud, Hatta, Jawab bil Fa', Wal Wawu, Wa Aw",
    ],
    description: "Kaidah fi'il, ciri-cirinya, serta amil-amil yang menashabkan fi'il mudhari'.",
  },
  {
    meetingNo: 12,
    title: "(Lanjutan) Baabul Af'aal (Amil Jawaazim)",
    subTopics: [
      "18 Amil Jawaazim Fi'il Mudhari'",
      "Penjazem 1 Fi'il: Lam, Lamma, Alam, Alamma, Lam Amr wa Du'a, Laa Nahiyah wa Du'a",
      "Penjazem 2 Fi'il (Syarat & Jawab): In, Ma, Man, Mahma, Idzma, Ayyun, Mata, Ayyana, Aina, Anna, Haitsuma, Kaifama, Idzan fis Syi'r",
    ],
    description: "Kaidah amil penjazem fi'il mudhari' (satu kalimat dan dua kalimat syarat-jawab).",
  },
  {
    meetingNo: 13,
    title: "Baab Marfuu'at Al-Asmaa' & Baabul Faa'il",
    subTopics: [
      "Penjelasan Global 7 Isim Marfu'",
      "Definisi Faa'il (Isim Marfu' alladzi dzukira qablahu fi'luhu)",
      "Pembagian Faa'il Zhahir beserta Contohnya",
      "Pembagian Faa'il Mudhmar (12 Dhamir) beserta Contohnya",
    ],
    description: "Pengenalan 7 isim marfu' dan pendalaman kaidah fa'il zhahir serta mudhmar.",
  },
  {
    meetingNo: 14,
    title: "Baab Naaibil Faa'il (Maf'ul alladzi lam yusamma fa'iluhu)",
    subTopics: [
      "Definisi Na'ibul Faa'il",
      "Perubahan Rumus Fi'il Majhul: Fi'il Madhi (dhumm awwaluhu wa kusir ma qabla akhirih), Fi'il Mudhari' (dhumm awwaluhu wa futiha ma qabla akhirih)",
      "Pembagian Na'ibul Faa'il: Zhahir dan Mudhmar",
    ],
    description: "Kaidah na'ibul fa'il pengganti fa'il yang dibuang dan rumus pembentukan kalimat pasif/majhul.",
  },
  {
    meetingNo: 15,
    title: "Baab Al-Mubtada' wa Al-Khabar",
    subTopics: [
      "Definisi Mubtada' (Isim marfu' yang sunyi dari amil lafdzi)",
      "Definisi Khabar (Isim marfu' yang disandarkan kepada mubtada')",
      "Pembagian Mubtada': Zhahir dan Mudhmar",
      "Pembagian Khabar: Mufrad dan Ghairu Mufrad (Syibh Jumlah & Jumlah)",
    ],
    description: "Kaidah jumlah ismiyah: definisi mubtada' khabar dan ragam pembagiannya.",
  },
  {
    meetingNo: 16,
    title: "Baab 'Awaamil Ad-Daakhilah 'Ala Mubtada' wal Khabar",
    subTopics: [
      "Definisi Amil Nawasikh secara umum",
      "3 Kelompok Utama: Kaana wa Akhawatuha, Inna wa Akhawatuha, Zhanna wa Akhawatuha",
      "Pengaruh amil terhadap hukum i'rab mubtada' dan khabar",
    ],
    description: "Pengenalan kelompok perusak keaslian i'rab mubtada' dan khabar (Nawasikh).",
  },
  {
    meetingNo: 17,
    title: "Bab Kaana wa Akhawatuha",
    subTopics: [
      "Amal Kaana: Tarfa'ul Isma wa Tanshibul Khabar",
      "Macam-macam Saudarinya: Ashbaha, Amsa, Adhha, Zhalla, Baata, Shaara, Laisa",
      "Kelompok Syarat Nafi/Syibh Nafi: Ma Zaala, Ma Fati'a, Ma Infakka, Ma Bariha",
      "Kelompok Syarat Mashdariyah Zharfiyah: Ma Daama",
      "Tashrif Kaana (Madhi, Mudhari', Amr)",
    ],
    description: "Fungsi, ragam saudari Kaana, dan penerapan i'rab isim & khabar kaana.",
  },
  {
    meetingNo: 18,
    title: "Bab Inna wa Akhawatuha",
    subTopics: [
      "Amal Inna: Tanshibul Isma wa Tarfa'ul Khabar",
      "Macam-macam Saudarinya: Inna, Anna, Lakinna, Ka'anna, Laita, La'alla",
      "Makna Masing-masing: Taukid, Istidrak, Tasybih, Tamanni, Tarajji/Tawaqqu'",
    ],
    description: "Fungsi huruf nasikh Inna wa akhawatuha beserta makna dan contohnya.",
  },
  {
    meetingNo: 19,
    title: "Bab Dhonna wa Akhawatuha",
    subTopics: [
      "Amal Zhanna: Tanshibul Mubtada' wal Khabar Maf'ulaini Laha",
      "Af'alul Qulub (Keyakinan & Persangkaan): Zhannantu, Hasibtu, Khiltu, Za'amtu, Ra'aitu, 'Alimtu, Wajadtu",
      "Af'alut Tahwil (Perubahan): Ittakhadztu, Ja'altu, Sami'tu",
    ],
    description: "Kaidah fi'il yang menashabkan dua maf'ul yang asalnya adalah mubtada' dan khabar.",
  },
  {
    meetingNo: 20,
    title: "Baab An-Na't (Sifat)",
    subTopics: [
      "Definisi Na't (Sifat)",
      "Kaidah Mengikuti Man'ut: Rafa', Nashab, Khafdh, Ta'rif (Ma'rifat) dan Tankir (Nakirah)",
      "Contoh Penggunaan dalam Kalimat Arab",
    ],
    description: "Kaidah na't dan man'ut serta syarat kesesuaian sifat dalam 4 perkara.",
  },
  {
    meetingNo: 21,
    title: "Fashl: Ma'rifat wa Nakirah",
    subTopics: [
      "Penjelasan Isim Ma'rifat (5 Macam): Isim Dhamir, Isim 'Alam, Isim Mubham/Isyarah, Isim Ber-Alif Lam, Mudhaf kepada salah satunya",
      "Penjelasan Isim Nakirah (Setiap isim jenis yang berlaku umum tanpa kekhususan)",
    ],
    description: "Mendalami konsep isim ma'rifat (tertentu) dan isim nakirah (umum).",
  },
  {
    meetingNo: 22,
    title: "Baab Al-'Athaf",
    subTopics: [
      "Definisi Athaf Nasaq",
      "10 Huruf Athaf: Wawu, Fa', Tsumma, Aw, Am, Imma, Bal, Laa, Lakin, Hatta fii Ba'dhil Mawadhi'",
      "Hukum Ma'thuf mengikuti Ma'thuf 'Alaih dalam Rafa', Nashab, Khafdh, dan Jazm",
    ],
    description: "Kaidah kata sambung (athaf) dan fungsi serta hukum masing-masing huruf athaf.",
  },
  {
    meetingNo: 23,
    title: "Baab At-Taukid",
    subTopics: [
      "Definisi Taukid (Penguat)",
      "Taukid mengikuti yang dikuatkan dalam Rafa', Nashab, Khafdh, dan Ta'rif",
      "Lafadz Taukid Ma'nawi: An-Nafs, Al-'Ain, Kullu, Ajma', Tawabi' Ajma' (Akta', Abta', Absha')",
      "Taukid Lafdzi (Pengulangan Lafadz)",
    ],
    description: "Kaidah penguat makna dalam kalimat bahasa Arab.",
  },
  {
    meetingNo: 24,
    title: "Baab Al-Badal",
    subTopics: [
      "Definisi Badal (Kata Pengganti)",
      "Badal mengikuti Mubdal Minhu dalam Seluruh I'rabnya",
      "4 Macam Badal: Badal Kull min Kull, Badal Ba'dh min Kull, Badal Isytimal, Badal Ghalath",
      "Contoh-contoh Penggunaan",
    ],
    description: "Kaidah kata pengganti (badal) dan macam-macam pembagiannya.",
  },
  {
    meetingNo: 25,
    title: "Baab Manshubat Al-Asma' & Baab Al-Maf'ul Bihi",
    subTopics: [
      "Penjelasan Global 15 Isim Manshub",
      "Definisi Al-Maf'ul Bihi (Isim manshub yang dikenai perbuatan)",
      "Pembagian Maf'ul Bih Zhahir",
      "Pembagian Maf'ul Bih Mudhmar: Muttashil (12) dan Munfashil (12)",
    ],
    description: "Pengenalan isim-isim manshub dan pendalaman maf'ul bih zhahir serta mudhmar.",
  },
  {
    meetingNo: 26,
    title: "Baab Al-Mashdar (Al-Maf'ul Al-Muthlaq)",
    subTopics: [
      "Definisi Al-Mashdar (Isim manshub urutan ketiga dalam tashrif fi'il)",
      "2 Pembagian Mashdar: Lafdzi (sesuai lafadz fi'il) dan Ma'nawi (sesuai makna fi'il)",
      "Contoh Penggunaan: Qatalatuhu Qatlan, Jalastu Qu'udan",
    ],
    description: "Kaidah maf'ul muthlaq sebagai penegas perbuatan, penjelas sifat, atau hitungan.",
  },
  {
    meetingNo: 27,
    title: "Baab Dharf Zaman wa Dharf Makaan",
    subTopics: [
      "Definisi Dharf Zaman (Keterangan Waktu) dengan taqdir fii: Al-Yauma, Al-Lailata, Ghudwatan, Bukratan, Saharan, Ghadan, dll",
      "Definisi Dharf Makaan (Keterangan Tempat) dengan taqdir fii: Amama, Khalfa, Quddama, Wara'a, Fauqa, Tahta, 'Inda, Ma'a, dll",
    ],
    description: "Kaidah keterangan waktu dan tempat (maf'ul fih) yang manshub.",
  },
  {
    meetingNo: 28,
    title: "Baab Al-Haal",
    subTopics: [
      "Definisi Al-Haal (Isim manshub penjelas keadaan yang samar)",
      "Contoh-contoh Kalimat Al-Haal",
      "3 Syarat Haal: Wajib Nakirah, Wajib Ba'da Tamaamil Kalam, Shahibul Haal Wajib Ma'rifat",
    ],
    description: "Kaidah kata penjelas keadaan subjek/objek saat perbuatan terjadi beserta 3 syarat wajibnya.",
  },
  {
    meetingNo: 29,
    title: "Baab At-Tamyiz",
    subTopics: [
      "Definisi At-Tamyiz (Isim manshub penjelas dzat atau nisbah yang samar)",
      "Contoh-contoh Tamyiz: Dzat (Ukuran, Timbangan, Takaran, Bilangan) dan Nisbah (Tafasysya'a Zaidun 'Araqa)",
      "2 Syarat Tamyiz: Wajib Nakirah dan Wajib Ba'da Tamaamil Kalam",
    ],
    description: "Kaidah kata penjelas substansi yang masih samar beserta syaratnya.",
  },
  {
    meetingNo: 30,
    title: "Baabul Istitsna'",
    subTopics: [
      "Definisi dan 8 Huruf Istitsna': Illa, Ghairu, Siwaa, Suwaa, Sawaa', Khalaa, 'Adaa, Haasyaa",
      "Hukum Mustatsna bi-Illa pada Kalam Taam Mujab (Wajib Nashab)",
      "Hukum Mustatsna bi-Illa pada Kalam Taam Manfiy (Boleh Nashab atau Badal)",
      "Hukum Mustatsna bi-Illa pada Kalam Naaqish/Mufarragh (Sesuai Tuntutan Amil)",
      "Hukum Mustatsna bi-Ghair wa Akhawatuha (Majrur bil Idhafah)",
      "Hukum Mustatsna bi-Khala, 'Ada, Hasya (Boleh Nashab atau Jar)",
    ],
    description: "Kaidah kalimat pengecualian (istitsna') dan ragam hukum i'rab kata yang dikecualikan.",
  },
  {
    meetingNo: 31,
    title: "Baab Laa (Nafiyah lil Jins)",
    subTopics: [
      "Definisi Laa Nafiyah lil Jins yang beramal seperti Inna",
      "Syarat Beramal: Isim Nakirah, Mubaasyarah (langsung bersambung), Tidak Berulang",
      "Hukum jika Tidak Mubaasyarah ('Adamul Mubaasyarah): Batal amal dan wajib berulang",
      "Hukum jika Terjadi Pengulangan (Tikraar)",
    ],
    description: "Kaidah huruf Laa penafi seluruh jenis dan syarat-syarat beramalnya.",
  },
  {
    meetingNo: 32,
    title: "Baabul Munaadaa",
    subTopics: [
      "Definisi Munaadaa (Kata Panggilan)",
      "5 Jenis Munaadaa: Mufrad 'Alam, Nakirah Maqshudah, Nakirah Ghairu Maqshudah, Mudhaf, Syabih bil Mudhaf",
      "Hukum Mabni 'Ala Ma Yurfa'u Bihi tanpa tanwin: Mufrad 'Alam dan Nakirah Maqshudah",
      "Hukum Manshub Laa Ghairu: Nakirah Ghairu Maqshudah, Mudhaf, dan Syabih bil Mudhaf",
    ],
    description: "Kaidah seruan/panggilan dalam bahasa Arab serta hukum bina' serta i'rabnya.",
  },
  {
    meetingNo: 33,
    title: "Baab Al-Maf'ul min Ajlihi (Al-Maf'ul Lahu)",
    subTopics: [
      "Definisi Al-Maf'ul min Ajlihi (Isim manshub penjelas alasan/sebab terjadinya fi'il)",
      "Syarat Maf'ul Li Ajlih: Fi'il Qalbi dan Bersatu Waktu serta Fa'ilnya",
      "Contoh: Qaama Zaidun Ijlaalan Li'amrin, Qashadtuka Ibtighaa'a Ma'rufika",
    ],
    description: "Kaidah keterangan alasan atau motif perbuatan dalam kalimat bahasa Arab.",
  },
  {
    meetingNo: 34,
    title: "Baab Al-Maf'ul Ma'ah",
    subTopics: [
      "Definisi Al-Maf'ul Ma'ah (Isim manshub penjelas siapa/apa yang menyertai perbuatan ba'da Wawil Ma'iyyah)",
      "Contoh: Jaa'al Amiiru wal Jaisya, Istawal Maa'u wal Khasyabata",
      "Perbedaan Wawu 'Athaf dan Wawu Ma'iyyah",
    ],
    description: "Kaidah keterangan penyertaan dengan wawu ma'iyyah.",
  },
  {
    meetingNo: 35,
    title: "Baab Makhfudhat Al-Asmaa'",
    subTopics: [
      "3 Macam Isim yang Makhfudz/Majrur",
      "1. Makhfudz bil Harf: Macam-macam huruf jar dan huruf sumpah (qasam)",
      "2. Makhfudz bil Idhafah: Idhafah bermakna Lam (kepemilikan), Min (jenis), Fii (tempat/waktu)",
      "3. Makhfudz bit Tabi': Na'at, 'Athaf, Taukid, Badal",
    ],
    description: "Kaidah penutup seluruh isim yang berkedudukan makhfudh/majrur.",
  },
  {
    meetingNo: 36,
    title: "Ikhtibar Akhir (Ujian Evaluasi Matan Al-Ajurumiyyah)",
    subTopics: [
      "Evaluasi Komprehensif Seluruh Bab Matan Al-Ajurumiyyah",
      "Ujian Teori Kaidah Nahwu dan Ujian Lisan I'rab",
    ],
    description: "Evaluasi ketuntasan materi Matan Al-Muqaddimah Al-Ajurumiyyah.",
  },
  {
    meetingNo: 37,
    title: "Tathbiq I'rab 1: Bab Kalam & Tanda-Tanda I'rab",
    subTopics: ["Praktik I'rab Kalimat Sederhana", "Identifikasi Tanda Rafa', Nashab, Jar, Jazm pada Teks"],
    description: "Penerapan kaidah kalam dan alamat i'rab pada teks bacaan Arab.",
  },
  {
    meetingNo: 38,
    title: "Tathbiq I'rab 2: Bab Af'aal & Amil Nawashib/Jawaazim",
    subTopics: ["Praktik I'rab Fi'il Madhi, Mudhari', Amr", "I'rab Fi'il Kemasukan Huruf Penashab dan Penjazem"],
    description: "Penerapan analisa i'rab fi'il dan amil nawashib serta jawaazim dalam kalimat.",
  },
  {
    meetingNo: 39,
    title: "Tathbiq I'rab 3: Bab Fa'il & Na'ibul Fa'il",
    subTopics: ["Praktik I'rab Subjek Aktif (Fa'il)", "Praktik I'rab Subjek Pasif (Na'ibul Fa'il Zhahir & Mudhmar)"],
    description: "Praktek menganalisa struktur kalimat verbal (jumlah fi'liyah) aktif dan pasif.",
  },
  {
    meetingNo: 40,
    title: "Tathbiq I'rab 4: Bab Jumlah Ismiyah (Mubtada' & Khabar)",
    subTopics: ["Praktik I'rab Mubtada' dan Macam-macam Khabar", "Latihan I'rab Syibh Jumlah dan Jumlah sebagai Khabar"],
    description: "Praktek menganalisa struktur kalimat nominal (jumlah ismiyah) dasar dan kompleks.",
  },
  {
    meetingNo: 41,
    title: "Tathbiq I'rab 5: Bab Nawasikh (Kaana, Inna, Zhanna wa Akhawatuha)",
    subTopics: ["Latihan I'rab Isim & Khabar Kaana", "Latihan I'rab Isim & Khabar Inna", "Latihan I'rab 2 Maf'ul Zhanna"],
    description: "Praktek analisa mendalam amil nawasikh dalam ayat Al-Qur'an dan kalimat bahasa Arab.",
  },
  {
    meetingNo: 42,
    title: "Tathbiq I'rab 6: Bab Tawabi' Lil Marfu' (Na'at, Athaf, Taukid, Badal)",
    subTopics: ["Latihan Mengidentifikasi Kata Pengikut", "Praktik I'rab Sifat, Kata Sambung, Penguat, dan Pengganti"],
    description: "Praktek analisa i'rab tawabi' yang menyertai isim marfu'.",
  },
  {
    meetingNo: 43,
    title: "Tathbiq I'rab 7: Bab Maf'ul Bih, Mashdar, Dharf Zaman & Makan",
    subTopics: ["Latihan I'rab Objek Penderita", "Latihan I'rab Maf'ul Muthlaq dan Maf'ul Fih"],
    description: "Praktek analisa i'rab kelompok manshubat bagian pertama.",
  },
  {
    meetingNo: 44,
    title: "Tathbiq I'rab 8: Bab Al-Haal & At-Tamyiz",
    subTopics: ["Membedakan Al-Haal dan At-Tamyiz dalam Teks", "Latihan I'rab Penjelas Keadaan dan Penjelas Dzat"],
    description: "Praktek membedakan dan meng-i'rab kata hal dan tamyiz pada teks Arab gundul.",
  },
  {
    meetingNo: 45,
    title: "Tathbiq I'rab 9: Bab Istitsna', Laa, Munada, Maf'ul Lahu & Ma'ah",
    subTopics: ["Latihan I'rab Kalimat Pengecualian", "Latihan I'rab Kata Seru dan Keterangan Penyertaan"],
    description: "Praktek analisa i'rab kelompok manshubat bagian kedua.",
  },
  {
    meetingNo: 46,
    title: "Tathbiq I'rab 10: Bab Makhfudhat Al-Asma' & Idhafah",
    subTopics: ["Latihan I'rab Mudhaf dan Mudhaf Ilaih", "Latihan I'rab Isim Majrur karena Huruf dan Tabi'"],
    description: "Praktek analisa struktur kepemilikan (idhafah) dan kata-kata majrur.",
  },
  {
    meetingNo: 47,
    title: "Muroja'ah Kubro & Simulasi Ujian Akhir Semester",
    subTopics: ["Review Komprehensif Seluruh Kaidah Nahwu Dasar", "Simulasi Pengerjaan Soal I'rab & Tanya Jawab"],
    description: "Pendalaman akhir seluruh bab kaidah nahwu sebagai pemantapan sebelum imtihan.",
  },
  {
    meetingNo: 48,
    title: "Imtihan Niha'i / Ujian Akhir Semester (UAS) Nahwu Dasar",
    subTopics: ["Ujian Akhir Semester Tulis & Lisan", "Penilaian Akhir Capaian Kompetensi Kurikulum"],
    description: "Ujian Akhir Semester resmi untuk menentukan kelulusan kompetensi Nahwu Dasar Matan Al-Ajurumiyyah.",
  },
];

/**
 * Data Silabus Pembelajaran Adab:
 * Ta'dzimul Ilmi (Syaikh Shalih bin Abdillah bin Hamad Al-Ushoimi)
 * 1 Modul / 7 Pertemuan (Mencakup 20 Ma'aqid / Simpul Pengagungan Ilmu)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_TADZIMUL_ILMI_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah & Simpul 1-3: Wadah Ilmu, Ikhlas Niat, dan Fokus Semangat",
    subTopics: [
      "Muqaddimah: Kemuliaan ilmu syar'i & kadar ilmu sesuai pengagungan di hati",
      "Simpul 1: Membersihkan hati sebagai wadah ilmu",
      "Simpul 2: Mengikhlaskan niat didalam menuntut ilmu",
      "Simpul 3: Memfokuskan semangat didalam ilmu",
    ],
    description:
      "Urgensi mempelajari 20 adab ilmu, kebersihan hati dari kotoran syahwat dan syubhat, keutamaan serta beratnya menjaga niat ikhlas, dan kiat memfokuskan himmah tholabul ilmi.",
  },
  {
    meetingNo: 2,
    title: "Simpul 4-6: Al-Qur'an & Sunnah, Menempuh Jalan Ilmu, dan Skala Prioritas",
    subTopics: [
      "Simpul 4: Mengarahkan semangat ilmu kepada Al-Qur'an dan As-Sunnah",
      "Simpul 5: Menempuh jalan yang mengantarkan kepada ilmu (Thariq Ilmi)",
      "Simpul 6: Memperhatikan cabang ilmu dan mendahulukan cabang terpenting",
    ],
    description:
      "Al-Qur'an dan As-Sunnah sebagai sumber ilmu syar'i, hakikat metode yang benar dalam menuntut ilmu, serta seni tadarruj dengan mendahulukan ilmu fardhu 'ain dan cabang terpenting.",
  },
  {
    meetingNo: 3,
    title: "Simpul 7-9: Bersegera di Usia Muda, Tadarruj (Perlahan), dan Sabar",
    subTopics: [
      "Simpul 7: Bersegera menuntut ilmu dan memaksimalkan usia muda",
      "Simpul 8: Perlahan-lahan dalam menuntut ilmu dan tidak terburu-buru",
      "Simpul 9: Bersabar dalam ilmu; baik mempelajarinya maupun mengajarkannya",
    ],
    description:
      "Memaksimalkan masa muda dan bahaya menunda-nunda (taswif), prinsip tadarruj/bertahap vs bahaya terburu-buru materi berat sebelum dasar, serta hakikat kesabaran thalibul ilmi.",
  },
  {
    meetingNo: 4,
    title: "Simpul 10-12: Menetapi Adab, Menjaga Muru'ah, dan Memilih Sahabat Shalih",
    subTopics: [
      "Simpul 10: Menetapi adab-adab didalam ilmu",
      "Simpul 11: Menjaga ilmu dari hal yang merusaknya (menjaga kehormatan & marwah)",
      "Simpul 12: Memilih sahabat yang shalih dalam menuntut ilmu",
    ],
    description:
      "Urgensi dan riwayat salaf tentang menetapi adab, menjaga ilmu dari perusak muru'ah dan kehormatan diri, serta kiat memilih teman bergaul yang shalih dalam tholabul ilmi.",
  },
  {
    meetingNo: 5,
    title: "Simpul 13-15: Hafalan/Mudzakarah, Memuliakan Ulama, dan Ruju' ke Pakarnya",
    subTopics: [
      "Simpul 13: Mengerahkan upaya untuk menghafal, mudzakarah, dan bertanya",
      "Simpul 14: Memuliakan ahlu ilmi (para ulama & ustadz pengajar)",
      "Simpul 15: Mengembalikan kesulitan dan fitnah kepada pakarnya (ulama)",
    ],
    description:
      "Pentingnya menghafal, mudzakarah, dan bertanya, memuliakan ahlul ilmi serta menyikapi kekeliruan mereka secara syar'i, dan 3 jenis manusia saat menghadapi fitnah kejadian besar.",
  },
  {
    meetingNo: 6,
    title: "Simpul 16-18: Memuliakan Majelis/Kitab, Membela Ilmu, dan Adab Bertanya",
    subTopics: [
      "Simpul 16: Memuliakan majelis ilmu dan kitab-kitab ilmu",
      "Simpul 17: Membela kehormatan dan kemuliaan ilmu syar'i",
      "Simpul 18: Menjaga sikap dan tata krama dalam bertanya kepada ahli ilmu",
    ],
    description:
      "Adab duduk di halaqah ilmu dan perlakuan hormat terhadap kitab, membela kehormatan ilmu saat disalahgunakan, serta etika mulia dalam mengajukan pertanyaan kepada guru/ulama.",
  },
  {
    meetingNo: 7,
    title: "Simpul 19-20: Mencintai Ilmu, Menjaga Waktu & Imtihan Akhir",
    subTopics: [
      "Simpul 19: Mencintai ilmu sepenuh hati hingga meraih kelezatannya",
      "Simpul 20: Menjaga dan memaksimalkan waktu demi ilmu",
      "Khatimah: Nasihat Ibnul Qayyim tentang jalan meraih ilmu",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Kitab Ta'dzimul Ilmi",
    ],
    description:
      "Puncak kecintaan pada ilmu, manajemen waktu salafush shalih, nasihat pamungkas Ibnul Qayyim tentang jalan meraih ilmu, dan evaluasi akhir/imtihan pemahaman kitab Ta'dzimul Ilmi.",
  },
];

/**
 * Data Silabus Pembelajaran Aqidah:
 * Tsalatsatul Ushul wa Adillatuhaa (Syaikh Muhammad bin Abdil Wahhab)
 * 13 Pertemuan (Mengenal Allah, Agama Islam, dan Nabi Muhammad ﷺ beserta Dalil-dalilnya)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_USHUL_TSALATSAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah 1 & 2 serta Mengenal Hakikat Al-Hanifiyyah (Millah Ibrahim)",
    subTopics: [
      "Mukaddimah 1: Empat Masalah Pokok (Ilmu, Amal, Dakwah, Sabar) & Surat Al-Ashr",
      "Mukaddimah 2: Tiga Perkara Wajib bagi Setiap Muslim & Larangan Berwala' pada Musuh Allah",
      "Hakikat Al-Hanifiyyah: Millah Ibrahim & Tujuan Penciptaan Jin dan Manusia",
    ],
    description:
      "Penjelasan tentang ilmu, amal, dakwah, dan sabar, 3 hal penting terkait pengesaan Allah dalam peribadahan, serta hakikat Millah Ibrahim yang hanif.",
  },
  {
    meetingNo: 2,
    title: "Pokok Pertama: Ma'rifatullah (Mengenal Allah, Makna Rabb & Jenis Ibadah)",
    subTopics: [
      "Siapakah Tuhan Kita & Bagaimana Mengenal-Nya melalui Ayat Kauniyah dan Syar'iyyah",
      "Makna Ar-Rabb & Konsekuensi Tauhid Rububiyyah terhadap Uluhiyyah",
      "Pengenalan Berbagai Macam Ibadah yang Diperintahkan Allah",
    ],
    description:
      "Mengenal Allah melalui tanda-tanda kebesaran dan makhluk-Nya, memahami bahwa Sang Pencipta semata yang berhak diibadahi, serta ragam ibadah syar'i.",
  },
  {
    meetingNo: 3,
    title: "Dalil-Dalil Rinci Jenis Ibadah (Doa, Khauf, Raja', Tawakkal, Dzabh, Nadzr, dll)",
    subTopics: [
      "Dalil Do'a, Khauf (Takut), dan Raja' (Harap)",
      "Dalil Tawakkal, Raghbah, Rahbah, dan Khusyu'",
      "Dalil Inabah, Isti'anah, Isti'adzah, Istighatsah, Dzabh (Sembelihan), dan Nadzar",
    ],
    description:
      "Penjelasan mendalam disertai dalil-dalil Al-Qur'an seputar berbagai jenis ibadah lahir dan batin, serta bahaya memalingkan salah satu ibadah kepada selain Allah.",
  },
  {
    meetingNo: 4,
    title: "Pokok Kedua: Ma'rifatu Dinil Islam - Martabatul Islam & Kalimat Tauhid",
    subTopics: [
      "Makna dan Definisi Islam (Tunduk, Taat, Berlepas Diri dari Syirik)",
      "Mengenal Dalil Rukun Islam yang Lima (Arkanul Islam)",
      "Hakikat Kalimat Tauhid 'Laa Ilaaha Illallah' serta 2 Rukunnya (Nafy & Itsbat)",
    ],
    description:
      "Definisi Islam, dalil arkanul Islam, serta kandungan kalimat tauhid Laa Ilaaha Illallah dengan rukun peniadaan (nafy) dan penetapan (itsbat) dari ayat Al-Qur'an.",
  },
  {
    meetingNo: 5,
    title: "Makna Syahadat Muhammad Rasulullah & Dalil Rukun Islam Lainnya",
    subTopics: [
      "Dalil Al-Qur'an tentang Syahadat Muhammad adalah Utusan Allah",
      "Makna dan Konsekuensi Syahadat Muhammad Rasulullah",
      "Dalil-Dalil Al-Qur'an tentang Shalat, Zakat, Puasa, dan Ibadah Haji",
    ],
    description:
      "Kewajiban menaati perintah dan membenarkan kabar dari Rasulullah ﷺ, serta dalil Al-Qur'an pensyariatan shalat, zakat, puasa Ramadhan, dan haji.",
  },
  {
    meetingNo: 6,
    title: "Martabat Kedua & Ketiga: Al-Iman (6 Rukun) dan Al-Ihsan (1 Rukun)",
    subTopics: [
      "Definisi Iman, Cabang-cabangnya, serta Rincian 6 Rukun Iman",
      "Dalil-Dalil Al-Qur'an dan As-Sunnah tentang Keenam Rukun Iman",
      "Definisi Ihsan, 1 Rukun Ihsan, dan Dalil dari Al-Qur'an",
    ],
    description:
      "Tingkatan kedua yaitu iman dan rukun-rukunnya, serta tingkatan puncak ihsan (beribadah seakan-akan melihat Allah, atau meyakini Allah senantiasa melihat kita).",
  },
  {
    meetingNo: 7,
    title: "Syarah Lengkap Hadits Jibril 'Alaihissalam",
    subTopics: [
      "Riwayat Dialog Malaikat Jibril dan Rasulullah ﷺ di Hadapan Para Sahabat",
      "Penjelasan Integrasi 3 Tingkatan Agama (Islam, Iman, Ihsan)",
      "Tanda-Tanda Hari Kiamat (Asyroth As-Sa'ah) dalam Hadits Jibril",
    ],
    description:
      "Kajian tuntas hadits Jibril riwayat Umar bin Khaththab yang menjadi ummus sunnah dalam merangkum seluruh pokok agama Islam, cabang iman, dan puncak ihsan.",
  },
  {
    meetingNo: 8,
    title: "Pokok Ketiga: Ma'rifatu Nabiyyina Muhammad ﷺ (Nasab, Usia & Awal Diutus)",
    subTopics: [
      "Nasab Mulia Nabi Muhammad ﷺ, Tempat Lahir di Makkah, dan Usia Beliau",
      "Awal Mula Diangkat sebagai Nabi (Iqra') dan sebagai Rasul (Al-Muddatstsir)",
      "Penjelasan Ayat-Ayat Pembuka Surat Al-Muddatstsir",
    ],
    description:
      "Mengenal silsilah nasab Nabi ﷺ hingga Nabi Ismail dan Ibrahim, fase kenabian dan kerasulan, serta perintah memperingatkan manusia dari kesyirikan.",
  },
  {
    meetingNo: 9,
    title: "Dakwah Nabi ﷺ Periode Makkah (10 Tahun) & Peristiwa Hijrah",
    subTopics: [
      "Dakwah Tauhid di Makkah Selama 10 Tahun Pertama",
      "Peristiwa Isra' Mi'raj dan Kewajiban Shalat 5 Waktu",
      "Perintah Hijrah dari Negeri Syirik ke Negeri Islam & Dalil-dalil Hijrah",
    ],
    description:
      "Perjuangan dakwah tauhid tanpa henti di Makkah, mukjizat Isra' Mi'raj, serta kewajiban dan dalil hijrah yang tetap berlaku bagi umat Islam hingga hari kiamat.",
  },
  {
    meetingNo: 10,
    title: "Dakwah Nabi ﷺ Periode Madinah & Penyempurnaan Syariat",
    subTopics: [
      "Fase Madinah: Pembentukan Masyarakat Islam Berdasarkan Wahyu",
      "Pensyariatan Zakat, Puasa, Haji, Adzan, dan Jihad Fii Sabilillah",
      "Penegakan Amar Ma'ruf Nahi Munkar dan Hukum-Hukum Islam Lainnya",
    ],
    description:
      "Perkembangan dakwah Islam di Madinah selama 10 tahun, pensyariatan ibadah-ibadah agung, hukum kemasyarakatan, serta penyebaran Islam ke seluruh penjuru.",
  },
  {
    meetingNo: 11,
    title: "Kesempurnaan Agama, Wafatnya Nabi ﷺ, & Keimanan Hari Berbangkit (Al-Ba'ts)",
    subTopics: [
      "Dalil Sempurnanya Agama Islam & Wafatnya Rasulullah ﷺ",
      "Kepastian Hari Berbangkit Setelah Kematian (Al-Ba'ts)",
      "Hisab, Mizan, Surga dan Neraka, serta Kufurnya Pengingkar Hari Kebangkitan",
    ],
    description:
      "Penjelasan bahwa agama Islam telah sempurna, kewafatan beliau sementara risalah tetap abadi, serta dalil qath'i kebangkitan dari kubur dan hisab amal.",
  },
  {
    meetingNo: 12,
    title: "Kerasulan Nabi Nuh hingga Nabi Muhammad ﷺ & Kesatuan Dakwah Para Rasul",
    subTopics: [
      "Pengutusan Para Rasul Membawa Kabar Gembira dan Peringatan",
      "Rasul Pertama (Nabi Nuh 'Alaihissalam) hingga Penutup Para Rasul (Nabi Muhammad ﷺ)",
      "Inti Dakwah Seluruh Rasul: Memerintahkan Tauhid & Melarang Thaghut (An-Nahl: 36)",
    ],
    description:
      "Hujjah Allah atas hamba-Nya lewat para rasul, kesatuan risalah nubuwwah dalam menegakkan peribadahan hanya kepada Allah dan menjauhi thaghut.",
  },
  {
    meetingNo: 13,
    title: "Penjelasan Thaghut, 5 Pembesar Thaghut, & Imtihan Akhir",
    subTopics: [
      "Makna Thaghut & Urgensi Kufur kepada Thaghut Sebelum Beriman",
      "5 Tokoh Pembesar Thaghut (Ru'usuth Thaghut Al-Khamsah)",
      "Hakikat Al-'Urwatul Wutsqa (Pegangan Tali yang Amat Kuat)",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Kitab Tsalatsatul Ushul wa Adillatuhaa",
    ],
    description:
      "Kajian tentang definisi thaghut, 5 pembesarnya (Iblis, yang disembah dan ridha, pemanggil sesembahan, pengaku ilmu ghaib, yang berhukum bukan hukum Allah), serta ujian akhir capaian kurikulum.",
  },
];

/**
 * Data Silabus Pembelajaran Aqidah:
 * Al-Qawa'id Al-Arba' (Syaikh Muhammad bin Abdil Wahhab)
 * 5 Pertemuan (4 Kaidah Utama Seputar Hakikat Tauhid dan Kesyirikan)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_QAWAID_ARBA_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Mukaddimah Pertama: Doa Guru, 3 Tanda Bahagia, & Hakikat Al-Hanifiyyah",
    subTopics: [
      "Do'a Penulis bagi Penuntut Ilmu & Tiga Tanda Kebahagiaan Seorang Hamba",
      "Mengenal Hakikat Millah Ibrahim (Al-Hanifiyyah) yang Murni",
      "Tujuan Utama Penciptaan Jin dan Manusia (Ibadah Semata kepada Allah)",
    ],
    description:
      "Urgensi mendoakan murid, 3 pilar kebahagiaan hamba (syukur, sabar, istighfar), serta hakikat beribadah dengan ikhlas memurnikan ketaatan kepada Allah.",
  },
  {
    meetingNo: 2,
    title: "Mukaddimah Kedua & Kaidah Pertama: Tauhid Rububiyyah Tidak Memasukkan ke dalam Islam",
    subTopics: [
      "Perumpamaan Syirik Merusak Ibadah Sebagaimana Hadats Membatalkan Thaharah",
      "Kaidah Pertama: Kafir Quraisy Mengakui Allah Sebagai Pencipta & Pengatur (Tauhid Rububiyyah)",
      "Tauhid Uluhiyyah sebagai Pembeda Utama Hakiki Seseorang Masuk ke dalam Islam",
    ],
    description:
      "Bahaya syirik yang menggugurkan seluruh amal ibadah, serta dalil bahwa sekadar mengakui Allah sebagai pencipta dan pemberi rezeki tidak cukup tanpa tauhid uluhiyyah.",
  },
  {
    meetingNo: 3,
    title: "Kaidah Kedua: Syubhat Kaum Musyrikin Mencari Pendekatan (Qurbah) & Syafa'at",
    subTopics: [
      "Kaidah Kedua: Alasan Musyrikin Menyembah Berhala demi Mendekatkan Diri & Mencari Syafa'at",
      "Bantahan Al-Qur'an terhadap Syubhat Qurbah (Az-Zumar: 3) dan Syafa'at (Yunus: 18)",
      "Hakikat Syafa'at: Pembagian Syafa'at Manfiyyah (Tertolak) dan Musthatsbatat (Diterima)",
    ],
    description:
      "Membongkar syubhat kaum musyrikin yang menjadikan orang shalih sebagai perantara doa, serta rincian dua syarat mutlak syafa'at yang diridhai Allah.",
  },
  {
    meetingNo: 4,
    title: "Kaidah Ketiga: Nabi ﷺ Memerangi Musyrikin Tanpa Membedakan Sesembahan Mereka",
    subTopics: [
      "Kaidah Ketiga: Keberagaman Objek Sesembahan Kaum Musyrikin Klasik",
      "Dalil Musyrikin Penyembah Malaikat, Nabi (Isa 'alaihissalam), Orang Shalih (Latta), Pohon/Batu, Matahari/Bulan",
      "Perintah Nabi ﷺ Memerangi Seluruh Kesyirikan Tanpa Membedakan Jenis Sesembahan",
    ],
    description:
      "Bantahan tuntas bahwa syirik bukan hanya menyembah batu atau patung, melainkan memalingkan ibadah kepada makhluk mana pun (baik nabi, wali, malaikat, maupun benda mati).",
  },
  {
    meetingNo: 5,
    title: "Kaidah Keempat: Kesyirikan Kontemporer Lebih Parah dari Masa Lalu & Imtihan Akhir",
    subTopics: [
      "Kaidah Keempat: Musyrikin Dahulu Ikhlas Saat Genting vs Musyrikin Masa Kini yang Syirik Setiap Saat",
      "Fenomena Kesyirikan Modern dan Sikap Tegas Penuntut Ilmu",
      "Khatimah: Kesimpulan Risalah Al-Qawa'id Al-Arba'",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Kitab Al-Qawa'id Al-Arba'",
    ],
    description:
      "Penjelasan dalil Surat Al-'Ankabut: 65 mengenai ikhlasnya musyrikin klasik di laut saat gelombang badai dibanding kemusyrikan terus-menerus di zaman ini, diakhiri dengan evaluasi imtihan akhir.",
  },
];

/**
 * Data Silabus Pembelajaran Aqidah:
 * Kitabut Tauhid (Al-Imam Muhammad bin Abdil Wahhab)
 * 33 Pertemuan (Mencakup 67 Bab Tauhid Uluhiyah, Syirik Akbar, Syirik Ashghar, hingga Asma' wa Sifat)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_KITABUT_TAUHID_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Bab 1 & 2: Hakikat & Kedudukan Tauhid serta Keutamaannya Penggugur Dosa",
    subTopics: [
      "Bab 1: Hakikat dan Kedudukan Tauhid, Hikmah Penciptaan Jin dan Manusia",
      "Bab 2: Keistimewaan Tauhid yang Agung dan Dosa-Dosa yang Diampuni Karenanya",
    ],
    description:
      "Tafsir tauhid ibadah, pengutusan para rasul untuk tauhid, serta luasnya ampunan dan karunia Allah bagi ahlut tauhid yang tidak berbuat syirik.",
  },
  {
    meetingNo: 2,
    title: "Bab 3 & 4: Masuk Surga Tanpa Hisab & Kewajiban Takut terhadap Syirik",
    subTopics: [
      "Bab 3: Pemurnian Tauhid (Tahqiqut Tauhid) Berbuah Masuk Surga Tanpa Hisab & Adzab",
      "Bab 4: Kewajiban Khauf terhadap Syirik, Doa Nabi Ibrahim, & Bahaya Riya'",
    ],
    description:
      "Karakteristik 70.000 hamba tanpa hisab (tawakkal mutlak), serta bahaya syirik besar dan syirik kecil (riya') yang paling ditakuti Rasulullah ﷺ atas umatnya.",
  },
  {
    meetingNo: 3,
    title: "Bab 5 & 6: Dakwah kepada Syahadat 'Laa Ilaaha Illallah' & Makna Hakikinya",
    subTopics: [
      "Bab 5: Dakwah Tauhid adalah Jalannya Pengikut Rasulullah ﷺ dengan Ikhlas & Bashirah",
      "Bab 6: Tafsir Makna Tauhid dan Syahadat Laa Ilaaha Illallah dari Ayat-Ayat Al-Qur'an",
    ],
    description:
      "Kewajiban mendakwahkan tauhid sebagai prioritas utama, keharusan ikhlas tanpa tendensi pribadi, serta memahami hakikat peniadaan sesembahan dan penetapan ibadah.",
  },
  {
    meetingNo: 4,
    title: "Bab 7 & 8: Syirik Memakai Gelang/Benang Penolak Bala' serta Hukum Ruqyah & Tamimah",
    subTopics: [
      "Bab 7: Keharaman Memakai Gelang, Benang, dan Sejenisnya untuk Penangkal Bahaya",
      "Bab 8: Hukum Ruqyah Syar'iyyah vs Syirkiyyah, Tamimah (Jimat), Tiwalah, & Tali Busur",
    ],
    description:
      "Larangan keras jimat penangkal bala', bahaya ketergantungan hati pada benda, rincian ruqyah yang dibolehkan (Al-Qur'an & As-Sunnah), serta keutamaan memutus jimat.",
  },
  {
    meetingNo: 5,
    title: "Bab 9 & 10: Tabarruk Terlarang pada Pohon/Batu serta Larangan Menyembelih untuk Selain Allah",
    subTopics: [
      "Bab 9: Larangan Mencari Berkah (Tabarruk) pada Bebatuan dan Pepohonan (Kisah Dzatu Anwath)",
      "Bab 10: Menyembelih Hewan Bukan karena Allah adalah Syirik Akbar yang Dilaknat",
    ],
    description:
      "Bantahan tabarruk jahiliyah pada pohon/batu keramat, serta ancaman laknat Allah bagi orang yang mempersembahkan sembelihan kepada jin atau kuburan.",
  },
  {
    meetingNo: 6,
    title: "Bab 11 & 12: Larangan Menyembelih di Tempat Maksiat serta Hukum Nadzar untuk Selain Allah",
    subTopics: [
      "Bab 11: Larangan Menyembelih karena Allah di Lokasi Upacara Kesyirikan atau Perayaan Jahiliyah",
      "Bab 12: Bernadzar untuk Selain Allah adalah Syirik & Keharaman Menunaikan Nadzar Maksiat",
    ],
    description:
      "Prinsip saddudz dzari'ah menjauhi kemiripan dengan kaum musyrikin, serta kedudukan nadzar sebagai ibadah yang wajib hanya ditujukan kepada Allah semata.",
  },
  {
    meetingNo: 7,
    title: "Bab 13 & 14: Meminta Perlindungan (Isti'adzah) & Berdoa (Istighatsah) kepada Selain Allah",
    subTopics: [
      "Bab 13: Meminta Perlindungan kepada Jin/Makhluk Halus adalah Syirik Besar (Surat Al-Jin: 6)",
      "Bab 14: Berdo'a dan Memohon Pertolongan (Istighatsah) kepada Selain Allah adalah Kemusyrikan",
    ],
    description:
      "Kewajiban memurnikan isti'adzah dan istighatsah hanya kepada Allah, serta ketidakberdayaan makhluk untuk mendatangkan manfaat atau menolak madharat.",
  },
  {
    meetingNo: 8,
    title: "Bab 15 & 16: Ibadah Hak Mutlak Allah & Ketundukan Para Malaikat di Hadapan-Nya",
    subTopics: [
      "Bab 15: Bantahan terhadap Sesembahan Batil yang Tak Berdaya dan Tak Mampu Menciptakan",
      "Bab 16: Kedahsyatan Rasa Takut Para Malaikat Perkasa saat Mendengar Firman Allah (Saba': 23)",
    ],
    description:
      "Kebatilan syirik dari akarnya karena sesembahan selain Allah sangat lemah, serta pengakuan bahwa para malaikat yang perkasa pun sujud ketakutan kepada Allah.",
  },
  {
    meetingNo: 9,
    title: "Bab 17 & 18: Hakikat Syafa'at Syar'iyyah & Hidayah Semata di Tangan Allah",
    subTopics: [
      "Bab 17: Pembagian Syafa'at Manfiyyah (Syirik) dan Syafa'at Mutsbatah (Izin Allah & Ahli Tauhid)",
      "Bab 18: Nabi ﷺ Tidak Dapat Memberi Hidayah Kecuali dengan Kehendak Allah (Kisah Abu Thalib)",
    ],
    description:
      "Bantahan atas pencarian syafa'at syirik kepada makhluk, syarat-syarat syafa'at yang diridhai Allah, serta hakikat bahwa hidayah taufiq mutlak milik Allah semata.",
  },
  {
    meetingNo: 10,
    title: "Bab 19 & 20: Bahaya Sikap Ghuluw terhadap Orang Shalih & Larangan Ibadah di Kuburan",
    subTopics: [
      "Bab 19: Sikap Berlebih-lebihan (Ghuluw) Asal Mula Kemusyrikan Kaum Nabi Nuh",
      "Bab 20: Larangan Membangun Masjid di Sisi Kuburan & Larangan Rupaka/Gambar Makhluk Bernyawa",
    ],
    description:
      "Jerat tipu daya iblis mengkultuskan orang shalih hingga menjadikannya sesembahan, serta ketegasan syariat melarang mendirikan masjid di atas kuburan orang shalih.",
  },
  {
    meetingNo: 11,
    title: "Bab 21 & 22: Kuburan Menjadi Berhala & Kesungguhan Rasulullah ﷺ Menjaga Tauhid",
    subTopics: [
      "Bab 21: Ghuluw terhadap Kuburan Menyebabkannya Menjadi Berhala (Doa Nabi: 'Allahumma Laa Taj'al Qabri Watsana')",
      "Bab 22: Upaya Sungguh-sungguh Rasulullah ﷺ Menutup Setiap Celah yang Menuju Syirik (Saddudz Dzari'ah)",
    ],
    description:
      "Peringatan agar tidak mengkeramatkan kuburan, serta perjuangan Rasulullah ﷺ memproteksi umatnya dari segala bentuk wacana dan sarana kemusyrikan.",
  },
  {
    meetingNo: 12,
    title: "Bab 23 & 24: Ramalan Penyembahan Berhala di Umat Ini & Hukum Sihir",
    subTopics: [
      "Bab 23: Nubuat Rasulullah ﷺ tentang Terjadinya Penyembahan Berhala di Kalangan Umat Ini",
      "Bab 24: Hukum Sihir: Keharaman Mutlak Sihir dan Vonis Kafir bagi Pelakunya (Al-Baqarah: 102)",
    ],
    description:
      "Peringatan bahwa sebagian umat ini akan meniru ahli kitab menyembah thaghut dan kuburan, serta ketegasan hukum bahwa praktik sihir adalah kekafiran.",
  },
  {
    meetingNo: 13,
    title: "Bab 25 & 26: Aneka Macam Sihir serta Larangan Mendatangi Dukun dan Tukang Ramal",
    subTopics: [
      "Bab 25: Macam-Macam Sihir: 'Iyafah, Tharq, Thiyarah, Nujum, Buhul Sihir, dan Namimah",
      "Bab 26: Hukum Mendatangi Dukun/Tukang Ramal (Tidak Diterima Shalat 40 Hari hingga Kufur)",
    ],
    description:
      "Rincian aneka perbuatan tergolong sihir, serta ancaman keras tidak dapat bersatunya iman kepada Al-Qur'an dengan kepercayaan kepada dukun dan paranormal.",
  },
  {
    meetingNo: 14,
    title: "Bab 27 & 28: Hukum Nusyrah (Obat Sihir) & Larangan Tathayyur (Menganggap Sial)",
    subTopics: [
      "Bab 27: Nusyrah Syaithaniyyah (Mengobati Sihir dengan Sihir) vs Nusyrah Syar'iyyah (Ruqyah)",
      "Bab 28: Tathayyur/Thiyarah Termasuk Syirik, Cara Menepis Thiyarah, & Tawakkal",
    ],
    description:
      "Perbedaan pengobatan sihir yang halal dan haram, serta larangan beranggapan sial karena melihat burung, angka, atau hari tertentu beserta doa penangkalnya.",
  },
  {
    meetingNo: 15,
    title: "Bab 29 & 30: Ilmu Nujum (Astrologi/Zodiak) & Menisbatkan Turunnya Hujan kepada Bintang",
    subTopics: [
      "Bab 29: Tiga Hikmah Penciptaan Bintang Menurut Al-Qur'an vs Kebatilan Ramalan Zodiak",
      "Bab 30: Kufur Ni'mat Menisbatkan Hujan kepada Bintang (Al-Istisqa' bil Anwa')",
    ],
    description:
      "Kedudukan bintang sebagai hiasan langit, pelempar setan, dan petunjuk arah, serta celaan atas keyakinan bahwa peredaran bintang yang mendatangkan hujan.",
  },
  {
    meetingNo: 16,
    title: "Bab 31 & 32: Memurnikan Cinta (Mahabbah) & Rasa Takut (Khauf) Hanya kepada Allah",
    subTopics: [
      "Bab 31: Menyetarakan Cinta Makhluk dengan Cinta kepada Allah adalah Syirik Akbar (Al-Baqarah: 165)",
      "Bab 32: Kewajiban Memurnikan Khauf Hanya kepada Allah & Macam-Macam Rasa Takut",
    ],
    description:
      "Kewajiban mendahulukan cinta kepada Allah dan Rasul-Nya di atas dunia seisinya, serta memurnikan rasa takut ibadah hanya kepada Allah Yang Maha Kuasa.",
  },
  {
    meetingNo: 17,
    title: "Bab 33 & 34: Kewajiban Tawakkal & Larangan Merasa Aman dari Maksiat / Putus Asa",
    subTopics: [
      "Bab 33: Tawakkal sebagai Syarat Sah Keimanan & Tanda Mukminin Sejati",
      "Bab 34: Merasa Aman dari Makar Allah dan Berputus Asa dari Rahmat-Nya adalah Dosa Besar",
    ],
    description:
      "Hakikat tawakkal yang menggabungkan sandaran hati dan ikhtiar syar'i, serta keharusan menyeimbangkan rasa takut (khauf) dan pengharapan (raja').",
  },
  {
    meetingNo: 18,
    title: "Bab 35 & 36: Sabar terhadap Takdir Pahit Bagian dari Iman & Bahaya Riya'",
    subTopics: [
      "Bab 35: Keutamaan Sabar atas Takdir Allah, Larangan Niyahah (Meratap), & Ridha atas Musibah",
      "Bab 36: Bahaya Riya' Menggugurkan Amal Ibadah & Rincian Syirik Kecil",
    ],
    description:
      "Sabar sebagai pembuktian iman atas qadha dan qadar Allah, serta bahaya riya' dan sum'ah yang merusak keikhlasan ibadah seorang hamba.",
  },
  {
    meetingNo: 19,
    title: "Bab 37 & 38: Beramal demi Dunia (Syirik Niat) & Bahaya Mentaati Maksiat Penguasa/Ulama",
    subTopics: [
      "Bab 37: Ancaman bagi Orang yang Menjadikan Ibadah Akhirat demi Keuntungan Duniawi",
      "Bab 38: Menjadikan Ulama/Umara' sebagai Pembuat Hukum Tandingan (At-Taubah: 31)",
    ],
    description:
      "Meluruskan niat ikhlas semata-mata mencari ridha Allah, serta bahaya syirik ketaatan dengan menuruti fatwa yang menghalalkan yang haram atau mengharamkan yang halal.",
  },
  {
    meetingNo: 20,
    title: "Bab 39 & 40: Kewajiban Berhakim pada Syariat Allah & Mengimani Asma' wa Sifat",
    subTopics: [
      "Bab 39: Kewajiban Berhakim kepada Kitabullah dan Sunnah serta Mengingkari Hukum Thaghut",
      "Bab 40: Kufurnya Orang yang Mengingkari atau Menolak Sebagian Asma' dan Sifat Allah",
    ],
    description:
      "Tunduk mutlak kepada syariat Allah dalam persengketaan, serta kewajiban mengimani nama-nama dan sifat-sifat Allah tanpa takwil, ta'thil, takyif, atau tamsil.",
  },
  {
    meetingNo: 21,
    title: "Bab 41 & 42: Kufur Nikmat dalam Ucapan & Larangan Menjadikan Sekutu (Andad)",
    subTopics: [
      "Bab 41: Mengenal Nikmat Allah Namun Mengingkarinya Lewat Lisan (An-Nahl: 83)",
      "Bab 42: Larangan Membuat Tandingan (Andad) bagi Allah & Bahaya Bersumpah demi Selain Allah",
    ],
    description:
      "Kewajiban menisbatkan rezeki dan keselamatan semata-mata kepada Allah, serta bahaya syirik lafazh dalam persumpahan dengan selain nama Allah.",
  },
  {
    meetingNo: 22,
    title: "Bab 43 & 44: Rela atas Sumpah demi Nama Allah & Larangan Ucapan 'Atas Kehendakmu'",
    subTopics: [
      "Bab 43: Adab Menghormati Sumpah atas Nama Allah & Larangan Bersumpah atas Nenek Moyang",
      "Bab 44: Larangan Menyetarakan Kehendak Allah dan Makhluk ('Maa Syaa-Allahu wa Syi'ta')",
    ],
    description:
      "Penghormatan terhadap kebesaran nama Allah dalam persumpahan, serta petunjuk Rasulullah ﷺ mengganti lafazh syirik kecil menjadi 'Atas kehendak Allah kemudian kehendakmu'.",
  },
  {
    meetingNo: 23,
    title: "Bab 45 & 46: Larangan Mencaci Masa (Dahr) & Keharaman Gelar 'Qadhi Qudhat'",
    subTopics: [
      "Bab 45: Larangan Mencela Waktu/Zaman karena Allah adalah Pemilik dan Pengatur Masa",
      "Bab 46: Keharaman Memakai Gelar 'Hakim Para Hakim' atau 'Raja Diraja' (Syahan Syah)",
    ],
    description:
      "Menjaga lisan dari mencela takdir masa, serta larangan menggunakan gelar-gelar agung yang menyamai kemuliaan mutlak milik Allah semata.",
  },
  {
    meetingNo: 24,
    title: "Bab 47 & 48: Memuliakan Asma' Allah & Kafirnya Orang yang Memperolok Agama",
    subTopics: [
      "Bab 47: Kewajiban Mengagungkan Nama Allah dan Mengganti Kunyah yang Menyerupai Hak-Nya",
      "Bab 48: Murtad dan Kafirnya Orang yang Bersenda Gurau Mempermainkan Agama, Ayat, & Rasul",
    ],
    description:
      "Adab pengagungan nama-nama Allah, serta peringatan keras Surat At-Taubah: 65-66 bahwa menjadikan ajaran agama dan sunnah sebagai bahan tertawaan adalah kekafiran.",
  },
  {
    meetingNo: 25,
    title: "Bab 49 & 50: Mensyukuri Nikmat Karunia & Larangan Nama Penghambaan Selain Allah",
    subTopics: [
      "Bab 49: Kewajiban Mengakui Karunia Allah vs Kesombongan 'Ini karena Usahaku Sendiri'",
      "Bab 50: Keharaman Memberi Nama Anak yang Diperhambakan kepada Selain Allah (Abdul Ka'bah, dll)",
    ],
    description:
      "Memurnikan tauhid dalam memandang nikmat dan keahlian, serta larangan menamai anak dengan gelar penghambaan kepada makhluk.",
  },
  {
    meetingNo: 26,
    title: "Bab 51 & 52: Menetapkan Al-Asma'ul Husna & Larangan Mengucap 'As-Salamu 'Alallah'",
    subTopics: [
      "Bab 51: Menetapkan Asma'ul Husna Hanya bagi Allah & Menjauhi Praktik Ilhad (Penyimpangan)",
      "Bab 52: Larangan Berkata 'Semoga Keselamatan bagi Allah' karena Allah adalah As-Salam",
    ],
    description:
      "Berdoa dengan menyebut nama-nama Allah yang Maha Indah, serta adab tasyahhud bahwa Allahlah sumber keselamatan, bukan yang didoakan keselamatan.",
  },
  {
    meetingNo: 27,
    title: "Bab 53 & 54: Larangan Doa Bersyarat & Larangan Sebutan 'Abdi'/'Amati' serta 'Rabbi'",
    subTopics: [
      "Bab 53: Larangan Mengatakan 'Ampunilah Aku Jika Engkau Berkehendak' & Keharusan 'Azimah",
      "Bab 54: Menjaga Kehormatan Lafazh Tauhid dalam Memanggil Hamba Sahaya dan Majikan",
    ],
    description:
      "Berdoa dengan optimisme penuh keyakinan tanpa ragu, serta menjaga adab ucapan tauhid agar tidak menggunakan istilah peribadahan bagi sesama makhluk.",
  },
  {
    meetingNo: 28,
    title: "Bab 55 & 56: Memuliakan Permintaan Demi Allah & Larangan Meminta Dunia dengan Wajah-Nya",
    subTopics: [
      "Bab 55: Perintah Memenuhi Permintaan Orang yang Meminta Demi Nama dan Wajah Allah",
      "Bab 56: Larangan Memohon Sesuatu Demi Wajah Allah Kecuali Kenikmatan Surga",
    ],
    description:
      "Pengagungan hakiki terhadap nama dan wajah Allah, menjaga kemuliaan dzat-Nya dari dijadikan komoditas permohonan duniawi yang fana.",
  },
  {
    meetingNo: 29,
    title: "Bab 57 & 58: Larangan Ucapan 'Seandainya...' (Law) & Larangan Mencela Angin",
    subTopics: [
      "Bab 57: Membuka Pintu Amalan Setan Lewat Kata 'Seandainya' vs Ridha pada Qadarullah",
      "Bab 58: Larangan Mencaci Maki Angin & Tuntunan Doa saat Melihat Angin Bertiup Kencang",
    ],
    description:
      "Pasrah dan tenang menerima takdir yang telah terjadi dengan kalimat 'Qadarullah wa maa sya'a fa'al', serta adab nubuwwah saat terjadi fenomena angin kencang.",
  },
  {
    meetingNo: 30,
    title: "Bab 59 & 60: Larangan Su'udzan kepada Allah & Kufurnya Pengingkar Takdir",
    subTopics: [
      "Bab 59: Larangan Berprasangka Buruk (Su'udzan) Bahwa Kebatilan Akan Menang Abadi",
      "Bab 60: Kewajiban Beriman kepada 4 Tingkatan Qadar & Gugurnya Amal Pengingkar Takdir",
    ],
    description:
      "Kewajiban berbaik sangka bahwa pertolongan dan keadilan Allah pasti terwujud, serta pokok akidah keimanan terhadap takdir Allah yang manis maupun yang pahit.",
  },
  {
    meetingNo: 31,
    title: "Bab 61 & 62: Ancaman Keras Penggambar Makhluk Bernyawa & Larangan Banyak Bersumpah",
    subTopics: [
      "Bab 61: Siksaan Paling Pedih bagi Pembuat Rupaka/Gambar Makhluk Bernyawa (Al-Mushawwirun)",
      "Bab 62: Wasiat Menjaga Sumpah & Larangan Melariskan Barang Dagangan dengan Sumpah Palsu",
    ],
    description:
      "Peringatan bagi yang meniru ciptaan Allah dan membuka sarana pemujaan berhala, serta ancaman terhapusnya keberkahan usaha akibat kebiasaan bersumpah dusta.",
  },
  {
    meetingNo: 32,
    title: "Bab 63 & 64: Menjaga Perjanjian Allah dan Nabi-Nya & Larangan Bersumpah Mendahului Allah",
    subTopics: [
      "Bab 63: Menepati Perjanjian dalam Jihad dan Dakwah serta Memilih Opsi Paling Maslahat",
      "Bab 64: Keharaman Bersumpah Mendahului Ketetapan Allah ('Demi Allah Si Fulan Masuk Neraka')",
    ],
    description:
      "Amanah memegang janji atas nama syariat, serta bahaya ucapan angkuh yang menghakimi hak prerogatif ampunan dan siksaan Allah atas hamba-Nya.",
  },
  {
    meetingNo: 33,
    title: "Bab 65, 66, 67: Menjaga Kesucian Tauhid, Keagungan Allah di Hari Kiamat & Imtihan Akhir",
    subTopics: [
      "Bab 65: Larangan Menjadikan Allah sebagai Perantara kepada Makhluk",
      "Bab 66: Upaya Rasulullah ﷺ Menjaga Kesucian Tauhid dari Ucapan Sanjungan Berlebihan",
      "Bab 67: Keagungan dan Kekuasaan Allah: Bumi dan Langit Digenggam Tangan Kanan-Nya (Az-Zumar: 67)",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Menyeluruh 67 Bab Kitabut Tauhid",
    ],
    description:
      "Puncak pengagungan tauhid asma' wash shifat, penutupan seluruh pintu ghuluw, penggambaran dahsyat kebesaran Allah di hari kiamat, serta ujian akhir penentu kelulusan kurikulum Kitabut Tauhid.",
  },
];

/**
 * Data Silabus Pembelajaran Aqidah:
 * Kasyfu Syubhaat (Al-Imam Muhammad bin Abdil Wahhab)
 * 21 Pertemuan (Mencakup Mukaddimah, Hakikat Agama Kuffar Quraisy, Bantahan Syubhat-Syubhat Ahlu Bathil hingga Penutup & Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_KASYFU_SYUBHAT_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Mukaddimah: Risalah Para Rasul & Kebatilan Agama Kaum Musyrikin",
    referencePage: "Hal. 583–585",
    subTopics: [
      "Mukaddimah Penulis: اعلم رحمك الله ـ و تحت تصرفه و قهره",
      "Penjelasan tentang Rasul Pertama (Nabi Nuh) dan Rasul Terakhir (Nabi Muhammad ﷺ)",
      "Karakteristik Batilnya Cara Beragama Masyarakat Jahiliyah Quraisy",
    ],
    description:
      "Pengantar risalah Kasyfu Syubhat, hakikat diutusnya para rasul untuk mengajak mentauhidkan Allah, serta kebatilan sistem peribadahan kaum musyrikin Quraisy.",
  },
  {
    meetingNo: 2,
    title: "Hakikat Agama Kuffar Quraisy: Pengakuan Rububiyyah Belum Memasukkan ke dalam Islam",
    referencePage: "Hal. 587–591",
    subTopics: [
      "Dalil Al-Qur'an Bahwa Kafir Quraisy Mengakui Tauhid Rububiyyah Allah",
      "Hakikat Tauhid Ibadah (Uluhiyyah) Dahulu dan Sekarang",
      "Sebab Rasulullah ﷺ Memerangi Kafir Quraisy atas Pengingkaran Mereka terhadap Tauhid Ibadah",
      "Pengakuan terhadap Rububiyyah Belum Cukup Memasukkan Seseorang ke dalam Islam",
      "Inti Dakwah Seluruh Nabi dan Rasul Adalah Menegakkan Tauhid Uluhiyyah",
    ],
    description:
      "Membongkar hakikat bahwa orang kafir Quraisy pun meyakini Allah sebagai Pencipta dan Pengatur alam semesta, namun mereka kafir karena enggan memurnikan ibadah hanya kepada Allah.",
  },
  {
    meetingNo: 3,
    title: "Tauhid Uluhiyyah Adalah Implementasi Hakiki Kalimat 'Laa Ilaaha Illallah'",
    referencePage: "Hal. 593–595",
    subTopics: [
      "Hakikat Tauhid sebagai Inti Pokok Dakwah Seluruh Rasul",
      "Pemahaman yang Shahih dari Makna Kata 'Al-Ilah' (Yang Diibadahi)",
      "Kaum Kafir Quraisy Sangat Memahami Konsekuensi Kalimat Tauhid 'Laa Ilaaha Illallah'",
      "Ironi Orang Jahiliyah Lebih Faham Makna Syahadat Dibanding Sebagian Pengaku Islam Kontemporer",
    ],
    description:
      "Penjelasan makna ilah dalam bahasa Arab serta fakta bahwa musyrikin Quraisy menolak kalimat tauhid karena paham maknanya menafikan sesembahan berhala mereka, berbeda dengan orang yang mengucapkannya tanpa memahami konsekuensinya.",
  },
  {
    meetingNo: 4,
    title: "Faidah Mengenal Hakikat Tauhid & Sunnatullah Adanya Musuh-Musuh Dakwah",
    referencePage: "Hal. 597–599",
    subTopics: [
      "Syukur atas Nikmat Mengenal Tauhid Uluhiyyah & Kegembiraan yang Disyariatkan",
      "Kewajiban Menghadirkan Rasa Khauf (Khawatir) Terjatuh ke dalam Jurang Kesyirikan",
      "Sunnatullah: Setiap Nabi dan Pengemban Dakwah Pasti Memiliki Musuh",
      "Tipu Daya Musuh-Musuh Dakwah yang Memakai Argumen dan Syubhat Logika",
    ],
    description:
      "Dua faedah agung tauhid: bersyukur atas hidayah dan senantiasa waspada dari syirik, serta kepastian adanya musuh dakwah yang melontarkan syubhat.",
  },
  {
    meetingNo: 5,
    title: "Bekal Penuntut Ilmu Menghadapi Syubhat Musuh-Musuh Allah",
    referencePage: "Hal. 601–603",
    subTopics: [
      "Wajibnya Mempelajari Ilmu Tauhid dan Hujjah untuk Menepis Tipu Daya Musuh",
      "Berpegang Teguh pada Al-Qur'an dan As-Sunnah sebagai Perisai Keselamatan",
      "Seluruh Syubhat Ahlu Bathil Telah Dipersiapkan Jawabannya dan Dibantah oleh Al-Qur'an",
    ],
    description:
      "Kewajiban bersenjatakan ilmu syar'i dalam membela tauhid, serta jaminan bahwa seluruh syubhat penyesat dapat dipatahkan dengan dalil Al-Qur'an.",
  },
  {
    meetingNo: 6,
    title: "Jawaban & Bantahan Global (Mujmal) terhadap Syubhat Kesyirikan",
    referencePage: "Hal. 605–607",
    subTopics: [
      "Metode Bantahan Global (Al-Jawab Al-Mujmal) dari Al-Qur'an",
      "Urgensi Memahami Kaidah Ayat Muhkam dan Ayat Mutasyabih",
      "Cara Membungkam Ahlu Bathil yang Suka Mengikuti Dalil Samar demi Syubhat",
    ],
    description:
      "Strategi menghadapi syubhat dengan kaidah pokok Al-Qur'an: mengembalikan yang mutasyabih kepada ayat-ayat muhkam yang jelas dan tegas tentang tauhid.",
  },
  {
    meetingNo: 7,
    title: "Jawaban Terperinci (Mufashshal) terhadap 3 Syubhat Kesyirikan Ahlu Bathil",
    referencePage: "Hal. 609–613",
    subTopics: [
      "Tiga Syubhat Utama Ahlu Bathil dalam Menjustifikasi Perbuatan Kesyirikan",
      "Bantahan Argumentatif Syaikh Muhammad bin Abdil Wahhab atas Ketiga Syubhat",
      "Metode Al-Jawab Al-Mufashshal Mempreteli Kerancuan Pemikiran Lawan",
    ],
    description:
      "Rincian jawaban mendalam atas 3 klaim ahlu bathil yang mencoba melegalkan perbuatan syirik mereka dengan alasan perantara dan pengagungan wali.",
  },
  {
    meetingNo: 8,
    title: "Bantahan Syubhat: 'Kami Hanya Berdoa/Berharap, Bukan Menyembah'",
    referencePage: "Hal. 615–617",
    subTopics: [
      "Syubhat Ahlu Bathil: Klaim Bahwa Mereka Tidak Menyembah Kecuali Hanya Kepada Allah",
      "Pengaburan Definisi: Menganggap Doa dan Istighatsah kepada Orang Shalih Bukan Ibadah",
      "Hakikat Ibadah dan Ubudiyyah: Doa Adalah Inti dan Hak Mutlak Milik Allah Semata",
      "Bantahan: Memalingkan Doa kepada Makhluk Adalah Bentuk Ibadah yang Syirik",
    ],
    description:
      "Membongkar permainan istilah kaum musyrikin yang mengklaim doa kepada penghuni kubur bukan ibadah, dengan menegaskan hakikat doa sebagai ibadah murni milik Allah.",
  },
  {
    meetingNo: 9,
    title: "Bantahan Syubhat Syafa'at: Hakikat Permohonan Syafa'at yang Syar'i",
    referencePage: "Hal. 619–621",
    subTopics: [
      "Fitnah Tuduhan Bahwa Dakwah Tauhid Mengingkari Syafa'at Nabi ﷺ",
      "Penegasan Bahwa Syafa'at Nabi ﷺ Adalah Benar dan Hakiki",
      "Kaidah Syar'i: Syafa'at Adalah Milik Allah dan Hanya Boleh Diminta kepada Allah",
      "Pihak-Pihak yang Diberi Izin Memberi Syafa'at: Malaikat, Orang Shalih, Para Syuhada, dan Anak Kecil",
    ],
    description:
      "Klarifikasi tuntas tuduhan ingkar syafa'at, penegasan syafa'at hanya terjadi dengan izin dan ridha Allah, serta larangan meminta syafa'at langsung kepada mayit.",
  },
  {
    meetingNo: 10,
    title: "Bantahan Syubhat: 'Kami Tidak Menyekutukan Allah & Tidak Menyembah Berhala'",
    referencePage: "Hal. 623–625",
    subTopics: [
      "Syubhat Kaum Musyrikin: Mengklaim 'Kami Tidak Syirik karena Tidak Menyembah Patung Batu'",
      "Hakikat Hakiki Kesyirikan Menurut Al-Qur'an dan As-Sunnah",
      "Hakikat Penyembahan Berhala: Makna Ashnam dan Autsan Bukan Hanya Batu/Pohon",
    ],
    description:
      "Penjelasan bahwa syirik bukan hanya menyembah patung berhala jahiliyah, melainkan menyekutukan Allah dalam ibadah dengan makhluk apa pun, termasuk orang shalih.",
  },
  {
    meetingNo: 11,
    title: "Kesimpulan & Intisari Hakikat Syirik serta Bantahan Syubhat Berhala",
    referencePage: "Hal. 627",
    subTopics: [
      "Inti Permasalahan (Sirrul Mas'alah): Mendudukkan Makna Kesyirikan yang Hakiki",
      "Tafsir Makna 'Ibadatul Ashnam' (Penyembahan Berhala)",
      "Makna Ibadah Murni Hanya kepada Allah Tanpa Sekutu",
    ],
    description:
      "Kesimpulan komprehensif mengenai sirrul mas'alah, meluruskan pemahaman tentang berhala, dan menetapkan tauhid ibadah yang murni tanpa kompromi.",
  },
  {
    meetingNo: 12,
    title: "Bantahan Syubhat: Mengklaim 'Tidak Kafir Berdoa kepada Malaikat & Nabi'",
    referencePage: "Hal. 629–631",
    subTopics: [
      "Syubhat Bahwa Berdoa kepada Malaikat dan Para Nabi Bukanlah Kekufuran",
      "Dalil Kafirnya Orang yang Menetapkan Anak bagi Allah atau Menjadikan Sekutu",
      "Menjadikan Selain Allah sebagai Objek Ibadah Adalah Kekafiran dan Kemurtadan",
      "Ijma' 4 Madzhab Fiqih Bahwa Syirik dalam Ibadah Membatalkan Keislaman (Riddah)",
    ],
    description:
      "Menunjukkan ijma' ulama 4 madzhab bahwa memalingkan doa kepada nabi atau malaikat adalah kemusyrikan dan kekafiran yang mengeluarkan seseorang dari Islam.",
  },
  {
    meetingNo: 13,
    title: "Kesyirikan Masa Kini Lebih Parah & Berat daripada Musyrikin Klasik",
    referencePage: "Hal. 633–635",
    subTopics: [
      "Pengalihan Istilah Tauhid Ibadah oleh Ahlu Bathil Menjadi 'Al-I'tiqad'",
      "Musyrikin Terdahulu Ikhlas Saat Susah vs Musyrikin Masa Kini Syirik Lapang & Sempit",
      "Musyrikin Terdahulu Menyekutukan Orang Shalih vs Masa Kini Menyekutukan Pelaku Fasik",
    ],
    description:
      "Perbandingan telak antara kesyirikan jahiliyah masa lalu dengan kesyirikan masa kini yang jauh lebih bobrok karena menyembah orang-orang yang nyata kefasikannya.",
  },
  {
    meetingNo: 14,
    title: "Syubhat Terbesar: 'Kami Shalat, Zakat, Puasa & Bersaksi Syahadatain'",
    referencePage: "Hal. 637–639",
    subTopics: [
      "Syubhat Utama Ahlu Bathil Kontemporer Mengandalkan Amalan Shalat, Zakat, dan Pengakuan Islam",
      "Klaim Berbeda dengan Kafir Quraisy yang Mendustakan Al-Qur'an dan Akhirat",
      "Bantahan Telak: Kafirnya Orang yang Beriman pada Sebagian Kitab dan Kufur pada Sebagian Lain",
    ],
    description:
      "Membongkar syubhat paling populer bahwa orang yang shalat dan bersyahadat tidak bisa kafir, dengan dalil Al-Qur'an bahwa pengingkaran terhadap satu perintah tauhid membatalkan seluruh amal.",
  },
  {
    meetingNo: 15,
    title: "Bukti Sejarah Kekafiran karena Riddah: Kasus Musailamah, Syiah Awal, & Fathimiyyun",
    referencePage: "Hal. 641–643",
    subTopics: [
      "Peristiwa Kaum Musailamah Al-Kadzdzab (Bani Hanifah) yang Tetap Shalat & Mengaku Islam",
      "Tindakan Sahabat Ali bin Abi Thalib Menghukum Kaum Ghulat Syiah yang Mengkultuskannya",
      "Sejarah Daulah Fathimiyyah (Bani Ubaid Al-Qaddah) Difatwakan Murtad oleh Para Ulama",
      "Faktor Penyebab Murtad Beraneka Ragam Sebagaimana Termaktub dalam Kitab 4 Madzhab Fiqih",
    ],
    description:
      "Fakta historis para sahabat dan ulama salaf yang memerangi orang-orang yang tetap shalat dan adzan ketika mereka melakukan perkara pembatal keislaman.",
  },
  {
    meetingNo: 16,
    title: "Bantahan Lanjutan: Kufurnya Orang Munafiq karena Candaan di Perang Tabuk",
    referencePage: "Hal. 643–647",
    subTopics: [
      "Tafsir Firman Allah: 'Qul Abillahi wa Aayatihi wa Rasulihi Kuntum Tastahzi'un' (At-Taubah: 65-66)",
      "Kufurnya Orang yang Mengolok-olok Meskipun Mereka Bersama Nabi ﷺ di Perang Tabuk",
      "Urgensi Memahami Bahwa Amalan Ibadah Tidak Melindungi dari Kafir Jika Terjatuh dalam Syirik/Kufur",
    ],
    description:
      "Pelajaran agung dari ayat istihza' di Tabuk bahwa kekafiran bisa terjadi karena ucapan lisan atau olok-olok terhadap syariat meskipun rajin beribadah dan berjihad.",
  },
  {
    meetingNo: 17,
    title: "Bantahan Syubhat Hadits Usamah bin Zaid & Batasan Hakiki Kaidah Ishmah",
    referencePage: "Hal. 649–653",
    subTopics: [
      "Syubhat Memakai Hadits Usamah bin Zaid untuk Menghalangi Penilaian Kekafiran",
      "Bantahan Syaikh Muhammad bin Abdil Wahhab tentang Konteks Hadits Usamah",
      "Kaidah Perlindungan Darah dan Harta (Ishmah) dalam Syariat Islam",
      "Kewajiban Menghukumi Zahir Seseorang Sampai Terbukti Membatalkan Keislamannya",
    ],
    description:
      "Dudukkan konteks sabda Nabi ﷺ kepada Usamah di medan perang, serta kaidah syar'i bahwa kalimat tauhid melindungi darah selama tidak dibatalkan oleh perbuatan syirik zahir.",
  },
  {
    meetingNo: 18,
    title: "Bantahan Syubhat Hadits Istighatsah Manusia kepada Para Nabi di Padang Mahsyar",
    referencePage: "Hal. 655–657",
    subTopics: [
      "Syubhat Melegalkan Istighatsah Kubur Menggunakan Hadits Syafa'at Padang Mahsyar",
      "Jawaban dan Duduk Masalah: Perbedaan Istighatsah kepada yang Hidup Hadir vs Mayit Ghaib",
      "Istighatsah Mahluk yang Mampu Membantu vs Memohon kepada Pihak yang Tidak Berdaya",
    ],
    description:
      "Meluruskan pendalilan yang keliru, membedakan antara meminta tolong kepada nabi yang hidup hadir di hadapan manusia pada hari kiamat dengan berdoa kepada orang mati di alam kubur.",
  },
  {
    meetingNo: 19,
    title: "Bantahan Syubhat Kisah Nabi Ibrahim & Malaikat Jibril Saat Dilempar ke Api",
    referencePage: "Hal. 659",
    subTopics: [
      "Syubhat Kisah Malaikat Jibril Menawarkan Bantuan kepada Nabi Ibrahim 'Alaihissalam",
      "Penjelasan: Tawaran Pertolongan Malaikat Adalah Perkara yang Mampu Dilakukan oleh Malaikat",
      "Kaidah Istighatsah yang Dibolehkan: Makhluk Hidup, Hadir, dan Memiliki Kemampuan",
    ],
    description:
      "Bantahan analogi yang batil: Jibril menawarkan bantuan yang memang dalam batas kuasanya, berbeda dengan meminta syafa'at, berkah, atau keselamatan kepada kuburan para wali.",
  },
  {
    meetingNo: 20,
    title: "Penutup Kitab: Kewajiban Mewujudkan Tauhid dengan Hati, Lisan, & Perbuatan",
    referencePage: "Hal. 661",
    subTopics: [
      "Khatimah Risalah Kasyfu Syubhat: Urgensi Mewujudkan Tauhid Secara Menyeluruh",
      "Pilar Wujud Tauhid: Keyakinan Hati, Ikrar Lisan, dan Realisasi Amal Perbuatan",
      "Konsekuensi Memahami Tauhid tapi Tidak Mengamalkannya (Menyerupai Yahudi/Iblis)",
      "Konsekuensi Mengamalkan Zahir tapi Hatinya Kosong dari Tauhid (Nifaq I'tiqadi)",
    ],
    description:
      "Penetapan prinsip dasar akidah ahlussunnah bahwa tauhid dan iman menuntut keselarasan qalb (hati), lisan (ucapan), dan jawarih (amal perbuatan).",
  },
  {
    meetingNo: 21,
    title: "Khatimah & Imtihan Akhir: Dua Ayat Penjelas Tauhid, Hukum Paksaan (Ikrah) & Ujian Akhir",
    referencePage: "Hal. 663–665",
    subTopics: [
      "Bentuk Pelanggaran Tauhid: Mengucapkan Kalimat Kufur karena Olok-olok atau Sengaja (At-Taubah: 66)",
      "Hukum Orang yang Dipaksa Mengucapkan Kalimat Kufur Sementara Hatinya Tetap Beriman (An-Nahl: 106)",
      "Batasan Syar'i Mengenai Udzur Ikrah (Paksaan) dan Bahaya Berkompromi Demi Dunia",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Risalah Kasyfu Asy-Syubuhat",
    ],
    description:
      "Penjelasan dalil pengecualian hanya bagi orang yang dipaksa fisik sementara hatinya teguh bertauhid, bahaya menjual agama demi harta atau kehormatan, diakhiri dengan evaluasi imtihan akhir.",
  },
];

/**
 * Data Silabus Pembelajaran Aqidah:
 * Al-Aqidah Al-Waasithiyah (Syaikhul Islam Ibnu Taimiyyah)
 * 33 Pertemuan (Mencakup Dasar I'tiqad Ahlussunnah, Asma' wa Sifat, Ru'yatullah, Hari Akhir, Takdir, Konsep Iman, Sahabat & Ahli Bait, Karamah Wali, hingga Akhlak Mulia & Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_WASITHIYAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Mukaddimah Kitab: Biografi Syaikhul Islam Ibnu Taimiyyah, Basmalah & Khutbatul Hajah",
    subTopics: [
      "Biografi Ringkas Syaikhul Islam Ibnu Taimiyyah & Latar Belakang Penulisan Risalah Wasithiyyah",
      "Kandungan Makna Basmalah dalam Pembuka Kitab-Kitab Ulama",
      "Khutbatul Hajah: Pujian kepada Allah, Syahadatain, dan Shalawat atas Nabi ﷺ",
    ],
    description:
      "Pengantar risalah Al-Aqidah Al-Wasithiyah, pengenalan kepribadian dan keilmuan penulis, serta adab pembukaan karya ilmiah syar'i.",
  },
  {
    meetingNo: 2,
    title: "Definisi Aqidah Ahlussunnah Wal Jama'ah / Al-Firqah An-Najiyah & Pokok 6 Rukun Iman",
    subTopics: [
      "Definisi dan Hakikat Aqidah yang Mengikat Hati Seorang Muslim",
      "Makna dan Asal Penamaan 'Ahlussunnah Wal Jama'ah' dan 'Al-Firqah An-Najiyah'",
      "Penjelasan Ringkas Pokok 6 Rukun Iman yang Shahih (Arkanul Iman)",
    ],
    description:
      "Mengenal karakteristik golongan yang selamat (Al-Firqah An-Najiyah) dan pemaparan fondasi enam rukun keimanan yang disepakati generasi salaf.",
  },
  {
    meetingNo: 3,
    title: "Prinsip Dasar Ahlussunnah dalam Beriman kepada Nama dan Sifat-Sifat Allah",
    subTopics: [
      "Kewajiban Mengimani Seluruh Nama dan Sifat yang Ditetapkan Allah dan Rasul-Nya",
      "Menolak Empat Penyakit Penyimpangan: Tahrif, Ta'thil, Takyif, dan Tamtsil",
      "Menjaga Kemurnian Iman Tanpa Menyerupakan dengan Makhluk dan Tanpa Menolak Makna",
    ],
    description:
      "Penetapan prinsip emas akidah salaf dalam asma' wa shifat: menetapkan makna tanpa tasybih dan mensucikan Allah tanpa ta'thil.",
  },
  {
    meetingNo: 4,
    title: "Sikap Pertengahan Ahlussunnah dalam Beriman kepada Sifat-Sifat Allah",
    subTopics: [
      "Menerima Nash Al-Qur'an dan As-Sunnah Apa Adanya Sesuai Zahir yang Layak bagi Allah",
      "Bantahan terhadap Ahlul Bid'ah: Jahmiyyah, Mu'tazilah, dan Musyabbihah",
      "Kedudukan Akal Tunduk dan Mengikuti Dalil Naql (Wahyu)",
    ],
    description:
      "Sikap teguh para sahabat dan tabi'in yang tidak lancang menafsirkan sifat Allah dengan takwil hawa nafsu atau mengingkarinya karena keraguan akal.",
  },
  {
    meetingNo: 5,
    title: "Kaidah Nafi (Peniadaan) & Itsbat (Penetapan) dalam Masalah Asma' wa Shifat",
    subTopics: [
      "Kaidah Emas: Itsbat Bersifat Mufashshal (Rinci) dan Nafi Bersifat Mujmal (Global)",
      "Tafsir Kaidah: 'Laysa Kamitslihi Syai'un wa Huwas Sami'ul Bashir' (Asy-Syura: 11)",
      "Setiap Peniadaan Kekurangan Mengandung Penetapan Kesempurnaan Lawannya",
    ],
    description:
      "Memahami metode Al-Qur'an dalam menetapkan sifat kesempurnaan Allah secara rinci dan menafikan segala kekurangan serta penyerupaan secara global.",
  },
  {
    meetingNo: 6,
    title: "Istidlal Al-Qur'an: Tafsir Surat Al-Ikhlas (Keagungan Sepertiga Al-Qur'an)",
    subTopics: [
      "Keutamaan Surat Al-Ikhlas Setara dengan Sepertiga Al-Qur'an",
      "Penetapan Sifat Al-Ahad (Maha Esa Mutlak dalam Rububiyyah, Uluhiyyah, dan Asma' wa Shifat)",
      "Penetapan Sifat Ash-Shamad (Tempat Bergantung Seluruh Makhluk yang Tidak Berongga)",
      "Peniadaan Anak, Orang Tua, dan Tandingan yang Semisal ('Lam Yalid wa Lam Yulad')",
    ],
    description:
      "Kajian mendalam surat tauhid pemurni keimanan yang merangkum pokok-pokok pensucian Allah dari segala kelemahan makhluk.",
  },
  {
    meetingNo: 7,
    title: "Istidlal Al-Qur'an: Tafsir Ayat Kursi (Ayat Paling Agung dalam Kitabullah)",
    subTopics: [
      "Keutamaan Ayat Kursi sebagai Sayyidatul Aayi dalam Al-Qur'an",
      "Penetapan Sifat Al-Hayyu (Maha Hidup Sempurna) dan Al-Qayyum (Maha Mandiri & Mengurus Makhluk)",
      "Peniadaan Mengantuk (Sinah) dan Tidur (Naum) dari Allah",
      "Keluasan Kursi Allah Meliputi Langit dan Bumi serta Peniadaan Kelelahan Menjaganya",
    ],
    description:
      "Eksplorasi kandungan Ayat Kursi yang menetapkan kepemilikan mutlak Allah, ilmu-Nya yang tak terhingga, syafa'at dengan izin-Nya, dan kebesaran Kursi-Nya.",
  },
  {
    meetingNo: 8,
    title: "Penetapan Sifat Maha Tinggi, Maha Dekat & Maha Hidup: Tafsir Al-Hadid: 3 & Saba': 1",
    subTopics: [
      "Tafsir Firman Allah: 'Huwal Awwalu wal Aakhiru wazh Zhaahiru wal Baathinu'",
      "Penjelasan Makna Azh-Zhahir (Maha Tinggi) dan Al-Bathin (Maha Dekat Meliputi Segala Sesuatu)",
      "Ilmu Allah Menembus Segala yang Masuk ke Bumi dan yang Keluar Daripadanya",
    ],
    description:
      "Memahami kesempurnaan sifat Allah yang Maha Dahulu tanpa awal, Maha Akhir tanpa akhir, Maha Tinggi di atas seluruh ciptaan, dan Maha Mengetahui hal tersembunyi.",
  },
  {
    meetingNo: 9,
    title: "Penetapan Sifat Maha Mengetahui, Mendengar & Melihat: Tafsir Al-An'am: 59, Asy-Syura: 11, dll",
    subTopics: [
      "Kunci-Kunci Kegaiban (Mafatihul Ghaib) Hanya Diketahui oleh Allah (Al-An'am: 59)",
      "Tidak Ada Sehelai Daun pun yang Gugur Melainkan Allah Mengetahuinya",
      "Penetapan Sifat As-Sam' (Mendengar) dan Al-Bashar (Melihat) Hakiki bagi Allah (An-Nisa': 58)",
    ],
    description:
      "Tadabbur ayat-ayat agung mengenai keluasan ilmu Allah yang meliputi butir biji di kegelapan bumi, serta pendengaran dan penglihatan-Nya yang sempurna.",
  },
  {
    meetingNo: 10,
    title: "Penetapan Sifat Kehendak (Al-Iradah & Al-Masyi'ah): Tafsir Al-Kahfi: 39, Al-Baqarah: 253, dll",
    subTopics: [
      "Tafsir Ayat-Ayat Kehendak Allah: 'Maa Syaa-Allahu Laa Quwwata Illaa Billaah'",
      "Pembagian Iradah Kauniyyah Qadariyyah (Pasti Terjadi, Meliputi Kebaikan dan Keburukan)",
      "Pembagian Iradah Diniyyah Syar'iyyah (Dicintai Allah, Belum Tentu Terjadi pada Manusia)",
    ],
    description:
      "Membedakan antara kehendak penciptaan semesta (kauniyyah) dengan kehendak syariat ketaatan (syar'iyyah) untuk memecahkan kerancuan takdir.",
  },
  {
    meetingNo: 11,
    title: "Penetapan Sifat Cinta (Al-Mahabbah) & Al-Wudd bagi Allah: Tafsir Ali 'Imran: 31, Al-Ma'idah: 54, dll",
    subTopics: [
      "Allah Mencintai Kaum Beriman dan Kaum Beriman Mencintai-Nya ('Yuhibbuhum wa Yuhibbunahu')",
      "Golongan yang Dicintai Allah: Muhsinin, Muttaqin, Tawwabin, Mutathahhirin, dan Mujahidin",
      "Kecintaan Hakiki kepada Allah Dibuktikan dengan Mengikuti Sunnah Rasulullah ﷺ (Ayat Mihnah)",
    ],
    description:
      "Penetapan sifat cinta hakiki bagi Allah sesuai kemuliaan-Nya tanpa menyerupakan dengan cinta makhluk, serta sarana meraih kecintaan Allah.",
  },
  {
    meetingNo: 12,
    title: "Penetapan Sifat Rahmat, Maghfirah, Ridha, Murka (Ghadhab) & Benci (Kurh) bagi Allah",
    subTopics: [
      "Luasnya Rahmat Allah yang Mengalahkan Kemurkaan-Nya (Al-A'raf: 156, Al-An'am: 54)",
      "Penetapan Sifat Ridha Allah terhadap Kaum Mukminin yang Taat",
      "Penetapan Sifat Murka (Ghadhab) dan Benci (Kurh) terhadap Orang Kafir dan Munafik",
    ],
    description:
      "Menetapkan sifat rahmat, ampunan, ridha, murka, dan kebencian hakiki bagi Allah tanpa mentakwilkannya hanya menjadi pahala atau siksaan belaka.",
  },
  {
    meetingNo: 13,
    title: "Penetapan Sifat Datang (Al-Majii'), Wajah (Al-Wajh) & Dua Tangan (Al-Yadain) bagi Allah",
    subTopics: [
      "Kedatangan Allah pada Hari Kiamat untuk Memutuskan Perkara ('Wa Jaa-a Rabbuka wal Malaku Shaffan')",
      "Penetapan Sifat Wajah Allah yang Kekal Abadi Penuh Keagungan ('Wa Yabqaa Wajhu Rabbika')",
      "Penetapan Sifat Dua Tangan Kanan yang Membentang Penuh Kebaikan ('Bal Yadaahu Mabsuthatani')",
    ],
    description:
      "Penetapan sifat dzatiyyah khabariyyah wajah dan dua tangan Allah, serta kedatangan-Nya pada hari akhir sesuai keagungan-Nya tanpa takyif.",
  },
  {
    meetingNo: 14,
    title: "Penetapan Sifat Dua Mata ('Ainain), Mendengar/Melihat Rinci, serta Sifat Makar Balasan",
    subTopics: [
      "Penetapan Sifat Dua Mata bagi Allah dari Nash Al-Qur'an dan Hadits Dajjal",
      "Pengawasan Sempurna Allah atas Bahtera Nabi Nuh dan Pemeliharaan Nabi Musa 'Alaihimassalam",
      "Penetapan Sifat Makar, Tipu Daya, dan Balasan sebagai Bentuk Keadilan Sempurna atas Musuh-Nya",
    ],
    description:
      "Membahas sifat 'ainain yang mulia dan makna makar muqayyad sebagai sifat terpuji bila dibalas setimpal kepada para perancang kejahatan.",
  },
  {
    meetingNo: 15,
    title: "Sifat Al-'Afwu, Al-Izzah, Al-Qudrah & Peniadaan Keserupaan serta Sekutu bagi Allah",
    subTopics: [
      "Sifat Maha Pemaaf dan Pengampun Disertai Kemahaperkasaan Mutlak (Al-Izzah wal Qudrah)",
      "Peniadaan Nama Serupa dan Tandingan bagi Allah (Maryam: 65, Al-Ikhlas: 4)",
      "Peniadaan Anak, Istri, Pembantu, dan Sekutu dalam Kerajaan-Nya (Al-Isra': 111, Al-Furqan: 2)",
    ],
    description:
      "Kombinasi antara sifat keperkasaan dan pemaaf, serta pembersihan nama Allah dari segala sekutu, penolong, maupun keserupaan makhluk.",
  },
  {
    meetingNo: 16,
    title: "Penetapan Sifat Istiwa' di Atas 'Arsy, Ketinggian (Al-'Uluw) & Kebersamaan (Al-Ma'iyyah)",
    subTopics: [
      "Tujuh Ayat Al-Qur'an Menetapkan 'Ar-Rahmanu 'Alal 'Arsyis Tawaa' (Tinggi dan Bersemayam)",
      "Tiga Dimensi Ketinggian Allah: Uluw Dzat, Uluw Qadr, dan Uluw Qahr di Atas Segala Makhluk",
      "Makna Kebersamaan (Al-Ma'iyyah 'Ammah & Khashshah) yang Tidak Menyiratkan Percampuran Dzat",
    ],
    description:
      "Duduk perkara sifat Istiwa' dan Ketinggian Allah di atas Arsy langit ketujuh, serta bantahan tegas paham hulul dan wihdatul wujud.",
  },
  {
    meetingNo: 17,
    title: "Penetapan Sifat Kalamullah (Al-Qur'an Kalamullah Bukan Makhluk) & Ru'yatullah di Surga",
    subTopics: [
      "Allah Berbicara Secara Hakiki dengan Suara dan Huruf kepada Nabi Musa dan Para Rasul",
      "Al-Qur'an Adalah Firman Allah yang Diturunkan dan Bukan Makhluk (Bantahan Jahmiyyah/Kullabiyyah)",
      "Kenikmatan Memandang Wajah Allah bagi Kaum Beriman di Surga ('Ilaa Rabbihaa Naazhirah')",
    ],
    description:
      "Mempertahankan akidah salaf bahwa Al-Qur'an adalah kalamullah yang bermula dari-Nya dan akan kembali kepada-Nya, serta kepastian rukyatullah.",
  },
  {
    meetingNo: 18,
    title: "Dalil Sifat dari As-Sunnah: Kedudukan Sunnah, Syarat Hadits Shahih & Sifat Nuzul",
    subTopics: [
      "Kedudukan As-Sunnah sebagai Wahyu Kedua Penjelas Al-Qur'an dalam Bab Aqidah",
      "Kriteria Hadits Shahih dan Kehujjahan Hadits Ahad dalam Masalah I'tiqad",
      "Penjelasan Hadits Mutawatir Nuzul: Allah Turun ke Langit Dunia Setiap Sepertiga Malam Terakhir",
    ],
    description:
      "Kehujjahan As-Sunnah dan penetapan sifat Nuzul hakiki yang layak bagi Allah untuk mengijabahi doa hamba-Nya di sepertiga malam terakhir.",
  },
  {
    meetingNo: 19,
    title: "Dalil Hadits: Penetapan Sifat Gembira (Farah), Tertawa (Dhahik), Takjub, & Telapak Kaki (Qadam)",
    subTopics: [
      "Hadits Kegembiraan Allah atas Taubat Hamba-Nya Melebihi Musafir yang Menemukan Untanya",
      "Hadits Allah Tertawa kepada Dua Orang yang Saling Membunuh lalu Keduanya Masuk Surga",
      "Hadits Sifat Kaki/Telapak Kaki (Al-Qadam) yang Diletakkan di Atas Jahannam Hingga Berkata 'Qath Qath'",
    ],
    description:
      "Penetapan sifat-sifat fi'liyyah khabariyyah dari hadits shahih tanpa takwil metaforis dan tanpa menyamakan dengan emosi fisik makhluk.",
  },
  {
    meetingNo: 20,
    title: "Dalil Hadits: Penetapan Sifat Nida' (Memanggil), Suara, Ketinggian, & Istiwa'",
    subTopics: [
      "Hadits Seruan Panggilan Allah di Hari Kiamat: 'Yaa Aadam...' dengan Suara yang Didengar",
      "Hadits Tanya Jawab Nabi dengan Budak Wanita ('Aynallaah? Qalat: Fis Samaa')",
      "Hadits 'Wal 'Arsyu Fawqa Dzaalika Wallahu Fawqal 'Arsy' (Arsy di Atas Langit & Allah di Atas Arsy)",
    ],
    description:
      "Penguatan dalil sunnah atas sifat suara dan kalam Allah, serta pengakuan fitrah seorang budak mukminah tentang ketinggian Allah di langit.",
  },
  {
    meetingNo: 21,
    title: "Dalil Hadits: Penetapan Ma'iyyah yang Suci & Rukyatullah di Akhirat Sebagaimana Bulan Purnama",
    subTopics: [
      "Hadits Kebersamaan: 'Afdhalul Iman An Ta'lama Annallaha Ma'aka Haytsuma Kunta'",
      "Hadits Larangan Berteriak Saat Doa karena Allah Maha Mendengar dan Maha Dekat",
      "Hadits Ru'yatullah: 'Kalian Akan Melihat Rabb Kalian Terang-benderang Seperti Melihat Bulan Purnama'",
    ],
    description:
      "Memadukan hadits kebersamaan pengawasan Allah dengan ketinggian-Nya, serta perumpamaan melihat Allah bagai melihat terangnya rembulan tanpa berdesak-desakan.",
  },
  {
    meetingNo: 22,
    title: "Sikap Ahlussunnah terhadap Hadits Sifat & Kedudukan Wasathiyyah di Antara Firqah Umat",
    subTopics: [
      "Kaidah Menerima Seluruh Hadits Sifat yang Shahih Tanpa Mengubah Makna",
      "Posisi Pertengahan Ahlussunnah dalam Bab Sifat: Antara Mu'aththilah dan Musyabbihah",
      "Posisi Pertengahan dalam Bab Af'al (Jabriyyah vs Qadariyyah) & Janji/Ancaman (Murji'ah vs Wa'idiyyah)",
      "Posisi Pertengahan dalam Status Pelaku Dosa (Khawarij vs Murji'ah) & Sahabat (Rafidhah vs Nawashib)",
    ],
    description:
      "Karakteristik wasathiyyah (keumatan moderat di atas kebenaran) Ahlussunnah yang berada di tengah-tengah kutub ekstrem kelompok menyimpang.",
  },
  {
    meetingNo: 23,
    title: "Konsistensi Mengimani Ketinggian, Kedekatan Allah, Al-Qur'an Kalamullah, & Ru'yatullah",
    subTopics: [
      "Harmonisasi Akal dan Dalil: Allah Maha Tinggi di Atas Arsy Sekaligus Maha Dekat dengan Ilmunya",
      "Menolak Pendapat Bid'ah Bahwa Kalamullah Hanyalah Makna Jiwa Tanpa Lafadz (Kullabiyyah/Asy'ariyyah)",
      "Menegaskan Keyakinan Salaf Bahwa Kaum Mukminin Menatap Wajah Allah Tanpa Hijab di Hari Kiamat",
    ],
    description:
      "Penegasan ulang prinsip keteguhan para imam mazhab terhadap keaslian lafadz dan makna Al-Qur'an serta kemuliaan nikmat memandang Allah.",
  },
  {
    meetingNo: 24,
    title: "Iman kepada Hari Akhir Bagian I: Fitnah Alam Kubur, Nikmat & Siksa Kubur, serta Tiupan Sangkakala",
    subTopics: [
      "Ujian dan Fitnah Kubur: Pertanyaan Tiga Malaikat Munkar dan Nakir kepada Setiap Mayit",
      "Kepastian Nikmat Kubur bagi Mukmin dan Adzab Kubur bagi Kafir/Munafik",
      "Tiupan Sangkakala Kebangkitan: Manusia Bangkit dari Kubur Tanpa Alas Kaki, Telanjang, & Belum Dikhitan",
      "Kedahsyatan Padang Mahsyar: Matahari Didekatkan dan Keringat Menenggelamkan Manusia",
    ],
    description:
      "Rincian fase pertama Hari Akhir dimulai dari sakaratul maut, alam barzakh, tiupan sangkakala Israfil, hingga manusia berdiri di hadapan Rabbul 'Alamin.",
  },
  {
    meetingNo: 25,
    title: "Iman kepada Hari Akhir Bagian II: Telaga (Haudh), Mizan, Shirath, Qantharah, Syafa'at & Surga/Neraka",
    subTopics: [
      "Telaga Nabi ﷺ (Al-Haudh Al-Maurud): Karakteristik Airnya Lebih Putih dari Susu & Lebih Manis dari Madu",
      "Penimbangan Amal di Al-Mizan, Pembagian Kitab Catatan, dan Pemeriksaan Hisab",
      "Membentangnya Jembatan Ash-Shirath di Atas Neraka Jahannam dan Hambatan Melewatinya",
      "Tempat Qantharah Penyucian Dendam, Pintu Surga, Syafa'at 'Uzhma, serta Rahmat Allah Mengeluarkan Kaum Mukmin dari Neraka",
    ],
    description:
      "Rangkaian peristiwa mahsyar pasca hisab: air telaga penawar dahaga, penimbangan hakiki amal, titian shirath, qantharah, hingga gerbang keabadian surga dan neraka.",
  },
  {
    meetingNo: 26,
    title: "Iman kepada Takdir Bagian I: Rukun Takdir & Dua Tingkatan Pertama (Al-'Ilm & Al-Kitabah)",
    subTopics: [
      "Kewajiban Mengimani Takdir yang Baik dan yang Buruk sebagai Rukun Iman Keenam",
      "Tingkatan Pertama Takdir: Al-'Ilm (Ilmu Allah yang Meliputi Segala Sesuatu Sejak Azali)",
      "Tingkatan Kedua Takdir: Al-Kitabah (Pencatatan Takdir Seluruh Makhluk di Lauhul Mahfuzh)",
      "Pena Takdir Telah Kering Menuliskan Ketetapan 50.000 Tahun Sebelum Langit dan Bumi Diciptakan",
    ],
    description:
      "Memahami dua rukun pertama dari empat tingkatan takdir menurut Ahlussunnah yang wajib diimani secara mutlak.",
  },
  {
    meetingNo: 27,
    title: "Iman kepada Takdir Bagian II: Al-Masyi'ah, Al-Khalq, & Ketiadaan Pertentangan dengan Syariat",
    subTopics: [
      "Tingkatan Ketiga: Al-Masyi'ah (Kehendak Allah yang Meliputi Segala Wujud)",
      "Tingkatan Keempat: Al-Khalq (Allah Pencipta Seluruh Makhluk dan Segala Perbuatan Mereka)",
      "Manusia Memiliki Kehendak dan Pilihan Nyata dalam Beramal Tanpa Paksaan (Bantahan Jabriyyah)",
      "Tidak Ada Pertentangan Antara Takdir Allah dengan Kewajiban Menjalankan Perintah Syariat",
    ],
    description:
      "Mendudukkan secara proporsional antara kemahakuasaan takdir Allah dengan tanggung jawab amal hamba, membantah kaum Qadariyyah dan Jabriyyah.",
  },
  {
    meetingNo: 28,
    title: "Hakikat Iman Menurut Konsep Ahlussunnah Wal Jama'ah & Hukum Pelaku Dosa Besar",
    subTopics: [
      "Pilar Definisi Iman: Keyakinan Hati, Perkataan Lisan, dan Realisasi Amal Perbuatan",
      "Iman Bertambah dengan Ketaatan dan Berkurang karena Kemaksiatan",
      "Status Pelaku Dosa Besar di Dunia: Mukmin Naqisul Iman / Fasik Melli, Tidak Kafir (Bantahan Khawarij)",
      "Status Pelaku Dosa Besar di Akhirat: Di Bawah Kehendak Allah (Tahta Masyii'atillah) (Bantahan Mu'tazilah)",
    ],
    description:
      "Konsep integral iman Ahlussunnah bahwa amal merupakan bagian dari iman, serta panduan moderat dalam menyikapi mukmin yang terjerumus dosa besar.",
  },
  {
    meetingNo: 29,
    title: "Kewajiban terhadap Sahabat Nabi ﷺ: Kebersihan Hati/Lisan & Keutamaan Khulafaur Rasyidin",
    subTopics: [
      "Kewajiban Menjaga Hati dan Lisan dari Membenci dan Mencela Sahabat Nabi ﷺ",
      "Keutamaan Para Sahabat: Generasi Muhajirin, Anshar, Ahli Badr, dan Bai'atur Ridhwan",
      "Tingkatan Keutamaan Khulafaur Rasyidin: Abu Bakar, Umar, Utsman, dan Ali Radhiyallahu 'Anhum",
      "Kesepakatan Ahlussunnah Mendudukkan Khilafah Sesuai Urutan Keutamaan Mereka",
    ],
    description:
      "Kewajiban berlepas diri dari celaan terhadap sahabat nabi, memuliakan para pembela risalah, dan menghormati konsensus urutan kekhalifahan.",
  },
  {
    meetingNo: 30,
    title: "Kedudukan Ahlul Bait (Keluarga Nabi) & Ummahatul Mu'minin (Istri-Istri Nabi ﷺ)",
    subTopics: [
      "Hak Cinta, Loyalitas, dan Penghormatan kepada Ahlul Bait Nabi Muhammad ﷺ",
      "Menunaikan Wasiat Nabi ﷺ di Ghadir Khum Terkait Hak-Hak Keluarga Beliau",
      "Kedudukan Para Istri Nabi ﷺ sebagai Ummahatul Mu'minin di Dunia dan Akhirat",
      "Keutamaan Khadijah binti Khuwailid dan Aisyah Ash-Shiddiqah Radhiyallahu 'Anhuma",
    ],
    description:
      "Menempatkan keluarga dan istri-istri Nabi ﷺ pada kedudukan mulia yang semestinya tanpa kultus ghuluw ala Syiah dan tanpa kebencian ala Nawashib.",
  },
  {
    meetingNo: 31,
    title: "Berlepas Diri dari Kaum Rafidhah & Khawarij serta Aqidah tentang Karamah Para Wali",
    subTopics: [
      "Bara'ah (Berlepas Diri) dari Celaan Rafidhah kepada Sahabat dan Pengkafiran Khawarij",
      "Sikap Diam Menahan Diri dari Perselisihan yang Terjadi di Antara Para Sahabat",
      "Keyakinan Adanya Karamah Para Wali Allah yang Bertakwa dan Berada di Atas Sunnah",
      "Membedakan Karamah Wali Syar'i dengan Tipu Daya Sihir dan Khurafat Dukun Setan",
    ],
    description:
      "Menjaga kesucian sejarah sahabat serta memahami hakikat karamah sebagai anugerah Allah bagi hamba yang bertakwa, bukan alat mencari popularitas.",
  },
  {
    meetingNo: 32,
    title: "Karakteristik Khusus Ahlussunnah: Mengikuti Sunnah, Menjauhi Bid'ah, & Menjaga Persatuan",
    subTopics: [
      "Prinsip Ittiba' As-Sunnah dan Menjauhi Perkara Baru dalam Agama (Bid'ah)",
      "Makna 'Al-Jama'ah': Bersatu di Atas Kebenaran Bersama Pemimpin Kaum Muslimin",
      "Kewajiban Menegakkan Shalat Berjamaah, Shalat Jum'at, Jihad, dan Haji Bersama Pemimpin Baik Maupun Fajir",
      "Menjaga Hubungan Ukhuwah Islamiyyah dan Saling Menasihati dalam Kebajikan",
    ],
    description:
      "Identitas sejati Ahlussunnah Wal Jama'ah dalam mengamalkan sunnah zahir dan batin, menentang perpecahan kelompok, dan menjaga keutuhan jamaah.",
  },
  {
    meetingNo: 33,
    title: "Penyempurna Akidah Ahlussunnah: Amar Ma'ruf Nahi Munkar, Akhlak Mulia & Imtihan Akhir",
    subTopics: [
      "Kewajiban Menegakkan Amar Ma'ruf Nahi Munkar Sesuai Ketentuan Syariat",
      "Realisasi Akhlak Mulia: Berbakti kepada Orang Tua, Silaturahmi, Menepati Janji, dan Rendah Hati",
      "Karakter Berani Saat Genting, Sabar Menghadapi Ujian, dan Bersyukur atas Nikmat",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Menyeluruh Matan Al-Aqidah Al-Wasithiyah",
    ],
    description:
      "Puncak kesempurnaan akidah yang berbuah adab luhur dan akhlak mulia dalam kehidupan sehari-hari, diakhiri dengan evaluasi imtihan akhir.",
  },
];

/**
 * Data Silabus Pembelajaran Hadits:
 * Al-Arba'in An-Nawawiyyah wa Ziyadatu Ibni Rajab (Al-Imam An-Nawawi & Ibnu Rajab Al-Hanbali)
 * 51 Pertemuan (Mencakup Biografi & Muqaddimah, 42 Hadits Al-Arba'in Inti, 8 Hadits Ziyadah Ibnu Rajab hingga Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_ARBAIN_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah & Biografi: Urgensi Mempelajari Hadits Nabi ﷺ & Mengenal Penulis",
    subTopics: [
      "Biografi Ringkas Al-Imam Yahya bin Syaraf An-Nawawi (Penyusun 42 Hadits Al-Arba'in)",
      "Biografi Ringkas Al-Imam Zainuddin Ibnu Rajab Al-Hanbali (Penyempurna Menjadi 50 Hadits)",
      "Urgensi Menghafal, Memahami, dan Mengamalkan Hadits-Hadits Induk Kaidah Islam",
    ],
    description:
      "Pengantar kurikulum hadits, memahami kemuliaan sanad keilmuan para imam, serta keutamaan menghafal hadits-hadits pokok yang menjadi poros syariat Islam.",
  },
  {
    meetingNo: 2,
    title: "Hadits 1: Amalan Tergantung Niat & Hijrah Hakiki (Innamal A'maalu bin Niyyaat)",
    subTopics: [
      "Kedudukan Hadits Niat sebagai Sepertiga Ilmu dan Poros Segala Amalan",
      "Perbedaan Antara Niat Ibadah dengan Niat Kebiasaan (Tamyiizul 'Ibadat)",
      "Ikhlas Semata karena Allah vs Bahaya Hijrah karena Motif Duniawi atau Wanita",
    ],
    description:
      "Kaidah fundamental bahwa sah dan berpahalanya suatu amalan ditentukan oleh keikhlasan niat di dalam hati.",
  },
  {
    meetingNo: 3,
    title: "Hadits 2: Hadits Jibril Mengenai Tingkatan Agama (Islam, Iman, Ihsan, & Tanda Kiamat)",
    subTopics: [
      "Kisah Kedatangan Malaikat Jibril 'Alaihissalam Menyerupai Sosok Lelaki Berpakaian Putih",
      "Tiga Tingkatan Din: Islam (Rukun Lahir), Iman (Rukun Batin), dan Ihsan (Puncak Muraqabah)",
      "Tanda-Tanda Dekatnya Hari Kiamat: Budak Melahirkan Tuannya & Penggembala Berlomba Meninggikan Gedung",
    ],
    description:
      "Ummus Sunnah (Induk Seluruh Hadits) yang merangkum definisi syariat lahiriah, keimanan batiniah, dan derajat ihsan dalam beribadah.",
  },
  {
    meetingNo: 4,
    title: "Hadits 3: Fondasi Lima Rukun Bangunan Islam (Buniya Al-Islam 'Ala Khams)",
    subTopics: [
      "Perumpamaan Islam Bagaikan Bangunan Kubah Kokoh yang Ditegakkan di Atas Lima Pilar",
      "Pilar Utama: Syahadat Laa Ilaaha Illallah wa Anna Muhammadar Rasulullah",
      "Kewajiban Menegakkan Shalat, Menunaikan Zakat, Haji ke Baitullah, dan Puasa Ramadhan",
    ],
    description:
      "Memahami struktur bangunan Islam yang tidak akan tegak berdiri tanpa kelima rukun pondasi utamanya.",
  },
  {
    meetingNo: 5,
    title: "Hadits 4: Fase Penciptaan Janin, Penulisan Empat Takdir & Akhir Hayat Manusia",
    subTopics: [
      "Fase 40 Hari: Nuthfah (Air Mani), 'Alaqah (Segumpal Darah), dan Mudhghah (Segumpal Daging)",
      "Peniupan Ruh oleh Malaikat & Pencatatan 4 Perkara: Rezeki, Ajal, Amal, dan Bahagia/Celaka",
      "Ketetapan Takdir Allah dan Urgensi Senantiasa Memohon Husnul Khatimah",
    ],
    description:
      "Pelajaran agung mengenai keajaiban biologis penciptaan manusia di rahim ibu, penetapan takdir azali, dan penentu akhir amal perbuatan.",
  },
  {
    meetingNo: 6,
    title: "Hadits 5: Penolakan Amalan Bid'ah dalam Urusan Agama (Man Ahdatsa fi Amrina)",
    subTopics: [
      "Kaidah Emas Penerimaan Amal: Ikhlas Mengikuti Dalil vs Tertolaknya Seluruh Bid'ah",
      "Perbedaan Perkara Baru dalam Agama (Bid'ah Dholalah) dengan Inovasi Urusan Duniawi",
      "Teks Riwayat: 'Man Ahdatsa...' dan 'Man 'Amila 'Amalan Laysa 'Alaihi Amruna Fahuwa Radd'",
    ],
    description:
      "Timbangan amalan zahir penolak segala macam ritual dan ajaran baru dalam agama yang tidak bersumber dari Nabi ﷺ.",
  },
  {
    meetingNo: 7,
    title: "Hadits 6: Perkara Halal, Haram, Syubhat, & Kedudukan Hati (Innal Halala Bayyinun)",
    subTopics: [
      "Klasifikasi Tiga Hukum: Halal yang Jelas, Haram yang Nyata, dan Wilayah Samar (Syubhat)",
      "Kewajiban Sikap Wara': Menghindari Syubhat Demi Menjaga Kehormatan Agama dan Diri",
      "Perumpamaan Penggembala di Sekitar Batas Larangan Raja (Himaa)",
      "Segumpal Darah (Al-Mudhghah): Hati yang Sehat Kunci Kebaikan Seluruh Raga",
    ],
    description:
      "Panduan hidup bersih dari harta dan perbuatan syubhat serta pembinaan kesucian hati dari noda dosa.",
  },
  {
    meetingNo: 8,
    title: "Hadits 7: Agama Adalah Nasihat (Ad-Dinu An-Nashihah)",
    subTopics: [
      "Makna Luas Kata 'An-Nashihah' (Ketulusan dan Menghendaki Kebaikan)",
      "Nasihat untuk Allah: Mentauhidkan dan Tidak Menyekutukan-Nya",
      "Nasihat untuk Kitab-Nya: Mengimani, Membaca, dan Mengamalkan Hukum-Hukumnya",
      "Nasihat untuk Rasul-Nya: Mencintai, Meneladani, dan Membela Sunnah Beliau ﷺ",
      "Nasihat untuk Pemimpin Kaum Muslimin dan Masyarakat Awam",
    ],
    description:
      "Penegasan bahwa ruh keberagamaan seorang muslim berporos pada ketulusan cinta dan saling menasihati demi kebenaran.",
  },
  {
    meetingNo: 9,
    title: "Hadits 8: Kehormatan Nyawa dan Harta Kaum Muslimin (Umirtu an Uqaatilan Naas)",
    subTopics: [
      "Perintah Memerangi Kaum Musyrikin Hingga Bersyahadatain, Menegakkan Shalat, dan Bayar Zakat",
      "Terlindunginya Darah dan Harta Seseorang dengan Menampakkan Islam",
      "Kaidah Menghukumi Zahir Manusia dan Menyerahkan Urusan Niat Rahasia Batin kepada Allah",
    ],
    description:
      "Prinsip perlindungan hak asasi nyawa dan kehormatan dalam Islam serta batasan hukum zahir peradilan syar'i.",
  },
  {
    meetingNo: 10,
    title: "Hadits 9: Menjalankan Perintah Semampu Daya & Larangan Tasyaddud (Maa Nahaytukum 'Anhu)",
    subTopics: [
      "Kewajiban Menjauhi Seluruh Larangan Secara Total Tanpa Tawar-Menawar",
      "Melaksanakan Perintah Agama Sesuai Batas Kemampuan (Maa Istatha'tum)",
      "Larangan Banyak Bertanya yang Memperberat Diri dan Larangan Berselisih atas Para Nabi",
    ],
    description:
      "Kaidah kemudahan syariat Islam dalam menjalankan kewajiban fardhu dan ketegasan mutlak dalam meninggalkan larangan.",
  },
  {
    meetingNo: 11,
    title: "Hadits 10: Rezeki Halal sebagai Syarat Utama Terkabulnya Doa (Innallaha Thayyibun)",
    subTopics: [
      "Sifat Allah Maha Thayyib (Suci dari Segala Cacat) dan Hanya Menerima yang Thayyib",
      "Perintah Memakan yang Halal Berlaku Sama bagi Para Rasul dan Kaum Beriman",
      "Kisah Musafir Berambut Kusut Berdoa 'Yaa Rabb' Namun Makan dan Pakaiannya dari yang Haram",
    ],
    description:
      "Pentingnya membersihkan rezeki dari harta haram karena menjadi penyebab utama tertolaknya doa dan ibadah di sisi Allah.",
  },
  {
    meetingNo: 12,
    title: "Hadits 11: Meninggalkan Keraguan Menuju Ketenangan Keyakinan (Da' Maa Yaribuka)",
    subTopics: [
      "Prinsip Dasar: 'Tinggalkan yang Meragukanmu Menuju Apa yang Tidak Meragukanmu'",
      "Karakteristik Kebenaran Mendatangkan Ketenangan Jiwa (Thuma'ninah)",
      "Karakteristik Kebatilan dan Dosa Senantiasa Menimbulkan Kegelisahan dan Keraguan (Raibah)",
    ],
    description:
      "Standar wara' seorang mukmin sejati dalam mengambil keputusan yang bebas dari syubhat dan keragu-raguan batin.",
  },
  {
    meetingNo: 13,
    title: "Hadits 12: Meninggalkan Perkara yang Tidak Bermanfaat (Tarkuhu Maa Laa Ya'niih)",
    subTopics: [
      "Tanda Kesempurnaan Keislaman Seseorang: Meninggalkan Hal yang Tak Berfaedah",
      "Menjaga Waktu dan Energi dari Obrolan Kosong, Kepo (Fudhul), dan Perbuatan Sia-sia",
      "Fokus pada Kebaikan Akhirat dan Maslahat Dunia yang Nyata",
    ],
    description:
      "Kaidah manajemen waktu dan etika luhur seorang muslim untuk senantiasa memprioritaskan perkara yang bernilai ibadah.",
  },
  {
    meetingNo: 14,
    title: "Hadits 13: Kesempurnaan Iman: Mencintai Kebaikan untuk Saudaranya (Laa Yu'minu Ahadukum)",
    subTopics: [
      "Mencintai untuk Saudaranya Apa yang Ia Cintai untuk Dirinya Sendiri",
      "Pembersihan Hati dari Penyakit Hasad, Iri, Dengki, dan Egoisme Pribadi",
      "Tuntutan Ukhuwah Islamiyyah yang Saling Menguatkan dan Mendoakan",
    ],
    description:
      "Indikator kematangan iman seorang mukmin tercermin dari kelapangan dadanya mengharapkan kebaikan dan hidayah bagi saudaranya.",
  },
  {
    meetingNo: 15,
    title: "Hadits 14: Tiga Penyebab Halalnya Darah Seorang Muslim (Laa Yahillu Damumri'in)",
    subTopics: [
      "Kehormatan Darah Seorang Muslim yang Bersaksi Laa Ilaaha Illallah",
      "Tiga Kasus Pengecualian Hukuman Mati: Pezina Muhshan (Sudah Menikah Sah)",
      "Qishash Nyawa Dibalas Nyawa bagi Pelaku Pembunuhan Berencana yang Sengaja",
      "Orang yang Murtad Keluar dari Agama Islam dan Memisahkan Diri dari Jamaah Kaum Muslimin",
    ],
    description:
      "Hukum syariat peradilan jinayat dalam memelihara ketertiban masyarakat dan sakralnya nyawa manusia.",
  },
  {
    meetingNo: 16,
    title: "Hadits 15: Berkata Baik atau Diam, Memuliakan Tetangga, & Adab Menjamu Tamu",
    subTopics: [
      "Kaitan Erat Antara Iman kepada Hari Akhir dengan Pengendalian Lisan",
      "Kewajiban Berkata yang Bernilai Kebaikan atau Memilih Diam Selamat",
      "Hak Tetangga dan Larangan Mengganggu Ketenteraman Mereka",
      "Adab Memuliakan Tamu dan Batasan Jamuan Wajib (Dhiyafah)",
    ],
    description:
      "Tiga pilar adab sosial kemasyarakatan yang menjadi barometer keimanan seorang mukmin kepada Allah dan hari akhirat.",
  },
  {
    meetingNo: 17,
    title: "Hadits 16: Larangan Cepat Marah & Menahan Hawa Nafsu (Laa Taghdhab)",
    subTopics: [
      "Wasiat Emas Nabi ﷺ yang Diulang Berkali-kali: 'Janganlah Engkau Marah!'",
      "Bahaya Ledakan Amarah yang Merusak Hubungan, Akal Sehat, dan Keimanan",
      "Kiat-Kiat Meredam Amarah: Ta'awwudz, Merubah Posisi, Berwudhu, dan Diam",
    ],
    description:
      "Pengendalian emosi sebagai puncak kekuatan kepribadian seorang muslim sejati ('bukanlah orang kuat yang menang gulat').",
  },
  {
    meetingNo: 18,
    title: "Hadits 17: Kewajiban Berbuat Ihsan dalam Segala Hal Termasuk Menyembelih Hewan",
    subTopics: [
      "Kewajiban Mutlak Berbuat Ihsan (Terbaik dan Profesional) dalam Setiap Pekerjaan",
      "Adab Mengqishash / Menghukum Mati dengan Cara yang Tidak Menyiksa",
      "Adab Menyembelih Hewan: Menajamkan Pisau Belati dan Menenangkan Hewan Sembelihan",
    ],
    description:
      "Ajaran welas asih dan etika universal Islam yang mencakup perlakuan beradab kepada sesama manusia hingga binatang ternak.",
  },
  {
    meetingNo: 19,
    title: "Hadits 18: Bertakwa di Mana Pun Berada, Menyusul Dosa dengan Amal Shalih & Akhlak Mulia",
    subTopics: [
      "Bertakwa kepada Allah di Manapun Berada (Dalam Kesendirian Maupun Keramaian)",
      "Mengiringi Perbuatan Buruk dengan Kebaikan yang Akan Menghapuskannya",
      "Bergaul dengan Sesama Manusia Menggunakan Akhlak yang Terpuji (Husnul Khuluq)",
    ],
    description:
      "Trilogi hubungan agung: ketaatan batin kepada Sang Pencipta, perbaikan diri terus-menerus, dan keluhuran perangai kepada sesama manusia.",
  },
  {
    meetingNo: 20,
    title: "Hadits 19: Wasiat Agung kepada Ibnu Abbas: Menjaga Batasan Allah & Tawakkal Takdir",
    subTopics: [
      "Jagalah Batasan Syariat Allah, Niscaya Allah Menjagamu di Setiap Langkahmu",
      "Hanya Meminta Pertolongan dan Memohon Perlindungan kepada Allah Semata",
      "Keyakinan Takdir: Seluruh Makhluk Tak Mampu Memberi Manfaat atau Madharat Tanpa Izin Allah",
      "Pena Takdir Telah Diangkat dan Lembaran Catatan Takdir Telah Mengering",
    ],
    description:
      "Fondasi aqidah tauhid paling agung bagi generasi muda untuk menumbuhkan keberanian hakiki dan ketergantungan mutlak hanya kepada Allah.",
  },
  {
    meetingNo: 21,
    title: "Hadits 20: Rasa Malu Merupakan Bagian Pokok dari Buah Keimanan (Idza Lam Tastahi)",
    subTopics: [
      "Warisan Ajaran Para Nabi Terdahulu: 'Jika Engkau Tidak Malu, Berbuatlah Sesukamu'",
      "Rasa Malu kepada Allah yang Menghalangi Hamba Berbuat Maksiat dalam Kesunyian",
      "Rasa Malu kepada Manusia yang Menjaga Kehormatan Moral dan Wibawa Diri",
    ],
    description:
      "Memahami fungsi rasa malu sebagai benteng pertahanan moral terakhir yang melindungi integritas keimanan manusia.",
  },
  {
    meetingNo: 22,
    title: "Hadits 21: Keistiqamahan Sejati di Atas Landasan Iman (Qul Aamantu Billaah Tsummas Taqim)",
    subTopics: [
      "Jawaban Paling Singkat dan Padat Mengenai Inti Pokok Ajaran Islam",
      "Meneguhkan Pondasi Iman kepada Allah dalam Hati dan Ikrar Lisan",
      "Istiqamah: Berjalan Lurus Menjalankan Ketaatan dan Menjauhi Kemaksiatan Hingga Wafat",
    ],
    description:
      "Kunci kebahagiaan dunia dan akhirat terletak pada kemantapan tauhid yang diiringi dengan konsistensi amal shalih (istiqamah).",
  },
  {
    meetingNo: 23,
    title: "Hadits 22: Jalan Masuk Surga dengan Menunaikan Amalan-Amalan Wajib",
    subTopics: [
      "Pertanyaan Shahabat: Apakah Cukup Shalat Fardhu, Puasa Ramadhan, Halalkan Halal & Haramkan Haram?",
      "Penegasan Rasulullah ﷺ: 'Ya, Engkau Akan Masuk Surga!'",
      "Prioritas Utama Menunaikan Kewajiban Fardhu Sebelum Mengejar Amalan Nafilah",
    ],
    description:
      "Kabar gembira bagi kaum muslimin bahwa ketaatan konsisten pada amalan fardhu dan menjauhi keharaman sudah cukup menjamin surga.",
  },
  {
    meetingNo: 24,
    title: "Hadits 23: Jawami'ul Khair: Bersuci, Tahmid, Shalat, Sedekah, Sabar, & Al-Qur'an",
    subTopics: [
      "Kesucian Lahir dan Batin Merupakan Separuh dari Keimanan (Syathrul Iman)",
      "Alhamdulillah Memenuhi Timbangan Mizan & Subhanallah Memenuhi Langit dan Bumi",
      "Shalat Adalah Cahaya, Sedekah Adalah Bukti Nyata, dan Sabar Adalah Pelita",
      "Al-Qur'an Akan Menjadi Pembelamu atau Menjadi Penuntut Dakwaan Terhadapmu",
    ],
    description:
      "Kumpulan wasiat emas perniagaan akhirat yang merangkum seluruh instrumen ibadah pensuci jiwa dan penambah timbangan amal.",
  },
  {
    meetingNo: 25,
    title: "Hadits 24: Hadits Qudsi: Keharaman Berbuat Zhalim & Kemahakayaan Allah",
    subTopics: [
      "Allah Mengharamkan Kezhaliman atas Diri-Nya dan Mengharamkannya di Antara Manusia",
      "Seluruh Hamba Tersesat Kecuali yang Diberi Hidayah & Lapar Kecuali yang Diberi Makan",
      "Ketaatan Seluruh Makhluk Tak Menambah Kerajaan Allah & Maksiat Tak Mengurangi-Nya",
      "Allah Mencatat Seluruh Amal Hamba untuk Dibalas Sempurna di Akhirat",
    ],
    description:
      "Salah satu hadits qudsi paling agung tentang pensucian Allah dari sifat zhalim, kemahakayaan-Nya yang mutlak, dan kelemahan hamba di hadapan-Nya.",
  },
  {
    meetingNo: 26,
    title: "Hadits 25: Luasnya Pintu Sedekah bagi Kaum Dhu'afa (Dzahaba Ahlud Dutsur)",
    subTopics: [
      "Kecemburuan Mulia Kaum Miskin Terhadap Orang Kaya yang Banyak Beramal Harta",
      "Setiap Tasbih, Tahmid, Tahlil, dan Takbir Bernilai Sedekah Pahala",
      "Amar Ma'ruf Nahi Munkar dan Hubungan Suami-Istri yang Halal Bernilai Sedekah",
    ],
    description:
      "Keadilan syariat Islam membuka selebar-lebarnya ladang pahala sedekah non-materi bagi setiap hamba tanpa terkecuali.",
  },
  {
    meetingNo: 27,
    title: "Hadits 26: Hak Sedekah 360 Persendian & Ragam Amal Kebaikan Harian",
    subTopics: [
      "Kewajiban Mensyukuri 360 Ruas Tulang Persendian Tubuh Manusia Setiap Hari",
      "Mendamaikan Dua Pihak yang Berselisih Secara Adil Bernilai Sedekah",
      "Membantu Menaikkan Barang, Berucap Kata yang Baik, dan Melangkah Menuju Shalat",
      "Menyingkirkan Duri atau Rintangan dari Tengah Jalan",
    ],
    description:
      "Panduan praktis berbuat kebajikan harian untuk mensyukuri nikmat kesehatan fisik yang dianugerahkan Sang Pencipta.",
  },
  {
    meetingNo: 28,
    title: "Hadits 27: Definisi Hakiki Kebaikan (Al-Birr) dan Dosa (Al-Itsm)",
    subTopics: [
      "Kebaikan yang Sempurna (Al-Birr) Adalah Akhlak yang Luhur dan Mulia",
      "Dosa (Al-Itsm) Adalah Apa yang Mengganjal dan Meresahkan di Dalam Dada",
      "Fatwa Hati Nurani Mukmin (Istafti Qalbaka) sebagai Alarm Pembeda Kebenaran",
    ],
    description:
      "Memahami parameter fitrah seorang mukmin dalam mengenali hakikat kebaikan budi pekerti dan menjauhi kegelisahan dosa.",
  },
  {
    meetingNo: 29,
    title: "Hadits 28: Wajib Taat Pemimpin, Gigit Sunnah Khulafaur Rasyidin, & Waspada Bid'ah",
    subTopics: [
      "Khutbah Perpisahan Nabi ﷺ yang Menggetarkan Hati dan Mengalirkan Air Mata",
      "Wajib Mendengar dan Taat kepada Pemimpin Kaum Muslimin Meskipun Seorang Budak",
      "Kewajiban Menggigit Sunnah Nabi dan Sunnah Khulafaur Rasyidin dengan Gigi Geraham",
      "Peringatan Tegas Menjauhi Perkara-Perkara Baru dalam Agama (Kullu Bid'atin Dhalalah)",
    ],
    description:
      "Pedoman keselamatan akidah dan politik syar'i di tengah badai perpecahan umat dan maraknya inovasi bid'ah.",
  },
  {
    meetingNo: 30,
    title: "Hadits 29: Jalan Menuju Surga: Rukun Islam, Pintu Kebaikan, & Menjaga Lisan",
    subTopics: [
      "Dialog Mu'adz bin Jabal: Amalan yang Memasukkan ke Surga dan Menjauhkan dari Neraka",
      "Pintu-Pintu Kebaikan: Puasa Perisai, Sedekah Pemadam Dosa, dan Shalat Malam (Tahajjud)",
      "Pokok Perkara (Islam), Tiangnya (Shalat), dan Puncak Tertingginya (Jihad)",
      "Pangkal Kendali Seluruh Kebaikan: Menahan dan Menjaga Lidah dari Ucapan Maksiat",
    ],
    description:
      "Peta navigasi ibadah terlengkap dari shalat malam hingga menahan lisan agar tidak tersungkur ke dalam jurang neraka.",
  },
  {
    meetingNo: 31,
    title: "Hadits 30: Batasan Hukum Syariat: Fara'idh, Hudud, Mahariim, & Rahmah Allah",
    subTopics: [
      "Kewajiban Menjaga Perkara-Perkara Fardhu Tanpa Mengabaikannya",
      "Larangan Melewati Batasan Hukum yang Telah Ditetapkan Allah (Hududullah)",
      "Larangan Keras Melanggar Perkara-Perkara yang Diharamkan",
      "Perkara yang Didiamkan Allah sebagai Rahmat Kasih Sayang Bukan karena Lupa",
    ],
    description:
      "Empat pilar hukum fiqih syariat Islam yang mengatur kewajiban, batasan larangan, dan keluasan hukum ibadah.",
  },
  {
    meetingNo: 32,
    title: "Hadits 31: Hakikat Zuhud: Kunci Meraih Cinta Allah dan Cinta Sesama Manusia",
    subTopics: [
      "Wasiat Meraih Dua Cinta: Dicintai Allah dan Dicintai oleh Sesama Manusia",
      "Zuhud Terhadap Duniawi Berbuah Keridhaan dan Cinta Allah Ta'ala",
      "Zuhud Terhadap Harta Milik Orang Lain (Tidak Tamak) Berbuah Kecintaan Manusia",
    ],
    description:
      "Memahami hakikat zuhud yang benar di hati tanpa harus hidup miskin atau meninggalkan usaha yang halal.",
  },
  {
    meetingNo: 33,
    title: "Hadits 32: Kaidah Fiqih Akbar 'Laa Dharara wa Laa Dhiraar'",
    subTopics: [
      "Makna Dharar (Menimbulkan Bahaya) dan Dhiraar (Saling Membalas Bahaya)",
      "Aplikasi Kaidah dalam Hubungan Muamalah, Rumah Tangga, dan Hak Tetangga",
      "Pencegahan Kerusakan (Daf'ul Mafasid) Didahulukan atas Mengambil Maslahat",
    ],
    description:
      "Kaidah hukum Islam fundamental yang mengharamkan segala bentuk tindakan merugikan dan membahayakan diri sendiri maupun orang lain.",
  },
  {
    meetingNo: 34,
    title: "Hadits 33: Kaidah Peradilan: Beban Bukti bagi Penuntut & Sumpah bagi Tergugat",
    subTopics: [
      "Menjaga Harta dan Darah Masyarakat dari Klaim Tuduhan Palsu Orang yang Tamak",
      "Prinsip Hukum: 'Al-Bayyinatu 'Alal Mudda'ii' (Penuntut Wajib Membawa Bukti Nyata)",
      "Prinsip Hukum: 'Al-Yamiinu 'Ala Man Ankara' (Terdakwa Bersumpah Bila Mengingkari)",
    ],
    description:
      "Fondasi sistem peradilan hukum Islam yang menjunjung tinggi praduga tak bersalah dan kepastian hukum pembuktian.",
  },
  {
    meetingNo: 35,
    title: "Hadits 34: Tiga Tingkatan Merubah Kemungkaran (Man Ra'aa Minkum Munkaran)",
    subTopics: [
      "Kewajiban Mengubah Kemungkaran dengan Tangan/Kekuasaan bagi Penguasa & Kepala Keluarga",
      "Mengubah Kemungkaran dengan Lisan/Nasihat bagi Para Ulama dan Penuntut Ilmu",
      "Mengingkari Kemungkaran dengan Hati sebagai Standar Selemah-lemah Iman",
    ],
    description:
      "Panduan bertahap dan bijaksana dalam menegakkan amar ma'ruf nahi munkar sesuai kemampuan dan kapasitas diri.",
  },
  {
    meetingNo: 36,
    title: "Hadits 35: Persaudaraan Islam: Larangan Hasad, Najasy, Menghina, & Merendahkan",
    subTopics: [
      "Keharaman Saling Mendengki (Hasad), Manipulasi Harga (Najasy), dan Saling Membenci",
      "Setiap Muslim Adalah Saudara: Tidak Boleh Menzhalimi, Menelantarkan, atau Meremehkan",
      "Isyarat Nabi ﷺ: 'Takwa Itu Letaknya di Sini' (Menunjuk ke Dada Tiga Kali)",
      "Haramnya Darah, Harta, dan Kehormatan Seorang Muslim bagi Muslim Lainnya",
    ],
    description:
      "Deklarasi piagam persaudaraan muslim universal yang mengharamkan rasisme, arogansi sosial, dan permusuhan internal.",
  },
  {
    meetingNo: 37,
    title: "Hadits 36: Membantu Kesulitan Sesama, Menuntut Ilmu, & Kemuliaan Majelis Dzikir",
    subTopics: [
      "Barangsiapa Melapangkan Kesulitan Mukmin, Allah Lapangkan Kesulitannya di Hari Kiamat",
      "Keutamaan Menutup Aib Saudara Muslim dan Allah Senantiasa Menolong Hamba yang Menolong Saudaranya",
      "Kemudahan Jalan Menuju Surga bagi Penuntut Ilmu Syar'i",
      "Turunnya Sakinah, Rahmat, dan Naungan Sayap Malaikat di Majelis Pembacaan Al-Qur'an",
    ],
    description:
      "Ganjaran berlipat ganda bagi para pejuang kemanusiaan, penuntut ilmu, dan ahli Al-Qur'an di dunia dan akhirat.",
  },
  {
    meetingNo: 38,
    title: "Hadits 37: Keadilan & Kemurahan Allah dalam Pencatatan Niat serta Amal Perbuatan",
    subTopics: [
      "Pencatatan Malaikat terhadap Niat Baik yang Belum Diamalkan (Dicatat 1 Kebaikan Sempurna)",
      "Niat Baik yang Diwujudkan dalam Amal Nyata Dibalas 10 Hingga 700 Kali Lipat Kebaikan",
      "Niat Buruk yang Dibatalkan karena Takut kepada Allah Dicatat 1 Kebaikan Penuh",
      "Niat Buruk yang Dilakukan Hanya Dicatat 1 Dosa atau Diampuni oleh Allah",
    ],
    description:
      "Maha luasnya karunia dan kasih sayang Allah Ta'ala dalam melipatgandakan pahala kebaikan dan membatasi sanksi dosa.",
  },
  {
    meetingNo: 39,
    title: "Hadits 38: Hadits Qudsi: Ancaman bagi Musuh Wali Allah & Meraih Kedekatan (Wala')",
    subTopics: [
      "Pengumuman Perang dari Allah bagi Siapa Saja yang Memusuhi Kekasih (Wali) Allah",
      "Taqarrub dengan Amalan Fardhu: Ibadah yang Paling Dicintai oleh Allah",
      "Taqarrub dengan Amalan Sunnah (Nawafil) Membuahkan Derajat Cinta Tertinggi dari Allah",
      "Penjagaan Allah atas Pendengaran, Penglihatan, Tangan, dan Terkabulnya Segala Doa",
    ],
    description:
      "Tingkatan derajat perwalian hakiki dan jaminan perlindungan mutlak bagi hamba-hamba Allah yang bertakwa dan istiqamah.",
  },
  {
    meetingNo: 40,
    title: "Hadits 39: Kemurahan Syariat: Pemaafan atas Kekeliruan, Lupa, & Keterpaksaan",
    subTopics: [
      "Kasih Sayang Allah Menggugurkan Dosa karena Keliru Tanpa Sengaja (Al-Khatha')",
      "Gugurnya Dosa Akibat Lupa (An-Nisyaan) dalam Pelanggaran Hukum Syariat",
      "Keringanan Hukum bagi Orang yang Dipaksa Berbuat Dosa di Luar Kehendaknya (Al-Istikrah)",
    ],
    description:
      "Kaidah pemaafan ilahi yang menegaskan keadilan hukum Islam bahwa sanksi dosa hanya berlaku atas kesengajaan dan kesadaran.",
  },
  {
    meetingNo: 41,
    title: "Hadits 40: Visi Hidup Mukmin di Dunia Bagaikan Orang Asing atau Pengembara",
    subTopics: [
      "Pesan Nabi Memegang Pundak Ibnu Umar: 'Jadilah di Dunia Seperti Orang Asing atau Musafir'",
      "Nasihat Ibnu Umar: 'Jika di Sore Hari Jangan Menunggu Pagi, Jika di Pagi Hari Jangan Menunggu Sore'",
      "Memanfaatkan Waktu Sehat Sebelum Datang Sakit dan Masa Hidup Sebelum Menjemput Kematian",
    ],
    description:
      "Menyadari fana dan singkatnya kehidupan dunia serta menyiapkan bekal takwa terbaik menyongsong kehidupan abadi di akhirat.",
  },
  {
    meetingNo: 42,
    title: "Hadits 41: Menundukkan Kecenderungan Hawa Nafsu di Bawah Petunjuk Rasulullah ﷺ",
    subTopics: [
      "Tidak Sempurna Keimanan Seseorang Hingga Hawa Napsunya Mengikuti Ajaran yang Dibawa Nabi ﷺ",
      "Kewajiban Menjadikan Syariat sebagai Standar Penilai Kesukaan dan Kebencian Diri",
      "Bahaya Mengikuti Syahwat dan Logika Sendiri yang Menyelisihi Wahyu",
    ],
    description:
      "Kepatuhan total dan penundukan kehendak pribadi kepada ketetapan Allah dan sunnah Rasul-Nya.",
  },
  {
    meetingNo: 43,
    title: "Hadits 42: Tiga Kunci Meraih Luasnya Maghfirah dan Ampunan Allah",
    subTopics: [
      "Kunci Pertama: Senantiasa Berdoa Memohon Ampun Disertai Rasa Harap yang Kuat (Raja')",
      "Kunci Kedua: Memperbanyak Istighfar Kendati Dosa Menumpuk Memenuhi Langit",
      "Kunci Ketiga: Menghadap Allah Tanpa Menyekutukan-Nya dengan Sesuatu Pun (Tauhid Murni)",
    ],
    description:
      "Penutup 42 hadits matan inti Al-Arba'in An-Nawawiyyah yang memberikan harapan luas bagi orang berdosa untuk bertaubat dan bertauhid.",
  },
  {
    meetingNo: 44,
    title: "Hadits 43 (Ziyadah Ibnu Rajab 1): Kaidah Pembagian Warisan (Al-Fara'idh)",
    subTopics: [
      "Hadits: 'Serahkanlah Bagian Warisan Tertentu (Fara'idh) kepada Ahli Waris yang Berhak'",
      "Hak Ashabul Furudh (Istri, Suami, Ibu, Anak Perempuan, dll) Diprioritaskan",
      "Sisa Harta Warisan Diberikan kepada Kerabat Laki-Laki yang Paling Dekat Nasabnya ('Ashabah)",
    ],
    description:
      "Kaidah pokok ilmu mawaris dalam Islam untuk mewujudkan keadilan distribusi harta peninggalan keluarga.",
  },
  {
    meetingNo: 45,
    title: "Hadits 44 (Ziyadah Ibnu Rajab 2): Hukum Mahram Akibat Hubungan Sepersusuan (Radha'ah)",
    subTopics: [
      "Hadits: 'Diharamkan karena Sepersusuan Apa yang Diharamkan karena Nasab Kekerabatan'",
      "Syarat-Syarat Terjadinya Ikatan Radha'ah yang Mengharamkan Pernikahan",
      "Konsekuensi Hukum: Hak Melihat Tanpa Hijab, Larangan Menikah, Namun Tidak Saling Mewarisi",
    ],
    description:
      "Ketentuan fiqih munakahat tentang ikatan persusuan yang menjadikan seseorang berstatus mahram seumur hidup.",
  },
  {
    meetingNo: 46,
    title: "Hadits 45 (Ziyadah Ibnu Rajab 3): Keharaman Jual Beli Khamr, Bangkai, Babi, & Berhala",
    subTopics: [
      "Pengharaman Mutlak Jual Beli Khamr, Bangkai Hewan, Babi, dan Berhala Patung Sembahan",
      "Bantahan Tipu Daya Kaum Yahudi yang Mencairkan Lemak Bangkai untuk Diperjualbelikan",
      "Kaidah: Jika Allah Mengharamkan Sesuatu, Maka Haram Pula Memperjualbelikan Harganya",
    ],
    description:
      "Integritas perniagaan halal dalam syariat Islam dan pembatalan segala bentuk siasat muslihat menghalalkan yang haram.",
  },
  {
    meetingNo: 47,
    title: "Hadits 46 (Ziyadah Ibnu Rajab 4): Kaidah Komprehensif 'Kullu Muskirin Haraam'",
    subTopics: [
      "Hadits Penegasan: 'Setiap yang Memabukkan Adalah Khamr dan Setiap Khamr Adalah Haram'",
      "Pengharaman Zat yang Merusak dan Menghilangkan Kesadaran Akal Tanpa Terkecuali",
      "Hukum Narkotika, Minuman Keras Oplosan, dan Zat Psikoaktif Kontemporer",
    ],
    description:
      "Perlindungan akal (hifzhul 'aql) sebagai salah satu maqashid syariah tertinggi melalui pengharaman seluruh bentuk zat yang memabukkan.",
  },
  {
    meetingNo: 48,
    title: "Hadits 47 (Ziyadah Ibnu Rajab 5): Adab Makan & Proporsi Sepertiga Lambung",
    subTopics: [
      "Hadits: 'Tidak Ada Bejana yang Dipenuhi Anak Adam yang Lebih Buruk daripada Perutnya'",
      "Cukup Beberapa Suapan Makanan Bergizi untuk Menegakkan Tulang Sulbi Beribadah",
      "Kaidah Proporsi Ideal Lambung: Sepertiga untuk Makanan, Sepertiga untuk Minuman, dan Sepertiga untuk Udara",
    ],
    description:
      "Pedoman pola makan sehat dan proporsional menurut sunnah Nabi ﷺ demi menjaga kebugaran raga dan ketajaman qalb.",
  },
  {
    meetingNo: 49,
    title: "Hadits 48 (Ziyadah Ibnu Rajab 6): Empat Ciri & Tabiat Kemunafikan Tulen (Nifaq Amali)",
    subTopics: [
      "Empat Sifat Nifaq: Jika Berbicara Berdusta, Jika Berjanji Mengingkari",
      "Jika Diberi Amanah Berkhianat, dan Jika Berselisih/Bertengkar Berbuat Curang Melampaui Batas",
      "Bahaya Terjangkit Karakter Kemunafikan Amaliah dan Kewajiban Memperbaiki Diri",
    ],
    description:
      "Peringatan keras agar seorang mukmin membersihkan dirinya dari tabiat dusta, khianat, dan curang yang merupakan ciri kaum munafik.",
  },
  {
    meetingNo: 50,
    title: "Hadits 49 (Ziyadah Ibnu Rajab 7): Hakikat Tawakkal Sejati Sebagaimana Burung Mencari Rezeki",
    subTopics: [
      "Hadits: 'Seandainya Kalian Bertawakkal kepada Allah dengan Sebenar-benar Tawakkal...'",
      "Perumpamaan Burung yang Terbang Pagi Hari dalam Keadaan Lapar dan Pulang Sore Hari Kenyang",
      "Tawakkal Hakiki: Memadukan Ketergantungan Penuh kepada Allah Disertai Usaha Nyata Menjemput Rezeki",
    ],
    description:
      "Meluruskan kesalahpahaman takdir dan tawakkal: tawakkal bukanlah berpangku tangan melainkan ikhtiar giat yang diiringi kepasrahan kepada Allah.",
  },
  {
    meetingNo: 51,
    title: "Hadits 50 (Ziyadah Ibnu Rajab 8): Keutamaan Membasahi Lisan dengan Dzikrullah & Imtihan Akhir",
    subTopics: [
      "Wasiat Nabi ﷺ: 'Hendaknya Lisanmu Senantiasa Basah Karena Mengingat dan Berdzikir kepada Allah'",
      "Dzikir sebagai Amalan Paling Ringan namun Paling Berat di Timbangan dan Paling Dicintai Ar-Rahman",
      "Khatimah Pembahasan 50 Hadits Pokok Al-Arba'in An-Nawawiyyah wa Ziyadatu Ibni Rajab",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman dan Hafalan 50 Hadits Al-Arba'in An-Nawawiyyah",
    ],
    description:
      "Penutup paripurna kurikulum hadits dengan wasiat senantiasa berdzikir kepada Allah, diakhiri dengan evaluasi imtihan akhir penentu kelulusan.",
  },
];

/**
 * Data Silabus Pembelajaran Hadits:
 * Musthalah Hadits (Syaikh Muhammad bin Shalih Al-Utsaimin)
 * 11 Pertemuan (Mencakup Mukaddimah, Definisi Hadits/Khabar/Atsar/Qudsi, Mutawatir & Ahad, Shahih/Hasan/Dhaif,
 * Syarat Shahih & Hasan Shahih, Cacat Sanad/Matan, Hadits Maudhu' & Jarh wa Ta'dil, Thabaqat Perawi, Musalsal & Tadwin,
 * Al-Kutub As-Sittah & Musnad Ahmad, Adab Alim wa Muta'allim, hingga Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_MUSTHALAH_HADITS_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Pertemuan 1: Mukaddimah & Urgensi Mempelajari Ilmu Musthalah Hadits",
    subTopics: [
      "As-Sunnah sebagai Wahyu Kedua Penjelas Al-Qur'an dan Sumber Petunjuk Umat",
      "Dua Rukun Utama Istidlal As-Sunnah: Keabsahan Hadits dan Ketetapan Pengambilan Dalil",
      "Urgensi Mengetahui Kaidah dan Standar Penilaian Kualitas Derajat Suatu Hadits",
    ],
    description:
      "Pengantar dasar memahami urgensi ilmu musthalah hadits dalam menjaga kemurnian sabda Nabi ﷺ dan kaidah istidlal hukum syariat.",
  },
  {
    meetingNo: 2,
    title: "Pertemuan 2: Definisi Hadits, Khabar, Atsar, Hadits Qudsi, serta Pembagian Mutawatir & Ahad",
    subTopics: [
      "Definisi Terminologi: Perbedaan Hadits, Khabar, Atsar, dan Hadits Qudsi",
      "Khabar Mutawatir: Syarat-Syarat Tawatur dan Kepastian Hukum yang Dihasilkannya (Yaqin/Qath'i)",
      "Khabar Ahad: Karakteristik, Klasifikasi (Masyhur, 'Aziz, Gharib), dan Kedudukannya sebagai Hujjah",
    ],
    description:
      "Memahami batasan istilah kunci dalam studi hadits serta klasifikasi jalan periwayatan antara khabar mutawatir dan ahad.",
  },
  {
    meetingNo: 3,
    title: "Pertemuan 3: Klasifikasi Hadits Maqbul & Mardud: Shahih, Hasan, dan Dha'if",
    subTopics: [
      "Definisi dan Karakteristik Hadits Shahih Li Dzatihi dan Shahih Li Ghairihi",
      "Definisi dan Karakteristik Hadits Hasan Li Dzatihi dan Hasan Li Ghairihi",
      "Definisi Hadits Dha'if: Konsekuensi Gugurnya Syarat Penerimaan (Syuruthul Qabul)",
    ],
    description:
      "Klasifikasi dasar derajat penerimaan hadits (maqbul dan mardud) serta mekanisme peningkatan derajat karena jalur periwayatan penguat.",
  },
  {
    meetingNo: 4,
    title: "Pertemuan 4: Syarah Lima Syarat Hadits Shahih, Istilah 'Hasan Shahih', & Sanad Munqathi'",
    subTopics: [
      "Penjelasan 5 Syarat Hadits Shahih: Ittishalus Sanad, 'Adalah, Dhabt, Bebas Syudzudz, & Bebas 'Illah",
      "Memahami Makna Ungkapan Khusus Imam At-Tirmidzi: Derajat 'Hasan Shahih'",
      "Mengenal Cacat Sanad yang Terputus (Inqitha'us Sanad) dan Pengaruhnya terhadap Keabsahan Hadits",
    ],
    description:
      "Ulasan mendalam lima pilar utama keshahihan suatu hadits, pemecahan istilah hasan shahih, dan bahaya keterputusan mata rantai sanad.",
  },
  {
    meetingNo: 5,
    title: "Pertemuan 5: Penyakit Sanad & Matan: Tadlis, Mudhtharib, Mudraj, Ziyadah Tsiqah, Ikhtishar, & Riwayah bil Ma'na",
    subTopics: [
      "Hakikat Tadlis (Tadlis Isnad & Syuyukh) serta Hukum Riwayat Perawi Mudallis",
      "Hadits Mudhtharib: Pertentangan Dua Riwayat yang Sama Kuat Tanpa Kemungkinan Tarjih",
      "Hadits Mudraj: Sisipan Kata/Lafadz Tambahan ke Dalam Matan atau Sanad Hadits",
      "Hukum Ziyadatus Tsiqah (Tambahan Lafadz oleh Perawi Terpercaya)",
      "Hukum Meringkas Teks Hadits (Ikhtishar) dan Meriwayatkan Hadits Berdasarkan Makna (Riwayah bil Ma'na)",
    ],
    description:
      "Menganalisa fenomena kerancuan lafadz, cacat tersembunyi perawi, serta rambu-rambu ilmiah dalam penyampaian makna teks hadits.",
  },
  {
    meetingNo: 6,
    title: "Pertemuan 6: Bahaya Hadits Maudhu' (Palsu) & Kaidah Pokok Ilmu Jarh wa Ta'dil",
    subTopics: [
      "Definisi Hadits Maudhu', Tanda-Tanda Kepalsuan Sanad/Matan, & Bahaya Fitnah Pemalsuan Hadits",
      "Ragam Motif Pemalsu Hadits: Kaum Zindiq, Fanatisme Golongan, Tukang Kisah, dan Niat Baik Jahil",
      "Kaidah Pokok Ilmu Al-Jarh wa At-Ta'dil: Timbangan Kritik Ilmiah Kredibilitas Perawi",
      "Tingkatan (Maratib) Lafadz Jarh dan Ta'dil serta Syarat-Syarat Penilai yang Adil",
    ],
    description:
      "Mengenal bentuk-bentuk kepalsuan riwayat serta mekanisme benteng pertahanan sunnah melalui disiplin ilmu kritik Jarh wa Ta'dil.",
  },
  {
    meetingNo: 7,
    title: "Pertemuan 7: Maratib Khobar Berdasarkan Sandaran: Marfu', Mauquf, Maqthu' & Thabaqat Perawi",
    subTopics: [
      "Pembagian Khobar Berdasarkan Sandaran Akhir: Marfu' (Nabi ﷺ), Mauquf (Sahabat), Maqthu' (Tabi'in)",
      "Definisi Ash-Shahabi (Sahabat Nabi) dan Keutamaan Ijma' Keadilan Para Sahabat ('Udul)",
      "Mengenal Golongan Al-Mukhadhram (Masa Jahiliyah & Kenabian namun Tidak Bertemu Nabi)",
      "Definisi At-Tabi'i dan Kedudukan Generasi Penerus Pasca Shahabat",
      "Anatomi Struktur Sanad (Rantai Perawi) dan Matan (Kandungan Redaksi Hadits)",
    ],
    description:
      "Mempelajari hierarki sumber sandaran sabda serta stratifikasi generasi perawi pembawa risalah hadits nabawi.",
  },
  {
    meetingNo: 8,
    title: "Pertemuan 8: Hadits Musalsal, Kaidah Periwayatan (Tahammul wa Ada'), & Sejarah Tadwin Hadits",
    subTopics: [
      "Definisi Hadits Musalsal: Kesinambungan Karakteristik Keadaan atau Perkataan Para Perawi",
      "Kaidah Metode Penerimaan dan Penyampaian Hadits (Thuruq At-Tahammul wa Al-Ada')",
      "Sejarah Penulisan Hadits Sejak Masa Rasulullah ﷺ dan Sahabat Radhiyallahu 'Anhum",
      "Kodifikasi Resmi Hadits (Tadwinus Sunnah) atas Inisiatif Khalifah Umar bin Abdul Aziz",
    ],
    description:
      "Menelusuri tradisi transmisi musalsal, metode ilmiah periwayatan hadits, dan sejarah agung pembukuan hadits dari masa ke masa.",
  },
  {
    meetingNo: 9,
    title: "Pertemuan 9: Metodologi Kodifikasi Kitab Hadits & Pengenalan Al-Ummahat As-Sitt (Bagian 1)",
    subTopics: [
      "Ragam Metode Penulisan Kitab Hadits: Shahih, Sunan, Musnad, Jami', Mu'jam, dan Mushannaf",
      "Pengenalan Kitab Induk Enam (Al-Ummahat As-Sitt / Al-Kutub As-Sittah)",
      "Shahih Al-Bukhari: Profil Imam Al-Bukhari, Standar Keshahihan Tertinggi, dan Sistematika Kitab",
      "Shahih Muslim: Profil Imam Muslim, Keunggulan Struktur Sanad, dan Sistematika Pembahasan",
      "Sunan Abi Dawud: Profil Imam Abu Dawud dan Fokus Khusus pada Hadits-Hadits Hukum Fiqih",
    ],
    description:
      "Membedah klasifikasi kitab-kitab induk hadits nabawi dan menelaah keagungan tiga karya monumental rujukan umat Islam.",
  },
  {
    meetingNo: 10,
    title: "Pertemuan 10: Al-Ummahat As-Sitt (Bagian 2: Tirmidzi, Nasa'i, Ibnu Majah) & Musnad Imam Ahmad",
    subTopics: [
      "Jami' At-Tirmidzi: Keistimewaan Penjelasan Derajat Hadits dan Catatan Silang Pendapat Fuqaha",
      "Sunan An-Nasa'i (Al-Mujtaba): Kejelian Imam An-Nasa'i dalam Menyingkap 'Illah dan Variasi Jalur Sanad",
      "Sunan Ibnu Majah: Sistematika Bab yang Rapi dan Kedudukannya sebagai Pelengkap Al-Kutub As-Sittah",
      "Musnad Al-Imam Ahmad bin Hanbal: Ensiklopedia Hadits Terbesar Berdasarkan Susunan Nama Sahabat Perawi",
    ],
    description:
      "Melanjutkan telaah kitab-kitab induk sunnah serta keistimewaan kitab Musnad Al-Imam Ahmad sebagai salah satu rujukan hadits terlengkap.",
  },
  {
    meetingNo: 11,
    title: "Pertemuan 11: Adab 'Alim wa Muta'allim dalam Studi Hadits & Imtihan Akhir",
    subTopics: [
      "Adab Pengajar Hadits (Al-Muhaddits): Ikhlas, Menjaga Haibah Majelis, dan Kejujuran Riwayat",
      "Adab Penuntut Ilmu Hadits (Thalibul Hadits): Tawadhu', Ketelitian Mencatat Sanad, & Mengamalkan Hadits",
      "Khulasah Kaidah Pokok Musthalah Hadits Syaikh Muhammad bin Shalih Al-Utsaimin",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Kaidah & Istilah Musthalah Hadits",
    ],
    description:
      "Penutup kurikulum dengan penanaman adab luhur ahli hadits dan penuntut ilmu, diakhiri evaluasi imtihan akhir penentu ketuntasan.",
  },
];

/**
 * Data Silabus Pembelajaran Tafsir:
 * Tafsir Al-Fatihah wa Qishar Al-Mufashal (Syaikh Shalih bin Abdillah bin Hamd Al-Ushoimi)
 * 15 Pertemuan (Mencakup Surat Al-Fatihah dan Surat-Surat Pendek Qishar Mufashal dari Adh-Dhuha hingga An-Nas + Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_TAFSIR_MUFASHAL_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Pertemuan 1: Mukaddimah Ilmu Tafsir & Tafsir Surat Al-Fatihah",
    subTopics: [
      "Urgensi Mempelajari Tafsir Surat-Surat Pendek Qishar Al-Mufashal bagi Penuntut Ilmu",
      "Kedudukan dan Keutamaan Surat Al-Fatihah Berdasarkan Dua Hadits Nabi ﷺ",
      "Makna Isti'adzah, Basmalah, dan Tafsir Ayat demi Ayat Surat Al-Fatihah (Ummul Kitab)",
    ],
    description:
      "Pengantar dasar mempelajari tafsir Al-Qur'an dimulai dari surat teragung Al-Fatihah sebagai induk Al-Qur'an dan rukun shalat.",
  },
  {
    meetingNo: 2,
    title: "Pertemuan 2: Tafsir Surat Adh-Dhuha",
    subTopics: [
      "Asbabun Nuzul Surat Adh-Dhuha Berdasarkan Hadits Jundub bin Sufyan radhiyallahu 'anhu",
      "Sumpah Waktu Dhuha dan Waktu Malam: Bukti Kasih Sayang dan Pemeliharaan Allah kepada Nabi ﷺ",
      "Tiga Karunia Allah bagi Nabi ﷺ serta Kewajiban Menyantuni Yatim, Pengemis, dan Mensyukuri Nikmat",
    ],
    description:
      "Memahami jaminan perlindungan Allah kepada Rasulullah ﷺ dan bimbingan akhlak mulia dalam memperlakukan kaum dhu'afa.",
  },
  {
    meetingNo: 3,
    title: "Pertemuan 3: Tafsir Surat Asy-Syarh & Surat At-Tin",
    subTopics: [
      "Tafsir Surat Asy-Syarh: Kelapangan Dada Nabi ﷺ, Pengangkatan Beban, dan Janji Kemudahan Bersama Kesulitan",
      "Tafsir Surat At-Tin: Sumpah Demi Buah Tin, Zaitun, Bukit Sinai, dan Negeri Makkah yang Aman",
      "Penciptaan Manusia dalam Bentuk Terbaik (Ahsani Taqwim) dan Faktor Keselamatan dari Derajat Terendah",
    ],
    description:
      "Merenungi nikmat kelapangan jiwa para nabi serta fitrah kesempurnaan ciptaan manusia yang dijaga oleh iman dan amal shalih.",
  },
  {
    meetingNo: 4,
    title: "Pertemuan 4: Tafsir Surat Al-'Alaq",
    subTopics: [
      "Peristiwa Turunnya Lima Ayat Pertama sebagai Wahyu Permulaan Kerasulan di Gua Hira'",
      "Perintah Membaca dengan Menyebut Nama Rabb Pencipta dan Kemuliaan Pena dalam Transmisi Ilmu",
      "Celaan Sikap Melampaui Batas (Thughyan) karena Kekayaan serta Peringatan bagi Penentang Shalat",
    ],
    description:
      "Mengkaji tonggak sejarah turunnya wahyu kenabian, fondasi literasi ilmu syar'i, dan kecaman atas kesombongan orang durhaka.",
  },
  {
    meetingNo: 5,
    title: "Pertemuan 5: Tafsir Surat Al-Qadr",
    subTopics: [
      "Penurunan Al-Qur'an Secara Sekaligus dari Lauhul Mahfuzh ke Baitul 'Izzah pada Lailatul Qadr",
      "Keutamaan Malam Lailatul Qadr yang Lebih Mulia dari Beribadah Seribu Bulan",
      "Turunnya Malaikat Jibril dan Pasukan Malaikat Membawa Kesejahteraan Hingga Fajar Menyingsing",
    ],
    description:
      "Mengupas keistimewaan malam Lailatul Qadr dan dorongan memperbanyak amal ibadah di malam-malam sepuluh akhir Ramadhan.",
  },
  {
    meetingNo: 6,
    title: "Pertemuan 6: Tafsir Surat Al-Bayyinah",
    subTopics: [
      "Kebutuhan Kaum Kafir Ahlul Kitab dan Musyrikin terhadap Datangnya Bukti Nyata (Al-Bayyinah / Nabi ﷺ)",
      "Perintah Murni Mengikhlaskan Agama Hanya untuk Allah, Mendirikan Shalat, dan Membayar Zakat (Dinul Qayyimah)",
      "Balasan Golongan Seburuk-Buruk Ciptaan (Syarrul Bariyyah) vs Sebaik-Baik Makhluk (Khairul Bariyyah)",
    ],
    description:
      "Menegaskan urgensi kemurnian tauhid dan keikhlasan dalam beragama serta balasan abadi bagi orang beriman di sisi Rabb mereka.",
  },
  {
    meetingNo: 7,
    title: "Pertemuan 7: Tafsir Surat Az-Zalzalah",
    subTopics: [
      "Hadits Abdullah bin 'Amr radhiyallahu 'anhuma Mengenai Peristiwa Diturunkannya Surat Az-Zalzalah",
      "Kedahsyatan Goncangan Bumi di Hari Kiamat dan Keluarnya Beban-Beban Berat dari Dalam Perut Bumi",
      "Bumi Menyampaikan Berita Persaksiannya dan Penampakan Amal Manusia Sekecil Biji Dzarrah",
    ],
    description:
      "Peringatan nyata akan dahsyatnya hari berbangkit serta hisab keadilan mutlak tanpa ada sedikit pun amal yang luput dari perhitungan.",
  },
  {
    meetingNo: 8,
    title: "Pertemuan 8: Tafsir Surat Al-'Adiyat & Surat Al-Qari'ah",
    subTopics: [
      "Tafsir Surat Al-'Adiyat: Sumpah Kuda Perang yang Menghembuskan Nafas dan Memercikkan Bunga Api",
      "Sifat Dasar Tabiat Manusia yang Sangat Ingkar atas Nikmat (Kanuud) dan Cinta Berlebihan pada Harta",
      "Tafsir Surat Al-Qari'ah: Hari Kiamat Mengetuk Hati, Manusia Bagaikan Anai-Anai, & Gunung Bagaikan Bulu Dihambur",
      "Penimbangan Amal di Timbangan Mizan: Menentukan Golongan Berbahagia di Surga vs Neraka Hawiyah",
    ],
    description:
      "Mengikis tabiat bakhil cinta duniawi serta merenungi nasib timbangan amal di hadapan pengadilan akhirat.",
  },
  {
    meetingNo: 9,
    title: "Pertemuan 9: Tafsir Surat At-Takatsur & Surat Al-'Ashr",
    subTopics: [
      "Tafsir Surat At-Takatsur: Celaan Bermegah-megahan Memperbanyak Harta hingga Mengunjungi Kubur",
      "Hadits Abdullah bin Asy-Syikhir dan Abu Hurairah radhiyallahu 'anhuma Menjelaskan Fenomena Kerakusan Takatsur",
      "Pertanyaan Hisab atas Segala Kenikmatan (An-Na'im) pada Hari Kiamat",
      "Tafsir Surat Al-'Ashr: Sumpah Demi Masa dan Resep Empat Sifat Penyelamat dari Kerugian Abadi",
    ],
    description:
      "Bahaya kelalaian menumpuk kemewahan duniawi serta kaidah keselamatan waktu: iman, amal shalih, saling berwasiat kebenaran dan kesabaran.",
  },
  {
    meetingNo: 10,
    title: "Pertemuan 10: Tafsir Surat Al-Humazah & Surat Al-Fil",
    subTopics: [
      "Tafsir Surat Al-Humazah: Ancaman Neraka Huthamah bagi Pengumpat, Pencela, dan Penimbun Harta yang Angkuh",
      "Karakteristik Api Neraka Huthamah yang Ditutup Rapat dan Menembus Membakar Sampai ke Ulu Hati",
      "Tafsir Surat Al-Fil: Kisah Penyerangan Pasukan Bergajah Raja Abrahah yang Hendak Merobohkan Ka'bah",
      "Mukjizat Pertolongan Allah Mengirim Burung Ababil Pembawa Batu Neraka yang Menghancurkan Musuh",
    ],
    description:
      "Peringatan keras bagi para pencela manusia dan bukti sejarah pemeliharaan Allah Ta'ala terhadap kesucian Baitullah Al-Haram.",
  },
  {
    meetingNo: 11,
    title: "Pertemuan 11: Tafsir Surat Quraisy & Surat Al-Ma'un",
    subTopics: [
      "Tafsir Surat Quraisy: Nikmat Keamanan dan Perjalanan Kafilah Dagang Musim Dingin (Yaman) dan Musim Panas (Syam)",
      "Kewajiban Mentauhidkan Ibadah kepada Rabb Pemilik Ka'bah yang Menghilangkan Lapar dan Rasa Takut",
      "Tafsir Surat Al-Ma'un: Ciri-Ciri Orang yang Mendustakan Hari Pembalasan (Menghardik Yatim & Enggan Beri Makan Miskin)",
      "Ancaman bagi Orang yang Lalai dari Shalatnya, Pamer Berbuat Riya', dan Enggan Memberikan Bantuan Sepele (Al-Ma'un)",
    ],
    description:
      "Kewajiban mensyukuri stabilitas keamanan dengan beribadah murni serta memadukan shalat yang khusyu' dengan kepedulian sosial.",
  },
  {
    meetingNo: 12,
    title: "Pertemuan 12: Tafsir Surat Al-Kautsar & Surat Al-Kafirun",
    subTopics: [
      "Asbabun Nuzul Surat Al-Kautsar Berdasarkan Hadits Anas bin Malik radhiyallahu 'anhu",
      "Karunia Sungai dan Telaga Al-Kautsar bagi Nabi ﷺ serta Perintah Menegakkan Shalat dan Berqurban (Nahr)",
      "Terputusnya Keturunan dan Kebaikan bagi Orang yang Membenci Rasulullah ﷺ",
      "Tafsir Surat Al-Kafirun: Sikap Berlepas Diri Total (Bara'ah) dari Segala Bentuk Peribadatan Kaum Kafir dan Kemusyrikan",
    ],
    description:
      "Menghidupkan kecintaan dan pembelaan kepada Nabi ﷺ serta ketegasan sikap tauhid wala' dan bara' dari kesyirikan.",
  },
  {
    meetingNo: 13,
    title: "Pertemuan 13: Tafsir Surat An-Nasr & Surat Al-Masad",
    subTopics: [
      "Tafsir Surat An-Nasr: Pertolongan Allah, Pembebasan Kota Makkah (Fathu Makkah), & Manusia Masuk Islam Berbondong-bondong",
      "Isyarat Dekatnya Wafat Rasulullah ﷺ serta Perintah Menutup Perjuangan dengan Tasbih, Tahmid, dan Istighfar",
      "Asbabun Nuzul Surat Al-Masad Berdasarkan Hadits Ibnu Abbas radhiyallahu 'anhuma (Peristiwa Seruan Dakwah di Bukit Shafa)",
      "Kebinasaan Tokoh Musyrik Abu Lahab dan Istrinya Pembawa Kayu Bakar Neraka (Hammalatal Hathab)",
    ],
    description:
      "Tanda kerendahan hati seorang mukmin ketika meraih puncak kemenangan serta kehinaan abadi bagi penentang dakwah kebenaran.",
  },
  {
    meetingNo: 14,
    title: "Pertemuan 14: Tafsir Surat Al-Ikhlas",
    subTopics: [
      "Asbabun Nuzul dan Keutamaan Surat Al-Ikhlas yang Sebanding dengan Sepertiga Al-Qur'an (Hadits Abu Darda' & Ubay bin Ka'b)",
      "Makna Tauhid Dzat dan Asma' Wash Shifat: Allahus Shamad (Tumpuan Bergantung Seluruh Makhluk Memohon Hajat)",
      "Pensucian Allah dari Sifat Memiliki Anak, Diperanakkan, dan Ketiadaan Sesuatu Pun yang Setara dengan-Nya",
    ],
    description:
      "Menyelami puncak kemurnian aqidah tauhid yang menegaskan keesaan dan kesempurnaan mutlak Allah 'Azza wa Jalla.",
  },
  {
    meetingNo: 15,
    title: "Pertemuan 15: Tafsir Al-Mu'awwidzatain (Surat Al-Falaq & Surat An-Nas) & Imtihan Akhir",
    subTopics: [
      "Keutamaan Surat Al-Falaq dan Surat An-Nas Berdasarkan Hadits 'Uqbah bin 'Amir radhiyallahu 'anhu",
      "Tafsir Surat Al-Falaq: Perlindungan kepada Rabb Waktu Shubuh dari Kejahatan Makhluk, Malam Gelap, Sihir, & Orang Hasad",
      "Tafsir Surat An-Nas: Perlindungan kepada Rabb, Raja, & Sesembahan Manusia dari Bisikan Setan (Al-Waswas Al-Khannas)",
      "Rangkuman Menyeluruh Kitab Tafsir Al-Fatihah wa Qishar Al-Mufashal Syaikh Shalih Al-Ushoimi",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman dan Tadabbur Makna Surat Al-Fatihah wa Qishar Al-Mufashal",
    ],
    description:
      "Menutup perjalanan tadabbur qishar mufashal dengan benteng perlindungan tauhid dari segala kejahatan, diakhiri dengan evaluasi imtihan akhir.",
  },
];

/**
 * Data Silabus Pembelajaran Tafsir:
 * Ushul Fi Tafsir (Syaikh Muhammad bin Shalih Al-Utsaimin)
 * 13 Pertemuan (Mencakup Nuzulul Qur'an, Makki & Madani, Jam'ul Qur'an, Kaidah & Maratib Tafsir, Ikhtilaf & Tarjamah,
 * Mufassirin Salaf, Muhkam & Mutasyabih, Nafi Ta'arudh & Qasam, Qashash & Israiliyat, Dhamir & Idzhar, Iltifat, hingga Imtihan Akhir)
 * Berlaku untuk MTI Angkatan 1 & 2, SMA Kelas 1 & 2
 */
export const SEED_TAFSIR_USHUL_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Pertemuan 1: Mukaddimah Ilmu Ushul Tafsir & Garis Besar Pembahasan",
    subTopics: [
      "Definisi dan Kedudukan Ilmu Ushul Tafsir sebagai Bagian Cabang Ulumul Qur'an",
      "Garis Besar Pembahasan Ushul Tafsir secara Global dan Sistematika Kitab",
      "Urgensi Ushul Tafsir sebagai Wasilah Memahami Kalamullah Secara Benar",
    ],
    description:
      "Pengantar dasar memahami kedudukan ilmu ushul tafsir sebagai timbangan kaidah metodologis memahami wahyu Al-Qur'an.",
  },
  {
    meetingNo: 2,
    title: "Pertemuan 2: Definisi Al-Qur'an, Sifat Keagungannya, & Awal Mula Turunnya Wahyu",
    subTopics: [
      "Definisi Al-Qur'an Secara Bahasa dan Secara Istilah Syariat",
      "Sifat-Sifat Mulia Al-Qur'an (Al-Karim, Al-Majid, Al-Hakim, Mubarak, Nur, Huda, Syifa')",
      "Ayat dan Surat yang Pertama Kali Diturunkan kepada Rasulullah ﷺ di Gua Hira'",
    ],
    description:
      "Memahami hakikat kalamullah, pensucian sifat keagungannya, dan awal mula pancaran risalah kenabian.",
  },
  {
    meetingNo: 3,
    title: "Pertemuan 3: Pembagian Nuzulul Qur'an Berdasarkan Sebab & Kaidah Asbabun Nuzul",
    subTopics: [
      "Pembagian Nuzulul Qur'an: Ayat Ibtida'i (Tanpa Sebab) dan Ayat Sababi (Menyertai Sebab/Peristiwa)",
      "Faidah Mempelajari Ilmu Asbabun Nuzul dalam Menyingkap Rahasia Makna Ayat",
      "Kaidah Akbar Ushul Tafsir: 'Al-'Ibratu bi 'Umumil Lafzhi laa bi Khushushis Sabab'",
    ],
    description:
      "Membedah latar belakang penurunan wahyu dan penerapan kaidah keumuman lafadz atas kekhususan sebab peristiwa.",
  },
  {
    meetingNo: 4,
    title: "Pertemuan 4: Periode Turunnya Wahyu: Makkiyah vs Madaniyah, Hikmah Bertahap, & Tertib Ayat",
    subTopics: [
      "Definisi dan Perbedaan Karakteristik Surat/Ayat Makkiyah dan Madaniyah",
      "Faidah Ilmiah Mempelajari Karakteristik Makkiyah dan Madaniyah bagi Mufassir",
      "Hikmah Agung Diturunkannya Al-Qur'an Secara Berangsur-Angsur (Tanjim) Selama 23 Tahun",
      "Penjelasan tentang Urutan Tertib Ayat (Tauqifi) dan Tertib Surat dalam Mushaf",
    ],
    description:
      "Menelaah fase dakwah nubuwwah, hikmah tarbiyah penurunan wahyu secara bertahap, dan struktur mushaf Utsmani.",
  },
  {
    meetingNo: 5,
    title: "Pertemuan 5: Sejarah Penulisan & Kodifikasi Mushaf Al-Qur'an (Tiga Marhalah Jam'ul Qur'an)",
    subTopics: [
      "Marhalah Pertama: Penulisan dan Penghafalan di Masa Nabi Muhammad ﷺ",
      "Marhalah Kedua: Pengumpulan Al-Qur'an ke Dalam Satu Mushaf di Masa Khalifah Abu Bakar Ash-Shiddiq",
      "Marhalah Ketiga: Standarisasi Rasm Mushaf Al-Imam di Masa Khalifah Utsman bin 'Affan Radhiyallahu 'Anhum",
    ],
    description:
      "Menelusuri sejarah keotentikan penjagaan Al-Qur'an melalui tiga fase agung kodifikasi mushaf para sahabat.",
  },
  {
    meetingNo: 6,
    title: "Pertemuan 6: Tafsir Al-Qur'an: Definisi, Hukum, Tujuan, Kewajiban Mufassir, & Maratib Rujukan",
    subTopics: [
      "Definisi Tafsir Secara Bahasa dan Istilah serta Hukum Mempelajari Tafsir",
      "Tujuan Agung Mempelajari Tafsir: Tadabbur, Mengambil Ibrah, dan Mengamalkan Hukum",
      "Kewajiban Seorang Muslim dan Syarat Kredibilitas Ketika Menafsirkan Ayat",
      "Lima Tingkatan Sumber Rujukan Tafsir: Al-Qur'an bil Qur'an, bil Hadits, bi Aqwalish Shahabah, bi Aqwalit Tabi'in, & bi Lughatil 'Arab",
    ],
    description:
      "Menetapkan tata krama dan hierarki otoritas ilmiah dalam menafsirkan kalamullah agar terhindar dari penafsiran hawa nafsu.",
  },
  {
    meetingNo: 7,
    title: "Pertemuan 7: Ikhtilaf dalam Tafsir Al-Qur'an & Ketentuan Hukum Tarjamatul Qur'an",
    subTopics: [
      "Tiga Kategori Ikhtilaf dalam Tafsir: Ikhtilaf Tanawwu' (Variasi Makna), Tarjih, dan Ikhtilaf Tadhadd",
      "Definisi Tarjamatul Qur'an dan Pembagiannya: Terjemah Harfiyyah vs Terjemah Ma'nawiyyah",
      "Hukum Syariat Terjemah Harfiyyah (Haram) dan Terjemah Ma'nawiyyah (Boleh dan Fardhu Kifayah)",
    ],
    description:
      "Memahami peta perbedaan penafsiran para ulama salaf serta ketentuan hukum penerjemahan Al-Qur'an ke berbagai bahasa dunia.",
  },
  {
    meetingNo: 8,
    title: "Pertemuan 8: Profil Mufassirin Salaf dari Kalangan Shahabat dan Tabi'in",
    subTopics: [
      "Tokoh Ahli Tafsir Shahabat: Khulafaur Rasyidin, Abdullah bin Abbas (Turjumanul Qur'an), Ibnu Mas'ud, & Ubay bin Ka'b",
      "Tokoh Ahli Tafsir Tabi'in: Madrasah Makkah (Mujahid, 'Atha, Thawus), Madinah (Zaid bin Aslam), & Iraq (Hasan Al-Bashri, Qatadah)",
      "Karakteristik dan Keistimewaan Tafsir Atsar Generasi Salafus Shalih",
    ],
    description:
      "Mengenal mata rantai keilmuan para sahabat dan tabi'in yang menerima langsung penafsiran wahyu dari Rasulullah ﷺ.",
  },
  {
    meetingNo: 9,
    title: "Pertemuan 9: Konsep Al-Muhkam & Al-Mutasyabih dalam Al-Qur'an",
    subTopics: [
      "Tiga Perspektif Pembagian Al-Qur'an: Seluruhnya Muhkam, Seluruhnya Mutasyabih, atau Terbagi Keduanya",
      "Sikap Terpuji Kaum Ar-Rasikhuna fil 'Ilmi (Kokoh Ilmunya) vs Sikap Ahlu Zaygh (Menyimpang)",
      "Ragam Jenis Tasyabuh dalam Al-Qur'an (Hakiki Khusus Ilmu Allah & Nisbi bagi Sebagian Manusia)",
      "Hikmah Ilahi di Balik Keberadaan Ayat Muhkam dan Mutasyabih sebagai Ujian Keimanan",
    ],
    description:
      "Memahami batas-batas ayat yang terang benderang hukumnya dan ayat yang membutuhkan keimanan tunduk tanpa takyif.",
  },
  {
    meetingNo: 10,
    title: "Pertemuan 10: Kerancuan Ta'arudh (Kesan Kontradiksi) & Sumpah (Al-Qasam) dalam Al-Qur'an",
    subTopics: [
      "Penegasan Mutlak Ketiadaan Ta'arudh (Kontradiksi) Hakiki di Dalam Al-Qur'anul Karim",
      "Sikap Ilmiah Seorang Muslim Ketika Menjumpai Kesan Ta'arudh Lahiriah Antara Dua Ayat",
      "Contoh Kasus Kerancuan Ta'arudh dan Metode Harmonisasi Pengompromian Maknanya (Al-Jam'u)",
      "Hakikat Qasam (Sumpah) Allah dalam Al-Qur'an: Rukun Qasam, Huruf Qasam, dan Faidah Muqsam 'Alaih",
    ],
    description:
      "Menepis syubhat kontradiksi ayat Al-Qur'an serta memahami tujuan sastra sumpah ilahi dalam meneguhkan kebenaran.",
  },
  {
    meetingNo: 11,
    title: "Pertemuan 11: Kisah-Kisah (Qashash) dalam Al-Qur'an & Kedudukan Riwayat Israiliyat",
    subTopics: [
      "Definisi Kisah dalam Al-Qur'an dan Tiga Kategori Kisah (Para Nabi, Tokoh Terdahulu, & Peristiwa Zaman Nabi ﷺ)",
      "Hikmah Pengulangan Kisah Al-Qur'an dengan Gaya Bahasa dan Sudut Pandang Berbeda",
      "Definisi Riwayat Israiliyat dan Tiga Klasifikasinya: Dibenarkan Syariat, Didustakan, atau Didiamkan",
      "Sikap Tegas Kaum Muslimin dan Standar Ulama dalam Menyikapi Riwayat Israiliyat",
    ],
    description:
      "Mengambil ibrah dari sejarah bangsa terdahulu serta membersihkan kemurnian tafsir dari cerita fiktif israiliyat.",
  },
  {
    meetingNo: 12,
    title: "Pertemuan 12: Kaidah Dhamir (Kata Ganti) & Kaidah Idzhar fi Maudhi'il Idhmar",
    subTopics: [
      "Definisi Dhamir dan Klasifikasinya dalam Bahasa Al-Qur'an",
      "Hukum Asal Kembalinya Rujukan (Marja') Dhamir Ghaib kepada Lafadz Terdekat Sebelumnya",
      "Kaidah Idzhar fi Maudhi'il Idhmar: Menampakkan Isim Zhahir pada Posisi Dhamir beserta Hikmah Balaghahnya",
      "Penjelasan tentang Kaidah Dhamir Fashl dan Faidah Taukid serta Hashr (Pembatasan)",
    ],
    description:
      "Menguasai keindahan gramatikal rujukan kata ganti bahasa Arab yang menentukan ketepatan penetapan hukum tafsir.",
  },
  {
    meetingNo: 13,
    title: "Pertemuan 13: Kaidah Iltifat (Perubahan Gaya Bahasa Balaghah) & Imtihan Akhir",
    subTopics: [
      "Definisi Kaidah Iltifat (Peralihan Gaya Redaksi dari Satu Bentuk ke Bentuk Lain)",
      "Berbagai Macam Bentuk Iltifat dalam Al-Qur'an (Peralihan Mutakallim, Mukhathab, dan Ghaib)",
      "Hikmah dan Rahasia Keindahan Balaghah Iltifat untuk Menggugah Perhatian Pendengar",
      "Rangkuman Paripurna Kaidah Ushul Fi Tafsir Syaikh Muhammad bin Shalih Al-Utsaimin",
      "Imtihan Akhir: Ujian Evaluasi Pemahaman Kaidah Ushul Tafsir",
    ],
    description:
      "Menutup kurikulum ushul tafsir dengan menyelami keajaiban retorika balaghah Al-Qur'an, diakhiri dengan imtihan akhir penentu kelulusan.",
  },
];

/**
 * Data Silabus: Sharaf (Mukhtashar 'Ilm Ash-Sharfi)
 */
export const SEED_SHARAF_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah, Fi'il Shahih & Fi'il Mu'tal",
    referencePage: "Hal. 1-3",
    subTopics: ["Ta'rif Ilmu Sharaf", "Pembagian Fi'il Shahih & Mu'tal"],
    description: "Pengenalan dasar ilmu sharaf dan klasifikasi kata kerja shahih serta mu'tal.",
  },
  {
    meetingNo: 2,
    title: "Fi'il Tsulatsi Mujarrad & Tsulatsi Mazid",
    referencePage: "Hal. 4",
    subTopics: ["6 Bab Tsulatsi Mujarrad", "Tambahan 1, 2, dan 3 Huruf"],
    description: "Wazan-wazan dasar fi'il tiga huruf dan pola penambahannya.",
  },
  {
    meetingNo: 3,
    title: "Tashrif Ishthilahi & Tashrif Lughawi",
    referencePage: "Hal. 5-6",
    subTopics: ["Madhi hingga Isim Alat", "Tasrif Berdasarkan Dhamir"],
    description: "Latihan perubahan bentuk kata secara ishthilahi dan lughawi.",
  },
  {
    meetingNo: 4,
    title: "Ruba'i Mujarrad, Mazid & Mulhaq",
    referencePage: "Hal. 7-8",
    subTopics: ["Wazan Ruba'i Mujarrad", "Ruba'i Mazid & Kaedah Ibdal Ifta'ala"],
    description: "Memahami fi'il empat huruf dan kaidah perubahan ta' ifta'ala.",
  },
  {
    meetingNo: 5,
    title: "Fawa'id Wazan & Ma'ani Huruf Ziyadah",
    referencePage: "Hal. 9-10",
    subTopics: ["Faedah Muthawwa'ah, Musyarakah, Ta'diyah, dan Thalab"],
    description: "Memahami perubahan makna akibat tambahan huruf pada wazan fi'il.",
  },
  {
    meetingNo: 6,
    title: "Qawa'id I'lal: Mudha'af, Mitsal & Ajwaf",
    referencePage: "Hal. 11-14",
    subTopics: ["Idgham Mudha'af", "I'lal Mitsal & Ajwaf"],
    description: "Kaidah perubahan huruf illat pada kata kerja mudha'af, mitsal, dan ajwaf.",
  },
  {
    meetingNo: 7,
    title: "Qawa'id I'lal: Naqish, Lafif & Mahmuz",
    referencePage: "Hal. 15-17",
    subTopics: ["I'lal Naqish & Lafif", "Hukum Hamzah (Mahmuz)"],
    description: "Penyempurnaan kaidah i'lal pada kata kerja naqish, lafif, dan mahmuz.",
  },
];

/**
 * Data Silabus: Fiqh (Matan Manhajus Salikin wa Taudhihul Fiqh fid Din)
 */
export const SEED_MANHAJUS_SALIKIN_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Kitab Thaharah (Air, Najis, Wudhu, Mandi & Tayamum)",
    referencePage: "Hal. 1-14",
    subTopics: ["Macam-macam Air", "Sunnah & Pembatal Wudhu", "Mandi Wajib & Tayamum"],
    description: "Pembahasan hukum bersuci sebagai syarat sah ibadah shalat.",
  },
  {
    meetingNo: 2,
    title: "Kitab Shalat (Syarat, Rukun, Sujud Sahwi & Jumat)",
    referencePage: "Hal. 15-33",
    subTopics: ["Syarat, Rukun & Wajib Shalat", "Sujud Sahwi & Shalat Tathawwu'", "Shalat Berjamaah & Jumat"],
    description: "Tata cara shalat sesuai sunnah dan hukum-hukum seputar shalat berjamaah.",
  },
  {
    meetingNo: 3,
    title: "Kitab Jana'iz & Kitab Zakat",
    referencePage: "Hal. 34-42",
    subTopics: ["Pengurusan Jenazah", "Nisab & Golongan Penerima Zakat", "Zakat Fitrah"],
    description: "Kewajiban terhadap jenazah muslim dan aturan zakat harta serta fitrah.",
  },
  {
    meetingNo: 4,
    title: "Kitab Shiyam & Kitab Manasik (Haji, Udhiyah, Aqiqah)",
    referencePage: "Hal. 43-57",
    subTopics: ["Puasa Ramadhan & Sunnah", "I'tikaf", "Rukun Haji, Kurban & Aqiqah"],
    description: "Hukum puasa wajib/sunnah dan manasik haji, umrah, serta kurban.",
  },
  {
    meetingNo: 5,
    title: "Kitab Buyu' (Jual Beli, Riba, Gadai, Syirkah & Wakaf)",
    referencePage: "Hal. 58-75",
    subTopics: ["Jual Beli Terlarang & Riba", "Khiyar, Salam, Rahn & Wakaf"],
    description: "Prinsip muamalah syar'iyah, transaksi jual beli, dan larangan riba.",
  },
  {
    meetingNo: 6,
    title: "Kitab Mawarith (Faraidh/Waris) & Kitab Nikah",
    referencePage: "Hal. 76-93",
    subTopics: ["Ashabul Furudh & Ashabah", "Rukun & Syarat Nikah", "Mahram & Mahar"],
    description: "Kaidah pembagian harta waris serta hukum pernikahan dalam Islam.",
  },
  {
    meetingNo: 7,
    title: "Kitab Thalaq, 'Iddah, Nafkah & Hadhanah",
    referencePage: "Hal. 94-105",
    subTopics: ["Macam-macam Talak, Khulu' & Ila'", "Masa 'Iddah & Kewajiban Nafkah"],
    description: "Hukum perceraian, masa tunggu, nafkah keluarga, dan pengasuhan anak.",
  },
  {
    meetingNo: 8,
    title: "Kitab Jinayat, Hudud, Sumpah, Qadha & 'Itq",
    referencePage: "Hal. 106-118",
    subTopics: ["Qishash & Diyat", "Hudud & Ta'zir", "Sumpah, Nazar & Peradilan"],
    description: "Penutup kitab mencakup hukum pidana Islam, sumpah, dan peradilan.",
  },
];

/**
 * Data Silabus: Sirah Nabawiyah (Syarah Al-Munirah fi Muhimmi 'Ilmis Sirah)
 */
export const SEED_SIRAH_MUNIRAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah, Definisi Sirah & Nasab Mulia Nabi ﷺ",
    referencePage: "Hal. 1-10",
    subTopics: ["Pengertian Sirah Nabawiyah", "Silsilah Nasab dari Pihak Ayah & Ibu"],
    description: "Mengenal urgensi mempelajari sirah dan kemuliaan nasab Rasulullah ﷺ.",
  },
  {
    meetingNo: 2,
    title: "Kelahiran, Pengasuhan & Masa Muda Nabi ﷺ",
    referencePage: "Hal. 11-16",
    subTopics: ["Tahun Gajah & Makkah", "Pengasuhan Halimah, Kakek & Paman", "Perjalanan ke Syam"],
    description: "Fase kelahiran, masa kanak-kanak, dan penjagaan Allah terhadap masa muda Nabi ﷺ.",
  },
  {
    meetingNo: 3,
    title: "Kenabian, Dakwah Makkah, Hijrah & Wafat Nabi ﷺ",
    referencePage: "Hal. 17-19",
    subTopics: ["Usia 40 Tahun & Wahyu", "13 Tahun di Makkah & 10 Tahun di Madinah", "Wafat Usia 63 Tahun"],
    description: "Ringkasan garis waktu dakwah Makkah, hijrah ke Madinah, hingga wafatnya beliau.",
  },
  {
    meetingNo: 4,
    title: "Istri-istri Nabi ﷺ (Ummahatul Mukminin)",
    referencePage: "Hal. 20-23",
    subTopics: ["Khadijah binti Khuwailid", "Saudah, 'Aisyah & Ummahatul Mukminin Lainnya"],
    description: "Mengenal Ummahatul Mukminin beserta keutamaan dan hikmah pernikahan beliau.",
  },
  {
    meetingNo: 5,
    title: "Putra-putri Nabi ﷺ & Fawa'id Sirah",
    referencePage: "Hal. 24-30",
    subTopics: ["Tiga Putra & Empat Putri Nabi ﷺ", "Fawa'id Penting dari Matan Al-Munirah"],
    description: "Mengenal keturunan Rasulullah ﷺ dan intisari pelajaran dari kitab Al-Munirah.",
  },
];

/**
 * Data Silabus: Fiqh Dakwah (Risalah fid Da'wah ilallah)
 */
export const SEED_FIQH_DAKWAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah & Hakikat Dakwah Ilallah",
    referencePage: "Hal. 1-12",
    subTopics: ["Keutamaan Berdakwah", "Ikhlas & Mengajak kepada Syariat Allah"],
    description: "Kedudukan mulia dakwah di jalan Allah dan prinsip dasarnya.",
  },
  {
    meetingNo: 2,
    title: "Metode Dakwah (Hikmah, Mau'izhah Hasanah, Jidal)",
    referencePage: "Hal. 13-20",
    subTopics: ["Dakwah dengan Hikmah", "Nasihat Lembut & Bantahan Terbaik"],
    description: "Memahami tiga manhaj dakwah Al-Qur'an dalam surat An-Nahl ayat 125.",
  },
  {
    meetingNo: 3,
    title: "Fasal 3: Medan & Sasaran Dakwah Ilallah",
    referencePage: "Hal. 21-30",
    subTopics: ["Dakwah kepada Muslim & Non-Muslim", "Menyesuaikan Kondisi Mad'u"],
    description: "Mengenali sasaran dakwah dan prioritas materi yang disampaikan.",
  },
  {
    meetingNo: 4,
    title: "Bekal Ilmu, Sifat & Adab Wajib bagi Da'i",
    referencePage: "Hal. 31-40",
    subTopics: ["Berilmu Sebelum Berbicara", "Keteladanan Akhlak & Kasih Sayang"],
    description: "Kualifikasi keilmuan dan keteladanan akhlak seorang penyeru kebaikan.",
  },
  {
    meetingNo: 5,
    title: "Kesabaran Menghadapi Ujian Dakwah & Penutup",
    referencePage: "Hal. 41-47",
    subTopics: ["Meneladani Kesabaran Para Nabi", "Istiqamah di Atas Sunnah"],
    description: "Penguatan mental da'i dalam menghadapi penolakan dan rintangan dakwah.",
  },
];

/**
 * Data Silabus: Ushul Fiqh (Risalah Lathifah Jami'ah fi Ushul Al-Fiqh)
 */
export const SEED_USHUL_FIQH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Muqaddimah & Ahkam Taklifiyah (Hukum Lima)",
    referencePage: "Hal. 1-5",
    subTopics: ["Definisi Ushul Fiqh", "Wajib, Sunnah, Haram, Makruh & Mubah", "Hukum Wadh'i"],
    description: "Pengantar ushul fiqh dan pembagian hukum syariat menurut Syaikh As-Sa'di.",
  },
  {
    meetingNo: 2,
    title: "Sumber Hukum: Al-Kitab, As-Sunnah & Dalalah Lafazh",
    referencePage: "Hal. 6-8",
    subTopics: ["Dalalah Muthabaqah, Tadhammun & Iltizam", "Mantuuq & Mafhum"],
    description: "Memahami sumber utama syariat dan cara penunjukan makna dari lafazh nash.",
  },
  {
    meetingNo: 3,
    title: "Kaidah Al-Amr, An-Nahyu & Nushush Syariat",
    referencePage: "Hal. 9-11",
    subTopics: ["Hukum Asal Perintah & Larangan", "'Am, Khas, Muthlaq & Muqayyad"],
    description: "Kaidah memahami teks perintah, larangan, serta keumuman dan kekhususan nash.",
  },
  {
    meetingNo: 4,
    title: "Ijma', Qiyas & Qaulush Shahabi",
    referencePage: "Hal. 12-16",
    subTopics: ["Kehujjahan Ijma'", "Rukun & Syarat Qiyas", "Kedudukan Perkataan Sahabat"],
    description: "Dalil-dalil syariat setelah Al-Qur'an dan As-Sunnah beserta syarat penggunaannya.",
  },
  {
    meetingNo: 5,
    title: "Qawa'id & Dhawabith Ushuliyyah-Fiqhiyyah",
    referencePage: "Hal. 17-18",
    subTopics: ["Kaidah Ibadah vs Muamalah", "Tarjih & Penutup Risalah"],
    description: "Kaidah-kaidah kunci ushuliyah dan penutup kitab Risalah Lathifah.",
  },
];

/**
 * Data Silabus: Al-Qawaid Al-Fiqhiyah (Mandzumah 49 Bait As-Sa'di)
 */
export const SEED_QAWAID_FIQHIYYAH_TOPICS: SyllabusTopic[] = [
  {
    meetingNo: 1,
    title: "Bait 1–10: Muqaddimah & Keutamaan Memahami Kaidah Fiqih",
    referencePage: "Hal. 4-12",
    subTopics: ["Khutbatul Kitab", "Urgensi Menghimpun Cabang Fiqih dalam Kaidah"],
    description: "Pembukaan mandzumah dan motivasi penguasaan kaidah fiqih.",
  },
  {
    meetingNo: 2,
    title: "Bait 11–17: Niat, Mashalih-Mafasid & Kaidah Taysir",
    referencePage: "Hal. 13-27",
    subTopics: ["Al-Umur bi Maqashidiha", "Jalb al-Mashalih wa Dar'ul Mafasid", "Al-Masyaqqah Tajlibut Taysir"],
    description: "Kaidah inti niat, pertimbangan maslahat-mafsadat, dan kemudahan syariat.",
  },
  {
    meetingNo: 3,
    title: "Bait 18–26: Keyakinan, Asal Hukum & Uzur Syar'i",
    referencePage: "Hal. 28-38",
    subTopics: ["Al-Yaqin la Yazulu bisy Syak", "Asal Air, Adat & Kemiskinan", "Khatha', Ikrah & Nisyan"],
    description: "Kaidah keyakinan tidak hilang oleh keraguan dan keringanan bagi yang tersalah/lupa.",
  },
  {
    meetingNo: 4,
    title: "Bait 27–35: At-Tabi', 'Urf & Lafazh Umum",
    referencePage: "Hal. 39-52",
    subTopics: ["At-Tabi' Tabi'", "Al-'Adah Muhakkamah", "Shighat Keumuman dalam Syariat"],
    description: "Kaidah pengikutan hukum, adat kebiasaan yang diakui, dan lafazh umum.",
  },
  {
    meetingNo: 5,
    title: "Bait 36–49: Syarat Hukum, 'Illah, Syarat Aqad & Khatimah",
    referencePage: "Hal. 53-70",
    subTopics: ["Al-Hukmu Yaduru ma'a 'Illatihi", "Syarat Sah dalam Muamalah", "Qur'ah & Khatimah"],
    description: "Kaidah kausalitas hukum, keabsahan syarat transaksi, dan penutup mandzumah.",
  },
];

interface MuqorrorSeedSpec {
  idSuffix: string;
  subject: string;
  kitabRujukan: string;
  description: string;
  learningObjectives: string[];
  topics: SyllabusTopic[];
  semester: 1 | 2;
}

const EXTRA_MUQORROR_SPECS: MuqorrorSeedSpec[] = [
  {
    idSuffix: "sharaf_mukhtashar",
    subject: "Sharaf - Pengantar Ilmu Sharaf / Mukhtashar Ilm Sharfi",
    kitabRujukan: "Mukhtashar 'Ilm Ash-Sharfi (Syaikh Abu 'Izzi Masm'in Zubaidi)",
    description:
      "Pelajaran ilmu sharaf membahas perubahan bentuk kata bahasa Arab (tashrif ishthilahi dan lughawi), wazan tsulatsi maupun ruba'i, makna huruf tambahan, serta kaidah i'lal untuk bekal membaca kitab gundul.",
    learningObjectives: [
      "Membedakan fi'il shahih dan mu'tal serta pola tsulatsi mujarrad dan mazid",
      "Menguasai tashrif ishthilahi dan lughawi secara lancar",
      "Memahami kaidah i'lal dasar pada mudha'af, mitsal, ajwaf, naqish, dan mahmuz",
    ],
    topics: SEED_SHARAF_TOPICS,
    semester: 1,
  },
  {
    idSuffix: "fiqh_manhajus_salikin",
    subject: "Fiqh 01 (Syarh Manhajus Salikin)",
    kitabRujukan: "Matan Manhajus Salikin wa Taudhihul Fiqh fid Din (Syaikh Abdurrahman bin Nashir As-Sa'di)",
    description:
      "Pelajaran fiqh terstruktur mencakup thaharah, shalat, jenazah, zakat, puasa, haji, muamalah jual beli, waris, munakahat, hingga jinayat beserta dalil-dalil ringkas Al-Qur'an dan As-Sunnah.",
    learningObjectives: [
      "Memahami hukum-hukum thaharah dan tata cara shalat sesuai tuntunan sunnah",
      "Menguasai pokok fiqh zakat, puasa, haji, dan prinsip muamalah syar'iyah",
      "Memahami pokok hukum keluarga Islam (nikah, talak, waris) dan peradilan",
    ],
    topics: SEED_MANHAJUS_SALIKIN_TOPICS,
    semester: 1,
  },
  {
    idSuffix: "sirah_munirah",
    subject: "Sirah / Khulashah Nur Al-Yaqin",
    kitabRujukan: "Syarah Al-Munirah fi Muhimmi 'Ilmis Sirah (Syaikh Shalih Al-Ushaimi)",
    description:
      "Pelajaran sirah nabawiyah yang merangkum nasab mulia Nabi Muhammad ﷺ, kelahiran dan masa pengasuhan, fase kenabian di Makkah dan Madinah, Ummahatul Mukminin, serta putra-putri beliau.",
    learningObjectives: [
      "Menghafal dan memahami ringkasan nasab serta linimasa kehidupan Rasulullah ﷺ",
      "Mengenal Ummahatul Mukminin dan keturunan Nabi ﷺ",
      "Mengambil ibrah dakwah Makkah dan Madinah dalam kehidupan sehari-hari",
    ],
    topics: SEED_SIRAH_MUNIRAH_TOPICS,
    semester: 1,
  },
  {
    idSuffix: "fiqh_dakwah",
    subject: "Fiqh Dakwah / Risalah Fi Dakwah Ilallah",
    kitabRujukan: "Risalah fid Da'wah ilallah (Syaikh Muhammad bin Shalih Al-'Utsaimin)",
    description:
      "Pelajaran fiqh dakwah membahas hakikat dakwah di jalan Allah, metode hikmah-mau'izhah hasanah-jidal, medan sasaran dakwah, adab dan bekal ilmu seorang da'i, serta kesabaran di jalan dakwah.",
    learningObjectives: [
      "Memahami keutamaan, keikhlasan, dan tujuan dakwah ilallah",
      "Menerapkan metode hikmah dan mau'izhah hasanah sesuai kondisi mad'u",
      "Meneladani adab, bekal ilmu, dan kesabaran da'i",
    ],
    topics: SEED_FIQH_DAKWAH_TOPICS,
    semester: 2,
  },
  {
    idSuffix: "ushul_fiqh_lathifah",
    subject: "Ushul Fiqh / Al-Ushul Min Ilmil Ushul",
    kitabRujukan: "Risalah Lathifah Jami'ah fi Ushul Al-Fiqh Al-Muhimmah (Syaikh As-Sa'di)",
    description:
      "Pelajaran ushul fiqh membahas pembagian hukum taklifiyah dan wadh'i, dalil-dalil syariat (Al-Qur'an, Sunnah, Ijma', Qiyas), kaidah perintah-larangan, serta kaidah ushuliyah pokok.",
    learningObjectives: [
      "Memahami pembagian ahkam taklifiyah dan kedudukan sumber hukum Islam",
      "Menguasai kaidah dasar penunjukan lafazh (dalalah, amr-nahyu, 'am-khas)",
      "Memahami fungsi ijma', qiyas, dan dhawabith ushuliyah dalam beristidlal",
    ],
    topics: SEED_USHUL_FIQH_TOPICS,
    semester: 2,
  },
  {
    idSuffix: "qawaid_fiqhiyyah",
    subject: "Al-Qawaid Al-Fiqhiyah / Syarah Mandhumah Al-Qawaid Al-Fiqhiyah",
    kitabRujukan: "Mandzumah Al-Qawa'id Al-Fiqhiyyah 49 Bait (Syaikh Abdurrahman As-Sa'di)",
    description:
      "Pelajaran kaidah fiqih melalui hafalan dan pemahaman 49 bait mandzumah As-Sa'di: kaidah niat, mashalih-mafasid, taysir, keyakinan, 'urf, hingga kausalitas hukum.",
    learningObjectives: [
      "Memahami dan menghafal bait-bait kaidah fiqih pokok As-Sa'di",
      "Mengaitkan cabang masalah fiqih dengan kaidah induknya secara tepat",
      "Menerapkan kaidah maslahat, keyakinan, dan taysir dalam kasus keseharian",
    ],
    topics: SEED_QAWAID_FIQHIYYAH_TOPICS,
    semester: 2,
  },
];

const EXTRA_MUQORROR_CLASSES: Array<{
  prefix: string;
  category: "MTI" | "SMA";
  className: string;
  classId: string;
}> = [
  { prefix: "mti_1", category: "MTI", className: "MTI - Angkatan 1", classId: "MTI-1" },
  { prefix: "mti_2", category: "MTI", className: "MTI - Angkatan 2", classId: "MTI-2" },
  { prefix: "sma_1", category: "SMA", className: "SMA Kelas 1", classId: "SMA-1" },
  { prefix: "sma_2", category: "SMA", className: "SMA Kelas 2", classId: "SMA-2" },
];

const EXTRA_MUQORROR_SYLLABI: Syllabus[] = EXTRA_MUQORROR_CLASSES.flatMap((cls) =>
  EXTRA_MUQORROR_SPECS.map((spec) => ({
    id: `syllabus_${cls.prefix}_${spec.idSuffix}`,
    category: cls.category,
    className: cls.className,
    classId: cls.classId,
    subject: spec.subject,
    semester: spec.semester,
    academicYear: "2025/2026",
    kitabRujukan: spec.kitabRujukan,
    description: spec.description,
    learningObjectives: spec.learningObjectives,
    targetMeetings: spec.topics.length,
    topics: spec.topics,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }))
);

export const DEFAULT_SEED_SYLLABI: Syllabus[] = [
  {
    id: "syllabus_mti_1_nahwu_khulashah",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Khulashah Nahwiyah Min Al-Muqaddimah Al-Ajurumiyah wa Ziyaadaat",
    description:
      "Pelajaran Pengantar mempelajari Nahwu dasar ini membahas dan mendalami materi-materi dasar yang merupakan ringkasan dari ilmu nahwu yang ada di kitab Al-Muqaddimah Al-Ajurumiyah. Materi pelajaran ini bertujuan agar menjadi pondasi peserta didik dalam memahami dasar-dasar dari ilmu nahwu dalam rangka mengintegrasikan nahwu dasar ini dengan materi matan Al-Muqaddimah Al-Ajurumiyah yang akan dipelajari setelah materi ini.",
    learningObjectives: [
      "Memahami konsep kalam serta pembagian kalam menjadi 3: isim, fi'il dan huruf",
      "Memahami ciri dan tanda dari isim, fi'il dan huruf",
      "Mengenal pembagian-pembagian isim dan fi'il",
      "Memahami penjelasan ringkas tentang isim-isim yang marfu'",
      "Memahami konsep dasar dari Bab Fail, Naibul Fail, Mubtada Khabar serta konsep dari Kaana, Inna dan Dhonna",
      "Memahami penjelasan ringkas tentang isim-isim yang manshub",
      "Memahami konsep dasar dari Bab Maf'ul bihi, Dhorf Zaman wa Makan",
      "Memahami penjelasan ringkas tentang isim-isim yang majrur/makhfudz",
      "Memahami konsep dasar dari Bab Majrur bilharf, majrur bil idhafah dan majrur bit tawabi' serta mengenal secara ringkas tentang Na'at dan Athaf",
    ],
    targetMeetings: 26,
    topics: SEED_NAHWU_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_nahwu_khulashah",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Nahwu - Pengantar Nahwu / Al-Khulashah Nahwiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Khulashah Nahwiyah Min Al-Muqaddimah Al-Ajurumiyah wa Ziyaadaat",
    description:
      "Pelajaran Pengantar mempelajari Nahwu dasar ini membahas dan mendalami materi-materi dasar yang merupakan ringkasan dari ilmu nahwu yang ada di kitab Al-Muqaddimah Al-Ajurumiyah. Materi pelajaran ini bertujuan agar menjadi pondasi peserta didik dalam memahami dasar-dasar dari ilmu nahwu dalam rangka mengintegrasikan nahwu dasar ini dengan materi matan Al-Muqaddimah Al-Ajurumiyah yang akan dipelajari setelah materi ini.",
    learningObjectives: [
      "Memahami konsep kalam serta pembagian kalam menjadi 3: isim, fi'il dan huruf",
      "Memahami ciri dan tanda dari isim, fi'il dan huruf",
      "Mengenal pembagian-pembagian isim dan fi'il",
      "Memahami penjelasan ringkas tentang isim-isim yang marfu'",
      "Memahami konsep dasar dari Bab Fail, Naibul Fail, Mubtada Khabar serta konsep dari Kaana, Inna dan Dhonna",
      "Memahami penjelasan ringkas tentang isim-isim yang manshub",
      "Memahami konsep dasar dari Bab Maf'ul bihi, Dhorf Zaman wa Makan",
      "Memahami penjelasan ringkas tentang isim-isim yang majrur/makhfudz",
      "Memahami konsep dasar dari Bab Majrur bilharf, majrur bil idhafah dan majrur bit tawabi' serta mengenal secara ringkas tentang Na'at dan Athaf",
    ],
    targetMeetings: 26,
    topics: SEED_NAHWU_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_nahwu_ajurumiyyah",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Muqaddimah Al-Ajurumiyyah",
    description:
      "Pelajaran tentang Nahwu ini membahas dan mendalami materi-materi seputar dasar-dasar dari ilmu nahwu yang diambil dan diadaptasi dari kitab Al-Muqaddimah Al-Ajurumiyyah. Dengan mempelajari pelajaran ini, peserta didik diharapkan memahami dasar-dasar dari penjelasan nahwu dasar yang merupakan kunci untuk memahami nash-nash Al-Qur'an dan As-Sunnah serta kitab-kitab para Ulama Ahlussunnah Waljamaah. Setelah mengikuti pelajaran ini, peserta didik diharapkan memiliki kesiapan bahasa untuk menganalisa dan memahami kalimat berbahasa Arab; khususnya yang akan menjadi kurikulum dari marhalah-marhalah selanjutnya di Ma'had Sahabat Ilmu.",
    learningObjectives: [
      "Memahami dasar-dasar dari definisi dan tanda serta perubahan i'rab pada kata sederhana dan kalimat pendek",
      "Memahami dasar-dasar tentang af'al (jenis fi'il: madhi, mudhari', amr, ciri-cirinya, serta penguraian contoh dalam kalimat)",
      "Memahami dasar-dasar tentang marfu'at al-asma' (mubtada', khabar, fa'il, na'ibul fa'il, serta amil nawasikh)",
      "Memahami dasar-dasar tentang manshubat al-asma' (maf'ul bih, mashdar, dharf, hal, tamyiz, istitsna', laa, munada, maf'ul li ajlih, maf'ul ma'ah)",
      "Memahami dasar-dasar tentang makhfudhat al-asma' (majrur karena huruf jarr, idhafah, dan tabi')",
    ],
    targetMeetings: 48,
    topics: SEED_AJURUMIYYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_nahwu_ajurumiyyah",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Muqaddimah Al-Ajurumiyyah",
    description:
      "Pelajaran tentang Nahwu ini membahas dan mendalami materi-materi seputar dasar-dasar dari ilmu nahwu yang diambil dan diadaptasi dari kitab Al-Muqaddimah Al-Ajurumiyyah. Dengan mempelajari pelajaran ini, peserta didik diharapkan memahami dasar-dasar dari penjelasan nahwu dasar yang merupakan kunci untuk memahami nash-nash Al-Qur'an dan As-Sunnah serta kitab-kitab para Ulama Ahlussunnah Waljamaah.",
    learningObjectives: [
      "Memahami dasar-dasar dari definisi dan tanda serta perubahan i'rab pada kata sederhana dan kalimat pendek",
      "Memahami dasar-dasar tentang af'al (jenis fi'il: madhi, mudhari', amr, ciri-cirinya, serta penguraian contoh dalam kalimat)",
      "Memahami dasar-dasar tentang marfu'at al-asma' (mubtada', khabar, fa'il, na'ibul fa'il, serta amil nawasikh)",
      "Memahami dasar-dasar tentang manshubat al-asma' (maf'ul bih, mashdar, dharf, hal, tamyiz, istitsna', laa, munada, maf'ul li ajlih, maf'ul ma'ah)",
      "Memahami dasar-dasar tentang makhfudhat al-asma' (majrur karena huruf jarr, idhafah, dan tabi')",
    ],
    targetMeetings: 48,
    topics: SEED_AJURUMIYYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_nahwu_ajurumiyyah",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Muqaddimah Al-Ajurumiyyah",
    description:
      "Pelajaran tentang Nahwu ini membahas dan mendalami materi-materi seputar dasar-dasar dari ilmu nahwu yang diambil dan diadaptasi dari kitab Al-Muqaddimah Al-Ajurumiyyah.",
    learningObjectives: [
      "Memahami dasar-dasar dari definisi dan tanda serta perubahan i'rab pada kata sederhana dan kalimat pendek",
      "Memahami dasar-dasar tentang af'al (jenis fi'il: madhi, mudhari', amr, ciri-cirinya, serta penguraian contoh dalam kalimat)",
      "Memahami dasar-dasar tentang marfu'at al-asma' (mubtada', khabar, fa'il, na'ibul fa'il, serta amil nawasikh)",
      "Memahami dasar-dasar tentang manshubat al-asma' (maf'ul bih, mashdar, dharf, hal, tamyiz, istitsna', laa, munada, maf'ul li ajlih, maf'ul ma'ah)",
      "Memahami dasar-dasar tentang makhfudhat al-asma' (majrur karena huruf jarr, idhafah, dan tabi')",
    ],
    targetMeetings: 48,
    topics: SEED_AJURUMIYYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_nahwu_ajurumiyyah",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Nahwu - Nahwu Dasar / Muqaddimah Jurumiyyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Muqaddimah Al-Ajurumiyyah",
    description:
      "Pelajaran tentang Nahwu ini membahas dan mendalami materi-materi seputar dasar-dasar dari ilmu nahwu yang diambil dan diadaptasi dari kitab Al-Muqaddimah Al-Ajurumiyyah.",
    learningObjectives: [
      "Memahami dasar-dasar dari definisi dan tanda serta perubahan i'rab pada kata sederhana dan kalimat pendek",
      "Memahami dasar-dasar tentang af'al (jenis fi'il: madhi, mudhari', amr, ciri-cirinya, serta penguraian contoh dalam kalimat)",
      "Memahami dasar-dasar tentang marfu'at al-asma' (mubtada', khabar, fa'il, na'ibul fa'il, serta amil nawasikh)",
      "Memahami dasar-dasar tentang manshubat al-asma' (maf'ul bih, mashdar, dharf, hal, tamyiz, istitsna', laa, munada, maf'ul li ajlih, maf'ul ma'ah)",
      "Memahami dasar-dasar tentang makhfudhat al-asma' (majrur karena huruf jarr, idhafah, dan tabi')",
    ],
    targetMeetings: 48,
    topics: SEED_AJURUMIYYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_adab_tadzimul_ilmi",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Adab / Ta'dzimul Ilmi",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Ta'dzimul Ilmi (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tentang adab ilmu ini mengupas tentang kemuliaan dan keluhuran ilmu syar’i dan kedudukannya yang agung dalam Islam. Dalam kitab ini, peserta ajar mempelajari 20 bab/simpul terkait adab-adab didalam tholabul ilmi yang menjadi penolong penuntut ilmu untuk mengagungkan dan memuliakan ilmu syar'i guna meraih ilmu yang bermanfaat.",
    learningObjectives: [
      "Memahami 20 bab tentang adab dalam tholabul ilmi yang mengantarkan seorang tholibul ilmi meraih ilmu nafi'",
      "Mengamalkan ke 20 bab adab tersebut dalam kehidupan, majelis halaqah, dan keseharian",
      "Menghadirkan rasa pengagungan terhadap ilmu syar'i, kitab para ulama, dan majelis ilmu",
    ],
    targetMeetings: 7,
    topics: SEED_TADZIMUL_ILMI_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_adab_tadzimul_ilmi",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Adab / Ta'dzimul Ilmi",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Ta'dzimul Ilmi (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tentang adab ilmu ini mengupas tentang kemuliaan dan keluhuran ilmu syar’i dan kedudukannya yang agung dalam Islam. Dalam kitab ini, peserta ajar mempelajari 20 bab/simpul terkait adab-adab didalam tholabul ilmi yang menjadi penolong penuntut ilmu untuk mengagungkan dan memuliakan ilmu syar'i guna meraih ilmu yang bermanfaat.",
    learningObjectives: [
      "Memahami 20 bab tentang adab dalam tholabul ilmi yang mengantarkan seorang tholibul ilmi meraih ilmu nafi'",
      "Mengamalkan ke 20 bab adab tersebut dalam kehidupan, majelis halaqah, dan keseharian",
      "Menghadirkan rasa pengagungan terhadap ilmu syar'i, kitab para ulama, dan majelis ilmu",
    ],
    targetMeetings: 7,
    topics: SEED_TADZIMUL_ILMI_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_adab_tadzimul_ilmi",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Adab / Ta'dzimul Ilmi",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Ta'dzimul Ilmi (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tentang adab ilmu ini mengupas tentang kemuliaan dan keluhuran ilmu syar’i dan kedudukannya yang agung dalam Islam. Dalam kitab ini, peserta ajar mempelajari 20 bab/simpul terkait adab-adab didalam tholabul ilmi yang menjadi penolong penuntut ilmu untuk mengagungkan dan memuliakan ilmu syar'i guna meraih ilmu yang bermanfaat.",
    learningObjectives: [
      "Memahami 20 bab tentang adab dalam tholabul ilmi yang mengantarkan seorang tholibul ilmi meraih ilmu nafi'",
      "Mengamalkan ke 20 bab adab tersebut dalam kehidupan, majelis halaqah, dan keseharian",
      "Menghadirkan rasa pengagungan terhadap ilmu syar'i, kitab para ulama, dan majelis ilmu",
    ],
    targetMeetings: 7,
    topics: SEED_TADZIMUL_ILMI_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_adab_tadzimul_ilmi",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Adab / Ta'dzimul Ilmi",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Ta'dzimul Ilmi (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tentang adab ilmu ini mengupas tentang kemuliaan dan keluhuran ilmu syar’i dan kedudukannya yang agung dalam Islam. Dalam kitab ini, peserta ajar mempelajari 20 bab/simpul terkait adab-adab didalam tholabul ilmi yang menjadi penolong penuntut ilmu untuk mengagungkan dan memuliakan ilmu syar'i guna meraih ilmu yang bermanfaat.",
    learningObjectives: [
      "Memahami 20 bab tentang adab dalam tholabul ilmi yang mengantarkan seorang tholibul ilmi meraih ilmu nafi'",
      "Mengamalkan ke 20 bab adab tersebut dalam kehidupan, majelis halaqah, dan keseharian",
      "Menghadirkan rasa pengagungan terhadap ilmu syar'i, kitab para ulama, dan majelis ilmu",
    ],
    targetMeetings: 7,
    topics: SEED_TADZIMUL_ILMI_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_aqidah_ushul_tsalatsah",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tsalatsatul Ushul wa Adillatuhaa (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini membahas 3 pokok utama dalam keyakinan seorang hamba: mengenal Allah, mengenal agama Islam, dan mengenal Nabi Muhammad ﷺ disertai dalil-dalilnya. Tiga perkara ini adalah kunci keselamatan hamba di alam kubur saat ditanya oleh dua malaikat.",
    learningObjectives: [
      "Memahami hakikat dari mengenal Allah serta konsekuensi dari hal tersebut",
      "Memahami makna tauhid rububiyah dan uluhiyah",
      "Memahami berbagai jenis ibadah serta syarat diterimanya ibadah",
      "Memahami makna kesyirikan dan konsekuensinya",
      "Memahami hakikat kalimat tauhid laa ilaaha illallah",
      "Mengenal dan memahami definisi dan konsekuensi dari Islam, Iman dan Ihsan",
      "Mengenal nasab Nabi ﷺ dan perjalanan hidup beliau secara ringkas",
    ],
    targetMeetings: 13,
    topics: SEED_USHUL_TSALATSAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_aqidah_ushul_tsalatsah",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tsalatsatul Ushul wa Adillatuhaa (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini membahas 3 pokok utama dalam keyakinan seorang hamba: mengenal Allah, mengenal agama Islam, dan mengenal Nabi Muhammad ﷺ disertai dalil-dalilnya. Tiga perkara ini adalah kunci keselamatan hamba di alam kubur saat ditanya oleh dua malaikat.",
    learningObjectives: [
      "Memahami hakikat dari mengenal Allah serta konsekuensi dari hal tersebut",
      "Memahami makna tauhid rububiyah dan uluhiyah",
      "Memahami berbagai jenis ibadah serta syarat diterimanya ibadah",
      "Memahami makna kesyirikan dan konsekuensinya",
      "Memahami hakikat kalimat tauhid laa ilaaha illallah",
      "Mengenal dan memahami definisi dan konsekuensi dari Islam, Iman dan Ihsan",
      "Mengenal nasab Nabi ﷺ dan perjalanan hidup beliau secara ringkas",
    ],
    targetMeetings: 13,
    topics: SEED_USHUL_TSALATSAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_aqidah_ushul_tsalatsah",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tsalatsatul Ushul wa Adillatuhaa (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini membahas 3 pokok utama dalam keyakinan seorang hamba: mengenal Allah, mengenal agama Islam, dan mengenal Nabi Muhammad ﷺ disertai dalil-dalilnya. Tiga perkara ini adalah kunci keselamatan hamba di alam kubur saat ditanya oleh dua malaikat.",
    learningObjectives: [
      "Memahami hakikat dari mengenal Allah serta konsekuensi dari hal tersebut",
      "Memahami makna tauhid rububiyah dan uluhiyah",
      "Memahami berbagai jenis ibadah serta syarat diterimanya ibadah",
      "Memahami makna kesyirikan dan konsekuensinya",
      "Memahami hakikat kalimat tauhid laa ilaaha illallah",
      "Mengenal dan memahami definisi dan konsekuensi dari Islam, Iman dan Ihsan",
      "Mengenal nasab Nabi ﷺ dan perjalanan hidup beliau secara ringkas",
    ],
    targetMeetings: 13,
    topics: SEED_USHUL_TSALATSAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_aqidah_ushul_tsalatsah",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Aqidah 01 / Syarah Al-Ushul Al-Tsalatsah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tsalatsatul Ushul wa Adillatuhaa (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini membahas 3 pokok utama dalam keyakinan seorang hamba: mengenal Allah, mengenal agama Islam, dan mengenal Nabi Muhammad ﷺ disertai dalil-dalilnya. Tiga perkara ini adalah kunci keselamatan hamba di alam kubur saat ditanya oleh dua malaikat.",
    learningObjectives: [
      "Memahami hakikat dari mengenal Allah serta konsekuensi dari hal tersebut",
      "Memahami makna tauhid rububiyah dan uluhiyah",
      "Memahami berbagai jenis ibadah serta syarat diterimanya ibadah",
      "Memahami makna kesyirikan dan konsekuensinya",
      "Memahami hakikat kalimat tauhid laa ilaaha illallah",
      "Mengenal dan memahami definisi dan konsekuensi dari Islam, Iman dan Ihsan",
      "Mengenal nasab Nabi ﷺ dan perjalanan hidup beliau secara ringkas",
    ],
    targetMeetings: 13,
    topics: SEED_USHUL_TSALATSAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_aqidah_qawaid_arba",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Qawa'id Al-Arba' (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah Islam ini merupakan risalah ringkas yang ditulis Al-Imam Muhammad bin Abdil Wahhab yang meliputi pembahasan tentang penetapan tauhid serta mengenal hakikat tauhid beserta kaidah dan ketentuan dalam bertauhid, hukum pelaku kesyirikan, serta membongkar syubhat mereka.",
    learningObjectives: [
      "Memahami hakikat tauhid dan urgensi mempelajarinya",
      "Memahami hakikat kesyirikan dan bahayanya yang menggugurkan seluruh amal",
      "Memahami 4 kaidah pokok pembeda antara tauhid dan kesyirikan",
      "Memahami dan membantah syubhat-syubhat seputar kesyirikan (taqarrub dan syafaat)",
    ],
    targetMeetings: 5,
    topics: SEED_QAWAID_ARBA_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_aqidah_qawaid_arba",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Qawa'id Al-Arba' (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah Islam ini merupakan risalah ringkas yang ditulis Al-Imam Muhammad bin Abdil Wahhab yang meliputi pembahasan tentang penetapan tauhid serta mengenal hakikat tauhid beserta kaidah dan ketentuan dalam bertauhid, hukum pelaku kesyirikan, serta membongkar syubhat mereka.",
    learningObjectives: [
      "Memahami hakikat tauhid dan urgensi mempelajarinya",
      "Memahami hakikat kesyirikan dan bahayanya yang menggugurkan seluruh amal",
      "Memahami 4 kaidah pokok pembeda antara tauhid dan kesyirikan",
      "Memahami dan membantah syubhat-syubhat seputar kesyirikan (taqarrub dan syafaat)",
    ],
    targetMeetings: 5,
    topics: SEED_QAWAID_ARBA_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_aqidah_qawaid_arba",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Qawa'id Al-Arba' (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah Islam ini merupakan risalah ringkas yang ditulis Al-Imam Muhammad bin Abdil Wahhab yang meliputi pembahasan tentang penetapan tauhid serta mengenal hakikat tauhid beserta kaidah dan ketentuan dalam bertauhid, hukum pelaku kesyirikan, serta membongkar syubhat mereka.",
    learningObjectives: [
      "Memahami hakikat tauhid dan urgensi mempelajarinya",
      "Memahami hakikat kesyirikan dan bahayanya yang menggugurkan seluruh amal",
      "Memahami 4 kaidah pokok pembeda antara tauhid dan kesyirikan",
      "Memahami dan membantah syubhat-syubhat seputar kesyirikan (taqarrub dan syafaat)",
    ],
    targetMeetings: 5,
    topics: SEED_QAWAID_ARBA_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_aqidah_qawaid_arba",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Aqidah 02 / Syarah Al-Qawaid Al-Arba'",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Qawa'id Al-Arba' (Syaikh Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah Islam ini merupakan risalah ringkas yang ditulis Al-Imam Muhammad bin Abdil Wahhab yang meliputi pembahasan tentang penetapan tauhid serta mengenal hakikat tauhid beserta kaidah dan ketentuan dalam bertauhid, hukum pelaku kesyirikan, serta membongkar syubhat mereka.",
    learningObjectives: [
      "Memahami hakikat tauhid dan urgensi mempelajarinya",
      "Memahami hakikat kesyirikan dan bahayanya yang menggugurkan seluruh amal",
      "Memahami 4 kaidah pokok pembeda antara tauhid dan kesyirikan",
      "Memahami dan membantah syubhat-syubhat seputar kesyirikan (taqarrub dan syafaat)",
    ],
    targetMeetings: 5,
    topics: SEED_QAWAID_ARBA_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_aqidah_kitabut_tauhid",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Aqidah 03 / Syarah Kitab Tauhid",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Kitabut Tauhid (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran aqidah ini mendalami materi-materi tauhid uluhiyah dari modul Kitabut Tauhid karya Al-Imam Muhammad bin Abdil Wahhab. Membahas tauhid ibadah, pembatal tauhid (syirik akbar), hal-hal yang meniadakan kesempurnaan tauhid (syirik ashghar & bid'ah), hingga tauhid al-asma' wash shifat disertai dalil Al-Qur'an, hadits, dan atsar salaf.",
    learningObjectives: [
      "Memahami dan mengetahui tauhid yang dengannya Allah mengutus para nabi dan rasul-Nya",
      "Memahami dan mengetahui perwujudan dan pengamalan dari tauhid tersebut (tahqiqut tauhid)",
      "Mengetahui dan memahami berbagai macam hal yang membatalkan tauhid (syirik akbar)",
      "Mengetahui dan memahami berbagai macam hal yang mengurangi kesempurnaan tauhid (syirik ashghar & bid'ah)",
      "Memahami penetapan tauhid Asma' wa Sifat dan pengagungan kepada Allah di hari kiamat",
    ],
    targetMeetings: 33,
    topics: SEED_KITABUT_TAUHID_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_aqidah_kitabut_tauhid",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Aqidah 03 / Syarah Kitab Tauhid",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Kitabut Tauhid (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran aqidah ini mendalami materi-materi tauhid uluhiyah dari modul Kitabut Tauhid karya Al-Imam Muhammad bin Abdil Wahhab. Membahas tauhid ibadah, pembatal tauhid (syirik akbar), hal-hal yang meniadakan kesempurnaan tauhid (syirik ashghar & bid'ah), hingga tauhid al-asma' wash shifat disertai dalil Al-Qur'an, hadits, dan atsar salaf.",
    learningObjectives: [
      "Memahami dan mengetahui tauhid yang dengannya Allah mengutus para nabi dan rasul-Nya",
      "Memahami dan mengetahui perwujudan dan pengamalan dari tauhid tersebut (tahqiqut tauhid)",
      "Mengetahui dan memahami berbagai macam hal yang membatalkan tauhid (syirik akbar)",
      "Mengetahui dan memahami berbagai macam hal yang mengurangi kesempurnaan tauhid (syirik ashghar & bid'ah)",
      "Memahami penetapan tauhid Asma' wa Sifat dan pengagungan kepada Allah di hari kiamat",
    ],
    targetMeetings: 33,
    topics: SEED_KITABUT_TAUHID_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_aqidah_kitabut_tauhid",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Aqidah 03 / Syarah Kitab Tauhid",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Kitabut Tauhid (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran aqidah ini mendalami materi-materi tauhid uluhiyah dari modul Kitabut Tauhid karya Al-Imam Muhammad bin Abdil Wahhab. Membahas tauhid ibadah, pembatal tauhid (syirik akbar), hal-hal yang meniadakan kesempurnaan tauhid (syirik ashghar & bid'ah), hingga tauhid al-asma' wash shifat disertai dalil Al-Qur'an, hadits, dan atsar salaf.",
    learningObjectives: [
      "Memahami dan mengetahui tauhid yang dengannya Allah mengutus para nabi dan rasul-Nya",
      "Memahami dan mengetahui perwujudan dan pengamalan dari tauhid tersebut (tahqiqut tauhid)",
      "Mengetahui dan memahami berbagai macam hal yang membatalkan tauhid (syirik akbar)",
      "Mengetahui dan memahami berbagai macam hal yang mengurangi kesempurnaan tauhid (syirik ashghar & bid'ah)",
      "Memahami penetapan tauhid Asma' wa Sifat dan pengagungan kepada Allah di hari kiamat",
    ],
    targetMeetings: 33,
    topics: SEED_KITABUT_TAUHID_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_aqidah_kitabut_tauhid",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Aqidah 03 / Syarah Kitab Tauhid",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Kitabut Tauhid (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran aqidah ini mendalami materi-materi tauhid uluhiyah dari modul Kitabut Tauhid karya Al-Imam Muhammad bin Abdil Wahhab. Membahas tauhid ibadah, pembatal tauhid (syirik akbar), hal-hal yang meniadakan kesempurnaan tauhid (syirik ashghar & bid'ah), hingga tauhid al-asma' wash shifat disertai dalil Al-Qur'an, hadits, dan atsar salaf.",
    learningObjectives: [
      "Memahami dan mengetahui tauhid yang dengannya Allah mengutus para nabi dan rasul-Nya",
      "Memahami dan mengetahui perwujudan dan pengamalan dari tauhid tersebut (tahqiqut tauhid)",
      "Mengetahui dan memahami berbagai macam hal yang membatalkan tauhid (syirik akbar)",
      "Mengetahui dan memahami berbagai macam hal yang mengurangi kesempurnaan tauhid (syirik ashghar & bid'ah)",
      "Memahami penetapan tauhid Asma' wa Sifat dan pengagungan kepada Allah di hari kiamat",
    ],
    targetMeetings: 33,
    topics: SEED_KITABUT_TAUHID_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_aqidah_kasyfu_syubhat",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Aqidah 04 / Kasyfu Syubhat",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Kasyfu Syubhaat (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini adalah risalah yang menitikberatkan penjelasan tentang tauhid uluhiyah serta urgensi membedakan antara tauhid uluhiyah dan tauhid rububiyah. Membahas pemahaman kalimat tauhid laa ilaaha illallah serta membongkar dan membantah syubhat-syubhat ahlu bathil seputar justifikasi tawasul kubur, orang mati, para wali, dan perantara kesyirikan.",
    learningObjectives: [
      "Memahami makna dan hakikat dari tauhid uluhiyah",
      "Memahami makna dan hakikat dari tauhid rububiyah",
      "Mengetahui syubhat ahlu bathil yang berusaha mengaburkan hakikat tauhid dan hakikat kesyirikan",
      "Mengetahui bantahan dan hujjah dari syubhat-syubhat tersebut",
      "Memahami dan mengenal esensi dari penerapan tauhid dengan hati, lisan dan perbuatan",
    ],
    targetMeetings: 21,
    topics: SEED_KASYFU_SYUBHAT_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_aqidah_kasyfu_syubhat",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Aqidah 04 / Kasyfu Syubhat",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Kasyfu Syubhaat (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini adalah risalah yang menitikberatkan penjelasan tentang tauhid uluhiyah serta urgensi membedakan antara tauhid uluhiyah dan tauhid rububiyah. Membahas pemahaman kalimat tauhid laa ilaaha illallah serta membongkar dan membantah syubhat-syubhat ahlu bathil seputar justifikasi tawasul kubur, orang mati, para wali, dan perantara kesyirikan.",
    learningObjectives: [
      "Memahami makna dan hakikat dari tauhid uluhiyah",
      "Memahami makna dan hakikat dari tauhid rububiyah",
      "Mengetahui syubhat ahlu bathil yang berusaha mengaburkan hakikat tauhid dan hakikat kesyirikan",
      "Mengetahui bantahan dan hujjah dari syubhat-syubhat tersebut",
      "Memahami dan mengenal esensi dari penerapan tauhid dengan hati, lisan dan perbuatan",
    ],
    targetMeetings: 21,
    topics: SEED_KASYFU_SYUBHAT_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_aqidah_kasyfu_syubhat",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Aqidah 04 / Kasyfu Syubhat",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Kasyfu Syubhaat (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini adalah risalah yang menitikberatkan penjelasan tentang tauhid uluhiyah serta urgensi membedakan antara tauhid uluhiyah dan tauhid rububiyah. Membahas pemahaman kalimat tauhid laa ilaaha illallah serta membongkar dan membantah syubhat-syubhat ahlu bathil seputar justifikasi tawasul kubur, orang mati, para wali, dan perantara kesyirikan.",
    learningObjectives: [
      "Memahami makna dan hakikat dari tauhid uluhiyah",
      "Memahami makna dan hakikat dari tauhid rububiyah",
      "Mengetahui syubhat ahlu bathil yang berusaha mengaburkan hakikat tauhid dan hakikat kesyirikan",
      "Mengetahui bantahan dan hujjah dari syubhat-syubhat tersebut",
      "Memahami dan mengenal esensi dari penerapan tauhid dengan hati, lisan dan perbuatan",
    ],
    targetMeetings: 21,
    topics: SEED_KASYFU_SYUBHAT_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_aqidah_kasyfu_syubhat",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Aqidah 04 / Kasyfu Syubhat",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Kasyfu Syubhaat (Al-Imam Muhammad bin Abdil Wahhab)",
    description:
      "Pelajaran tentang aqidah ini adalah risalah yang menitikberatkan penjelasan tentang tauhid uluhiyah serta urgensi membedakan antara tauhid uluhiyah dan tauhid rububiyah. Membahas pemahaman kalimat tauhid laa ilaaha illallah serta membongkar dan membantah syubhat-syubhat ahlu bathil seputar justifikasi tawasul kubur, orang mati, para wali, dan perantara kesyirikan.",
    learningObjectives: [
      "Memahami makna dan hakikat dari tauhid uluhiyah",
      "Memahami makna dan hakikat dari tauhid rububiyah",
      "Mengetahui syubhat ahlu bathil yang berusaha mengaburkan hakikat tauhid dan hakikat kesyirikan",
      "Mengetahui bantahan dan hujjah dari syubhat-syubhat tersebut",
      "Memahami dan mengenal esensi dari penerapan tauhid dengan hati, lisan dan perbuatan",
    ],
    targetMeetings: 21,
    topics: SEED_KASYFU_SYUBHAT_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_aqidah_wasithiyah",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Aqidah Al-Wasithiyah (Syaikhul Islam Ibnu Taimiyyah)",
    description:
      "Pelajaran tentang aqidah ini membahas dan mendalami materi-materi seputar dasar-dasar i'tiqad ahlussunnah wal jama'ah: permasalahan al-asma' wa shifat, taqdir, sikap wasathiyyah, keyakinan hari akhirat, kemuliaan para sahabat dan ahlul bait, karamah para wali, konsep iman, serta penyempurna aqidah berupa akhlak dan adab mulia.",
    learningObjectives: [
      "Memahami dasar-dasar aqidah seputar al-asma' wa shifat",
      "Memahami dasar-dasar aqidah seputar hari kiamat / peristiwa-peristiwa setelah kematian",
      "Memahami dasar-dasar aqidah seputar taqdir",
      "Memahami dasar-dasar aqidah seputar konsep Iman",
      "Memahami dasar-dasar aqidah seputar kecintaan terhadap para Sahabat dan Ahli Bait",
      "Memahami dasar-dasar aqidah seputar para Wali dan karamah para Wali",
      "Memahami dasar-dasar aqidah seputar ittiba' Rasul",
      "Memahami penyempurna-penyempurna aqidah seputar akhlak mulia dan adab yang luhur",
    ],
    targetMeetings: 33,
    topics: SEED_WASITHIYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_aqidah_wasithiyah",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Aqidah Al-Wasithiyah (Syaikhul Islam Ibnu Taimiyyah)",
    description:
      "Pelajaran tentang aqidah ini membahas dan mendalami materi-materi seputar dasar-dasar i'tiqad ahlussunnah wal jama'ah: permasalahan al-asma' wa shifat, taqdir, sikap wasathiyyah, keyakinan hari akhirat, kemuliaan para sahabat dan ahlul bait, karamah para wali, konsep iman, serta penyempurna aqidah berupa akhlak dan adab mulia.",
    learningObjectives: [
      "Memahami dasar-dasar aqidah seputar al-asma' wa shifat",
      "Memahami dasar-dasar aqidah seputar hari kiamat / peristiwa-peristiwa setelah kematian",
      "Memahami dasar-dasar aqidah seputar taqdir",
      "Memahami dasar-dasar aqidah seputar konsep Iman",
      "Memahami dasar-dasar aqidah seputar kecintaan terhadap para Sahabat dan Ahli Bait",
      "Memahami dasar-dasar aqidah seputar para Wali dan karamah para Wali",
      "Memahami dasar-dasar aqidah seputar ittiba' Rasul",
      "Memahami penyempurna-penyempurna aqidah seputar akhlak mulia dan adab yang luhur",
    ],
    targetMeetings: 33,
    topics: SEED_WASITHIYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_aqidah_wasithiyah",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Aqidah Al-Wasithiyah (Syaikhul Islam Ibnu Taimiyyah)",
    description:
      "Pelajaran tentang aqidah ini membahas dan mendalami materi-materi seputar dasar-dasar i'tiqad ahlussunnah wal jama'ah: permasalahan al-asma' wa shifat, taqdir, sikap wasathiyyah, keyakinan hari akhirat, kemuliaan para sahabat dan ahlul bait, karamah para wali, konsep iman, serta penyempurna aqidah berupa akhlak dan adab mulia.",
    learningObjectives: [
      "Memahami dasar-dasar aqidah seputar al-asma' wa shifat",
      "Memahami dasar-dasar aqidah seputar hari kiamat / peristiwa-peristiwa setelah kematian",
      "Memahami dasar-dasar aqidah seputar taqdir",
      "Memahami dasar-dasar aqidah seputar konsep Iman",
      "Memahami dasar-dasar aqidah seputar kecintaan terhadap para Sahabat dan Ahli Bait",
      "Memahami dasar-dasar aqidah seputar para Wali dan karamah para Wali",
      "Memahami dasar-dasar aqidah seputar ittiba' Rasul",
      "Memahami penyempurna-penyempurna aqidah seputar akhlak mulia dan adab yang luhur",
    ],
    targetMeetings: 33,
    topics: SEED_WASITHIYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_aqidah_wasithiyah",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Aqidah 05 / Syarah Al-Aqidah Al-Wasithiyah",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Aqidah Al-Wasithiyah (Syaikhul Islam Ibnu Taimiyyah)",
    description:
      "Pelajaran tentang aqidah ini membahas dan mendalami materi-materi seputar dasar-dasar i'tiqad ahlussunnah wal jama'ah: permasalahan al-asma' wa shifat, taqdir, sikap wasathiyyah, keyakinan hari akhirat, kemuliaan para sahabat dan ahlul bait, karamah para wali, konsep iman, serta penyempurna aqidah berupa akhlak dan adab mulia.",
    learningObjectives: [
      "Memahami dasar-dasar aqidah seputar al-asma' wa shifat",
      "Memahami dasar-dasar aqidah seputar hari kiamat / peristiwa-peristiwa setelah kematian",
      "Memahami dasar-dasar aqidah seputar taqdir",
      "Memahami dasar-dasar aqidah seputar konsep Iman",
      "Memahami dasar-dasar aqidah seputar kecintaan terhadap para Sahabat dan Ahli Bait",
      "Memahami dasar-dasar aqidah seputar para Wali dan karamah para Wali",
      "Memahami dasar-dasar aqidah seputar ittiba' Rasul",
      "Memahami penyempurna-penyempurna aqidah seputar akhlak mulia dan adab yang luhur",
    ],
    targetMeetings: 33,
    topics: SEED_WASITHIYAH_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_hadits_arbain",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Arba'in An-Nawawiyah wa Ziyadah Ibni Rajab (Al-Imam An-Nawawi & Al-Imam Ibnu Rajab)",
    description:
      "Pelajaran hadits ini membahas dan mendalami materi-materi hadits Nabi ﷺ yang dihimpun oleh Al-Imam Yahya bin Syaraf An-Nawawi dalam modul 'Al-Arba'in An-Nawawiyah' (42 hadits) dan disempurnakan menjadi 50 hadits oleh Al-Imam Ibnu Rajab Al-Hanbali. Setiap hadits dari 50 hadits ini merupakan kaidah agung dari kaidah-kaidah dalam beragama Islam.",
    learningObjectives: [
      "Menghafal ke-50 hadits yang dipelajari dalam Al-Arba'in An-Nawawiyyah wa Ziyadah Ibni Rajab",
      "Memahami dan mengetahui makna serta tujuan dari setiap 50 hadits tersebut",
      "Mengetahui dan memahami syarah serta penjelasan komprehensif dari setiap hadits",
      "Mengamalkan kandungan kaidah-kaidah hadits dalam kehidupan beragama dan keseharian",
    ],
    targetMeetings: 51,
    topics: SEED_ARBAIN_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_hadits_arbain",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Arba'in An-Nawawiyah wa Ziyadah Ibni Rajab (Al-Imam An-Nawawi & Al-Imam Ibnu Rajab)",
    description:
      "Pelajaran hadits ini membahas dan mendalami materi-materi hadits Nabi ﷺ yang dihimpun oleh Al-Imam Yahya bin Syaraf An-Nawawi dalam modul 'Al-Arba'in An-Nawawiyah' (42 hadits) dan disempurnakan menjadi 50 hadits oleh Al-Imam Ibnu Rajab Al-Hanbali. Setiap hadits dari 50 hadits ini merupakan kaidah agung dari kaidah-kaidah dalam beragama Islam.",
    learningObjectives: [
      "Menghafal ke-50 hadits yang dipelajari dalam Al-Arba'in An-Nawawiyyah wa Ziyadah Ibni Rajab",
      "Memahami dan mengetahui makna serta tujuan dari setiap 50 hadits tersebut",
      "Mengetahui dan memahami syarah serta penjelasan komprehensif dari setiap hadits",
      "Mengamalkan kandungan kaidah-kaidah hadits dalam kehidupan beragama dan keseharian",
    ],
    targetMeetings: 51,
    topics: SEED_ARBAIN_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_hadits_arbain",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Arba'in An-Nawawiyah wa Ziyadah Ibni Rajab (Al-Imam An-Nawawi & Al-Imam Ibnu Rajab)",
    description:
      "Pelajaran hadits ini membahas dan mendalami materi-materi hadits Nabi ﷺ yang dihimpun oleh Al-Imam Yahya bin Syaraf An-Nawawi dalam modul 'Al-Arba'in An-Nawawiyah' (42 hadits) dan disempurnakan menjadi 50 hadits oleh Al-Imam Ibnu Rajab Al-Hanbali. Setiap hadits dari 50 hadits ini merupakan kaidah agung dari kaidah-kaidah dalam beragama Islam.",
    learningObjectives: [
      "Menghafal ke-50 hadits yang dipelajari dalam Al-Arba'in An-Nawawiyyah wa Ziyadah Ibni Rajab",
      "Memahami dan mengetahui makna serta tujuan dari setiap 50 hadits tersebut",
      "Mengetahui dan memahami syarah serta penjelasan komprehensif dari setiap hadits",
      "Mengamalkan kandungan kaidah-kaidah hadits dalam kehidupan beragama dan keseharian",
    ],
    targetMeetings: 51,
    topics: SEED_ARBAIN_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_hadits_arbain",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Hadits 01 / Syarh Al-Arba'in Al-Nawawiyah",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Al-Arba'in An-Nawawiyah wa Ziyadah Ibni Rajab (Al-Imam An-Nawawi & Al-Imam Ibnu Rajab)",
    description:
      "Pelajaran hadits ini membahas dan mendalami materi-materi hadits Nabi ﷺ yang dihimpun oleh Al-Imam Yahya bin Syaraf An-Nawawi dalam modul 'Al-Arba'in An-Nawawiyah' (42 hadits) dan disempurnakan menjadi 50 hadits oleh Al-Imam Ibnu Rajab Al-Hanbali. Setiap hadits dari 50 hadits ini merupakan kaidah agung dari kaidah-kaidah dalam beragama Islam.",
    learningObjectives: [
      "Menghafal ke-50 hadits yang dipelajari dalam Al-Arba'in An-Nawawiyyah wa Ziyadah Ibni Rajab",
      "Memahami dan mengetahui makna serta tujuan dari setiap 50 hadits tersebut",
      "Mengetahui dan memahami syarah serta penjelasan komprehensif dari setiap hadits",
      "Mengamalkan kandungan kaidah-kaidah hadits dalam kehidupan beragama dan keseharian",
    ],
    targetMeetings: 51,
    topics: SEED_ARBAIN_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_hadits_musthalah",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Hadits 02 / Musthalah Hadits",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Musthalah Hadits (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran musthalah hadits ini menguraikan kaidah dan aturan yang disusun oleh para ulama untuk menilai derajat dan keabsahan suatu hadits, membedakan hadits maqbul dan mardud, serta memahami istilah-istilah para muhadditsin.",
    learningObjectives: [
      "Memahami metode dan kaidah-kaidah untuk menilai kualitas hadits dan keabsahan sanadnya",
      "Mampu membedakan antara hadits shahih, hasan, dha'if, dan maudhu'",
      "Mampu mengidentifikasi hadits dari sisi persambungan sanad dan tingkatan thabaqat perawi",
      "Mengenal karakteristik metodologi kitab-kitab induk hadits (Al-Ummahat As-Sitt dan Musnad Ahmad)",
    ],
    targetMeetings: 11,
    topics: SEED_MUSTHALAH_HADITS_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_hadits_musthalah",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Hadits 02 / Musthalah Hadits",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Musthalah Hadits (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran musthalah hadits ini menguraikan kaidah dan aturan yang disusun oleh para ulama untuk menilai derajat dan keabsahan suatu hadits, membedakan hadits maqbul dan mardud, serta memahami istilah-istilah para muhadditsin.",
    learningObjectives: [
      "Memahami metode dan kaidah-kaidah untuk menilai kualitas hadits dan keabsahan sanadnya",
      "Mampu membedakan antara hadits shahih, hasan, dha'if, dan maudhu'",
      "Mampu mengidentifikasi hadits dari sisi persambungan sanad dan tingkatan thabaqat perawi",
      "Mengenal karakteristik metodologi kitab-kitab induk hadits (Al-Ummahat As-Sitt dan Musnad Ahmad)",
    ],
    targetMeetings: 11,
    topics: SEED_MUSTHALAH_HADITS_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_hadits_musthalah",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Hadits 02 / Musthalah Hadits",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Musthalah Hadits (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran musthalah hadits ini menguraikan kaidah dan aturan yang disusun oleh para ulama untuk menilai derajat dan keabsahan suatu hadits, membedakan hadits maqbul dan mardud, serta memahami istilah-istilah para muhadditsin.",
    learningObjectives: [
      "Memahami metode dan kaidah-kaidah untuk menilai kualitas hadits dan keabsahan sanadnya",
      "Mampu membedakan antara hadits shahih, hasan, dha'if, dan maudhu'",
      "Mampu mengidentifikasi hadits dari sisi persambungan sanad dan tingkatan thabaqat perawi",
      "Mengenal karakteristik metodologi kitab-kitab induk hadits (Al-Ummahat As-Sitt dan Musnad Ahmad)",
    ],
    targetMeetings: 11,
    topics: SEED_MUSTHALAH_HADITS_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_hadits_musthalah",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Hadits 02 / Musthalah Hadits",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Musthalah Hadits (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran musthalah hadits ini menguraikan kaidah dan aturan yang disusun oleh para ulama untuk menilai derajat dan keabsahan suatu hadits, membedakan hadits maqbul dan mardud, serta memahami istilah-istilah para muhadditsin.",
    learningObjectives: [
      "Memahami metode dan kaidah-kaidah untuk menilai kualitas hadits dan keabsahan sanadnya",
      "Mampu membedakan antara hadits shahih, hasan, dha'if, dan maudhu'",
      "Mampu mengidentifikasi hadits dari sisi persambungan sanad dan tingkatan thabaqat perawi",
      "Mengenal karakteristik metodologi kitab-kitab induk hadits (Al-Ummahat As-Sitt dan Musnad Ahmad)",
    ],
    targetMeetings: 11,
    topics: SEED_MUSTHALAH_HADITS_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_tafsir_mufashal",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tafsir Al-Fatihah wa Qishar Al-Mufashal (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tafsir dari Surat Al-Fatihah dan surat-surat pendek Qishar Mufashal (dari Surat Adh-Dhuha hingga Surat An-Nas) sebagai pengantar awal penuntut ilmu dalam memahami dan mentadabburi Al-Qur'anul Karim.",
    learningObjectives: [
      "Memahami tafsir ringkas dan keutamaan agung Surat Al-Fatihah sebagai Ummul Kitab",
      "Memahami tafsir ringkas, asbabun nuzul, dan pesan utama surat-surat pendek Qishar Mufashal (Adh-Dhuha hingga An-Nas)",
      "Mentadabburi nilai-nilai tauhid, keimanan hari akhir, dan keluhuran akhlak dalam surat-surat pendek",
    ],
    targetMeetings: 15,
    topics: SEED_TAFSIR_MUFASHAL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_tafsir_mufashal",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tafsir Al-Fatihah wa Qishar Al-Mufashal (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tafsir dari Surat Al-Fatihah dan surat-surat pendek Qishar Mufashal (dari Surat Adh-Dhuha hingga Surat An-Nas) sebagai pengantar awal penuntut ilmu dalam memahami dan mentadabburi Al-Qur'anul Karim.",
    learningObjectives: [
      "Memahami tafsir ringkas dan keutamaan agung Surat Al-Fatihah sebagai Ummul Kitab",
      "Memahami tafsir ringkas, asbabun nuzul, dan pesan utama surat-surat pendek Qishar Mufashal (Adh-Dhuha hingga An-Nas)",
      "Mentadabburi nilai-nilai tauhid, keimanan hari akhir, dan keluhuran akhlak dalam surat-surat pendek",
    ],
    targetMeetings: 15,
    topics: SEED_TAFSIR_MUFASHAL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_tafsir_mufashal",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tafsir Al-Fatihah wa Qishar Al-Mufashal (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tafsir dari Surat Al-Fatihah dan surat-surat pendek Qishar Mufashal (dari Surat Adh-Dhuha hingga Surat An-Nas) sebagai pengantar awal penuntut ilmu dalam memahami dan mentadabburi Al-Qur'anul Karim.",
    learningObjectives: [
      "Memahami tafsir ringkas dan keutamaan agung Surat Al-Fatihah sebagai Ummul Kitab",
      "Memahami tafsir ringkas, asbabun nuzul, dan pesan utama surat-surat pendek Qishar Mufashal (Adh-Dhuha hingga An-Nas)",
      "Mentadabburi nilai-nilai tauhid, keimanan hari akhir, dan keluhuran akhlak dalam surat-surat pendek",
    ],
    targetMeetings: 15,
    topics: SEED_TAFSIR_MUFASHAL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_tafsir_mufashal",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Tafsir 01 / Tafsir Al-Fatihah wa Qishar Mufashal",
    semester: 1,
    academicYear: "2025/2026",
    kitabRujukan: "Tafsir Al-Fatihah wa Qishar Al-Mufashal (Syaikh Shalih Al-Ushoimi)",
    description:
      "Pelajaran tafsir dari Surat Al-Fatihah dan surat-surat pendek Qishar Mufashal (dari Surat Adh-Dhuha hingga Surat An-Nas) sebagai pengantar awal penuntut ilmu dalam memahami dan mentadabburi Al-Qur'anul Karim.",
    learningObjectives: [
      "Memahami tafsir ringkas dan keutamaan agung Surat Al-Fatihah sebagai Ummul Kitab",
      "Memahami tafsir ringkas, asbabun nuzul, dan pesan utama surat-surat pendek Qishar Mufashal (Adh-Dhuha hingga An-Nas)",
      "Mentadabburi nilai-nilai tauhid, keimanan hari akhir, dan keluhuran akhlak dalam surat-surat pendek",
    ],
    targetMeetings: 15,
    topics: SEED_TAFSIR_MUFASHAL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_1_tafsir_ushul",
    category: "MTI",
    className: "MTI - Angkatan 1",
    classId: "MTI-1",
    subject: "Tafsir 02 / Ushul Fi Tafsir",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Ushul Fi Tafsir (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran ushul tafsir adalah cabang ilmu Ulumul Qur'an yang mempelajari kaidah-kaidah metodologis untuk memahami makna Al-Qur'an, tata cara penafsiran yang benar, maratib rujukan, konsep muhkam-mutasyabih, serta kaidah kebahasaan Al-Qur'an.",
    learningObjectives: [
      "Memahami definisi Al-Qur'an, sifat-sifat keagungannya, dan sejarah tiga fase kodifikasi mushaf",
      "Memahami kaidah asbabun nuzul (umumul lafzhi laa bi khushushis sabab) serta perbedaan Makkiyah dan Madaniyah",
      "Mengetahui maratib tingkatan rujukan tafsir dan kaidah menyikapi ikhtilaf serta israiliyat",
      "Memahami konsep muhkam dan mutasyabih, penafian ta'arudh, kaidah qasam, dhamir, dan iltifat",
    ],
    targetMeetings: 13,
    topics: SEED_TAFSIR_USHUL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_mti_2_tafsir_ushul",
    category: "MTI",
    className: "MTI - Angkatan 2",
    classId: "MTI-2",
    subject: "Tafsir 02 / Ushul Fi Tafsir",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Ushul Fi Tafsir (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran ushul tafsir adalah cabang ilmu Ulumul Qur'an yang mempelajari kaidah-kaidah metodologis untuk memahami makna Al-Qur'an, tata cara penafsiran yang benar, maratib rujukan, konsep muhkam-mutasyabih, serta kaidah kebahasaan Al-Qur'an.",
    learningObjectives: [
      "Memahami definisi Al-Qur'an, sifat-sifat keagungannya, dan sejarah tiga fase kodifikasi mushaf",
      "Memahami kaidah asbabun nuzul (umumul lafzhi laa bi khushushis sabab) serta perbedaan Makkiyah dan Madaniyah",
      "Mengetahui maratib tingkatan rujukan tafsir dan kaidah menyikapi ikhtilaf serta israiliyat",
      "Memahami konsep muhkam dan mutasyabih, penafian ta'arudh, kaidah qasam, dhamir, dan iltifat",
    ],
    targetMeetings: 13,
    topics: SEED_TAFSIR_USHUL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_1_tafsir_ushul",
    category: "SMA",
    className: "SMA Kelas 1",
    classId: "SMA-1",
    subject: "Tafsir 02 / Ushul Fi Tafsir",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Ushul Fi Tafsir (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran ushul tafsir adalah cabang ilmu Ulumul Qur'an yang mempelajari kaidah-kaidah metodologis untuk memahami makna Al-Qur'an, tata cara penafsiran yang benar, maratib rujukan, konsep muhkam-mutasyabih, serta kaidah kebahasaan Al-Qur'an.",
    learningObjectives: [
      "Memahami definisi Al-Qur'an, sifat-sifat keagungannya, dan sejarah tiga fase kodifikasi mushaf",
      "Memahami kaidah asbabun nuzul (umumul lafzhi laa bi khushushis sabab) serta perbedaan Makkiyah dan Madaniyah",
      "Mengetahui maratib tingkatan rujukan tafsir dan kaidah menyikapi ikhtilaf serta israiliyat",
      "Memahami konsep muhkam dan mutasyabih, penafian ta'arudh, kaidah qasam, dhamir, dan iltifat",
    ],
    targetMeetings: 13,
    topics: SEED_TAFSIR_USHUL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: "syllabus_sma_2_tafsir_ushul",
    category: "SMA",
    className: "SMA Kelas 2",
    classId: "SMA-2",
    subject: "Tafsir 02 / Ushul Fi Tafsir",
    semester: 2,
    academicYear: "2025/2026",
    kitabRujukan: "Ushul Fi Tafsir (Syaikh Muhammad bin Shalih Al-Utsaimin)",
    description:
      "Pelajaran ushul tafsir adalah cabang ilmu Ulumul Qur'an yang mempelajari kaidah-kaidah metodologis untuk memahami makna Al-Qur'an, tata cara penafsiran yang benar, maratib rujukan, konsep muhkam-mutasyabih, serta kaidah kebahasaan Al-Qur'an.",
    learningObjectives: [
      "Memahami definisi Al-Qur'an, sifat-sifat keagungannya, dan sejarah tiga fase kodifikasi mushaf",
      "Memahami kaidah asbabun nuzul (umumul lafzhi laa bi khushushis sabab) serta perbedaan Makkiyah dan Madaniyah",
      "Mengetahui maratib tingkatan rujukan tafsir dan kaidah menyikapi ikhtilaf serta israiliyat",
      "Memahami konsep muhkam dan mutasyabih, penafian ta'arudh, kaidah qasam, dhamir, dan iltifat",
    ],
    targetMeetings: 13,
    topics: SEED_TAFSIR_USHUL_TOPICS,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  ...EXTRA_MUQORROR_SYLLABI,
];

export interface SyllabusProgressResult {
  coveredMeetingNos: Set<number>;
  coveredCount: number;
  totalMeetings: number;
  progressPercentage: number;
  status: "belum_mulai" | "on_track" | "perlu_percepatan" | "tuntas";
  statusLabel: string;
  nextMeeting?: SyllabusTopic;
  coveredMeetingsDetail: {
    topic: SyllabusTopic;
    journal?: DailyProgress;
  }[];
}

/**
 * Menghitung progres ketuntasan silabus berdasarkan catatan jurnal KBM (daily_progress)
 */
export function calculateSyllabusProgress(
  syllabus: Syllabus,
  journals: DailyProgress[]
): SyllabusProgressResult {
  const coveredMeetingNos = new Set<number>();
  const meetingToJournalMap = new Map<number, DailyProgress>();

  const canonSyllabusClass = normalizeClassName(syllabus.className);
  const syllSubClean = (syllabus.subject || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  // Filter journals for this class & subject
  const relevantJournals = journals.filter((j) => {
    const jClass = normalizeClassName(j.className || "");
    if (jClass !== canonSyllabusClass && !jClass.includes(canonSyllabusClass) && !canonSyllabusClass.includes(jClass)) {
      return false;
    }
    // If journal has explicit syllabusId, strictly check it against syllabus.id
    if (j.syllabusId) {
      return j.syllabusId === syllabus.id;
    }
    const jSubClean = (j.subject || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (jSubClean === syllSubClean) return true;
    if (syllSubClean.includes(jSubClean) || jSubClean.includes(syllSubClean)) return true;
    // Check main keywords (e.g. nahwu, ushul fiqh, aqidah, adab, tadzim, ushul tsalatsah, qawaid arba, kitab tauhid, kasyfu syubhat, wasithiyah, arbain, musthalah, tafsir, mufashal)
    const keywords = [
      "nahwu",
      "khulashah",
      "fiqh",
      "aqidah",
      "hadits",
      "tafsir",
      "sharaf",
      "shorof",
      "adab",
      "tadzim",
      "akhlaq",
      "ilmi",
      "ushul",
      "tsalatsah",
      "qawaid",
      "arba",
      "tauhid",
      "kasyfu",
      "syubhat",
      "wasithiyah",
      "waasithiyah",
      "arbain",
      "arba'in",
      "nawawi",
      "nawawiyah",
      "musthalah",
      "mushthalah",
      "mufashal",
      "mufashsal",
      "fatihah",
    ];
    for (const kw of keywords) {
      if (syllSubClean.includes(kw) && jSubClean.includes(kw)) return true;
    }
    return false;
  });

  // Check which meetings are covered
  syllabus.topics.forEach((topic) => {
    // 1. Direct match by syllabusId or meetingNo in journal
    const explicitMatch = relevantJournals.find(
      (j) => (j.syllabusId === syllabus.id || !j.syllabusId) && j.meetingNo === topic.meetingNo
    );

    if (explicitMatch) {
      coveredMeetingNos.add(topic.meetingNo);
      meetingToJournalMap.set(topic.meetingNo, explicitMatch);
      return;
    }

    // 2. Text heuristics match: "Pertemuan 1", "P-1", or matching title
    const topicTitleClean = topic.title.toLowerCase();
    const meetingTagRegex = new RegExp(`pertemuan\\s*0?${topic.meetingNo}\\b|p-?0?${topic.meetingNo}\\b`, "i");

    const textMatch = relevantJournals.find((j) => {
      const topicText = `${j.topic || ""} ${j.chapter || ""} ${j.notes || ""}`.toLowerCase();
      if (meetingTagRegex.test(topicText)) return true;
      if (topicTitleClean.length > 5 && topicText.includes(topicTitleClean)) return true;
      return false;
    });

    if (textMatch) {
      coveredMeetingNos.add(topic.meetingNo);
      meetingToJournalMap.set(topic.meetingNo, textMatch);
    }
  });

  // Fallback: If journals count > 0 but not explicitly tagged, consider sequential progression
  if (coveredMeetingNos.size === 0 && relevantJournals.length > 0) {
    const count = Math.min(relevantJournals.length, syllabus.topics.length);
    for (let i = 1; i <= count; i++) {
      coveredMeetingNos.add(i);
      meetingToJournalMap.set(i, relevantJournals[i - 1]);
    }
  }

  const coveredCount = coveredMeetingNos.size;
  const totalMeetings = Math.max(syllabus.targetMeetings || syllabus.topics.length, 1);
  const progressPercentage = Math.min(100, Math.round((coveredCount / totalMeetings) * 100));

  let status: "belum_mulai" | "on_track" | "perlu_percepatan" | "tuntas" = "belum_mulai";
  let statusLabel = "Belum Dimulai";

  if (coveredCount === 0) {
    status = "belum_mulai";
    statusLabel = "Belum Dimulai";
  } else if (progressPercentage >= 100 || coveredCount >= syllabus.topics.length) {
    status = "tuntas";
    statusLabel = "Tuntas (100%)";
  } else if (progressPercentage >= 40) {
    status = "on_track";
    statusLabel = "On Track";
  } else {
    status = "perlu_percepatan";
    statusLabel = "Perlu Percepatan";
  }

  const nextMeeting = syllabus.topics.find((t) => !coveredMeetingNos.has(t.meetingNo));

  const coveredMeetingsDetail = syllabus.topics.map((t) => ({
    topic: t,
    journal: meetingToJournalMap.get(t.meetingNo),
  }));

  return {
    coveredMeetingNos,
    coveredCount,
    totalMeetings,
    progressPercentage,
    status,
    statusLabel,
    nextMeeting,
    coveredMeetingsDetail,
  };
}

/**
 * Precision Matcher untuk mencocokkan mata pelajaran & kelas dengan Silabus yang tepat
 */
export function findMatchingSyllabus(
  syllabi: Syllabus[],
  className?: string,
  classId?: string,
  subject?: string
): Syllabus | null {
  if (!className || !subject) return null;
  const normClass = normalizeClassName(className);
  const formSub = subject.toLowerCase().trim();

  // 1. Filter silabus milik kelas ini
  const classSyllabi = syllabi.filter((s) => {
    const sNorm = normalizeClassName(s.className || "");
    return sNorm === normClass || (classId && s.classId === classId);
  });

  if (classSyllabi.length === 0) return null;

  // 2. Rule 1: Exact match teks mata pelajaran
  const exact = classSyllabi.find((s) => s.subject.toLowerCase().trim() === formSub);
  if (exact) return exact;

  // 3. Rule 2: Precision matching untuk kode & judul kurikulum spesifik
  // A. Aqidah 01-05
  if (
    formSub.includes("aqidah 01") ||
    formSub.includes("tsalatsah") ||
    (formSub.includes("ushul") && !formSub.includes("tafsir") && !formSub.includes("fiqh"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("ushul_tsalatsah") || s.subject.toLowerCase().includes("tsalatsah")
    );
    if (found) return found;
  }

  if (
    formSub.includes("aqidah 02") ||
    (formSub.includes("qawaid") && formSub.includes("arba"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("qawaid_arba") || s.subject.toLowerCase().includes("qawaid")
    );
    if (found) return found;
  }

  if (
    formSub.includes("aqidah 03") ||
    (formSub.includes("kitab") && formSub.includes("tauhid")) ||
    (formSub.includes("tauhid") && !formSub.includes("tahfidz"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("kitabut_tauhid") || s.subject.toLowerCase().includes("tauhid")
    );
    if (found) return found;
  }

  if (
    formSub.includes("aqidah 04") ||
    formSub.includes("kasyfu") ||
    formSub.includes("syubhat")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("kasyfu_syubhat") || s.subject.toLowerCase().includes("kasyfu")
    );
    if (found) return found;
  }

  if (
    formSub.includes("aqidah 05") ||
    formSub.includes("wasithiyah") ||
    formSub.includes("waasithiyah")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("wasithiyah") || s.subject.toLowerCase().includes("wasithiyah")
    );
    if (found) return found;
  }

  // B. Hadits 01 & 02
  if (
    formSub.includes("hadits 01") ||
    formSub.includes("arbain") ||
    formSub.includes("arba'in") ||
    formSub.includes("nawawi")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("hadits_arbain") || s.subject.toLowerCase().includes("arbain")
    );
    if (found) return found;
  }

  if (
    formSub.includes("hadits 02") ||
    formSub.includes("musthalah") ||
    formSub.includes("mushthalah")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("hadits_musthalah") || s.subject.toLowerCase().includes("musthalah")
    );
    if (found) return found;
  }

  // C. Tafsir 01 & 02
  if (
    formSub.includes("tafsir 01") ||
    formSub.includes("mufashal") ||
    formSub.includes("mufashsal") ||
    formSub.includes("fatihah")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("tafsir_mufashal") || s.subject.toLowerCase().includes("mufashal")
    );
    if (found) return found;
  }

  if (
    formSub.includes("tafsir 02") ||
    formSub.includes("ushul fi tafsir") ||
    (formSub.includes("ushul") && formSub.includes("tafsir"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("tafsir_ushul") || s.subject.toLowerCase().includes("ushul fi tafsir")
    );
    if (found) return found;
  }

  // D. Adab / Ta'dzimul Ilmi
  if (
    formSub.includes("tadzim") ||
    formSub.includes("ta'dzim") ||
    (formSub.includes("adab") && !formSub.includes("akhlaq"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("adab_tadzimul_ilmi") || s.subject.toLowerCase().includes("tadzim")
    );
    if (found) return found;
  }

  // E. Nahwu
  if (
    formSub.includes("khulashah") ||
    (formSub.includes("pengantar nahwu") && !formSub.includes("dasar"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("nahwu_khulashah") || s.subject.toLowerCase().includes("khulashah")
    );
    if (found) return found;
  }

  if (
    formSub.includes("jurumiyy") ||
    formSub.includes("ajurumiyy") ||
    formSub.includes("nahwu dasar") ||
    formSub.includes("pengantar nahwu - nahwu dasar") ||
    (formSub.includes("nahwu") && !formSub.includes("khulashah"))
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("nahwu_ajurumiyyah") || s.subject.toLowerCase().includes("jurumiyy")
    );
    if (found) return found;
  }

  // F. Fiqh / Manhajus Salikin, Sharaf, Sirah, Dakwah, Ushul Fiqh, Qawaid Fiqhiyah
  if (
    formSub.includes("sharaf") ||
    formSub.includes("shorf") ||
    formSub.includes("tashrif")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("sharaf") || s.subject.toLowerCase().includes("sharaf")
    );
    if (found) return found;
  }

  if (
    formSub.includes("sirah") ||
    formSub.includes("munirah") ||
    formSub.includes("nur al-yaqin")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("sirah") || s.subject.toLowerCase().includes("sirah")
    );
    if (found) return found;
  }

  if (formSub.includes("dakwah") || formSub.includes("dawah")) {
    const found = classSyllabi.find(
      (s) => s.id.includes("fiqh_dakwah") || s.subject.toLowerCase().includes("dakwah")
    );
    if (found) return found;
  }

  if (
    formSub.includes("ushul fiqh") ||
    formSub.includes("ilmil ushul") ||
    formSub.includes("lathifah")
  ) {
    const found = classSyllabi.find(
      (s) => s.id.includes("ushul_fiqh") || s.subject.toLowerCase().includes("ushul fiqh")
    );
    if (found) return found;
  }

  if (
    (formSub.includes("qawaid") && formSub.includes("fiq")) ||
    formSub.includes("mandhumah") ||
    formSub.includes("mandzumah")
  ) {
    const found = classSyllabi.find(
      (s) =>
        s.id.includes("qawaid_fiqhiyyah") ||
        s.subject.toLowerCase().includes("qawaid al-fiqhiyah")
    );
    if (found) return found;
  }

  if (formSub.includes("fiqh 02") || formSub.includes("fiqh 2")) {
    const found = classSyllabi.find(
      (s) =>
        s.id.includes("fiqh_02") ||
        s.id.includes("manhajus_salikin_2") ||
        s.subject.toLowerCase().includes("fiqh 02") ||
        s.id.includes("manhajus_salikin")
    );
    if (found) return found;
  }

  if (formSub.includes("fiqh 03") || formSub.includes("fiqh 3")) {
    const found = classSyllabi.find(
      (s) =>
        s.id.includes("fiqh_03") ||
        s.id.includes("manhajus_salikin_3") ||
        s.subject.toLowerCase().includes("fiqh 03") ||
        s.id.includes("manhajus_salikin")
    );
    if (found) return found;
  }

  if (formSub.includes("fiqh 04") || formSub.includes("fiqh 4")) {
    const found = classSyllabi.find(
      (s) =>
        s.id.includes("fiqh_04") ||
        s.id.includes("manhajus_salikin_4") ||
        s.subject.toLowerCase().includes("fiqh 04") ||
        s.id.includes("manhajus_salikin")
    );
    if (found) return found;
  }

  if (
    formSub.includes("manhaj") ||
    formSub.includes("salikin") ||
    formSub.includes("fiqh 01") ||
    formSub.includes("fiqh 1")
  ) {
    const found = classSyllabi.find(
      (s) =>
        s.id.includes("fiqh_01") ||
        s.id.includes("manhajus_salikin_1") ||
        s.id.includes("manhajus_salikin") ||
        s.subject.toLowerCase().includes("manhaj") ||
        s.subject.toLowerCase().includes("salikin") ||
        s.subject.toLowerCase().includes("fiqh 01")
    );
    if (found) return found;
  }

  // Fallback untuk kategori umum (tanpa penomoran)
  if (formSub === "aqidah") {
    return classSyllabi.find((s) => s.id.includes("ushul_tsalatsah")) || null;
  }
  if (formSub === "tafsir") {
    return classSyllabi.find((s) => s.id.includes("tafsir_mufashal")) || null;
  }
  if (formSub === "hadits") {
    return classSyllabi.find((s) => s.id.includes("hadits_arbain")) || null;
  }
  if (
    formSub === "fiqh" ||
    (formSub.includes("fiqh") &&
      !formSub.includes("dakwah") &&
      !formSub.includes("khilaf") &&
      !formSub.includes("ushul"))
  ) {
    return (
      classSyllabi.find(
        (s) =>
          s.id.includes("manhajus_salikin") ||
          s.id.includes("fiqh_01") ||
          s.subject.toLowerCase().includes("manhaj") ||
          s.subject.toLowerCase().includes("fiqh")
      ) || null
    );
  }

  return null;
}

