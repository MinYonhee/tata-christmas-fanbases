"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { compressProofImage } from "@/lib/image-compress";

export interface ParticipantStats {
  x_handle: string;
  team: "friends" | "slow_dancing";
  total_streams: number;
  bonus_points: number;
  total_points: number;
  rank_position: number;
  total_ranked_participants: number;
}

export type SafeGoalSummary =
  | {
      mode: "unified";
      unifiedPercent: number;
      unifiedCurrent: number;
      unifiedGoal: number;
      playlistFriendsUrl: string;
      playlistSlowDancingUrl: string;
    }
  | {
      mode: "by_team";
      friendsPercent: number;
      slowDancingPercent: number;
      playlistFriendsUrl: string;
      playlistSlowDancingUrl: string;
    };

export interface SubmissionItem {
  id: string;
  streams_count: number;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  created_at: string;
}

interface ParticipantDashboardProps {
  stats: ParticipantStats;
  goals: SafeGoalSummary;
  initialSubmissions: SubmissionItem[];
}

const TEAM_LABELS: Record<"friends" | "slow_dancing", string> = {
  friends: "FRI(END)S",
  slow_dancing: "Slow Dancing",
};

const STATUS_STYLES: Record<
  SubmissionItem["status"],
  { label: string; className: string }
> = {
  pending: {
    label: "Pendente",
    className: "border-amber-800/30 bg-amber-50 text-amber-900",
  },
  approved: {
    label: "Aprovado",
    className: "border-emerald-800/30 bg-emerald-50 text-emerald-900",
  },
  rejected: {
    label: "Recusado",
    className: "border-red-900/30 bg-red-50 text-red-900",
  },
};

