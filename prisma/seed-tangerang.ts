import "dotenv/config";
import { prisma } from "../src/lib/prisma";

interface TangerangRow {
  trainNumber: string;
  relation: string;
  direction: "KE_JAKARTA" | "KE_TANGERANG";
  ketCode: string;
  carCount: number;
  notes: string | null;
  times: string;
}

const TNG_STATIONS = [
  { code: "TNG", name: "Tangerang", corridor: "TANGERANG", sortOrder: 301 },
  { code: "THI", name: "Tanah Tinggi", corridor: "TANGERANG", sortOrder: 302 },
  { code: "BPR", name: "Batuceper", corridor: "TANGERANG", sortOrder: 303 },
  { code: "PI", name: "Poris", corridor: "TANGERANG", sortOrder: 304 },
  { code: "KDS", name: "Kalideres", corridor: "TANGERANG", sortOrder: 305 },
  { code: "RW", name: "Rawabuaya", corridor: "TANGERANG", sortOrder: 306 },
  { code: "BOI", name: "Bojongindah", corridor: "TANGERANG", sortOrder: 307 },
  { code: "TKO", name: "Taman Kota", corridor: "TANGERANG", sortOrder: 308 },
  { code: "PSG", name: "Pesing", corridor: "TANGERANG", sortOrder: 309 },
  { code: "GRG", name: "Grogol", corridor: "TANGERANG", sortOrder: 310 },
  { code: "MRI", name: "Manggarai", corridor: "TRANSIT", sortOrder: 1 },
  { code: "SUD", name: "Sudirman", corridor: "CIKARANG", sortOrder: 23 },
  { code: "SUDB", name: "Sudirmanbaru", corridor: "CIKARANG", sortOrder: 24 },
  { code: "THB", name: "Tanah Abang", corridor: "TRANSIT", sortOrder: 2 },
  { code: "DU", name: "Duri", corridor: "TRANSIT", sortOrder: 3 },
] as const;

const EXISTING_SHARED_CODES = new Set(["MRI", "SUD", "SUDB", "THB", "DU"]);

const TNG_TO_DU_ORDER = [
  "TNG",
  "THI",
  "BPR",
  "PI",
  "KDS",
  "RW",
  "BOI",
  "TKO",
  "PSG",
  "GRG",
  "DU",
];

const DU_TO_TNG_ORDER = [...TNG_TO_DU_ORDER].reverse();
const MRI_TO_DU_ORDER = ["MRI", "SUD", "SUDB", "THB", "DU"];
const DU_TO_MRI_ORDER = ["DU", "THB", "SUDB", "SUD", "MRI"];

