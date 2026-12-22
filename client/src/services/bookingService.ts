import { api, unwrapResponse } from "./api";
import type { Booking } from "../types/models";

type BookingPayload = Pick<
  Booking,
  "title" | "description" | "startsAt" | "endsAt"
>;

const toUtcPayload = <T extends Partial<BookingPayload>>(payload: T): T => ({
  ...payload,
  ...(payload.startsAt !== undefined
    ? { startsAt: new Date(payload.startsAt).toISOString() }
    : {}),
  ...(payload.endsAt !== undefined
    ? { endsAt: new Date(payload.endsAt).toISOString() }
    : {}),
});

export const bookingService = {
  list: () => unwrapResponse<Booking[]>(api.get("/bookings")),

  getById: (id: string) => unwrapResponse<Booking>(api.get(`/bookings/${id}`)),

  create: (payload: BookingPayload) =>
    unwrapResponse<Booking>(api.post("/bookings", toUtcPayload(payload))),

  update: (id: string, payload: Partial<BookingPayload>) =>
    unwrapResponse<Booking>(
      api.patch(`/bookings/${id}`, toUtcPayload(payload)),
    ),

  delete: (id: string) =>
    unwrapResponse<{ deleted: boolean }>(api.delete(`/bookings/${id}`)),
};
