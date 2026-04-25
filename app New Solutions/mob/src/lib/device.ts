export function createLocalDeviceId() {
  return `np-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
