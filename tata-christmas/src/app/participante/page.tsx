import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import {
  ParticipantDashboard,
  type ParticipantStats,
  type SafeGoalSummary,
  type SubmissionItem,
} from "@/components/ParticipantDashboard";

export const dynamic = "force-dynamic";

interface TeamRankingRow {
  team: "friends" | "slow_dancing";
  total_streams: number;
}

export default async function ParticipantePage() {
  const session = await getSession();
  if (!session) redirect("/entrar");
  if (session.role === "admin") redirect("/admin");

  const [statsRes, settingsRes, teamTotalsRes, submissionsRes] =
    await Promise.all([
      supabaseAdmin.rpc("get_participant_stats", { p_user_id: session.sub }),
      supabaseAdmin.from("project_settings").select("*").eq("id", 1).single(),
      supabaseAdmin.rpc("get_admin_team_ranking"),
      supabaseAdmin
        .from("stream_submissions")
        .select("id, streams_count, status, rejection_reason, created_at")
        .eq("user_id", session.sub)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const rawStats = (statsRes.data as ParticipantStats[] | null)?.[0];
  if (!rawStats) redirect("/entrar");

  const settings = settingsRes.data;
  const teams = (teamTotalsRes.data as TeamRankingRow[] | null) ?? [];

  const friendsStreams = Number(
    teams.find((t) => t.team === "friends")?.total_streams ?? 0
  );
  const slowDancingStreams = Number(
    teams.find((t) => t.team === "slow_dancing")?.total_streams ?? 0
  );
  const unifiedCurrent = friendsStreams + slowDancingStreams;

  const totalGoal = Math.max(1, Number(settings?.total_goal ?? 100000));
  const friendsGoal = Math.max(1, Number(settings?.friends_goal ?? 50000));
  const slowDancingGoal = Math.max(
    1,
    Number(settings?.slow_dancing_goal ?? 50000)
  );

  const safeGoals: SafeGoalSummary =
    settings?.goal_mode === "by_team"
      ? {
          mode: "by_team",
          friendsPercent: Math.min(
            100,
            Math.round((friendsStreams / friendsGoal) * 100)
          ),
          slowDancingPercent: Math.min(
            100,
            Math.round((slowDancingStreams / slowDancingGoal) * 100)
          ),
          playlistFriendsUrl: settings?.playlist_friends_url ?? "",
          playlistSlowDancingUrl: settings?.playlist_slow_dancing_url ?? "",
        }
      : {
          mode: "unified",
          unifiedCurrent,
          unifiedGoal: totalGoal,
          unifiedPercent: Math.min(
            100,
            Math.round((unifiedCurrent / totalGoal) * 100)
          ),
          playlistFriendsUrl: settings?.playlist_friends_url ?? "",
          playlistSlowDancingUrl: settings?.playlist_slow_dancing_url ?? "",
        };

  const stats: ParticipantStats = {
    ...rawStats,
    total_streams: Number(rawStats.total_streams),
    bonus_points: Number(rawStats.bonus_points),
    total_points: Number(rawStats.total_points),
    rank_position: Number(rawStats.rank_position),
    total_ranked_participants: Number(rawStats.total_ranked_participants),
  };

  const submissions = (submissionsRes.data as SubmissionItem[] | null) ?? [];

  return (
    <ParticipantDashboard
      stats={stats}
      goals={safeGoals}
      initialSubmissions={submissions}
    />
  );
}