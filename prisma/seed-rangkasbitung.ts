import "dotenv/config";
import { prisma } from "../src/lib/prisma";

interface RangkasRow {
  trainNumber: string;
  relation: string;
  direction: "KE_JAKARTA" | "KE_RANGKASBITUNG";
  ketCode: string;
  notes: string | null;
  times: string;
}

const RKS_STATIONS = [
  { code: "RK", name: "Rangkasbitung", corridor: "RANGKASBITUNG", sortOrder: 201 },
  { code: "CTR", name: "Citeras", corridor: "RANGKASBITUNG", sortOrder: 202 },
  { code: "MJ", name: "Maja", corridor: "RANGKASBITUNG", sortOrder: 203 },
  { code: "CKY", name: "Cikoya", corridor: "RANGKASBITUNG", sortOrder: 204 },
  { code: "TGS", name: "Tigaraksa", corridor: "RANGKASBITUNG", sortOrder: 205 },
  { code: "TEJ", name: "Tenjo", corridor: "RANGKASBITUNG", sortOrder: 206 },
  { code: "DAR", name: "Daru", corridor: "RANGKASBITUNG", sortOrder: 207 },
  { code: "CJT", name: "Cilejit", corridor: "RANGKASBITUNG", sortOrder: 208 },
  { code: "PRP", name: "Parung Panjang", corridor: "RANGKASBITUNG", sortOrder: 209 },
  { code: "JTK", name: "Jatake", corridor: "RANGKASBITUNG", sortOrder: 210 },
  { code: "CC", name: "Cicayur", corridor: "RANGKASBITUNG", sortOrder: 211 },
  { code: "CSK", name: "Cisauk", corridor: "RANGKASBITUNG", sortOrder: 212 },
  { code: "SRP", name: "Serpong", corridor: "RANGKASBITUNG", sortOrder: 213 },
  { code: "RU", name: "Rawabuntu", corridor: "RANGKASBITUNG", sortOrder: 214 },
  { code: "SDM", name: "Sudimara", corridor: "RANGKASBITUNG", sortOrder: 215 },
  { code: "JMU", name: "Jurangmangu", corridor: "RANGKASBITUNG", sortOrder: 216 },
  { code: "PDJ", name: "Pondokranji", corridor: "RANGKASBITUNG", sortOrder: 217 },
  { code: "KBY", name: "Kebayoran", corridor: "RANGKASBITUNG", sortOrder: 218 },
  { code: "PLM", name: "Palmerah", corridor: "RANGKASBITUNG", sortOrder: 219 },
  { code: "MRI", name: "Manggarai", corridor: "TRANSIT", sortOrder: 1 },
  { code: "SUD", name: "Sudirman", corridor: "CIKARANG", sortOrder: 23 },
  { code: "SUDB", name: "Sudirmanbaru", corridor: "CIKARANG", sortOrder: 24 },
  { code: "THB", name: "Tanah Abang", corridor: "TRANSIT", sortOrder: 2 },
  { code: "DU", name: "Duri", corridor: "TRANSIT", sortOrder: 3 },
  { code: "AK", name: "Angke", corridor: "CIKARANG", sortOrder: 26 },
] as const;

const EXISTING_SHARED_CODES = new Set(["MRI", "SUD", "SUDB", "THB", "DU", "AK"]);

// Urutan stasiun arah timur (RK -> THB) dan arah barat (THB -> RK)
const RKS_EAST_ORDER = [
  "RK",
  "CTR",
  "MJ",
  "CKY",
  "TGS",
  "TEJ",
  "DAR",
  "CJT",
  "PRP",
  "JTK",
  "CC",
  "CSK",
  "SRP",
  "RU",
  "SDM",
  "JMU",
  "PDJ",
  "KBY",
  "PLM",
  "THB",
];

const RKS_WEST_ORDER = [...RKS_EAST_ORDER].reverse();

// Urutan khusus KA 5733 (MRI - AK)
const MRI_AK_ORDER = ["MRI", "SUD", "SUDB", "THB", "DU", "AK"];

