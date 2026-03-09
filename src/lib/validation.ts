import { z } from "zod";

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(1).max(50),
});

export const createTripSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const updateTripSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(500).optional().nullable(),
    status: z.enum(["planning", "confirmed", "archived"]).optional(),
    selected_date_option_id: z.string().uuid().optional().nullable(),
    selected_destination_option_id: z.string().uuid().optional().nullable(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const updateInviteSchema = z.object({
  is_active: z.boolean(),
});

const yyyyMmDdRegex = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string) {
  if (!yyyyMmDdRegex.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return parsed.toISOString().slice(0, 10) === value;
}

const dateStringSchema = z
  .string()
  .refine((value) => isValidIsoDate(value), "Date must be in YYYY-MM-DD format.");

export const createDateOptionSchema = z
  .object({
    start_date: dateStringSchema,
    end_date: dateStringSchema,
  })
  .refine((value) => value.end_date >= value.start_date, {
    message: "End date cannot be before start date.",
    path: ["end_date"],
  });

export const createDestinationOptionSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});
