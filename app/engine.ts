import {projectMatch} from "./projects";
import data from "./data.json";
import { z } from "zod";
export const input = z.object({
  role: z.string(),
  projects: z.array(z.object({
    title: z.string().trim().max(125),
    skills: z.array(z.string().trim().max(55)).max(150),
  })).max(30).optional(),
  skills: z.array(z.string().trim().min(1).max(55)).max(150),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  hours: z.number().int().min(1).max(8),
  weeks: z.number().int().min(1).max(16),
  detected: z.number().int().min(0).max(500).nullable(),
});
export function analyze(q: z.infer<typeof input>) {
  const role = data.roles.find((r) => r.name === q.role)!;
  const skills = [
    ...new Map(
      q.skills.map((s) => [
        s.toLowerCase(),
        Object.hasOwn(data.lookup, s.toLowerCase())
          ? data.lookup[s.toLowerCase() as keyof typeof data.lookup]
          : s,
      ]),
    ).values(),
  ];
  const matched = role.skills.filter((x) => skills.includes(x)),
    missing = role.skills.filter((x) => !skills.includes(x));
  const prereqs = (s: string) =>
    (data.deps[s as keyof typeof data.deps] || []).filter((t) =>
      role.skills.includes(t),
    );
  const priority = (s: string) =>
    missing.filter((t) => prereqs(t).includes(s)).length;
  const order: string[] = [];
  while (order.length < missing.length) {
    const eligible = missing.filter(
      (s) =>
        !order.includes(s) &&
        prereqs(s).every((t) => matched.includes(t) || order.includes(t)),
    );
    if (!eligible.length) throw Error("Invalid career configuration");
    order.push(eligible.sort((a, b) => priority(b) - priority(a))[0]);
  }
  const tips = order.map((skill) => ({
    skill,
    action: data.practice[skill as keyof typeof data.practice],
    reason:
      skill +
      " is required for " +
      q.role +
      " and marked Not Detected. " +
      (priority(skill)
        ? "High priority because " +
          priority(skill) +
          " pending topic(s) depend on it. "
        : "Standard priority because no pending topic depends directly on it. ") +
      "Prerequisites in this path: " +
      (prereqs(skill).join(", ") || "none") +
      ".",
  }));
  const unit = { Beginner: 6, Intermediate: 4, Advanced: 2 }[q.level];
  const effort = unit * (tips.length + 2),
    blocks = Math.max(q.weeks, Math.min(effort, q.hours * 7 * q.weeks) * 4);
  const tasks = [];
  let cursor = 0,
    weight = 0;
  for (const t of [
    ...tips,
    { skill: "Portfolio milestone", action: role.project },
  ]) {
    weight += t.skill === "Portfolio milestone" ? 2 : 1;
    const stop = Math.round((blocks * weight) / (tips.length + 2));
    let part = 0;
    while (cursor < stop) {
      const week = Math.floor((cursor * q.weeks) / blocks) + 1,
        end = Math.min(stop, Math.ceil((week * blocks) / q.weeks));
      const stage = [
        "Define a measurable outcome. ",
        "Gather example inputs. ",
        "Build a small prototype. ",
        "Check a boundary case. ",
        "Review your results. ",
        "Improve one weakness. ",
        "Record a short demo. ",
        "Try a new input. ",
        "Simplify your solution. ",
        "Add a test. ",
        "Check reproducibility. ",
        "Document limitations. ",
        "Polish the presentation. ",
        "Get feedback. ",
        "Rehearse your walkthrough. ",
      ][part++];
      tasks.push({
        week,
        hours: (end - cursor) / 4,
        title: t.skill,
        action: (end === stop ? "" : stage) + t.action,
      });
      cursor = end;
    }
  }
  const categories = skills.map((s) =>
    Object.hasOwn(data.categories, s)
      ? data.categories[s as keyof typeof data.categories]
      : "Other",
  );
  return {
    ...q,
    projects: projectMatch(q.projects||[],role.skills,skills).items.map((item,i)=>({
      title:item.title||"Project "+(i+1),skills:item.skills,
    })),
    skills,
    matched,
    missing,
    tips,
    tasks,
    effort,
    project: role.project,
    date: new Date().toISOString().slice(0, 10),
    score: Math.round((matched.length / role.skills.length) * 100),
    done: [],
    groups: [...new Set(categories)].map((name) => ({
      name,
      value: categories.filter((s) => s === name).length,
    })),
  };
}
