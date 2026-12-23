export type WhooshStationCode = "HLM" | "KW" | "PDL" | "TGR";
export type WhooshDirection = "KE_HALIM" | "KE_TEGALLUAR";
export type WhooshLoopCode = "L1" | "L2" | "L3" | "L4" | "L5";

export interface WhooshStationMeta {
  code: WhooshStationCode;
  name: string;
  city: string;
  alias?: string;
}

export interface WhooshStop {
  stationCode: WhooshStationCode;
  departureTime: string;
}

export interface WhooshTrip {
  id: string;
  trainNumber: string;
  relation: string;
  direction: WhooshDirection;
  loopCode: WhooshLoopCode;
  nextDuty: string;
  stopsAtKarawang: boolean;
  trainSeries: string;
  carCount: number;
  stops: WhooshStop[];
}

export const WHOOSH_STATIONS: readonly WhooshStationMeta[] = [
  {
    code: "HLM",
    name: "KCIC Halim",
    city: "Jakarta Timur",
    alias: "Jakarta • LRT Jabodebek",
  },
  {
    code: "KW",
    name: "KCIC Karawang",
    city: "Karawang",
    alias: "Jawa Barat",
  },
  {
    code: "PDL",
    name: "KCIC Padalarang",
    city: "Bandung Barat",
    alias: "KA Feeder ke Stasiun Bandung",
  },
  {
    code: "TGR",
    name: "KCIC Tegalluar Summarecon",
    city: "Kab. Bandung",
    alias: "Bandung Timur • Depo",
  },
];

export const WHOOSH_STATION_MAP: Record<WhooshStationCode, WhooshStationMeta> =
  WHOOSH_STATIONS.reduce(
    (acc, st) => {
      acc[st.code] = st;
      return acc;
    },
    {} as Record<WhooshStationCode, WhooshStationMeta>
  );

export const WHOOSH_LOOP_COLORS: Record<WhooshLoopCode, string> = {
  L1: "#dc2626",
  L2: "#0284c7",
  L3: "#059669",
  L4: "#7c3aed",
  L5: "#d97706",
};

interface RawKeHalim {
  ka: string;
  tgr: string;
  pdl: string;
  kw: string | null;
  hlm: string;
  nextDuty: string;
  loop: WhooshLoopCode;
}

interface RawKeTegalluar {
  ka: string;
  hlm: string;
  kw: string | null;
  pdl: string;
  tgr: string;
  nextDuty: string;
  loop: WhooshLoopCode;
}

