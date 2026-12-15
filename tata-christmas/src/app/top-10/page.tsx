import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface Top10Row {
  rank_position: number;
  x_handle: string;
  total_points: number;
}

export default async function Top10Page() {
  const { data } = await supabaseAdmin.rpc("get_public_top10");
  const rows = (data as Top10Row[] | null) ?? [];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <p className="text-[11px] tracking-[0.26em] text-texto-suave uppercase">
          The Christmas List
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-wide text-bordo">
          TOP 10 FRIENDS
        </h1>
        <p className="mt-2 text-xs text-texto-suave">
          Ranking individual por pontuação · acesso público
        </p>
      </div>

      <section className="mt-8 bg-bordo p-6 text-creme shadow-sm md:p-8">
        <h2 className="flex items-center gap-2 font-serif text-xl tracking-wider text-creme">
          <span className="text-bege">✦</span>
          <span>TOP 10 INDIVIDUAL</span>
          <span className="text-bege">✦</span>
        </h2>

        <div className="mt-5 divide-y divide-bege/20">
          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-bege/80">
              Nenhuma pontuação registrada ainda.
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.x_handle}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div className="flex items-center gap-2.5 text-bege">
                  <span className="w-6 font-mono text-xs text-bege/80">
                    {String(row.rank_position).padStart(2, "0")} ·
                  </span>
                  <span className="font-medium text-creme">
                    @{row.x_handle}
                  </span>
                </div>
                <span className="font-semibold text-creme">
                  {Number(row.total_points).toLocaleString("pt-BR")} pts
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      <p className="mt-4 text-center text-[11px] text-texto-suave">
        Quantidades de streams e placar por equipe não são exibidos publicamente.
      </p>
    </div>
  );
}