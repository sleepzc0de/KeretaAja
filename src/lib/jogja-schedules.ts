export type JogjaStationCode =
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

export type JogjaDirection = "KE_YOGYAKARTA" | "KE_PALUR";
export type JogjaLoopCode = "L1" | "L2" | "L3" | "L4";

export interface JogjaStationMeta {
  code: JogjaStationCode;
  name: string;
  alias?: string;
}

export interface JogjaStop {
  stationCode: JogjaStationCode;
  departureTime: string;
}

export interface JogjaTrip {
  id: string;
  trainNumber: string;
  relation: string;
  direction: JogjaDirection;
  loopCode: JogjaLoopCode;
  notes: string | null;
  trainSeries: "EA202" | "205JR";
  carCount: number;
  stops: JogjaStop[];
}

export const JOGJA_STATIONS: readonly JogjaStationMeta[] = [
  { code: "YK", name: "Yogyakarta", alias: "Stasiun Tugu / Malioboro" },
  { code: "LPN", name: "Lempuyangan" },
  { code: "MGW", name: "Maguwo", alias: "Adisutjipto" },
  { code: "BBN", name: "Brambanan", alias: "Candi Prambanan" },
  { code: "SWT", name: "Srowot" },
  { code: "KT", name: "Klaten" },
  { code: "CE", name: "Ceper" },
  { code: "DL", name: "Delanggu" },
  { code: "GW", name: "Gawok" },
  { code: "PWS", name: "Purwosari", alias: "Solo Barat" },
  { code: "SLO", name: "Solo Balapan", alias: "Pusat Solo" },
  { code: "SK", name: "Solo Jebres" },
  { code: "PL", name: "Palur", alias: "Karanganyar" },
];

export const JOGJA_STATION_MAP: Record<JogjaStationCode, JogjaStationMeta> =
  JOGJA_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<JogjaStationCode, JogjaStationMeta>
  );

export const JOGJA_LOOP_COLORS: Record<JogjaLoopCode, string> = {
  L1: "#dc2626",
  L2: "#0284c7",
  L3: "#059669",
  L4: "#7c3aed",
};

const PL_TO_YK_ORDER: readonly JogjaStationCode[] = [
  "PL",
  "SK",
  "SLO",
  "PWS",
  "GW",
  "DL",
  "CE",
  "KT",
  "SWT",
  "BBN",
  "MGW",
  "LPN",
  "YK",
];

const YK_TO_PL_ORDER: readonly JogjaStationCode[] = [
  "YK",
  "LPN",
  "MGW",
  "BBN",
  "SWT",
  "KT",
  "CE",
  "DL",
  "GW",
  "PWS",
  "SLO",
  "SK",
  "PL",
];

interface RawJogjaTrip {
  ka: string;
  loop: JogjaLoopCode;
  series: "EA202" | "205JR";
  notes?: string;
  times: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
}

