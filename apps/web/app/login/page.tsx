import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";
import { SpeedTrail } from "@/components/public/SpeedTrail";

export const metadata: Metadata = {
  title: "Iniciar sesión · Volá!",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col justify-center gap-6 py-10">
      <SpeedTrail />
      <div className="mx-auto flex w-full max-w-[25rem] flex-col gap-10 px-4">
        <Logo tone="color" size="grande" />
        <div className="flex flex-col gap-6">
          <h1 className="text-2xl font-bold">Entrá a tu panel</h1>
          <LoginForm />
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p>
            ¿Todavía no tenés cuenta?{" "}
            <Link href="/solicitar-cuenta" className="font-semibold text-accion underline-offset-4 hover:underline">
              Pedí tu cuenta
            </Link>
          </p>
          <p>
            ¿Ya la pediste?{" "}
            <Link href="/estado-solicitud" className="font-semibold text-accion underline-offset-4 hover:underline">
              Revisá el estado de tu solicitud
            </Link>
          </p>
          <p>
            <Link href="/privacidad" className="font-semibold text-accion underline-offset-4 hover:underline">
              Política de privacidad
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
