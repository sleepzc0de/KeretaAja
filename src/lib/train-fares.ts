import {
  LRT_STATIONS,
  LRT_STATION_MAP,
  type LrtDayType,
  type LrtStationCode,
} from "./lrt-schedules";

export type TrainModeCode =
  | "KRL"
  | "LRT"
  | "WHOOSH"
  | "KA_BANDARA"
  | "KRL_JOGJA";

export type LrtTariffPeriod = "PEAK" | "OFF_PEAK" | "HOLIDAY";

export interface TrainFareRouteItem {
  id: string;
  mode: TrainModeCode;
  routeName: string;
  serviceClass: string;
  minFare: number;
  maxFare: number;
  pricingType: "PROGRESSIVE" | "DYNAMIC" | "FIXED" | "PROMO" | "FLAT";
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

// ============================================================
// UTILITAS UMUM
// ============================================================

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

export function formatFareRange(minFare: number, maxFare: number): string {
  if (minFare === maxFare) return formatRupiah(minFare);
  return `${formatRupiah(minFare)} – ${formatRupiah(maxFare)}`;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function normalizeLookup(value: string): string {
  return value
    .toLowerCase()
    .replace(/^(stasiun|kcic|krl|lrt|ka)\s+/g, "")
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("-");
}

// ============================================================
// 1. LRT JABODEBEK
// ============================================================

export const LRT_DISTANCE_FROM_CAWANG_KM: Record<LrtStationCode, number> = {
  CWG: 0.0,
  // Jalur Bersama
  CIL: 1.2,
  CKK: 2.5,
  PAN: 4.2,
  KUA: 6.3,
  RAS: 7.6,
  SET: 8.8,
  DKAL: 10.0,
  // Cabang Bekasi
  HAL: 3.0,
  JBA: 8.5,
  CK1: 11.2,
  CK2: 13.0,
  BEK: 15.6,
  JTM: 18.0,
  // Cabang Cibubur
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
  morningPeakStartMin: 6 * 60,
  morningPeakEndMin: 8 * 60 + 59,
  eveningPeakStartMin: 16 * 60,
  eveningPeakEndMin: 19 * 60 + 59,
} as const;

const LRT_CODE_LOOKUP: Record<string, LrtStationCode> = {};
for (const st of LRT_STATIONS) {
  LRT_CODE_LOOKUP[normalizeLookup(st.code)] = st.code;
  LRT_CODE_LOOKUP[normalizeLookup(st.name)] = st.code;
}

export function resolveLrtStationCode(input: string): LrtStationCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in LRT_STATION_MAP) return upper as LrtStationCode;
  return LRT_CODE_LOOKUP[normalizeLookup(input)] ?? null;
}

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

export function estimateLrtFareByCode(
  origin: string,
  destination: string,
  dayType: LrtDayType,
  departureTime?: string
): LrtFareEstimate | null {
  const from = resolveLrtStationCode(origin);
  const to = resolveLrtStationCode(destination);
  if (!from || !to) return null;
  return estimateLrtFare(from, to, dayType, departureTime);
}

// ============================================================
// 2. KRL COMMUTER LINE JABODETABEK (DISTANCE GRAPH + DIJKSTRA)
// ============================================================

export type KrlLineGroup =
  | "BOGOR"
  | "CIKARANG"
  | "RANGKASBITUNG"
  | "TANGERANG"
  | "TANJUNG_PRIOK";

export type KrlStationCode =
  | "JAKK"
  | "JAY"
  | "MGB"
  | "SW"
  | "JU"
  | "GDD"
  | "CKI"
  | "MRI"
  | "TEB"
  | "CW"
  | "DRN"
  | "PSMB"
  | "PSM"
  | "TNT"
  | "LNA"
  | "UP"
  | "UI"
  | "POC"
  | "DPB"
  | "DP"
  | "CTA"
  | "BJD"
  | "CLT"
  | "BOO"
  | "CBN"
  | "NMO"
  | "CKR"
  | "TLM"
  | "CIT"
  | "TB"
  | "BKST"
  | "BKS"
  | "KRI"
  | "CUK"
  | "KLDB"
  | "BUA"
  | "KLD"
  | "JNG"
  | "MTR"
  | "SUD"
  | "BNC"
  | "KAT"
  | "THB"
  | "DU"
  | "AK"
  | "KPB"
  | "RJW"
  | "KMO"
  | "PSE"
  | "GST"
  | "KMT"
  | "POK"
  | "PLM"
  | "KBY"
  | "PDJ"
  | "JMU"
  | "SDM"
  | "RU"
  | "SRP"
  | "CSK"
  | "CC"
  | "PRP"
  | "CJT"
  | "DAR"
  | "TEJ"
  | "TGS"
  | "CKY"
  | "MJ"
  | "CTR"
  | "RK"
  | "GRG"
  | "PSG"
  | "TKO"
  | "BOI"
  | "RW"
  | "KDS"
  | "PI"
  | "BPR"
  | "TTI"
  | "TNG"
  | "AC"
  | "TPK";

export interface KrlStationMeta {
  code: KrlStationCode;
  name: string;
  line: KrlLineGroup;
  isHub?: boolean;
}

export const KRL_FARE_RULES = {
  baseFareFirst25Km: 3000,
  baseDistanceKm: 25,
  perAdditional10Km: 1000,
  stepDistanceKm: 10,
  maxFare: 13000,
} as const;

