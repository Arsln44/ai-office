# AI Office

A local, single-user 3D workspace for coordinating model calls. Built with Next.js, TypeScript, React Three Fiber, drei, Zustand and the AI SDK.

![AI Office with five teammates](office.png)

## Start

Use Node.js 22 or 24, npm and a WebGL 2 browser.

```sh
git clone https://github.com/Arsln44/ai-office.git
cd ai-office
npm ci
npm run dev
```

Open http://localhost:3000. Drag to pan, scroll to zoom and select a teammate to edit settings. **Animation demo** runs offline without models. Audio is off by default.

## Connect the team

- The default is Ollama on the same machine as Next.js. Install Ollama, start its service (ollama serve if needed) and run `ollama pull llama3.2`. Select a teammate and use **Test connection**. Larger instruction models may follow the planning schema more reliably.
- For OpenAI, Anthropic, Gemini or OpenRouter, open **Key vault**, choose a strong password, then select each agent, provider and a compatible model ID. Replace the default Ollama model name. Enter a key and save. Test and Send also save the current settings and can incur charges. Web search is optional and model dependent.
- Use **Add agent** or select an existing character to move to a free desk. Six desks maximum. Role names are editable. Keep Orchestrator, Tester and Reviewer for the standard workflow. The first teammate substitutes for a missing PM. The PM reviews if no other judge is available.
- Give the team a goal. Plans contain up to 30 tasks with earlier zero-based dependencies. Parallel batches wait for all members. Pause blocks new steps after current requests. Reassign waiting tasks using their dropdown. Stop aborts requests. Closing the tab ends the run.
- Tester and Reviewer inspect text and request revisions. Generated code is never executed. Treat model outputs and web content as untrusted. Inspect results before use.
- Usage includes reviews. Totals include planning and summary. Static estimates in app/engine.ts cover a few model IDs, exclude tool fees and discounts, and may be stale. Local inference is counted as zero USD. A nonzero budget stops on unknown pricing or when reported usage meets the limit. In-flight requests can exceed it.

## Privacy

Run only on a trusted local machine. The proxy has no user authentication. Do not expose it publicly. Keys use PBKDF2-SHA256 and AES-GCM in IndexedDB. Unlock again after reload. Lost passwords cannot be recovered. The proxy processes keys in memory and forwards prompts to selected providers. Outputs may pass between providers. Never include secrets in prompts, goals or logs. Team settings and optional saved reports (last ten) are local plaintext. Removing an agent does not purge its encrypted credential. Clear site data to erase all local settings and vault entries.

## Verify

```sh
npm run lint
npm run build
npm start
```

In another terminal run `npx playwright install chromium` then `npm test`. The browser smoke test mocks the chat endpoint and checks revisions, reviews, usage and final reporting. It does not require API credentials.
