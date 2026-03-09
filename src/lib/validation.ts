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
