import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "../components/PageHeader";
import { StatusPanel } from "../components/StatusPanel";
import { useAuth } from "../hooks/useAuth";
import { bookingService } from "../services/bookingService";
import type { Booking } from "../types/models";
import { formatDateTimeInput } from "../utils/date";
import { canDeleteResources, canEditBooking } from "../utils/permissions";
import {
  validateBookingFormState,
  type BookingFormState,
} from "../utils/bookingValidation";

type TouchedFields = Partial<Record<keyof BookingFormState, boolean>>;

const emptyFormState: BookingFormState = {
  title: "",
  description: "",
  startsAt: "",
  endsAt: "",
};

const allFieldsTouched: TouchedFields = {
  title: true,
  description: true,
  startsAt: true,
  endsAt: true,
};

const buildBookingFormState = (booking: Booking): BookingFormState => ({
  title: booking.title,
  description: booking.description,
  startsAt: formatDateTimeInput(booking.startsAt),
  endsAt: formatDateTimeInput(booking.endsAt),
});

const sortBookings = (bookings: Booking[]) =>
  [...bookings].sort((left, right) =>
    left.startsAt.localeCompare(right.startsAt),
  );

interface BookingFieldsProps {
  formState: BookingFormState;
  touched: TouchedFields;
  disabled?: boolean;
  onChange: (field: keyof BookingFormState, value: string) => void;
  onTouch: (field: keyof BookingFormState) => void;
}

