"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function EntrarPage() {
  const router = useRouter();
  const [xHandle, setXHandle] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ x_handle: xHandle, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Não foi possível entrar.");
        return;
      }

      router.push(data.redirectTo ?? "/participante");
      router.refresh();
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <div className="text-center">
        <p className="text-[11px] tracking-[0.26em] text-texto-suave uppercase">
          Member Area
        </p>
        <h1 className="mt-2 font-serif text-4xl text-bordo">Welcome back!</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-5 border border-bege bg-[#FBF7F0] p-6 md:p-8"
      >
        {error && (
          <div className="border border-red-900/30 bg-red-50 px-4 py-3 text-xs text-red-900">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-bordo">
            Usuário do X
          </label>
          <input
            type="text"
            required
            placeholder="@seuusuario"
            value={xHandle}
            onChange={(e) => setXHandle(e.target.value)}
            className="mt-1.5 w-full border border-bege bg-white px-3.5 py-2.5 text-sm text-texto outline-none focus:border-bordo"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-bordo">
            Senha
          </label>
          <input
            type="password"
            required
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full border border-bege bg-white px-3.5 py-2.5 text-sm text-texto outline-none focus:border-bordo"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-bordo py-3 text-xs font-semibold tracking-widest text-creme uppercase transition hover:bg-bordo-hover disabled:opacity-60"
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>

        <p className="text-center text-xs text-texto-suave">
          Ainda não tem conta?{" "}
          <Link href="/inscricao" className="font-semibold text-bordo underline">
            Faça sua inscrição
          </Link>
        </p>
      </form>
    </div>
  );
}