// Civil hours on the device. These are art direction, not sunrise or lunar data.
export function daylight(hour: number) {
  if (hour >= 6 && hour < 10) return "morning";
  if (hour >= 10 && hour < 16) return "day";
  if (hour >= 16 && hour < 18) return "sunset";
  return "night";
}

export type Period = ReturnType<typeof daylight>;

export function localClock() {
  // Development previews start at the requested local hour and keep ticking.
  const raw = process.env.NODE_ENV === "development"
    ? new URLSearchParams(location.search).get("hour") : null;
  const origin = Date.now();
  const sample = raw && Number(raw) >= 0 && Number(raw) < 24
    ? Number(raw) * 3_600_000 : null;
  return () => {
    const now = new Date();
    const ms = sample === null
      ? ((now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds()) * 1000 + now.getMilliseconds()
      : (sample + now.getTime() - origin) % 86_400_000;
    return { period: daylight(ms / 3_600_000), next: 60_025 - ms % 60_000 } as const;
  };
}
