// The dev server answers as the Worker does online, with the key from the file .env, that git ignores.
import worker from "./worker.js";

const PATH = "/windy-service";

export function windyService(key) {
  return {
    name: "windy-service",
    configureServer(server) {
      server.middlewares.use(PATH, async (request, response) => {
        // A page that asks its own server names no origin.
        const headers = { origin: "http://127.0.0.1" };
        const question = new Request(`http://127.0.0.1${request.url}`, { headers });
        const answer = await worker.fetch(question, { WINDY_KEY: key });
        response.writeHead(answer.status, Object.fromEntries(answer.headers));
        response.end(await answer.text());
      });
    },
  };
}
