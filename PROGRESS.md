# Progress

Updated by the coding agent after every task. Newest first.

## 2026-12-07 — Scaffold

Done:
- Next.js 16.5.0 App Router app with React 19.3.1 and TypeScript, in this folder. No Tailwind. Styles are plain CSS in app/globals.css.
- Dev dependency tsx 4.23.15. Scripts: test (`tsx --test "src/**/*.test.ts"`), typecheck (`tsc --noEmit`), eval (`tsx src/eval/run.ts`).
- Folders src/domain, src/agent, src/sim, src/reader, src/eval, and src/data, each with a short README.
- .env.example contains one commented line: `# LLM_API_KEY=`. No real key.
- One passing test at src/scaffold.test.ts.
- Home page heading is "Clearloop (prototype, simulated data)". Served at http://localhost:3000 (HTTP 200, document title Clearloop).
- `npm test` and `npm run typecheck` passed before the commit. Not pushed.

Skipped:
- ESLint. Dependencies are next, react, react-dom, typescript, @types/node, @types/react, @types/react-dom, and tsx.
- Evaluation metrics. src/eval/run.ts prints "Clearloop eval is not implemented yet." so the script has a file to run. The real runner belongs to a later prompt.

Notes:
- The Next.js 16.5 template enables cacheComponents and partialPrefetching. Both stayed on. The home page still renders.
- `next dev` writes its own block into AGENTS.md unless told not to. next.config.ts sets agentRules: false and experimental.agentUpgrade: false. The original AGENTS.md text is intact.
- Appended `next-env.d.ts` to the existing .gitignore. Next rewrites that file, and it imports generated types under .next. Committing it would make typecheck fail before the first `next dev`.
- npm warned that the esbuild install script (a tsx dependency) is outside allowScripts. `npm test` still passed.
- The hydration warning in the dev log came from the browser checker adding a data-cursor-ref attribute.
