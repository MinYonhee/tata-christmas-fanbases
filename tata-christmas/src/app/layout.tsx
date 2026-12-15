import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { getSession } from "@/lib/auth";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "TATA CHRISTMAS — FRI(END)S × Slow Dancing",
  description:
    "Projeto de streams natalino dedicado ao Taehyung — Equipes FRI(END)S e Slow Dancing.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-bege-suave font-sans text-texto antialiased flex flex-col">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col bg-creme shadow-md">
          <Navbar session={session} />
          <main className="flex-1 px-5 py-8 md:px-10 md:py-10">{children}</main>
          <footer className="bg-bordo px-6 py-6 text-center text-bege">
            <p className="font-serif text-sm tracking-[0.2em] text-creme">
              ✦ TATA CHRISTMAS ✦
            </p>
            <p className="mt-1 text-[10px] tracking-[0.22em] text-bege/80 uppercase">
              FRI(END)S • SLOW DANCING • A LITTLE CHRISTMAS MAGIC
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}