export function ParticipantDashboard({
  stats,
  goals,
  initialSubmissions,
}: ParticipantDashboardProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<"streams" | "perfil">("streams");
  const [submissions, setSubmissions] =
    useState<SubmissionItem[]>(initialSubmissions);

  const [streamsCount, setStreamsCount] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!selectedFile) {
      setFeedback({ type: "error", text: "Selecione o print do comprovante." });
      return;
    }

    setSubmitting(true);
    try {
      const compressed = await compressProofImage(selectedFile);
      const formData = new FormData();
      formData.append("streams_count", streamsCount);
      formData.append("proof", compressed);

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Erro ao enviar comprovante.",
        });
        return;
      }

      setSubmissions((prev) => [data.submission, ...prev]);
      setStreamsCount("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setFeedback({
        type: "success",
        text: "Comprovante enviado! Aguarde a aprovação de uma administradora.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Falha ao processar imagem. Tente novamente.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Cabeçalho + Abas */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-bege pb-5">
        <div>
          <p className="text-[11px] tracking-[0.26em] text-texto-suave uppercase">
            Área Participante · Equipe {TEAM_LABELS[stats.team]}
          </p>
          <h1 className="mt-1 font-serif text-3xl text-bordo md:text-4xl">
            Olá, @{stats.x_handle}
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("streams")}
            className={`border px-4 py-2 text-xs font-semibold tracking-wider uppercase transition ${
              activeTab === "streams"
                ? "border-bordo bg-bordo text-creme"
                : "border-bege bg-[#FBF7F0] text-bordo hover:border-bordo"
            }`}
          >
            Metas & Envio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("perfil")}
            className={`border px-4 py-2 text-xs font-semibold tracking-wider uppercase transition ${
              activeTab === "perfil"
                ? "border-bordo bg-bordo text-creme"
                : "border-bege bg-[#FBF7F0] text-bordo hover:border-bordo"
            }`}
          >
            Meu Perfil
          </button>
        </div>
      </div>

      {activeTab === "streams" ? (
        <div className="space-y-8">
          {/* Card de Metas */}
          <section className="border border-bege bg-[#FBF7F0] p-6">
            <h2 className="font-serif text-2xl text-bordo">
              {goals.mode === "unified"
                ? "Meta coletiva do projeto"
                : "Progresso das metas"}
            </h2>

            {goals.mode === "unified" ? (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-bordo">
                  <span>FRI(END)S + Slow Dancing</span>
                  <span>
                    {goals.unifiedCurrent.toLocaleString("pt-BR")} /{" "}
                    {goals.unifiedGoal.toLocaleString("pt-BR")} (
                    {goals.unifiedPercent}%)
                  </span>
                </div>
                <div className="h-3 w-full bg-bege-suave">
                  <div
                    className="h-full bg-bordo transition-all"
                    style={{ width: `${goals.unifiedPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-texto-suave">
                  A meta soma os streams aprovados das duas equipes. Os números
                  de cada equipe permanecem privados.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-bordo">
                    <span>FRI(END)S</span>
                    <span>{goals.friendsPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-3 w-full bg-bege-suave">
                    <div
                      className="h-full bg-bordo transition-all"
                      style={{ width: `${goals.friendsPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-bordo">
                    <span>Slow Dancing</span>
                    <span>{goals.slowDancingPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-3 w-full bg-bege-suave">
                    <div
                      className="h-full bg-bordo/80 transition-all"
                      style={{ width: `${goals.slowDancingPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Playlists Diárias */}
          <section className="border border-bege bg-[#FBF7F0] p-6">
            <h2 className="font-serif text-2xl text-bordo">
              Playlists diárias
            </h2>
            <p className="mt-1 text-xs text-texto-suave">
              Use as playlists oficiais atualizadas pelas administradoras.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <PlaylistCard
                title="Playlist FRI(END)S"
                url={goals.playlistFriendsUrl}
                highlight={stats.team === "friends"}
              />
              <PlaylistCard
                title="Playlist Slow Dancing"
                url={goals.playlistSlowDancingUrl}
                highlight={stats.team === "slow_dancing"}
              />
            </div>
          </section>

          {/* Formulário de Envio de Streams */}
          <section className="border border-bege bg-[#FBF7F0] p-6">
            <h2 className="font-serif text-2xl text-bordo">
              Enviar comprovante de streams
            </h2>
            <p className="mt-1 text-xs text-texto-suave">
              Informe a quantidade de streams do período e anexe o print.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {feedback && (
                <div
                  className={`border px-4 py-3 text-xs ${
                    feedback.type === "error"
                      ? "border-red-900/30 bg-red-50 text-red-900"
                      : "border-emerald-800/30 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-bordo">
                    Quantidade de streams
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    required
                    placeholder="Ex.: 45"
                    value={streamsCount}
                    onChange={(e) => setStreamsCount(e.target.value)}
                    className="mt-1.5 w-full border border-bege bg-white px-3.5 py-2.5 text-sm text-texto outline-none focus:border-bordo"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-bordo">
                    Print comprovante
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] ?? null)
                    }
                    className="mt-1.5 w-full border border-bege bg-white px-3 py-2 text-xs text-texto file:mr-3 file:border-0 file:bg-bordo file:px-3 file:py-1 file:text-xs file:text-creme"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bg-bordo px-6 py-2.5 text-xs font-semibold tracking-widest text-creme uppercase transition hover:bg-bordo-hover disabled:opacity-60"
              >
                {submitting
                  ? "Comprimindo e enviando..."
                  : "Enviar comprovante"}
              </button>
            </form>
          </section>
        </div>
      ) : (
        /* ABA MEU PERFIL */
        <div className="space-y-8">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Sua posição no ranking"
              value={`#${stats.rank_position}`}
              subtext={`de ${stats.total_ranked_participants} participantes`}
              dark
            />
            <StatCard
              label="Seus streams aprovados"
              value={stats.total_streams.toLocaleString("pt-BR")}
              subtext={`Equipe ${TEAM_LABELS[stats.team]}`}
            />
            <StatCard
              label="Pontos de dinâmicas"
              value={stats.bonus_points.toLocaleString("pt-BR")}
              subtext="Bônus extras"
            />
            <StatCard
              label="Pontuação total"
              value={`${stats.total_points.toLocaleString("pt-BR")} pts`}
              subtext={
                stats.rank_position <= 10
                  ? "Você está no Top 10!"
                  : "Continue pontuando para subir"
              }
            />
          </section>

          <div className="flex items-center justify-between border border-bege bg-bege-suave/60 px-5 py-3 text-xs text-texto-suave">
            <span>Quer conferir quem lidera o ranking geral?</span>
            <Link
              href="/top-10"
              className="font-semibold text-bordo underline hover:opacity-80"
            >
              Ver TOP 10 ↗
            </Link>
          </div>

          <section className="border border-bege bg-[#FBF7F0] p-6">
            <h2 className="font-serif text-2xl text-bordo">
              Histórico dos meus envios
            </h2>

            {submissions.length === 0 ? (
              <p className="mt-4 text-sm text-texto-suave">
                Você ainda não enviou nenhum comprovante.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-bege/70">
                {submissions.map((item) => {
                  const badge = STATUS_STYLES[item.status];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-bordo">
                          {item.streams_count.toLocaleString("pt-BR")} streams
                        </p>
                        <p className="text-xs text-texto-suave">
                          {new Date(item.created_at).toLocaleString("pt-BR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </p>
                        {item.status === "rejected" &&
                          item.rejection_reason && (
                            <p className="mt-1 text-xs text-red-900">
                              Motivo: {item.rejection_reason}
                            </p>
                          )}
                      </div>

                      <span
                        className={`border px-2.5 py-1 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function PlaylistCard({
  title,
  url,
  highlight,
}: {
  title: string;
  url: string;
  highlight: boolean;
}) {
  return (
    <div
      className={`border p-4 ${
        highlight
          ? "border-bordo bg-bege-suave/70"
          : "border-bege bg-white/70"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-lg font-semibold text-bordo">{title}</h3>
        {highlight && (
          <span className="bg-bordo px-2 py-0.5 text-[10px] tracking-wider text-creme uppercase">
            Sua equipe
          </span>
        )}
      </div>

      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block border border-bordo px-4 py-1.5 text-xs font-semibold tracking-wider text-bordo uppercase transition hover:bg-bordo hover:text-creme"
        >
          Abrir playlist ↗
        </a>
      ) : (
        <p className="mt-3 text-xs text-texto-suave">
          Link ainda não cadastrado pela administração.
        </p>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  subtext,
  dark = false,
}: {
  label: string;
  value: string;
  subtext: string;
  dark?: boolean;
}) {
  return (
    <div
      className={`border p-5 ${
        dark
          ? "border-bordo bg-bordo text-creme"
          : "border-bege bg-[#FBF7F0] text-bordo"
      }`}
    >
      <p
        className={`text-[11px] tracking-wider uppercase ${
          dark ? "text-bege" : "text-texto-suave"
        }`}
      >
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl font-semibold">{value}</p>
      <p
        className={`mt-1 text-xs ${dark ? "text-bege/85" : "text-texto-suave"}`}
      >
        {subtext}
      </p>
    </div>
  );
}