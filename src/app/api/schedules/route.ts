import { connection, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_LINES = new Set([
  "CIKARANG",
  "BOGOR",
  "RANGKASBITUNG",
  "TANGERANG",
  "TANJUNG_PRIOK",
]);

const ALLOWED_DIRECTIONS = new Set([
  "KE_JAKARTA",
  "KE_CIKARANG",
  "KE_BOGOR",
  "KE_RANGKASBITUNG",
  "KE_TANGERANG",
  "KE_TANJUNG_PRIOK",
]);

export async function GET(req: NextRequest) {
  // Tandai route sebagai dinamis sebelum masuk blok try/catch
  await connection();

  const searchParams = req.nextUrl.searchParams;
  const station = (searchParams.get("station") ?? "MRI").trim().toUpperCase();
  const rawTo = (searchParams.get("to") ?? "").trim().toUpperCase();
  const to = rawTo && rawTo !== station ? rawTo : "";
  const rawLine = (searchParams.get("line") ?? "ALL").trim().toUpperCase();
  const rawDirection = (searchParams.get("direction") ?? "ALL")
    .trim()
    .toUpperCase();

  const lineFilter =
    rawLine !== "ALL" && ALLOWED_LINES.has(rawLine) ? rawLine : undefined;
  const directionFilter =
    rawDirection !== "ALL" && ALLOWED_DIRECTIONS.has(rawDirection)
      ? rawDirection
      : undefined;

  try {
    const trains = await prisma.train.findMany({
      where: {
        ...(lineFilter ? { line: lineFilter } : {}),
        ...(directionFilter ? { direction: directionFilter } : {}),
        AND: [
          { stops: { some: { stationCode: station } } },
          ...(to ? [{ stops: { some: { stationCode: to } } }] : []),
        ],
      },
      include: {
        stops: {
          orderBy: { stopOrder: "asc" },
        },
      },
    });

    const schedules = trains
      .map((train) => {
        const originStop = train.stops.find((s) => s.stationCode === station);
        if (!originStop) return null;

        let destStop = null;
        if (to) {
          destStop =
            train.stops.find(
              (s) => s.stationCode === to && s.stopOrder > originStop.stopOrder
            ) ?? null;
          if (!destStop) return null;
        }

        const durationMinutes = destStop
          ? Math.max(1, destStop.sortMinutes - originStop.sortMinutes)
          : null;

        return {
          id: train.id,
          trainNumber: train.trainNumber,
          relation: train.relation,
          line: train.line,
          direction: train.direction,
          viaRoute: train.viaRoute,
          trainSeries: train.trainSeries,
          carCount: train.carCount,
          ketCode: train.ketCode,
          notes: train.notes,
          departureTime: originStop.departureTime.replace(".", ":"),
          sortMinutes: originStop.sortMinutes,
          arrivalTime: destStop
            ? destStop.departureTime.replace(".", ":")
            : null,
          durationMinutes,
          stops: train.stops.map((s) => ({
            stationCode: s.stationCode,
            departureTime: s.departureTime.replace(".", ":"),
            stopOrder: s.stopOrder,
          })),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.sortMinutes - b.sortMinutes);

    return NextResponse.json(
      {
        station,
        to: to || null,
        line: lineFilter ?? "ALL",
        direction: directionFilter ?? "ALL",
        total: schedules.length,
        schedules,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/schedules error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data jadwal KRL dari database." },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}