export const KRL_JABODETABEK_STATIONS: readonly KrlStationMeta[] = [
  // Lin Bogor & Nambo
  { code: "JAKK", name: "Jakarta Kota", line: "BOGOR", isHub: true },
  { code: "JAY", name: "Jayakarta", line: "BOGOR" },
  { code: "MGB", name: "Mangga Besar", line: "BOGOR" },
  { code: "SW", name: "Sawah Besar", line: "BOGOR" },
  { code: "JU", name: "Juanda", line: "BOGOR" },
  { code: "GDD", name: "Gondangdia", line: "BOGOR" },
  { code: "CKI", name: "Cikini", line: "BOGOR" },
  { code: "MRI", name: "Manggarai", line: "BOGOR", isHub: true },
  { code: "TEB", name: "Tebet", line: "BOGOR" },
  { code: "CW", name: "Cawang", line: "BOGOR" },
  { code: "DRN", name: "Duren Kalibata", line: "BOGOR" },
  { code: "PSMB", name: "Pasar Minggu Baru", line: "BOGOR" },
  { code: "PSM", name: "Pasar Minggu", line: "BOGOR" },
  { code: "TNT", name: "Tanjung Barat", line: "BOGOR" },
  { code: "LNA", name: "Lenteng Agung", line: "BOGOR" },
  { code: "UP", name: "Universitas Pancasila", line: "BOGOR" },
  { code: "UI", name: "Universitas Indonesia", line: "BOGOR" },
  { code: "POC", name: "Pondok Cina", line: "BOGOR" },
  { code: "DPB", name: "Depok Baru", line: "BOGOR" },
  { code: "DP", name: "Depok", line: "BOGOR" },
  { code: "CTA", name: "Citayam", line: "BOGOR", isHub: true },
  { code: "BJD", name: "Bojong Gede", line: "BOGOR" },
  { code: "CLT", name: "Cilebut", line: "BOGOR" },
  { code: "BOO", name: "Bogor", line: "BOGOR" },
  { code: "CBN", name: "Cibinong", line: "BOGOR" },
  { code: "NMO", name: "Nambo", line: "BOGOR" },

  // Lin Cikarang / Lingkar Kota
  { code: "CKR", name: "Cikarang", line: "CIKARANG" },
  { code: "TLM", name: "Metland Telagamurni", line: "CIKARANG" },
  { code: "CIT", name: "Cibitung", line: "CIKARANG" },
  { code: "TB", name: "Tambun", line: "CIKARANG" },
  { code: "BKST", name: "Bekasi Timur", line: "CIKARANG" },
  { code: "BKS", name: "Bekasi", line: "CIKARANG" },
  { code: "KRI", name: "Kranji", line: "CIKARANG" },
  { code: "CUK", name: "Cakung", line: "CIKARANG" },
  { code: "KLDB", name: "Klender Baru", line: "CIKARANG" },
  { code: "BUA", name: "Buaran", line: "CIKARANG" },
  { code: "KLD", name: "Klender", line: "CIKARANG" },
  { code: "JNG", name: "Jatinegara", line: "CIKARANG", isHub: true },
  { code: "MTR", name: "Matraman", line: "CIKARANG" },
  { code: "SUD", name: "Sudirman", line: "CIKARANG" },
  { code: "BNC", name: "BNI City", line: "CIKARANG" },
  { code: "KAT", name: "Karet", line: "CIKARANG" },
  { code: "THB", name: "Tanah Abang", line: "CIKARANG", isHub: true },
  { code: "DU", name: "Duri", line: "CIKARANG", isHub: true },
  { code: "AK", name: "Angke", line: "CIKARANG" },
  { code: "KPB", name: "Kampung Bandan", line: "CIKARANG", isHub: true },
  { code: "RJW", name: "Rajawali", line: "CIKARANG" },
  { code: "KMO", name: "Kemayoran", line: "CIKARANG" },
  { code: "PSE", name: "Pasar Senen", line: "CIKARANG" },
  { code: "GST", name: "Gang Sentiong", line: "CIKARANG" },
  { code: "KMT", name: "Kramat", line: "CIKARANG" },
  { code: "POK", name: "Pondok Jati", line: "CIKARANG" },

  // Lin Rangkasbitung
  { code: "PLM", name: "Palmerah", line: "RANGKASBITUNG" },
  { code: "KBY", name: "Kebayoran", line: "RANGKASBITUNG" },
  { code: "PDJ", name: "Pondok Ranji", line: "RANGKASBITUNG" },
  { code: "JMU", name: "Jurangmangu", line: "RANGKASBITUNG" },
  { code: "SDM", name: "Sudimara", line: "RANGKASBITUNG" },
  { code: "RU", name: "Rawa Buntu", line: "RANGKASBITUNG" },
  { code: "SRP", name: "Serpong", line: "RANGKASBITUNG" },
  { code: "CSK", name: "Cisauk", line: "RANGKASBITUNG" },
  { code: "CC", name: "Cicayur", line: "RANGKASBITUNG" },
  { code: "PRP", name: "Parung Panjang", line: "RANGKASBITUNG" },
  { code: "CJT", name: "Cilejit", line: "RANGKASBITUNG" },
  { code: "DAR", name: "Daru", line: "RANGKASBITUNG" },
  { code: "TEJ", name: "Tenjo", line: "RANGKASBITUNG" },
  { code: "TGS", name: "Tigaraksa", line: "RANGKASBITUNG" },
  { code: "CKY", name: "Cikoya", line: "RANGKASBITUNG" },
  { code: "MJ", name: "Maja", line: "RANGKASBITUNG" },
  { code: "CTR", name: "Citeras", line: "RANGKASBITUNG" },
  { code: "RK", name: "Rangkasbitung", line: "RANGKASBITUNG" },

  // Lin Tangerang
  { code: "GRG", name: "Grogol", line: "TANGERANG" },
  { code: "PSG", name: "Pesing", line: "TANGERANG" },
  { code: "TKO", name: "Taman Kota", line: "TANGERANG" },
  { code: "BOI", name: "Bojong Indah", line: "TANGERANG" },
  { code: "RW", name: "Rawa Buaya", line: "TANGERANG" },
  { code: "KDS", name: "Kalideres", line: "TANGERANG" },
  { code: "PI", name: "Poris", line: "TANGERANG" },
  { code: "BPR", name: "Batu Ceper", line: "TANGERANG" },
  { code: "TTI", name: "Tanah Tinggi", line: "TANGERANG" },
  { code: "TNG", name: "Tangerang", line: "TANGERANG" },

  // Lin Tanjung Priok
  { code: "AC", name: "Ancol", line: "TANJUNG_PRIOK" },
  { code: "TPK", name: "Tanjung Priok", line: "TANJUNG_PRIOK" },
];

