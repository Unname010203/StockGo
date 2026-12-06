import { z } from "zod";

export const RegisterSchema = z.object({
	name: z.string().trim().min(2, "Tên phải có ít nhất 2 kí tự").max(100, "Tên dài quá 100 kí tự"),
	email: z.email("Email không hợp lệ"),
	password: z.string().min(8, "Mật khẩu phải dài ít nhất 8 kí tự").max(128, "Mật khẩu quá dài"),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
	email: z.email("Email không hợp lệ"),
	password: z.string().min(8, "Mật khẩu phải dài ít nhất 8 kí tự").max(128, "Mật khẩu quá dài"),
});

export type LoginInput = z.infer<typeof LoginSchema>;
