/** True when the router says every provider is out of quota, as opposed to a plain failure. */
export const isLimited = (status: number | undefined, detail: string) =>
  status === 429 || /quota|rate.?limit|exhaust|limit reached/i.test(detail);
