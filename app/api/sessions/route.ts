import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/db/queries";

const schema = z.object({ learnerId: z.string().uuid() });

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid learner." }, { status: 400 });
    const sessionId = await createSession(parsed.data.learnerId);
    return NextResponse.json({ sessionId }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to start the session." }, { status: 500 });
  }
}