const RAW_KE_HALIM: readonly RawKeHalim[] = [
  { ka: "G1004", tgr: "06:05", pdl: "06:23", kw: null, hlm: "06:52", nextDuty: "Ke KA G1007", loop: "L1" },
  { ka: "G1006", tgr: "06:35", pdl: "06:53", kw: "07:14", hlm: "07:29", nextDuty: "Ke KA G1009", loop: "L2" },
  { ka: "G1008", tgr: "07:05", pdl: "07:23", kw: null, hlm: "07:52", nextDuty: "Ke KA G1011", loop: "L4" },
  { ka: "G1010", tgr: "07:35", pdl: "07:53", kw: "08:14", hlm: "08:29", nextDuty: "Ke KA G1013", loop: "L5" },
  { ka: "G1012", tgr: "08:05", pdl: "08:23", kw: null, hlm: "08:52", nextDuty: "Ke KA G1015", loop: "L3" },
  { ka: "G1014", tgr: "08:35", pdl: "08:53", kw: "09:14", hlm: "09:29", nextDuty: "Ke KA G1017", loop: "L1" },
  { ka: "G1016", tgr: "09:05", pdl: "09:23", kw: null, hlm: "09:52", nextDuty: "Ke KA G1019", loop: "L2" },
  { ka: "G1018", tgr: "09:35", pdl: "09:53", kw: "10:14", hlm: "10:29", nextDuty: "Ke KA G1021", loop: "L4" },
  { ka: "G1020", tgr: "10:05", pdl: "10:23", kw: null, hlm: "10:52", nextDuty: "Ke KA G1023", loop: "L5" },
  { ka: "G1022", tgr: "10:35", pdl: "10:53", kw: "11:14", hlm: "11:29", nextDuty: "Ke KA G1025", loop: "L3" },
  { ka: "G1024", tgr: "11:05", pdl: "11:23", kw: null, hlm: "11:52", nextDuty: "Ke KA G1027", loop: "L1" },
  { ka: "G1026", tgr: "11:35", pdl: "11:53", kw: "12:14", hlm: "12:29", nextDuty: "Ke KA G1029", loop: "L2" },
  { ka: "G1028", tgr: "12:05", pdl: "12:23", kw: null, hlm: "12:52", nextDuty: "Ke KA G1031", loop: "L4" },
  { ka: "G1030", tgr: "12:35", pdl: "12:53", kw: "13:14", hlm: "13:29", nextDuty: "Ke KA G1033", loop: "L5" },
  { ka: "G1032", tgr: "13:05", pdl: "13:23", kw: null, hlm: "13:52", nextDuty: "Ke KA G1035", loop: "L3" },
  { ka: "G1034", tgr: "13:35", pdl: "13:53", kw: "14:14", hlm: "14:29", nextDuty: "Ke KA G1037", loop: "L1" },
  { ka: "G1036", tgr: "14:05", pdl: "14:23", kw: null, hlm: "14:52", nextDuty: "Ke KA G1039", loop: "L2" },
  { ka: "G1038", tgr: "14:35", pdl: "14:53", kw: "15:14", hlm: "15:29", nextDuty: "Ke KA G1041", loop: "L4" },
  { ka: "G1040", tgr: "15:05", pdl: "15:23", kw: null, hlm: "15:52", nextDuty: "Ke KA G1043", loop: "L5" },
  { ka: "G1042", tgr: "15:35", pdl: "15:53", kw: "16:14", hlm: "16:29", nextDuty: "Ke KA G1045", loop: "L3" },
  { ka: "G1044", tgr: "16:05", pdl: "16:23", kw: null, hlm: "16:52", nextDuty: "Ke KA G1047", loop: "L1" },
  { ka: "G1046", tgr: "16:35", pdl: "16:53", kw: "17:14", hlm: "17:29", nextDuty: "Ke KA G1049", loop: "L2" },
  { ka: "G1048", tgr: "17:05", pdl: "17:23", kw: null, hlm: "17:52", nextDuty: "Ke KA G1051", loop: "L4" },
  { ka: "G1050", tgr: "17:35", pdl: "17:53", kw: "18:14", hlm: "18:29", nextDuty: "Ke KA G1053", loop: "L5" },
  { ka: "G1052", tgr: "18:05", pdl: "18:23", kw: null, hlm: "18:52", nextDuty: "Ke KA G1055", loop: "L3" },
  { ka: "G1054", tgr: "18:35", pdl: "18:53", kw: "19:14", hlm: "19:29", nextDuty: "Ke KA G1057", loop: "L1" },
  { ka: "G1056", tgr: "19:05", pdl: "19:23", kw: null, hlm: "19:52", nextDuty: "Ke KA G1059", loop: "L2" },
  { ka: "G1058", tgr: "19:35", pdl: "19:53", kw: "20:14", hlm: "20:29", nextDuty: "Ke KA G1061", loop: "L4" },
  { ka: "G1060", tgr: "20:05", pdl: "20:23", kw: null, hlm: "20:52", nextDuty: "Ke KA G1063", loop: "L5" },
  { ka: "G1062", tgr: "20:35", pdl: "20:53", kw: "21:14", hlm: "21:29", nextDuty: "Stabling HLM", loop: "L3" },
  { ka: "G1064", tgr: "21:05", pdl: "21:23", kw: null, hlm: "21:52", nextDuty: "Stabling HLM", loop: "L1" },
];