export const KRL_JABODETABEK_STATION_MAP: Record<KrlStationCode, KrlStationMeta> =
  KRL_JABODETABEK_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<KrlStationCode, KrlStationMeta>
  );

const KRL_CODE_LOOKUP: Record<string, KrlStationCode> = {
  sudb: "BNC",
  sudirmanbaru: "BNC",
  bnisudirmanbaru: "BNC",
  bnicity: "BNC",
  cwg: "CW",
  tbn: "TB",
  bkt: "BKST",
  bt: "BKST",
  kldt: "KLDB",
  cbi: "CBN",
  bjg: "BJD",
  telagamurni: "TLM",
};

for (const st of KRL_JABODETABEK_STATIONS) {
  KRL_CODE_LOOKUP[normalizeLookup(st.code)] = st.code;
  KRL_CODE_LOOKUP[normalizeLookup(st.name)] = st.code;
}

export function resolveKrlStationCode(input: string): KrlStationCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in KRL_JABODETABEK_STATION_MAP) return upper as KrlStationCode;
  return KRL_CODE_LOOKUP[normalizeLookup(input)] ?? null;
}

const KRL_JABODETABEK_EDGES: readonly (readonly [
  KrlStationCode,
  KrlStationCode,
  number,
])[] = [
  // Lin Bogor
  ["JAKK", "JAY", 0.9],
  ["JAY", "MGB", 0.8],
  ["MGB", "SW", 1.1],
  ["SW", "JU", 1.1],
  ["JU", "GDD", 2.1],
  ["GDD", "CKI", 1.7],
  ["CKI", "MRI", 1.5],
  ["MRI", "TEB", 2.6],
  ["TEB", "CW", 1.4],
  ["CW", "DRN", 1.5],
  ["DRN", "PSMB", 1.5],
  ["PSMB", "PSM", 1.7],
  ["PSM", "TNT", 3.0],
  ["TNT", "LNA", 2.5],
  ["LNA", "UP", 1.0],
  ["UP", "UI", 2.3],
  ["UI", "POC", 1.1],
  ["POC", "DPB", 2.6],
  ["DPB", "DP", 1.7],
  ["DP", "CTA", 5.1],
  ["CTA", "BJD", 5.2],
  ["BJD", "CLT", 4.3],
  ["CLT", "BOO", 7.5],
  // Cabang Nambo
  ["CTA", "CBN", 7.1],
  ["CBN", "NMO", 6.5],

  // Lin Cikarang
  ["CKR", "TLM", 3.9],
  ["TLM", "CIT", 2.7],
  ["CIT", "TB", 3.4],
  ["TB", "BKST", 3.4],
  ["BKST", "BKS", 3.3],
  ["BKS", "KRI", 2.6],
  ["KRI", "CUK", 3.1],
  ["CUK", "KLDB", 1.4],
  ["KLDB", "BUA", 1.3],
  ["BUA", "KLD", 3.1],
  ["KLD", "JNG", 3.2],
  ["JNG", "MTR", 1.3],
  ["MTR", "MRI", 1.4],
  ["MRI", "SUD", 3.3],
  ["SUD", "BNC", 0.3],
  ["BNC", "KAT", 0.5],
  ["KAT", "THB", 2.0],
  ["THB", "DU", 3.6],
  ["DU", "AK", 1.2],
  ["AK", "KPB", 2.4],
  ["KPB", "RJW", 1.4],
  ["RJW", "KMO", 1.9],
  ["KMO", "PSE", 1.4],
  ["PSE", "GST", 1.6],
  ["GST", "KMT", 1.0],
  ["KMT", "POK", 1.8],
  ["POK", "JNG", 1.2],

  // Lin Tanjung Priok
  ["JAKK", "KPB", 1.4],
  ["KPB", "AC", 2.2],
  ["AC", "TPK", 4.3],

  // Lin Tangerang
  ["DU", "GRG", 1.8],
  ["GRG", "PSG", 2.1],
  ["PSG", "TKO", 1.4],
  ["TKO", "BOI", 2.4],
  ["BOI", "RW", 1.2],
  ["RW", "KDS", 2.5],
  ["KDS", "PI", 2.5],
  ["PI", "BPR", 1.6],
  ["BPR", "TTI", 1.6],
  ["TTI", "TNG", 2.1],

  // Lin Rangkasbitung
  ["THB", "PLM", 3.2],
  ["PLM", "KBY", 3.8],
  ["KBY", "PDJ", 3.6],
  ["PDJ", "JMU", 2.1],
  ["JMU", "SDM", 1.9],
  ["SDM", "RU", 4.6],
  ["RU", "SRP", 2.4],
  ["SRP", "CSK", 1.8],
  ["CSK", "CC", 2.4],
  ["CC", "PRP", 5.7],
  ["PRP", "CJT", 7.0],
  ["CJT", "DAR", 2.7],
  ["DAR", "TEJ", 3.1],
  ["TEJ", "TGS", 3.0],
  ["TGS", "CKY", 2.7],
  ["CKY", "MJ", 2.0],
  ["MJ", "CTR", 9.8],
  ["CTR", "RK", 11.0],
];

