let last: string | null = null;

export const lastCall = () => last;

export function markCall(): void {
  last = new Date().toISOString();
}