// 105 KA Arah Tanah Abang / Jakarta (nomor ganjil)
const RANGKAS_EAST_ROWS: RangkasRow[] = [
  { trainNumber: "1607", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "03.45 03.50 03.52 03.57 04.02 04.05 04.11 04.14 04.18 04.26 04.32 04.37" },
  { trainNumber: "1615", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "03.55 04.08 04.17 04.20 04.25 04.29 04.35 04.39 04.47 04.52 04.53 04.59 05.04 05.07 05.13 05.16 05.20 05.28 05.34 05.39" },
  { trainNumber: "1619", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L16", notes: null, times: "04.14 04.27 04.36 04.39 04.44 04.48 04.54 04.58 05.06 05.11 05.13 05.18 05.23 05.26 05.32 05.35 05.39 05.47 05.53 05.58" },
  { trainNumber: "1611", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "04.18 04.23 04.25 04.30 04.35 04.38 04.44 04.47 04.51 04.59 05.05 05.10" },
  { trainNumber: "1609", relation: "SRP - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "04.21 04.24 04.31 04.34 04.38 04.46 04.52 04.57" },
  { trainNumber: "1613", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "04.30 04.35 04.37 04.42 04.47 04.50 04.56 04.59 05.03 05.11 05.17 05.22" },
  { trainNumber: "1623", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "04.34 04.47 04.56 04.59 05.04 05.08 05.14 05.18 05.26 05.31 05.33 05.38 05.43 05.46 05.52 05.55 05.59 06.07 06.13 06.18" },
  { trainNumber: "1621F", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: "Batal Sab/Min/Libur", times: "04.53 04.57 05.04 05.08 05.16 05.21 05.23 05.28 05.33 05.36 05.42 05.45 05.49 05.57 06.04 06.09" },
  { trainNumber: "1627", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L18", notes: null, times: "04.54 05.07 05.16 05.19 05.24 05.28 05.34 05.38 05.46 05.51 05.53 05.58 06.03 06.06 06.12 06.15 06.19 06.27 06.33 06.38" },
  { trainNumber: "1617", relation: "SRP - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "05.13 05.16 05.23 05.26 05.30 05.38 05.44 05.49" },
  { trainNumber: "1631", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L2", notes: null, times: "05.14 05.27 05.36 05.39 05.44 05.48 05.54 05.58 06.06 06.11 06.13 06.18 06.23 06.26 06.32 06.35 06.39 06.47 06.53 06.58" },
  { trainNumber: "1635", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L7", notes: null, times: "05.34 05.47 05.56 05.59 06.04 06.08 06.14 06.18 06.26 06.31 06.33 06.38 06.43 06.46 06.52 06.55 06.59 07.07 07.13 07.18" },
  { trainNumber: "1625F", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L11", notes: "Batal Sab/Min/Libur", times: "05.36 05.41 05.43 05.48 05.53 05.56 06.02 06.05 06.09 06.17 06.23 06.28" },
  { trainNumber: "1639", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L8", notes: null, times: "05.54 06.07 06.16 06.19 06.24 06.28 06.34 06.38 06.46 06.51 06.53 06.58 07.03 07.06 07.12 07.15 07.19 07.27 07.33 07.38" },
  { trainNumber: "1633F", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L9", notes: "Batal Sab/Min/Libur", times: "05.54 05.58 06.04 06.08 06.16 06.21 06.23 06.28 06.33 06.36 06.42 06.45 06.49 06.57 07.03 07.08" },
  { trainNumber: "1629", relation: "SRP - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "06.12 06.15 06.22 06.25 06.29 06.37 06.43 06.48" },
  { trainNumber: "1643", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L13", notes: null, times: "06.14 06.27 06.36 06.39 06.44 06.48 06.54 06.58 07.06 07.11 07.13 07.18 07.23 07.26 07.32 07.35 07.39 07.47 07.53 07.58" },
  { trainNumber: "1637", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L10", notes: null, times: "06.36 06.41 06.43 06.48 06.53 06.56 07.02 07.05 07.09 07.17 07.23 07.28" },
  { trainNumber: "1647", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "06.40 06.53 07.02 07.05 07.10 07.14 07.20 07.24 07.32 07.37 07.39 07.44 07.49 07.52 07.58 08.01 08.05 08.13 08.19 08.24" },
  { trainNumber: "1645", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "06.56 07.00 07.06 07.10 07.18 07.23 07.25 07.30 07.35 07.38 07.44 07.47 07.51 07.59 08.05 08.10" },
  { trainNumber: "1651", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "07.01 07.14 07.23 07.26 07.31 07.35 07.41 07.45 07.53 07.58 08.00 08.05 08.10 08.13 08.19 08.22 08.26 08.34 08.40 08.45" },
  { trainNumber: "1641F", relation: "SRP - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: "Batal Sab/Min/Libur", times: "07.12 07.15 07.21 07.24 07.28 07.36 07.42 07.47" },
  { trainNumber: "1655", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "07.21 07.34 07.43 07.46 07.51 07.55 08.01 08.05 08.13 08.18 08.20 08.25 08.30 08.33 08.39 08.42 08.46 08.54 09.01 09.06" },
  { trainNumber: "1653", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "07.40 07.44 07.51 07.55 08.03 08.08 08.10 08.15 08.20 08.23 08.29 08.32 08.36 08.44 08.50 08.55" },
  { trainNumber: "1659", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "07.41 07.54 08.03 08.06 08.11 08.15 08.21 08.25 08.33 08.38 08.40 08.45 08.50 08.53 08.59 09.02 09.06 09.14 09.20 09.25" },
  { trainNumber: "1649", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L11", notes: null, times: "07.43 07.48 07.50 07.55 08.00 08.03 08.09 08.12 08.16 08.24 08.31 08.36" },
  { trainNumber: "1663", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L16", notes: null, times: "08.01 08.14 08.23 08.26 08.31 08.35 08.41 08.45 08.53 08.58 09.00 09.05 09.10 09.13 09.19 09.22 09.26 09.34 09.40 09.45" },
  { trainNumber: "1661", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "08.21 08.25 08.31 08.35 08.43 08.48 08.50 08.55 09.00 09.03 09.09 09.12 09.16 09.24 09.31 09.36" },
  { trainNumber: "1667", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "08.22 08.35 08.44 08.47 08.52 08.56 09.02 09.06 09.14 09.19 09.21 09.26 09.31 09.34 09.40 09.43 09.47 09.55 10.01 10.06" },
  { trainNumber: "1657F", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L9", notes: "Batal Sab/Min/Libur", times: "08.23 08.28 08.30 08.35 08.40 08.43 08.49 08.52 08.56 09.04 09.10 09.15" },
  { trainNumber: "1671", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L18", notes: null, times: "08.42 08.55 09.04 09.07 09.12 09.16 09.22 09.26 09.34 09.39 09.41 09.46 09.51 09.54 10.00 10.03 10.07 10.15 10.21 10.26" },
  { trainNumber: "1669", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L10", notes: null, times: "09.02 09.06 09.12 09.16 09.24 09.29 09.31 09.36 09.41 09.44 09.50 09.53 09.57 10.05 10.11 10.16" },
  { trainNumber: "1675", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L2", notes: null, times: "09.04 09.17 09.26 09.29 09.34 09.38 09.44 09.48 09.56 10.01 10.03 10.08 10.13 10.16 10.22 10.25 10.29 10.37 10.43 10.48" },
  { trainNumber: "1665", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "09.04 09.09 09.11 09.16 09.21 09.24 09.30 09.33 09.37 09.45 09.51 09.56" },
  { trainNumber: "1679", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L7", notes: null, times: "09.24 09.37 09.46 09.49 09.54 09.58 10.04 10.08 10.16 10.21 10.23 10.28 10.33 10.36 10.42 10.45 10.49 10.57 11.03 11.08" },
  { trainNumber: "1681", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L8", notes: null, times: "09.42 09.55 10.04 10.07 10.12 10.16 10.22 10.26 10.34 10.39 10.41 10.46 10.51 10.54 11.00 11.03 11.07 11.15 11.21 11.26" },
  { trainNumber: "1677", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "09.44 09.48 09.54 09.58 10.06 10.11 10.13 10.18 10.23 10.26 10.32 10.35 10.39 10.47 10.53 10.58" },
  { trainNumber: "1673", relation: "PRP - SRP", direction: "KE_JAKARTA", ketCode: "L11", notes: null, times: "09.46 09.51 09.53 09.58 10.03" },
  { trainNumber: "1685", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L13", notes: null, times: "10.08 10.21 10.30 10.33 10.38 10.42 10.48 10.52 11.00 11.05 11.07 11.12 11.17 11.20 11.26 11.29 11.33 11.41 11.47 11.52" },
  { trainNumber: "1683", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "10.28 10.32 10.38 10.42 10.50 10.55 10.57 11.02 11.07 11.10 11.16 11.19 11.23 11.31 11.37 11.42" },
  { trainNumber: "1689", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "10.32 10.45 10.54 10.57 11.02 11.06 11.12 11.16 11.24 11.29 11.31 11.36 11.41 11.44 11.50 11.53 11.57 12.05 12.11 12.16" },
  { trainNumber: "1693", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "10.57 11.10 11.19 11.22 11.27 11.31 11.37 11.41 11.49 11.54 11.56 12.01 12.06 12.09 12.15 12.18 12.22 12.30 12.36 12.41" },
  { trainNumber: "1691", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "11.12 11.16 11.22 11.26 11.34 11.39 11.41 11.46 11.51 11.54 12.00 12.03 12.07 12.15 12.21 12.26" },
  { trainNumber: "1695", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "11.14 11.27 11.36 11.39 11.44 11.48 11.54 11.58 12.06 12.11 12.13 12.18 12.23 12.26 12.32 12.35 12.39 12.47 12.53 12.58" },
  { trainNumber: "1687", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "11.14 11.19 11.21 11.26 11.31 11.34 11.40 11.43 11.47 11.55 12.01 12.06" },
  { trainNumber: "1699", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "11.44 11.57 12.06 12.09 12.14 12.18 12.24 12.28 12.36 12.41 12.43 12.48 12.53 12.56 13.02 13.05 13.09 13.17 13.23 13.28" },
  { trainNumber: "1703", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "12.10 12.23 12.32 12.35 12.40 12.44 12.50 12.54 13.02 13.07 13.09 13.14 13.19 13.22 13.28 13.31 13.35 13.43 13.49 13.54" },
  { trainNumber: "1697", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "12.16 12.21 12.23 12.28 12.33 12.36 12.42 12.45 12.49 12.57 13.03 13.08" },
  { trainNumber: "1707", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L18", notes: null, times: "12.34 12.47 12.56 12.59 13.04 13.08 13.14 13.18 13.26 13.31 13.33 13.38 13.43 13.46 13.52 13.55 13.59 14.07 14.13 14.18" },
  { trainNumber: "1701", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "12.52 12.57 12.59 13.04 13.09 13.12 13.18 13.21 13.25 13.33 13.39 13.44" },
  { trainNumber: "1713", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L2", notes: null, times: "12.54 13.07 13.16 13.19 13.24 13.28 13.34 13.38 13.46 13.51 13.53 13.58 14.03 14.06 14.12 14.15 14.19 14.27 14.33 14.38" },
  { trainNumber: "1715", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L7", notes: null, times: "13.10 13.23 13.32 13.35 13.40 13.44 13.50 13.54 14.02 14.07 14.09 14.14 14.19 14.22 14.28 14.31 14.35 14.43 14.49 14.54" },
  { trainNumber: "1705", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "13.15 13.20 13.22 13.27 13.32 13.35 13.41 13.44 13.48 13.56 14.02 14.07" },
  { trainNumber: "1717", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L8", notes: null, times: "13.27 13.40 13.49 13.52 13.57 14.01 14.07 14.11 14.19 14.24 14.26 14.31 14.36 14.39 14.45 14.48 14.52 15.00 15.06 15.11" },
  { trainNumber: "1709", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "13.36 13.41 13.43 13.48 13.53 13.56 14.02 14.05 14.09 14.17 14.23 14.28" },
  { trainNumber: "1721", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L16", notes: null, times: "13.50 14.03 14.12 14.15 14.20 14.24 14.30 14.34 14.42 14.47 14.49 14.54 14.59 15.02 15.08 15.11 15.15 15.24 15.31 15.36" },
  { trainNumber: "1723", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L13", notes: null, times: "14.03 14.16 14.25 14.28 14.33 14.37 14.43 14.47 14.55 15.00 15.02 15.07 15.12 15.15 15.21 15.24 15.28 15.36 15.42 15.47" },
  { trainNumber: "5733", relation: "MRI - AK", direction: "KE_JAKARTA", ketCode: "L10", notes: null, times: "14.04 14.08 14.10 14.15 14.21 14.24" },
  { trainNumber: "1727", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "14.23 14.36 14.45 14.48 14.53 14.57 15.03 15.07 15.15 15.20 15.22 15.27 15.32 15.35 15.41 15.44 15.48 15.56 16.02 16.07" },
  { trainNumber: "1719", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "14.30 14.35 14.37 14.42 14.47 14.50 14.56 14.59 15.03 15.11 15.17 15.22" },
  { trainNumber: "1733", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "14.52 15.05 15.14 15.17 15.22 15.26 15.32 15.36 15.44 15.49 15.51 15.56 16.01 16.04 16.10 16.13 16.17 16.25 16.31 16.36" },
  { trainNumber: "1725", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "15.05 15.10 15.12 15.17 15.22 15.25 15.31 15.34 15.38 15.46 15.52 15.57" },
  { trainNumber: "1737", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "15.12 15.25 15.34 15.37 15.42 15.46 15.52 15.56 16.04 16.09 16.11 16.16 16.21 16.24 16.30 16.33 16.37 16.45 16.51 16.56" },
  { trainNumber: "1731", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L18", notes: null, times: "15.33 15.38 15.40 15.45 15.50 15.53 15.59 16.02 16.06 16.14 16.20 16.25" },
  { trainNumber: "1741", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "15.34 15.47 15.56 15.59 16.04 16.08 16.14 16.18 16.26 16.31 16.33 16.38 16.43 16.46 16.52 16.55 16.59 17.07 17.14 17.19" },
  { trainNumber: "1729", relation: "SRP - THB", direction: "KE_JAKARTA", ketCode: "L11", notes: null, times: "15.41 15.44 15.50 15.53 15.57 16.05 16.12 16.17" },
  { trainNumber: "1735", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L10", notes: null, times: "15.54 15.59 16.01 16.06 16.11 16.14 16.20 16.23 16.27 16.35 16.41 16.46" },
  { trainNumber: "1745", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "15.54 16.07 16.16 16.19 16.24 16.28 16.34 16.38 16.46 16.51 16.53 16.58 17.03 17.06 17.12 17.15 17.19 17.27 17.33 17.38" },
  { trainNumber: "1749", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "16.14 16.27 16.36 16.39 16.44 16.48 16.54 16.58 17.06 17.11 17.13 17.18 17.23 17.26 17.32 17.35 17.39 17.47 17.53 17.58" },
  { trainNumber: "1739", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L9", notes: null, times: "16.16 16.21 16.23 16.28 16.33 16.36 16.42 16.45 16.49 16.57 17.03 17.08" },
  { trainNumber: "1753", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "16.34 16.47 16.56 16.59 17.04 17.08 17.14 17.18 17.26 17.31 17.33 17.38 17.43 17.46 17.52 17.54 17.59 18.07 18.13 18.18" },
  { trainNumber: "1743", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L8", notes: null, times: "16.36 16.41 16.43 16.48 16.53 16.56 17.02 17.05 17.09 17.17 17.23 17.28" },
  { trainNumber: "1755", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L2", notes: null, times: "16.52 17.05 17.14 17.17 17.22 17.26 17.32 17.36 17.44 17.49 17.51 17.56 18.01 18.04 18.10 18.13 18.17 18.25 18.31 18.36" },
  { trainNumber: "1747", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L16", notes: null, times: "16.56 17.01 17.03 17.08 17.13 17.16 17.22 17.25 17.29 17.37 17.43 17.48" },
  { trainNumber: "1759", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L7", notes: null, times: "17.12 17.25 17.34 17.37 17.42 17.46 17.52 17.56 18.04 18.09 18.11 18.16 18.21 18.24 18.30 18.33 18.37 18.45 18.51 18.56" },
  { trainNumber: "1751", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "17.16 17.21 17.23 17.28 17.33 17.36 17.42 17.45 17.49 17.57 18.04 18.09" },
  { trainNumber: "1763", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "17.32 17.45 17.54 17.57 18.02 18.06 18.12 18.16 18.24 18.29 18.30 18.35 18.40 18.42 18.49 18.51 18.55 19.03 19.09 19.14" },
  { trainNumber: "1761", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L11", notes: null, times: "17.51 17.55 18.02 18.06 18.14 18.19 18.21 18.26 18.31 18.34 18.40 18.43 18.47 18.55 19.01 19.06" },
  { trainNumber: "1767", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L13", notes: null, times: "17.52 18.05 18.14 18.17 18.22 18.26 18.32 18.36 18.44 18.49 18.51 18.56 19.01 19.04 19.10 19.13 19.17 19.25 19.31 19.36" },
  { trainNumber: "1757", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "17.54 17.59 18.01 18.05 18.10 18.12 18.19 18.21 18.26 18.34 18.40 18.45" },
  { trainNumber: "1771", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "18.12 18.25 18.34 18.37 18.42 18.46 18.52 18.56 19.04 19.09 19.11 19.16 19.21 19.24 19.30 19.33 19.37 19.45 19.51 19.56" },
  { trainNumber: "1769", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "18.31 18.35 18.42 18.46 18.54 18.59 19.01 19.06 19.11 19.14 19.20 19.23 19.27 19.35 19.41 19.46" },
  { trainNumber: "1775", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L18", notes: null, times: "18.32 18.45 18.54 18.57 19.02 19.06 19.12 19.16 19.24 19.29 19.31 19.36 19.41 19.44 19.50 19.53 19.57 20.05 20.11 20.16" },
  { trainNumber: "1765", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "18.34 18.39 18.41 18.46 18.51 18.54 19.00 19.03 19.07 19.15 19.21 19.26" },
  { trainNumber: "1779", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L10", notes: null, times: "18.52 19.05 19.14 19.17 19.22 19.26 19.32 19.36 19.44 19.49 19.51 19.56 20.01 20.04 20.10 20.13 20.17 20.25 20.31 20.36" },
  { trainNumber: "1777", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "19.11 19.15 19.22 19.26 19.34 19.39 19.41 19.46 19.51 19.54 20.00 20.03 20.07 20.15 20.21 20.26" },
  { trainNumber: "1783", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L9", notes: null, times: "19.13 19.26 19.35 19.38 19.43 19.47 19.53 19.57 20.05 20.10 20.12 20.17 20.22 20.25 20.31 20.34 20.38 20.46 20.52 20.57" },
  { trainNumber: "1773", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "19.14 19.19 19.21 19.26 19.31 19.34 19.40 19.43 19.47 19.55 20.01 20.06" },
  { trainNumber: "1787", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L8", notes: null, times: "19.34 19.47 19.56 19.59 20.04 20.08 20.14 20.18 20.26 20.31 20.33 20.38 20.43 20.46 20.52 20.55 20.59 21.07 21.13 21.18" },
  { trainNumber: "1781", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "19.54 19.59 20.01 20.06 20.11 20.14 20.20 20.23 20.27 20.35 20.41 20.46" },
  { trainNumber: "1789", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L16", notes: null, times: "19.54 20.07 20.16 20.19 20.24 20.28 20.34 20.38 20.46 20.51 20.53 20.58 21.03 21.06 21.12 21.15 21.19 21.27 21.33 21.38" },
  { trainNumber: "1791", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L17", notes: null, times: "20.12 20.25 20.34 20.37 20.42 20.46 20.52 20.56 21.04 21.09 21.11 21.16 21.21 21.24 21.30 21.33 21.37 21.45 21.51 21.56" },
  { trainNumber: "1785", relation: "PRP - THB", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "20.15 20.20 20.22 20.27 20.32 20.35 20.41 20.44 20.48 20.56 21.02 21.07" },
  { trainNumber: "1795", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L2", notes: null, times: "20.38 20.51 21.00 21.03 21.08 21.12 21.18 21.22 21.30 21.35 21.37 21.42 21.47 21.50 21.56 21.59 22.03 22.11 22.17 22.22" },
  { trainNumber: "1793", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L11", notes: null, times: "20.52 20.56 21.02 21.06 21.14 21.19 21.21 21.26 21.31 21.34 21.40 21.43 21.47 21.55 22.01 22.06" },
  { trainNumber: "1799", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L7", notes: null, times: "20.58 21.11 21.20 21.23 21.28 21.32 21.38 21.42 21.50 21.55 21.57 22.02 22.07 22.10 22.16 22.19 22.23 22.31 22.37 22.42" },
  { trainNumber: "1797", relation: "TGS - SRP", direction: "KE_JAKARTA", ketCode: "L3", notes: null, times: "21.18 21.22 21.28 21.32 21.40 21.45 21.47 21.52 21.57" },
  { trainNumber: "1803", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L4", notes: null, times: "21.22 21.35 21.44 21.47 21.52 21.56 22.02 22.06 22.14 22.19 22.21 22.26 22.31 22.34 22.40 22.43 22.47 22.55 23.01 23.06" },
  { trainNumber: "1801", relation: "TGS - THB", direction: "KE_JAKARTA", ketCode: "L6", notes: null, times: "21.38 21.42 21.48 21.52 22.00 22.05 22.07 22.12 22.17 22.20 22.26 22.29 22.33 22.41 22.47 22.52" },
  { trainNumber: "1805", relation: "RK - THB", direction: "KE_JAKARTA", ketCode: "L13", notes: null, times: "21.57 22.10 22.19 22.22 22.27 22.31 22.37 22.41 22.49 22.54 22.56 23.01 23.06 23.09 23.15 23.18 23.22 23.30 23.36 23.41" },
  { trainNumber: "1807", relation: "RK - SRP", direction: "KE_JAKARTA", ketCode: "L1", notes: null, times: "22.10 22.23 22.32 22.35 22.40 22.44 22.50 22.54 23.02 23.07 23.09 23.14 23.19" },
  { trainNumber: "1809", relation: "RK - SRP", direction: "KE_JAKARTA", ketCode: "L5", notes: null, times: "22.23 22.36 22.45 22.48 22.53 22.57 23.03 23.07 23.15 23.20 23.22 23.27 23.32" },
  { trainNumber: "1811", relation: "RK - PRP", direction: "KE_JAKARTA", ketCode: "L14", notes: null, times: "22.36 22.49 22.58 23.01 23.06 23.10 23.16 23.20 23.28" },
  { trainNumber: "1813", relation: "RK - SRP", direction: "KE_JAKARTA", ketCode: "L15", notes: null, times: "23.01 23.14 23.23 23.26 23.31 23.35 23.41 23.45 23.53 23.58 00.00 00.05 00.10" },
  { trainNumber: "1815", relation: "RK - PRP", direction: "KE_JAKARTA", ketCode: "L12", notes: null, times: "23.32 23.45 23.54 23.57 00.02 00.06 00.12 00.16 00.24" },
];

// 101 KA Arah Serpong / Parung Panjang / Tigaraksa / Rangkasbitung (nomor genap)
const RANGKAS_WEST_ROWS: RangkasRow[] = [
  { trainNumber: "1600", relation: "SRP - RK", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "03.55 04.00 04.03 04.05 04.12 04.20 04.24 04.29 04.34 04.38 04.42 04.51 05.03" },
  { trainNumber: "1602", relation: "PRP - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "04.35 04.43 04.47 04.52 04.57 05.01 05.05 05.14 05.26" },
  { trainNumber: "1608", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L1", notes: null, times: "04.48 04.54 05.00 05.08 05.11 05.15 05.21 05.24 05.29 05.32 05.34 05.41 05.49 05.53 05.58 06.03 06.07 06.11 06.20 06.32" },
  { trainNumber: "1604", relation: "SRP - RK", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "04.57 05.02 05.05 05.07 05.14 05.22 05.26 05.31 05.36 05.40 05.44 05.53 06.05" },
  { trainNumber: "1610", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "05.10 05.16 05.22 05.30 05.33 05.37 05.43 05.46 05.51 05.54 05.56 06.03 06.11 06.15 06.20 06.25 06.29 06.33 06.42 06.54" },
  { trainNumber: "1612", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "05.23 05.29 05.35 05.43 05.46 05.50 05.56 05.59 06.04 06.07 06.09 06.16 06.24 06.28 06.33 06.38 06.42 06.46 06.55 07.07" },
  { trainNumber: "1606F", relation: "PRP - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L9", notes: "Batal Sab/Min/Libur", times: "05.24 05.32 05.36 05.40 05.45" },
  { trainNumber: "1614", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "05.34 05.40 05.46 05.54 05.57 06.01 06.07 06.10 06.15 06.18 06.20 06.27 06.35 06.39 06.44 06.48" },
  { trainNumber: "1616", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L3", notes: null, times: "05.50 05.56 06.02 06.10 06.13 06.17 06.23 06.26 06.31 06.34 06.36 06.43 06.51 06.55 07.00 07.05 07.09 07.13 07.22 07.34" },
  { trainNumber: "1618", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "06.00 06.06 06.12 06.20 06.23 06.27 06.33 06.36 06.41 06.44 06.46 06.53 07.01 07.05 07.10 07.14" },
  { trainNumber: "1620", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L16", notes: null, times: "06.10 06.16 06.22 06.30 06.33 06.37 06.43 06.46 06.51 06.54 06.56 07.03 07.11 07.15 07.20 07.25 07.29 07.33 07.42 07.54" },
  { trainNumber: "1622F", relation: "THB - SRP", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: "Batal Sab/Min/Libur", times: "06.20 06.26 06.32 06.40 06.43 06.47 06.52 06.55" },
  { trainNumber: "1624", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "06.30 06.36 06.42 06.50 06.53 06.57 07.03 07.06 07.11 07.14 07.16 07.23 07.31 07.35 07.40 07.45 07.49 07.53 08.02 08.14" },
  { trainNumber: "1626F", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L11", notes: "Batal Sab/Min/Libur", times: "06.40 06.46 06.52 07.00 07.03 07.07 07.13 07.16 07.21 07.24 07.26 07.32" },
  { trainNumber: "1628", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L18", notes: null, times: "06.50 06.56 07.02 07.10 07.13 07.17 07.23 07.26 07.31 07.34 07.36 07.43 07.51 07.55 08.00 08.05 08.09 08.13 08.22 08.34" },
  { trainNumber: "1630", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "07.00 07.06 07.12 07.20 07.23 07.27 07.33 07.36 07.41 07.44 07.46 07.53 08.01 08.05 08.10 08.14" },
  { trainNumber: "1632", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "07.10 07.16 07.22 07.30 07.33 07.37 07.43 07.46 07.51 07.54 07.56 08.03 08.11 08.15 08.20 08.25 08.29 08.33 08.42 08.54" },
  { trainNumber: "1634F", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L9", notes: "Batal Sab/Min/Libur", times: "07.20 07.26 07.32 07.40 07.43 07.47 07.53 07.56 08.01 08.04 08.06 08.12" },
  { trainNumber: "1636", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "07.30 07.36 07.42 07.50 07.53 07.57 08.03 08.06 08.11 08.14 08.16 08.23 08.31 08.35 08.40 08.45 08.49 08.53 09.02 09.14" },
  { trainNumber: "1638", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L10", notes: null, times: "07.40 07.46 07.52 08.00 08.03 08.07 08.13 08.16 08.21 08.24 08.26 08.33 08.41 08.45 08.50 08.54" },
  { trainNumber: "1640", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L8", notes: null, times: "07.51 07.57 08.03 08.11 08.14 08.18 08.24 08.27 08.32 08.35 08.37 08.44 08.52 08.56 09.01 09.06 09.10 09.14 09.23 09.35" },
  { trainNumber: "1642F", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: "Batal Sab/Min/Libur", times: "08.01 08.07 08.13 08.21 08.24 08.28 08.34 08.37 08.42 08.45 08.47 08.53" },
  { trainNumber: "1644", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "08.11 08.17 08.23 08.31 08.34 08.38 08.44 08.47 08.52 08.55 08.57 09.04 09.12 09.16 09.21 09.26 09.30 09.34 09.43 09.55" },
  { trainNumber: "1646", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "08.21 08.27 08.33 08.41 08.44 08.48 08.54 08.57 09.02 09.05 09.07 09.14 09.22 09.26 09.31 09.35" },
  { trainNumber: "1648", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L1", notes: null, times: "08.35 08.41 08.47 08.55 08.58 09.02 09.08 09.11 09.16 09.19 09.21 09.28 09.36 09.40 09.45 09.50 09.54 09.58 10.07 10.19" },
  { trainNumber: "1650", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L11", notes: null, times: "08.47 08.53 08.59 09.07 09.10 09.14 09.20 09.23 09.28 09.31 09.33 09.39" },
  { trainNumber: "1652", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "08.57 09.03 09.09 09.17 09.20 09.24 09.30 09.33 09.38 09.41 09.43 09.50 09.58 10.02 10.07 10.12 10.16 10.20 10.29 10.41" },
  { trainNumber: "1654", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "09.07 09.13 09.19 09.27 09.30 09.34 09.40 09.43 09.48 09.51 09.53 10.00 10.08 10.12 10.17 10.21" },
  { trainNumber: "1656", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "09.17 09.23 09.29 09.37 09.40 09.44 09.50 09.53 09.58 10.01 10.03 10.10 10.18 10.22 10.27 10.32 10.36 10.40 10.49 11.01" },
  { trainNumber: "1658F", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L9", notes: "Batal Sab/Min/Libur", times: "09.27 09.33 09.39 09.47 09.50 09.54 10.00 10.03 10.08 10.11 10.13 10.19" },
  { trainNumber: "1660", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L3", notes: null, times: "09.37 09.43 09.49 09.57 10.00 10.04 10.10 10.13 10.18 10.21 10.23 10.30 10.38 10.42 10.47 10.52 10.56 11.00 11.09 11.21" },
  { trainNumber: "1662", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "09.47 09.53 09.59 10.07 10.10 10.14 10.20 10.23 10.28 10.31 10.33 10.40 10.48 10.52 10.57 11.01" },
  { trainNumber: "1664", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L16", notes: null, times: "09.57 10.03 10.09 10.17 10.20 10.24 10.30 10.33 10.38 10.41 10.43 10.50 10.58 11.02 11.07 11.12 11.16 11.20 11.29 11.41" },
  { trainNumber: "1666", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: null, times: "10.07 10.13 10.19 10.27 10.30 10.34 10.40 10.43 10.48 10.51 10.53 10.59" },
  { trainNumber: "1668", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "10.17 10.23 10.29 10.37 10.40 10.44 10.50 10.53 10.58 11.01 11.03 11.10 11.18 11.22 11.27 11.32 11.36 11.40 11.49 12.01" },
  { trainNumber: "1672", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L18", notes: null, times: "10.37 10.43 10.49 10.57 11.00 11.04 11.10 11.13 11.18 11.21 11.23 11.30 11.38 11.42 11.47 11.52 11.56 12.00 12.09 12.21" },
  { trainNumber: "1676", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "10.59 11.05 11.11 11.19 11.22 11.26 11.32 11.35 11.40 11.43 11.45 11.52 12.00 12.04 12.09 12.14 12.18 12.22 12.31 12.43" },
  { trainNumber: "1678", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "11.09 11.15 11.21 11.29 11.32 11.36 11.42 11.45 11.50 11.53 11.55 12.01" },
  { trainNumber: "1680", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "11.19 11.25 11.31 11.39 11.42 11.46 11.52 11.55 12.00 12.03 12.05 12.12 12.20 12.24 12.29 12.34 12.38 12.42 12.51 13.03" },
  { trainNumber: "1682", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L8", notes: null, times: "11.37 11.43 11.49 11.57 12.00 12.04 12.10 12.13 12.18 12.21 12.23 12.30 12.38 12.42 12.47 12.52 12.56 13.00 13.09 13.21" },
  { trainNumber: "1684", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "11.53 11.59 12.05 12.13 12.16 12.20 12.26 12.29 12.34 12.37 12.39 12.45" },
  { trainNumber: "1686", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "12.03 12.09 12.15 12.23 12.26 12.30 12.36 12.39 12.44 12.47 12.49 12.56 13.04 13.08 13.13 13.18 13.22 13.26 13.35 13.47" },
  { trainNumber: "1688", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: null, times: "12.17 12.23 12.29 12.37 12.40 12.44 12.50 12.53 12.58 13.01 13.03 13.09" },
  { trainNumber: "1690", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L1", notes: null, times: "12.27 12.33 12.39 12.47 12.50 12.54 13.00 13.03 13.08 13.11 13.13 13.20 13.28 13.32 13.37 13.42 13.46 13.50 13.59 14.11" },
  { trainNumber: "1692", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "12.37 12.43 12.49 12.57 13.00 13.04 13.10 13.13 13.18 13.21 13.23 13.29" },
  { trainNumber: "1694", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "12.52 12.58 13.04 13.12 13.15 13.19 13.25 13.28 13.33 13.36 13.38 13.45 13.53 13.57 14.02 14.07 14.11 14.15 14.24 14.36" },
  { trainNumber: "1696", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "13.09 13.15 13.21 13.29 13.32 13.36 13.42 13.45 13.50 13.53 13.55 14.01" },
  { trainNumber: "1698", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "13.19 13.25 13.31 13.39 13.42 13.46 13.52 13.55 14.00 14.03 14.05 14.12 14.20 14.24 14.29 14.34 14.38 14.42 14.51 15.03" },
  { trainNumber: "1700", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L3", notes: null, times: "13.43 13.49 13.55 14.03 14.06 14.10 14.16 14.19 14.24 14.27 14.29 14.36 14.44 14.48 14.53 14.58 15.02 15.06 15.15 15.27" },
  { trainNumber: "1702", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "13.56 14.02 14.08 14.16 14.19 14.23 14.29 14.32 14.37 14.40 14.42 14.49 14.57 15.01 15.06 15.11 15.15 15.19 15.28 15.40" },
  { trainNumber: "1704", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "14.06 14.12 14.18 14.26 14.29 14.33 14.39 14.42 14.47 14.50 14.52 14.58" },
  { trainNumber: "1706", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: null, times: "14.19 14.25 14.31 14.39 14.42 14.46 14.52 14.55 15.00 15.03 15.05 15.12 15.20 15.24 15.29 15.34 15.38 15.42 15.51 16.03" },
  { trainNumber: "1708", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L18", notes: null, times: "14.29 14.35 14.41 14.49 14.52 14.56 15.02 15.05 15.10 15.13 15.15 15.21" },
  { trainNumber: "1710", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "14.39 14.45 14.51 14.59 15.02 15.06 15.12 15.15 15.20 15.23 15.25 15.32 15.40 15.44 15.49 15.54 15.58 16.02 16.11 16.23" },
  { trainNumber: "1712", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L10", notes: null, times: "14.50 14.56 15.02 15.10 15.13 15.17 15.23 15.26 15.31 15.34 15.36 15.42" },
  { trainNumber: "1714", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "15.00 15.06 15.12 15.20 15.23 15.27 15.33 15.36 15.41 15.44 15.46 15.53 16.01 16.05 16.10 16.15 16.19 16.23 16.32 16.44" },
  { trainNumber: "1716", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "15.13 15.19 15.25 15.33 15.36 15.40 15.46 15.49 15.54 15.57 15.59 16.06 16.14 16.18 16.23 16.28 16.32 16.36 16.45 16.57" },
  { trainNumber: "1718", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L8", notes: null, times: "15.23 15.29 15.35 15.43 15.46 15.50 15.56 15.59 16.04 16.07 16.09 16.15" },
  { trainNumber: "1720", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "15.36 15.42 15.48 15.56 15.59 16.03 16.09 16.12 16.17 16.20 16.22 16.29 16.37 16.41 16.46 16.51 16.55 16.59 17.08 17.20" },
  { trainNumber: "1722", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L16", notes: null, times: "15.49 15.55 16.01 16.09 16.12 16.16 16.22 16.25 16.30 16.33 16.35 16.41" },
  { trainNumber: "1724", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "16.00 16.06 16.12 16.20 16.23 16.27 16.33 16.36 16.41 16.44 16.46 16.53 17.01 17.05 17.10 17.15 17.19 17.23 17.32 17.44" },
  { trainNumber: "1726", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "16.10 16.16 16.22 16.30 16.33 16.37 16.43 16.46 16.51 16.54 16.56 17.02" },
  { trainNumber: "1728", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L1", notes: null, times: "16.20 16.26 16.32 16.40 16.43 16.47 16.53 16.56 17.01 17.04 17.06 17.13 17.21 17.25 17.30 17.35 17.39 17.43 17.52 18.04" },
  { trainNumber: "1730", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L11", notes: null, times: "16.30 16.36 16.42 16.50 16.53 16.57 17.03 17.06 17.11 17.14 17.16 17.23 17.31 17.35 17.39 17.44" },
  { trainNumber: "1732", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L18", notes: null, times: "16.40 16.46 16.52 17.00 17.03 17.07 17.13 17.16 17.21 17.24 17.26 17.33 17.41 17.45 17.50 17.55 17.59 18.03 18.12 18.24" },
  { trainNumber: "1734", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "16.50 16.56 17.02 17.10 17.13 17.17 17.23 17.26 17.31 17.34 17.36 17.42" },
  { trainNumber: "1736", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L10", notes: null, times: "17.00 17.06 17.12 17.20 17.23 17.27 17.33 17.36 17.41 17.44 17.46 17.53 18.01 18.05 18.10 18.15 18.19 18.23 18.32 18.44" },
  { trainNumber: "1738", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "17.10 17.16 17.22 17.30 17.33 17.37 17.43 17.46 17.51 17.54 17.56 18.03 18.11 18.15 18.19 18.24" },
  { trainNumber: "1740", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L9", notes: null, times: "17.20 17.26 17.32 17.40 17.43 17.47 17.53 17.56 18.01 18.04 18.06 18.13 18.21 18.25 18.30 18.35 18.39 18.43 18.52 19.04" },
  { trainNumber: "1742", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L3", notes: null, times: "17.30 17.36 17.42 17.50 17.53 17.57 18.03 18.06 18.11 18.14 18.16 18.22" },
  { trainNumber: "1744", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L8", notes: null, times: "17.41 17.47 17.53 18.01 18.04 18.08 18.14 18.17 18.22 18.25 18.27 18.34 18.42 18.46 18.51 18.56 19.00 19.04 19.13 19.25" },
  { trainNumber: "1746", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "17.50 17.56 18.02 18.10 18.13 18.17 18.23 18.26 18.31 18.34 18.36 18.43 18.51 18.55 18.59 19.04" },
  { trainNumber: "1748", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L16", notes: null, times: "18.00 18.06 18.12 18.20 18.23 18.27 18.33 18.36 18.41 18.44 18.46 18.53 19.01 19.05 19.10 19.15 19.19 19.23 19.32 19.44" },
  { trainNumber: "1750", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: null, times: "18.10 18.16 18.22 18.30 18.33 18.37 18.43 18.46 18.51 18.54 18.56 19.02" },
  { trainNumber: "1752", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "18.20 18.26 18.32 18.40 18.43 18.47 18.53 18.56 19.01 19.04 19.06 19.13 19.21 19.25 19.30 19.35 19.39 19.43 19.52 20.04" },
  { trainNumber: "1754", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "18.30 18.36 18.42 18.50 18.53 18.57 19.03 19.06 19.11 19.14 19.16 19.22" },
  { trainNumber: "1756", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "18.47 18.53 18.59 19.07 19.10 19.14 19.20 19.23 19.28 19.31 19.33 19.40 19.48 19.52 19.57 20.02 20.06 20.10 20.19 20.31" },
  { trainNumber: "1758", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "18.57 19.03 19.09 19.17 19.20 19.24 19.30 19.33 19.38 19.41 19.43 19.49" },
  { trainNumber: "1760", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "19.07 19.13 19.19 19.27 19.30 19.34 19.40 19.43 19.48 19.51 19.53 20.00 20.08 20.12 20.17 20.22 20.26 20.30 20.39 20.51" },
  { trainNumber: "1762", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L11", notes: null, times: "19.17 19.23 19.29 19.37 19.40 19.44 19.50 19.53 19.58 20.01 20.03 20.10 20.18 20.22 20.26 20.31" },
  { trainNumber: "1764", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "19.27 19.33 19.39 19.47 19.50 19.54 20.00 20.03 20.08 20.11 20.13 20.20 20.28 20.32 20.37 20.42 20.46 20.50 20.59 21.11" },
  { trainNumber: "1766", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L3", notes: null, times: "19.37 19.43 19.49 19.57 20.00 20.04 20.10 20.13 20.18 20.21 20.23 20.30 20.38 20.42 20.46 20.51" },
  { trainNumber: "1768", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "19.49 19.55 20.01 20.09 20.12 20.16 20.22 20.25 20.30 20.33 20.35 20.42 20.50 20.54 20.59 21.04 21.08 21.12 21.21 21.33" },
  { trainNumber: "1770", relation: "THB - TGS", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "19.59 20.05 20.11 20.19 20.22 20.26 20.32 20.35 20.40 20.43 20.45 20.52 21.00 21.04 21.08 21.13" },
  { trainNumber: "1772", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L1", notes: null, times: "20.10 20.16 20.22 20.30 20.33 20.37 20.43 20.46 20.51 20.54 20.56 21.03 21.11 21.15 21.20 21.25 21.29 21.33 21.42 21.54" },
  { trainNumber: "1774", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L5", notes: null, times: "20.23 20.29 20.35 20.43 20.46 20.50 20.56 20.59 21.04 21.07 21.09 21.16 21.24 21.28 21.33 21.38 21.42 21.46 21.55 22.07" },
  { trainNumber: "1776", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L18", notes: null, times: "20.33 20.39 20.45 20.53 20.56 21.00 21.06 21.09 21.14 21.17 21.19 21.25" },
  { trainNumber: "1778", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L14", notes: null, times: "20.43 20.49 20.55 21.03 21.06 21.10 21.16 21.19 21.24 21.27 21.29 21.36 21.44 21.48 21.53 21.58 22.02 22.06 22.15 22.27" },
  { trainNumber: "1780", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L10", notes: null, times: "20.55 21.01 21.07 21.15 21.18 21.22 21.28 21.31 21.36 21.39 21.41 21.47" },
  { trainNumber: "1782", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L15", notes: null, times: "21.10 21.16 21.22 21.30 21.33 21.37 21.43 21.46 21.51 21.54 21.56 22.03 22.11 22.15 22.20 22.25 22.29 22.33 22.42 22.54" },
  { trainNumber: "1784", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L9", notes: null, times: "21.25 21.31 21.37 21.45 21.48 21.52 21.58 22.01 22.06 22.09 22.11 22.18 22.26 22.30 22.35 22.40 22.44 22.48 22.57 23.09" },
  { trainNumber: "1786", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L12", notes: null, times: "21.41 21.47 21.53 22.01 22.04 22.08 22.14 22.17 22.22 22.25 22.27 22.34 22.42 22.46 22.51 22.56 23.00 23.04 23.13 23.25" },
  { trainNumber: "1788", relation: "THB - SRP", direction: "KE_RANGKASBITUNG", ketCode: "L8", notes: null, times: "21.56 22.02 22.08 22.16 22.19 22.23 22.28 22.31" },
  { trainNumber: "1792", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L17", notes: null, times: "22.10 22.16 22.22 22.30 22.33 22.37 22.43 22.46 22.51 22.54 22.56 23.03 23.11 23.15 23.20 23.25 23.29 23.33 23.42 23.54" },
  { trainNumber: "1794", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L11", notes: null, times: "22.24 22.30 22.36 22.44 22.47 22.51 22.57 23.00 23.05 23.08 23.10 23.17 23.25 23.29 23.34 23.39 23.43 23.47 23.56 00.08" },
  { trainNumber: "1796", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L2", notes: null, times: "22.38 22.44 22.50 22.58 23.01 23.05 23.11 23.14 23.19 23.22 23.24 23.30" },
  { trainNumber: "1798", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L16", notes: null, times: "22.59 23.05 23.11 23.19 23.22 23.26 23.32 23.35 23.40 23.43 23.45 23.52 00.00 00.04 00.09 00.14 00.18 00.22 00.31 00.43" },
  { trainNumber: "1800", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L7", notes: null, times: "23.10 23.16 23.22 23.30 23.33 23.37 23.43 23.46 23.51 23.54 23.56 00.03 00.11 00.15 00.20 00.25 00.29 00.33 00.42 00.54" },
  { trainNumber: "1802", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L6", notes: null, times: "23.19 23.25 23.31 23.39 23.42 23.46 23.52 23.55 00.01 00.04 00.06 00.12" },
  { trainNumber: "1804", relation: "THB - RK", direction: "KE_RANGKASBITUNG", ketCode: "L4", notes: null, times: "23.30 23.36 23.42 23.50 23.53 23.57 00.03 00.06 00.11 00.14 00.16 00.23 00.31 00.35 00.40 00.45 00.49 00.53 01.02 01.14" },
  { trainNumber: "1806", relation: "THB - PRP", direction: "KE_RANGKASBITUNG", ketCode: "L13", notes: null, times: "23.56 00.02 00.08 00.16 00.19 00.23 00.29 00.32 00.37 00.40 00.42 00.48" },
];

const RANGKAS_ROWS: RangkasRow[] = [...RANGKAS_EAST_ROWS, ...RANGKAS_WEST_ROWS];

function toSortMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

function resolveStopCodes(
  relation: string,
  direction: RangkasRow["direction"]
): string[] {
  const [from, to] = relation.split("-").map((s) => s.trim());
  if (from === "MRI" && to === "AK") {
    return MRI_AK_ORDER;
  }

  const order = direction === "KE_RANGKASBITUNG" ? RKS_WEST_ORDER : RKS_EAST_ORDER;
  const startIdx = order.indexOf(from);
  const endIdx = order.indexOf(to);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error(`Relasi tidak dikenali: ${relation} (${direction})`);
  }
  return order.slice(startIdx, endIdx + 1);
}

async function main() {
  // 1. Upsert stasiun Lin Rangkasbitung tanpa menimpa data stasiun Cikarang/Bogor yang sudah ada
  for (const s of RKS_STATIONS) {
    const isShared = EXISTING_SHARED_CODES.has(s.code);
    await prisma.station.upsert({
      where: { code: s.code },
      update:
        s.code === "THB"
          ? { corridor: "TRANSIT" }
          : isShared
            ? {}
            : { name: s.name, corridor: s.corridor, sortOrder: s.sortOrder },
      create: {
        code: s.code,
        name: s.name,
        corridor: s.corridor,
        sortOrder: s.sortOrder,
      },
    });
  }

  // 2. Upsert seluruh 206 KA (105 arah Tanah Abang + 101 arah Rangkasbitung)
  for (const row of RANGKAS_ROWS) {
    const stopCodes = resolveStopCodes(row.relation, row.direction);
    const normalizedTimes = row.times
      .trim()
      .split(/\s+/)
      .map((t) => t.replace(".", ":"));

    if (stopCodes.length !== normalizedTimes.length) {
      throw new Error(
        `Jumlah jam tidak cocok untuk KA ${row.trainNumber} (${row.relation}): ` +
          `expected ${stopCodes.length}, got ${normalizedTimes.length}`
      );
    }

    const stopsData = stopCodes.map((stationCode, idx) => ({
      stationCode,
      departureTime: normalizedTimes[idx],
      sortMinutes: toSortMinutes(normalizedTimes[idx]),
      stopOrder: idx + 1,
    }));

    const viaRoute =
      row.relation === "MRI - AK"
        ? "Via Manggarai – Angke"
        : row.direction === "KE_RANGKASBITUNG"
          ? "Via Serpong – Rangkasbitung"
          : "Via Serpong – Tanah Abang";

    const trainData = {
      trainNumber: row.trainNumber,
      relation: row.relation,
      line: "RANGKASBITUNG",
      direction: row.direction,
      viaRoute,
      trainSeries: "205JR",
      carCount: 10,
      ketCode: row.ketCode,
      notes: row.notes,
    };

    await prisma.$transaction(async (tx) => {
      const existing = await tx.train.findFirst({
        where: { trainNumber: row.trainNumber },
        select: { id: true },
      });

      if (existing) {
        await tx.train.update({
          where: { id: existing.id },
          data: {
            ...trainData,
            stops: {
              deleteMany: {},
              create: stopsData,
            },
          },
        });
      } else {
        await tx.train.create({
          data: {
            ...trainData,
            stops: {
              create: stopsData,
            },
          },
        });
      }
    });
  }

  console.log(
    `Selesai seed ${RANGKAS_ROWS.length} KA Lin Rangkasbitung ` +
      `(${RANGKAS_EAST_ROWS.length} arah Tanah Abang, ${RANGKAS_WEST_ROWS.length} arah Rangkasbitung).`
  );
}

main()
  .catch((err) => {
    console.error("Gagal seed Rangkasbitung:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });