# AI Office

A local, single-user 3D workspace for coordinating model calls. Built with Next.js, TypeScript, React Three Fiber, drei, Zustand and the AI SDK.

![AI Office with five teammates](office.png)

## Explore the office

Select a character in the scene or in the team list to open the editor. A pulsing ring in the agent’s color, a soft light and a name tag follow the selection. Hover for a lighter highlight. Select the same agent again or use **Back to team** to clear the selection.

![Selected agent with name tag and halo](selected.png)

The orthographic camera faces the windows at 50° elevation. Under **Settings → Office settings**, turn off **Winter scenery** to remove the snow and illuminated tree. The browser remembers this preference. Snow uses a small particle buffer per window. Furniture, character details and decorations use instanced geometry. Two six-pane windows look out onto a dark blue night. The lounge, bookshelves and coffee counter sit along the side walls. No asset downloads or external 3D files are needed.

Each teammate has a desk. The five standard roles have distinct clothes, accessories and idle gestures. Open **Team → agent → Appearance** to preview clothing, hair and accessories. Select **Save** to keep the changes. Teammates mostly stay seated. One person at a time can take a short break for coffee or a look outside, typically every three minutes per person. Work interrupts breaks.

![Planning meeting with winter scenery switched off](planning.png)

Planning and final reports bring the team to the long table at the front of the room. During review the author meets the available judges. Short phases can finish on the board before their animations finish playing. The workflow runs independently of rendering. The wall board mirrors task status. Use the sidebar for full details and reassignment.

**Scene code** lives in app/Office.tsx, Room.tsx, Windows.tsx, People.tsx and Shapes.tsx. The movement simulation reserves both ends of each step. Keep furniture footprints and destination coordinates in app/routes.ts synchronized with Room.tsx when changing the layout.

## Themes and phones

Choose **Settings → Office settings → Office theme** to switch between Winter lodge, [Seaside studio](beach.png), [Rainy library](library.png) and [Orbital station](space.png). Winter scenery controls the snow and tree in Winter lodge. The theme and [agent appearance](appearance.png) persist in this browser. All options are available, including those marked for future Pro plans.

On phones the [office and bottom navigation](mobile.png) stay together. Discovery and [plan approval](mobile-plan.png) use a full-screen conversation. Minimize it to return to the Run tab. The mobile renderer lowers its pixel ratio and turns off real-time shadows.

Choose **Settings → Office settings → Enable notifications** to receive question and completion alerts. Browser permission and a secure context (HTTPS or localhost) are required. Keep the app open. On iOS, notification support may require installing the app on the Home Screen. Replay does not send alerts.

## Start

Use Node.js 22 or 24, npm and a WebGL 2 browser.

```sh
git clone https://github.com/Arsln44/ai-office.git
cd ai-office
npm ci
npm run dev
```

Open http://localhost:3000. Drag to pan, scroll to zoom and select a teammate to open **Team**. **Settings → Office settings → Animation demo** runs offline without models. Audio is off by default.

## Connect the team

- Open **Settings → AI connections**. For local Ollama, start its service (`ollama serve` if needed), run `ollama pull qwen2.5:7b`, and select **Is Ollama running?**. Ollama does not require an API key.
- For OpenAI, Anthropic, Gemini or OpenRouter, choose **Connect**, enter one key for the provider and set a password the first time. Every agent using that provider shares its key. **Test** checks the connection; **Remove** deletes the saved key. Existing agent keys move into AI connections the first time you unlock them.
- Under **Team**, use **Apply to the whole team** to give all agents the same AI and model level, or edit each agent separately. Open **Advanced** to choose a specific model, use **Custom…**, edit system instructions, or enable model-dependent web search. Tests and messages save the agent settings and can incur provider charges.
- Use **Add agent** or select an existing character to move to a free desk. The office expands from six to fourteen desks. Role names are editable. Keep Orchestrator, Tester and Reviewer for the standard workflow. The first teammate substitutes for a missing PM. The PM reviews if no other judge is available.
- Give the team a goal. Plans contain up to 30 tasks with earlier zero-based dependencies. Parallel batches wait for all members. Pause blocks new steps after current requests. Reassign waiting tasks using their dropdown. Stop aborts requests. Resume the latest stopped run from the Run tab. The browser saves checkpoints in IndexedDB. If the page closes during a batch, unfinished work may be repeated. Unlock provider keys before resuming.
- Tester and Reviewer inspect the latest files and can request revisions. Execution is off by default. Treat model outputs and web content as untrusted. Inspect results before use.
- Usage includes reviews. Totals include planning and summary. Static estimates in app/prices.ts cover selected model IDs, exclude tool fees and discounts, and may be stale. Local inference is counted as zero USD. A nonzero budget stops when known charges reach the limit. Unknown models trigger a warning and their usage is excluded from the spending limit. In-flight requests can exceed it.

## Checkpoints and the plan board

In **Settings → Run settings**, choose which checkpoints require a reply. Autopilot skips user prompts. The team still researches the goal and creates a plan. Fast skips review, Balanced routes files and code to the Tester and writing to the Reviewer, and Thorough uses both when available.

![Discovery with multiple choices](dialogue.png)

Use **You decide** for a recommendation with a reason. Minimize the conversation and reopen it from **Run** or the character’s question mark. Ask for changes before accepting a plan or request a follow-up at delivery. The browser saves the brief and creates PROJECT.md if missing. The team receives this information as context. Avoid entering secrets in goals and answers.

![Live corkboard with dependency threads](plan-board.png)

Select the corkboard between the windows or choose **View plan**. Drag the background to pan, scroll to zoom, select a note for details or export the full board as PNG. Failed tasks can be reassigned and retried from **Run**. Dependencies remain blocked until prerequisites pass.

## Project files

Each run has a separate local IndexedDB workspace. Open **Files → Project files** to switch runs, browse folders, inspect a version with its author and timestamp, compare it to its predecessor or download the latest tree as a ZIP. Projects and revisions are plaintext and persist until browser storage is cleared. Relevant files can be sent to the providers selected for this run. Never put credentials in them.

The AI SDK requests structured messages and files. Text fallback also accepts fenced file blocks. Use relative paths and full text replacements, up to 60 files per block and 250,000 characters per file.

```files
[{"path":"src/example.py","content":"print(42)"}]
```

File context prioritizes task dependencies and matching names and terms, with a target of 24,000 characters. Check truncation and omissions when reviewing large projects.

### Experimental testing

Enable **Settings → Run settings → Run JS / Python tests** before starting a trusted run with a Tester. Each entry runs in an isolated Worker in a sandboxed frame. The parent loads the Pyodide runtime from local app assets prepared by npm run dev or npm run build. Worker network access is blocked by CSP. Each entry has a 30-second startup limit after asset loading and five seconds to execute. Stdout and errors appear in Activity and go back to the Tester. A failed entry requires revision even if the judge replies PASS.

Use standalone Python scripts with assertions or JavaScript scripts with relative CommonJS imports. Name tests like test_calculator.py or calculator.test.js. Up to three entries per language run per check. Without test files the runner tries scripts authored for the task. No external packages, Node APIs, ESM loader or automatic pytest discovery. A clean exit alone cannot establish correctness. This experimental runner has no hard memory quota. Keep it disabled for untrusted projects.

## Privacy

Run only on a trusted local machine. The proxy has no user authentication. Do not expose it publicly. Keys use PBKDF2-SHA256 and AES-GCM in IndexedDB. After reload, unlock when you need to use a saved key. Lost passwords cannot be recovered. The proxy processes keys in memory and forwards prompts to selected providers. Outputs may pass between providers. Never include secrets in prompts, goals or logs. Team settings and optional saved reports (last ten) are local plaintext. Removing an agent does not delete the provider's shared key; use **Settings → AI connections → Remove** to do that. Clear site data to erase all local settings and keys.

## Verify

```sh
npm run lint
npm run build
npm start
```

In another terminal run `npx playwright install chromium` then `npm test`. The movement test covers six simultaneous walkers, reserved cells and routes to break areas. The browser smoke test checks tabs, team settings, initial connection setup, encrypted key migration and a full mocked run. It does not require API credentials.

Run `node calculator.mjs` against the running app to verify a mocked calculator project with real Python execution, an intentional failure, revision, reload and ZIP inspection.

Run the additional browser tests from another terminal against the same server. Set URL to the app origin and CHROME_PATH to a local Chromium executable if needed.

```sh
URL=http://localhost:3000 node recovery.mjs
URL=http://localhost:3000 node conversation.mjs
```

These use simulated providers. The first checks malformed output, rate limits, interrupted responses, dependency isolation and retry. The second runs two Turkish goals and checks live updates and PNG export. They refresh the documentation screenshots.


For the theme and phone checks, run the following against the production server with Playwright Chromium installed. These refresh the screenshots and use mock AI responses for the mobile flow.

```sh
node product.mjs 5
node product.mjs 6
```

## Decision meetings

Open **Settings → Decision meetings** to enable pre-approval plan reviews and configure triggers. Plan reviews are opt-in to avoid adding model calls to existing workflows. The other triggers are enabled by default. Set a meeting limit of 1–24 calls (default 8). The estimate uses model rates and assumed token counts. Actual usage also counts toward the run budget.

During task execution use **Run → Call meeting / change requirements** to submit an agenda or a scope change. Two rejected attempts on one task, a contract conflict, a decision request or a completed task marked `milestone: true` can also start a meeting. A blocked contributor or reviewer can return this field with its structured result.

```json
{
  "needs_decision": {
    "question": "Which storage contract should both clients implement?",
    "options": ["Local data", "Hosted data"],
    "effects": ["Works offline", "Requires accounts and hosting"],
    "contractConflict": true
  }
}
```

The coordinator selects relevant specialists. They can pass, cite evidence or flag a disagreement. At most one reply round runs when capacity permits. Use **Take the floor** to add information, then choose or edit a decision and its rationale. Ending without confirming does not authorize a decision. If the limit leaves too little evidence for synthesis, a human decides. Autopilot requires a recommendation with no flagged change to scope, budget or deliverable. This assessment depends on the coordinator model. Explicit scope changes always require confirmation.

Ada, the built-in store assistant, uses a lower-cost model from the coordinator's provider when mapped, or its configured model for Ollama. No extra key is required. If minutes generation fails, the transcript is retained and no actions are inferred. Confirmed decisions appear in `PROJECT.md` under **Kararlar**, on the plan board and in subsequent task context. Find minutes under **Run**, **Past meeting minutes** and `meetings/` in project files. Actions update waiting work or add Kanban tasks.

![Meeting at the decision table](decision-meeting.png)

### Verify without API keys

Run `node council.test.mjs` with Node 24. With the production app running and Playwright Chromium installed, run `node meetings.mjs`. Set `URL` or `CHROME_PATH` for a different server or Chromium binary. The browser suite intercepts model calls. Three runs cover plan review with a live interruption, two rejections with an autonomous decision, and the one-call limit. The suite checks the project file, minutes, task and decision card.

## Office camera, studio and exploration

- Drag or swipe to pan. Pinch, scroll or use the zoom buttons to move closer. Double-click an object or teammate to focus and use Reset to fit the room. The fit follows the viewport and room width. Plan and meeting views take control temporarily.
- Open **Edit office** from the canvas toolbar or Settings while no work or replay is running. Choose Classic, Open office or Studio under Layouts. Drag objects from the library or select an item and click the grid. Drag an existing piece to move it. Wall items snap to the back wall. Table and Oval switch the meeting table style.
- Drag a teammate from the inspector to another workstation or use Assigned agent to swap places. Keep paths to the meeting seats, coffee, window and front aisle clear. Undo and redo with Ctrl+Z and Ctrl+Y. Cancel discards the draft. Save with a new name to keep a variant. Layouts are versioned JSON objects stored in IndexedDB per theme. The most recently saved layout for that theme loads automatically.
- Select the compass to enter first-person exploration. You can walk immediately. Click the center prompt for mouse look. Drag to look if the browser rejects pointer lock. Move with WASD or the arrows and hold Shift to walk faster. Look with the mouse, then press E or click the highlighted target. Esc releases the mouse. Choose **Devam et** to resume or **Keşif modundan çık** to exit. Panels also release the mouse. Touch devices use the joystick and swipe controls.
- Under **Settings → Keşif · FPS**, adjust field of view (75° by default), sensitivity, inverted Y and walking motion. Hover over or select an agent from above to preview their monitor. Click the preview to read the full output.
- Run `node fps.mjs 5` with the app running for the desktop and touch checks. This uses an isolated browser context and a sample review task.

![Camera framing](camera.png)
![Layout studio](editor.png)
![First-person monitor view with a sample review](fps-4.png)

Run `node camera.test.mjs` and `node layout.cjs` using Node 24. With the app running, run `node scene.mjs 1`, `node scene.mjs 2` and `node scene.mjs 3` to test the camera, editor and exploration in Chromium. Set URL and CHROME_PATH as needed.
