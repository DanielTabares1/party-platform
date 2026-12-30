import { createServer } from "node:http";
import type { HealthResponse } from "@party/contracts";

export function createAppServer() {
  return createServer((request, response) => {
    if (request.method === "GET" && request.url === "/health") {
      const health: HealthResponse = { status: "ok" };
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(health));
      return;
    }

    response.writeHead(404).end();
  });
}