// 62 KA Arah Duri (TNG - DU & KA 5747 MRI - DU)
const TANGERANG_EAST_ROWS: TangerangRow[] = [
  { trainNumber: "2001", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "04.27 04.29 04.33 04.35 04.38 04.42 04.44 04.46 04.48 04.50 04.53" },
  { trainNumber: "2003", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "04.50 04.52 04.57 04.59 05.02 05.05 05.07 05.09 05.11 05.13 05.16" },
  { trainNumber: "2005", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "05.07 05.09 05.14 05.16 05.19 05.22 05.24 05.26 05.28 05.30 05.33" },
  { trainNumber: "2007", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "05.20 05.22 05.27 05.29 05.32 05.35 05.37 05.39 05.41 05.43 05.46" },
  { trainNumber: "2009", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "05.37 05.39 05.44 05.46 05.49 05.52 05.54 05.56 05.58 06.00 06.03" },
  { trainNumber: "2011", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "05.50 05.52 05.57 05.59 06.02 06.05 06.07 06.09 06.11 06.13 06.16" },
  { trainNumber: "2013", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "06.07 06.09 06.14 06.16 06.19 06.22 06.24 06.26 06.28 06.30 06.33" },
  { trainNumber: "2015", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "06.20 06.22 06.27 06.29 06.32 06.35 06.37 06.39 06.41 06.43 06.46" },
  { trainNumber: "2017", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "06.37 06.39 06.44 06.46 06.49 06.52 06.54 06.56 06.58 07.00 07.03" },
  { trainNumber: "2019", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "06.50 06.52 06.57 06.59 07.02 07.05 07.07 07.09 07.11 07.13 07.16" },
  { trainNumber: "2021", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "07.07 07.09 07.14 07.16 07.19 07.22 07.24 07.26 07.28 07.30 07.33" },
  { trainNumber: "2023", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "07.20 07.22 07.27 07.29 07.32 07.35 07.37 07.39 07.41 07.43 07.46" },
  { trainNumber: "2025", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "07.37 07.39 07.44 07.46 07.49 07.52 07.54 07.56 07.58 08.00 08.03" },
  { trainNumber: "2027", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "07.50 07.52 07.57 07.59 08.02 08.05 08.07 08.09 08.11 08.13 08.16" },
  { trainNumber: "2029", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "08.07 08.09 08.14 08.16 08.19 08.22 08.24 08.26 08.28 08.30 08.33" },
  { trainNumber: "2031", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "08.20 08.22 08.27 08.29 08.32 08.35 08.37 08.39 08.41 08.43 08.46" },
  { trainNumber: "2033", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "08.37 08.39 08.44 08.46 08.49 08.52 08.54 08.56 08.58 09.00 09.03" },
  { trainNumber: "2035", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "08.50 08.52 08.57 08.59 09.02 09.05 09.07 09.09 09.11 09.13 09.16" },
  { trainNumber: "2037", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "09.07 09.09 09.14 09.16 09.19 09.22 09.24 09.26 09.28 09.30 09.33" },
  { trainNumber: "2039", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "09.20 09.22 09.27 09.29 09.32 09.35 09.37 09.39 09.41 09.43 09.46" },
  { trainNumber: "2041", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "09.37 09.39 09.44 09.46 09.49 09.52 09.54 09.56 09.58 10.00 10.03" },
  { trainNumber: "2043", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "09.50 09.52 09.57 09.59 10.02 10.05 10.07 10.09 10.11 10.13 10.16" },
  { trainNumber: "2045", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "10.07 10.09 10.14 10.16 10.19 10.22 10.24 10.26 10.28 10.30 10.33" },
  { trainNumber: "2047", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "10.37 10.39 10.44 10.46 10.49 10.52 10.54 10.56 10.58 11.00 11.03" },
  { trainNumber: "2049", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "11.07 11.09 11.14 11.16 11.19 11.22 11.24 11.26 11.28 11.30 11.33" },
  { trainNumber: "2051", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "11.37 11.39 11.44 11.46 11.49 11.52 11.54 11.56 11.58 12.00 12.03" },
  { trainNumber: "2053", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "12.07 12.09 12.14 12.16 12.19 12.22 12.24 12.26 12.28 12.30 12.33" },
  { trainNumber: "2055", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "12.37 12.39 12.44 12.46 12.49 12.52 12.54 12.56 12.58 13.00 13.03" },
  { trainNumber: "2057", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "13.07 13.09 13.14 13.16 13.19 13.22 13.24 13.26 13.28 13.30 13.33" },
  { trainNumber: "2059", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "13.37 13.39 13.44 13.46 13.49 13.52 13.54 13.56 13.58 14.00 14.03" },
  { trainNumber: "2061", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "14.07 14.09 14.14 14.16 14.19 14.22 14.24 14.26 14.28 14.30 14.33" },
  { trainNumber: "2063", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "14.37 14.39 14.44 14.46 14.49 14.52 14.54 14.56 14.58 15.00 15.03" },
  { trainNumber: "2065", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "14.50 14.52 14.57 14.59 15.02 15.05 15.07 15.09 15.11 15.13 15.16" },
  { trainNumber: "2069", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "15.20 15.22 15.27 15.29 15.32 15.35 15.37 15.39 15.41 15.43 15.46" },
  { trainNumber: "2071", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "15.37 15.39 15.44 15.46 15.49 15.52 15.54 15.56 15.58 16.00 16.03" },
  { trainNumber: "2073", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "15.50 15.52 15.57 15.59 16.02 16.05 16.07 16.09 16.11 16.13 16.16" },
  { trainNumber: "2075", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "16.07 16.09 16.14 16.16 16.19 16.22 16.24 16.26 16.28 16.30 16.33" },
  { trainNumber: "2077", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "16.20 16.22 16.27 16.29 16.32 16.35 16.37 16.39 16.41 16.43 16.46" },
  { trainNumber: "2079", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "16.37 16.39 16.44 16.46 16.49 16.52 16.54 16.56 16.58 17.00 17.03" },
  { trainNumber: "2081", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "16.50 16.52 16.57 16.59 17.02 17.05 17.07 17.09 17.11 17.13 17.16" },
  { trainNumber: "2083", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "17.07 17.09 17.14 17.16 17.19 17.22 17.24 17.26 17.28 17.30 17.33" },
  { trainNumber: "2085", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "17.20 17.22 17.27 17.29 17.32 17.35 17.37 17.39 17.41 17.43 17.46" },
  { trainNumber: "2087", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "17.37 17.39 17.44 17.46 17.49 17.52 17.54 17.56 17.58 18.00 18.03" },
  { trainNumber: "2089", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "17.50 17.52 17.57 17.59 18.02 18.05 18.07 18.09 18.11 18.13 18.16" },
  { trainNumber: "2091", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "18.07 18.09 18.14 18.16 18.19 18.22 18.24 18.26 18.28 18.30 18.33" },
  { trainNumber: "2093", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "18.20 18.22 18.27 18.29 18.32 18.35 18.37 18.39 18.41 18.43 18.46" },
  { trainNumber: "2095", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "18.37 18.39 18.44 18.46 18.49 18.52 18.54 18.56 18.58 19.00 19.03" },
  { trainNumber: "2097", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "18.50 18.52 18.57 18.59 19.02 19.05 19.07 19.09 19.11 19.13 19.16" },
  { trainNumber: "2099", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "19.07 19.09 19.14 19.16 19.19 19.22 19.24 19.26 19.28 19.30 19.33" },
  { trainNumber: "2101", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "19.20 19.22 19.27 19.29 19.32 19.35 19.37 19.39 19.41 19.43 19.46" },
  { trainNumber: "2103", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "19.37 19.39 19.44 19.46 19.49 19.52 19.54 19.56 19.58 20.00 20.03" },
  { trainNumber: "2105", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "19.50 19.52 19.57 19.59 20.02 20.05 20.07 20.09 20.11 20.13 20.16" },
  { trainNumber: "2107", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "20.07 20.09 20.14 20.16 20.19 20.22 20.24 20.26 20.28 20.30 20.33" },
  { trainNumber: "2109", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "20.20 20.22 20.27 20.29 20.32 20.35 20.37 20.39 20.41 20.43 20.46" },
  { trainNumber: "2111", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "20.37 20.39 20.44 20.46 20.49 20.52 20.54 20.56 20.58 21.00 21.03" },
  { trainNumber: "2113", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L3", carCount: 10, notes: null, times: "20.50 20.52 20.57 20.59 21.02 21.05 21.07 21.09 21.11 21.13 21.16" },
  { trainNumber: "2115", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: null, times: "21.07 21.09 21.14 21.16 21.19 21.22 21.24 21.26 21.28 21.30 21.33" },
  { trainNumber: "2117", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "21.20 21.22 21.27 21.29 21.32 21.35 21.37 21.39 21.41 21.43 21.46" },
  { trainNumber: "2119", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: "21.50 21.52 21.57 21.59 22.02 22.05 22.07 22.09 22.11 22.13 22.16" },
  { trainNumber: "2121", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L4", carCount: 10, notes: null, times: "22.07 22.09 22.14 22.16 22.19 22.22 22.24 22.26 22.28 22.30 22.33" },
  { trainNumber: "2123", relation: "TNG - DU", direction: "KE_JAKARTA", ketCode: "L1", carCount: 10, notes: null, times: "22.37 22.39 22.44 22.46 22.49 22.52 22.54 22.56 22.58 23.00 23.03" },
  { trainNumber: "5747", relation: "MRI - DU", direction: "KE_JAKARTA", ketCode: "L5", carCount: 8, notes: "Lanjut KA 2124 ke TNG", times: "23.20 23.24 23.26 23.33 23.38" },
];

// 62 KA Arah Tangerang (DU - TNG & KA 5776 DU - MRI)
const TANGERANG_WEST_ROWS: TangerangRow[] = [
  { trainNumber: "2002", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "05.10 05.12 05.14 05.16 05.18 05.22 05.24 05.27 05.30 05.33 05.36" },
  { trainNumber: "2004", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "05.24 05.26 05.28 05.30 05.32 05.36 05.38 05.41 05.44 05.47 05.50" },
  { trainNumber: "2006", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "05.40 05.42 05.44 05.46 05.48 05.52 05.54 05.57 06.00 06.03 06.06" },
  { trainNumber: "2008", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "05.54 05.56 05.58 06.00 06.02 06.06 06.08 06.11 06.14 06.17 06.20" },
  { trainNumber: "2010", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "06.10 06.12 06.14 06.16 06.18 06.22 06.24 06.27 06.30 06.33 06.36" },
  { trainNumber: "2012", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "06.24 06.26 06.28 06.30 06.32 06.36 06.38 06.41 06.44 06.47 06.50" },
  { trainNumber: "2014", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "06.40 06.42 06.44 06.46 06.48 06.52 06.54 06.57 07.00 07.03 07.06" },
  { trainNumber: "2016", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "06.54 06.56 06.58 07.00 07.02 07.06 07.08 07.11 07.14 07.17 07.20" },
  { trainNumber: "2018", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "07.10 07.12 07.14 07.16 07.18 07.22 07.24 07.27 07.30 07.33 07.36" },
  { trainNumber: "2020", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "07.24 07.26 07.28 07.30 07.32 07.36 07.38 07.41 07.44 07.47 07.50" },
  { trainNumber: "2022", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "07.40 07.42 07.44 07.46 07.48 07.52 07.54 07.57 08.00 08.03 08.06" },
  { trainNumber: "2024", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "07.54 07.56 07.58 08.00 08.02 08.06 08.08 08.11 08.14 08.17 08.20" },
  { trainNumber: "2026", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "08.10 08.12 08.14 08.16 08.18 08.22 08.24 08.27 08.30 08.33 08.36" },
  { trainNumber: "2028", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "08.24 08.26 08.28 08.30 08.32 08.36 08.38 08.41 08.44 08.47 08.50" },
  { trainNumber: "2030", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "08.40 08.42 08.44 08.46 08.48 08.52 08.54 08.57 09.00 09.03 09.06" },
  { trainNumber: "2032", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "08.54 08.56 08.58 09.00 09.02 09.06 09.08 09.11 09.14 09.17 09.20" },
  { trainNumber: "2034", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "09.10 09.12 09.14 09.16 09.18 09.22 09.24 09.27 09.30 09.33 09.36" },
  { trainNumber: "2036", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "09.24 09.26 09.28 09.30 09.32 09.36 09.38 09.41 09.44 09.47 09.50" },
  { trainNumber: "2038", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "09.40 09.42 09.44 09.46 09.48 09.52 09.54 09.57 10.00 10.03 10.06" },
  { trainNumber: "2040", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "09.54 09.56 09.58 10.00 10.02 10.06 10.08 10.11 10.14 10.17 10.20" },
  { trainNumber: "2042", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "10.24 10.26 10.28 10.30 10.32 10.36 10.38 10.41 10.44 10.47 10.50" },
  { trainNumber: "2044", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "10.40 10.42 10.44 10.46 10.48 10.52 10.54 10.57 11.00 11.03 11.06" },
  { trainNumber: "2046", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "11.10 11.12 11.14 11.16 11.18 11.22 11.24 11.27 11.30 11.33 11.36" },
  { trainNumber: "2048", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "11.40 11.42 11.44 11.46 11.48 11.52 11.54 11.57 12.00 12.03 12.06" },
  { trainNumber: "2052", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "12.10 12.12 12.14 12.16 12.18 12.22 12.24 12.27 12.30 12.33 12.36" },
  { trainNumber: "2054", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "12.40 12.42 12.44 12.46 12.48 12.52 12.54 12.57 13.00 13.03 13.06" },
  { trainNumber: "2056", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "13.10 13.12 13.14 13.16 13.18 13.22 13.24 13.27 13.30 13.33 13.36" },
  { trainNumber: "2058", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "13.40 13.42 13.44 13.46 13.48 13.52 13.54 13.57 14.00 14.03 14.06" },
  { trainNumber: "2060", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "14.10 14.12 14.14 14.16 14.18 14.22 14.24 14.27 14.30 14.33 14.36" },
  { trainNumber: "2062", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "14.40 14.42 14.44 14.46 14.48 14.52 14.54 14.57 15.00 15.03 15.06" },
  { trainNumber: "2064", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "15.10 15.12 15.14 15.16 15.18 15.22 15.24 15.27 15.30 15.33 15.36" },
  { trainNumber: "2066", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "15.24 15.26 15.28 15.30 15.32 15.36 15.38 15.41 15.44 15.47 15.50" },
  { trainNumber: "2068", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "15.40 15.42 15.44 15.46 15.48 15.52 15.54 15.57 16.00 16.03 16.06" },
  { trainNumber: "2070", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "15.54 15.56 15.58 16.00 16.02 16.06 16.08 16.11 16.14 16.17 16.20" },
  { trainNumber: "2072", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "16.10 16.12 16.14 16.16 16.18 16.22 16.24 16.27 16.30 16.33 16.36" },
  { trainNumber: "2074", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "16.24 16.26 16.28 16.30 16.32 16.36 16.38 16.41 16.44 16.47 16.50" },
  { trainNumber: "2076", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "16.40 16.42 16.44 16.46 16.48 16.52 16.54 16.57 17.00 17.03 17.06" },
  { trainNumber: "2078", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "16.54 16.56 16.58 17.00 17.02 17.06 17.08 17.11 17.14 17.17 17.20" },
  { trainNumber: "2080", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "17.10 17.12 17.14 17.16 17.18 17.22 17.24 17.27 17.30 17.33 17.36" },
  { trainNumber: "2082", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "17.24 17.26 17.28 17.30 17.32 17.36 17.38 17.41 17.44 17.47 17.50" },
  { trainNumber: "2084", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "17.40 17.42 17.44 17.46 17.48 17.52 17.54 17.57 18.00 18.03 18.06" },
  { trainNumber: "2086", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "17.54 17.56 17.58 18.00 18.02 18.06 18.08 18.11 18.14 18.17 18.20" },
  { trainNumber: "2088", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "18.10 18.12 18.14 18.16 18.18 18.22 18.24 18.27 18.30 18.33 18.36" },
  { trainNumber: "2090", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "18.24 18.26 18.28 18.30 18.32 18.36 18.38 18.41 18.44 18.47 18.50" },
  { trainNumber: "2092", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "18.40 18.42 18.44 18.46 18.48 18.52 18.54 18.57 19.00 19.03 19.06" },
  { trainNumber: "2094", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "18.54 18.56 18.58 19.00 19.02 19.06 19.08 19.11 19.14 19.17 19.20" },
  { trainNumber: "2096", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "19.10 19.12 19.14 19.16 19.18 19.22 19.24 19.27 19.30 19.33 19.36" },
  { trainNumber: "2098", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "19.24 19.26 19.28 19.30 19.32 19.36 19.38 19.41 19.44 19.47 19.50" },
  { trainNumber: "2100", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "19.40 19.42 19.44 19.46 19.48 19.52 19.54 19.57 20.00 20.03 20.06" },
  { trainNumber: "2102", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "19.54 19.56 19.58 20.00 20.02 20.06 20.08 20.11 20.14 20.17 20.20" },
  { trainNumber: "2104", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "20.10 20.12 20.14 20.16 20.18 20.22 20.24 20.27 20.30 20.33 20.36" },
  { trainNumber: "2106", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "20.24 20.26 20.28 20.30 20.32 20.36 20.38 20.41 20.44 20.47 20.50" },
  { trainNumber: "2108", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "20.40 20.42 20.44 20.46 20.48 20.52 20.54 20.57 21.00 21.03 21.06" },
  { trainNumber: "2110", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "20.54 20.56 20.58 21.00 21.02 21.06 21.08 21.11 21.14 21.17 21.20" },
  { trainNumber: "2112", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "21.10 21.12 21.14 21.16 21.18 21.22 21.24 21.27 21.30 21.33 21.36" },
  { trainNumber: "2114", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L3", carCount: 10, notes: null, times: "21.24 21.26 21.28 21.30 21.32 21.36 21.38 21.41 21.44 21.47 21.50" },
  { trainNumber: "5776", relation: "DU - MRI", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: "Dr. KA 2115 dari TNG", times: "21.41 21.52 21.56 21.57 22.03" },
  { trainNumber: "2116", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "21.54 21.56 21.58 22.00 22.02 22.06 22.08 22.11 22.14 22.17 22.20" },
  { trainNumber: "2118", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L2", carCount: 8, notes: null, times: "22.24 22.26 22.28 22.30 22.32 22.36 22.38 22.41 22.44 22.47 22.50" },
  { trainNumber: "2120", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L4", carCount: 10, notes: null, times: "22.54 22.56 22.58 23.00 23.02 23.06 23.08 23.11 23.14 23.17 23.20" },
  { trainNumber: "2122", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L1", carCount: 10, notes: null, times: "23.15 23.17 23.19 23.21 23.23 23.27 23.29 23.32 23.35 23.38 23.41" },
  { trainNumber: "2124", relation: "DU - TNG", direction: "KE_TANGERANG", ketCode: "L5", carCount: 8, notes: null, times: "23.50 23.52 23.54 23.56 23.58 00.02 00.04 00.07 00.10 00.13 00.16" },
];

const TANGERANG_ROWS: TangerangRow[] = [
  ...TANGERANG_EAST_ROWS,
  ...TANGERANG_WEST_ROWS,
];

function toSortMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

function resolveStopCodes(relation: string): string[] {
  const normalized = relation.replace(/\s+/g, "");
  if (normalized === "TNG-DU") return TNG_TO_DU_ORDER;
  if (normalized === "DU-TNG") return DU_TO_TNG_ORDER;
  if (normalized === "MRI-DU") return MRI_TO_DU_ORDER;
  if (normalized === "DU-MRI") return DU_TO_MRI_ORDER;
  throw new Error(`Relasi Lin Tangerang tidak dikenali: ${relation}`);
}

async function main() {
  // 1. Upsert stasiun Lin Tangerang tanpa menimpa stasiun transit/bersama yang sudah ada
  for (const s of TNG_STATIONS) {
    const isShared = EXISTING_SHARED_CODES.has(s.code);
    await prisma.station.upsert({
      where: { code: s.code },
      update:
        s.code === "DU"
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

  // 2. Upsert seluruh 124 KA Lin Tangerang beserta stop-stopnya
  for (const row of TANGERANG_ROWS) {
    const stopCodes = resolveStopCodes(row.relation);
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
      row.relation === "MRI - DU"
        ? "Via Manggarai – Duri"
        : row.relation === "DU - MRI"
          ? "Via Tanah Abang – Manggarai"
          : row.direction === "KE_TANGERANG"
            ? "Via Grogol – Tangerang"
            : "Via Grogol – Duri";

    const trainData = {
      trainNumber: row.trainNumber,
      relation: row.relation,
      line: "TANGERANG",
      direction: row.direction,
      viaRoute,
      trainSeries: "205JR",
      carCount: row.carCount,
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
    `Selesai seed ${TANGERANG_ROWS.length} KA Lin Tangerang ` +
      `(${TANGERANG_EAST_ROWS.length} arah Duri, ${TANGERANG_WEST_ROWS.length} arah Tangerang).`
  );
}

main()
  .catch((err) => {
    console.error("Gagal seed Tangerang:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });