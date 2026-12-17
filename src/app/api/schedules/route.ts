import { NextRequest, NextResponse } from "next/server";
import {
  applyCommentCountsToFallback,
  isWithinTimeWindow,
  mapTrainToScheduleDto,
  type IndexedTrain,
  type RouteFallbackInfo,
} from "@/lib/route-planner";
import {
  getCachedCommentCounts,
  getCachedRouteFallback,
  getCachedScheduleIndex,
} from "@/lib/schedule-cache";

const VALID_LINES = new Set(["CIKARANG", "BOGOR", "RANGKASBITUNG"]);
const VALID_DIRECTIONS = new Set([
  "KE_JAKARTA",
  "KE_CIKARANG",
  "KE_BOGOR",
  "KE_RANGKASBITUNG",
]);
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function toSortMinutes(hhmm: string): number | null {
  const match = hhmm.trim().match(TIME_REGEX);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const adjustedHour = h < 3 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  try {
    const rawLine = (searchParams.get("line") || "ALL").toUpperCase();
    const line = VALID_LINES.has(rawLine) ? rawLine : "ALL";

    const rawDirection = (searchParams.get("direction") || "").toUpperCase();
    const direction = VALID_DIRECTIONS.has(rawDirection) ? rawDirection : "";

    const from = (searchParams.get("from") || "").trim().toUpperCase().slice(0, 10);
    const to = (searchParams.get("to") || "").trim().toUpperCase().slice(0, 10);
    const q = (searchParams.get("q") || "").trim().slice(0, 60).toLowerCase();

    const allDay = searchParams.get("allDay") === "true";
    const timeFromRaw = (searchParams.get("timeFrom") || "").trim();
    const timeToRaw = (searchParams.get("timeTo") || "").trim();

    const timeFrom = !allDay && TIME_REGEX.test(timeFromRaw) ? timeFromRaw : "";
    const timeTo = !allDay && TIME_REGEX.test(timeToRaw) ? timeToRaw : "";
    const startMin = timeFrom ? toSortMinutes(timeFrom) : null;
    const endMin = timeTo ? toSortMinutes(timeTo) : null;

    const [index, commentCounts] = await Promise.all([
      getCachedScheduleIndex(),
      getCachedCommentCounts(),
    ]);

    let candidates: IndexedTrain[];
    if (from) {
      candidates = (index.trainsAtStation.get(from) || []).map((e) => e.indexed);
    } else if (to) {
      candidates = (index.trainsAtStation.get(to) || []).map((e) => e.indexed);
    } else {
      candidates = index.indexedTrains;
    }

    const filtered = candidates
      .filter((indexed) => {
        const train = indexed.record;
        if (line !== "ALL" && train.line !== line) return false;
        if (direction && train.direction !== direction) return false;

        if (q) {
          const hit =
            train.trainNumber.toLowerCase().includes(q) ||
            train.relation.toLowerCase().includes(q) ||
            train.viaRoute.toLowerCase().includes(q);
          if (!hit) return false;
        }

        const fromIdx = from ? indexed.stopIndex.get(from) : undefined;
        const toIdx = to ? indexed.stopIndex.get(to) : undefined;

        if (from && to) {
          return fromIdx !== undefined && toIdx !== undefined && toIdx > fromIdx;
        }
        if (from) {
          return fromIdx !== undefined && fromIdx < train.stops.length - 1;
        }
        if (to) {
          return toIdx !== undefined && toIdx > 0;
        }
        return true;
      })
      .map((indexed) =>
        mapTrainToScheduleDto(
          indexed.record,
          from,
          to,
          commentCounts.get(indexed.record.id) ?? 0
        )
      )
      .filter((item) => isWithinTimeWindow(item.sortMinutes, startMin, endMin))
      .sort((a, b) => a.sortMinutes - b.sortMinutes);

    let fallback: RouteFallbackInfo | null = null;

    if (filtered.length === 0 && from && to) {
      const cacheKey = `${from}|${to}|${allDay ? "ALL" : "WIN"}|${timeFrom}|${timeTo}`;
      const rawFallback = getCachedRouteFallback({
        index,
        fromCode: from,
        toCode: to,
        startMin,
        endMin,
        allDay,
        cacheKey,
      });
      fallback = applyCommentCountsToFallback(rawFallback, commentCounts);
    }

    return NextResponse.json(
      { data: filtered, fallback },
      {
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/schedules error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil jadwal dari database." },
      { status: 500 }
    );
  }
}