const BookingFields = ({
  formState,
  touched,
  disabled = false,
  onChange,
  onTouch,
}: BookingFieldsProps) => {
  const errors = validateBookingFormState(formState);

  const inputClass =
    "w-full rounded-2xl border border-slate-200 px-4 py-3 transition hover:border-slate-300 disabled:bg-slate-100";

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-ink">
          Booking title
          <input
            className={inputClass}
            disabled={disabled}
            onBlur={() => onTouch("title")}
            onChange={(event) => onChange("title", event.target.value)}
            placeholder="Booking title"
            value={formState.title}
            aria-invalid={Boolean(touched.title && errors.title)}
          />
        </label>

        {touched.title && errors.title ? (
          <p className="mt-1 text-sm text-danger">{errors.title}</p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-ink">
          Description
          <textarea
            className={`${inputClass} min-h-24`}
            disabled={disabled}
            onBlur={() => onTouch("description")}
            onChange={(event) => onChange("description", event.target.value)}
            placeholder="Booking description"
            value={formState.description}
          />
        </label>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-ink">
          Start time
          <input
            className={inputClass}
            disabled={disabled}
            onBlur={() => onTouch("startsAt")}
            onChange={(event) => onChange("startsAt", event.target.value)}
            type="datetime-local"
            value={formState.startsAt}
            aria-invalid={Boolean(touched.startsAt && errors.startsAt)}
          />
        </label>

        {touched.startsAt && errors.startsAt ? (
          <p className="mt-1 text-sm text-danger">{errors.startsAt}</p>
        ) : null}
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-ink">
          End time
          <input
            className={inputClass}
            disabled={disabled}
            onBlur={() => onTouch("endsAt")}
            onChange={(event) => onChange("endsAt", event.target.value)}
            type="datetime-local"
            value={formState.endsAt}
            aria-invalid={Boolean(touched.endsAt && errors.endsAt)}
          />
        </label>

        {touched.endsAt && errors.endsAt ? (
          <p className="mt-1 text-sm text-danger">{errors.endsAt}</p>
        ) : null}
      </div>
    </div>
  );
};

export const BookingsPage = () => {
  const { isFeatureEnabled, user } = useAuth();
  const schedulingEnabled = isFeatureEnabled("scheduling");

  const [bookings, setBookings] = useState<Booking[]>([]);

  const [bookingEdits, setBookingEdits] = useState<
    Record<string, BookingFormState>
  >({});

  const [createState, setCreateState] =
    useState<BookingFormState>(emptyFormState);

  const [createTouched, setCreateTouched] = useState<TouchedFields>({});

  const [bookingTouched, setBookingTouched] = useState<
    Record<string, TouchedFields>
  >({});

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [busyBookings, setBusyBookings] = useState<Record<string, boolean>>({});

  const [loadError, setLoadError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const [bookingErrors, setBookingErrors] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    const loadBookings = async () => {
      if (!schedulingEnabled) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError(null);

      try {
        const nextBookings = await bookingService.list();

        setBookings(nextBookings);

        setBookingEdits(
          Object.fromEntries(
            nextBookings.map((booking) => [
              booking._id,
              buildBookingFormState(booking),
            ]),
          ),
        );

        setBookingTouched({});
        setBookingErrors({});
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : "Unable to load bookings",
        );
      } finally {
        setLoading(false);
      }
    };

    void loadBookings();
  }, [schedulingEnabled]);

  const handleCreateChange = (field: keyof BookingFormState, value: string) => {
    setCreateState((current) => ({
      ...current,
      [field]: value,
    }));

    setCreateTouched((current) => ({
      ...current,
      [field]: true,
    }));

    setCreateError(null);
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(null);

    if (!user || !schedulingEnabled || creating) {
      return;
    }

    setCreateTouched(allFieldsTouched);

    const errors = validateBookingFormState(createState);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setCreating(true);

    try {
      const booking = await bookingService.create(createState);

      setBookings((current) => sortBookings([...current, booking]));

      setBookingEdits((current) => ({
        ...current,
        [booking._id]: buildBookingFormState(booking),
      }));

      setCreateState(emptyFormState);
      setCreateTouched({});
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Unable to create booking",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = (
    bookingId: string,
    field: keyof BookingFormState,
    value: string,
  ) => {
    const booking = bookings.find((item) => item._id === bookingId);

    if (!booking || !canEditBooking(user, booking) || busyBookings[bookingId]) {
      return;
    }

    setBookingEdits((current) => ({
      ...current,
      [bookingId]: {
        ...current[bookingId],
        [field]: value,
      },
    }));

    setBookingTouched((current) => ({
      ...current,
      [bookingId]: {
        ...current[bookingId],
        [field]: true,
      },
    }));

    setBookingErrors((current) => ({
      ...current,
      [bookingId]: "",
    }));
  };

  const handleSave = async (bookingId: string) => {
    setBookingErrors((current) => ({
      ...current,
      [bookingId]: "",
    }));

    const booking = bookings.find((item) => item._id === bookingId);

    if (
      !schedulingEnabled ||
      !booking ||
      !canEditBooking(user, booking) ||
      busyBookings[bookingId]
    ) {
      return;
    }

    const editFormState = bookingEdits[bookingId];

    if (!editFormState) {
      return;
    }

    setBookingTouched((current) => ({
      ...current,
      [bookingId]: allFieldsTouched,
    }));

    const errors = validateBookingFormState(editFormState);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setBusyBookings((current) => ({
      ...current,
      [bookingId]: true,
    }));

    try {
      const updatedBooking = await bookingService.update(
        bookingId,
        editFormState,
      );

      setBookings((current) =>
        sortBookings(
          current.map((item) =>
            item._id === bookingId ? updatedBooking : item,
          ),
        ),
      );

      setBookingEdits((current) => ({
        ...current,
        [bookingId]: buildBookingFormState(updatedBooking),
      }));

      setBookingTouched((current) => ({
        ...current,
        [bookingId]: {},
      }));
    } catch (error) {
      setBookingErrors((current) => ({
        ...current,
        [bookingId]:
          error instanceof Error ? error.message : "Unable to update booking",
      }));
    } finally {
      setBusyBookings((current) => ({
        ...current,
        [bookingId]: false,
      }));
    }
  };

  const handleDelete = async (bookingId: string) => {
    setBookingErrors((current) => ({
      ...current,
      [bookingId]: "",
    }));

    if (
      !schedulingEnabled ||
      !canDeleteResources(user) ||
      busyBookings[bookingId]
    ) {
      return;
    }

    setBusyBookings((current) => ({
      ...current,
      [bookingId]: true,
    }));

    try {
      await bookingService.delete(bookingId);

      setBookings((current) =>
        current.filter((booking) => booking._id !== bookingId),
      );

      setBookingEdits((current) => {
        const next = { ...current };
        delete next[bookingId];
        return next;
      });

      setBookingTouched((current) => {
        const next = { ...current };
        delete next[bookingId];
        return next;
      });

      setBookingErrors((current) => {
        const next = { ...current };
        delete next[bookingId];
        return next;
      });
    } catch (error) {
      setBookingErrors((current) => ({
        ...current,
        [bookingId]:
          error instanceof Error ? error.message : "Unable to delete booking",
      }));
    } finally {
      setBusyBookings((current) => {
        const next = { ...current };
        delete next[bookingId];
        return next;
      });
    }
  };

  if (!schedulingEnabled) {
    return (
      <StatusPanel
        title="Scheduling unavailable"
        message="Scheduling is disabled for this organization."
      />
    );
  }

  if (loading) {
    return (
      <StatusPanel
        title="Loading bookings"
        message="Fetching scheduling data."
      />
    );
  }

  if (loadError) {
    return <StatusPanel title="Unable to load bookings" message={loadError} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        description="Manage organization scheduling and booking windows."
        title="Bookings"
      />

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form
          className="rounded-3xl bg-white p-6 shadow-sm"
          onSubmit={handleCreate}
          noValidate
        >
          <h2 className="text-xl font-semibold text-ink">Create booking</h2>

          <div className="mt-4 space-y-4">
            <BookingFields
              formState={createState}
              touched={createTouched}
              disabled={creating}
              onChange={handleCreateChange}
              onTouch={(field) =>
                setCreateTouched((current) => ({
                  ...current,
                  [field]: true,
                }))
              }
            />

            {createError ? (
              <p className="text-sm text-danger">{createError}</p>
            ) : null}

            <button
              className="rounded-[12px] bg-ink px-4 py-3 font-medium text-white transition hover:opacity-80 active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={creating || !user}
              type="submit"
            >
              {creating ? "Creating..." : "Create booking"}
            </button>
          </div>
        </form>

        {bookings.length ? (
          <ul className="space-y-4">
            {bookings.map((booking) => {
              const canEdit = canEditBooking(user, booking);
              const busy = Boolean(busyBookings[booking._id]);

              const formState =
                bookingEdits[booking._id] ?? buildBookingFormState(booking);

              return (
                <li key={booking._id}>
                  <article className="rounded-3xl bg-white p-6 shadow-sm">
                    <BookingFields
                      formState={formState}
                      touched={bookingTouched[booking._id] ?? {}}
                      disabled={!canEdit || busy}
                      onChange={(field, value) =>
                        handleEdit(booking._id, field, value)
                      }
                      onTouch={(field) =>
                        setBookingTouched((current) => ({
                          ...current,
                          [booking._id]: {
                            ...current[booking._id],
                            [field]: true,
                          },
                        }))
                      }
                    />

                    {!canEdit ? (
                      <p className="mt-3 text-sm text-slate-500">
                        You have read-only access to this booking.
                      </p>
                    ) : null}

                    {bookingErrors[booking._id] ? (
                      <p className="mt-4 text-sm text-danger">
                        {bookingErrors[booking._id]}
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        className="rounded-[10px] bg-ink px-4 py-2 text-sm font-medium text-white transition hover:opacity-80 active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={!canEdit || busy}
                        onClick={() => void handleSave(booking._id)}
                        type="button"
                      >
                        Save
                      </button>

                      {canDeleteResources(user) ? (
                        <button
                          className="rounded-[10px] px-5 py-2.5 text-sm font-normal text-danger transition hover:bg-rose-50 active:opacity-70 disabled:opacity-50"
                          disabled={busy}
                          onClick={() => void handleDelete(booking._id)}
                          type="button"
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        ) : (
          <StatusPanel
            title="No bookings"
            message="Add the first scheduling entry for this organization."
          />
        )}
      </section>
    </div>
  );
};
