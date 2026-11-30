import { NextResponse } from "next/server";
import { checkMany } from "@/lib/rdap";
import { isValidDomain, normalizeDomainInput, tldVariants } from "@/lib/domains";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/check?domain=midominio.com
 * Comprueba el dominio pedido y sus variantes con los TLD más comunes.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("domain") ?? "";
  const domain = normalizeDomainInput(raw);

  if (!domain) {
    return NextResponse.json(
      { error: "Escribe un dominio para comprobarlo." },
      { status: 400 }
    );
  }
  if (!isValidDomain(domain) && !/^[a-z0-9-]+$/.test(domain)) {
    return NextResponse.json(
      { error: "Ese dominio no tiene un formato válido." },
      { status: 400 }
    );
  }

  const domains = tldVariants(domain);
  const results = await checkMany(domains, 4);
  return NextResponse.json({ query: domain, results });
}
