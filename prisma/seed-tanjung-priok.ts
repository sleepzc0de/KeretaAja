import "dotenv/config";
import { prisma } from "../src/lib/prisma";

interface TanjungPriokRow {
  trainNumber: string;
  relation: "TPK - JAKK" | "JAKK - TPK";
  direction: "KE_JAKARTA" | "KE_TANJUNG_PRIOK";
  ketCode: "L1" | "L2";
  carCount: number;
  notes: string | null;
  // Urutan sesuai kolom tabel; null = langsung / tidak berhenti
  times: readonly (string | null)[];
}

const PRIOK_STATIONS = [
  { code: "TPK", name: "Tanjung Priok", corridor: "TANJUNG_PRIOK", sortOrder: 401 },
  { code: "JIS", name: "JIS", corridor: "TANJUNG_PRIOK", sortOrder: 402 },
  { code: "AC", name: "Ancol", corridor: "TANJUNG_PRIOK", sortOrder: 403 },
  { code: "KPB", name: "Kampung Bandan", corridor: "TRANSIT", sortOrder: 5 },
  { code: "JAKK", name: "Jakarta Kota", corridor: "TRANSIT", sortOrder: 6 },
] as const;

const EXISTING_SHARED_CODES = new Set(["KPB", "JAKK"]);

const TPK_TO_JAKK_COLUMNS = ["TPK", "JIS", "AC", "KPB", "JAKK"] as const;
const JAKK_TO_TPK_COLUMNS = ["JAKK", "KPB", "AC", "JIS", "TPK"] as const;

