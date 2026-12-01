import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || "http://127.0.0.1:8000";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session || !session.access_token) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in to access the agent analysis." },
        { status: 401 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      // Empty or absent body is acceptable
      body = {};
    }

    // Forward request to Python FastAPI agent microservice
    const response = await fetch(`${AGENT_SERVICE_URL}/agent/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });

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
    console.error("Error communicating with Python agent service:", error);
    const message = error instanceof Error ? error.message : "Connection refused";
    return NextResponse.json(
      {
        error: "Python agent microservice unavailable",
        details: message,
      },
      { status: 503 }
    );
  }
}
