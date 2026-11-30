// Chequeo de disponibilidad de dominios con RDAP público + respaldo DNS-over-HTTPS
// + prueba web (HTTP/HTTPS). Sin claves de API ni secretos. Corre en las rutas
// API de Next.js (serverless).
//
// Orden por dominio:
//   1. rdap.org (redirecciona al servidor RDAP del TLD) con User-Agent de navegador
//      (sin él, Cloudflare bloquea la consulta con un 403).
//   2. Servidor RDAP directo del TLD, según el bootstrap de IANA
//      (https://data.iana.org/rdap/dns.json). Algunos TLD (.io, .co) no están
//      en el bootstrap y dependen de rdap.org.
//   3. DNS-over-HTTPS de Cloudflare.
//   4. Prueba web: GET a https:// y luego http://. Cualquier respuesta HTTP
//      confirma que el dominio está registrado (algo responde por ese nombre).
//      Solo se usa cuando el DNS no deja claro si existe o no.
// El .cu no publica RDAP: se comprueba por DNS y, si el DNS no decide, por web;
// el resultado sigue siendo orientativo.

export type DomainStatus = "available" | "registered" | "unknown";

export interface CheckResult {
  domain: string;
  status: DomainStatus;
  registrar?: string;
  expiresAt?: string | null;
  source: "rdap" | "doh" | "http" | "none";
  /** Aclaración para el usuario (p. ej. el caso especial del .cu). */
  note?: string;
}

const RDAP_TIMEOUT_MS = 5000;
const DOH_TIMEOUT_MS = 5000;
const HTTP_TIMEOUT_MS = 3000;
const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";
const BOOTSTRAP_TTL_MS = 60 * 60 * 1000;

// User-Agent de navegador: sin él, Cloudflare rechaza las consultas a rdap.org.
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function withTimeout(ms: number): { signal: AbortSignal; done: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, [string, Record<string, unknown>, string, string][]];
}

interface RdapResponse {
  entities?: RdapEntity[];
  events?: { eventAction?: string; eventDate?: string }[];
}

function registrarFromRdap(data: RdapResponse): string | undefined {
  const entity = (data.entities ?? []).find((e) => (e.roles ?? []).includes("registrar"));
  if (!entity?.vcardArray) return undefined;
  const props = entity.vcardArray[1] ?? [];
  const fn = props.find((p) => p[0] === "fn");
  return typeof fn?.[3] === "string" ? fn[3] : undefined;
}

function expiresFromRdap(data: RdapResponse): string | null {
  const event = (data.events ?? []).find((e) => e.eventAction === "expiration");
  return event?.eventDate ?? null;
}

/** Interpreta una respuesta RDAP: 404 = libre, 200 = registrado, 400 = no válido. */
async function parseRdapResponse(
  domain: string,
  res: Response
): Promise<CheckResult | null> {
  if (res.status === 404) {
    return { domain, status: "available", source: "rdap" };
  }
  if (res.status === 400) {
    return { domain, status: "unknown", source: "rdap", note: "Dominio no válido." };
  }
  if (!res.ok) return null;
  const data = (await res.json()) as RdapResponse;
  return {
    domain,
    status: "registered",
    registrar: registrarFromRdap(data),
    expiresAt: expiresFromRdap(data),
    source: "rdap",
  };
}

/** Consulta vía rdap.org (redirige al servidor RDAP del TLD). Null si no responde. */
async function checkViaRdapOrg(domain: string): Promise<CheckResult | null> {
  const { signal, done } = withTimeout(RDAP_TIMEOUT_MS);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/json", "User-Agent": BROWSER_UA },
      redirect: "follow",
      signal,
      cache: "no-store",
    });
    return await parseRdapResponse(domain, res);
  } catch {
    return null;
  } finally {
    done();
  }
}

// --- Bootstrap de IANA: TLD -> servidores RDAP base (en memoria, 1 h) ---
let bootstrapCache: { at: number; map: Map<string, string[]> } | null = null;

async function getBootstrapMap(): Promise<Map<string, string[]>> {
  const now = Date.now();
  if (bootstrapCache && now - bootstrapCache.at < BOOTSTRAP_TTL_MS) {
    return bootstrapCache.map;
  }
  const map = new Map<string, string[]>();
  const { signal, done } = withTimeout(RDAP_TIMEOUT_MS);
  try {
    const res = await fetch(BOOTSTRAP_URL, { signal, cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        services?: [string[], string[]][];
      };
      for (const [tlds, urls] of data.services ?? []) {
        for (const tld of tlds) map.set(tld.toLowerCase(), urls);
      }
    }
  } catch {
    // Sin bootstrap, se sigue con rdap.org y DoH.
  } finally {
    done();
  }
  bootstrapCache = { at: now, map };
  return map;
}