const RAW_PL_TO_YK: readonly RawJogjaTrip[] = [
  { ka: "701", loop: "L1", series: "EA202", times: ["05:10", "05:16", "05:23", "05:28", "05:36", "05:42", "05:49", "05:58", "06:05", "06:11", "06:20", "06:29", "06:33"] },
  { ka: "711", loop: "L2", series: "EA202", times: ["06:10", "06:17", "06:25", "06:30", "06:37", "06:44", "06:51", "07:00", "07:07", "07:13", "07:22", "07:29", "07:33"] },
  { ka: "721", loop: "L3", series: "205JR", times: ["07:05", "07:11", "07:17", "07:22", "07:29", "07:36", "07:43", "07:52", "07:59", "08:05", "08:14", "08:22", "08:26"] },
  { ka: "731F", loop: "L4", series: "EA202", notes: "Hanya weekend", times: ["07:45", "07:51", "07:58", "08:03", "08:10", "08:17", "08:24", "08:33", "08:54", "09:01", "09:10", "09:20", "09:24"] },
  { ka: "703", loop: "L1", series: "EA202", times: ["08:25", "08:31", "08:38", "08:43", "08:50", "08:57", "09:04", "09:13", "09:32", "09:39", "09:47", "09:54", "09:57"] },
  { ka: "713", loop: "L2", series: "EA202", times: ["10:45", "10:51", "10:57", "11:02", "11:09", "11:16", "11:23", "11:32", "11:39", "11:45", "11:53", "12:00", "12:04"] },
  { ka: "705", loop: "L1", series: "EA202", times: ["12:15", "12:21", "12:27", "12:33", "12:40", "12:47", "12:55", "13:05", "13:12", "13:19", "13:28", "13:38", "13:42"] },
  { ka: "723F", loop: "L3", series: "205JR", notes: "Hanya weekend", times: ["12:55", "13:01", "13:08", "13:13", "13:20", "13:27", "13:34", "13:43", "13:50", "14:10", "14:19", "14:26", "14:30"] },
  { ka: "715", loop: "L2", series: "EA202", times: ["13:45", "13:51", "13:57", "14:02", "14:09", "14:15", "14:22", "14:31", "14:38", "15:00", "15:10", "15:18", "15:22"] },
  { ka: "733F", loop: "L4", series: "EA202", notes: "Hanya weekend", times: ["14:25", "14:31", "14:37", "14:43", "14:50", "14:57", "15:04", "15:14", "15:21", "15:27", "15:36", "15:45", "15:49"] },
  { ka: "707", loop: "L1", series: "EA202", times: ["15:28", "15:34", "15:40", "15:45", "15:52", "15:59", "16:06", "16:15", "16:22", "16:28", "16:37", "16:45", "16:49"] },
  { ka: "725", loop: "L3", series: "205JR", times: ["16:28", "16:34", "16:40", "16:45", "16:52", "16:59", "17:06", "17:15", "17:22", "17:29", "17:38", "17:45", "17:49"] },
  { ka: "717", loop: "L2", series: "EA202", times: ["17:10", "17:16", "17:22", "17:27", "17:34", "17:41", "17:48", "17:57", "18:04", "18:11", "18:19", "18:29", "18:33"] },
  { ka: "735", loop: "L4", series: "EA202", times: ["18:35", "18:41", "18:48", "18:53", "19:00", "19:07", "19:14", "19:23", "19:30", "19:37", "19:46", "19:54", "19:58"] },
  { ka: "709", loop: "L1", series: "EA202", times: ["19:50", "19:56", "20:02", "20:07", "20:14", "20:21", "20:28", "20:37", "20:44", "21:03", "21:12", "21:20", "21:23"] },
  { ka: "727", loop: "L3", series: "205JR", times: ["21:10", "21:16", "21:22", "21:27", "21:34", "21:41", "21:48", "21:57", "22:04", "22:10", "22:28", "22:36", "22:40"] },
];

