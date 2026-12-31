import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const serverRoot = resolve(process.cwd(), "apps/server");
const webRoot = resolve(process.cwd(), "apps/web");
const serverPort = 4310;
const webPort = 4173;
const webUrl = `http://127.0.0.1:${webPort}`;
const webRequire = createRequire(resolve(webRoot, "package.json"));
const viteEntrypoint = resolve(dirname(webRequire.resolve("vite")), "../../bin/vite.js");
const services: ChildProcess[] = [];
const startErrors = new Map<ChildProcess, Error>();

function launch(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv) {
  const service = spawn(command, args, { cwd, env, stdio: "inherit" });
  services.push(service);
  service.on("error", (error) => startErrors.set(service, error));
  return service;
}

async function waitForUrl(url: string, service: ChildProcess) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const error = startErrors.get(service);
    if (error) throw error;
    if (service.exitCode !== null || service.signalCode !== null) {
      throw new Error(`E2E service exited before becoming ready: ${url}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Keep checking while the service opens its listener.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for E2E service: ${url}`);
}

function waitForExit(service: ChildProcess) {
  if (service.exitCode !== null || service.signalCode !== null) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => service.once("close", () => resolve()));
}

export async function startTestServices() {
  const serverEnv: NodeJS.ProcessEnv = {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(serverPort),
    PARTY_RECONNECTION_GRACE_SECONDS: "8",
  };
  const webEnv: NodeJS.ProcessEnv = {
    ...process.env,
    VITE_SERVER_URL: `http://127.0.0.1:${serverPort}`,
    VITE_PUBLIC_WEB_URL: webUrl,
  };
  delete serverEnv.NO_COLOR;
  delete webEnv.NO_COLOR;

  const server = launch(process.execPath, ["src/index.ts", "--dev"], serverRoot, serverEnv);
  const stop = async () => {
    const exits = services.map(waitForExit);
    for (const service of services) service.kill("SIGTERM");
    let resolveForced!: () => void;
    const forced = new Promise<void>((resolve) => {
      resolveForced = resolve;
    });
    const forceExit = setTimeout(() => {
      for (const service of services) service.kill("SIGKILL");
      resolveForced();
    }, 5_000);
    forceExit.unref();
    await Promise.race([Promise.all(exits), forced]);
    clearTimeout(forceExit);
  };

  try {
    await waitForUrl(`http://127.0.0.1:${serverPort}/health`, server);
    const web = launch(
      process.execPath,
      [viteEntrypoint, "--host", "127.0.0.1", "--port", String(webPort), "--strictPort"],
      webRoot,
      webEnv,
    );
    await waitForUrl(webUrl, web);
    return stop;
  } catch (error) {
    await stop();
    throw error;
  }
}
