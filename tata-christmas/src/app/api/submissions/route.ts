import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB após compressão
const ALLOWED_MIME = new Set(["image/webp", "image/jpeg", "image/png"]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "participant") {
      return NextResponse.json(
        { error: "Faça login como participante para enviar comprovantes." },
        { status: 401 }
      );
    }

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, team, status")
      .eq("id", session.sub)
      .single();

    if (!user || user.status !== "approved" || !user.team) {
      return NextResponse.json(
        { error: "Sua conta não está habilitada para enviar comprovantes." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const rawCount = Number(formData.get("streams_count"));
    const proof = formData.get("proof");

    if (!Number.isInteger(rawCount) || rawCount <= 0 || rawCount > 50000) {
      return NextResponse.json(
        { error: "Informe uma quantidade válida de streams." },
        { status: 400 }
      );
    }

    if (!(proof instanceof File) || proof.size === 0) {
      return NextResponse.json(
        { error: "Anexe o print comprovando os streams." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(proof.type)) {
      return NextResponse.json(
        { error: "Formato inválido. Use imagem JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    if (proof.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "A imagem ficou grande demais. Tente outro print." },
        { status: 400 }
      );
    }

    const ext =
      proof.type === "image/webp"
        ? "webp"
        : proof.type === "image/png"
          ? "png"
          : "jpg";

    const proofPath = `${user.id}/${Date.now()}-${randomUUID()}.${ext}`;
    const arrayBuffer = await proof.arrayBuffer();

    const { error: uploadError } = await supabaseAdmin.storage
      .from("proofs")
      .upload(proofPath, arrayBuffer, {
        contentType: proof.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Erro ao salvar o comprovante. Tente novamente." },
        { status: 500 }
      );
    }

    const { data: submission, error: insertError } = await supabaseAdmin
      .from("stream_submissions")
      .insert({
        user_id: user.id,
        team: user.team,
        streams_count: rawCount,
        proof_path: proofPath,
        status: "pending",
      })
      .select("id, streams_count, status, rejection_reason, created_at")
      .single();

    if (insertError || !submission) {
      await supabaseAdmin.storage.from("proofs").remove([proofPath]);
      return NextResponse.json(
        { error: "Não foi possível registrar seu envio." },
        { status: 500 }
      );
    }

    return NextResponse.json({ submission }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao enviar comprovante." },
      { status: 500 }
    );
  }
}