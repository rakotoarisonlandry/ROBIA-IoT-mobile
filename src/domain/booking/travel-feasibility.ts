/** Margin to find the counter and queue, on top of the trip itself. */
export const ARRIVAL_BUFFER_SECONDS = 10 * 60;
export const TRAVEL_ESTIMATE_MAX_AGE_MS = 15 * 60 * 1000;

export type TravelRange = { lowSeconds: number; highSeconds: number };
export type TravelAssessment = TravelRange & { isTight: boolean; latestDeparture: Date; earliestArrival: Date; arrivalFrom: Date; arrivalTo: Date };

const FIVE_MINUTES = 5 * 60;

/**
 * Routing engines give a free-flow driving time. In Madagascar towns real
 * trips take longer, and much longer at rush hour (local time, UTC+3).
 * ponytail: fixed factors from local experience; replace with live traffic data if a provider covers Madagascar.
 */
export function trafficFactor(departure: Date): number {
  const local = new Date(departure.getTime() + 3 * 3600 * 1000);
  const hour = local.getUTCHours() + local.getUTCMinutes() / 60;
  const rush = (hour >= 6.5 && hour < 9) || (hour >= 16 && hour < 19);
  return rush ? 2.2 : 1.5;
}

/** Realistic trip window, rounded to 5 minutes: e.g. 10 to 15 min. */
export function travelRange(freeFlowSeconds: number, departure: Date): TravelRange {
  if (!Number.isFinite(freeFlowSeconds) || freeFlowSeconds < 0) throw new Error('Invalid travel time');
  const lowSeconds = Math.max(FIVE_MINUTES, Math.round(freeFlowSeconds / FIVE_MINUTES) * FIVE_MINUTES);
  const highSeconds = Math.max(lowSeconds + FIVE_MINUTES, Math.ceil((freeFlowSeconds * trafficFactor(departure)) / FIVE_MINUTES) * FIVE_MINUTES);
  return { lowSeconds, highSeconds };
}

/** "45 min", "1 h", "1 h 05". */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${String(rest).padStart(2, '0')}` : `${minutes / 60} h`;
}

/** "10 à 15 min", "45 min à 1 h 10", "2 h à 2 h 40". */
export function formatTravelRange({ lowSeconds, highSeconds }: TravelRange): string {
  const low = formatDuration(lowSeconds); const high = formatDuration(highSeconds);
  return low.endsWith(' min') && high.endsWith(' min') ? `${low.slice(0, -4)} à ${high}` : `${low} à ${high}`;
}

/** Tight when the slow end of the window, plus the margin, misses the appointment. */
export function assessTravel(appointment: Date, now: Date, travelSeconds: number): TravelAssessment {
  if (!Number.isFinite(appointment.getTime()) || !Number.isFinite(now.getTime()) || !Number.isFinite(travelSeconds) || travelSeconds < 0) {
    throw new Error('Invalid travel assessment');
  }
  const range = travelRange(travelSeconds, now);
  const requiredMs = (range.highSeconds + ARRIVAL_BUFFER_SECONDS) * 1000;
  return {
    ...range,
    isTight: now.getTime() + requiredMs > appointment.getTime(),
    latestDeparture: new Date(appointment.getTime() - requiredMs),
    earliestArrival: new Date(now.getTime() + requiredMs),
    arrivalFrom: new Date(now.getTime() + range.lowSeconds * 1000),
    arrivalTo: new Date(now.getTime() + range.highSeconds * 1000),
  };
}
