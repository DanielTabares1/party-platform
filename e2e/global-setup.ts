import { setServiceStopper } from "./service-lifecycle.ts";
import { startTestServices } from "./start-services.ts";

export default async function globalSetup() {
  setServiceStopper(await startTestServices());
}
