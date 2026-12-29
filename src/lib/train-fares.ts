import {
  LRT_STATION_MAP,
  type LrtDayType,
  type LrtStationCode,
} from "./lrt-schedules";

export type TrainModeCode = "KRL" | "LRT" | "WHOOSH" | "KA_BANDARA";
export type LrtTariffPeriod = "PEAK" | "OFF_PEAK" | "HOLIDAY";

export interface TrainFareRouteItem {
  id: string;
  mode: TrainModeCode;
  routeName: string;
  serviceClass: string;
  minFare: number;
  maxFare: number;
  pricingType: "PROGRESSIVE" | "DYNAMIC" | "FIXED" | "PROMO";
  notes: string;
}

export interface TrainModeFareSummary {
  mode: TrainModeCode;
  name: string;
  schemeLabel: string;
  minFare: number;
  maxFare: number;
  paymentMethods: string[];
  updatedAt: string;
  highlights: string[];
}

export interface LrtFareEstimate {
  originCode: LrtStationCode;
  destinationCode: LrtStationCode;
  distanceKm: number;
  requiresTransit: boolean;
  peakFare: number;
  offPeakFare: number;
  appliedFare: number;
  tariffPeriod: LrtTariffPeriod;
  periodLabel: string;
  isCapped: boolean;
  note: string;
}

export interface IntermodalFareHint {
  stationCode: LrtStationCode;
  mode: TrainModeCode;
  title: string;
  fareSummary: string;
  detail: string;
}

/**
 * Perkiraan jarak kumulatif (km) setiap stasiun LRT Jabodebek dari Stasiun Cawang (CWG = 0 km).
 * Dikalibrasi terhadap acuan tarif resmi (mis. DKAL-CWG = 10 km -> Rp11.300; DKAL-HAL = 13 km -> Rp13.400).
 */
export const LRT_DISTANCE_FROM_CAWANG_KM: Record<LrtStationCode, number> = {
  // Titik Pusat Transit
  CWG: 0.0,
  // Jalur Bersama (arah Dukuh Atas BNI)
  CIL: 1.2,
  CKK: 2.5,
  PAN: 4.2,
  KUA: 6.3,
  RAS: 7.6,
  SET: 8.8,
  DKAL: 10.0,
  // Cabang Lin Bekasi
  HAL: 3.0,
  JBA: 8.5,
  CK1: 11.2,
  CK2: 13.0,
  BEK: 15.6,
  JTM: 18.0,
  // Cabang Lin Cibubur
  TMI: 4.5,
  KAM: 7.8,
  CRC: 10.6,
  HAR: 14.5,
};

export const LRT_FARE_RULES = {
  baseFareFirstKm: 5000,
  perAdditionalKm: 700,
  peakCap: 20000,
  offPeakCap: 10000,
  minCardBalance: 10000,
  morningPeakStartMin: 6 * 60, // 06:00
  morningPeakEndMin: 8 * 60 + 59, // 08:59
  eveningPeakStartMin: 16 * 60, // 16:00
  eveningPeakEndMin: 19 * 60 + 59, // 19:59
} as const;

export const KRL_FARE_RULES = {
  baseFareFirst25Km: 3000,
  baseDistanceKm: 25,
  perAdditional10Km: 1000,
  stepDistanceKm: 10,
  maxFare: 13000,
} as const;

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Menghitung perkiraan jarak rel LRT Jabodebek antara dua stasiun (dalam km).
 */
export function getLrtDistanceKm(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode
): number {
  if (originCode === destinationCode) return 0;

  const originBranch = LRT_STATION_MAP[originCode].branch;
  const destBranch = LRT_STATION_MAP[destinationCode].branch;
  const distA = LRT_DISTANCE_FROM_CAWANG_KM[originCode];
  const distB = LRT_DISTANCE_FROM_CAWANG_KM[destinationCode];

  if (originBranch === destBranch) {
    return Number(Math.abs(distA - distB).toFixed(1));
  }

  return Number((distA + distB).toFixed(1));
}

/**
 * Mengecek apakah jam keberangkatan pada hari biasa masuk kategori Jam Sibuk (Peak Hour).
 */
