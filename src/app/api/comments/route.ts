import { createHash } from "crypto";
import { connection, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const COMMENT_TTL_MS = 5 * 60 * 1000; // 5 menit
const MAX_COMMENTS_BEFORE_COOLDOWN = 3; // Maks 3x komen
const COOLDOWN_MS = 30 * 60 * 1000; // Tunggu 30 menit
const MAX_VISIBLE_COMMENTS = 30; // Ambil 30 komentar terbaru per KA
const COOKIE_NAME = "krl_netizen_uid";
const COOLDOWN_NOTIF_TEXT =
  "Sabar, tahan, tenangin dulu jempolnya yaa gaes :)";

const ALLOWED_LINES = new Set([
  "ALL",
  "CIKARANG",
  "BOGOR",
  "RANGKASBITUNG",
  "TANGERANG",
  "TANJUNG_PRIOK",
]);

function resolveClientKey(req: NextRequest): {
  clientKey: string;
  shouldSetCookie: boolean;
} {
  const existingCookie = req.cookies.get(COOKIE_NAME)?.value?.trim();
  if (existingCookie && /^[a-f0-9]{32}$/.test(existingCookie)) {
    return { clientKey: existingCookie, shouldSetCookie: false };
  }

  const forwardedFor = req.headers.get("x-forwarded-for") ?? "";
  const ip =
    forwardedFor.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown-ip";
  const ua = req.headers.get("user-agent") ?? "unknown-ua";

  const hashed = createHash("sha256")
    .update(`${ip}|${ua}`)
    .digest("hex")
    .slice(0, 32);

  return { clientKey: hashed, shouldSetCookie: true };
}

function attachClientCookie(
  res: NextResponse,
  clientKey: string,
  shouldSetCookie: boolean
) {
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  if (!shouldSetCookie) return res;

  res.cookies.set(COOKIE_NAME, clientKey, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

function computeQuotaState(
  record: { count: number; cooldownUntil: Date | null; updatedAt: Date } | null,
  now: Date
) {
  if (!record) {
    return {
      used: 0,
      remaining: MAX_COMMENTS_BEFORE_COOLDOWN,
      cooldownUntil: null as string | null,
      retryAfterSeconds: 0,
    };
  }

  if (record.cooldownUntil && record.cooldownUntil > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((record.cooldownUntil.getTime() - now.getTime()) / 1000)
    );
    return {
      used: MAX_COMMENTS_BEFORE_COOLDOWN,
      remaining: 0,
      cooldownUntil: record.cooldownUntil.toISOString(),
      retryAfterSeconds,
    };
  }

  const inactiveExpired =
    now.getTime() - record.updatedAt.getTime() >= COOLDOWN_MS;
  if (record.cooldownUntil || inactiveExpired) {
    return {
      used: 0,
      remaining: MAX_COMMENTS_BEFORE_COOLDOWN,
      cooldownUntil: null as string | null,
      retryAfterSeconds: 0,
    };
  }

  const used = Math.min(record.count, MAX_COMMENTS_BEFORE_COOLDOWN);
  return {
    used,
    remaining: Math.max(0, MAX_COMMENTS_BEFORE_COOLDOWN - used),
    cooldownUntil: null as string | null,
    retryAfterSeconds: 0,
  };
}

function normalizeTrainNumber(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
}

export async function GET(req: NextRequest) {
  // Tandai route sebagai dinamis sebelum masuk blok try/catch
  await connection();

  const now = new Date();
  const cutoff = new Date(now.getTime() - COMMENT_TTL_MS);
  const { clientKey, shouldSetCookie } = resolveClientKey(req);

  const searchParams = req.nextUrl.searchParams;
  const countsOnly = searchParams.get("counts") === "1";
  const trainNumber = normalizeTrainNumber(searchParams.get("trainNumber"));

  try {
    // Mode ringkas: ambil jumlah komentar aktif 5 menit terakhir per No. KA
    if (countsOnly) {
      const [grouped, rateLimit] = await Promise.all([
        prisma.netizenComment.groupBy({
          by: ["trainNumber"],
          where: {
            createdAt: { gte: cutoff },
            trainNumber: { not: "GENERAL" },
          },
          _count: { _all: true },
        }),
        prisma.commentRateLimit.findUnique({
          where: { clientKey },
        }),
      ]);

      const counts: Record<string, number> = {};
      for (const row of grouped) {
        counts[row.trainNumber] = row._count._all;
      }

      const res = NextResponse.json({
        counts,
        quota: computeQuotaState(rateLimit, now),
        serverTime: now.toISOString(),
      });
      return attachClientCookie(res, clientKey, shouldSetCookie);
    }

    // Mode detail: ambil komentar khusus untuk 1 No. KA
    const [comments, rateLimit] = await Promise.all([
      prisma.netizenComment.findMany({
        where: {
          createdAt: { gte: cutoff },
          ...(trainNumber ? { trainNumber } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: MAX_VISIBLE_COMMENTS,
      }),
      prisma.commentRateLimit.findUnique({
        where: { clientKey },
      }),
    ]);

    const res = NextResponse.json({
      trainNumber: trainNumber || null,
      comments: comments.map((c) => ({
        id: c.id,
        trainNumber: c.trainNumber,
        stationCode: c.stationCode,
        author: c.author,
        line: c.line,
        message: c.message,
        createdAt: c.createdAt.toISOString(),
        expiresAt: new Date(
          c.createdAt.getTime() + COMMENT_TTL_MS
        ).toISOString(),
      })),
      quota: computeQuotaState(rateLimit, now),
      ttlMinutes: 5,
      cooldownMinutes: 30,
      maxComments: MAX_COMMENTS_BEFORE_COOLDOWN,
      serverTime: now.toISOString(),
    });

    return attachClientCookie(res, clientKey, shouldSetCookie);
  } catch (error) {
    console.error("GET /api/comments error:", error);
    return NextResponse.json(
      { error: "Gagal memuat komentar kereta." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Payload tidak valid." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const trainNumber = normalizeTrainNumber(body.trainNumber);
    if (!trainNumber) {
      return NextResponse.json(
        { error: "Nomor KA wajib disertakan." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawMessage =
      typeof body.message === "string" ? body.message.trim() : "";
    const rawAuthor = typeof body.author === "string" ? body.author.trim() : "";
    const rawLine =
      typeof body.line === "string" ? body.line.trim().toUpperCase() : "ALL";
    const rawStation =
      typeof body.stationCode === "string"
        ? body.stationCode.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6)
        : "";

    if (rawMessage.length < 2) {
      return NextResponse.json(
        { error: "Komentar minimal 2 karakter." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (rawMessage.length > 240) {
      return NextResponse.json(
        { error: "Komentar maksimal 240 karakter." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const author = rawAuthor ? rawAuthor.slice(0, 30) : "Netizen KRL";
    const line = ALLOWED_LINES.has(rawLine) ? rawLine : "ALL";
    const stationCode = rawStation || null;

    const now = new Date();
    const cutoff = new Date(now.getTime() - COMMENT_TTL_MS);
    const { clientKey, shouldSetCookie } = resolveClientKey(req);

    const result = await prisma.$transaction(async (tx) => {
      // Bersihkan komentar kedaluwarsa (> 5 menit)
      await tx.netizenComment.deleteMany({
        where: { createdAt: { lt: cutoff } },
      });

      const existingLimit = await tx.commentRateLimit.findUnique({
        where: { clientKey },
      });

      const currentQuota = computeQuotaState(existingLimit, now);

      if (currentQuota.retryAfterSeconds > 0) {
        return {
          blocked: true as const,
          quota: currentQuota,
        };
      }

      const nextCount = currentQuota.used + 1;
      const reachedLimit = nextCount >= MAX_COMMENTS_BEFORE_COOLDOWN;
      const nextCooldownUntil = reachedLimit
        ? new Date(now.getTime() + COOLDOWN_MS)
        : null;

      await tx.commentRateLimit.upsert({
        where: { clientKey },
        update: {
          count: nextCount,
          cooldownUntil: nextCooldownUntil,
        },
        create: {
          clientKey,
          count: nextCount,
          cooldownUntil: nextCooldownUntil,
        },
      });

      const created = await tx.netizenComment.create({
        data: {
          trainNumber,
          stationCode,
          author,
          line,
          message: rawMessage,
        },
      });

      return {
        blocked: false as const,
        comment: created,
        quota: {
          used: nextCount,
          remaining: Math.max(0, MAX_COMMENTS_BEFORE_COOLDOWN - nextCount),
          cooldownUntil: nextCooldownUntil
            ? nextCooldownUntil.toISOString()
            : null,
          retryAfterSeconds: nextCooldownUntil
            ? Math.ceil(COOLDOWN_MS / 1000)
            : 0,
        },
      };
    });

    if (result.blocked) {
      const res = NextResponse.json(
        {
          error: COOLDOWN_NOTIF_TEXT,
          quota: result.quota,
        },
        { status: 429 }
      );
      return attachClientCookie(res, clientKey, shouldSetCookie);
    }

    const res = NextResponse.json(
      {
        comment: {
          id: result.comment.id,
          trainNumber: result.comment.trainNumber,
          stationCode: result.comment.stationCode,
          author: result.comment.author,
          line: result.comment.line,
          message: result.comment.message,
          createdAt: result.comment.createdAt.toISOString(),
          expiresAt: new Date(
            result.comment.createdAt.getTime() + COMMENT_TTL_MS
          ).toISOString(),
        },
        quota: result.quota,
      },
      { status: 201 }
    );

    return attachClientCookie(res, clientKey, shouldSetCookie);
  } catch (error) {
    console.error("POST /api/comments error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim komentar." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}