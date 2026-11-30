import { NextResponse } from "next/server";
import { checkMany } from "@/lib/rdap";
import { generateIdeas, normalizeKeyword, scoreDomain } from "@/lib/domains";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/suggest { "keyword": "café" }
 * Genera hasta 24 ideas de dominios para un nicho y comprueba su disponibilidad.
 */
export async function POST(request: Request) {
  let body: { keyword?: string };
  try {
    body = (await request.json()) as { keyword?: string };
  } catch {
    return NextResponse.json({ error: "Petición no válida." }, { status: 400 });
  }

  const keyword = normalizeKeyword(body.keyword ?? "");
  if (!keyword) {
    return NextResponse.json(
      { error: "Escribe tu nicho o palabra clave (por ejemplo: café, hosting, ropa)." },
      { status: 400 }
    );
  }

  const ideas = generateIdeas(keyword, 24);
  const results = await checkMany(ideas, 4);
  const enriched = results.map((r) => {
    const { score, reasons } = scoreDomain(r.domain, keyword);
    return { ...r, score, reasons };
  });
  return NextResponse.json({ keyword, ideas: enriched });
}
