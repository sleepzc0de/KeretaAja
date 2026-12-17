import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";

export const MAX_COMMENTS_PER_USER = 3;
// Ubah ke false jika nantinya memakai shared WiFi kantor/kampus agar user satu WiFi tidak berbagi kuota IP
export const CHECK_IP_LIMIT = true;

const COOKIE_NAME = "krl_comment_uid";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX64_REGEX = /^[0-9a-f]{64}$/i;

function getSecret(): string {
  return (
    process.env.COMMENT_TOKEN_SECRET ||
    "dev-only-krl-comment-secret-wajib-ganti-di-env"
  );
}

function signUid(uid: string): string {
  return crypto.createHmac("sha256", getSecret()).update(uid).digest("hex");
}

function verifySignedToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const dotIdx = raw.indexOf(".");
  if (dotIdx === -1) return null;

  const uid = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!UUID_REGEX.test(uid) || !HEX64_REGEX.test(sig)) return null;

  const expected = signUid(uid);
  const sigBuf = Buffer.from(sig, "hex");
  const expectedBuf = Buffer.from(expected, "hex");

  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  return uid;
}

function hashIdentity(prefix: string, value: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${prefix}:${value}`)
    .digest("hex");
}

function getClientIp(req: NextRequest): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  const raw =
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "";
  if (!raw) return null;
  return raw.replace(/^::ffff:/, "");
}

export interface CommentIdentity {
  authorTokenHash: string;
  ipHash: string | null;
  newCookieValue: string | null;
}

export function resolveCommentIdentity(req: NextRequest): CommentIdentity {
  const existingCookie = req.cookies.get(COOKIE_NAME)?.value;
  let uid = verifySignedToken(existingCookie);
  let newCookieValue: string | null = null;

  if (!uid) {
    uid = crypto.randomUUID();
    newCookieValue = `${uid}.${signUid(uid)}`;
  }

  const ip = getClientIp(req);

  return {
    authorTokenHash: hashIdentity("uid", uid),
    ipHash: ip ? hashIdentity("ip", ip) : null,
    newCookieValue,
  };
}

export function attachIdentityCookie(
  req: NextRequest,
  res: NextResponse,
  newCookieValue: string | null
) {
  if (!newCookieValue) return;
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.nextUrl.protocol === "https:";

  res.cookies.set(COOKIE_NAME, newCookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 10, // 10 tahun
  });
}

export function buildIdentityWhere(identity: CommentIdentity) {
  const conditions: Array<{ authorTokenHash: string } | { ipHash: string }> = [
    { authorTokenHash: identity.authorTokenHash },
  ];
  if (CHECK_IP_LIMIT && identity.ipHash) {
    conditions.push({ ipHash: identity.ipHash });
  }
  return { OR: conditions };
}