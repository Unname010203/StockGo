import bcrypt from "bcrypt";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import { createHash } from "node:crypto";
import { prisma } from "../lib/prisma";
import { signAccessToken, signRefreshToken } from "../utils/jwt";
import { LoginSchema, RegisterSchema } from "../schemas/auth.schema";

export async function register(req: Request, res: Response, next: NextFunction) {
	const result = RegisterSchema.safeParse(req.body);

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

const DUMMY_HASH = bcrypt.hashSync("DummyPassword", 10); // Prevent hackers from checking whether an account has been registered
const refreshCookieOptions: CookieOptions = {
	httpOnly: true,
	secure: true,
	sameSite: "strict",
	maxAge: 15 * 24 * 60 * 60 * 1000, // Miliseconds
	path: "/auth",
};

const hashToken = (token: string) => createHash("SHA-256").update(token).digest("hex");

export async function login(req: Request, res: Response, next: NextFunction) {
	const result = LoginSchema.safeParse(req.body);
	if (!result.success) {
		return res.status(400).json({
			message: "Email hoặc mật khẩu không hợp lệ!",
		});
	}

	const { email, password } = result.data;

	const user = await prisma.user.findUnique({
		where: { email },
		select: { id: true, passwordHash: true, name: true, email: true },
	});

	const isValid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

	// Check login conditions
	if (!user || !isValid) {
		return res.status(401).json({ message: "Email hoặc mật khẩu không đúng" });
	}

	const { token: refreshToken, exp } = signRefreshToken({ id: user.id });

	await prisma.refreshToken.create({
		data: {
			userId: user.id,
			tokenHash: hashToken(refreshToken), // Store the hash of the refresh token to prevent it from being stolen.
			expiresAt: exp,
		},
	});

	res.cookie("refreshToken", refreshToken, refreshCookieOptions);

	return res.status(200).json({
		message: "Đăng nhập thành công",
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
		},
		accessToken: signAccessToken({ id: user.id }),
	});
}