const KRL_ADJACENCY: Map<
  KrlStationCode,
  Array<{ to: KrlStationCode; weight: number }>
> = new Map();

for (const [a, b, weight] of KRL_JABODETABEK_EDGES) {
  if (!KRL_ADJACENCY.has(a)) KRL_ADJACENCY.set(a, []);
  if (!KRL_ADJACENCY.has(b)) KRL_ADJACENCY.set(b, []);
  KRL_ADJACENCY.get(a)!.push({ to: b, weight });
  KRL_ADJACENCY.get(b)!.push({ to: a, weight });
}

export interface KrlStationFareEstimate {
  originCode: KrlStationCode;
  destinationCode: KrlStationCode;
  distanceKm: number;
  fare: number;
  extraSteps: number;
  stopCount: number;
  transitHints: string[];
  note: string;
}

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

export function estimateKrlJabodetabekFare(
  originCode: KrlStationCode,
  destinationCode: KrlStationCode
): KrlStationFareEstimate {
  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      distanceKm: 0,
      fare: 0,
      extraSteps: 0,
      stopCount: 0,
      transitHints: [],
      note: "Pilih stasiun asal dan tujuan yang berbeda.",
    };
  }

  const dist = new Map<KrlStationCode, number>();
  const prev = new Map<KrlStationCode, KrlStationCode>();
  const visited = new Set<KrlStationCode>();

  for (const st of KRL_JABODETABEK_STATIONS) {
    dist.set(st.code, Infinity);
  }
  dist.set(originCode, 0);

  while (visited.size < KRL_JABODETABEK_STATIONS.length) {
    let current: KrlStationCode | null = null;
    let bestDist = Infinity;

    for (const [node, d] of dist.entries()) {
      if (!visited.has(node) && d < bestDist) {
        bestDist = d;
        current = node;
      }
    }

    if (current === null || current === destinationCode) break;
    visited.add(current);

    for (const edge of KRL_ADJACENCY.get(current) ?? []) {
      if (visited.has(edge.to)) continue;
      const alt = bestDist + edge.weight;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, current);
      }
    }
  }

  const rawDistance = dist.get(destinationCode) ?? 0;
  const distanceKm = Number(rawDistance.toFixed(1));

  const path: KrlStationCode[] = [];
  let cursor: KrlStationCode | undefined = destinationCode;
  while (cursor) {
    path.unshift(cursor);
    if (cursor === originCode) break;
    cursor = prev.get(cursor);
  }

  const originLine = KRL_JABODETABEK_STATION_MAP[originCode].line;
  const destLine = KRL_JABODETABEK_STATION_MAP[destinationCode].line;
  const transitHints: string[] = [];

  if (originLine !== destLine) {
    const intermediateHubs = path
      .slice(1, -1)
      .filter((code) => KRL_JABODETABEK_STATION_MAP[code].isHub)
      .map((code) => KRL_JABODETABEK_STATION_MAP[code].name);
    if (intermediateHubs.length > 0) {
      transitHints.push(
        `Perkiraan stasiun transit: ${intermediateHubs.join(" / ")} (tanpa tap out).`
      );
    }
  }

  const fare = calculateKrlFare(distanceKm);
  const extraSteps =
    distanceKm > KRL_FARE_RULES.baseDistanceKm
      ? Math.ceil(
          (distanceKm - KRL_FARE_RULES.baseDistanceKm) /
            KRL_FARE_RULES.stepDistanceKm
        )
      : 0;

  return {
    originCode,
    destinationCode,
    distanceKm,
    fare,
    extraSteps,
    stopCount: Math.max(1, path.length - 1),
    transitHints,
    note: "Jarak rel merupakan pendekatan otomatis. Pastikan saldo KMT/KUE mencukupi sebelum tap in.",
  };
}

/**
 * Menerima kode stasiun (mis. "TB", "MRI", "SUDB") maupun nama stasiun (mis. "Tambun", "Manggarai").
 */
export function estimateKrlJabodetabekFareByInput(
  origin: string,
  destination: string
): KrlStationFareEstimate | null {
  const from = resolveKrlStationCode(origin);
  const to = resolveKrlStationCode(destination);
  if (!from || !to) return null;
  return estimateKrlJabodetabekFare(from, to);
}

// ============================================================
// 3. KA BANDARA SOEKARNO-HATTA (COMMUTER LINE BASOETTA)
// ============================================================