/** Consulta directa al servidor RDAP del TLD (según el bootstrap de IANA). */
async function checkViaDirectRdap(domain: string): Promise<CheckResult | null> {
  const tld = (domain.split(".").pop() ?? "").toLowerCase();
  const map = await getBootstrapMap();
  const bases = map.get(tld);
  if (!bases || bases.length === 0) return null;
  const base = bases[0].endsWith("/") ? bases[0] : `${bases[0]}/`;
  const { signal, done } = withTimeout(RDAP_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/json", "User-Agent": BROWSER_UA },
      redirect: "follow",
      signal,
      cache: "no-store",
    });
    return await parseRdapResponse(domain, res);
  } catch {
    return null;
  } finally {
    done();
  }
}

interface DohResponse {
  Status?: number;
  Answer?: { name?: string; type?: number; data?: string }[];
}

/** Respaldo por DNS-over-HTTPS de Cloudflare. Null si no se pudo consultar. */
async function checkViaDoh(domain: string): Promise<CheckResult | null> {
  const { signal, done } = withTimeout(DOH_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=A`,
      { headers: { Accept: "application/dns-json" }, signal, cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as DohResponse;
    if (data.Status === 3) {
      return { domain, status: "available", source: "doh" };
    }
    if (data.Status === 0 && (data.Answer ?? []).length > 0) {
      return { domain, status: "registered", source: "doh" };
    }
    return { domain, status: "unknown", source: "doh" };
  } catch {
    return null;
  } finally {
    done();
  }
}

const CU_NOTE =
  "El .cu se registra por un proceso distinto (NIC Cuba); este chequeo es solo orientativo, no una confirmación de registro.";

/**
 * Prueba web: GET a https:// y luego a http://. Cualquier respuesta HTTP
 * (200, 404, 403…) confirma que algo responde por ese nombre y por tanto el
 * dominio está registrado. Sin respuesta (DNS, conexión o tiempo agotado) es
 * null: no prueba nada, porque un dominio puede estar registrado sin tener web.
 */
async function checkViaHttp(domain: string): Promise<CheckResult | null> {
  for (const scheme of ["https", "http"]) {
    const { signal, done } = withTimeout(HTTP_TIMEOUT_MS);
    try {
      const res = await fetch(`${scheme}://${domain}/`, {
        method: "GET",
        headers: { "User-Agent": BROWSER_UA },
        redirect: "follow",
        signal,
        cache: "no-store",
      });
      // Llegó una respuesta HTTP: el dominio existe y tiene algo detrás.
      return { domain, status: "registered", source: "http" };
    } catch {
      // Sin respuesta por este esquema: probar el otro.
    } finally {
      done();
    }
  }
  return null;
}

/**
 * Comprueba un dominio: rdap.org, luego RDAP directo del TLD, luego DNS y,
 * si el DNS no deja claro si existe, prueba web (HTTP/HTTPS).
 * El .cu no publica RDAP, así que va directo a DNS y luego a la prueba web,
 * con su nota orientativa.
 */
export async function checkDomain(domain: string): Promise<CheckResult> {
  const tld = (domain.split(".").pop() ?? "").toLowerCase();

  if (tld !== "cu") {
    const viaOrg = await checkViaRdapOrg(domain);
    if (viaOrg && viaOrg.status !== "unknown") return viaOrg;
    if (viaOrg?.status === "unknown") return viaOrg;

    const viaDirect = await checkViaDirectRdap(domain);
    if (viaDirect && viaDirect.status !== "unknown") return viaDirect;
    if (viaDirect?.status === "unknown") return viaDirect;
  }

  const doh = await checkViaDoh(domain);
  if (doh && doh.status !== "unknown") {
    return tld === "cu" ? { ...doh, note: CU_NOTE } : doh;
  }

  // El DNS no decidió (sin registro A, o no respondió): la prueba web sí
  // puede confirmar que el dominio está registrado.
  const viaHttp = await checkViaHttp(domain);
  if (viaHttp) {
    return tld === "cu"
      ? { ...viaHttp, note: "Confirmado por respuesta web; el .cu no tiene RDAP oficial." }
      : viaHttp;
  }

  if (doh) {
    return tld === "cu" ? { ...doh, note: CU_NOTE } : doh;
  }
  return {
    domain,
    status: "unknown",
    source: "none",
    note:
      tld === "cu"
        ? CU_NOTE
        : "No se pudo comprobar en este momento. Inténtalo de nuevo en unos segundos.",
  };
}

/** Comprueba varios dominios con concurrencia limitada y pausas cortas. */
export async function checkMany(domains: string[], concurrency = 4): Promise<CheckResult[]> {
  const results: CheckResult[] = new Array(domains.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, domains.length) }, async () => {
    while (next < domains.length) {
      const i = next++;
      results[i] = await checkDomain(domains[i]);
      // Pausa corta entre consultas para no saturar los servidores RDAP.
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  });
  await Promise.all(workers);
  return results;
}
