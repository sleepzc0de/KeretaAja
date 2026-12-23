export type LrtLineCode = "BEKASI" | "CIBUBUR";
export type LrtDirection = "TO_DKAL" | "FROM_DKAL";

export type LrtStationCode =
  | "JTM"
  | "BEK"
  | "CK2"
  | "CK1"
  | "JBA"
  | "HAL"
  | "HAR"
  | "CRC"
  | "KAM"
  | "TMI"
  | "CWG"
  | "CIL"
  | "CKK"
  | "PAN"
  | "KUA"
  | "RAS"
  | "SET"
  | "DKAL";

export interface LrtStationMeta {
  code: LrtStationCode;
  name: string;
  branch: "BEKASI" | "CIBUBUR" | "SHARED";
  alias?: string;
}

export interface LrtStop {
  stationCode: LrtStationCode;
  departureTime: string;
  isEstimated: boolean;
}

export interface LrtTrip {
  id: string;
  trainNumber: string;
  line: LrtLineCode;
  direction: LrtDirection;
  relation: string;
  originCode: "JTM" | "HAR" | "DKAL";
  destinationCode: "DKAL" | "JTM" | "HAR";
  departureOrigin: string;
  cawangTime: string;
  arrivalDest: string;
  connectionInfo: string;
  loopCode: string;
  trainSeries: string;
  carCount: number;
  stops: LrtStop[];
}

export const BEKASI_TO_DKAL_ORDER: readonly LrtStationCode[] = [
  "JTM",
  "BEK",
  "CK2",
  "CK1",
  "JBA",
  "HAL",
  "CWG",
  "CIL",
  "CKK",
  "PAN",
  "KUA",
  "RAS",
  "SET",
  "DKAL",
];

export const CIBUBUR_TO_DKAL_ORDER: readonly LrtStationCode[] = [
  "HAR",
  "CRC",
  "KAM",
  "TMI",
  "CWG",
  "CIL",
  "CKK",
  "PAN",
  "KUA",
  "RAS",
  "SET",
  "DKAL",
];

export const DKAL_TO_BEKASI_ORDER: readonly LrtStationCode[] = [
  ...BEKASI_TO_DKAL_ORDER,
].reverse();

export const DKAL_TO_CIBUBUR_ORDER: readonly LrtStationCode[] = [
  ...CIBUBUR_TO_DKAL_ORDER,
].reverse();

export const ALL_LRT_ORDERS: readonly (readonly LrtStationCode[])[] = [
  BEKASI_TO_DKAL_ORDER,
  CIBUBUR_TO_DKAL_ORDER,
  DKAL_TO_BEKASI_ORDER,
  DKAL_TO_CIBUBUR_ORDER,
];

export const LRT_STATIONS: readonly LrtStationMeta[] = [
  // Cabang Lin Bekasi
  { code: "JTM", name: "Jati Mulya", branch: "BEKASI", alias: "Depo • Bekasi Timur" },
  { code: "BEK", name: "Bekasi Barat", branch: "BEKASI", alias: "Revo Mall" },
  { code: "CK2", name: "Cikunir 2", branch: "BEKASI" },
  { code: "CK1", name: "Cikunir 1", branch: "BEKASI" },
  { code: "JBA", name: "Jatibening Baru", branch: "BEKASI" },
  { code: "HAL", name: "Halim", branch: "BEKASI", alias: "Integrasi Kereta Cepat WHOOSH" },
  // Cabang Lin Cibubur
  { code: "HAR", name: "Harjamukti", branch: "CIBUBUR", alias: "Cibubur / Depok" },
  { code: "CRC", name: "Ciracas", branch: "CIBUBUR" },
  { code: "KAM", name: "Kampung Rambutan", branch: "CIBUBUR", alias: "Terminal Bus" },
  { code: "TMI", name: "TMII", branch: "CIBUBUR", alias: "Taman Mini" },
  // Jalur Bersama (Cawang - Dukuh Atas BNI)
  { code: "CWG", name: "Cawang", branch: "SHARED", alias: "Titik Transit Lin Bekasi & Cibubur" },
  { code: "CIL", name: "Ciliwung", branch: "SHARED" },
  { code: "CKK", name: "Cikoko", branch: "SHARED", alias: "Integrasi KRL Cawang" },
  { code: "PAN", name: "Pancoran", branch: "SHARED" },
  { code: "KUA", name: "Kuningan", branch: "SHARED" },
  { code: "RAS", name: "Rasuna Said", branch: "SHARED" },
  { code: "SET", name: "Setiabudi", branch: "SHARED" },
  { code: "DKAL", name: "Dukuh Atas BNI", branch: "SHARED", alias: "Sudirman • Integrasi KRL, MRT & KA Bandara" },
];

export const LRT_STATION_MAP: Record<LrtStationCode, LrtStationMeta> =
  LRT_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<LrtStationCode, LrtStationMeta>
  );

const LOOP_PALETTE = [
  "#dc2626",
  "#0284c7",
  "#059669",
  "#7c3aed",
  "#d97706",
  "#db2777",
  "#0d9488",
  "#4f46e5",
  "#ea580c",
  "#2563eb",
  "#16a34a",
  "#9333ea",
  "#ca8a04",
  "#e11d48",
] as const;

