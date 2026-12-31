let stopServices: (() => Promise<void>) | undefined;

export function setServiceStopper(stop: () => Promise<void>) {
  stopServices = stop;
}

export async function stopTestServices() {
  await stopServices?.();
  stopServices = undefined;
}
