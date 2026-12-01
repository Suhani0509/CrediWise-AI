import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || "http://127.0.0.1:8000";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session || !session.access_token) {
      return NextResponse.json(
        { error: "Unauthorized session. Please log in again." },
        { status: 401 }
      );
    }

    let body: { action_ids?: string[]; reason?: string } = {};
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { threadId } = await params;

    // Python/LangGraph is the single authority for rejection and checkpoint resumption.
    const response = await fetch(`${AGENT_SERVICE_URL}/agent/reject/${threadId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    const text = await response.text();
    let data: Record<string, unknown> = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { detail: text || "Unexpected response from agent service." };
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            (data.detail as string) ||
            (data.error as string) ||
            `Agent service rejected request (${response.status}).`,
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error communicating with Python agent reject endpoint:", error);
    const message = error instanceof Error ? error.message : "Connection refused";
    return NextResponse.json(
      {
        error: "Python agent microservice unavailable — rejection could not be recorded.",
        details: message,
      },
      { status: 503 }
    );
  }
}
