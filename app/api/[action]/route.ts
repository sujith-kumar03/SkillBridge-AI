import { makeTest, gradeTest } from "../../assessment";
import { getChatGPTUser } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { analyses } from "../../../db/schema";
import { eq, and, desc } from "drizzle-orm";
import data from "../../data.json";
import { analyze, input } from "../../engine";
export const dynamic = "force-dynamic";
function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
async function handle(req: Request) {
  const action = new URL(req.url).pathname.split("/").pop();
  if (action === "roles") return json(data.roles);
  const user = await getChatGPTUser();
  if (!user)
    return action === "me"
      ? json(null)
      : json({ detail: "Sign in to continue." }, 401);
  const owner = user.userId,
    db = getDb(),
    mine = eq(analyses.owner, owner);
  const invalid = () =>
    json({ detail: "Check your entries and try again." }, 400);
  if (req.method === "POST") {
    if (req.headers.get("x-app") !== "SkillBridge")
      return json({ detail: "Invalid request." }, 403);
    const body: any = await req.json().catch(() => null);
    if (!body) return invalid();
    if (action === "plans") {
      const q = input.safeParse(body);
      if (!q.success || !data.roles.some((r) => r.name === q.data.role))
        return invalid();
      await db
        .insert(analyses)
        .values({ owner, payload: JSON.stringify(analyze(q.data)) });
    } else if (
      ["delete", "progress", "start-test", "submit-test"].includes(action || "") &&
      Number.isSafeInteger(body.id)
    ) {
      const key = and(mine, eq(analyses.id, body.id));
      const row = await db.select().from(analyses).where(key).get();
      if (!row) return json({ detail: "Analysis unavailable." }, 404);
      if (action === "delete") await db.delete(analyses).where(key);
      else {
        const p = JSON.parse(row.payload);
        if (action === "start-test") {
          const attempt = makeTest(p.role,body.focus);
          if (!attempt) return invalid();
          p.attempt = attempt;
        } else if (action === "submit-test") {
          if (!p.attempt || body.attemptId !== p.attempt.id)
            return json({detail:"This test has changed or was already submitted. Refresh to see the latest plan."},409);
          const result = gradeTest(p.attempt,body.answers);
          if (!result) return json({detail:"Please answer all 15 questions."},400);
          p.testResult = result;
          delete p.attempt;
        } else {
          if (
            typeof body.checked !== "boolean" ||
            !Number.isSafeInteger(body.index) ||
            !p.tasks[body.index]
          )
            return invalid();
          const done = new Set(p.done);
          if (body.checked) done.add(body.index);
          else done.delete(body.index);
          p.done = [...done];
        }
        const updated = await db
          .update(analyses)
          .set({ revision: row.revision + 1, payload: JSON.stringify(p) })
          .where(and(key, eq(analyses.revision, row.revision)))
          .returning({ id: analyses.id });
        if (!updated.length)
          return json({ detail: "Plan changed. Refresh and retry." }, 409);
      }
    } else return invalid();
  } else if (action !== "me") return invalid();
  const rows = await db
    .select()
    .from(analyses)
    .where(mine)
    .orderBy(desc(analyses.id));
  return json({
    email: user.email,
    history: rows.map((r) => ({ ...JSON.parse(r.payload), id: r.id })),
  });
}
export async function GET(req: Request) {
  return handle(req);
}
export async function POST(req: Request) {
  return handle(req);
}
