// The health score bands: the dial on the analysis page, the PDF report and the support article
// "How Webqa calculates the health score" all read these, so they always agree.
// Four equal bands, as in version 1. `from` is the lowest score of the band.
export type HealthBand = { label: string; name: string; from: number; to: number; color: string };

export const HEALTH_BANDS: readonly HealthBand[] = [
  { label: 'POOR', name: 'Poor', from: 0, to: 25, color: '#b23434' },
  { label: 'AVG', name: 'Average', from: 25, to: 50, color: '#cc6233' },
  { label: 'GOOD', name: 'Good', from: 50, to: 75, color: '#e9963e' },
  { label: 'BEST', name: 'Best', from: 75, to: 100, color: '#57b279' },
];

/** The band a score (0 to 100) falls in. */
export const healthBand = (score: number): HealthBand => [...HEALTH_BANDS].reverse().find((b) => score >= b.from) ?? HEALTH_BANDS[0];
