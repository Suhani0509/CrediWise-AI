import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || "http://127.0.0.1:8000";

async function checkFinancialDataStaleness(
  supabase: any,
  userId: string,
  sessionUpdatedAt?: string | null
): Promise<boolean> {
  if (!sessionUpdatedAt) return false;
  const sessionTime = new Date(sessionUpdatedAt).getTime();
  if (isNaN(sessionTime)) return false;

  try {
    const [profRes, loansRes, cardsRes] = await Promise.all([
      supabase.from("profiles").select("updated_at").eq("id", userId).maybeSingle(),
      supabase
        .from("loans")
        .select("updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(1),
      supabase
        .from("credit_cards")
        .select("created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    const timestamps: number[] = [];
    if (profRes.data?.updated_at) timestamps.push(new Date(profRes.data.updated_at).getTime());
    if (loansRes.data?.[0]?.updated_at) timestamps.push(new Date(loansRes.data[0].updated_at).getTime());
    if (cardsRes.data?.[0]?.created_at) timestamps.push(new Date(cardsRes.data[0].created_at).getTime());

    return timestamps.some((t) => !isNaN(t) && t > sessionTime + 2000);
  } catch {
    return false;
  }
}

export async function GET() {
  let userSession: any = null;
  let supabaseClient: any = null;

  try {
    const supabase = await createClient();
    supabaseClient = supabase;
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session || !session.access_token) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    userSession = session;

    const response = await fetch(`${AGENT_SERVICE_URL}/agent/session/latest`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (response.status === 404) {
      return NextResponse.json({ found: false });
    }

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `Agent service error: ${errText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    if (!data) {
      return NextResponse.json({ found: false });
    }

    // Check if underlying financial tables updated after the latest agent session
    let isStale = false;
    try {
      const { data: latestRow } = await (supabase as any)
        .from("agent_sessions")
        .select("updated_at")
        .eq("thread_id", data.thread_id)
        .eq("user_id", session.user.id)
        .maybeSingle();

      isStale = await checkFinancialDataStaleness(
        supabase,
        session.user.id,
        latestRow?.updated_at
      );
    } catch {
      isStale = false;
    }

    return NextResponse.json({ found: true, is_stale: isStale, service_offline: false, ...data });
  } catch (error: unknown) {
    console.error("Error communicating with agent latest session endpoint:", error);
    const message = error instanceof Error ? error.message : "Connection refused";

    // Preserve previously saved analysis from Supabase agent_sessions while clearly signaling offline state
    if (userSession && supabaseClient) {
      try {
        const { data: dbSession } = await supabaseClient
          .from("agent_sessions")
          .select("*")
          .eq("user_id", userSession.user.id)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (dbSession && dbSession.checkpoint?.state) {
          const state = dbSession.checkpoint.state;
          const metrics = state.metrics || {};
          const llmOutput = state.llm_output || {};
          const actionPlan = state.action_plan || {};
          const priorities = state.priorities || llmOutput.priorities || [];
          const weeklyPlan = state.weekly_plan || llmOutput.weekly_plan || [];
          const precautions = state.precautions || llmOutput.precautions || [];
          const planSections: string[] = [];
          if (priorities.length) planSections.push(`Priorities: ${priorities.join("; ")}`);
          if (weeklyPlan.length) planSections.push(`Weekly Plan: ${weeklyPlan.join(" | ")}`);
          if (precautions.length) planSections.push(`Precautions: ${precautions.join("; ")}`);

          return NextResponse.json({
            found: true,
            success: true,
            thread_id: dbSession.thread_id,
            user_id: dbSession.user_id,
            task_type: state.task_type || "credit_analysis",
            estimated_cibil_score: Number(state.estimated_cibil_score || metrics.estimated_cibil_score || 300),
            health_score: Number(state.health_score || metrics.overall_health_score || 0),
            loan_readiness: Number(state.loan_readiness || metrics.loan_readiness_pct || 0),
            utilization: Number(state.utilization || metrics.utilization_pct || 0),
            metrics: state.metrics || null,
            recommendations: state.recommendations || llmOutput.recommendations || [],
            weekly_plan: weeklyPlan,
            priorities,
            precautions,
            risks_detected: state.risks_detected || [],
            recommendations_source: actionPlan.recommendations_source || "deterministic_fallback",
            ai_summary: state.ai_summary || llmOutput.summary || "",
            financial_plan: planSections.length ? planSections.join("\n") : undefined,
            pending_approval_count: dbSession.metadata?.pending_actions?.length || 0,
            pending_actions: dbSession.metadata?.pending_actions || [],
            saved_to_db: true,
            data_freshness: "saved_checkpoint",
            missing_fields: state.missing_fields || [],
            service_offline: true,
            offline_reason: message,
          });
        }
      } catch (fallbackErr) {
        console.warn("Could not load fallback saved session from Supabase:", fallbackErr);
      }
    }

    return NextResponse.json(
      {
        error: "Python agent microservice unavailable",
        details: message,
      },
      { status: 503 }
    );
  }
}