export function isLrtPeakTime(
  dayType: LrtDayType,
  departureTime?: string
): boolean {
  if (dayType === "HOLIDAY" || !departureTime) return false;
  const mins = toMinutes(departureTime);

  const isMorningPeak =
    mins >= LRT_FARE_RULES.morningPeakStartMin &&
    mins <= LRT_FARE_RULES.morningPeakEndMin;
  const isEveningPeak =
    mins >= LRT_FARE_RULES.eveningPeakStartMin &&
    mins <= LRT_FARE_RULES.eveningPeakEndMin;

  return isMorningPeak || isEveningPeak;
}

/**
 * Kalkulator estimasi tarif KRL Commuter Line Jabodetabek berdasarkan jarak tempuh (km).
 */
export function calculateKrlFare(distanceKm: number): number {
  if (distanceKm <= 0) return 0;
  if (distanceKm <= KRL_FARE_RULES.baseDistanceKm) {
    return KRL_FARE_RULES.baseFareFirst25Km;
  }

  const extraSteps = Math.ceil(
    (distanceKm - KRL_FARE_RULES.baseDistanceKm) /
      KRL_FARE_RULES.stepDistanceKm
  );
  const total =
    KRL_FARE_RULES.baseFareFirst25Km +
    extraSteps * KRL_FARE_RULES.perAdditional10Km;

  return Math.min(KRL_FARE_RULES.maxFare, total);
}

/**
 * Kalkulator estimasi tarif LRT Jabodebek otomatis berdasarkan stasiun asal, tujuan, tipe hari, dan jam berangkat.
 */
export function estimateLrtFare(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode,
  dayType: LrtDayType,
  departureTime?: string
): LrtFareEstimate {
  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      distanceKm: 0,
      requiresTransit: false,
      peakFare: 0,
      offPeakFare: 0,
      appliedFare: 0,
      tariffPeriod: dayType === "HOLIDAY" ? "HOLIDAY" : "OFF_PEAK",
      periodLabel: dayType === "HOLIDAY" ? "Hari Libur" : "Non-Sibuk",
      isCapped: false,
      note: "Pilih stasiun asal dan tujuan yang berbeda.",
    };
  }

  const originBranch = LRT_STATION_MAP[originCode].branch;
  const destBranch = LRT_STATION_MAP[destinationCode].branch;
  const requiresTransit =
    (originBranch === "BEKASI" && destBranch === "CIBUBUR") ||
    (originBranch === "CIBUBUR" && destBranch === "BEKASI");

  const distanceKm = getLrtDistanceKm(originCode, destinationCode);
  const additionalKm = Math.max(0, Math.ceil(distanceKm - 1));
  const rawFare =
    LRT_FARE_RULES.baseFareFirstKm +
    additionalKm * LRT_FARE_RULES.perAdditionalKm;

  const peakFare = Math.min(LRT_FARE_RULES.peakCap, rawFare);
  const offPeakFare = Math.min(LRT_FARE_RULES.offPeakCap, rawFare);

  let tariffPeriod: LrtTariffPeriod;
  let periodLabel: string;
  let appliedFare: number;
  let isCapped: boolean;

  if (dayType === "HOLIDAY") {
    tariffPeriod = "HOLIDAY";
    periodLabel = "Hari Libur / Akhir Pekan";
    appliedFare = offPeakFare;
    isCapped = rawFare > LRT_FARE_RULES.offPeakCap;
  } else if (isLrtPeakTime(dayType, departureTime)) {
    tariffPeriod = "PEAK";
    periodLabel = "Jam Sibuk";
    appliedFare = peakFare;
    isCapped = rawFare > LRT_FARE_RULES.peakCap;
  } else {
    tariffPeriod = "OFF_PEAK";
    periodLabel = "Non-Sibuk";
    appliedFare = offPeakFare;
    isCapped = rawFare > LRT_FARE_RULES.offPeakCap;
  }

  const transitText = requiresTransit
    ? "Transit di Stasiun Cawang tanpa tap out tetap dihitung 1 kali perjalanan menerus."
    : "Tarif dihitung langsung dari stasiun asal hingga stasiun tujuan.";

  return {
    originCode,
    destinationCode,
    distanceKm,
    requiresTransit,
    peakFare,
    offPeakFare,
    appliedFare,
    tariffPeriod,
    periodLabel,
    isCapped,
    note: `${transitText} Pastikan saldo KMT/KUE minimal ${formatRupiah(
      LRT_FARE_RULES.minCardBalance
    )}.`,
  };
}

