import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "BuscaDominio por PedritoTech — ¿Está libre tu dominio?",
  description:
    "Comprueba si un dominio está disponible y se puede registrar, con sugerencias de nichos y cómo posicionarlo correctamente. Herramienta gratuita de PedritoTech.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen flex flex-col">
        <header className="bg-brand-navy text-white">
          <div className="mx-auto max-w-5xl px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight">
                Busca<span className="text-brand-green">Dominio</span>
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-300">
                por PedritoTech
              </span>
            </Link>
            <nav className="flex items-center gap-5 text-sm font-medium">
              <Link href="/" className="hover:text-brand-green">
                Inicio
              </Link>
              <Link href="/acerca-de" className="hover:text-brand-green">
                Acerca de
              </Link>
              <a
                href="https://pedritotech.cu"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-brand-green"
              >
                PedritoTech
              </a>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-brand-navy text-slate-300">
          <div className="mx-auto max-w-5xl px-4 py-8 text-sm">
            <p className="font-bold text-white">
              © 2026 PedritoTech — Pedro Martínez Figueredo. BuscaDominio es una
              herramienta gratuita de PedritoTech.
            </p>
            <p className="mt-3">
              <a
                href="https://pedritotech.cu"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-green hover:underline"
              >
                pedritotech.cu
              </a>
              {" · "}
              <a href="mailto:soporte@pedritotech.cu" className="text-brand-green hover:underline">
                soporte@pedritotech.cu
              </a>
              {" · WhatsApp +53 53274074 · Telegram @PedritoTech · Camagüey, Cuba"}
            </p>
            <p className="mt-3 text-slate-400">
              La disponibilidad se comprueba con datos públicos RDAP y DNS. El
              registro final depende del registrador; el .cu se registra por un
              proceso distinto (NIC Cuba) y aquí el chequeo es solo orientativo.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
