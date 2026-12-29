import { NextResponse } from "next/server";
import { getSearchIndex } from "@/lib/repository";

export async function GET() {
  return NextResponse.json(await getSearchIndex(), {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
