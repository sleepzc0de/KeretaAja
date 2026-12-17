import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deleted = await prisma.netizenReport.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });

  return NextResponse.json({
    deletedCount: deleted.count,
    cleanedAt: new Date().toISOString(),
  });
}