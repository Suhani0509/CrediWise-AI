import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || "http://localhost:8000";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session || !session.access_token) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    let body: { action_ids?: string[] } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const { threadId } = await params;

    const response = await fetch(
      `${AGENT_SERVICE_URL}/agent/approve/${threadId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: `Agent service error: ${errText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error communicating with agent approve endpoint:", error);
    const message = error instanceof Error ? error.message : "Connection refused";
    return NextResponse.json(
      {
        error: "Agent microservice unavailable",
        details: message,
      },
      { status: 503 }
    );
  }
}
