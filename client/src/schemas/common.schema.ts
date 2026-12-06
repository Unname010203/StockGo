import { z } from "zod";

export const ApiErrorSchema = z.object({
    message: z.string(),
    errors: z.record(z.string(), z.array(z.string())).optional(), // Errors for each data field
});

export type ApiErrorType = z.infer<typeof ApiErrorSchema>;