/**
 * Informasi tarif integrasi antarmoda pada stasiun hub LRT Jabodebek.
 */
export const LRT_INTERMODAL_FARE_HINTS: readonly IntermodalFareHint[] = [
  {
    stationCode: "HAL",
    mode: "WHOOSH",
    title: "Integrasi Kereta Cepat Whoosh (Stasiun Halim)",
    fareSummary: "Rp125.000 – Rp600.000",
    detail:
      "Halim–Karawang mulai Rp125.000; Halim–Padalarang/Tegalluar Rp150.000–Rp350.000 (Ekonomi Premium dinamis), Rp450.000 (Business), Rp600.000 (First Class).",
  },
  {
    stationCode: "DKAL",
    mode: "KA_BANDARA",
    title: "Integrasi KA Bandara Soetta (via Stasiun BNI City)",
    fareSummary: "Rp70.000 – Rp85.000",
    detail:
      "Relasi BNI City – Bandara Soetta Rp70.000–Rp85.000 (Eksekutif); BNI City – Manggarai Rp10.000; relasi baru Depok Baru/Bogor promo Rp85.000 s.d. awal Jan 2027.",
  },
  {
    stationCode: "DKAL",
    mode: "KRL",
    title: "Integrasi KRL Commuter Line (via Stasiun Sudirman)",
    fareSummary: "Rp3.000 – Rp13.000",
    detail:
      "Tarif progresif Rp3.000 untuk 25 km pertama, ditambah Rp1.000 setiap 10 km berikutnya.",
  },
  {
    stationCode: "CKK",
    mode: "KRL",
    title: "Integrasi KRL Commuter Line (via Stasiun Cawang)",
    fareSummary: "Rp3.000 – Rp13.000",
    detail:
      "Terhubung langsung ke Lin Bogor/Nambo dengan skema tarif progresif KRL Jabodetabek.",
  },
];

export function getIntermodalFareHints(
  originCode: LrtStationCode,
  destinationCode: LrtStationCode
): IntermodalFareHint[] {
  const activeStations = new Set<LrtStationCode>([originCode, destinationCode]);
  return LRT_INTERMODAL_FARE_HINTS.filter((hint) =>
    activeStations.has(hint.stationCode)
  );
}

/**
 * Ringkasan skema tarif seluruh moda kereta Jabodetabek–Bandung (Desember 2026).
 */
export const TRAIN_MODE_FARE_SUMMARIES: readonly TrainModeFareSummary[] = [
  {
    mode: "KRL",
    name: "KRL Commuter Line Jabodetabek",
    schemeLabel: "Progresif per jarak tempuh",
    minFare: 3000,
    maxFare: 13000,
    paymentMethods: ["KMT", "e-Money / Flazz / TapCash / Brizzi", "GoTransit"],
    updatedAt: "Desember 2026",
    highlights: [
      "Rp3.000 untuk 25 km pertama",
      "+Rp1.000 setiap 10 km berikutnya (maks. Rp13.000 untuk 115–125 km)",
    ],
  },
  {
    mode: "LRT",
    name: "LRT Jabodebek",
    schemeLabel: "Progresif per km + batas Peak/Off-Peak",
    minFare: 5000,
    maxFare: 20000,
    paymentMethods: [
      "KMT",
      "KUE Bank (saldo min. Rp10.000)",
      "Access by KAI",
      "LinkAja",
    ],
    updatedAt: "Desember 2026",
    highlights: [
      "Rp5.000 (1 km pertama) + Rp700/km berikutnya",
      "Jam Sibuk Senin–Jumat (06.00–08.59 & 16.00–19.59): maks. Rp20.000",
      "Non-Sibuk, Akhir Pekan & Hari Libur Nasional: maks. Rp10.000",
    ],
  },
  {
    mode: "WHOOSH",
    name: "Kereta Cepat Whoosh (KCIC)",
    schemeLabel: "Tarif dinamis (dynamic pricing) & kelas kursi",
    minFare: 75000,
    maxFare: 600000,
    paymentMethods: [
      "Aplikasi Whoosh",
      "Access by KAI",
      "Traveloka / Tiket.com",
      "Loket & TVM Stasiun",
    ],
    updatedAt: "Desember 2026",
    highlights: [
      "Ekonomi Premium Halim–Bandung: Rp150.000–Rp250.000 (peak season s.d. Rp350.000)",
      "Business Class Rp450.000 • First Class Rp600.000",
      "Rute pendek mulai Rp75.000 (Padalarang–Tegalluar) & Rp125.000 (Halim–Karawang)",
    ],
  },
  {
    mode: "KA_BANDARA",
    name: "KA Bandara Soekarno-Hatta (Basoetta)",
    schemeLabel: "Tarif tetap per relasi stasiun",
    minFare: 10000,
    maxFare: 130000,
    paymentMethods: [
      "C-Access",
      "Access by KAI",
      "Web Reservasi KAI Bandara",
      "Vending Machine Stasiun",
    ],
    updatedAt: "Desember 2026",
    highlights: [
      "Manggarai / BNI City – Bandara Soetta: Rp70.000–Rp85.000 (Eksekutif)",
      "Rute baru Depok Baru / Bogor – Bandara Soetta: Promo Rp85.000 s.d. awal Jan 2027",
      "Tarif normal pasca-promo: Depok Baru Rp110.000 & Bogor Rp130.000",
    ],
  },
];

