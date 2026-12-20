# Swift chatbot – AI backend (optional)

The chatbot on the website (`js/chatbot.js`) works on its own with built-in answers.
Deploy this small Cloudflare Worker to make it answer **any** question with Claude AI.
The API key stays in the Worker, never in the public website.

## Setup (about 10 minutes, Cloudflare free plan is enough)

1. Get an Anthropic API key at https://platform.claude.com (Settings → API keys) and add credits.
2. In this folder:

   ```powershell
   npm install
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler deploy
   ```

3. Wrangler prints a URL like `https://swift-chatbot.<account>.workers.dev`.
   Open `js/chatbot.js` and set:

   ```js
   aiEndpoint: 'https://swift-chatbot.<account>.workers.dev',
   ```

4. Commit and push the website. Done.

## Notes

- Allowed websites are listed in `ALLOWED_ORIGINS` in `src/index.js`.
- Change what the bot knows by editing `SYSTEM_PROMPT` in `src/index.js`.
- Model is set in `wrangler.toml` (`CLAUDE_MODEL`). `claude-haiku-5-5` is much cheaper for a website bot.
- If the Worker is down or out of credits, the website bot falls back to its built-in answers.
