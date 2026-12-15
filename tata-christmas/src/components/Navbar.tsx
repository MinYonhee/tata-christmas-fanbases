"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionPayload } from "@/lib/auth";

interface NavbarProps {
  session: SessionPayload | null;
}

export function Navbar({ session }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = [
    { href: "/", label: "Início", show: true },
    { href: "/inscricao", label: "Inscrição", show: !session },
    { href: "/entrar", label: "Entrar", show: !session },
    { href: "/top-10", label: "TOP 10", show: true },
    {
      href: "/participante",
      label: "Área participante",
      show: session?.role === "participant",
    },
    {
      href: "/admin",
      label: "Admin",
      show: session?.role === "admin",
    },
  ].filter((item) => item.show);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="bg-bordo text-bege border-b border-bege/20">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="group">
          <div className="flex items-center gap-2 font-serif text-xl font-semibold tracking-wider text-creme">
            <span className="text-bege">✦</span>
            <span>TATA CHRISTMAS</span>
          </div>
          <p className="text-[10px] tracking-[0.22em] text-bege/80 uppercase">
            FRI(END)S • SLOW DANCING • STREAM PROJECT
          </p>
        </Link>

        <nav className="flex flex-wrap items-center gap-2">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`border px-3.5 py-1.5 text-xs tracking-wide transition ${
                  active
                    ? "border-creme bg-creme font-semibold text-bordo"
                    : "border-bege/35 text-creme/90 hover:border-bege hover:bg-bege/10"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {session && (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="border border-bege/35 px-3 py-1.5 text-xs tracking-wide text-bege transition hover:border-bege hover:bg-bege/10 disabled:opacity-50"
            >
              {loggingOut ? "Saindo..." : "Sair"}
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}