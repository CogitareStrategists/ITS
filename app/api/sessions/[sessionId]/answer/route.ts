import { NextResponse } from "next/server";
import { z } from "zod";
import { submitTutorAnswer } from "@/lib/tutor/orchestrator";

const schema = z.object({
  answer: z.string().trim().min(1).max(40),
  responseTimeMs: z.number().int().nonnegative().max(3_600_000).optional(),
  phase: z.enum(["initial","retry"]).default("initial")
});

export async function POST(request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter an answer first." }, { status: 400 });
    const { sessionId } = await params;
    return NextResponse.json(await submitTutorAnswer(sessionId, parsed.data.answer, parsed.data.responseTimeMs, parsed.data.phase));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to check this answer." }, { status: 500 });
  }
}
