export type DepartureStatus =
  | "departed"
  | "unrealistic"
  | "hurry"
  | "recommended";

export interface DepartureRecommendation {
  /** Jam kereta berangkat (HH:mm) */
  trainTime: string;
  /** Jam maksimal berangkat dari rumah/kantor (HH:mm) */
  leaveAt: string;
  /** Target tiba di stasiun, 5 menit sebelum kereta (HH:mm) */
  arriveStationAt: string;
  /** Sisa menit sampai kereta berangkat (bisa negatif jika sudah lewat) */
  minutesUntilTrain: number;
  /** Sisa menit sampai batas waktu berangkat dari lokasi user */
  minutesUntilLeave: number;
  status: DepartureStatus;
  /** Label singkat status untuk badge */
  statusLabel: string;
  /** Penjelasan singkat untuk user */
  hint: string;
}

export const STATION_BUFFER_MINUTES = 5; // Waktu tap-in & jalan ke peron
export const TRAVEL_TIME_PRESETS = [10, 15, 20, 30, 45] as const;

/**
 * Konversi string jam ("06:15" atau "06.15") ke menit operasional KRL.
 * Jam 00:00 - 02:59 dianggap kelanjutan hari yang sama (+24 jam).
 */
export function parseTimeToServiceMinutes(timeStr: string): number | null {
  const normalized = timeStr.trim().replace(".", ":");
  const match = normalized.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;

  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

/**
 * Ambil menit operasional saat ini dalam zona waktu WIB (Asia/Jakarta).
 */
export function getNowWibServiceMinutes(date: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const h = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

/**
 * Format menit ke string HH:mm (24 jam).
 */
export function formatMinutesToHHmm(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDurationLabel(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) return `${safe} mnt`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

/**
 * Hitung rekomendasi jam keberangkatan untuk 1 jadwal kereta.
 */
export function calculateDepartureRecommendation(
  departureTime: string,
  travelMinutes: number,
  nowServiceMinutes: number
): DepartureRecommendation | null {
  const trainMinutes = parseTimeToServiceMinutes(departureTime);
  if (trainMinutes === null) return null;

  const safeTravel = Math.max(5, Math.min(120, Math.round(travelMinutes)));
  const totalPrep = safeTravel + STATION_BUFFER_MINUTES;

  const arriveStationMinutes = trainMinutes - STATION_BUFFER_MINUTES;
  const leaveMinutes = trainMinutes - totalPrep;

  const minutesUntilTrain = trainMinutes - nowServiceMinutes;
  const minutesUntilLeave = leaveMinutes - nowServiceMinutes;

  const trainTime = formatMinutesToHHmm(trainMinutes);
  const leaveAt = formatMinutesToHHmm(leaveMinutes);
  const arriveStationAt = formatMinutesToHHmm(arriveStationMinutes);

  if (minutesUntilTrain <= 0) {
    return {
      trainTime,
      leaveAt,
      arriveStationAt,
      minutesUntilTrain,
      minutesUntilLeave,
      status: "departed",
      statusLabel: "Sudah lewat",
      hint: "Kereta sudah berangkat.",
    };
  }

  if (minutesUntilTrain < safeTravel) {
    return {
      trainTime,
      leaveAt,
      arriveStationAt,
      minutesUntilTrain,
      minutesUntilLeave,
      status: "unrealistic",
      statusLabel: "Sulit terkejar",
      hint: `Sisa ${formatDurationLabel(minutesUntilTrain)}, lebih singkat dari waktu tempuh (${safeTravel} mnt).`,
    };
  }

  if (minutesUntilLeave <= 5) {
    return {
      trainTime,
      leaveAt,
      arriveStationAt,
      minutesUntilTrain,
      minutesUntilLeave,
      status: "hurry",
      statusLabel: "Segera berangkat",
      hint:
        minutesUntilLeave <= 0
          ? `Berangkat sekarang! Target tiba stasiun ${arriveStationAt}.`
          : `Berangkat ${formatDurationLabel(minutesUntilLeave)} lagi (maks ${leaveAt}).`,
    };
  }

  return {
    trainTime,
    leaveAt,
    arriveStationAt,
    minutesUntilTrain,
    minutesUntilLeave,
    status: "recommended",
    statusLabel: "Sempat",
    hint: `Siap berangkat dlm ${formatDurationLabel(minutesUntilLeave)} (maks ${leaveAt}).`,
  };
}

/**
 * Cari index kereta pertama yang paling ideal dikejar dari daftar jadwal yang tampil.
 */
export function findBestDepartureIndex(
  departureTimes: readonly string[],
  travelMinutes: number,
  nowServiceMinutes: number
): number {
  let firstHurryIndex = -1;

  for (let i = 0; i < departureTimes.length; i++) {
    const rec = calculateDepartureRecommendation(
      departureTimes[i],
      travelMinutes,
      nowServiceMinutes
    );
    if (!rec) continue;
    if (rec.status === "recommended") return i;
    if (rec.status === "hurry" && firstHurryIndex === -1) {
      firstHurryIndex = i;
    }
  }

  return firstHurryIndex;
}