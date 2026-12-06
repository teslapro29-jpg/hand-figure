# ChatGPT integration setup

The site is hosted on GitHub Pages, which serves static files and cannot safely store an OpenAI API key. The integration therefore adds a chat widget to the site and uses a small Cloudflare Worker as a secure API proxy.

## 1. Deploy the backend

1. Create a Cloudflare Worker, for example named `hand-magic-chat`.
2. Copy the contents of [`chat-worker.js`](chat-worker.js) into the Worker editor and deploy it.
3. In the Worker settings, add a **secret** named `OPENAI_API_KEY` containing your OpenAI API key. Do not put this key in `chat.js`, HTML, or any public repository file.
4. Optionally add a Worker environment variable named `OPENAI_MODEL` to choose a model available to your API account. The default is `gpt-4.1-mini`.
5. Keep `ALLOWED_ORIGIN` set to `https://teslapro29-jpg.github.io` in `chat-worker.js`. Change it only if the site uses a different origin.

## 2. Connect the website

Edit `API_URL` near the top of [`chat.js`](chat.js) and replace the example URL with your deployed Worker URL, such as `https://hand-magic-chat.example-account.workers.dev`. Commit the change. GitHub Pages will publish it automatically from the configured publishing branch.

The floating 💬 button opens the assistant. It only sends the text entered in the chat and the recent chat history; it does not send camera images or hand-tracking data.

## 3. Verify and troubleshoot

- Open the published site and send a message.
- If requests fail, check the Worker logs, that the `OPENAI_API_KEY` secret is set, that the API account has access/billing configured, and that the Worker URL in `chat.js` is correct.
- The Worker only accepts browser requests from the configured GitHub Pages origin. If you use a custom domain or local preview, update `ALLOWED_ORIGIN` accordingly.
- Protect against unexpected usage by setting usage limits/alerts with your API provider and reviewing Cloudflare Worker usage. CORS is not authentication; for a public site, consider adding rate limiting and abuse controls before sharing widely.

## Privacy and security

Never expose the API key in client-side code or commit it to GitHub. The Worker keeps it server-side. Do not share the Worker secret. This demo does not include user accounts, persistent chat storage, or a full anti-abuse system.