// 32 KA Arah Jakarta Kota (TPK - JAKK)
// L1 = langsung JIS; L2 = berhenti di JIS
const TPK_TO_JAKK_ROWS: readonly TanjungPriokRow[] = [
  { trainNumber: "2203", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["05.30", null, "05.39", "05.44", "05.48"] },
  { trainNumber: "2205", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["06.00", "06.05", "06.09", "06.14", "06.18"] },
  { trainNumber: "2207", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["06.30", null, "06.39", "06.44", "06.48"] },
  { trainNumber: "2209", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["07.00", "07.05", "07.09", "07.14", "07.18"] },
  { trainNumber: "2211", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["07.30", null, "07.39", "07.44", "07.48"] },
  { trainNumber: "2213", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["08.00", "08.05", "08.09", "08.14", "08.18"] },
  { trainNumber: "2215", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["08.30", null, "08.39", "08.44", "08.48"] },
  { trainNumber: "2217", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["09.00", "09.05", "09.09", "09.14", "09.18"] },
  { trainNumber: "2219", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["09.30", null, "09.39", "09.44", "09.48"] },
  { trainNumber: "2221", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["10.00", "10.05", "10.09", "10.14", "10.18"] },
  { trainNumber: "2223", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["10.30", null, "10.39", "10.44", "10.48"] },
  { trainNumber: "2225", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["11.00", "11.05", "11.09", "11.14", "11.18"] },
  { trainNumber: "2227", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["11.30", null, "11.39", "11.44", "11.48"] },
  { trainNumber: "2229", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["12.00", "12.05", "12.09", "12.14", "12.18"] },
  { trainNumber: "2231", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["12.30", null, "12.39", "12.44", "12.48"] },
  { trainNumber: "2233", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["13.00", "13.05", "13.09", "13.14", "13.18"] },
  { trainNumber: "2235", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["13.30", null, "13.39", "13.44", "13.48"] },
  { trainNumber: "2237", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["14.00", "14.05", "14.09", "14.14", "14.18"] },
  { trainNumber: "2239", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["14.30", null, "14.39", "14.44", "14.48"] },
  { trainNumber: "2241", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["15.00", "15.05", "15.09", "15.14", "15.18"] },
  { trainNumber: "2243", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["15.30", null, "15.39", "15.44", "15.48"] },
  { trainNumber: "2245", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["16.00", "16.05", "16.09", "16.14", "16.18"] },
  { trainNumber: "2247", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["16.30", null, "16.39", "16.44", "16.48"] },
  { trainNumber: "2249", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["17.00", "17.05", "17.09", "17.14", "17.18"] },
  { trainNumber: "2251", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["17.30", null, "17.39", "17.44", "17.48"] },
  { trainNumber: "2253", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["18.00", "18.05", "18.09", "18.14", "18.18"] },
  { trainNumber: "2255", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["18.30", null, "18.39", "18.44", "18.48"] },
  { trainNumber: "2257", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["19.00", "19.05", "19.09", "19.14", "19.18"] },
  { trainNumber: "2259", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["19.30", null, "19.39", "19.44", "19.48"] },
  { trainNumber: "2261", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["20.00", "20.05", "20.09", "20.14", "20.18"] },
  { trainNumber: "2263", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L1", carCount: 8, notes: null, times: ["20.30", null, "20.39", "20.44", "20.48"] },
  { trainNumber: "2265", relation: "TPK - JAKK", direction: "KE_JAKARTA", ketCode: "L2", carCount: 8, notes: null, times: ["21.00", "21.05", "21.09", "21.14", "21.18"] },
];

// 32 KA Arah Tanjung Priok (JAKK - TPK)
// Seluruh KA arah Tanjung Priok melintas langsung JIS
const JAKK_TO_TPK_ROWS: readonly TanjungPriokRow[] = [
  { trainNumber: "2200", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["05.00", "05.03", "05.08", null, "05.17"] },
  { trainNumber: "2202", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["05.30", "05.33", "05.38", null, "05.47"] },
  { trainNumber: "2204", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["06.00", "06.03", "06.08", null, "06.17"] },
  { trainNumber: "2206", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["06.30", "06.33", "06.38", null, "06.47"] },
  { trainNumber: "2208", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["07.00", "07.03", "07.08", null, "07.17"] },
  { trainNumber: "2210", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["07.30", "07.33", "07.38", null, "07.47"] },
  { trainNumber: "2212", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["08.00", "08.03", "08.08", null, "08.17"] },
  { trainNumber: "2214", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["08.30", "08.33", "08.38", null, "08.47"] },
  { trainNumber: "2216", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["09.00", "09.03", "09.08", null, "09.17"] },
  { trainNumber: "2218", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["09.30", "09.33", "09.38", null, "09.47"] },
  { trainNumber: "2220", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["10.00", "10.03", "10.08", null, "10.17"] },
  { trainNumber: "2222", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["10.30", "10.33", "10.38", null, "10.47"] },
  { trainNumber: "2224", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["11.00", "11.03", "11.08", null, "11.17"] },
  { trainNumber: "2226", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["11.30", "11.33", "11.38", null, "11.47"] },
  { trainNumber: "2228", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["12.00", "12.03", "12.08", null, "12.17"] },
  { trainNumber: "2230", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["12.30", "12.33", "12.38", null, "12.47"] },
  { trainNumber: "2232", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["13.00", "13.03", "13.08", null, "13.17"] },
  { trainNumber: "2234", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["13.30", "13.33", "13.38", null, "13.47"] },
  { trainNumber: "2236", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["14.00", "14.03", "14.08", null, "14.17"] },
  { trainNumber: "2238", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["14.30", "14.33", "14.38", null, "14.47"] },
  { trainNumber: "2240", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["15.00", "15.03", "15.08", null, "15.17"] },
  { trainNumber: "2242", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["15.30", "15.33", "15.38", null, "15.47"] },
  { trainNumber: "2244", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["16.00", "16.03", "16.08", null, "16.17"] },
  { trainNumber: "2246", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["16.30", "16.33", "16.38", null, "16.47"] },
  { trainNumber: "2248", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["17.00", "17.03", "17.08", null, "17.17"] },
  { trainNumber: "2250", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["17.30", "17.33", "17.38", null, "17.47"] },
  { trainNumber: "2252", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["18.00", "18.03", "18.08", null, "18.17"] },
  { trainNumber: "2254", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["18.30", "18.33", "18.38", null, "18.47"] },
  { trainNumber: "2256", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["19.00", "19.03", "19.08", null, "19.17"] },
  { trainNumber: "2258", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["19.30", "19.33", "19.38", null, "19.47"] },
  { trainNumber: "2260", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L1", carCount: 8, notes: null, times: ["20.00", "20.03", "20.08", null, "20.17"] },
  { trainNumber: "2262", relation: "JAKK - TPK", direction: "KE_TANJUNG_PRIOK", ketCode: "L2", carCount: 8, notes: null, times: ["20.30", "20.33", "20.38", null, "20.47"] },
];

const TANJUNG_PRIOK_ROWS: readonly TanjungPriokRow[] = [
  ...TPK_TO_JAKK_ROWS,
  ...JAKK_TO_TPK_ROWS,
];

function toSortMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

async function main() {
  // 1. Upsert stasiun Lin Tanjung Priok; tandai JAKK & KPB sebagai TRANSIT
  for (const s of PRIOK_STATIONS) {
    const isShared = EXISTING_SHARED_CODES.has(s.code);
    await prisma.station.upsert({
      where: { code: s.code },
      update:
        s.code === "JAKK" || s.code === "KPB"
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

  // 2. Upsert seluruh 64 KA Lin Tanjung Priok beserta stop yang disinggahi
  for (const row of TANJUNG_PRIOK_ROWS) {
    const columns =
      row.relation === "TPK - JAKK" ? TPK_TO_JAKK_COLUMNS : JAKK_TO_TPK_COLUMNS;

    if (columns.length !== row.times.length) {
      throw new Error(
        `Jumlah kolom jam tidak cocok untuk KA ${row.trainNumber} (${row.relation})`
      );
    }

    const stopsData = columns
      .map((stationCode, idx) => {
        const raw = row.times[idx];
        if (!raw) return null;
        const departureTime = raw.replace(".", ":");
        return {
          stationCode,
          departureTime,
          sortMinutes: toSortMinutes(departureTime),
        };
      })
      .filter((stop): stop is NonNullable<typeof stop> => stop !== null)
      .map((stop, idx) => ({
        ...stop,
        stopOrder: idx + 1,
      }));

    const stopsAtJis = stopsData.some((s) => s.stationCode === "JIS");
    const viaRoute =
      row.relation === "TPK - JAKK"
        ? stopsAtJis
          ? "Via JIS – Ancol – Kampung Bandan"
          : "Via Ancol – Kampung Bandan (Langsung JIS)"
        : "Via Kampung Bandan – Ancol (Langsung JIS)";

    const trainData = {
      trainNumber: row.trainNumber,
      relation: row.relation,
      line: "TANJUNG_PRIOK",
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
    `Selesai seed ${TANJUNG_PRIOK_ROWS.length} KA Lin Tanjung Priok ` +
      `(${TPK_TO_JAKK_ROWS.length} arah Jakarta Kota, ${JAKK_TO_TPK_ROWS.length} arah Tanjung Priok).`
  );
}

main()
  .catch((err) => {
    console.error("Gagal seed Tanjung Priok:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });