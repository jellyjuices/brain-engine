export function captureText(body: string): string {
  return body.trim().replace(/\s*\n\s*/g, " ");
}
