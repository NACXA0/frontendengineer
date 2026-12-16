import { timingSafeEqual } from "node:crypto";

export function tokensEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) {
    timingSafeEqual(ba, ba);
    return false;
  }
  return timingSafeEqual(ba, bb);
}

export function assertLoopback(host: string): void {
  if (host !== "127.0.0.1" && host !== "::1") {
    throw new Error(`refusing non-loopback bind: ${host}`);
  }
}

export function zipPathSafe(entry: string): boolean {
  const n = entry.replace(/\\/g, "/");
  if (n.includes("..")) return false;
  if (n.startsWith("/")) return false;
  if (n.includes("\0")) return false;
  return true;
}

export function sanitizeLog(message: string, token: string): string {
  if (!token) return message;
  return message.split(token).join("[redacted]");
}
