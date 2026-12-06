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

export const LoginSchema = z.object({
    email: z.email("Email không hợp lệ"),
    password: z.string().min(8, "Mật khẩu phải dài ít nhất 8 kí tự").max(128, "Mật khẩu quá dài"),
});

export type LoginInput = z.infer<typeof LoginSchema>;