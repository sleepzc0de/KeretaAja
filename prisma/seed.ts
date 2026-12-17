import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { STATIONS, type KrlLine } from "../src/lib/stations";

const prisma = new PrismaClient();

function parseTimeToMinutes(raw: string): { formatted: string; minutes: number } {
  const normalized = raw.trim().replace(".", ":");
  const [hStr, mStr] = normalized.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  // Jam 00:xx - 02:xx adalah kelanjutan perjalanan malam (mis. KA 1443 tiba 00:07)
  const adjustedHour = h < 3 ? h + 24 : h;
  return {
    formatted: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    minutes: adjustedHour * 60 + m,
  };
}

function parseSarana(sarana: string): { series: string; carCount: number } {
  const match = sarana.trim().match(/^(.+?)\s*\((\d+)\)$/);
  if (!match) return { series: sarana.trim() || "KRL", carCount: 10 };
  return { series: match[1].trim(), carCount: parseInt(match[2], 10) };
}

function detectLineAndDirection(headers: string[]): {
  line: KrlLine;
  direction: string;
} | null {
  const jakkIdx = headers.indexOf("JAKK");
  const ckrIdx = headers.indexOf("CKR");
  const booIdx = headers.indexOf("BOO");
  const nmoIdx = headers.indexOf("NMO");

  if (ckrIdx !== -1 && jakkIdx !== -1) {
    return {
      line: "CIKARANG",
      direction: jakkIdx < ckrIdx ? "KE_CIKARANG" : "KE_JAKARTA",
    };
  }

  if ((booIdx !== -1 || nmoIdx !== -1) && jakkIdx !== -1) {
    const southIdx = booIdx !== -1 ? booIdx : nmoIdx;
    return {
      line: "BOGOR",
      direction: jakkIdx < southIdx ? "KE_BOGOR" : "KE_JAKARTA",
    };
  }

  return null;
}

async function importTsvFile(filePath: string) {
  const fileName = path.basename(filePath);
  const content = fs.readFileSync(filePath, "utf-8").trim();
  if (!content) {
    console.warn(`Lewati ${fileName}: file kosong.`);
    return 0;
  }

  const lines = content.split(/\r?\n/);
  const headers = lines[0].split("\t").map((h) => h.trim());

  const detected = detectLineAndDirection(headers);
  if (!detected) {
    console.warn(`Lewati ${fileName}: header Lin Cikarang/Bogor tidak dikenali.`);
    return 0;
  }

  const { line, direction } = detected;
  const stationCodes = new Set<string>(STATIONS.map((s) => s.code));

  const notesIdx = headers.indexOf("Keterangan");
  const ketIdx = headers.indexOf("Ket.");
  const saranaIdx = headers.indexOf("Sarana");

  let imported = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split("\t");
    if (cols.length < 3) continue;

    const trainNumber = cols[0]?.trim();
    const relation = cols[1]?.trim();
    // Mendukung nomor KA dengan akhiran huruf fakultatif, misal 1149F
    if (!trainNumber || !relation || !/^\d+[A-Z]?$/i.test(trainNumber)) continue;

    const rawNote = notesIdx !== -1 ? cols[notesIdx]?.trim() : "";
    const notes = !rawNote || rawNote === "-" ? null : rawNote;
    const ketCode = ketIdx !== -1 ? cols[ketIdx]?.trim() || null : null;
    const rawSarana = saranaIdx !== -1 ? cols[saranaIdx] || "" : "";
    const { series, carCount } = parseSarana(rawSarana);

    const stopsData: {
      stationCode: string;
      departureTime: string;
      sortMinutes: number;
      stopOrder: number;
    }[] = [];

    let order = 1;

    headers.forEach((header, idx) => {
      if (stationCodes.has(header)) {
        const val = cols[idx]?.trim();
        if (val && /^\d{1,2}[.:]\d{2}$/.test(val)) {
          const { formatted, minutes } = parseTimeToMinutes(val);
          stopsData.push({
            stationCode: header,
            departureTime: formatted,
            sortMinutes: minutes,
            stopOrder: order++,
          });
        }
      }
    });

    if (stopsData.length < 2) {
      console.warn(
        `⚠ Lewati KA ${trainNumber} (${relation}) di ${fileName}: data stasiun tidak lengkap (${stopsData.length} berhenti).`
      );
      continue;
    }

    let viaRoute = "Via Manggarai";
    if (line === "CIKARANG") {
      const passesSenen = stopsData.some((s) =>
        ["POK", "KMT", "GST", "PSE", "KMO", "RJW"].includes(s.stationCode)
      );
      const passesManggarai = stopsData.some((s) =>
        ["MTR", "MRI", "SUD", "SUDB", "THB", "DU", "AK"].includes(s.stationCode)
      );
      viaRoute = passesSenen
        ? "Via Pasar Senen"
        : passesManggarai
          ? "Via Manggarai"
          : "Jalur Utama (Lokal)";
    } else {
      const passesNambo = stopsData.some((s) =>
        ["NMO", "CBN", "PDRG"].includes(s.stationCode)
      );
      const onlyBogorDepok = stopsData.every((s) =>
        ["BOO", "CLT", "BJD", "CTA", "DP"].includes(s.stationCode)
      );
      viaRoute = passesNambo
        ? "Cabang Nambo"
        : onlyBogorDepok
          ? "Lokal Bogor – Depok"
          : "Jalur Bogor";
    }

    await prisma.train.upsert({
      where: { trainNumber },
      update: {
        relation,
        line,
        direction,
        viaRoute,
        trainSeries: series,
        carCount,
        ketCode,
        notes,
        stops: {
          deleteMany: {},
          create: stopsData,
        },
      },
      create: {
        trainNumber,
        relation,
        line,
        direction,
        viaRoute,
        trainSeries: series,
        carCount,
        ketCode,
        notes,
        stops: {
          create: stopsData,
        },
      },
    });

    imported++;
  }

  console.log(`✔ ${fileName} [${line} | ${direction}]: ${imported} KA berhasil diimpor.`);
  return imported;
}

async function main() {
  // 1. Seed 52 Stasiun unik (Cikarang + Transit + Bogor/Nambo)
  for (const st of STATIONS) {
    await prisma.station.upsert({
      where: { code: st.code },
      update: {
        name: st.name,
        corridor: st.corridor,
        lines: [...st.lines],
        sortOrder: st.sortOrder,
      },
      create: {
        code: st.code,
        name: st.name,
        corridor: st.corridor,
        lines: [...st.lines],
        sortOrder: st.sortOrder,
      },
    });
  }

  // 2. Baca seluruh file .tsv di prisma/data/
  const dataDir = path.join(process.cwd(), "prisma/data");
  if (!fs.existsSync(dataDir)) {
    throw new Error(`Folder tidak ditemukan: ${dataDir}`);
  }

  const tsvFiles = fs
    .readdirSync(dataDir)
    .filter((f) => f.toLowerCase().endsWith(".tsv"))
    .sort();

  if (tsvFiles.length === 0) {
    throw new Error("Tidak ada file .tsv di dalam folder prisma/data/.");
  }

  let total = 0;
  for (const file of tsvFiles) {
    total += await importTsvFile(path.join(dataDir, file));
  }

  console.log(`Seed selesai. Total ${total} perjalanan KRL tersimpan.`);
}

main()
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());