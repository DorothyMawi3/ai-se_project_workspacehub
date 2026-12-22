import { describe, expect, it } from "vitest";
import {
  validateBookingFormState,
  type BookingFormState,
} from "./bookingValidation";

const validForm: BookingFormState = {
  title: "Team meeting",
  description: "",
  startsAt: "2026-12-22T10:00",
  endsAt: "2026-12-22T11:00",
};

describe("validateBookingFormState", () => {
  it("accepts a valid booking", () => {
    expect(validateBookingFormState(validForm)).toEqual({});
  });

  it("rejects an empty title", () => {
    expect(
      validateBookingFormState({ ...validForm, title: "" }).title,
    ).toBeDefined();
  });

  it("rejects a whitespace-only title", () => {
    expect(
      validateBookingFormState({ ...validForm, title: "   " }).title,
    ).toBeDefined();
  });

  it("rejects a title shorter than two characters", () => {
    expect(
      validateBookingFormState({ ...validForm, title: " A " }).title,
    ).toBeDefined();
  });

  it("accepts a two-character title", () => {
    expect(validateBookingFormState({ ...validForm, title: "AB" })).toEqual({});
  });

  it.each(["startsAt", "endsAt"] as const)("rejects missing %s", (field) => {
    expect(
      validateBookingFormState({ ...validForm, [field]: "" })[field],
    ).toBeDefined();
  });

  it.each(["startsAt", "endsAt"] as const)("rejects invalid %s", (field) => {
    expect(
      validateBookingFormState({
        ...validForm,
        [field]: "invalid-date",
      })[field],
    ).toBeDefined();
  });

  it("rejects equal start and end times", () => {
    expect(
      validateBookingFormState({
        ...validForm,
        endsAt: validForm.startsAt,
      }).endsAt,
    ).toBeDefined();
  });

  it("rejects an end time before the start time", () => {
    expect(
      validateBookingFormState({
        ...validForm,
        endsAt: "2026-12-22T09:00",
      }).endsAt,
    ).toBeDefined();
  });

  it("returns multiple field errors together", () => {
    const errors = validateBookingFormState({
      title: "",
      description: "",
      startsAt: "",
      endsAt: "",
    });

    expect(Object.keys(errors).sort()).toEqual(["endsAt", "startsAt", "title"]);
  });
});