const RAW_YK_TO_PL: readonly RawJogjaTrip[] = [
  { ka: "720", loop: "L3", series: "205JR", times: ["04:55", "05:00", "05:07", "05:16", "05:22", "05:29", "05:38", "05:45", "05:52", "05:59", "06:05", "06:11", "06:17"] },
  { ka: "730", loop: "L4", series: "EA202", times: ["06:00", "06:05", "06:12", "06:21", "06:27", "06:34", "06:43", "06:50", "06:57", "07:04", "07:10", "07:15", "07:20"] },
  { ka: "702", loop: "L1", series: "EA202", times: ["06:55", "07:00", "07:07", "07:16", "07:22", "07:29", "07:38", "07:45", "07:51", "07:58", "08:04", "08:09", "08:15"] },
  { ka: "712", loop: "L2", series: "EA202", times: ["07:54", "07:59", "08:06", "08:15", "08:21", "08:28", "08:37", "08:44", "08:51", "08:58", "09:04", "09:10", "09:16"] },
  { ka: "722", loop: "L3", series: "205JR", times: ["08:39", "08:44", "08:51", "09:00", "09:06", "09:13", "09:22", "09:29", "09:36", "09:43", "09:49", "09:55", "10:01"] },
  { ka: "732F", loop: "L4", series: "EA202", notes: "Hanya weekend", times: ["09:34", "09:39", "09:46", "09:55", "10:01", "10:08", "10:17", "10:24", "10:31", "10:38", "10:45", "10:50", "10:56"] },
  { ka: "704", loop: "L1", series: "EA202", times: ["10:07", "10:12", "10:19", "10:28", "10:34", "10:41", "10:50", "10:57", "11:04", "11:11", "11:18", "11:23", "11:29"] },
  { ka: "714", loop: "L2", series: "EA202", times: ["12:14", "12:19", "12:26", "12:35", "12:41", "12:48", "12:57", "13:04", "13:11", "13:18", "13:24", "13:29", "13:35"] },
  { ka: "706", loop: "L1", series: "EA202", times: ["13:57", "14:02", "14:09", "14:18", "14:24", "14:31", "14:40", "14:47", "14:54", "15:01", "15:08", "15:13", "15:19"] },
  { ka: "724F", loop: "L3", series: "205JR", notes: "Hanya weekend", times: ["14:50", "14:55", "15:02", "15:11", "15:17", "15:24", "15:33", "15:40", "15:47", "15:54", "16:00", "16:05", "16:11"] },
  { ka: "716", loop: "L2", series: "EA202", times: ["15:35", "15:40", "15:47", "15:56", "16:02", "16:09", "16:18", "16:25", "16:32", "16:39", "16:46", "16:51", "16:57"] },
  { ka: "734F", loop: "L4", series: "EA202", notes: "Hanya weekend", times: ["16:14", "16:19", "16:26", "16:43", "16:50", "16:57", "17:06", "17:14", "17:21", "17:28", "17:34", "17:39", "17:44"] },
  { ka: "708", loop: "L1", series: "EA202", times: ["17:15", "17:20", "17:27", "17:36", "17:42", "17:49", "17:58", "18:17", "18:23", "18:30", "18:36", "18:42", "18:47"] },
  { ka: "726", loop: "L3", series: "205JR", times: ["17:58", "18:06", "18:13", "18:22", "18:28", "18:35", "18:44", "18:51", "18:58", "19:05", "19:11", "19:16", "19:22"] },
  { ka: "718", loop: "L2", series: "EA202", times: ["19:08", "19:13", "19:20", "19:29", "19:36", "19:43", "19:52", "19:59", "20:06", "20:13", "20:19", "20:24", "20:30"] },
  { ka: "736", loop: "L4", series: "EA202", times: ["20:33", "20:38", "20:46", "20:55", "21:01", "21:08", "21:17", "21:24", "21:31", "21:38", "21:45", "21:50", "21:56"] },
  { ka: "710F", loop: "L1", series: "EA202", notes: "Hanya weekend", times: ["21:33", "21:41", "21:48", "21:57", "22:03", "22:10", "22:19", "22:26", "22:33", "22:40", "22:47", "22:52", "22:58"] },
  { ka: "728", loop: "L3", series: "205JR", times: ["22:55", "23:00", "23:07", "23:16", "23:22", "23:29", "23:38", "23:45", "00:04", "00:11", "00:17", "00:22", "00:28"] },
];

export const JOGJA_TRIPS: readonly JogjaTrip[] = [
  ...RAW_PL_TO_YK.map(
    (row): JogjaTrip => ({
      id: `jogja-${row.ka}`,
      trainNumber: row.ka,
      relation: "Palur - Yogyakarta",
      direction: "KE_YOGYAKARTA",
      loopCode: row.loop,
      notes: row.notes ?? null,
      trainSeries: row.series,
      carCount: 8,
      stops: PL_TO_YK_ORDER.map((stationCode, idx) => ({
        stationCode,
        departureTime: row.times[idx],
      })),
    })
  ),
  ...RAW_YK_TO_PL.map(
    (row): JogjaTrip => ({
      id: `jogja-${row.ka}`,
      trainNumber: row.ka,
      relation: "Yogyakarta - Palur",
      direction: "KE_PALUR",
      loopCode: row.loop,
      notes: row.notes ?? null,
      trainSeries: row.series,
      carCount: 8,
      stops: YK_TO_PL_ORDER.map((stationCode, idx) => ({
        stationCode,
        departureTime: row.times[idx],
      })),
    })
  ),
];