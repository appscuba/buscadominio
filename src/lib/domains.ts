// Utilidades de dominios: normalización, variantes de TLD, ideas por nicho,
// puntuación de posicionamiento y consejos. Todo sin dependencias externas.

export const COMMON_TLDS = [
  "com",
  "net",
  "org",
  "io",
  "co",
  "app",
  "dev",
  "online",
  "shop",
  "cu",
] as const;

export const TLD_LABELS: Record<string, string> = {
  com: ".com — el más usado y el que la gente recuerda primero",
  net: ".net — alternativa clásica al .com",
  org: ".org — organizaciones y proyectos",
  io: ".io — tecnología y startups",
  co: ".co — corto, popular como alternativa al .com",
  app: ".app — aplicaciones",
  dev: ".dev — desarrolladores y tecnología",
  online: ".online — genérico, fácil de entender",
  shop: ".shop — tiendas y ventas",
  cu: ".cu — Cuba (registro por un proceso distinto, ver nota)",
};

/** Quita acentos: café -> cafe (los dominios no admiten tildes). */
export function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Normaliza lo que escribe el usuario: minúsculas, sin espacios, sin http:// ni www. */
export function normalizeDomainInput(raw: string): string {
  let value = stripAccents(raw.trim().toLowerCase());
  value = value.replace(/^https?:\/\//, "");
  value = value.replace(/^www\./, "");
  value = value.split("/")[0].split("?")[0].split("#")[0];
  value = value.replace(/\s+/g, "");
  value = value.replace(/\.+$/, "");
  return value;
}

/** Normaliza una palabra clave de nicho para usarla dentro de un dominio. */
export function normalizeKeyword(raw: string): string {
  let value = stripAccents(raw.trim().toLowerCase());
  value = value.replace(/[^a-z0-9]+/g, "");
  return value;
}

/** ¿Tiene pinta de dominio válido? (etiquetas de letras, dígitos y guiones). */
export function isValidDomain(domain: string): boolean {
  if (!domain || domain.length > 253) return false;
  if (domain.startsWith("-") || domain.endsWith("-")) return false;
  if (domain.startsWith(".") || domain.endsWith(".")) return false;
  if (domain.includes("..")) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  return labels.every(
    (label) => /^[a-z0-9-]+$/.test(label) && !label.startsWith("-") && !label.endsWith("-") && label.length > 0
  );
}

/** Separa un dominio en nombre y TLD. Si no trae TLD, el TLD es null. */
export function splitDomain(domain: string): { name: string; tld: string | null } {
  const parts = domain.split(".");
  if (parts.length < 2) return { name: domain, tld: null };
  return { name: parts.slice(0, -1).join("."), tld: parts[parts.length - 1] };
}

/** Variantes del dominio con los TLD comunes (el pedido primero). */
export function tldVariants(domain: string): string[] {
  const { name, tld } = splitDomain(domain);
  const ordered = tld
    ? [tld, ...COMMON_TLDS.filter((t) => t !== tld)]
    : [...COMMON_TLDS];
  return ordered.map((t) => `${name}.${t}`);
}

const PREFIXES = ["mi", "tu", "el", "la", "get", "go"];
const SUFFIXES = [
  "online",
  "cuba",
  "shop",
  "store",
  "app",
  "hub",
  "pro",
  "plus",
  "top",
  "club",
  "live",
  "go",
];

/**
 * Genera ideas de dominios para un nicho/palabra clave.
 * Combina la palabra con prefijos y sufijos y con varios TLD.
 * Devuelve como máximo `limit` ideas, sin repetidos.
 */
export function generateIdeas(keyword: string, limit = 24): string[] {
  const base = normalizeKeyword(keyword);
  if (!base) return [];
  const names: string[] = [];
  const push = (name: string) => {
    if (name && !names.includes(name)) names.push(name);
  };

  push(base);
  for (const p of PREFIXES) push(`${p}${base}`);
  for (const s of SUFFIXES) push(`${base}${s}`);
  push(`${base}cuba`);
  push(`cuba${base}`);

  const ideas: string[] = [];
  // Primero la palabra sola con los TLD principales, luego las combinaciones.
  const tldOrder = ["com", "cu", "online", "shop", "net", "app", "io", "co", "org", "dev"];
  for (const tld of tldOrder) {
    if (ideas.length >= limit) break;
    ideas.push(`${names[0]}.${tld}`);
  }
  for (const name of names.slice(1)) {
    for (const tld of ["com", "cu", "online", "shop", "net"]) {
      if (ideas.length >= limit) break;
      const candidate = `${name}.${tld}`;
      if (!ideas.includes(candidate)) ideas.push(candidate);
    }
    if (ideas.length >= limit) break;
  }
  return ideas.slice(0, limit);
}

export interface ScoreBreakdown {
  score: number;
  reasons: string[];
}

/** Puntuación simple de posicionamiento (0–100) con su explicación. */
export function scoreDomain(domain: string, keyword?: string): ScoreBreakdown {
  const { name, tld } = splitDomain(domain);
  const reasons: string[] = [];
  let score = 50;

  const tldPoints: Record<string, number> = {
    com: 20,
    net: 15,
    org: 15,
    io: 12,
    co: 12,
    app: 12,
    dev: 12,
    cu: 10,
    online: 5,
    shop: 5,
  };
  const tldScore = tldPoints[tld ?? ""] ?? 5;
  score += tldScore;
  if (tld === "com") reasons.push("Usa .com, el TLD que más recuerda la gente (+20).");
  else if (tld) reasons.push(`Usa .${tld} (+${tldScore}). El .com sería ideal si está libre.`);

  const len = name.length;
  if (len <= 6) {
    score += 15;
    reasons.push("Muy corto: fácil de recordar y de escribir (+15).");
  } else if (len <= 10) {
    score += 10;
    reasons.push("Longitud buena, se recuerda bien (+10).");
  } else if (len <= 14) {
    score += 5;
    reasons.push("Algo largo, pero todavía usable (+5).");
  } else {
    reasons.push("Muy largo: cuesta recordarlo y escribirlo (+0).");
  }

  const key = keyword ? normalizeKeyword(keyword) : "";
  if (key && name.includes(key)) {
    score += 10;
    reasons.push(`Contiene la palabra clave «${key}», ayuda a que Google entienda de qué trata (+10).`);
  } else if (key) {
    reasons.push(`No contiene la palabra clave «${key}»: se puede posicionar igual, pero con marca (+0).`);
  }

  const hyphens = (name.match(/-/g) || []).length;
  if (hyphens > 0) {
    const penalty = Math.min(20, hyphens * 10);
    score -= penalty;
    reasons.push(`Tiene ${hyphens} guion(es): se olvidan al dictarlo y se escriben mal (−${penalty}).`);
  }
  const digits = (name.match(/[0-9]/g) || []).length;
  if (digits > 0) {
    score -= 10;
    reasons.push("Tiene números: al decirlo de voz hay que aclarar si son cifras o letras (−10).");
  }
  if (!/[0-9-]/.test(name)) {
    reasons.push("Sin guiones ni números: se puede dictar de oído sin aclaraciones.");
  }

  score = Math.max(0, Math.min(100, score));
  return { score, reasons };
}

/** Guía corta de posicionamiento para un dominio disponible. */
export const POSITIONING_TIPS: { title: string; text: string }[] = [
  {
    title: "Corto y fácil de recordar",
    text: "Si se puede decir en una conversación y la otra persona lo escribe bien sin preguntar, es un buen dominio.",
  },
  {
    title: "La palabra clave del nicho dentro del dominio",
    text: "Que el dominio contenga la palabra de tu nicho (café, hosting, ropa…) ayuda a que Google y la gente entiendan de qué trata tu web desde el primer momento.",
  },
  {
    title: "Prefiere .com cuando se pueda",
    text: "Es el TLD que la gente escribe por costumbre. Si el .com está ocupado, .net o el TLD de tu país (.cu) son buenas alternativas.",
  },
  {
    title: "Evita guiones y números",
    text: "Un guion se olvida al dictar el dominio y un número obliga a aclarar si se escribe con cifras o con letras.",
  },
  {
    title: "Que se pueda pronunciar y escribir de oído",
    text: "Di el dominio en voz alta: si hay que deletrearlo, la gente lo escribirá mal y perderás visitas.",
  },
  {
    title: "Marca frente a palabra exacta",
    text: "Un dominio con la palabra exacta posiciona más rápido al principio; un nombre de marca propio es más fácil de recordar a largo plazo. Si puedes, combina ambos: marca + palabra clave.",
  },
  {
    title: "Después de registrarlo",
    text: "Crea la web con ese dominio, usa un correo propio (por ejemplo, contacto@tudominio.com), y usa el mismo nombre en Instagram, Facebook, WhatsApp y YouTube para que te encuentren en todos lados.",
  },
];