const RAW_KE_TEGALLUAR: readonly RawKeTegalluar[] = [
  { ka: "G1005", hlm: "07:00", kw: null, pdl: "07:33", tgr: "07:47", nextDuty: "Ke KA G1012", loop: "L3" },
  { ka: "G1007", hlm: "07:25", kw: "07:42", pdl: "08:05", tgr: "08:19", nextDuty: "Ke KA G1014", loop: "L1" },
  { ka: "G1009", hlm: "08:00", kw: null, pdl: "08:33", tgr: "08:47", nextDuty: "Ke KA G1016", loop: "L2" },
  { ka: "G1011", hlm: "08:25", kw: "08:42", pdl: "09:05", tgr: "09:19", nextDuty: "Ke KA G1018", loop: "L4" },
  { ka: "G1013", hlm: "09:00", kw: null, pdl: "09:33", tgr: "09:47", nextDuty: "Ke KA G1020", loop: "L5" },
  { ka: "G1015", hlm: "09:25", kw: "09:42", pdl: "10:05", tgr: "10:19", nextDuty: "Ke KA G1022", loop: "L3" },
  { ka: "G1017", hlm: "10:00", kw: null, pdl: "10:33", tgr: "10:47", nextDuty: "Ke KA G1024", loop: "L1" },
  { ka: "G1019", hlm: "10:25", kw: "10:42", pdl: "11:05", tgr: "11:19", nextDuty: "Ke KA G1026", loop: "L2" },
  { ka: "G1021", hlm: "11:00", kw: null, pdl: "11:33", tgr: "11:47", nextDuty: "Ke KA G1028", loop: "L4" },
  { ka: "G1023", hlm: "11:25", kw: "11:42", pdl: "12:05", tgr: "12:19", nextDuty: "Ke KA G1030", loop: "L5" },
  { ka: "G1025", hlm: "12:00", kw: null, pdl: "12:33", tgr: "12:47", nextDuty: "Ke KA G1032", loop: "L3" },
  { ka: "G1027", hlm: "12:25", kw: "12:42", pdl: "13:05", tgr: "13:19", nextDuty: "Ke KA G1034", loop: "L1" },
  { ka: "G1029", hlm: "13:00", kw: null, pdl: "13:33", tgr: "13:47", nextDuty: "Ke KA G1036", loop: "L2" },
  { ka: "G1031", hlm: "13:25", kw: "13:42", pdl: "14:05", tgr: "14:19", nextDuty: "Ke KA G1038", loop: "L4" },
  { ka: "G1033", hlm: "14:00", kw: null, pdl: "14:33", tgr: "14:47", nextDuty: "Ke KA G1040", loop: "L5" },
  { ka: "G1035", hlm: "14:25", kw: "14:42", pdl: "15:05", tgr: "15:19", nextDuty: "Ke KA G1042", loop: "L3" },
  { ka: "G1037", hlm: "15:00", kw: null, pdl: "15:33", tgr: "15:47", nextDuty: "Ke KA G1044", loop: "L1" },
  { ka: "G1039", hlm: "15:25", kw: "15:42", pdl: "16:05", tgr: "16:19", nextDuty: "Ke KA G1046", loop: "L2" },
  { ka: "G1041", hlm: "16:00", kw: null, pdl: "16:33", tgr: "16:47", nextDuty: "Ke KA G1048", loop: "L4" },
  { ka: "G1043", hlm: "16:25", kw: "16:42", pdl: "17:05", tgr: "17:19", nextDuty: "Ke KA G1050", loop: "L5" },
  { ka: "G1045", hlm: "17:00", kw: null, pdl: "17:33", tgr: "17:47", nextDuty: "Ke KA G1052", loop: "L3" },
  { ka: "G1047", hlm: "17:25", kw: "17:42", pdl: "18:05", tgr: "18:19", nextDuty: "Ke KA G1054", loop: "L1" },
  { ka: "G1049", hlm: "18:00", kw: null, pdl: "18:33", tgr: "18:47", nextDuty: "Ke KA G1056", loop: "L2" },
  { ka: "G1051", hlm: "18:25", kw: "18:42", pdl: "19:05", tgr: "19:19", nextDuty: "Ke KA G1058", loop: "L4" },
  { ka: "G1053", hlm: "19:00", kw: null, pdl: "19:33", tgr: "19:47", nextDuty: "Ke KA G1060", loop: "L5" },
  { ka: "G1055", hlm: "19:25", kw: "19:42", pdl: "20:05", tgr: "20:19", nextDuty: "Ke KA G1062", loop: "L3" },
  { ka: "G1057", hlm: "20:00", kw: null, pdl: "20:33", tgr: "20:47", nextDuty: "Ke KA G1064", loop: "L1" },
  { ka: "G1059", hlm: "20:25", kw: "20:42", pdl: "21:05", tgr: "21:19", nextDuty: "Masuk Depo TGR", loop: "L2" },
  { ka: "G1061", hlm: "21:00", kw: null, pdl: "21:33", tgr: "21:47", nextDuty: "Masuk Depo TGR", loop: "L4" },
  { ka: "G1063", hlm: "21:25", kw: "21:42", pdl: "22:05", tgr: "22:19", nextDuty: "Masuk Depo TGR", loop: "L5" },
];

export const WHOOSH_TRIPS: readonly WhooshTrip[] = [
  ...RAW_KE_HALIM.map((row): WhooshTrip => {
    const stops: WhooshStop[] = [
      { stationCode: "TGR", departureTime: row.tgr },
      { stationCode: "PDL", departureTime: row.pdl },
    ];
    if (row.kw) {
      stops.push({ stationCode: "KW", departureTime: row.kw });
    }
    stops.push({ stationCode: "HLM", departureTime: row.hlm });

    return {
      id: `whoosh-${row.ka}`,
      trainNumber: row.ka,
      relation: "Tegalluar Summarecon - Halim",
      direction: "KE_HALIM",
      loopCode: row.loop,
      nextDuty: row.nextDuty,
      stopsAtKarawang: Boolean(row.kw),
      trainSeries: "KCIC400AF",
      carCount: 8,
      stops,
    };
  }),
  ...RAW_KE_TEGALLUAR.map((row): WhooshTrip => {
    const stops: WhooshStop[] = [
      { stationCode: "HLM", departureTime: row.hlm },
    ];
    if (row.kw) {
      stops.push({ stationCode: "KW", departureTime: row.kw });
    }
    stops.push(
      { stationCode: "PDL", departureTime: row.pdl },
      { stationCode: "TGR", departureTime: row.tgr }
    );

    return {
      id: `whoosh-${row.ka}`,
      trainNumber: row.ka,
      relation: "Halim - Tegalluar Summarecon",
      direction: "KE_TEGALLUAR",
      loopCode: row.loop,
      nextDuty: row.nextDuty,
      stopsAtKarawang: Boolean(row.kw),
      trainSeries: "KCIC400AF",
      carCount: 8,
      stops,
    };
  }),
];