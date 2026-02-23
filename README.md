# PathwayAI

A personal project I built to solve a problem I ran into as a CS student — figuring out the most efficient path to graduation when advisor appointments are hard to get and degree audit tools are clunky.

PathwayAI is a React app that takes your academic record and generates a clear, semester-by-semester degree roadmap. It flags bottlenecks (like Spring-only courses that will delay you if you miss registration), lets you compare alternative graduation timelines, and includes a chat interface you can wire to OpenAI to ask free-form questions about your plan.

---

## What it does

The roadmap view is the core feature. It shows every semester — completed, in progress, and planned — in a grid you can expand to see individual courses. If something requires action (a course with a registration deadline, a prerequisite conflict), it surfaces that as an alert at the top of the page rather than burying it in a table.

The chat works in two modes. In demo mode it uses a local intent-matching function to give useful, contextual responses without needing an API key. When you add an OpenAI key via environment variable it switches to GPT-4o-mini with a system prompt that includes the student's actual academic context, so the answers are specific rather than generic.

The alternative paths tab models three graduation timelines — fast track, balanced, and light load — with honest trade-offs for each. The requirements tab shows progress across degree requirement categories with a visual breakdown.

---

## Getting started

```bash
git clone https://github.com/deepya-yarlagadda/pathwayai.git
cd pathwayai
npm install
npm run dev
```

The app runs on `localhost:3000`. It works fully without an API key — the demo data is pre-loaded with a realistic CS degree plan.

To connect the chat to OpenAI, copy `.env.example` to `.env.local` and add your key:

```
VITE_OPENAI_API_KEY=sk-...
```

Then uncomment the `apiKey` line in `src/App.tsx` where `useChat` is initialized.

---

## Project structure

```
src/
├── App.tsx              main component, tab routing, layout
├── main.tsx             entry point
├── styles/
│   └── index.css        all styles (CSS variables, component styles)
├── types/
│   └── index.ts         TypeScript interfaces
├── data/
│   └── studentData.ts   sample student and roadmap data
├── hooks/
│   ├── useRoadmap.ts    roadmap state and loading logic
│   └── useChat.ts       chat state, OpenAI integration, offline fallback
```

The data layer is intentionally simple — `useRoadmap` exports a `fetchRoadmap` function that currently returns the local sample data after a simulated delay. Replacing it with a real API call is a one-line change.

---

## Tech

React 18, TypeScript, Vite. No UI library, no component framework — the styling is all hand-written CSS with custom properties. The only runtime dependency beyond React is `react-router-dom`, which I added for future multi-page support but isn't being used yet.

Font pairing is Fraunces (headings) and DM Sans (body).

---

## What I'd build next

The biggest missing piece is a real data source. If you could pull a student's actual transcript from a university SIS and run degree requirements against it, the roadmap would be generated rather than manually authored. Most universities expose this through a student portal API, though getting access is a different challenge.

The chat is also only as good as the context you give it. A more complete version would include financial aid data, course availability from the registrar, and historical grade distributions so the AI can give advice that's actually grounded.

A mobile version would probably be more useful for most students than a desktop dashboard — they're checking this on their phone, not a laptop.

---

## Background

I started this during a hackathon focused on higher education tools, which gave me a deadline to actually finish something. The hackathon prompt was about AI in student success, and the problem I kept coming back to was that degree planning tools at most universities are either spreadsheets or confusing degree audit systems that don't tell you what to do — just what you've done.

The demo data is based on my own academic record at UGA.

---

## License

MIT
