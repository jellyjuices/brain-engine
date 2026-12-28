const LINK_PATH = "/pair";
const GROUP = 4;
export const CODE_LETTERS = 8;
const FULL_CODE = CODE_LETTERS + 1;

export function asCode(typed: string): string {
  const letters = typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LETTERS);
  return letters.length > GROUP ? `${letters.slice(0, GROUP)} ${letters.slice(GROUP)}` : letters;
}

export function isFullCode(code: string): boolean {
  return code.length === FULL_CODE;
}

export function codeFromAddress(address: string): string | null {
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.origin !== location.origin || url.pathname !== LINK_PATH) return null;
  const code = asCode(url.hash);
  return isFullCode(code) ? code : null;
}

export function takeLinkCode(): string | null {
  if (location.pathname !== LINK_PATH) return null;
  const code = codeFromAddress(location.href);
  history.replaceState(null, "", "/");
  return code;
}