/**
 * Daftar lengkap rincian rute & tarif per moda untuk referensi tabel/pencarian.
 */
export const ALL_TRAIN_FARE_ROUTES: readonly TrainFareRouteItem[] = [
  // KRL Commuter Line
  {
    id: "krl-bekasi-thb",
    mode: "KRL",
    routeName: "Bekasi – Tanah Abang (23,5 km)",
    serviceClass: "Commuter Line",
    minFare: 3000,
    maxFare: 3000,
    pricingType: "PROGRESSIVE",
    notes: "Masuk batas jarak 25 km pertama.",
  },
  {
    id: "krl-bekasi-jakk",
    mode: "KRL",
    routeName: "Bekasi – Jakarta Kota (26,6 km)",
    serviceClass: "Commuter Line",
    minFare: 4000,
    maxFare: 4000,
    pricingType: "PROGRESSIVE",
    notes: "Jarak 25–35 km.",
  },
  {
    id: "krl-bogor-bekasi",
    mode: "KRL",
    routeName: "Bogor – Bekasi (62,4 km)",
    serviceClass: "Commuter Line",
    minFare: 7000,
    maxFare: 7000,
    pricingType: "PROGRESSIVE",
    notes: "Transit Manggarai tanpa tap out.",
  },
  {
    id: "krl-thb-rk",
    mode: "KRL",
    routeName: "Tanah Abang – Rangkasbitung (72,8 km)",
    serviceClass: "Commuter Line",
    minFare: 8000,
    maxFare: 8000,
    pricingType: "PROGRESSIVE",
    notes: "Rute jarak jauh Lin Rangkasbitung.",
  },

  // LRT Jabodebek
  {
    id: "lrt-dkal-cwg",
    mode: "LRT",
    routeName: "Dukuh Atas BNI – Cawang",
    serviceClass: "LRT Jabodebek",
    minFare: 10000,
    maxFare: 11300,
    pricingType: "PROGRESSIVE",
    notes: "Rp11.300 (Jam Sibuk) • Rp10.000 (Non-Sibuk & Hari Libur).",
  },
  {
    id: "lrt-dkal-hal",
    mode: "LRT",
    routeName: "Dukuh Atas BNI – Halim (Integrasi Whoosh)",
    serviceClass: "LRT Jabodebek",
    minFare: 10000,
    maxFare: 13400,
    pricingType: "PROGRESSIVE",
    notes: "Rp13.400 (Jam Sibuk) • Rp10.000 (Non-Sibuk & Hari Libur).",
  },
  {
    id: "lrt-dkal-ujung",
    mode: "LRT",
    routeName: "Dukuh Atas BNI – Bekasi Barat / Jati Mulya / Harjamukti",
    serviceClass: "LRT Jabodebek",
    minFare: 10000,
    maxFare: 20000,
    pricingType: "PROGRESSIVE",
    notes: "Maksimal Rp20.000 (Jam Sibuk) • Rp10.000 (Non-Sibuk & Hari Libur).",
  },

  // Kereta Cepat Whoosh
  {
    id: "whoosh-pdl-tgl",
    mode: "WHOOSH",
    routeName: "Padalarang – Tegalluar Summarecon",
    serviceClass: "Ekonomi Premium",
    minFare: 75000,
    maxFare: 75000,
    pricingType: "DYNAMIC",
    notes: "Rute pendek wilayah Bandung Raya.",
  },
  {
    id: "whoosh-hlm-krw",
    mode: "WHOOSH",
    routeName: "Halim – Karawang",
    serviceClass: "Ekonomi Premium",
    minFare: 125000,
    maxFare: 125000,
    pricingType: "DYNAMIC",
    notes: "Rute cepat Jakarta – Karawang.",
  },
  {
    id: "whoosh-krw-bdg",
    mode: "WHOOSH",
    routeName: "Karawang – Padalarang / Tegalluar",
    serviceClass: "Ekonomi Premium",
    minFare: 175000,
    maxFare: 175000,
    pricingType: "DYNAMIC",
    notes: "Rute Karawang – Bandung.",
  },
  {
    id: "whoosh-hlm-bdg-eco",
    mode: "WHOOSH",
    routeName: "Halim – Padalarang / Tegalluar",
    serviceClass: "Ekonomi Premium",
    minFare: 150000,
    maxFare: 350000,
    pricingType: "DYNAMIC",
    notes: "Hari reguler Rp150.000–Rp250.000; peak season libur akhir tahun hingga Rp350.000.",
  },
  {
    id: "whoosh-hlm-bdg-bus",
    mode: "WHOOSH",
    routeName: "Halim – Padalarang / Tegalluar",
    serviceClass: "Business Class",
    minFare: 450000,
    maxFare: 450000,
    pricingType: "FIXED",
    notes: "Kabin kelas bisnis.",
  },
  {
    id: "whoosh-hlm-bdg-first",
    mode: "WHOOSH",
    routeName: "Halim – Padalarang / Tegalluar",
    serviceClass: "First Class",
    minFare: 600000,
    maxFare: 600000,
    pricingType: "FIXED",
    notes: "Kabin kelas utama.",
  },

  // KA Bandara Soekarno-Hatta
  {
    id: "kab-mri-bnc",
    mode: "KA_BANDARA",
    routeName: "Manggarai – BNI City",
    serviceClass: "Relasi Dalam Kota",
    minFare: 10000,
    maxFare: 10000,
    pricingType: "FIXED",
    notes: "Perjalanan non-bandara antarstasiun kota.",
  },
  {
    id: "kab-bpr-bst",
    mode: "KA_BANDARA",
    routeName: "Batu Ceper – Bandara Soekarno-Hatta",
    serviceClass: "Eksekutif",
    minFare: 35000,
    maxFare: 35000,
    pricingType: "FIXED",
    notes: "Rawa Buaya – Bandara Soetta Rp40.000.",
  },
  {
    id: "kab-du-bst",
    mode: "KA_BANDARA",
    routeName: "Duri – Bandara Soekarno-Hatta",
    serviceClass: "Eksekutif",
    minFare: 70000,
    maxFare: 70000,
    pricingType: "FIXED",
    notes: "Tarif tetap menuju Bandara Soetta.",
  },
  {
    id: "kab-mri-bnc-bst",
    mode: "KA_BANDARA",
    routeName: "Manggarai / BNI City – Bandara Soekarno-Hatta",
    serviceClass: "Eksekutif",
    minFare: 70000,
    maxFare: 85000,
    pricingType: "FIXED",
    notes: "Kelas Premium (jika tersedia) Rp30.000.",
  },
  {
    id: "kab-dpb-bst",
    mode: "KA_BANDARA",
    routeName: "Depok Baru – Bandara Soekarno-Hatta (Baru Des 2026)",
    serviceClass: "Eksekutif",
    minFare: 85000,
    maxFare: 110000,
    pricingType: "PROMO",
    notes: "Promo Rp85.000 s.d. awal Jan 2027 (normal Rp110.000). Relasi ke kota Rp35.000.",
  },
  {
    id: "kab-boo-bst",
    mode: "KA_BANDARA",
    routeName: "Bogor – Bandara Soekarno-Hatta (Baru Des 2026)",
    serviceClass: "Eksekutif",
    minFare: 85000,
    maxFare: 130000,
    pricingType: "PROMO",
    notes: "Promo Rp85.000 s.d. awal Jan 2027 (normal Rp130.000). Relasi ke kota Rp45.000.",
  },
];