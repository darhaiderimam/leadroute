import { NextResponse } from "next/server";
import { healthPayload } from "@/lib/services";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await healthPayload();
  const status = payload.status === "ok" ? 200 : 503;
  return NextResponse.json(payload, { status });
}
