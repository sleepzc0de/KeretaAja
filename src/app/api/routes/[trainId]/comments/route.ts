import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  CHECK_IP_LIMIT,
  MAX_COMMENTS_PER_USER,
  attachIdentityCookie,
  buildIdentityWhere,
  resolveCommentIdentity,
} from "@/lib/comment-identity";
import { incrementCachedCommentCount } from "@/lib/schedule-cache";

type RouteContext = {
  params: Promise<{ trainId: string }>;
};

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
};

function parseTrainId(raw: string): number | null {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { trainId: rawTrainId } = await context.params;
    const trainId = parseTrainId(rawTrainId);
    if (!trainId) {
      return NextResponse.json(
        { error: "ID rute tidak valid." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const train = await prisma.train.findUnique({
      where: { id: trainId },
      select: { id: true },
    });
    if (!train) {
      return NextResponse.json(
        { error: "Rute kereta tidak ditemukan." },
        { status: 404, headers: PRIVATE_HEADERS }
      );
    }

    const identity = resolveCommentIdentity(req);
    const identityWhere = buildIdentityWhere(identity);

    const [comments, used] = await Promise.all([
      prisma.routeComment.findMany({
        where: { trainId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          trainId: true,
          displayName: true,
          message: true,
          createdAt: true,
        },
      }),
      prisma.routeComment.count({ where: identityWhere }),
    ]);

    const res = NextResponse.json(
      {
        data: comments,
        totalComments: comments.length,
        quota: {
          used,
          max: MAX_COMMENTS_PER_USER,
          remaining: Math.max(0, MAX_COMMENTS_PER_USER - used),
        },
      },
      { headers: PRIVATE_HEADERS }
    );
    attachIdentityCookie(req, res, identity.newCookieValue);
    return res;
  } catch (err) {
    console.error("GET /api/routes/[trainId]/comments error:", err);
    return NextResponse.json(
      { error: "Gagal memuat komentar rute." },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { trainId: rawTrainId } = await context.params;
    const trainId = parseTrainId(rawTrainId);
    if (!trainId) {
      return NextResponse.json(
        { error: "ID rute tidak valid." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const train = await prisma.train.findUnique({
      where: { id: trainId },
      select: { id: true },
    });
    if (!train) {
      return NextResponse.json(
        { error: "Rute kereta tidak ditemukan." },
        { status: 404, headers: PRIVATE_HEADERS }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Format data JSON tidak valid." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const rawMessage =
      typeof (body as { message?: unknown })?.message === "string"
        ? (body as { message: string }).message.trim()
        : "";
    const rawName =
      typeof (body as { displayName?: unknown })?.displayName === "string"
        ? (body as { displayName: string }).displayName.trim()
        : "";

    if (rawMessage.length < 3) {
      return NextResponse.json(
        { error: "Komentar minimal 3 karakter." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }
    if (rawMessage.length > 280) {
      return NextResponse.json(
        { error: "Komentar maksimal 280 karakter." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }
    if (rawName.length > 40) {
      return NextResponse.json(
        { error: "Nama panggilan maksimal 40 karakter." },
        { status: 400, headers: PRIVATE_HEADERS }
      );
    }

    const identity = resolveCommentIdentity(req);
    const identityWhere = buildIdentityWhere(identity);

    const result = await prisma.$transaction(async (tx) => {
      const lockKeys = [
        identity.authorTokenHash,
        ...(CHECK_IP_LIMIT && identity.ipHash ? [identity.ipHash] : []),
      ].sort();

      for (const key of lockKeys) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
      }

      const used = await tx.routeComment.count({ where: identityWhere });
      if (used >= MAX_COMMENTS_PER_USER) {
        return { blocked: true as const, used };
      }

      const created = await tx.routeComment.create({
        data: {
          trainId,
          authorTokenHash: identity.authorTokenHash,
          ipHash: identity.ipHash,
          displayName: rawName || null,
          message: rawMessage,
        },
        select: {
          id: true,
          trainId: true,
          displayName: true,
          message: true,
          createdAt: true,
        },
      });

      const totalComments = await tx.routeComment.count({ where: { trainId } });
      return {
        blocked: false as const,
        created,
        used: used + 1,
        totalComments,
      };
    });

    if (result.blocked) {
      const res = NextResponse.json(
        {
          error: `Batas komentar Anda sudah habis (maksimal ${MAX_COMMENTS_PER_USER}x).`,
          quota: {
            used: result.used,
            max: MAX_COMMENTS_PER_USER,
            remaining: 0,
          },
        },
        { status: 429, headers: PRIVATE_HEADERS }
      );
      attachIdentityCookie(req, res, identity.newCookieValue);
      return res;
    }

    incrementCachedCommentCount(trainId);

    const res = NextResponse.json(
      {
        data: result.created,
        totalComments: result.totalComments,
        quota: {
          used: result.used,
          max: MAX_COMMENTS_PER_USER,
          remaining: Math.max(0, MAX_COMMENTS_PER_USER - result.used),
        },
      },
      { status: 201, headers: PRIVATE_HEADERS }
    );
    attachIdentityCookie(req, res, identity.newCookieValue);
    return res;
  } catch (err) {
    console.error("POST /api/routes/[trainId]/comments error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim komentar." },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }
}