export type KaBandaraStationCode =
  | "BOO"
  | "DPB"
  | "MRI"
  | "BNC"
  | "DU"
  | "RW"
  | "BPR"
  | "BST";

export type KaBandaraServiceClass = "EKSEKUTIF" | "PREMIUM";

export interface KaBandaraStationMeta {
  code: KaBandaraStationCode;
  name: string;
  alias?: string;
}

export const KA_BANDARA_STATIONS: readonly KaBandaraStationMeta[] = [
  { code: "BOO", name: "Bogor", alias: "Rute baru Des 2026" },
  { code: "DPB", name: "Depok Baru", alias: "Rute baru Des 2026" },
  { code: "MRI", name: "Manggarai", alias: "Hub KRL" },
  { code: "BNC", name: "BNI City", alias: "Sudirman Baru • Integrasi LRT/MRT" },
  { code: "DU", name: "Duri", alias: "Hub Lin Tangerang" },
  { code: "RW", name: "Rawa Buaya" },
  { code: "BPR", name: "Batu Ceper", alias: "Tangerang" },
  {
    code: "BST",
    name: "Bandara Soekarno-Hatta",
    alias: "Terminal 1/2/3 via Skytrain",
  },
];

export const KA_BANDARA_STATION_MAP: Record<
  KaBandaraStationCode,
  KaBandaraStationMeta
> = KA_BANDARA_STATIONS.reduce(
  (acc, st) => {
    acc[st.code] = st;
    return acc;
  },
  {} as Record<KaBandaraStationCode, KaBandaraStationMeta>
);

const KA_BANDARA_CODE_LOOKUP: Record<string, KaBandaraStationCode> = {
  sudb: "BNC",
  sudirmanbaru: "BNC",
  bnisudirmanbaru: "BNC",
  bnicity: "BNC",
  bandara: "BST",
  soetta: "BST",
  bandarasoetta: "BST",
  soekarnohatta: "BST",
  shia: "BST",
  cgk: "BST",
  batuceper: "BPR",
};

for (const st of KA_BANDARA_STATIONS) {
  KA_BANDARA_CODE_LOOKUP[normalizeLookup(st.code)] = st.code;
  KA_BANDARA_CODE_LOOKUP[normalizeLookup(st.name)] = st.code;
}

export function resolveKaBandaraStationCode(
  input: string
): KaBandaraStationCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in KA_BANDARA_STATION_MAP) return upper as KaBandaraStationCode;
  return KA_BANDARA_CODE_LOOKUP[normalizeLookup(input)] ?? null;
}

export interface KaBandaraFareEstimate {
  originCode: KaBandaraStationCode;
  destinationCode: KaBandaraStationCode;
  serviceClass: KaBandaraServiceClass;
  hasOfficialReference: boolean;
  minFare: number | null;
  maxFare: number | null;
  isPromoApplied: boolean;
  promoAvailable: boolean;
  normalMinFare: number | null;
  normalMaxFare: number | null;
  note: string;
}

export function estimateKaBandaraFare(
  originCode: KaBandaraStationCode,
  destinationCode: KaBandaraStationCode,
  serviceClass: KaBandaraServiceClass = "EKSEKUTIF",
  usePromo: boolean = true
): KaBandaraFareEstimate {
  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      serviceClass,
      hasOfficialReference: false,
      minFare: null,
      maxFare: null,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: null,
      normalMaxFare: null,
      note: "Pilih stasiun asal dan tujuan yang berbeda.",
    };
  }

  const key = pairKey(originCode, destinationCode);

  if (key === "BOO-BST") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: usePromo ? 85000 : 130000,
      maxFare: usePromo ? 85000 : 130000,
      isPromoApplied: usePromo,
      promoAvailable: true,
      normalMinFare: 130000,
      normalMaxFare: 130000,
      note: usePromo
        ? "Tarif promo kuota terbatas berlaku hingga awal Januari 2027. Tarif normal Rp130.000."
        : "Tarif normal setelah periode promo berakhir (Januari 2027).",
    };
  }

  if (key === "BST-DPB") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: usePromo ? 85000 : 110000,
      maxFare: usePromo ? 85000 : 110000,
      isPromoApplied: usePromo,
      promoAvailable: true,
      normalMinFare: 110000,
      normalMaxFare: 110000,
      note: usePromo
        ? "Tarif promo kuota terbatas berlaku hingga awal Januari 2027. Tarif normal Rp110.000."
        : "Tarif normal setelah periode promo berakhir (Januari 2027).",
    };
  }

  if (key === "BST-MRI" || key === "BNC-BST") {
    if (serviceClass === "PREMIUM") {
      return {
        originCode,
        destinationCode,
        serviceClass,
        hasOfficialReference: true,
        minFare: 30000,
        maxFare: 30000,
        isPromoApplied: false,
        promoAvailable: false,
        normalMinFare: 30000,
        normalMaxFare: 30000,
        note: "Kelas Premium hanya tersedia pada jadwal tertentu. Cek ketersediaan kursi di C-Access / Access by KAI.",
      };
    }
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 70000,
      maxFare: 85000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 70000,
      normalMaxFare: 85000,
      note: "Rentang tarif Eksekutif menuju/dari Bandara Soetta (Rp70.000–Rp85.000). Jika tersedia kelas Premium: Rp30.000.",
    };
  }

  if (key === "BST-DU") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 70000,
      maxFare: 70000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 70000,
      normalMaxFare: 70000,
      note: "Tarif tetap Eksekutif relasi Duri – Bandara Soekarno-Hatta.",
    };
  }

  if (key === "BST-RW") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 40000,
      maxFare: 40000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 40000,
      normalMaxFare: 40000,
      note: "Tarif tetap relasi Rawa Buaya – Bandara Soekarno-Hatta.",
    };
  }

  if (key === "BPR-BST") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 35000,
      maxFare: 35000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 35000,
      normalMaxFare: 35000,
      note: "Tarif tetap relasi Batu Ceper – Bandara Soekarno-Hatta.",
    };
  }

  if (key === "BNC-MRI") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 10000,
      maxFare: 10000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 10000,
      normalMaxFare: 10000,
      note: "Tarif tetap antarstasiun dalam kota (Manggarai – BNI City).",
    };
  }

  if (key === "BOO-MRI" || key === "BNC-BOO" || key === "BOO-DU") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 45000,
      maxFare: 45000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 45000,
      normalMaxFare: 45000,
      note: "Relasi non-bandara dari/ke Bogor. Alternatif jauh lebih hemat: KRL Jabodetabek (sekitar Rp6.000–Rp7.000).",
    };
  }

  if (key === "DPB-MRI" || key === "BNC-DPB" || key === "DPB-DU") {
    return {
      originCode,
      destinationCode,
      serviceClass: "EKSEKUTIF",
      hasOfficialReference: true,
      minFare: 35000,
      maxFare: 35000,
      isPromoApplied: false,
      promoAvailable: false,
      normalMinFare: 35000,
      normalMaxFare: 35000,
      note: "Relasi non-bandara dari/ke Depok Baru. Alternatif jauh lebih hemat: KRL Jabodetabek.",
    };
  }

  return {
    originCode,
    destinationCode,
    serviceClass,
    hasOfficialReference: false,
    minFare: null,
    maxFare: null,
    isPromoApplied: false,
    promoAvailable: false,
    normalMinFare: null,
    normalMaxFare: null,
    note: "Tarif tetap untuk kombinasi non-bandara ini belum tercatat di data referensi. Cek harga pasti di C-Access / Access by KAI, atau gunakan KRL Jabodetabek untuk biaya lebih hemat.",
  };
}

