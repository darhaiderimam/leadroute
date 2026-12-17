import { NextResponse } from "next/server";
import { clientIpFromHeaders, getServices } from "@/lib/services";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  }

  const { intake, logger } = getServices();
  const result = await intake.process(body as Record<string, unknown>, clientIpFromHeaders(request.headers));

  return NextResponse.json({
    result,
    deliveries: logger.recent(20),
  });
}
