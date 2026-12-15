import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import {
  createSessionCookie,
  normalizeXHandle,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const handle = normalizeXHandle(String(body.x_handle ?? ""));
    const password = String(body.password ?? "");

    if (!handle || !password) {
      return NextResponse.json(
        { error: "Preencha seu @ do X e sua senha." },
        { status: 400 }
      );
    }

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, x_handle, password_hash, role, team, status")
      .eq("x_handle", handle)
      .maybeSingle();

    if (!user) {
      return NextResponse.json(
        { error: "Usuário ou senha incorretos." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(password, user.password_hash);
    if (!validPassword) {
      return NextResponse.json(
        { error: "Usuário ou senha incorretos." },
        { status: 401 }
      );
    }

    if (user.status === "pending") {
      return NextResponse.json(
        {
          error:
            "Sua inscrição ainda está pendente de aprovação por uma administradora.",
        },
        { status: 403 }
      );
    }

    if (user.status === "rejected") {
      return NextResponse.json(
        { error: "Sua inscrição não foi aprovada. Fale com a administração." },
        { status: 403 }
      );
    }

    await createSessionCookie({
      sub: user.id,
      x_handle: user.x_handle,
      role: user.role,
      team: user.team,
    });

    return NextResponse.json({
      role: user.role,
      redirectTo: user.role === "admin" ? "/admin" : "/participante",
    });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao realizar login." },
      { status: 500 }
    );
  }
}