export function getLrtLoopColor(loopCode: string): string {
  const num = Number(loopCode.replace(/\D/g, "")) || 1;
  return LOOP_PALETTE[(num - 1) % LOOP_PALETTE.length];
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function buildInterpolatedStops(
  order: readonly LrtStationCode[],
  originTime: string,
  cwgTime: string,
  destTime: string
): LrtStop[] {
  const cwgIdx = order.indexOf("CWG");
  const lastIdx = order.length - 1;

  const tOrigin = toMinutes(originTime);
  const tCwg = toMinutes(cwgTime);
  const tDest = toMinutes(destTime);

  return order.map((stationCode, idx) => {
    if (idx === 0) {
      return { stationCode, departureTime: originTime, isEstimated: false };
    }
    if (idx === cwgIdx) {
      return { stationCode, departureTime: cwgTime, isEstimated: false };
    }
    if (idx === lastIdx) {
      return { stationCode, departureTime: destTime, isEstimated: false };
    }

    if (idx < cwgIdx) {
      const ratio = idx / cwgIdx;
      const est = Math.round(tOrigin + (tCwg - tOrigin) * ratio);
      return {
        stationCode,
        departureTime: fromMinutes(est),
        isEstimated: true,
      };
    }

    const ratio = (idx - cwgIdx) / (lastIdx - cwgIdx);
    const est = Math.round(tCwg + (tDest - tCwg) * ratio);
    return {
      stationCode,
      departureTime: fromMinutes(est),
      isEstimated: true,
    };
  });
}

// Format tuple: [No.KA, "BK"|"CB", Berangkat Asal, Berangkat CWG, Datang Tujuan, Info Lanjutan/Asal KA, Loop]
type RawLrtRow = readonly [
  string,
  "BK" | "CB",
  string,
  string,
  string,
  string,
  string,
];

// 1. ARAH DUKUH ATAS BNI (HARI BIASA) - 217 KA
const RAW_LRT_TO_DKAL_WEEKDAY: readonly RawLrtRow[] = [
  ["LRT60.2", "BK", "05:12", "05:39", "06:01", "Ke KA LRT60.4", "L1"],
  ["LRT40.1", "CB", "05:18", "05:43", "06:06", "Ke KA LRT40.3", "L15"],
  ["LRT61.2", "BK", "05:20", "05:47", "06:09", "Ke KA LRT61.4", "L2"],
  ["LRT41.1", "CB", "05:26", "05:52", "06:14", "Ke KA LRT41.3", "L16"],
  ["LRT62.2", "BK", "05:29", "05:55", "06:18", "Ke KA LRT62.4", "L3"],
  ["LRT42.1", "CB", "05:35", "06:00", "06:22", "Ke KA LRT42.3", "L17"],
  ["LRT63.2", "BK", "05:37", "06:04", "06:26", "Ke KA LRT63.4", "L5"],
  ["LRT43.1", "CB", "05:43", "06:08", "06:30", "Ke KA LRT43.3", "L18"],
  ["LRT64.2", "BK", "05:45", "06:12", "06:34", "Ke KA LRT64.4", "L6"],
  ["LRT44.1", "CB", "05:51", "06:16", "06:39", "Ke KA LRT44.3", "L19"],
  ["LRT65.2", "BK", "05:53", "06:20", "06:42", "Ke KA LRT65.4", "L7"],
  ["LRT45.1", "CB", "05:59", "06:25", "06:47", "Ke KA LRT45.3", "L20"],
  ["LRT66.2", "BK", "06:02", "06:28", "06:51", "Ke KA LRT66.4", "L8"],
  ["LRT46.1", "CB", "06:08", "06:33", "06:55", "Ke KA LRT46.3", "L21"],
  ["LRT67.2", "BK", "06:10", "06:37", "06:59", "Ke KA LRT67.4", "L9"],
  ["LRT47.1", "CB", "06:16", "06:41", "07:03", "Ke KA LRT47.3", "L22"],
  ["LRT68.2", "BK", "06:18", "06:45", "07:07", "Ke KA LRT68.4", "L10"],
  ["LRT48.1", "CB", "06:24", "06:49", "07:12", "Ke KA LRT48.3", "L23"],
  ["LRT69.2", "BK", "06:26", "06:53", "07:15", "Ke KA LRT69.4", "L4"],
  ["LRT49.1", "CB", "06:32", "06:58", "07:20", "Ke KA LRT49.3", "L24"],
  ["LRT70.2", "BK", "06:35", "07:01", "07:24", "Ke KA LRT70.4", "L11"],
  ["LRT50.1", "CB", "06:41", "07:06", "07:28", "Ke KA LRT50.3", "L25"],
  ["LRT71.2", "BK", "06:43", "07:10", "07:32", "Ke KA LRT71.4", "L12"],
  ["LRT51.1", "CB", "06:49", "07:14", "07:36", "Ke KA LRT51.3", "L26"],
  ["LRT72.2", "BK", "06:51", "07:18", "07:40", "Ke KA LRT72.4", "L13"],
  ["LRT52.1", "CB", "06:57", "07:22", "07:45", "Ke KA LRT52.3", "L27"],
  ["LRT60.6", "BK", "06:59", "07:26", "07:48", "Ke KA LRT60.8", "L1"],
  ["LRT40.5", "CB", "07:05", "07:31", "07:53", "Ke KA LRT40.7", "L15"],
  ["LRT61.6", "BK", "07:08", "07:34", "07:57", "Ke KA LRT61.8", "L2"],
  ["LRT73.2", "BK", "07:11", "07:37", "08:00", "Stabling DKAL", "L14"],
  ["LRT41.5", "CB", "07:14", "07:39", "08:01", "Ke KA LRT41.7", "L16"],
  ["LRT62.6", "BK", "07:16", "07:43", "08:05", "Ke KA LRT62.8", "L3"],
  ["LRT42.5", "CB", "07:20", "07:45", "08:07", "Ke KA LRT42.7", "L17"],
  ["LRT63.6", "BK", "07:24", "07:51", "08:13", "Ke KA LRT63.8", "L5"],
  ["LRT43.5", "CB", "07:26", "07:54", "08:16", "Ke KA LRT43.7", "L18"],
  ["LRT53.1", "CB", "07:32", "07:57", "08:20", "Stabling DKAL", "L28"],
  ["LRT64.6", "BK", "07:32", "07:59", "08:21", "Ke KA LRT64.8", "L6"],
  ["LRT44.5", "CB", "07:38", "08:04", "08:26", "Ke KA LRT44.7", "L19"],
  ["LRT65.6", "BK", "07:41", "08:07", "08:30", "Ke KA LRT65.8", "L7"],
  ["LRT45.5", "CB", "07:47", "08:12", "08:34", "Ke KA LRT45.7", "L20"],
  ["LRT66.6", "BK", "07:49", "08:16", "08:38", "Ke KA LRT66.8", "L8"],
  ["LRT46.5", "CB", "07:55", "08:20", "08:42", "Ke KA LRT46.7", "L21"],
  ["LRT67.6", "BK", "07:57", "08:24", "08:46", "Ke KA LRT67.8", "L9"],
  ["LRT47.5", "CB", "08:03", "08:28", "08:51", "Ke KA LRT47.7", "L22"],
  ["LRT68.6", "BK", "08:05", "08:32", "08:54", "Ke KA LRT68.8", "L10"],
  ["LRT48.5", "CB", "08:11", "08:37", "08:59", "Ke KA LRT48.7", "L23"],
  ["LRT69.6", "BK", "08:14", "08:40", "09:03", "Ke KA LRT69.8", "L4"],
  ["LRT49.5", "CB", "08:20", "08:45", "09:07", "Ke KA LRT49.7", "L24"],
  ["LRT70.6", "BK", "08:22", "08:49", "09:11", "Ke KA LRT70.8", "L11"],
  ["LRT50.5", "CB", "08:28", "08:53", "09:15", "Ke KA LRT50.7", "L25"],
  ["LRT71.6", "BK", "08:30", "08:57", "09:19", "Ke KA LRT71.8", "L12"],
  ["LRT51.5", "CB", "08:36", "09:01", "09:24", "Ke KA LRT51.7", "L26"],
  ["LRT72.6", "BK", "08:38", "09:05", "09:27", "Ke KA LRT72.8", "L13"],
  ["LRT52.5", "CB", "08:44", "09:10", "09:32", "Ke KA LRT52.7", "L27"],
  ["LRT60.10", "BK", "08:47", "09:13", "09:36", "Ke KA LRT60.12", "L1"],
  ["LRT40.9", "CB", "08:54", "09:19", "09:41", "Ke KA LRT40.11", "L15"],
  ["LRT61.10", "BK", "08:56", "09:22", "09:45", "Ke KA LRT61.12", "L2"],
  ["LRT42.9", "CB", "09:05", "09:30", "09:52", "Ke KA LRT42.11", "L17"],
  ["LRT62.10", "BK", "09:07", "09:33", "09:56", "Ke KA LRT62.12", "L3"],
  ["LRT43.9", "CB", "09:16", "09:41", "10:03", "Ke KA LRT43.11", "L18"],
  ["LRT63.10", "BK", "09:18", "09:44", "10:07", "Ke KA LRT64.12", "L5"],
  ["LRT44.9", "CB", "09:27", "09:52", "10:14", "Ke KA LRT44.11", "L19"],
  ["LRT65.10", "BK", "09:29", "09:55", "10:18", "Ke KA LRT65.12", "L7"],
  ["LRT45.9", "CB", "09:38", "10:03", "10:25", "Ke KA LRT45.11", "L20"],
  ["LRT66.10", "BK", "09:40", "10:06", "10:29", "Ke KA LRT66.12", "L8"],
  ["LRT47.9", "CB", "09:49", "10:14", "10:36", "Ke KA LRT47.11", "L22"],
  ["LRT67.10", "BK", "09:51", "10:17", "10:40", "Ke KA LRT68.12", "L9"],
  ["LRT48.9", "CB", "10:00", "10:25", "10:47", "Ke KA LRT48.11", "L23"],
  ["LRT69.10", "BK", "10:02", "10:28", "10:51", "Ke KA LRT69.12", "L4"],
  ["LRT50.9", "CB", "10:11", "10:36", "10:58", "Ke KA LRT50.11", "L25"],
  ["LRT70.10", "BK", "10:13", "10:39", "11:02", "Ke KA LRT70.12", "L11"],
  ["LRT51.9", "CB", "10:22", "10:47", "11:09", "Ke KA LRT51.11", "L26"],
  ["LRT71.10", "BK", "10:24", "10:50", "11:13", "Ke KA LRT72.12", "L12"],
  ["LRT52.9", "CB", "10:33", "10:58", "11:20", "Ke KA LRT52.11", "L27"],
  ["LRT60.14", "BK", "10:35", "11:01", "11:24", "Ke KA LRT60.16", "L1"],
  ["LRT40.13", "CB", "10:44", "11:09", "11:31", "Ke KA LRT40.15", "L15"],
  ["LRT61.14", "BK", "10:46", "11:12", "11:35", "Ke KA LRT61.16", "L2"],
  ["LRT42.13", "CB", "10:55", "11:20", "11:42", "Ke KA LRT42.15", "L17"],
  ["LRT62.14", "BK", "10:57", "11:23", "11:46", "Ke KA LRT62.16", "L3"],
  ["LRT43.13", "CB", "11:06", "11:31", "11:53", "Ke KA LRT43.15", "L18"],
  ["LRT63.14", "BK", "11:08", "11:34", "11:57", "Ke KA LRT64.16", "L10"],
  ["LRT44.13", "CB", "11:17", "11:42", "12:04", "Ke KA LRT44.15", "L19"],
  ["LRT65.14", "BK", "11:19", "11:45", "12:08", "Ke KA LRT65.16", "L7"],
  ["LRT45.13", "CB", "11:28", "11:53", "12:15", "Ke KA LRT45.15", "L20"],
  ["LRT66.14", "BK", "11:30", "11:56", "12:19", "Ke KA LRT66.16", "L8"],
  ["LRT47.13", "CB", "11:39", "12:04", "12:26", "Ke KA LRT47.15", "L22"],
  ["LRT67.14", "BK", "11:41", "12:07", "12:30", "Ke KA LRT68.16", "L6"],
  ["LRT48.13", "CB", "11:50", "12:15", "12:37", "Ke KA LRT48.15", "L23"],
  ["LRT69.14", "BK", "11:52", "12:18", "12:41", "Ke KA LRT69.16", "L4"],
  ["LRT50.13", "CB", "12:01", "12:26", "12:48", "Ke KA LRT50.15", "L25"],
  ["LRT70.14", "BK", "12:03", "12:29", "12:52", "Ke KA LRT70.16", "L11"],
  ["LRT51.13", "CB", "12:12", "12:37", "12:59", "Ke KA LRT51.15", "L26"],
  ["LRT71.14", "BK", "12:14", "12:40", "13:03", "Ke KA LRT72.16", "L13"],
  ["LRT52.13", "CB", "12:23", "12:48", "13:10", "Ke KA LRT52.15", "L27"],
  ["LRT60.18", "BK", "12:25", "12:51", "13:14", "Ke KA LRT60.20", "L1"],
  ["LRT40.17", "CB", "12:34", "12:59", "13:21", "Ke KA LRT40.19", "L15"],
  ["LRT61.18", "BK", "12:36", "13:02", "13:25", "Ke KA LRT61.20", "L2"],
  ["LRT42.17", "CB", "12:45", "13:10", "13:32", "Ke KA LRT42.19", "L17"],
  ["LRT62.18", "BK", "12:47", "13:13", "13:36", "Ke KA LRT62.20", "L3"],
  ["LRT43.17", "CB", "12:56", "13:21", "13:43", "Ke KA LRT43.19", "L18"],
  ["LRT63.18", "BK", "12:58", "13:24", "13:47", "Ke KA LRT64.20", "L12"],
  ["LRT44.17", "CB", "13:07", "13:32", "13:54", "Ke KA LRT44.19", "L19"],
  ["LRT64.18", "BK", "13:09", "13:35", "13:58", "Ke KA LRT65.20", "L5"],
  ["LRT45.17", "CB", "13:18", "13:43", "14:05", "Ke KA LRT45.19", "L20"],
  ["LRT66.18", "BK", "13:20", "13:46", "14:09", "Ke KA LRT66.20", "L8"],
  ["LRT47.17", "CB", "13:29", "13:54", "14:16", "Ke KA LRT47.19", "L22"],
  ["LRT67.18", "BK", "13:31", "13:57", "14:20", "Ke KA LRT68.20", "L6"],
  ["LRT48.17", "CB", "13:40", "14:05", "14:27", "Ke KA LRT48.19", "L23"],
  ["LRT69.18", "BK", "13:42", "14:08", "14:31", "Ke KA LRT69.20", "L4"],
  ["LRT50.17", "CB", "13:51", "14:16", "14:38", "Ke KA LRT50.19", "L25"],
  ["LRT70.18", "BK", "13:53", "14:19", "14:42", "Ke KA LRT70.20", "L11"],
  ["LRT51.17", "CB", "14:02", "14:27", "14:49", "Ke KA LRT51.19", "L26"],
  ["LRT71.18", "BK", "14:04", "14:30", "14:53", "Ke KA LRT72.20", "L7"],
  ["LRT52.17", "CB", "14:13", "14:38", "15:00", "Ke KA LRT52.19", "L27"],
  ["LRT60.22", "BK", "14:15", "14:41", "15:04", "Ke KA LRT60.24", "L1"],
  ["LRT40.21", "CB", "14:24", "14:49", "15:11", "Ke KA LRT40.23", "L15"],
  ["LRT61.22", "BK", "14:26", "14:52", "15:15", "Ke KA LRT61.24", "L2"],
  ["LRT42.21", "CB", "14:35", "15:00", "15:22", "Ke KA LRT42.23", "L17"],
  ["LRT62.22", "BK", "14:37", "15:03", "15:26", "Ke KA LRT62.24", "L3"],
  ["LRT43.21", "CB", "14:46", "15:11", "15:33", "Ke KA LRT43.23", "L18"],
  ["LRT63.22", "BK", "14:48", "15:14", "15:37", "Ke KA LRT64.24", "L12"],
  ["LRT44.21", "CB", "14:57", "15:22", "15:44", "Ke KA LRT44.23", "L19"],
  ["LRT64.22", "BK", "14:59", "15:25", "15:48", "Ke KA LRT65.24", "L10"],
  ["LRT45.21", "CB", "15:08", "15:33", "15:55", "Ke KA LRT45.23", "L20"],
  ["LRT66.22", "BK", "15:10", "15:36", "15:59", "Ke KA LRT66.24", "L8"],
  ["LRT47.21", "CB", "15:19", "15:44", "16:06", "Ke KA LRT47.23", "L22"],
  ["LRT48.21", "CB", "15:24", "15:49", "16:11", "Ke KA LRT48.23", "L23"],
  ["LRT69.22", "BK", "15:26", "15:53", "16:15", "Ke KA LRT69.24", "L4"],
  ["LRT41.9", "CB", "15:32", "15:57", "16:19", "Ke KA LRT41.11", "L16"],
  ["LRT65.18", "BK", "15:34", "16:01", "16:23", "Ke KA LRT63.12", "L5"],
  ["LRT50.21", "CB", "15:40", "16:06", "16:28", "Ke KA LRT50.23", "L25"],
  ["LRT70.22", "BK", "15:42", "16:09", "16:31", "Ke KA LRT70.24", "L11"],
  ["LRT51.21", "CB", "15:49", "16:14", "16:36", "Ke KA LRT51.23", "L26"],
  ["LRT71.22", "BK", "15:51", "16:18", "16:40", "Ke KA LRT72.24", "L7"],
  ["LRT52.21", "CB", "15:57", "16:22", "16:44", "Ke KA LRT52.23", "L27"],
  ["LRT60.26", "BK", "15:59", "16:26", "16:48", "Ke KA LRT60.28", "L1"],
  ["LRT46.9", "CB", "16:05", "16:30", "16:52", "Ke KA LRT46.11", "L21"],
  ["LRT68.10", "BK", "16:07", "16:34", "16:56", "Ke KA LRT67.12", "L6"],
  ["LRT40.25", "CB", "16:13", "16:39", "17:01", "Ke KA LRT40.27", "L15"],
  ["LRT61.26", "BK", "16:15", "16:42", "17:04", "Ke KA LRT61.28", "L2"],
  ["LRT42.25", "CB", "16:22", "16:47", "17:09", "Ke KA LRT42.27", "L17"],
  ["LRT62.26", "BK", "16:24", "16:51", "17:13", "Ke KA LRT62.28", "L3"],
  ["LRT49.9", "CB", "16:30", "16:55", "17:17", "Ke KA LRT49.11", "L24"],
  ["LRT63.26", "BK", "16:32", "16:59", "17:21", "Ke KA LRT64.28", "L9"],
  ["LRT43.25", "CB", "16:38", "17:03", "17:25", "Ke KA LRT43.27", "L18"],
  ["LRT67.22", "BK", "16:40", "17:07", "17:29", "Ke KA LRT68.24", "L13"],
  ["LRT44.25", "CB", "16:46", "17:12", "17:34", "Ke KA LRT44.27", "L19"],
  ["LRT64.26", "BK", "16:48", "17:15", "17:37", "Ke KA LRT65.28", "L12"],
  ["LRT45.25", "CB", "16:55", "17:20", "17:42", "Ke KA LRT45.27", "L20"],
  ["LRT66.26", "BK", "16:57", "17:24", "17:46", "Ke KA LRT66.28", "L8"],
  ["LRT47.25", "CB", "17:03", "17:28", "17:50", "Ke KA LRT47.27", "L22"],
  ["LRT72.10", "BK", "17:05", "17:32", "17:54", "Ke KA LRT71.12", "L10"],
  ["LRT48.25", "CB", "17:11", "17:36", "17:58", "Ke KA LRT48.27", "L23"],
  ["LRT69.26", "BK", "17:13", "17:40", "18:02", "Ke KA LRT69.28", "L4"],
  ["LRT41.13", "CB", "17:19", "17:45", "18:07", "Ke KA LRT41.15", "L16"],
  ["LRT65.22", "BK", "17:21", "17:48", "18:10", "Ke KA LRT63.16", "L5"],
  ["LRT50.25", "CB", "17:28", "17:53", "18:15", "Ke KA LRT50.27", "L25"],
  ["LRT70.26", "BK", "17:30", "17:57", "18:19", "Ke KA LRT70.28", "L11"],
  ["LRT51.25", "CB", "17:36", "18:01", "18:23", "Ke KA LRT51.27", "L26"],
  ["LRT71.26", "BK", "17:38", "18:05", "18:27", "Ke KA LRT72.28", "L7"],
  ["LRT52.25", "CB", "17:44", "18:09", "18:31", "Ke KA LRT52.27", "L27"],
  ["LRT60.30", "BK", "17:46", "18:13", "18:35", "Ke KA LRT60.32", "L1"],
  ["LRT46.13", "CB", "17:52", "18:18", "18:40", "Ke KA LRT46.15", "L21"],
  ["LRT68.14", "BK", "17:54", "18:21", "18:43", "Ke KA LRT67.16", "L6"],
  ["LRT40.29", "CB", "18:01", "18:26", "18:48", "Ke KA LRT40.31", "L15"],
  ["LRT61.30", "BK", "18:03", "18:30", "18:52", "Ke KA LRT61.32", "L2"],
  ["LRT42.29", "CB", "18:09", "18:34", "18:56", "Ke KA LRT42.31", "L17"],
  ["LRT62.30", "BK", "18:11", "18:38", "19:00", "Ke KA LRT62.32", "L3"],
  ["LRT49.13", "CB", "18:17", "18:42", "19:04", "Ke KA LRT49.15", "L24"],
  ["LRT63.30", "BK", "18:19", "18:46", "19:08", "Ke KA LRT64.32", "L9"],
  ["LRT43.29", "CB", "18:25", "18:51", "19:13", "Ke KA LRT43.31", "L18"],
  ["LRT67.26", "BK", "18:27", "18:54", "19:16", "Ke KA LRT68.28", "L13"],
  ["LRT44.29", "CB", "18:34", "18:59", "19:21", "Ke KA LRT44.31", "L19"],
  ["LRT64.30", "BK", "18:36", "19:03", "19:25", "Ke KA LRT65.32", "L12"],
  ["LRT45.29", "CB", "18:42", "19:07", "19:29", "Ke KA LRT45.31", "L20"],
  ["LRT66.30", "BK", "18:44", "19:11", "19:33", "Ke KA LRT66.32", "L8"],
  ["LRT47.29", "CB", "18:50", "19:15", "19:37", "Ke KA LRT47.31", "L22"],
  ["LRT72.14", "BK", "18:52", "19:19", "19:41", "Ke KA LRT71.16", "L10"],
  ["LRT48.29", "CB", "18:58", "19:24", "19:46", "Ke KA LRT48.31", "L23"],
  ["LRT69.30", "BK", "19:00", "19:27", "19:49", "Ke KA LRT69.32", "L4"],
  ["LRT41.17", "CB", "19:07", "19:32", "19:54", "Ke KA LRT41.19", "L16"],
  ["LRT65.26", "BK", "19:09", "19:36", "19:58", "Ke KA LRT63.20", "L5"],
  ["LRT50.29", "CB", "19:15", "19:40", "20:02", "Ke KA LRT50.31", "L25"],
  ["LRT70.30", "BK", "19:17", "19:44", "20:06", "Ke KA LRT70.32", "L11"],
  ["LRT51.29", "CB", "19:23", "19:48", "20:10", "Ke KA LRT51.31", "L26"],
  ["LRT71.30", "BK", "19:25", "19:52", "20:14", "Ke KA LRT72.32", "L7"],
  ["LRT52.29", "CB", "19:31", "19:57", "20:19", "Ke KA LRT52.31", "L27"],
  ["LRT60.34", "BK", "19:33", "20:00", "20:22", "Ke KA LRT60.36", "L1"],
  ["LRT46.17", "CB", "19:40", "20:05", "20:27", "Ke KA LRT46.19", "L21"],
  ["LRT68.18", "BK", "19:42", "20:09", "20:31", "Ke KA LRT67.20", "L6"],
  ["LRT40.33", "CB", "19:48", "20:13", "20:35", "Ke KA LRT40.35", "L15"],
  ["LRT61.34", "BK", "19:50", "20:17", "20:39", "Ke KA LRT61.36", "L2"],
  ["LRT42.33", "CB", "19:56", "20:21", "20:43", "Ke KA LRT42.35", "L17"],
  ["LRT62.34", "BK", "19:58", "20:25", "20:47", "Ke KA LRT62.36", "L3"],
  ["LRT49.17", "CB", "20:04", "20:30", "20:52", "Ke KA LRT49.19", "L24"],
  ["LRT63.34", "BK", "20:06", "20:33", "20:55", "Ke KA LRT64.36", "L9"],
  ["LRT43.33", "CB", "20:12", "20:37", "20:59", "Ke KA LRT43.35", "L18"],
  ["LRT67.30", "BK", "20:15", "20:42", "21:04", "Ke KA LRT68.32", "L13"],
  ["LRT44.33", "CB", "20:24", "20:49", "21:11", "Ke KA LRT44.35", "L19"],
  ["LRT64.34", "BK", "20:27", "20:54", "21:16", "Ke KA LRT65.36", "L12"],
  ["LRT47.33", "CB", "20:36", "21:01", "21:23", "Ke KA LRT47.35", "L22"],
  ["LRT72.18", "BK", "20:39", "21:06", "21:28", "Ke KA LRT71.20", "L8"],
  ["LRT48.33", "CB", "20:48", "21:13", "21:35", "Ke KA LRT48.35", "L23"],
  ["LRT69.34", "BK", "20:51", "21:18", "21:40", "Ke KA LRT69.36", "L4"],
  ["LRT50.33", "CB", "21:00", "21:25", "21:47", "Ke KA LRT50.35", "L25"],
  ["LRT70.34", "BK", "21:03", "21:30", "21:52", "Ke KA LRT70.36", "L11"],
  ["LRT51.33", "CB", "21:12", "21:37", "21:59", "Ke KA LRT51.35", "L26"],
  ["LRT71.34", "BK", "21:15", "21:42", "22:04", "Ke KA LRT72.36", "L10"],
  ["LRT46.21", "CB", "21:24", "21:49", "22:11", "Ke KA LRT46.23", "L21"],
  ["LRT68.22", "BK", "21:27", "21:54", "22:16", "Ke KA LRT67.24", "L1"],
  ["LRT40.37", "CB", "21:36", "22:01", "22:23", "Ke KA LRT40.39", "L15"],
  ["LRT61.38", "BK", "21:39", "22:06", "22:28", "Ke KA LRT61.40", "L2"],
  ["LRT42.37", "CB", "21:48", "22:13", "22:35", "Ke KA LRT42.39", "L17"],
  ["LRT62.38", "BK", "21:51", "22:18", "22:40", "Ke KA LRT62.40", "L3"],
  ["LRT43.37", "CB", "22:00", "22:25", "22:47", "Stabling DKAL", "L18"],
  ["LRT67.34", "BK", "22:03", "22:30", "22:52", "Stabling DKAL", "L6"],
  ["LRT44.37", "CB", "22:12", "22:37", "22:59", "Ke KA LRT44.39", "L19"],
];

// 2. ARAH JATI MULYA / HARJAMUKTI (HARI BIASA) - 214 KA
const RAW_LRT_FROM_DKAL_WEEKDAY: readonly RawLrtRow[] = [
  ["LRT69.40", "BK", "05:30", "05:52", "06:19", "Dr. stabling DKAL", "L4"],
  ["LRT60.4", "BK", "06:05", "06:27", "06:54", "Dr. KA LRT60.2", "L1"],
  ["LRT40.3", "CB", "06:09", "06:32", "06:57", "Dr. KA LRT40.1", "L15"],
  ["LRT61.4", "BK", "06:13", "06:35", "07:02", "Dr. KA LRT61.2", "L2"],
  ["LRT41.3", "CB", "06:17", "06:41", "07:05", "Dr. KA LRT41.1", "L16"],
  ["LRT62.4", "BK", "06:21", "06:44", "07:10", "Dr. KA LRT62.2", "L3"],
  ["LRT42.3", "CB", "06:25", "06:49", "07:13", "Dr. KA LRT42.1", "L17"],
  ["LRT63.4", "BK", "06:29", "06:52", "07:18", "Dr. KA LRT63.2", "L5"],
  ["LRT43.3", "CB", "06:34", "06:57", "07:21", "Dr. KA LRT43.1", "L18"],
  ["LRT64.4", "BK", "06:38", "07:00", "07:27", "Dr. KA LRT64.2", "L6"],
  ["LRT44.3", "CB", "06:42", "07:05", "07:30", "Dr. KA LRT44.1", "L19"],
  ["LRT65.4", "BK", "06:46", "07:08", "07:35", "Dr. KA LRT65.2", "L7"],
  ["LRT45.3", "CB", "06:50", "07:14", "07:38", "Dr. KA LRT45.1", "L20"],
  ["LRT66.4", "BK", "06:54", "07:17", "07:43", "Dr. KA LRT66.2", "L8"],
  ["LRT46.3", "CB", "06:58", "07:22", "07:46", "Dr. KA LRT46.1", "L21"],
  ["LRT67.4", "BK", "07:02", "07:25", "07:51", "Dr. KA LRT67.2", "L9"],
  ["LRT47.3", "CB", "07:07", "07:30", "07:54", "Dr. KA LRT47.1", "L22"],
  ["LRT68.4", "BK", "07:11", "07:33", "08:00", "Dr. KA LRT68.2", "L10"],
  ["LRT48.3", "CB", "07:15", "07:38", "08:03", "Dr. KA LRT48.1", "L23"],
  ["LRT69.4", "BK", "07:19", "07:41", "08:08", "Dr. KA LRT69.2", "L4"],
  ["LRT49.3", "CB", "07:23", "07:47", "08:11", "Dr. KA LRT49.1", "L24"],
  ["LRT70.4", "BK", "07:27", "07:50", "08:16", "Dr. KA LRT70.2", "L11"],
  ["LRT50.3", "CB", "07:31", "07:55", "08:19", "Dr. KA LRT50.1", "L25"],
  ["LRT71.4", "BK", "07:35", "07:58", "08:24", "Dr. KA LRT71.2", "L12"],
  ["LRT51.3", "CB", "07:40", "08:03", "08:27", "Dr. KA LRT51.1", "L26"],
  ["LRT72.4", "BK", "07:44", "08:06", "08:33", "Dr. KA LRT72.2", "L13"],
  ["LRT52.3", "CB", "07:48", "08:11", "08:36", "Dr. KA LRT52.1", "L27"],
  ["LRT60.8", "BK", "07:52", "08:14", "08:41", "Dr. KA LRT60.6", "L1"],
  ["LRT40.7", "CB", "07:56", "08:20", "08:44", "Dr. KA LRT40.5", "L15"],
  ["LRT61.8", "BK", "08:00", "08:23", "08:49", "Dr. KA LRT61.6", "L2"],
  ["LRT41.7", "CB", "08:04", "08:28", "08:52", "Dr. KA LRT41.5", "L16"],
  ["LRT62.8", "BK", "08:08", "08:31", "08:57", "Dr. KA LRT62.6", "L3"],
  ["LRT42.7", "CB", "08:13", "08:36", "09:00", "Dr. KA LRT42.5", "L17"],
  ["LRT63.8", "BK", "08:17", "08:39", "09:06", "Dr. KA LRT63.6", "L5"],
  ["LRT43.7", "CB", "08:21", "08:44", "09:09", "Dr. KA LRT43.5", "L18"],
  ["LRT64.8", "BK", "08:25", "08:47", "09:14", "Dr. KA LRT64.6", "L6"],
  ["LRT44.7", "CB", "08:29", "08:53", "09:17", "Dr. KA LRT44.5", "L19"],
  ["LRT65.8", "BK", "08:33", "08:56", "09:22", "Dr. KA LRT65.6", "L7"],
  ["LRT45.7", "CB", "08:37", "09:01", "09:25", "Dr. KA LRT45.5", "L20"],
  ["LRT66.8", "BK", "08:41", "09:04", "09:30", "Dr. KA LRT66.6", "L8"],
  ["LRT46.7", "CB", "08:46", "09:09", "09:33", "Dr. KA LRT46.5", "L21"],
  ["LRT67.8", "BK", "08:50", "09:12", "09:39", "Dr. KA LRT67.6", "L9"],
  ["LRT47.7", "CB", "08:54", "09:17", "09:42", "Dr. KA LRT47.5", "L22"],
  ["LRT68.8", "BK", "08:58", "09:20", "09:47", "Dr. KA LRT68.6", "L10"],
  ["LRT48.7", "CB", "09:02", "09:26", "09:50", "Dr. KA LRT48.5", "L23"],
  ["LRT69.8", "BK", "09:06", "09:29", "09:55", "Dr. KA LRT69.6", "L4"],
  ["LRT49.7", "CB", "09:10", "09:34", "09:58", "Dr. KA LRT49.5", "L24"],
  ["LRT70.8", "BK", "09:14", "09:37", "10:03", "Dr. KA LRT70.6", "L11"],
  ["LRT50.7", "CB", "09:19", "09:42", "10:06", "Dr. KA LRT50.5", "L25"],
  ["LRT71.8", "BK", "09:23", "09:45", "10:12", "Dr. KA LRT71.6", "L12"],
  ["LRT51.7", "CB", "09:27", "09:50", "10:15", "Dr. KA LRT51.5", "L26"],
  ["LRT72.8", "BK", "09:31", "09:53", "10:20", "Dr. KA LRT72.6", "L13"],
  ["LRT52.7", "CB", "09:35", "09:59", "10:23", "Dr. KA LRT52.5", "L27"],
  ["LRT60.12", "BK", "09:39", "10:02", "10:28", "Dr. KA LRT60.10", "L1"],
  ["LRT40.11", "CB", "09:44", "10:08", "10:32", "Dr. KA LRT40.9", "L15"],
  ["LRT61.12", "BK", "09:48", "10:11", "10:37", "Dr. KA LRT61.10", "L2"],
  ["LRT42.11", "CB", "09:55", "10:19", "10:43", "Dr. KA LRT42.9", "L17"],
  ["LRT62.12", "BK", "09:59", "10:22", "10:48", "Dr. KA LRT62.10", "L3"],
  ["LRT43.11", "CB", "10:06", "10:30", "10:54", "Dr. KA LRT43.9", "L18"],
  ["LRT64.12", "BK", "10:10", "10:33", "10:59", "Dr. KA LRT63.10", "L5"],
  ["LRT44.11", "CB", "10:17", "10:41", "11:05", "Dr. KA LRT44.9", "L19"],
  ["LRT65.12", "BK", "10:21", "10:44", "11:10", "Dr. KA LRT65.10", "L7"],
  ["LRT45.11", "CB", "10:28", "10:52", "11:16", "Dr. KA LRT45.9", "L20"],
  ["LRT66.12", "BK", "10:32", "10:55", "11:21", "Dr. KA LRT66.10", "L8"],
  ["LRT47.11", "CB", "10:39", "11:03", "11:27", "Dr. KA LRT47.9", "L22"],
  ["LRT68.12", "BK", "10:43", "11:06", "11:32", "Dr. KA LRT67.10", "L9"],
  ["LRT48.11", "CB", "10:50", "11:14", "11:38", "Dr. KA LRT48.9", "L23"],
  ["LRT69.12", "BK", "10:54", "11:17", "11:43", "Dr. KA LRT69.10", "L4"],
  ["LRT50.11", "CB", "11:01", "11:25", "11:49", "Dr. KA LRT50.9", "L25"],
  ["LRT70.12", "BK", "11:05", "11:28", "11:54", "Dr. KA LRT70.10", "L11"],
  ["LRT51.11", "CB", "11:12", "11:36", "12:00", "Dr. KA LRT51.9", "L26"],
  ["LRT72.12", "BK", "11:16", "11:39", "12:05", "Dr. KA LRT71.10", "L12"],
  ["LRT52.11", "CB", "11:23", "11:47", "12:11", "Dr. KA LRT52.9", "L27"],
  ["LRT60.16", "BK", "11:27", "11:50", "12:16", "Dr. KA LRT60.14", "L1"],
  ["LRT40.15", "CB", "11:34", "11:58", "12:22", "Dr. KA LRT40.13", "L15"],
  ["LRT61.16", "BK", "11:38", "12:01", "12:27", "Dr. KA LRT61.14", "L2"],
  ["LRT42.15", "CB", "11:45", "12:09", "12:33", "Dr. KA LRT42.13", "L17"],
  ["LRT62.16", "BK", "11:49", "12:12", "12:38", "Dr. KA LRT62.14", "L3"],
  ["LRT43.15", "CB", "11:56", "12:20", "12:44", "Dr. KA LRT43.13", "L18"],
  ["LRT64.16", "BK", "12:00", "12:23", "12:49", "Dr. KA LRT63.14", "L10"],
  ["LRT44.15", "CB", "12:07", "12:31", "12:55", "Dr. KA LRT44.13", "L19"],
  ["LRT65.16", "BK", "12:11", "12:34", "13:00", "Dr. KA LRT65.14", "L7"],
  ["LRT45.15", "CB", "12:18", "12:42", "13:06", "Dr. KA LRT45.13", "L20"],
  ["LRT66.16", "BK", "12:22", "12:45", "13:11", "Dr. KA LRT66.14", "L8"],
  ["LRT47.15", "CB", "12:29", "12:53", "13:17", "Dr. KA LRT47.13", "L22"],
  ["LRT68.16", "BK", "12:33", "12:56", "13:22", "Dr. KA LRT67.14", "L6"],
  ["LRT48.15", "CB", "12:40", "13:04", "13:28", "Dr. KA LRT48.13", "L23"],
  ["LRT69.16", "BK", "12:44", "13:07", "13:33", "Dr. KA LRT69.14", "L4"],
  ["LRT50.15", "CB", "12:51", "13:15", "13:39", "Dr. KA LRT50.13", "L25"],
  ["LRT70.16", "BK", "12:55", "13:18", "13:44", "Dr. KA LRT70.14", "L11"],
  ["LRT51.15", "CB", "13:02", "13:26", "13:50", "Dr. KA LRT51.13", "L26"],
  ["LRT72.16", "BK", "13:06", "13:29", "13:55", "Dr. KA LRT71.14", "L13"],
  ["LRT52.15", "CB", "13:13", "13:37", "14:01", "Dr. KA LRT52.13", "L27"],
  ["LRT60.20", "BK", "13:17", "13:40", "14:06", "Dr. KA LRT60.18", "L1"],
  ["LRT40.19", "CB", "13:24", "13:48", "14:12", "Dr. KA LRT40.17", "L15"],
  ["LRT61.20", "BK", "13:28", "13:51", "14:17", "Dr. KA LRT61.18", "L2"],
  ["LRT42.19", "CB", "13:35", "13:59", "14:23", "Dr. KA LRT42.17", "L17"],
  ["LRT62.20", "BK", "13:39", "14:02", "14:28", "Dr. KA LRT62.18", "L3"],
  ["LRT43.19", "CB", "13:46", "14:10", "14:34", "Dr. KA LRT43.17", "L18"],
  ["LRT64.20", "BK", "13:50", "14:13", "14:39", "Dr. KA LRT63.18", "L12"],
  ["LRT44.19", "CB", "13:57", "14:21", "14:45", "Dr. KA LRT44.17", "L19"],
  ["LRT65.20", "BK", "14:01", "14:24", "14:50", "Dr. KA LRT64.18", "L5"],
  ["LRT45.19", "CB", "14:08", "14:32", "14:56", "Dr. KA LRT45.17", "L20"],
  ["LRT66.20", "BK", "14:12", "14:35", "15:01", "Dr. KA LRT66.18", "L8"],
  ["LRT47.19", "CB", "14:19", "14:43", "15:07", "Dr. KA LRT47.17", "L22"],
  ["LRT68.20", "BK", "14:23", "14:46", "15:12", "Dr. KA LRT67.18", "L6"],
  ["LRT48.19", "CB", "14:30", "14:54", "15:18", "Dr. KA LRT48.17", "L23"],
  ["LRT69.20", "BK", "14:34", "14:57", "15:23", "Dr. KA LRT69.18", "L4"],
  ["LRT50.19", "CB", "14:41", "15:05", "15:29", "Dr. KA LRT50.17", "L25"],
  ["LRT70.20", "BK", "14:45", "15:08", "15:34", "Dr. KA LRT70.18", "L11"],
  ["LRT51.19", "CB", "14:52", "15:16", "15:40", "Dr. KA LRT51.17", "L26"],
  ["LRT72.20", "BK", "14:56", "15:19", "15:45", "Dr. KA LRT71.18", "L7"],
  ["LRT52.19", "CB", "15:03", "15:27", "15:51", "Dr. KA LRT52.17", "L27"],
  ["LRT60.24", "BK", "15:07", "15:30", "15:56", "Dr. KA LRT60.22", "L1"],
  ["LRT40.23", "CB", "15:14", "15:38", "16:02", "Dr. KA LRT40.21", "L15"],
  ["LRT61.24", "BK", "15:18", "15:41", "16:07", "Dr. KA LRT61.22", "L2"],
  ["LRT42.23", "CB", "15:25", "15:49", "16:13", "Dr. KA LRT42.21", "L17"],
  ["LRT62.24", "BK", "15:29", "15:52", "16:18", "Dr. KA LRT62.22", "L3"],
  ["LRT43.23", "CB", "15:36", "16:00", "16:24", "Dr. KA LRT43.21", "L18"],
  ["LRT64.24", "BK", "15:40", "16:03", "16:29", "Dr. KA LRT63.22", "L12"],
  ["LRT44.23", "CB", "15:47", "16:11", "16:35", "Dr. KA LRT44.21", "L19"],
  ["LRT65.24", "BK", "15:51", "16:14", "16:40", "Dr. KA LRT64.22", "L10"],
  ["LRT45.23", "CB", "15:58", "16:22", "16:46", "Dr. KA LRT45.21", "L20"],
  ["LRT66.24", "BK", "16:02", "16:25", "16:51", "Dr. KA LRT66.22", "L8"],
  ["LRT47.23", "CB", "16:09", "16:33", "16:57", "Dr. KA LRT47.21", "L22"],
  ["LRT48.23", "CB", "16:14", "16:38", "17:02", "Dr. KA LRT48.21", "L23"],
  ["LRT69.24", "BK", "16:18", "16:41", "17:08", "Dr. KA LRT69.22", "L4"],
  ["LRT41.11", "CB", "16:23", "16:46", "17:10", "Dr. KA LRT41.9", "L16"],
  ["LRT63.12", "BK", "16:27", "16:49", "17:16", "Dr. KA LRT65.18", "L5"],
  ["LRT50.23", "CB", "16:31", "16:54", "17:19", "Dr. KA LRT50.21", "L25"],
  ["LRT70.24", "BK", "16:35", "16:58", "17:24", "Dr. KA LRT70.22", "L11"],
  ["LRT51.23", "CB", "16:39", "17:03", "17:27", "Dr. KA LRT51.21", "L26"],
  ["LRT72.24", "BK", "16:43", "17:06", "17:32", "Dr. KA LRT71.22", "L7"],
  ["LRT52.23", "CB", "16:47", "17:11", "17:35", "Dr. KA LRT52.21", "L27"],
  ["LRT60.28", "BK", "16:51", "17:14", "17:41", "Dr. KA LRT60.26", "L1"],
  ["LRT46.11", "CB", "16:56", "17:19", "17:43", "Dr. KA LRT46.9", "L21"],
  ["LRT67.12", "BK", "17:00", "17:22", "17:49", "Dr. KA LRT68.10", "L6"],
  ["LRT40.27", "CB", "17:04", "17:27", "17:52", "Dr. KA LRT40.25", "L15"],
  ["LRT61.28", "BK", "17:08", "17:31", "17:57", "Dr. KA LRT61.26", "L2"],
  ["LRT42.27", "CB", "17:12", "17:36", "18:00", "Dr. KA LRT42.25", "L17"],
  ["LRT62.28", "BK", "17:16", "17:39", "18:05", "Dr. KA LRT62.26", "L3"],
  ["LRT49.11", "CB", "17:20", "17:44", "18:08", "Dr. KA LRT49.9", "L24"],
  ["LRT64.28", "BK", "17:24", "17:47", "18:14", "Dr. KA LRT63.26", "L9"],
  ["LRT43.27", "CB", "17:29", "17:52", "18:16", "Dr. KA LRT43.25", "L18"],
  ["LRT68.24", "BK", "17:33", "17:55", "18:22", "Dr. KA LRT67.22", "L13"],
  ["LRT44.27", "CB", "17:37", "18:00", "18:25", "Dr. KA LRT44.25", "L19"],
  ["LRT65.28", "BK", "17:41", "18:04", "18:30", "Dr. KA LRT64.26", "L12"],
  ["LRT45.27", "CB", "17:45", "18:09", "18:33", "Dr. KA LRT45.25", "L20"],
  ["LRT66.28", "BK", "17:49", "18:12", "18:38", "Dr. KA LRT66.26", "L8"],
  ["LRT47.27", "CB", "17:53", "18:17", "18:41", "Dr. KA LRT47.25", "L22"],
  ["LRT71.12", "BK", "17:57", "18:20", "18:47", "Dr. KA LRT72.10", "L10"],
  ["LRT48.27", "CB", "18:02", "18:25", "18:49", "Dr. KA LRT48.25", "L23"],
  ["LRT69.28", "BK", "18:06", "18:28", "18:55", "Dr. KA LRT69.26", "L4"],
  ["LRT41.15", "CB", "18:10", "18:33", "18:58", "Dr. KA LRT41.13", "L16"],
  ["LRT63.16", "BK", "18:14", "18:37", "19:03", "Dr. KA LRT65.22", "L5"],
  ["LRT50.27", "CB", "18:18", "18:42", "19:06", "Dr. KA LRT50.25", "L25"],
  ["LRT70.28", "BK", "18:22", "18:45", "19:11", "Dr. KA LRT70.26", "L11"],
  ["LRT51.27", "CB", "18:26", "18:50", "19:14", "Dr. KA LRT51.25", "L26"],
  ["LRT72.28", "BK", "18:30", "18:53", "19:20", "Dr. KA LRT71.26", "L7"],
  ["LRT52.27", "CB", "18:35", "18:58", "19:22", "Dr. KA LRT52.25", "L27"],
  ["LRT60.32", "BK", "18:39", "19:01", "19:28", "Dr. KA LRT60.30", "L1"],
  ["LRT46.15", "CB", "18:43", "19:06", "19:31", "Dr. KA LRT46.13", "L21"],
  ["LRT67.16", "BK", "18:47", "19:10", "19:36", "Dr. KA LRT68.14", "L6"],
  ["LRT40.31", "CB", "18:51", "19:15", "19:39", "Dr. KA LRT40.29", "L15"],
  ["LRT61.32", "BK", "18:55", "19:18", "19:44", "Dr. KA LRT61.30", "L2"],
  ["LRT42.31", "CB", "18:59", "19:23", "19:47", "Dr. KA LRT42.29", "L17"],
  ["LRT62.32", "BK", "19:03", "19:26", "19:53", "Dr. KA LRT62.30", "L3"],
  ["LRT49.15", "CB", "19:08", "19:31", "19:55", "Dr. KA LRT49.13", "L24"],
  ["LRT64.32", "BK", "19:12", "19:34", "20:01", "Dr. KA LRT63.30", "L9"],
  ["LRT43.31", "CB", "19:16", "19:39", "20:04", "Dr. KA LRT43.29", "L18"],
  ["LRT68.28", "BK", "19:20", "19:43", "20:09", "Dr. KA LRT67.26", "L13"],
  ["LRT44.31", "CB", "19:24", "19:48", "20:12", "Dr. KA LRT44.29", "L19"],
  ["LRT65.32", "BK", "19:28", "19:51", "20:17", "Dr. KA LRT64.30", "L12"],
  ["LRT45.31", "CB", "19:32", "19:56", "20:20", "Dr. KA LRT45.29", "L20"],
  ["LRT66.32", "BK", "19:36", "19:59", "20:26", "Dr. KA LRT66.30", "L8"],
  ["LRT47.31", "CB", "19:41", "20:04", "20:28", "Dr. KA LRT47.29", "L22"],
  ["LRT71.16", "BK", "19:45", "20:07", "20:34", "Dr. KA LRT72.14", "L10"],
  ["LRT48.31", "CB", "19:49", "20:12", "20:37", "Dr. KA LRT48.29", "L23"],
  ["LRT69.32", "BK", "19:53", "20:16", "20:42", "Dr. KA LRT69.30", "L4"],
  ["LRT41.19", "CB", "19:57", "20:21", "20:45", "Dr. KA LRT41.17", "L16"],
  ["LRT63.20", "BK", "20:01", "20:24", "20:50", "Dr. KA LRT65.26", "L5"],
  ["LRT50.31", "CB", "20:05", "20:29", "20:53", "Dr. KA LRT50.29", "L25"],
  ["LRT70.32", "BK", "20:09", "20:32", "20:59", "Dr. KA LRT70.30", "L11"],
  ["LRT51.31", "CB", "20:14", "20:37", "21:01", "Dr. KA LRT51.29", "L26"],
  ["LRT72.32", "BK", "20:18", "20:40", "21:07", "Dr. KA LRT71.30", "L7"],
  ["LRT52.31", "CB", "20:22", "20:45", "21:10", "Dr. KA LRT52.29", "L27"],
  ["LRT60.36", "BK", "20:26", "20:49", "21:15", "Dr. KA LRT60.34", "L1"],
  ["LRT46.19", "CB", "20:30", "20:54", "21:18", "Dr. KA LRT46.17", "L21"],
  ["LRT67.20", "BK", "20:34", "20:57", "21:23", "Dr. KA LRT68.18", "L6"],
  ["LRT40.35", "CB", "20:38", "21:02", "21:26", "Dr. KA LRT40.33", "L15"],
  ["LRT61.36", "BK", "20:42", "21:05", "21:32", "Dr. KA LRT61.34", "L2"],
  ["LRT42.35", "CB", "20:47", "21:10", "21:34", "Dr. KA LRT42.33", "L17"],
  ["LRT62.36", "BK", "20:51", "21:13", "21:40", "Dr. KA LRT62.34", "L3"],
  ["LRT49.19", "CB", "20:55", "21:18", "21:43", "Dr. KA LRT49.17", "L24"],
  ["LRT64.36", "BK", "20:59", "21:22", "21:48", "Dr. KA LRT63.34", "L9"],
  ["LRT43.35", "CB", "21:02", "21:26", "21:50", "Dr. KA LRT43.33", "L18"],
  ["LRT68.32", "BK", "21:08", "21:30", "21:57", "Dr. KA LRT67.30", "L13"],
  ["LRT44.35", "CB", "21:14", "21:38", "22:02", "Dr. KA LRT44.33", "L19"],
  ["LRT65.36", "BK", "21:20", "21:42", "22:09", "Dr. KA LRT64.34", "L12"],
  ["LRT47.35", "CB", "21:26", "21:50", "22:14", "Dr. KA LRT47.33", "L22"],
  ["LRT71.20", "BK", "21:32", "21:54", "22:21", "Dr. KA LRT72.18", "L8"],
  ["LRT48.35", "CB", "21:38", "22:02", "22:26", "Dr. KA LRT48.33", "L23"],
  ["LRT69.36", "BK", "21:44", "22:06", "22:33", "Dr. KA LRT69.34", "L4"],
  ["LRT50.35", "CB", "21:50", "22:14", "22:38", "Dr. KA LRT50.33", "L25"],
  ["LRT70.36", "BK", "21:56", "22:18", "22:45", "Dr. KA LRT70.34", "L11"],
  ["LRT51.35", "CB", "22:02", "22:26", "22:50", "Dr. KA LRT51.33", "L26"],
  ["LRT72.36", "BK", "22:11", "22:33", "23:00", "Dr. KA LRT71.34", "L10"],
  ["LRT46.23", "CB", "22:17", "22:41", "23:05", "Dr. KA LRT46.21", "L21"],
  ["LRT67.24", "BK", "22:24", "22:46", "23:13", "Dr. KA LRT68.22", "L1"],
  ["LRT40.39", "CB", "22:32", "22:56", "23:20", "Dr. KA LRT40.37", "L15"],
  ["LRT61.40", "BK", "22:36", "22:58", "23:25", "Dr. KA LRT61.38", "L2"],
  ["LRT42.39", "CB", "22:42", "23:06", "23:30", "Dr. KA LRT42.37", "L17"],
  ["LRT62.40", "BK", "22:56", "23:18", "23:45", "Dr. KA LRT62.38", "L3"],
  ["LRT44.39", "CB", "23:02", "23:26", "23:50", "Dr. KA LRT44.37", "L19"],
];

const TRIPS_TO_DKAL: readonly LrtTrip[] = RAW_LRT_TO_DKAL_WEEKDAY.map(
  ([ka, branch, dep, cwg, arr, connectionInfo, loop]): LrtTrip => {
    const line: LrtLineCode = branch === "BK" ? "BEKASI" : "CIBUBUR";
    const originCode = branch === "BK" ? "JTM" : "HAR";
    const order =
      line === "BEKASI" ? BEKASI_TO_DKAL_ORDER : CIBUBUR_TO_DKAL_ORDER;

    return {
      id: `lrt-to-dkal-${ka.replace(".", "-")}`,
      trainNumber: ka,
      line,
      direction: "TO_DKAL",
      relation:
        line === "BEKASI"
          ? "Jati Mulya - Dukuh Atas BNI"
          : "Harjamukti - Dukuh Atas BNI",
      originCode,
      destinationCode: "DKAL",
      departureOrigin: dep,
      cawangTime: cwg,
      arrivalDest: arr,
      connectionInfo,
      loopCode: loop,
      trainSeries: "iE203",
      carCount: 6,
      stops: buildInterpolatedStops(order, dep, cwg, arr),
    };
  }
);

const TRIPS_FROM_DKAL: readonly LrtTrip[] = RAW_LRT_FROM_DKAL_WEEKDAY.map(
  ([ka, branch, dep, cwg, arr, connectionInfo, loop]): LrtTrip => {
    const line: LrtLineCode = branch === "BK" ? "BEKASI" : "CIBUBUR";
    const destinationCode = branch === "BK" ? "JTM" : "HAR";
    const order =
      line === "BEKASI" ? DKAL_TO_BEKASI_ORDER : DKAL_TO_CIBUBUR_ORDER;

    return {
      id: `lrt-from-dkal-${ka.replace(".", "-")}`,
      trainNumber: ka,
      line,
      direction: "FROM_DKAL",
      relation:
        line === "BEKASI"
          ? "Dukuh Atas BNI - Jati Mulya"
          : "Dukuh Atas BNI - Harjamukti",
      originCode: "DKAL",
      destinationCode,
      departureOrigin: dep,
      cawangTime: cwg,
      arrivalDest: arr,
      connectionInfo,
      loopCode: loop,
      trainSeries: "iE203",
      carCount: 6,
      stops: buildInterpolatedStops(order, dep, cwg, arr),
    };
  }
);

export const LRT_TRIPS: readonly LrtTrip[] = [
  ...TRIPS_TO_DKAL,
  ...TRIPS_FROM_DKAL,
];