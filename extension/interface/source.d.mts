export const fallbackSource: string;
export function buildFromSource(
  host: string,
  explicitCheckout: boolean,
  prepare: (version: string) => void,
): string;
