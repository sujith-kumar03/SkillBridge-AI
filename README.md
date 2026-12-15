# SkillBridge AI

SkillBridge helps users compare the skills in a resume with the requirements of a target career and plan what to learn next.

## How it works

1. Upload a text-based PDF or DOCX resume. Review the detected skills and projects.
2. Compare nine career paths or select a target role. Each required skill counts once, even if several projects mention it.
3. Answer 15 role-specific questions across easy, medium and hard levels.
4. Review missing skills, follow the learning roadmap and export a PDF report.

The total score averages resume coverage and assessment performance equally. Project coverage is shown separately to avoid counting skills twice. Matching uses a curated skill vocabulary and rules. Project mentions alone cannot verify proficiency.

## Development

This project uses TypeScript, React, vinext and Cloudflare Workers with D1. Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

The hosted app relies on trusted authentication headers supplied by ChatGPT Sites and a D1 binding named DB. Local development outside Sites requires equivalent authentication and database configuration for saved reports. Never trust authentication headers supplied directly by visitors.

## Checks

```sh
node scripts/test-projects.mjs
node scripts/test-career-fit.mjs
node scripts/test-assessments.mjs
node scripts/test-total-match.mjs
npm run build
```
