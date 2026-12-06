import { z } from "zod";

export const UserSchema = z.object({
    id: z.number(),
    name: z.string(),
    email: z.email(),
});

export const LoginResponseSchema = z.object({
    message: z.string(),
    user: UserSchema,
    accessToken: z.string(),
});