/**
 * Menerima kode maupun nama stasiun KA Bandara, termasuk alias "SUDB" -> "BNC".
 */
export function estimateKaBandaraFareByCode(
  origin: string,
  destination: string,
  serviceClass: KaBandaraServiceClass = "EKSEKUTIF",
  usePromo: boolean = true
): KaBandaraFareEstimate | null {
  const from = resolveKaBandaraStationCode(origin);
  const to = resolveKaBandaraStationCode(destination);
  if (!from || !to) return null;
  return estimateKaBandaraFare(from, to, serviceClass, usePromo);
}

// ============================================================
// 4. KERETA CEPAT WHOOSH (KCIC)
// ============================================================

export type WhooshStationCode = "HLM" | "KRW" | "PDL" | "TGL";
export type WhooshClass = "ECONOMY_PREMIUM" | "BUSINESS" | "FIRST";
export type WhooshSeason = "REGULAR" | "PEAK_SEASON";

export interface WhooshStationMeta {
  code: WhooshStationCode;
  name: string;
  alias?: string;
}

export const WHOOSH_STATIONS: readonly WhooshStationMeta[] = [
  { code: "HLM", name: "Halim", alias: "Jakarta • Integrasi LRT Jabodebek" },
  { code: "KRW", name: "Karawang", alias: "Jawa Barat" },
  { code: "PDL", name: "Padalarang", alias: "Integrasi KA Feeder ke Bandung" },
  { code: "TGL", name: "Tegalluar Summarecon", alias: "Bandung Timur" },
];

export const WHOOSH_STATION_MAP: Record<WhooshStationCode, WhooshStationMeta> =
  WHOOSH_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<WhooshStationCode, WhooshStationMeta>
  );

const WHOOSH_CODE_LOOKUP: Record<string, WhooshStationCode> = {
  kw: "KRW",
  krw: "KRW",
  hlm: "HLM",
  pdl: "PDL",
  tgl: "TGL",
  halim: "HLM",
  karawang: "KRW",
  padalarang: "PDL",
  tegalluar: "TGL",
  tegalluarsummarecon: "TGL",
};

export function resolveWhooshStationCode(
  input: string
): WhooshStationCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in WHOOSH_STATION_MAP) return upper as WhooshStationCode;
  return WHOOSH_CODE_LOOKUP[normalizeLookup(input)] ?? null;
}

export interface WhooshFareEstimate {
  originCode: WhooshStationCode;
  destinationCode: WhooshStationCode;
  seatClass: WhooshClass;
  season: WhooshSeason;
  minFare: number;
  maxFare: number;
  isEstimatedUpperClass: boolean;
  note: string;
}

