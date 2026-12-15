-- =========================================================
-- 1. TABELAS PRINCIPAIS
-- =========================================================

-- Usuários (participantes e as 6 administradoras)
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  x_handle TEXT NOT NULL UNIQUE, -- sempre salvo em minúsculo e sem "@"
  password_hash TEXT NOT NULL,
  team TEXT CHECK (team IN ('friends', 'slow_dancing')), -- admins podem ter NULL
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('participant', 'admin')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Configurações globais do projeto (linha única id = 1)
CREATE TABLE public.project_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  goal_mode TEXT NOT NULL DEFAULT 'unified' CHECK (goal_mode IN ('unified', 'by_team')),
  require_registration_approval BOOLEAN NOT NULL DEFAULT true,
  total_goal BIGINT NOT NULL DEFAULT 100000,
  friends_goal BIGINT NOT NULL DEFAULT 50000,
  slow_dancing_goal BIGINT NOT NULL DEFAULT 50000,
  points_per_stream NUMERIC(10,2) NOT NULL DEFAULT 1,
  playlist_friends_url TEXT NOT NULL DEFAULT '',
  playlist_slow_dancing_url TEXT NOT NULL DEFAULT '',
  about_text TEXT NOT NULL DEFAULT 'Uma iniciativa coletiva de streams, metas e dinâmicas extras dedicada ao trabalho de V.',
  how_to_join_text TEXT NOT NULL DEFAULT 'Faça sua inscrição pública. Após a análise de uma administradora, você receberá acesso à área de participante.',
  rules_text TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.project_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- Envio manual de streams + comprovante
CREATE TABLE public.stream_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  team TEXT NOT NULL CHECK (team IN ('friends', 'slow_dancing')),
  streams_count INT NOT NULL CHECK (streams_count > 0),
  proof_path TEXT, -- caminho no bucket 'proofs' (apagado após revisão)
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Dinâmicas extras (pontos individuais ou bônus direto para equipe)
CREATE TABLE public.extra_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  team TEXT CHECK (team IN ('friends', 'slow_dancing')),
  title TEXT NOT NULL,
  points INT NOT NULL,
  created_by UUID NOT NULL REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR team IS NOT NULL)
);

-- Índices para consultas rápidas de ranking e aprovação
CREATE INDEX idx_users_status ON public.users(status);
CREATE INDEX idx_submissions_status ON public.stream_submissions(status);
CREATE INDEX idx_submissions_user ON public.stream_submissions(user_id);
CREATE INDEX idx_extra_points_user ON public.extra_points(user_id);

-- =========================================================
-- 2. SEGURANÇA: BLOQUEIO TOTAL DE ACESSO DIRETO (RLS)
-- =========================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stream_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extra_points ENABLE ROW LEVEL SECURITY;

-- Nenhuma policy aberta para 'anon': todo acesso ocorre via
-- Next.js Server Routes usando service_role.

-- =========================================================
-- 3. FUNÇÕES DE RANKING E PRIVACIDADE (CTEs sem duplicação)
-- =========================================================

-- A) TOP 10 PÚBLICO: retorna APENAS posição, @ e pontuação (sem streams!)
CREATE OR REPLACE FUNCTION public.get_public_top10()
RETURNS TABLE (
  rank_position BIGINT,
  x_handle TEXT,
  total_points NUMERIC
)
LANGUAGE sql
STABLE
AS $$
  WITH cfg AS (
    SELECT points_per_stream FROM public.project_settings WHERE id = 1
  ),
  approved_streams AS (
    SELECT user_id, COALESCE(SUM(streams_count), 0) AS total_streams
    FROM public.stream_submissions
    WHERE status = 'approved'
    GROUP BY user_id
  ),
  bonus AS (
    SELECT user_id, COALESCE(SUM(points), 0) AS bonus_points
    FROM public.extra_points
    WHERE user_id IS NOT NULL
    GROUP BY user_id
  ),
  scored AS (
    SELECT
      u.x_handle,
      (COALESCE(s.total_streams, 0) * cfg.points_per_stream) + COALESCE(b.bonus_points, 0) AS total_points,
      COALESCE(s.total_streams, 0) AS total_streams
    FROM public.users u
    CROSS JOIN cfg
    LEFT JOIN approved_streams s ON s.user_id = u.id
    LEFT JOIN bonus b ON b.user_id = u.id
    WHERE u.role = 'participant' AND u.status = 'approved'
  )
  SELECT
    DENSE_RANK() OVER (ORDER BY total_points DESC, total_streams DESC) AS rank_position,
    x_handle,
    total_points
  FROM scored
  ORDER BY total_points DESC, total_streams DESC, x_handle ASC
  LIMIT 10;
