import { z } from "zod";

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(1).max(50),
});
