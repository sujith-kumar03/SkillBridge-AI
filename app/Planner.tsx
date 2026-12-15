"use client";
import SkillTest, {TotalMatch} from "./SkillTest";
import type {Attempt, Result} from "./assessment";
import { rankCareers, topMatches } from "./career-fit";
import { analyze } from "./engine";
import ProjectMatch from "./ProjectMatch";
import type {Project} from "./projects";
import { parseResume, exportReport } from "./documents";
import React, { useState as state, useEffect as effect } from "react";
import {
  Layers,
  Sun,
  Moon,
  Menu,
  Compass,
  Route,
  FileScan,
  ChartNoAxesCombined,
  BrainCircuit,
  Upload,
  Check,
  Target,
  Sparkles,
  UserRound,
  Download,
  Trash2,
  Plus,
  X,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
const pages = [
  "Home",
  "Resume Analyzer",
  "Career Explorer",
  "Skill Gap Analysis",
  "AI Roadmap",
  "Dashboard",
  "About",
  "Account",
];
const href = (i: number) => "#" + pages[i].toLowerCase().replaceAll(" ", "-");
const current = () =>
  location.hash === "#about-us" ? 6 : Math.max(
    0,
    pages.findIndex((_, i) => href(i) === location.hash),
  );
const features = [
  [
    FileScan,
    "AI Resume Analyzer",
    "Find technical skills in a PDF or Word resume and review every match.",
    1,
  ],
  [
    Target,
    "Skill Gap Detection",
    "Check your skills against a specific role and see what needs attention.",
    3,
  ],
  [
    Compass,
    "Career Explorer",
    "Compare the work, skills and projects behind two careers.",
    2,
  ],
  [
    Route,
    "AI Learning Roadmap",
    "Fit weekly exercises and projects into your study schedule.",
    4,
  ],
  [
    BrainCircuit,
    "Explainable Recommendations",
    "See why a skill comes next and what it helps you build.",
    3,
  ],
  [
    ChartNoAxesCombined,
    "Progress Dashboard",
    "Track weekly milestones and export your plan as a PDF.",
    5,
  ],
] as const;
type Role = { name: string; skills: string[]; work: string; project: string };
type Task = { week: number; title: string; action: string; hours: number };
type Plan = {
  projects?:Project[];
  attempt?:Attempt;
  testResult?:Result;
  detected: number | null;
  id: number;
  role: string;
  skills: string[];
  matched: string[];
  missing: string[];
  score: number;
  tasks: Task[];
  done: number[];
  tips: { skill: string; reason: string; action: string }[];
  date: string;
  level: string;
  hours: number;
  weeks: number;
  effort: number;
  groups: { name: string; value: number }[];
};
type Profile = { email: string; history: Plan[] };
function Logo() {
  return (
    <a href="#home" className="logo">
      <Layers fill="#199582" strokeWidth={1.6} size={33} />
      SkillBridge <em>AI</em>
    </a>
  );
}
function Visual() {
  return (
    <div
      className="visual"
      aria-label="Illustration of a resume connected to skills and a rising career path"
    >
      <svg viewBox="0 0 560 480" width="100%" height="100%" aria-hidden>
        <defs>
          <linearGradient id="beam">
            <stop stopColor="#36d6b4" />
            <stop offset="1" stopColor="#efaa76" />
          </linearGradient>
        </defs>
        {Array.from({ length: 23 }, (_, i) => (
          <path
            key={i}
            d={`M-35 ${285 + i * 5} Q100 ${175 + i * 10} 270 330 T630 ${195 + i * 7}`}
            fill="none"
            stroke="url(#beam)"
            opacity=".34"
            strokeWidth=".9"
            strokeDasharray="1 4"
          />
        ))}
        {[155, 198, 232].map((r, i) => (
          <circle
            key={r}
            cx="280"
            cy="240"
            r={r}
            stroke="url(#beam)"
            strokeDasharray={i === 1 ? "3 6" : ""}
            opacity=".32"
            fill="none"
          />
        ))}
        {Array.from({ length: 32 }, (_, i) => {
          let a = i * 2.4,
            r = [155, 198, 232][i % 3],
            x = 280 + r * Math.cos(a),
            y = 240 + r * Math.sin(a);
          return (
            <g key={i}>
              <path
                d={`M280 240 L${x} ${y} l${35 * Math.cos(a + 2)} ${45 * Math.sin(a + 2)}`}
                stroke="#68c5b6"
                opacity=".19"
                fill="none"
              />
              <circle
                cx={x}
                cy={y}
                r={i % 4 ? 2 : 4}
                fill={i % 2 ? "#72f4cd" : "#ffb783"}
                style={{ filter: "drop-shadow(0 0 5px #57e0be)" }}
              />
            </g>
          );
        })}
      </svg>
      <div className="paper">
        <div className="flex items-center gap-4">
          <UserRound size={50} />
          <div className="grow">
            <b />
            <b />
          </div>
        </div>
        {[90, 72, 95, 58].map((w) => (
          <b key={w} style={{ width: w + "%" }} />
        ))}
        <div className="laser" />
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <Check key={i} />
          ))}
        </div>
      </div>
      <span className="float f1">
        <BrainCircuit /> Machine Learning
      </span>
      <span className="float f2">
        <Check /> Python
      </span>
      <span className="float f3">
        <Check /> SQL
      </span>
      <div className="float f4">
        <small>Career progression</small>
        <svg viewBox="0 0 140 55">
          {[12, 18, 13, 26, 33, 28, 47].map((h, i) => (
            <rect
              key={i}
              x={i * 20}
              y={55 - h}
              width="12"
              height={h}
              fill="url(#beam)"
              rx="2"
            />
          ))}
          <path
            d="M1 36 L25 28 46 32 85 12 107 18 135 2 m-10 0h10v10"
            stroke="#ffc18d"
            strokeWidth="2.4"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
}
function Home({ roles }: { roles: Role[] }) {
  const [n, pick] = state(0),
    [known, set] = state<string[]>([]),
    r = roles[n];
  return (
    <>
      <section className="hero">
        <div>
          <span className="badge">
            <Sparkles size={16} /> AI-powered career planning
          </span>
          <h1>
            Bridge the Gap Between Your Skills and Your <em>Dream Career.</em>
          </h1>
          <p>
            Transform your career journey with AI-powered resume analysis,
            intelligent skill gap detection, and personalized learning roadmaps.
          </p>
          <div className="row">
            <a className="btn" href={href(1)}>
              Analyze My Resume
            </a>
            <a className="btn alt" href={href(2)}>
              <Compass /> Explore Career Paths
            </a>
          </div>
        </div>
        <Visual />
      </section>
      <section className="center">
        <label>Platform features</label>
        <h2>From your resume to a learning plan</h2>
      </section>
      <div className="grid3">
        {features.map(([Icon, title, desc, i]) => (
          <a key={title} href={href(i)} className="card feature">
            <Icon />
            <h3>{title}</h3>
            <p>{desc}</p>
          </a>
        ))}
      </div>
      <h2>How it works</h2>
      <div className="grid3">
        {[
          "Upload a resume and confirm your skills.",
          "Choose a career and review the gaps.",
          "Follow your weekly plan and track progress.",
        ].map((t, i) => (
          <div key={t}>
            <label>0{i + 1}</label>
            <p>{t}</p>
          </div>
        ))}
      </div>
      {r && (
        <section className="card">
          <label>Interactive preview · Popular career paths</label>
          <h2>Try a skill match</h2>
          <p>
            Select a role and tap the skills you know. This preview stays
            separate from your profile.
          </p>
          <div className="row">
            {roles.map((x, i) => (
              <button
                key={x.name}
                className={i === n ? "" : "alt"}
                onClick={() => pick(i)}
              >
                {x.name}
              </button>
            ))}
          </div>
          <h3>
            {Math.round(
              (100 * r.skills.filter((s) => known.includes(s)).length) /
                r.skills.length,
            )}
            % coverage · {r.name}
          </h3>
          <div className="row">
            {r.skills.map((s) => (
              <button
                key={s}
                aria-pressed={known.includes(s)}
                className={known.includes(s) ? "good" : "alt"}
                onClick={() =>
                  set(
                    known.includes(s)
                      ? known.filter((v) => v !== s)
                      : [...known, s],
                  )
                }
              >
                {s}
              </button>
            ))}
          </div>
        </section>
      )}
      <h2>Why use SkillBridge?</h2>
      <p>
        Review every skill, see the math behind your score and take your roadmap
        offline. Your original file is discarded after processing.
      </p>
      <h2>Frequently asked questions</h2>
      {[
        [
          "What can I upload?",
          "Use a text-based PDF or DOCX up to 5 MB. Scanned images need OCR first.",
        ],
        [
          "What does the score mean?",
          "It measures coverage of a curated skill list. It cannot predict employment.",
        ],
        [
          "How does the AI work?",
          "A browser-based phrase matcher recognizes known skill names. Rules order study activities by prerequisites and your time budget.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}
async function api(path: string, body?: object) {
  const form = body instanceof FormData;
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "X-App": "SkillBridge",
            ...(!form ? { "Content-Type": "application/json" } : {}),
          },
          body: form ? body : JSON.stringify(body),
        }
      : {},
  );
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Service unavailable. Check that the backend is running.");
  const data: any = await res.json();
  if (!res.ok)
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : "Please check your entries and try again.",
    );
  return data;
}
function Tags({ items }: { items: string[] }) {
  return (
    <div className="row">
      {items.length
        ? items.map((s) => (
            <span className="tag" key={s}>
              {s}
            </span>
          ))
        : "None"}
    </div>
  );
}
function CareerSuggestion({p, roles, choose, busy}: {
  p: Plan;
  roles: Role[];
  choose: (index: number) => void;
  busy: boolean;
}) {
  const matches = topMatches(rankCareers(roles, p.skills));
  if (!matches.length) return (
    <section className="upload-result" aria-live="polite">
      <div>
        <strong>Career recommendation</strong>
        <p>No skills matched the {roles.length} career paths yet. Review your skills to get a recommendation.</p>
        <a className="btn alt" href={href(1)}>Review skills</a>
      </div>
    </section>
  );
  const tied = matches.length > 1;
  if (matches.length > 2) return (
    <section className="rounded-2xl border border-[var(--line)] bg-[#28ba9b0d] p-5 my-5" aria-live="polite">
      <span className="badge"><Sparkles size={16} /> Top career matches</span>
      <p>{matches.length} careers tie at {matches[0].value}% coverage. Select one to see its skill breakdown.</p>
      <div className="row">
        {matches.map(({index, name}) => (
          <button key={name} disabled={busy} aria-pressed={name === p.role}
            className={name === p.role ? "" : "alt"} onClick={() => choose(index)}>
            {name === p.role && <Check size={16} />}{name}
          </button>
        ))}
      </div>
      {matches[0].matched.length < 3 && <p>Review more skills to narrow down these suggestions.</p>}
    </section>
  );
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[#28ba9b0d] p-5 my-5" aria-live="polite">
      <span className="badge">
        <Sparkles size={16} />
        {tied ? "Top career matches" : "Best career match"}
      </span>
      {tied && <p>{matches.length} careers share the highest skill coverage across {roles.length} paths.</p>}
      {matches.map(({name,index,matched,total,value}) => (
        <div key={name} className="mt-4 border-t border-[var(--line)] pt-4 first-of-type:border-0 first-of-type:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-xl">{name}</strong>
            <strong className="text-xl text-[var(--accent)]">{value}% match</strong>
          </div>
          <p>
            Your skills cover {matched.length} of {total} requirements, including{" "}
            {new Intl.ListFormat("en").format(matched.slice(0, 4))}.
          </p>
          {matched.length < 3 && <p>This is an early suggestion based on limited overlap.</p>}
          {name === p.role ? (
            <span className="inline-flex items-center gap-2 text-[var(--accent)]">
              <Check size={18}/> Current target
            </span>
          ) : (
            <button className="alt" disabled={busy} onClick={() => choose(index)}>
              View {name} analysis
            </button>
          )}
        </div>
      ))}
      {!tied && <p>Based on reviewed resume skills across {roles.length} careers. Test scores are separate.</p>}
    </section>
  );
}

function App({ signIn, signOut }: { signIn: string; signOut: string }) {
  const [page, go] = state(current),
    [open, menu] = state(false),
    [light, toggle] = state(localStorage.theme === "light");
  const [roles, load] = state<Role[]>([]),
    [user, login] = state<Profile | null>(null),
    [id, select] = state(0),
    [error, fail] = state(""),
    [busy, wait] = state(false);
  const [filename, setFilename] = state("");
  const [reading, setReading] = state("");
  const [uploadError, setUploadError] = state("");
  const [projects, setProjects] = state<Project[]>([]);
  const [detected, count] = state<number | null>(null);
  const [skills, edit] = state<string[]>([]),
    [entry, type] = state(""),
    [review, ready] = state(false),
    [register, join] = state(false),
    [query, search] = state("");
  const [target, choose] = state(0),
    [other, compare] = state(1),
    [level, levelSet] = state("Beginner"),
    [hours, time] = state(1),
    [weeks, duration] = state(6);
  const plan = user?.history.find((x) => x.id === id) || user?.history[0],
    role = roles[target],
    second = roles[other];
  async function run(f: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await f();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  effect(() => {
    const change = () => {
      go(current());
      menu(false);
      fail("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    run(async () => {
      const choices: Role[] = await api("roles");
      load(choices);
      const u = await api("me");
      login(u);
      if (u?.history.length) restore(u.history[0], choices);
    });
    return () => window.removeEventListener("hashchange", change);
  }, []);
  effect(() => {
    document.body.classList.toggle("light", light);
    localStorage.theme = light ? "light" : "dark";
  }, [light]);
  function restore(p: Plan, list = roles) {
    const idx = list.findIndex((r) => r.name === p.role);
    if (idx >= 0) changeRole(idx);
    select(p.id);
    levelSet(p.level);
    time(p.hours);
    duration(p.weeks);
  }
  function upload(file?: File) {
    if (!file || busy) return;
    setUploadError("");
    setReading(file.name);
    run(async () => {
      try {
        if (!file.size)
          throw Error("This file is empty. Choose a PDF or DOCX with text.");
        if (file.size > 5242880)
          throw Error("Please choose a file up to 5 MB.");
        const found = await parseResume(file);
        edit(found.skills);
        setProjects(found.projects);
        count(found.skills.length);
        setFilename(file.name);
        type("");
        ready(true);
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        setUploadError(
          /^(Use |Choose |No readable|Please choose|This file|Resume is|Document too)/.test(
            message,
          )
            ? message
            : "Could not read this file. Try saving a new PDF or DOCX and select it again.",
        );
      } finally {
        setReading("");
      }
    });
  }
  function picker(n: number, set: (i: number) => void, exclude = -1) {
    return (
      <select
        aria-label={exclude < 0 ? "Target career" : "Compare with"}
        value={n}
        disabled={busy}
        onChange={(e) => set(+e.target.value)}
      >
        {roles.map((r, i) => (
          <option key={i} value={i} disabled={i === exclude}>
            {r.name}
          </option>
        ))}
      </select>
    );
  }
  function changeRole(i: number) {
    if (i === other) compare(target);
    choose(i);
  }
  const active = review ? skills : plan?.skills || [];
  function career(r: Role) {
    const common = role.skills.filter((s) => second.skills.includes(s)),
      found = r.skills.filter((s) => active.includes(s));
    return (
      <article className="card" key={r.name}>
        <h3>{r.name}</h3>
        <p>{r.work}</p>
        {review || plan ? (
          <>
            <strong>
              {Math.round((100 * found.length) / r.skills.length)}% coverage
            </strong>
            <p>
              {(r.skills.length - found.length) *
                ({ Beginner: 6, Intermediate: 4, Advanced: 2 }[level] ||
                  6)}{" "}
              h estimated gap practice · {level}
            </p>
          </>
        ) : (
          <p>{r.skills.length * 6} h from scratch at beginner pace</p>
        )}
        <h4>Required path · Foundations</h4>
        <Tags items={r.skills.slice(0, 4)} />
        <h4>Advanced topics</h4>
        <Tags items={r.skills.slice(4)} />
        <h4>Unique to this path</h4>
        <Tags items={r.skills.filter((s) => !common.includes(s))} />
        <h4>Portfolio project</h4>
        <p>{r.project}</p>
        <a
          className="btn"
          href={href(1)}
          onClick={() => changeRole(roles.indexOf(r))}
        >
          Analyze for this role
        </a>
      </article>
    );
  }
  function auth() {
    return (
      <div className="card">
        <a className="btn" href={signIn} target="_top">
          Sign in with ChatGPT
        </a>
      </div>
    );
  }
  function analyzer() {
    return (
      <>
        <label
          className="drop"
          aria-busy={!!reading}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!busy) upload(e.dataTransfer.files[0]);
          }}
        >
          <Upload size={36} />
          <span>
            {reading
              ? "Reading " + reading + "…"
              : review && filename
                ? "Choose a different resume"
                : "Choose a resume or drop it here"}
          </span>
          <p>Text PDF or DOCX · 5 MB maximum · Processed on your device</p>
          <input
            className="resume-file"
            aria-label="Choose resume"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            disabled={busy}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {uploadError && (
          <p className="upload-error" aria-live="assertive">
            {uploadError}
            {review ? " Your previous review is still available." : ""}
          </p>
        )}
        {!review ? (
          <button
            className="alt"
            disabled={busy}
            onClick={() => {
              setUploadError("");
              setFilename("");
              count(null);
              edit(plan?.skills || []);
              setProjects(plan?.projects || []);
              ready(true);
            }}
          >
            {plan ? "Reuse saved skills" : "Enter skills manually"}
          </button>
        ) : (
          <div className="card">
            {detected !== null && (
              <div className="upload-result" aria-live="polite">
                <Check size={20} />
                <span>
                  <strong>{filename}</strong> ·{" "}
                  {detected === 0
                    ? "File read. No recognized skills found. Add your skills below."
                    : detected +
                      " skill" +
                      (detected === 1 ? "" : "s") +
                      " detected"}
                </span>
              </div>
            )}
            <h3>Review skills</h3>
            <p>
              Remove mentions that don’t describe your experience. Add any
              skills the matcher missed.
            </p>
            <div className="row">
              {skills.map((s) => (
                <button
                  className="alt"
                  key={s}
                  onClick={() => edit(skills.filter((x) => x !== s))}
                >
                  {s}
                  <X />
                </button>
              ))}
            </div>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (entry.trim()) edit([...new Set([...skills, entry.trim()])]);
                type("");
              }}
            >
              <input
                placeholder="Add a skill"
                aria-label="Skill"
                maxLength={55}
                value={entry}
                onChange={(e) => type(e.target.value)}
              />
              <button className="alt">
                <Plus />
                Add
              </button>
            </form>
            <div className="row">
              <label>Target career{picker(target, changeRole)}</label>
              <label>
                Experience
                <select
                  value={level}
                  onChange={(e) => levelSet(e.target.value)}
                >
                  {["Beginner", "Intermediate", "Advanced"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Hours per day
                <select value={hours} onChange={(e) => time(+e.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Weeks
                <select
                  value={weeks}
                  onChange={(e) => duration(+e.target.value)}
                >
                  {Array.from({ length: 16 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            </div>
            <ProjectMatch projects={projects} reviewed={skills} role={role} onChange={setProjects}/>
            <div className="row">
              <button
                disabled={busy || !!entry.trim()}
                onClick={() => {
                  if (!user) {
                    join(true);
                    location.hash = href(7);
                    return;
                  }
                  run(async () => {
                    const u = await api("plans", {
                      detected,
                      projects,
                      skills,
                      role: role.name,
                      level,
                      hours,
                      weeks,
                    });
                    login(u);
                    select(u.history[0].id);
                    setUploadError("");
                    setFilename("");
                    ready(false);
                    edit([]); setProjects([]);
                    location.hash = href(3);
                  });
                }}
              >
                {user
                  ? "Confirm skills & generate plan"
                  : "Sign in to continue"}{" "}
              </button>
              <button
                className="alt"
                onClick={() => {
                  setUploadError("");
                  setFilename("");
                  ready(false);
                  edit([]); setProjects([]);
                }}
              >
                Clear review
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
  function results(saved: Plan) {
    const switching = role.name !== saved.role;
    const settings = {
      role: role.name,
      skills: saved.skills,
      projects: saved.projects,
      detected: saved.detected,
      level: saved.level as "Beginner" | "Intermediate" | "Advanced",
      weeks: saved.weeks,
      hours: saved.hours,
    };
    const existing = switching
      ? user!.history.find(
          (x) =>
            x.role === role.name &&
            x.level === saved.level &&
            x.weeks === saved.weeks &&
            x.hours === saved.hours &&
            JSON.stringify(x.projects||[]) === JSON.stringify(saved.projects||[]) &&
            x.skills.length === saved.skills.length &&
            x.skills.every((skill) => saved.skills.includes(skill)),
        )
      : saved;
    const preview = !existing;
    const p: Plan = existing ?? { ...analyze(settings), id: 0 };
    function saveCareer() {
      run(async () => {
        const u: Profile = await api("plans", settings);
        login(u);
        restore(u.history[0]);
      });
    }
    const pct = Math.round((100 * p.done.length) / p.tasks.length);
    return (
      <>
        <div className="row">
          <select
            aria-label="Analysis history"
            disabled={busy}
            value={saved.id}
            onChange={(e) =>
              restore(user!.history.find((x) => x.id === +e.target.value)!)
            }
          >
            {user!.history.map((x) => (
              <option key={x.id} value={x.id}>
                {x.role} · {x.date} · #{x.id}
              </option>
            ))}
          </select>
          {preview && (
            <button disabled={busy} onClick={saveCareer}>
              Save new plan
            </button>
          )}
          <button
            className="alt"
            disabled={busy}
            onClick={() => run(() => exportReport(p))}
          >
            <Download /> Export PDF
          </button>
          {!preview && (
            <button
              className="alt"
              disabled={busy}
              onClick={() => {
                if (
                  confirm(
                    "Permanently delete this analysis, its roadmap and progress?",
                  )
                )
                  run(async () => {
                    const updated: Profile = await api("delete", { id: p.id });
                    login(updated);
                    if (updated.history.length) restore(updated.history[0]);
                    else select(0);
                    edit([]); setProjects([]);
                    setUploadError("");
                    setFilename("");
                    ready(false);
                  });
              }}
            >
              <Trash2 />
              Delete
            </button>
          )}{" "}
        </div>
        <div className="row">
          {[3, 4, 5].map((i) => (
            <a
              className={"btn " + (i === page ? "" : "alt")}
              key={i}
              href={href(i)}
            >
              {pages[i]}
            </a>
          ))}
        </div>
        {preview && (
          <div className="upload-result" aria-live="polite">
            Preview using your saved skills. Save this plan to track progress
            separately. Your original plan stays unchanged.
          </div>
        )}
        <div className="row">
          {picker(target, changeRole)}
          <p>{p.level} · {p.hours} h/day · {p.weeks} weeks</p>
        </div>
        {page === 3 && (
          <>
            <div className="card">
              <h2 aria-live="polite">{p.score}% resume skill match</h2>
              <p>
                {p.matched.length} matched ÷{" "}
                {p.matched.length + p.missing.length} required × 100. Coverage
                measures the selected skill list only. It does not predict
                employment.
              </p>
              <ProjectMatch projects={p.projects||[]} reviewed={p.skills} role={role}/>
              {preview ? (
                <p>Save this career plan to take its 15-question skill test.</p>
              ) : (
                <SkillTest key={p.id} resumeScore={p.score} role={p.role} skills={role.skills} matched={p.matched}
                  attempt={p.attempt} result={p.testResult} busy={busy}
                  onAction={(action,body)=>run(async()=>{
                    const updated = await api(action,{...body,id:p.id});
                    if (action === "submit-test" && p.attempt) {
                      try { sessionStorage.removeItem("skillbridge-attempt-"+p.attempt.id); } catch {}
                    }
                    login(updated);
                  })} />
              )}
              <CareerSuggestion p={p} roles={roles} choose={changeRole} busy={busy} />
              <h3>{p.role} · Matched</h3>
              <Tags items={p.matched} />
              <h3>Not Detected</h3>
              <Tags items={p.missing} />
            </div>
            <h2>Recommended skills</h2>
            {!p.tips.length && (
              <p>
                All requirements covered. Use your roadmap to demonstrate them
                in a project.
              </p>
            )}
            {p.tips.map((t) => (
              <details key={t.skill}>
                <summary>{t.skill}</summary>
                <p>{t.reason}</p>
                {t.action}
              </details>
            ))}
          </>
        )}
        {page === 4 && (
          <>
            <h2>{pct}% complete</h2>
            <progress max="100" value={pct} />
            <p>
              {p.effort} h suggested · {p.hours * p.weeks * 7} h available.{" "}
              {p.effort > p.hours * p.weeks * 7
                ? "This is a compressed introduction. Extend your plan for full practice."
                : "Use any remaining time for review."}
            </p>
            {Array.from({ length: p.weeks }, (_, i) => {
              const list = p.tasks
                .map((t, j) => ({ ...t, j }))
                .filter((t) => t.week === i + 1);
              return (
                <article className="card" key={i}>
                  <h3>
                    Week {i + 1} · {list.reduce((a, t) => a + t.hours, 0)} h{" "}
                    {list.every((t) => p.done.includes(t.j))
                      ? "✓ Complete"
                      : ""}
                  </h3>
                  {list.map((t) => (
                    <label className="task" key={t.j}>
                      <input
                        type="checkbox"
                        checked={p.done.includes(t.j)}
                        disabled={busy || preview}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          run(async () =>
                            login(
                              await api("progress", {
                                id: p.id,
                                index: t.j,
                                checked,
                              }),
                            ),
                          );
                        }}
                      />
                      <span>
                        {t.title} · {t.hours} h<p>{t.action}</p>
                      </span>
                    </label>
                  ))}
                </article>
              );
            })}
          </>
        )}
        {page === 5 && <Analytics p={p} roles={roles} suggestion={
          <CareerSuggestion p={p} roles={roles} busy={busy} choose={(index) => {
            changeRole(index);
            location.hash = href(3);
          }} />
        } />}
      </>
    );
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <Logo />
          <nav className={open ? "show" : ""}>
            {pages.slice(0, 7).map((x, i) => (
              <a
                className={page === i ? "active" : ""}
                href={href(i)}
                key={x}
                onClick={() => menu(false)}
              >
                {x}
              </a>
            ))}
          </nav>
          <button
            className="icon"
            aria-label="Toggle theme"
            onClick={() => toggle(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <a className="btn start" href={href(user ? 7 : 1)}>
            {user ? "Account" : "Get Started"}
          </a>
          <button
            className="icon mobile"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => menu(!open)}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main className="wrap">
        {busy && <div role="status">Working…</div>}
        {error && (
          <div role="alert" onClick={() => fail("")}>
            {error} ×
          </div>
        )}
        {!!page && <h2>{page === 6 ? "About SkillBridge AI" : pages[page]}</h2>}
        {page === 0 && <Home roles={roles} />}
        {page === 1 && role && analyzer()}
        {page === 2 && role && (
          <>
            <input
              type="search"
              placeholder="Search by career or skill"
              aria-label="Search careers"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <div className="row">
              {roles
                .filter((r) =>
                  [r.name, ...r.skills]
                    .join(" ")
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .map((r) => (
                  <button
                    className="alt"
                    key={r.name}
                    onClick={() => changeRole(roles.indexOf(r))}
                  >
                    {r.name}
                  </button>
                ))}
            </div>
            <h3>Compare paths</h3>
            <div className="row">
              {picker(target, changeRole)} vs {picker(other, compare, target)}
            </div>
            <p>
              {review
                ? "Using skills under review"
                : plan
                  ? "Using saved skills from " + plan.role
                  : "Analyze a resume to see your coverage."}
            </p>
            <h4>Shared skills</h4>
            <Tags
              items={role.skills.filter((s) => second.skills.includes(s))}
            />
            <div className="grid2">
              {career(role)}
              {career(second)}
            </div>
          </>
        )}
        {[3, 4, 5].includes(page) &&
          (plan ? (
            results(plan)
          ) : user ? (
            <a className="btn" href={href(1)}>
              Create your first analysis
            </a>
          ) : (
            auth()
          ))}
        {page === 6 && (
          <>
            <p>
              SkillBridge AI helps students, graduates and job seekers decide what
              to learn next. Compare your resume with nine career paths, then
              turn the skills you want to practise into a weekly study plan.
            </p>
            <div className="grid3">
              <article className="card feature">
                <FileScan aria-hidden="true" />
                <h3>Review your skills</h3>
                <p>
                  Upload a text-based PDF or DOCX, or enter skills manually.
                  The analyzer looks for skill names and abbreviations. You can
                  correct the list before saving.
                </p>
              </article>
              <article className="card feature">
                <Target aria-hidden="true" />
                <h3>Compare careers</h3>
                <p>
                  Change the target career in Skill Gap Analysis to see which
                  skills match each role. You can use the same resume for every
                  comparison.
                </p>
              </article>
              <article className="card feature">
                <Route aria-hidden="true" />
                <h3>Plan your practice</h3>
                <p>
                  Choose your experience level, daily study time and number of
                  weeks. Your roadmap puts prerequisites first and includes
                  exercises and a portfolio project.
                </p>
              </article>
            </div>
            <h3>What does the match score mean?</h3>
            <p>
              If your reviewed list includes 7 of the 10 skills for a role,
              your match is 70%. This measures skill coverage only. It cannot
              predict your chance of being hired. “Not Detected” means the
              skill was absent from the reviewed list.
            </p>
            <h3>What happens to my resume?</h3>
            <p>
              Your browser reads the file on your device. When you save a plan,
              your account stores reviewed skills, project titles and skill tags, analysis, study preferences
              and progress. You can delete an analysis and its plan from the
              dashboard.
            </p>
            <div className="row">
              <a href={href(1)} className="btn">Analyze My Resume</a>
              <a href={href(2)} className="btn alt">Explore Career Paths</a>
            </div>
          </>
        )}
        {page === 7 &&
          (user ? (
            <>
              <p>
                {user.email} · {user.history.length} saved analyses
              </p>
              <div className="row">
                <a className="btn" href={href(5)}>
                  Manage history
                </a>
                <a className="btn alt" target="_top" href={signOut}>
                  Sign out
                </a>
              </div>
            </>
          ) : (
            auth()
          ))}
      </main>
      <footer>
        <div className="wrap row">
          <Logo />
          {pages.slice(1).map((p, i) => (
            <a key={p} href={href(i + 1)}>
              {p}
            </a>
          ))}
        </div>
      </footer>
    </>
  );
}
function Analytics({ p, roles, suggestion }: { p: Plan; roles: Role[]; suggestion: React.ReactNode }) {
  const pct = Math.round((100 * p.done.length) / p.tasks.length);
  const weekly = Array.from({ length: p.weeks }, (_, i) => {
    const tasks = p.tasks
      .map((t, j) => ({ ...t, j }))
      .filter((t) => t.week === i + 1);
    return {
      name: "W" + (i + 1),
      value: Math.round(
        (tasks.filter((t) => p.done.includes(t.j)).length * 100) / tasks.length,
      ),
    };
  });
  const coverage = rankCareers(roles, p.skills);
  const tip = {
    background: "#092b2d",
    border: "1px solid #446662",
    borderRadius: 10,
    color: "white",
  };
  function donut(
    title: string,
    n: number,
    a: string,
    b: string,
    color: string,
  ) {
    return (
      <div className="card">
        <h3>{title}</h3>
        <div className="relative">
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie
                innerRadius={68}
                outerRadius={91}
                stroke="none"
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                data={[
                  { name: a, value: n },
                  { name: b, value: 100 - n },
                ]}
              >
                <Cell fill={color} />
                <Cell fill="var(--track)" />
              </Pie>
              <Tooltip
                contentStyle={tip}
                itemStyle={{ color: "white" }}
                formatter={(v) => v + "%"}
              />
            </PieChart>
          </ResponsiveContainer>
          <strong className="absolute inset-0 grid place-items-center text-3xl pointer-events-none">
            {n}%
          </strong>
        </div>
        <p>
          {a} {n}% · {b} {100 - n}%
        </p>
      </div>
    );
  }
  function bars(
    title: string,
    data: { name: string; value: number }[],
    percent = true,
  ) {
    return (
      <div className="card">
        <h3>{title}</h3>
        {!data.length ? (
          <p>No reviewed skills yet.</p>
        ) : (
          <ResponsiveContainer
            width="100%"
            height={Math.max(190, 35 * data.length)}
          >
            <BarChart data={data} layout="vertical" margin={{ right: 20 }}>
              <YAxis
                width={100}
                type="category"
                dataKey="name"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                interval={0}
              />
              <XAxis
                type="number"
                domain={[0, percent ? 100 : "auto"]}
                unit={percent ? "%" : ""}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                allowDecimals={false}
              />
              <Tooltip cursor={{ fill: "#48bba322" }} contentStyle={tip} />
              <Bar
                name={title}
                dataKey="value"
                fill="var(--chart)"
                radius={[0, 6, 6, 0]}
                barSize={16}
                unit={percent ? "%" : ""}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="grid3">
        {[
          ["Skills detected in file", p.detected ?? "Manual"],
          ["Matched skills", p.matched.length],
          ["Not Detected", p.missing.length],
          ["Resume skill match", p.score + "%"],
          ["Roadmap completion", pct + "%"],
          ["Completed tasks", p.done.length + " / " + p.tasks.length],
        ].map(([k, v]) => (
          <div className="card" key={k}>
            {k}
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>{p.testResult ? p.testResult.score+"% test-based skill match" : "Career skill test"}</h3>
        <p>{p.testResult ? p.testResult.correct+" of 15 correct for "+p.role+" · "+p.testResult.date : "Answer five easy, five medium and five hard questions for "+p.role+"."}</p>
        <TotalMatch resume={p.score} test={p.testResult?.score}/>
        <a className="btn alt" href={href(3)}>{p.attempt?"Continue test":p.testResult?"Review test":"Go to skill test"}</a>
      </div>
      <ProjectMatch projects={p.projects||[]} reviewed={p.skills} role={{name:p.role,skills:[...p.matched,...p.missing]}}/>
      {suggestion}
      <p>
        {p.score}% of the curated requirements appear in your reviewed skills.{" "}
        {p.done.length === p.tasks.length
          ? "Publish your project and update your resume."
          : "Next task: " +
            p.tasks.find((_, i) => !p.done.includes(i))?.title +
            "."}{" "}
        Completing tasks does not change your resume score.
      </p>
      <div className="grid2">
        {donut(
          "Resume skill match",
          p.score,
          "Matched",
          "Not Detected",
          "var(--copper)",
        )}
        {donut("Roadmap", pct, "Complete", "Pending", "var(--chart)")}
        {bars("Career coverage", coverage)}
        {bars("Skill distribution", p.groups, false)}
        {bars("Weekly completion", weekly)}
        <div className="card">
          <h3>Reviewed skills</h3>
          <Tags items={p.skills} />
          <h3>Not Detected</h3>
          <Tags items={p.missing} />
          <a href={href(4)} className="btn">
            Continue roadmap
          </a>
        </div>
      </div>
    </>
  );
}
export default function Planner(props: { signIn: string; signOut: string }) {
  const [mounted, set] = state(false);
  effect(() => set(true), []);
  return mounted ? (
    <App {...props} />
  ) : (
    <div role="status">Loading SkillBridge AI…</div>
  );
}
