import { NextResponse } from "next/server";
import { z } from "zod";
import { createLearner, listLearners } from "@/lib/db/queries";

const createLearnerSchema = z.object({ name: z.string().trim().min(2).max(60) });

export async function GET() {
  try {
    return NextResponse.json({ learners: await listLearners() });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to load learners." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = createLearnerSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a learner name with at least two characters." }, { status: 400 });
    }
    return NextResponse.json({ learner: await createLearner(parsed.data.name) }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to create learner." }, { status: 500 });
  }
}
