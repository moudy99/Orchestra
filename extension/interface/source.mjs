// A known patchable UI source, independent of which T3 server runs the team.
export const fallbackSource = "0.1.17";

export function buildFromSource(host, explicitCheckout, prepare) {
  try {
    prepare(host);
    return host;
  } catch (error) {
    if (explicitCheckout || host === fallbackSource) throw error;
    console.warn("The T3 Code " + host + " frontend could not be built: " + String(error));
    console.warn("Trying the Orchestra button with frontend source " + fallbackSource + ".");
    prepare(fallbackSource);
    return fallbackSource;
  }
}
