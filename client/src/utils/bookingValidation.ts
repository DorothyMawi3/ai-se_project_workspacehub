export interface BookingFormState {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
}

export type BookingFormErrors = Partial<Record<keyof BookingFormState, string>>;

export const validateBookingFormState = (
  formState: BookingFormState,
): BookingFormErrors => {
  const errors: BookingFormErrors = {};

  const title = formState.title.trim();

  if (!title) {
    errors.title = "Booking title is required.";
  } else if (title.length < 2) {
    errors.title = "Booking title must be at least 2 characters.";
  }

  const startTime = new Date(formState.startsAt).getTime();
  const endTime = new Date(formState.endsAt).getTime();

  if (!formState.startsAt.trim()) {
    errors.startsAt = "Start time is required.";
  } else if (!Number.isFinite(startTime)) {
    errors.startsAt = "Enter a valid start time.";
  }

  if (!formState.endsAt.trim()) {
    errors.endsAt = "End time is required.";
  } else if (!Number.isFinite(endTime)) {
    errors.endsAt = "Enter a valid end time.";
  }

  if (!errors.startsAt && !errors.endsAt && endTime <= startTime) {
    errors.endsAt = "End time must be after the start time.";
  }

  return errors;
};
