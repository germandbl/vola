import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Política de privacidad · Volá!",
  description: "Qué datos guarda Volá!, para qué los usa, quién los ve y cómo pedir que los corrijamos o borremos.",
};

const CONTACT_EMAIL = "gdb.lopez@outlook.com";

interface PolicySection {
  title: string;
  items: string[];
}

const POLICY_SECTIONS: PolicySection[] = [
  {
    title: "Qué datos guardamos",
    items: [
      "De quienes usan el panel o la app: nombre, email, teléfono, rol y organización. La contraseña la guardamos cifrada con un hash; nadie de Volá! la puede leer.",
      "De quienes piden una cuenta: nombre, email, teléfono, país y, si es un comercio, el nombre del negocio. Los motoristas suben su documento de identidad y su licencia de conducir.",
      "De cada orden: nombre y teléfono de quien la recibe, dirección de entrega, productos, montos y forma de pago.",
      "De los motoristas: su última ubicación mientras están disponibles o llevando una orden.",
      "Una bitácora de auditoría con las acciones importantes: quién las hizo, cuándo y sobre qué. En los inicios de sesión fallidos guardamos el email que se intentó.",
    ],
  },
  {
    title: "Para qué los usamos",
    items: [
      "Para crear y entregar las órdenes, mostrar el seguimiento y cobrar y liquidar el efectivo.",
      "Para revisar y aprobar las solicitudes de cuenta.",
      "Para facturar a los comercios.",
      "Para la seguridad: saber quién hizo qué y frenar intentos de entrar a cuentas ajenas.",
      "No vendemos tus datos ni los usamos para publicidad.",
    ],
  },
  {
    title: "Quién los ve",
    items: [
      "Cada comercio ve solo los datos de su organización: sus usuarios, comercios, sucursales y órdenes.",
      "El equipo de Volá! ve lo que necesita según su rol. Los documentos de identidad solo los abre el superadmin, con un enlace que vence en 5 minutos.",
      "Quien recibe una orden ve su seguimiento con un enlace que no se puede adivinar.",
      "Usamos estos proveedores para que Volá! funcione: Railway (servidor y base de datos), Vercel (la web), Amazon Web Services (los documentos, en un espacio privado) y Google Maps (direcciones y mapas).",
    ],
  },
  {
    title: "Cómo los cuidamos",
    items: [
      "Todo viaja cifrado por HTTPS.",
      "El servidor revisa los permisos en cada pedido, no solo la pantalla.",
      "Tu sesión se guarda en una cookie que el navegador no deja leer a otros scripts.",
    ],
  },
  {
    title: "Cuánto tiempo los guardamos",
    items: [
      "Mientras tu cuenta o la de tu comercio esté activa.",
      "Las órdenes, liquidaciones, facturas y la bitácora se guardan aunque la cuenta se cierre, porque son el registro de los cobros.",
      "La contraseña de una solicitud se borra en cuanto la revisamos.",
    ],
  },
  {
    title: "Tus derechos",
    items: [
      `Podés pedir ver, corregir o borrar tus datos escribiendo a ${CONTACT_EMAIL}.`,
      "Si borramos tu cuenta, quitamos tus datos personales y dejamos solo lo que hace falta para los registros de cobros.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PublicPageShell title="Política de privacidad" description="Actualizada el 5 de diciembre de 2026.">
      <Card>
        <CardContent className="flex flex-col gap-6">
          {POLICY_SECTIONS.map((section) => (
            <section key={section.title} className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </CardContent>
      </Card>
    </PublicPageShell>
  );
}