export function estimateWhooshFare(
  originCode: WhooshStationCode,
  destinationCode: WhooshStationCode,
  seatClass: WhooshClass = "ECONOMY_PREMIUM",
  season: WhooshSeason = "REGULAR"
): WhooshFareEstimate {
  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: 0,
      maxFare: 0,
      isEstimatedUpperClass: false,
      note: "Pilih stasiun asal dan tujuan yang berbeda.",
    };
  }

  const key = pairKey(originCode, destinationCode);
  const isFullJakartaBandung = key === "HLM-PDL" || key === "HLM-TGL";

  if (seatClass === "BUSINESS") {
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: 450000,
      maxFare: 450000,
      isEstimatedUpperClass: !isFullJakartaBandung,
      note: isFullJakartaBandung
        ? "Tarif kabin Business Class rute Jakarta – Bandung."
        : "Tarif referensi Business Class mengacu pada plafon rute penuh (Rp450.000); cek tarif dinamis rute pendek di aplikasi Whoosh.",
    };
  }

  if (seatClass === "FIRST") {
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: 600000,
      maxFare: 600000,
      isEstimatedUpperClass: !isFullJakartaBandung,
      note: isFullJakartaBandung
        ? "Tarif kabin First Class rute Jakarta – Bandung."
        : "Tarif referensi First Class mengacu pada plafon rute penuh (Rp600.000); cek tarif dinamis rute pendek di aplikasi Whoosh.",
    };
  }

  if (isFullJakartaBandung) {
    const isPeak = season === "PEAK_SEASON";
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: isPeak ? 275000 : 150000,
      maxFare: isPeak ? 350000 : 250000,
      isEstimatedUpperClass: false,
      note: isPeak
        ? "Tarif dinamis musim liburan/akhir pekan ramai. Pastikan harga final di aplikasi Whoosh atau Access by KAI."
        : "Tarif dinamis hari reguler. Jika dari Padalarang lanjut ke Stasiun Bandung, tersedia KA Feeder.",
    };
  }

  if (key === "HLM-KRW") {
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: 125000,
      maxFare: 125000,
      isEstimatedUpperClass: false,
      note: "Mulai Rp125.000 (tarif dinamis dapat berubah sesuai jam & ketersediaan kursi di aplikasi Whoosh).",
    };
  }

  if (key === "KRW-PDL" || key === "KRW-TGL") {
    return {
      originCode,
      destinationCode,
      seatClass,
      season,
      minFare: 175000,
      maxFare: 175000,
      isEstimatedUpperClass: false,
      note: "Mulai Rp175.000 (tarif dinamis dapat berubah sesuai jam & ketersediaan kursi di aplikasi Whoosh).",
    };
  }

  return {
    originCode,
    destinationCode,
    seatClass,
    season,
    minFare: 75000,
    maxFare: 75000,
    isEstimatedUpperClass: false,
    note: "Mulai Rp75.000 untuk rute lokal wilayah Bandung Raya (Padalarang – Tegalluar).",
  };
}

/**
 * Menerima kode maupun nama stasiun Whoosh, termasuk alias "KW" -> "KRW".
 */
export function estimateWhooshFareByCode(
  origin: string,
  destination: string,
  seatClass: WhooshClass = "ECONOMY_PREMIUM",
  season: WhooshSeason = "REGULAR"
): WhooshFareEstimate | null {
  const from = resolveWhooshStationCode(origin);
  const to = resolveWhooshStationCode(destination);
  if (!from || !to) return null;
  return estimateWhooshFare(from, to, seatClass, season);
}

// ============================================================
// 5. KRL YOGYAKARTA (COMMUTER LINE YOGYAKARTA – PALUR)
// ============================================================

export type KrlJogjaStationCode =
  | "YK"
  | "LPN"
  | "MGW"
  | "BBN"
  | "SWT"
  | "KT"
  | "CE"
  | "DL"
  | "GW"
  | "PWS"
  | "SLO"
  | "SK"
  | "PL";

export interface KrlJogjaStationMeta {
  code: KrlJogjaStationCode;
  name: string;
  kmFromYk: number;
  alias?: string;
}

export const KRL_JOGJA_FLAT_FARE = 8000;

export const KRL_JOGJA_STATIONS: readonly KrlJogjaStationMeta[] = [
  { code: "YK", name: "Yogyakarta", kmFromYk: 0, alias: "Tugu • Malioboro" },
  { code: "LPN", name: "Lempuyangan", kmFromYk: 1.3 },
  { code: "MGW", name: "Maguwo", kmFromYk: 7.5, alias: "Adisutjipto" },
  { code: "BBN", name: "Brambanan", kmFromYk: 16.0, alias: "Candi Prambanan" },
  { code: "SWT", name: "Srowot", kmFromYk: 21.5 },
  { code: "KT", name: "Klaten", kmFromYk: 28.5 },
  { code: "CE", name: "Ceper", kmFromYk: 38.0 },
  { code: "DL", name: "Delanggu", kmFromYk: 43.0 },
  { code: "GW", name: "Gawok", kmFromYk: 48.0 },
  { code: "PWS", name: "Purwosari", kmFromYk: 56.0, alias: "Solo Barat" },
  { code: "SLO", name: "Solo Balapan", kmFromYk: 59.0, alias: "Pusat Kota Solo" },
  { code: "SK", name: "Solo Jebres", kmFromYk: 61.5 },
  { code: "PL", name: "Palur", kmFromYk: 65.5, alias: "Karanganyar" },
];

export const KRL_JOGJA_STATION_MAP: Record<
  KrlJogjaStationCode,
  KrlJogjaStationMeta
> = KRL_JOGJA_STATIONS.reduce(
  (acc, st) => {
    acc[st.code] = st;
    return acc;
  },
  {} as Record<KrlJogjaStationCode, KrlJogjaStationMeta>
);

const KRL_JOGJA_CODE_LOOKUP: Record<string, KrlJogjaStationCode> = {
  jogja: "YK",
  tugu: "YK",
  prambanan: "BBN",
  adisutjipto: "MGW",
  solo: "SLO",
  balapan: "SLO",
  jebres: "SK",
};

