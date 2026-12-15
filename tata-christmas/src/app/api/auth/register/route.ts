import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import {
  createSessionCookie,
  hashPassword,
  isValidXHandle,
  normalizeXHandle,
  TeamSlug,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const handle = normalizeXHandle(String(body.x_handle ?? ""));
    const password = String(body.password ?? "");
    const confirmPassword = String(body.confirmPassword ?? "");
    const team = body.team as TeamSlug;
    const acceptedRules = Boolean(body.acceptedRules);

    if (!isValidXHandle(handle)) {
      return NextResponse.json(
        { error: "Informe um @ do X válido (apenas letras, números e _)." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "A senha precisa ter no mínimo 6 caracteres." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "As senhas não coincidem." },
        { status: 400 }
      );
    }

    if (team !== "friends" && team !== "slow_dancing") {
      return NextResponse.json(
        { error: "Escolha uma equipe válida." },
        { status: 400 }
      );
    }

    if (!acceptedRules) {
      return NextResponse.json(
        { error: "Você precisa aceitar as regras do projeto." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("x_handle", handle)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Esse @ do X já está cadastrado no projeto." },
        { status: 409 }
      );
    }

    const { data: settings } = await supabaseAdmin
      .from("project_settings")
      .select("require_registration_approval")
      .eq("id", 1)
      .single();

    const requireApproval = settings?.require_registration_approval ?? true;
    const initialStatus = requireApproval ? "pending" : "approved";
    const passwordHash = await hashPassword(password);

    const { data: created, error: insertError } = await supabaseAdmin
      .from("users")
      .insert({
        x_handle: handle,
        password_hash: passwordHash,
        team,
        role: "participant",
        status: initialStatus,
      })
      .select("id, x_handle, role, team, status")
      .single();

    if (insertError || !created) {
      return NextResponse.json(
        { error: "Não foi possível concluir sua inscrição." },
        { status: 500 }
      );
    }

    if (!requireApproval) {
      await createSessionCookie({
        sub: created.id,
        x_handle: created.x_handle,
        role: created.role,
        team: created.team,
      });
    }

    return NextResponse.json(
      {
        status: created.status,
        message: requireApproval
          ? "Inscrição enviada! Aguarde a aprovação de uma administradora para entrar."
          : "Inscrição concluída! Você já pode acessar sua área de participante.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao processar inscrição." },
      { status: 500 }
    );
  }
}