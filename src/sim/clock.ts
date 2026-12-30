export class SimClock {
  private current: number;
  private readonly origin: number;

  constructor(start: Date) {
    const time = start.getTime();
    if (Number.isNaN(time)) {
      throw new Error("clock start is not a valid time");
    }
    this.origin = time;
    this.current = time;
  }

  now(): Date {
    return new Date(this.current);
  }

  advance(hours: number): void {
    if (!Number.isFinite(hours) || hours < 0) {
      throw new Error("advance hours must be a non-negative number");
    }
    this.current += Math.round(hours * 3_600_000);
  }

  reset(): void {
    this.current = this.origin;
  }

  restore(now: Date): void {
    const time = now.getTime();
    if (Number.isNaN(time)) {
      throw new Error("clock restore is not a valid time");
    }
    this.current = time;
  }
}
