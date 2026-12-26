# The webcams of Windy: the small server part

Windy asks for a secret key with each question. A key in a page is no secret, so `worker.js` adds it on a server. It answers only two questions, only for the pages of Meanwhile, and Windy hears the same question at most once in 5 minutes where the cache of Cloudflare works.

While you work on the app, nothing of this is needed: put the key into `.env` as `WINDY_KEY`, and `npm run dev` answers with the same file (`plugin.js`).

## Put it online

You need a free account at [Cloudflare](https://dash.cloudflare.com/sign-up) and a key of the [Windy Webcams API](https://api.windy.com/keys), with its domain restrictions left empty.

1. In the dashboard, open **Workers & Pages** and press **Create application**. Choose the start with "Hello World", name it `meanwhile-windy`, and press **Deploy**.
2. Press **Edit code**. Take all of the example out, put all of `worker.js` in, and press **Deploy**.
3. Go back to the Worker, open **Settings**, and under **Variables and Secrets** press **Add**. Type: **Secret**. Variable name: `WINDY_KEY`. Value: the key. Press **Deploy**. It takes a minute or two until the Worker has it. In the same settings, turn **Logs** off: a log would hold the addresses of visitors.
4. The address of the Worker stands at its top, such as `https://meanwhile-windy.<your name>.workers.dev`. Open it: it says `null`, because only the pages of Meanwhile may ask.
5. Put that address into `ONLINE` in `src/windy/windy.js`, without a stroke at its end. The next deploy of the app shows the webcams.

The free plan takes 100,000 questions a day. When they are used up, the app shows its own cameras, and the ones of Windy are back the next day.
