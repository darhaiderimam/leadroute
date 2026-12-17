import fs from "node:fs";
import { NextResponse } from "next/server";
import { resolveFromRoot } from "@/lib/paths";

export const dynamic = "force-dynamic";

export async function GET() {
  const filePath = resolveFromRoot("openapi.yaml");
  const content = fs.readFileSync(filePath, "utf8");
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "application/yaml; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
