const REGEX_SIGN = /[.*+?^${}()|[\]\\]/g;

export const escapeRegex = (text: string): string => text.replace(REGEX_SIGN, "\\$&");
