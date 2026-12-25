// The dev server with saved answers: it puts saved-answers.js in front of the app, and the browser may talk to no other host.
const RULE =
  "connect-src 'self' blob: ws://localhost:* ws://127.0.0.1:*; img-src 'self' blob: data:";

export function savedAnswers() {
  return {
    name: "saved-answers",
    config: () => ({ server: { headers: { "Content-Security-Policy": RULE } } }),
    // ?style= in the address tries other dots.
    load: (id) =>
      id.endsWith("/src/globe/dot-style.js")
        ? 'export * from "/tests/saved/dot-styles.js";'
        : undefined,
    transformIndexHtml: () => [
      { tag: "script", attrs: { src: "/tests/saved/saved-answers.js" }, injectTo: "head-prepend" },
    ],
  };
}
