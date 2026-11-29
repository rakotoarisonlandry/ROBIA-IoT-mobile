/** Id from the server catalog (e.g. 'orange-money'); new ones can appear without an app update. */
export type ServiceId = string;

export type Service = { id: ServiceId; name: string; description: string };
export type Shop = {
  id: string;
  name: string;
  address: string;
  agent: string;
  queuePrefix: string;
  isDemo: boolean;
  coordinates?: { latitude: number; longitude: number };
  city?: string;
  phone?: string;
  /** Services this shop offers; undefined means all of them (demo shops). */
  services?: readonly ServiceId[];
  /** false: no longer open to bookings (suspended), kept only to show past tickets. */
  bookable?: boolean;
};
export type Customer = { name: string; cin: string; phone: string };
export type Ticket = {
  id: string;
  reference: string;
  shopId: string;
  serviceIds: ServiceId[];
  appointmentAt: string;
  customerName: string;
  status?: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  serviceResult?: 'treated' | 'not_treated' | null;
  serviceMessage?: string | null;
};
export type TicketDraft = Omit<Ticket, 'id'>;

/** True when the shop offers every one of these services. */
export const shopOffers = (shop: Pick<Shop, 'services'>, serviceIds: readonly ServiceId[]) =>
  !shop.services || serviceIds.every(id => shop.services!.includes(id));

export type BookingErrorCode = 'invalid-customer' | 'invalid-phone' | 'invalid-services'
  | 'invalid-shop' | 'invalid-date' | 'invalid-time' | 'past-appointment' | 'ticket-not-found';
export class BookingError extends Error {
  constructor(public readonly code: BookingErrorCode) {
    super(code);
    this.name = 'BookingError';
  }
}
