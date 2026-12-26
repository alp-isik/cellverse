// The dev server with saved answers: it puts saved-answers.js in front of the app, and the browser may talk to no other host.
export const RULE =
  "connect-src 'self' blob: ws://localhost:* ws://127.0.0.1:*; img-src 'self' blob: data:; frame-src 'self'";

export function savedAnswers() {
  return {
    name: "saved-answers",
    config: () => ({ server: { headers: { "Content-Security-Policy": RULE } } }),
    transformIndexHtml: () => [
      {
        tag: "script",
        attrs: { src: "/tests/saved-answers/saved-answers.js" },
        injectTo: "head-prepend",
      },
    ],
  };
}
