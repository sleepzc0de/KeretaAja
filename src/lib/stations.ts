export type KrlLine =
  | "CIKARANG"
  | "BOGOR"
  | "RANGKASBITUNG"
  | "TANGERANG"
  | "TANJUNG_PRIOK";

export type StationCorridor =
  | "TRANSIT"
  | "CIKARANG"
  | "BOGOR"
  | "RANGKASBITUNG"
  | "TANGERANG"
  | "TANJUNG_PRIOK";

export interface StationDef {
  code: string;
  name: string;
  corridor: StationCorridor;
  lines: readonly KrlLine[];
  sortOrder: number;
}

export const STATIONS: readonly StationDef[] = [
  // Stasiun Transit
  {
    code: "MRI",
    name: "Manggarai",
    corridor: "TRANSIT",
    lines: ["CIKARANG", "BOGOR", "RANGKASBITUNG", "TANGERANG"],
    sortOrder: 1,
  },
  {
    code: "THB",
    name: "Tanah Abang",
    corridor: "TRANSIT",
    lines: ["CIKARANG", "RANGKASBITUNG", "TANGERANG"],
    sortOrder: 2,
  },
  {
    code: "DU",
    name: "Duri",
    corridor: "TRANSIT",
    lines: ["CIKARANG", "RANGKASBITUNG", "TANGERANG"],
    sortOrder: 3,
  },
  {
    code: "JNG",
    name: "Jatinegara",
    corridor: "TRANSIT",
    lines: ["CIKARANG"],
    sortOrder: 4,
  },
  {
    code: "KPB",
    name: "Kampung Bandan",
    corridor: "TRANSIT",
    lines: ["CIKARANG", "TANJUNG_PRIOK"],
    sortOrder: 5,
  },
  {
    code: "JAKK",
    name: "Jakarta Kota",
    corridor: "TRANSIT",
    lines: ["BOGOR", "TANJUNG_PRIOK"],
    sortOrder: 6,
  },

  // Lin Cikarang
  {
    code: "CKR",
    name: "Cikarang",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 11,
  },
  {
    code: "TLM",
    name: "Telagamurni",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 12,
  },
  {
    code: "CIT",
    name: "Cibitung",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 13,
  },
  {
    code: "TB",
    name: "Tambun",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 14,
  },
  {
    code: "BKST",
    name: "Bekasi Timur",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 15,
  },
  {
    code: "BKS",
    name: "Bekasi",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 16,
  },
  {
    code: "KRI",
    name: "Kranji",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 17,
  },
  {
    code: "CUK",
    name: "Cakung",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 18,
  },
  {
    code: "KLDB",
    name: "Klender Baru",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 19,
  },
  {
    code: "BUA",
    name: "Buaran",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 20,
  },
  {
    code: "KLD",
    name: "Klender",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 21,
  },
  {
    code: "MTR",
    name: "Matraman",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 22,
  },
  {
    code: "SUD",
    name: "Sudirman",
    corridor: "CIKARANG",
    lines: ["CIKARANG", "RANGKASBITUNG", "TANGERANG"],
    sortOrder: 23,
  },
  {
    code: "SUDB",
    name: "Sudirmanbaru",
    corridor: "CIKARANG",
    lines: ["CIKARANG", "RANGKASBITUNG", "TANGERANG"],
    sortOrder: 24,
  },
  {
    code: "KAT",
    name: "Karet",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 25,
  },
  {
    code: "AK",
    name: "Angke",
    corridor: "CIKARANG",
    lines: ["CIKARANG", "RANGKASBITUNG"],
    sortOrder: 26,
  },
  {
    code: "RJW",
    name: "Rajawali",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 27,
  },
  {
    code: "KMO",
    name: "Kemayoran",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 28,
  },
  {
    code: "PSE",
    name: "Pasar Senen",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 29,
  },
  {
    code: "GST",
    name: "Gang Sentiong",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 30,
  },
  {
    code: "KMT",
    name: "Kramat",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 31,
  },
  {
    code: "POK",
    name: "Pondok Jati",
    corridor: "CIKARANG",
    lines: ["CIKARANG"],
    sortOrder: 32,
  },

  // Lin Bogor & Nambo
  {
    code: "JAY",
    name: "Jayakarta",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 102,
  },
  {
    code: "MGB",
    name: "Mangga Besar",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 103,
  },
  {
    code: "SW",
    name: "Sawah Besar",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 104,
  },
  {
    code: "JUA",
    name: "Juanda",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 105,
  },
  {
    code: "GDD",
    name: "Gondangdia",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 106,
  },
  {
    code: "CKI",
    name: "Cikini",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 107,
  },
  {
    code: "TEB",
    name: "Tebet",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 108,
  },
  {
    code: "CW",
    name: "Cawang",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 109,
  },
  {
    code: "DRN",
    name: "Duren Kalibata",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 110,
  },
  {
    code: "PSMB",
    name: "Pasar Minggu Baru",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 111,
  },
  {
    code: "PSM",
    name: "Pasar Minggu",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 112,
  },
  {
    code: "TNT",
    name: "Tanjung Barat",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 113,
  },
  {
    code: "LNA",
    name: "Lenteng Agung",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 114,
  },
  {
    code: "UP",
    name: "Universitas Pancasila",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 115,
  },
  {
    code: "UI",
    name: "Universitas Indonesia",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 116,
  },
  {
    code: "POC",
    name: "Pondok Cina",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 117,
  },
  {
    code: "DPB",
    name: "Depok Baru",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 118,
  },
  {
    code: "DP",
    name: "Depok",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 119,
  },
  {
    code: "CTA",
    name: "Citayam",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 120,
  },
  {
    code: "BJD",
    name: "Bojong Gede",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 121,
  },
  {
    code: "CLT",
    name: "Cilebut",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 122,
  },
  {
    code: "BOO",
    name: "Bogor",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 123,
  },
  {
    code: "PDRG",
    name: "Pondok Rajeg",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 124,
  },
  {
    code: "CBN",
    name: "Cibinong",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 125,
  },
  {
    code: "NMO",
    name: "Nambo",
    corridor: "BOGOR",
    lines: ["BOGOR"],
    sortOrder: 126,
  },

  // Lin Rangkasbitung
  {
    code: "RK",
    name: "Rangkasbitung",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 201,
  },
  {
    code: "CTR",
    name: "Citeras",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 202,
  },
  {
    code: "MJ",
    name: "Maja",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 203,
  },
  {
    code: "CKY",
    name: "Cikoya",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 204,
  },
  {
    code: "TGS",
    name: "Tigaraksa",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 205,
  },
  {
    code: "TEJ",
    name: "Tenjo",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 206,
  },
  {
    code: "DAR",
    name: "Daru",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 207,
  },
  {
    code: "CJT",
    name: "Cilejit",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 208,
  },
  {
    code: "PRP",
    name: "Parung Panjang",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 209,
  },
  {
    code: "JTK",
    name: "Jatake",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 210,
  },
  {
    code: "CC",
    name: "Cicayur",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 211,
  },
  {
    code: "CSK",
    name: "Cisauk",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 212,
  },
  {
    code: "SRP",
    name: "Serpong",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 213,
  },
  {
    code: "RU",
    name: "Rawabuntu",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 214,
  },
  {
    code: "SDM",
    name: "Sudimara",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 215,
  },
  {
    code: "JMU",
    name: "Jurangmangu",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 216,
  },
  {
    code: "PDJ",
    name: "Pondokranji",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 217,
  },
  {
    code: "KBY",
    name: "Kebayoran",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 218,
  },
  {
    code: "PLM",
    name: "Palmerah",
    corridor: "RANGKASBITUNG",
    lines: ["RANGKASBITUNG"],
    sortOrder: 219,
  },

  // Lin Tangerang
  {
    code: "TNG",
    name: "Tangerang",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 301,
  },
  {
    code: "THI",
    name: "Tanah Tinggi",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 302,
  },
  {
    code: "BPR",
    name: "Batuceper",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 303,
  },
  {
    code: "PI",
    name: "Poris",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 304,
  },
  {
    code: "KDS",
    name: "Kalideres",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 305,
  },
  {
    code: "RW",
    name: "Rawabuaya",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 306,
  },
  {
    code: "BOI",
    name: "Bojongindah",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 307,
  },
  {
    code: "TKO",
    name: "Taman Kota",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 308,
  },
  {
    code: "PSG",
    name: "Pesing",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 309,
  },
  {
    code: "GRG",
    name: "Grogol",
    corridor: "TANGERANG",
    lines: ["TANGERANG"],
    sortOrder: 310,
  },

  // Lin Tanjung Priok
  {
    code: "TPK",
    name: "Tanjung Priok",
    corridor: "TANJUNG_PRIOK",
    lines: ["TANJUNG_PRIOK"],
    sortOrder: 401,
  },
  {
    code: "JIS",
    name: "JIS",
    corridor: "TANJUNG_PRIOK",
    lines: ["TANJUNG_PRIOK"],
    sortOrder: 402,
  },
  {
    code: "AC",
    name: "Ancol",
    corridor: "TANJUNG_PRIOK",
    lines: ["TANJUNG_PRIOK"],
    sortOrder: 403,
  },
] as const;

export const STATION_MAP: Record<string, string> = Object.fromEntries(
  STATIONS.map((s) => [s.code, s.name])
);

export function getStationsByLine(line: "ALL" | KrlLine): StationDef[] {
  const list =
    line === "ALL"
      ? [...STATIONS]
      : STATIONS.filter((s) => s.lines.includes(line));
  return list.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function isStationInLine(code: string, line: KrlLine): boolean {
  const station = STATIONS.find((s) => s.code === code);
  if (!station) return false;
  return station.lines.includes(line);
}