$$;

-- B) PERFIL DO PARTICIPANTE: retorna seus streams, pontos e posição exata (mesmo fora do Top 10)
CREATE OR REPLACE FUNCTION public.get_participant_stats(p_user_id UUID)
RETURNS TABLE (
  x_handle TEXT,
  team TEXT,
  total_streams BIGINT,
  bonus_points BIGINT,
  total_points NUMERIC,
  rank_position BIGINT,
  total_ranked_participants BIGINT
)
LANGUAGE sql
STABLE
AS $$
  WITH cfg AS (
    SELECT points_per_stream FROM public.project_settings WHERE id = 1
  ),
  approved_streams AS (
    SELECT user_id, COALESCE(SUM(streams_count), 0)::BIGINT AS total_streams
    FROM public.stream_submissions
    WHERE status = 'approved'
    GROUP BY user_id
  ),
  bonus AS (
    SELECT user_id, COALESCE(SUM(points), 0)::BIGINT AS bonus_points
    FROM public.extra_points
    WHERE user_id IS NOT NULL
    GROUP BY user_id
  ),
  ranked AS (
    SELECT
      u.id,
      u.x_handle,
      u.team,
      COALESCE(s.total_streams, 0)::BIGINT AS total_streams,
      COALESCE(b.bonus_points, 0)::BIGINT AS bonus_points,
      (COALESCE(s.total_streams, 0) * cfg.points_per_stream) + COALESCE(b.bonus_points, 0) AS total_points,
      DENSE_RANK() OVER (
        ORDER BY
          ((COALESCE(s.total_streams, 0) * cfg.points_per_stream) + COALESCE(b.bonus_points, 0)) DESC,
          COALESCE(s.total_streams, 0) DESC
      ) AS rank_position,
      COUNT(*) OVER () AS total_ranked_participants
    FROM public.users u
    CROSS JOIN cfg
    LEFT JOIN approved_streams s ON s.user_id = u.id
    LEFT JOIN bonus b ON b.user_id = u.id
    WHERE u.role = 'participant' AND u.status = 'approved'
  )
  SELECT
    x_handle,
    team,
    total_streams,
    bonus_points,
    total_points,
    rank_position,
    total_ranked_participants
  FROM ranked
  WHERE id = p_user_id;
$$;

-- C) RANKING DE EQUIPES (PRIVADO — uso exclusivo das rotas de Admin)
CREATE OR REPLACE FUNCTION public.get_admin_team_ranking()
RETURNS TABLE (
  team TEXT,
  participants_count BIGINT,
  total_streams BIGINT,
  extra_points_total BIGINT,
  total_points NUMERIC
)
LANGUAGE sql
STABLE
AS $$
  WITH cfg AS (
    SELECT points_per_stream FROM public.project_settings WHERE id = 1
  ),
  teams AS (
    SELECT unnest(ARRAY['friends', 'slow_dancing']) AS team
  ),
  members AS (
    SELECT team, COUNT(*)::BIGINT AS participants_count
    FROM public.users
    WHERE role = 'participant' AND status = 'approved'
    GROUP BY team
  ),
  streams AS (
    SELECT team, COALESCE(SUM(streams_count), 0)::BIGINT AS total_streams
    FROM public.stream_submissions
    WHERE status = 'approved'
    GROUP BY team
  ),
  extras AS (
    SELECT
      COALESCE(e.team, u.team) AS team,
      COALESCE(SUM(e.points), 0)::BIGINT AS extra_points_total
    FROM public.extra_points e
    LEFT JOIN public.users u ON u.id = e.user_id
    GROUP BY COALESCE(e.team, u.team)
  )
  SELECT
    t.team,
    COALESCE(m.participants_count, 0) AS participants_count,
    COALESCE(s.total_streams, 0) AS total_streams,
    COALESCE(ex.extra_points_total, 0) AS extra_points_total,
    (COALESCE(s.total_streams, 0) * cfg.points_per_stream) + COALESCE(ex.extra_points_total, 0) AS total_points
  FROM teams t
  CROSS JOIN cfg
  LEFT JOIN members m ON m.team = t.team
  LEFT JOIN streams s ON s.team = t.team
  LEFT JOIN extras ex ON ex.team = t.team
  ORDER BY total_points DESC;
$$;

-- =========================================================
-- 4. BUCKET PRIVADO PARA PRINTS DE COMPROVANTES
-- =========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('proofs', 'proofs', false)
ON CONFLICT (id) DO NOTHING;