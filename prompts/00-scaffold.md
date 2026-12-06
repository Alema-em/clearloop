Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: scaffold the project in this folder (it is already a git repo on branch main, no commits yet).
- Create a Next.js App Router project with TypeScript and React in THIS folder (not a subfolder). Do not overwrite AGENTS.md, README.md, PROGRESS.md, .gitignore, docs/ or prompts/. If the generator refuses a non-empty folder, scaffold in a temp folder and move the files in.
- Do not add Tailwind. Use plain CSS in app/globals.css.
- Add dev dependency tsx. Add scripts: "test": "tsx --test \"src/**/*.test.ts\"", "typecheck": "tsc --noEmit", "eval": "tsx src/eval/run.ts".
- Create folders with a short README.md each: src/domain, src/agent, src/sim, src/reader, src/eval, src/data.
- Add .env.example with one commented line LLM_API_KEY= (never a real key).
- Add one trivial passing test so npm test works.
- Replace the default home page with a simple page that says "Clearloop (prototype, simulated data)".
- Run npm run typecheck and npm test. Make an initial commit "Scaffold project". No co-author lines.

Done when: npm run dev serves the page, npm test and npm run typecheck pass, one commit exists.
Update PROGRESS.md. Do not push.
