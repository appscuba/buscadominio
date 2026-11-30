import Link from "next/link";

export default function AcercaDe() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-brand-navy">Acerca de BuscaDominio</h1>

      <p className="mt-4 text-slate-700">
        BuscaDominio es una herramienta web gratuita que te ayuda a encontrar el
        dominio adecuado para tu proyecto: comprueba si un dominio está disponible
        y se puede registrar, te sugiere ideas según tu nicho y te explica cómo
        posicionarlo correctamente.
      </p>

      <h2 className="mt-8 text-xl font-bold text-brand-navy">¿Cómo comprueba la disponibilidad?</h2>
      <p className="mt-2 text-slate-700">
        La herramienta consulta el RDAP público (el registro oficial de dominios):
        si el dominio no aparece registrado, está disponible. Cuando el RDAP no
        responde, se confirma con una consulta DNS. El resultado es orientativo:
        la confirmación final siempre la da el registrador donde compres el
        dominio.
      </p>
      <p className="mt-2 text-slate-700">
        El dominio .cu se registra por un proceso distinto (NIC Cuba), así que su
        chequeo aquí es solo una orientación y no una confirmación de registro.
      </p>

      <h2 className="mt-8 text-xl font-bold text-brand-navy">¿Quién la hizo?</h2>
      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="font-bold text-brand-navy">
          © 2026 PedritoTech — Pedro Martínez Figueredo. BuscaDominio es una
          herramienta gratuita de PedritoTech.
        </p>
        <ul className="mt-4 space-y-2 text-slate-700">
          <li>
            Web:{" "}
            <a
              href="https://pedritotech.cu"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand-greenDark hover:underline"
            >
              pedritotech.cu
            </a>
          </li>
          <li>
            Correo:{" "}
            <a
              href="mailto:soporte@pedritotech.cu"
              className="font-medium text-brand-greenDark hover:underline"
            >
              soporte@pedritotech.cu
            </a>
          </li>
          <li>WhatsApp: +53 53274074</li>
          <li>Telegram: @PedritoTech</li>
          <li>Camagüey, Cuba</li>
        </ul>
        <p className="mt-4 text-slate-600">
          PedritoTech ofrece desarrollo web, hosting gestionado y seguridad
          WordPress en Cuba, además de la aplicación Stock+ para gestionar
          negocios.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-brand-green px-5 py-2.5 font-bold text-white hover:bg-brand-greenDark"
        >
          ← Volver al buscador
        </Link>
      </div>
    </div>
  );
}
