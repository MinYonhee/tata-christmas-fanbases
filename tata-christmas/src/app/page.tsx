import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { data: settings } = await supabaseAdmin
    .from("project_settings")
    .select("about_text, how_to_join_text")
    .eq("id", 1)
    .single();

  return (
    <div className="space-y-10">
      {/* Hero emoldurado com estrelinhas nos cantos */}
      <section className="relative border border-bege bg-[#FBF7F0] px-6 py-10 text-center md:px-12 md:py-14">
        <span className="absolute top-4 left-4 text-xs text-bege">✦</span>
        <span className="absolute right-4 bottom-4 text-xs text-bege">✦</span>

        <p className="text-[11px] tracking-[0.26em] text-texto-suave uppercase">
          A Christmas Streaming Project
        </p>

        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-wider text-bordo md:text-5xl">
          TATA CHRISTMAS
        </h1>

        <p className="mt-2 text-xs tracking-[0.26em] text-texto-suave uppercase">
          FRI(END)S × SLOW DANCING
        </p>

        {/* Faixa bordô central */}
        <div className="mx-auto my-8 max-w-xl bg-bordo px-6 py-10 text-bege">
          <div className="text-2xl tracking-[0.35em] text-bege/90">
            ♪ ♫ ♬ ✦ ♡ ♪ ♫
          </div>
          <p className="mt-4 text-[11px] tracking-[0.26em] text-bege/85 uppercase">
            A Little Christmas Magic With Taehyung
          </p>
        </div>

        <p className="font-serif text-2xl italic text-bordo">
          Let the music bring us together...
        </p>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-texto-suave">
          Neste Natal, vamos celebrar a música do Taehyung com uma stream party
          especial. Escolha sua equipe, participe das dinâmicas e ajude a tornar
          esse projeto inesquecível.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/inscricao"
            className="bg-bordo px-6 py-2.5 text-xs font-semibold tracking-widest text-creme uppercase transition hover:bg-bordo-hover"
          >
            Quero participar ♡
          </Link>
          <Link
            href="/top-10"
            className="border border-bordo/40 bg-transparent px-6 py-2.5 text-xs font-semibold tracking-widest text-bordo uppercase transition hover:border-bordo hover:bg-bege/25"
          >
            Ver Top 10
          </Link>
        </div>
      </section>

      {/* Equipes */}
      <section className="space-y-5 border-t border-bege pt-8">
        <h2 className="text-center font-serif text-3xl text-bordo">
          Duas equipes, uma celebração
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="border border-bege bg-bege-suave/70 p-6 text-center">
            <h3 className="font-serif text-xl font-semibold tracking-wider text-bordo">
              FRI(END)S
            </h3>
            <p className="mt-1.5 text-sm text-texto-suave">
              Uma equipe para celebrar essa era.
            </p>
          </div>

          <div className="border border-bege bg-bege-suave/70 p-6 text-center">
            <h3 className="font-serif text-xl font-semibold tracking-wider text-bordo">
              SLOW DANCING
            </h3>
            <p className="mt-1.5 text-sm text-texto-suave">
              Uma equipe para dançar nesse Natal.
            </p>
          </div>
        </div>
      </section>

      {/* Sobre + Como participar */}
      <section className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="font-serif text-xl font-semibold text-bordo">
            Sobre o projeto
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-texto-suave">
            {settings?.about_text ??
              "Uma iniciativa coletiva de streams, metas e dinâmicas extras dedicada ao trabalho de V."}
          </p>
        </div>

        <div>
          <h3 className="font-serif text-xl font-semibold text-bordo">
            Como participar?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-texto-suave">
            {settings?.how_to_join_text ??
              "Faça sua inscrição pública. Após a análise de uma administradora, você receberá acesso à área de participante."}
          </p>
        </div>
      </section>

      {/* Aviso de privacidade */}
      <div className="border-l-4 border-bordo bg-bege-suave/80 px-4 py-3 text-xs leading-relaxed text-texto-suave">
        As inscrições estão sujeitas à aprovação. O ranking individual é público;
        os resultados por equipe e os números de streams permanecem restritos à
        administração.
      </div>
    </div>
  );
}