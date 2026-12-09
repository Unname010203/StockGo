import { z } from "zod";

export const UserSchema = z.object({
    id: z.number(),
    name: z.string(),
    email: z.email(),
    createAt: z.string().optional(),
});

export const LoginResponseSchema = z.object({
    message: z.string(),
    user: UserSchema,
    accessToken: z.string(),
});

export const LoginSchema = z.object({
    email: z.email("Email không hợp lệ"),
    password: z
        .string()
        .min(8, "Mật khẩu phải dài ít nhất 8 kí tự")
        .max(128, "Mật khẩu quá dài"),
});

export const RegisterSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Tên phải có ít nhất 2 kí tự")
        .max(100, "Tên dài quá 100 kí tự"),
    email: z.email("Email không hợp lệ"),
    password: z
        .string()
        .min(8, "Mật khẩu phải dài ít nhất 8 kí tự")
        .max(128, "Mật khẩu quá dài"),
    termAndPolicy: z.literal(true, {
        message: "Bạn phải đồng ý với điều khoản sử dụng",
    }),
});

export const RegisterResponseSchema = z.object({
    message: z.string(),
    user: UserSchema,
});

export const RefreshResponseSchema = z.object({
    accessToken: z.string(),
});