for (const st of KRL_JOGJA_STATIONS) {
  KRL_JOGJA_CODE_LOOKUP[normalizeLookup(st.code)] = st.code;
  KRL_JOGJA_CODE_LOOKUP[normalizeLookup(st.name)] = st.code;
}

export function resolveKrlJogjaStationCode(
  input: string
): KrlJogjaStationCode | null {
  if (!input) return null;
  const upper = input.trim().toUpperCase();
  if (upper in KRL_JOGJA_STATION_MAP) return upper as KrlJogjaStationCode;
  return KRL_JOGJA_CODE_LOOKUP[normalizeLookup(input)] ?? null;
}

export interface KrlJogjaFareEstimate {
  originCode: KrlJogjaStationCode;
  destinationCode: KrlJogjaStationCode;
  distanceKm: number;
  stopCount: number;
  fare: number;
  note: string;
}

export function estimateKrlJogjaFare(
  originCode: KrlJogjaStationCode,
  destinationCode: KrlJogjaStationCode
): KrlJogjaFareEstimate {
  if (originCode === destinationCode) {
    return {
      originCode,
      destinationCode,
      distanceKm: 0,
      stopCount: 0,
      fare: 0,
      note: "Pilih stasiun asal dan tujuan yang berbeda.",
    };
  }

  const originIdx = KRL_JOGJA_STATIONS.findIndex((s) => s.code === originCode);
  const destIdx = KRL_JOGJA_STATIONS.findIndex(
    (s) => s.code === destinationCode
  );
  const distanceKm = Number(
    Math.abs(
      KRL_JOGJA_STATION_MAP[originCode].kmFromYk -
        KRL_JOGJA_STATION_MAP[destinationCode].kmFromYk
    ).toFixed(1)
  );

  return {
    originCode,
    destinationCode,
    distanceKm,
    stopCount: Math.abs(destIdx - originIdx),
    fare: KRL_JOGJA_FLAT_FARE,
    note: "Tarif flat Rp8.000 berlaku untuk semua jarak di Lin Commuter Line Yogyakarta–Palur (jauh maupun dekat).",
  };
}

export function estimateKrlJogjaFareByCode(
  origin: string,
  destination: string
): KrlJogjaFareEstimate | null {
  const from = resolveKrlJogjaStationCode(origin);
  const to = resolveKrlJogjaStationCode(destination);
  if (!from || !to) return null;
  return estimateKrlJogjaFare(from, to);
}

// ============================================================
// INTEGRASI ANTARMODA (DIPAKAI OLEH LrtRouteFinder.tsx)
// ============================================================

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

// ============================================================
// RINGKASAN & TABEL REFERENSI 5 MODA
// ============================================================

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
  {
    mode: "KRL_JOGJA",
    name: "KRL Yogyakarta (Commuter Line Yogyakarta–Palur)",
    schemeLabel: "Tarif flat (sama semua jarak)",
    minFare: 8000,
    maxFare: 8000,
    paymentMethods: ["KMT", "e-Money / Flazz / TapCash / Brizzi", "GoTransit"],
    updatedAt: "Referensi 2026",
    highlights: [
      "Rp8.000 flat untuk semua perjalanan di 13 stasiun (Yogyakarta – Palur)",
      "Melintasi Yogyakarta, Lempuyangan, Maguwo, Klaten, hingga Solo & Palur",
    ],
  },
];

export const ALL_TRAIN_FARE_ROUTES: readonly TrainFareRouteItem[] = [
  // KRL Jabodetabek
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
    notes:
      "Hari reguler Rp150.000–Rp250.000; peak season libur akhir tahun hingga Rp350.000.",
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
    notes:
      "Promo Rp85.000 s.d. awal Jan 2027 (normal Rp110.000). Relasi ke kota Rp35.000.",
  },
  {
    id: "kab-boo-bst",
    mode: "KA_BANDARA",
    routeName: "Bogor – Bandara Soekarno-Hatta (Baru Des 2026)",
    serviceClass: "Eksekutif",
    minFare: 85000,
    maxFare: 130000,
    pricingType: "PROMO",
    notes:
      "Promo Rp85.000 s.d. awal Jan 2027 (normal Rp130.000). Relasi ke kota Rp45.000.",
  },

  // KRL Yogyakarta (Yogyakarta – Palur)
  {
    id: "krljogja-yk-kt",
    mode: "KRL_JOGJA",
    routeName: "Yogyakarta – Klaten",
    serviceClass: "Commuter Line",
    minFare: 8000,
    maxFare: 8000,
    pricingType: "FLAT",
    notes: "Tarif flat sama untuk semua jarak dan stasiun antara.",
  },
  {
    id: "krljogja-yk-slo",
    mode: "KRL_JOGJA",
    routeName: "Yogyakarta – Solo Balapan",
    serviceClass: "Commuter Line",
    minFare: 8000,
    maxFare: 8000,
    pricingType: "FLAT",
    notes: "Tarif flat Rp8.000, pembayaran KMT / KUE Bank / GoTransit.",
  },
  {
    id: "krljogja-yk-pl",
    mode: "KRL_JOGJA",
    routeName: "Yogyakarta – Palur (Semua Relasi)",
    serviceClass: "Commuter Line",
    minFare: 8000,
    maxFare: 8000,
    pricingType: "FLAT",
    notes: "Melayani 13 stasiun dari Yogyakarta hingga Palur.",
  },
];