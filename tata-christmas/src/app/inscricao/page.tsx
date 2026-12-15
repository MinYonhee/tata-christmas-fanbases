"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function InscricaoPage() {
  const router = useRouter();
  const [xHandle, setXHandle] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [team, setTeam] = useState<"friends" | "slow_dancing">("friends");
  const [acceptedRules, setAcceptedRules] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          x_handle: xHandle,
          password,
          confirmPassword,
          team,
          acceptedRules,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Erro ao enviar inscrição.");
        return;
      }

      if (data.status === "approved") {
        router.push("/participante");
        router.refresh();
        return;
      }

      setSuccessMsg(data.message);
      setXHandle("");
      setPassword("");
      setConfirmPassword("");
      setAcceptedRules(false);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="text-center">
        <p className="text-[11px] tracking-[0.26em] text-texto-suave uppercase">
          Become Part Of The Party
        </p>
        <h1 className="mt-2 font-serif text-4xl text-bordo">Sua inscrição ♡</h1>
        <p className="mt-2 text-sm text-texto-suave">
          Preencha os dados para solicitar sua participação.
        </p>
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

        {successMsg && (
          <div className="border border-bordo/30 bg-bege-suave px-4 py-4 text-sm text-bordo">
            <p className="font-medium">{successMsg}</p>
            <Link
              href="/entrar"
              className="mt-2 inline-block text-xs font-semibold underline"
            >
              Ir para a página de login
            </Link>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-bordo">
            Usuário do X (@)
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
            Crie uma senha
          </label>
          <input
            type="password"
            required
            minLength={6}
            placeholder="Mínimo de 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full border border-bege bg-white px-3.5 py-2.5 text-sm text-texto outline-none focus:border-bordo"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-bordo">
            Confirme sua senha
          </label>
          <input
            type="password"
            required
            minLength={6}
            placeholder="Repita sua senha"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full border border-bege bg-white px-3.5 py-2.5 text-sm text-texto outline-none focus:border-bordo"
          />
        </div>

        <fieldset className="border border-bege p-4">
          <legend className="px-1 text-xs font-semibold text-bordo">
            Escolha sua equipe
          </legend>
          <div className="mt-1 flex flex-wrap gap-6">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-texto">
              <input
                type="radio"
                name="team"
                value="friends"
                checked={team === "friends"}
                onChange={() => setTeam("friends")}
                className="accent-bordo"
              />
              <span>FRI(END)S</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-texto">
              <input
                type="radio"
                name="team"
                value="slow_dancing"
                checked={team === "slow_dancing"}
                onChange={() => setTeam("slow_dancing")}
                className="accent-bordo"
              />
              <span>Slow Dancing</span>
            </label>
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-texto-suave">
          <input
            type="checkbox"
            checked={acceptedRules}
            onChange={(e) => setAcceptedRules(e.target.checked)}
            className="mt-0.5 accent-bordo"
          />
          <span>Li e aceito as regras do projeto.</span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-bordo py-3 text-xs font-semibold tracking-widest text-creme uppercase transition hover:bg-bordo-hover disabled:opacity-60"
        >
          {loading ? "Enviando..." : "Enviar inscrição"}
        </button>
      </form>
    </div>
  );
}