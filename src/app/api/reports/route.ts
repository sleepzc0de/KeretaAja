import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ReportStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const station = searchParams.get("station") || undefined;
    const now = new Date();

    const reports = await prisma.netizenReport.findMany({
      where: {
        expiresAt: { gt: now },
        ...(station ? { stationCode: station } : {}),
      },
      include: { station: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ data: reports });
  } catch (err) {
    console.error("GET /api/reports error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil laporan netizen." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { stationCode, trainNumber, status, message } = body;

    if (!stationCode || !message || message.trim().length < 3) {
      return NextResponse.json(
        { error: "Stasiun dan pesan minimal 3 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const validStatuses: ReportStatus[] = ["AMAN", "PADAT", "GANGGUAN"];
    const safeStatus: ReportStatus = validStatuses.includes(status)
      ? status
      : "AMAN";

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const created = await prisma.netizenReport.create({
      data: {
        stationCode,
        trainNumber: trainNumber?.trim() || null,
        status: safeStatus,
        message: message.trim().slice(0, 280),
        expiresAt,
      },
      include: { station: true },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reports error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim laporan anonim." },
      { status: 500 }
    );
  }
}