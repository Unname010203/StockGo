import bcrypt from "bcrypt";
import type { Request, Response, NextFunction } from "express";
import { registerSchema } from "../schemas/auth.schema";
import { prisma } from "../lib/prisma";

export async function register(req: Request, res: Response, next: NextFunction) {
	const result = registerSchema.safeParse(req.body);

	if (!result.success) {
		return next(result.error);
	}

	const { name, email, password } = result.data;

	// Check whether the user already exists
	if (
		!!(await prisma.user.findUnique({
			where: { email },
			select: { id: true },
		}))
	) {
		return res.status(409).json({ message: "Email đã được sử dụng" });
		// return next(new Error("User đã tồn tại"));
	}

	const passwordHash = await bcrypt.hash(password, 10);

	const newUser = await prisma.user.create({
		data: {
			name,
			email,
			passwordHash,
		},
		select: {
			id: true,
			name: true,
			email: true,
			createdAt: true,
		},
	});

	return res.status(201).json({
		message: "Đăng ký thành công!",
		user: newUser,
	});
}
