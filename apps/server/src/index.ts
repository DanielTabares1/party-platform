import { createAppServer } from "./server.ts";

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);
await createAppServer(process.argv.includes("--dev")).listen(port, host);
console.log(`Server running at http://${host}:${port}`);
