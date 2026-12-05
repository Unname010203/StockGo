import { z } from "zod";

export const registerSchema = z.object({
	name: z.string().trim().min(2, "Tên phải có ít nhất 2 kí tự").max(100, "Tên dài quá 100 kí tự"),
	email: z.email("Email không hợp lệ"),
	password: z.string().min(8, "Mật khẩu phải dài ít nhất 8 kí tự").max(128, "Mật khẩu quá dài"),
});

export type registerInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
	email: z.email("Email không hợp lệ"),
	password: z.string().min(8, "Mật khẩu phải dài ít nhất 8 kí tự").max(128, "Mật khẩu quá dài"),
});

export type loginInput = z.infer<typeof loginSchema>;
