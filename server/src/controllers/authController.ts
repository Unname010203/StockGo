import bcrypt from "bcrypt";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import { createHash } from "node:crypto";
import { prisma } from "../lib/prisma";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { LoginSchema, RegisterSchema } from "../schemas/auth.schema";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import jwt from "jsonwebtoken";

const { TokenExpiredError, NotBeforeError, JsonWebTokenError } = jwt;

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

class RefreshTokenReuseError extends Error {}

export async function refresh(req: Request, res: Response, next: NextFunction) {
	const requestToken = req.cookies?.refreshToken;

	if (!requestToken) {
		return res.status(401).json({ message: "Không tìm thấy Refresh token" });
	}

	let userId: number | undefined;
	try {
		// Verify refresh token
		const decoded = verifyRefreshToken(requestToken);
		userId = decoded.id;

		const stored = await prisma.refreshToken.findUnique({
			where: { tokenHash: hashToken(requestToken) },
		});

		if (!stored || stored.userId !== userId) {
			res.clearCookie("refreshToken", refreshCookieOptions);
			return res.status(401).json({ message: "Refresh token không được lưu trong database" });
		}

		// If refresh has been replaced
		if (stored.replacedById) {
			throw new RefreshTokenReuseError();
		}

		// Verify user
		const user = await prisma.user.findUnique({
			where: { id: userId },
		});

		if (!user) {
			res.clearCookie("refreshToken", refreshCookieOptions);
			return res.status(401).json({ message: "Người dùng không tồn tại" });
		}

		// Rotate new refresh token
		const newAccessToken = signAccessToken({ id: user.id });
		const { token: newRefreshToken, exp } = signRefreshToken({ id: user.id });

		await prisma.$transaction(async (tx) => {
			const created = await tx.refreshToken.create({
				data: {
					userId: user.id,
					tokenHash: hashToken(newRefreshToken), // Store the hash of the refresh token to prevent it from being stolen.
					expiresAt: exp,
				},
			});

			const claimed = await tx.refreshToken.updateMany({
				where: { id: stored.id, replacedById: null },
				data: {
					replacedById: created.id,
				},
			});

			if (claimed.count !== 1) {
				// If a faster request has modified this record
				throw new RefreshTokenReuseError(); // Throw to rollback the transaction
			}
		});

		res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

		return res.status(200).json({
			accessToken: newAccessToken,
		});
	} catch (e) {
		res.clearCookie("refreshToken", refreshCookieOptions);

		if (e instanceof RefreshTokenReuseError) {
			if (userId !== undefined) {
				try {
					await prisma.refreshToken.deleteMany({
						where: { userId },
					});
				} catch (e) {
					console.error("Không thu hồi được refresh token từ User", userId, e);
				}
			}
			return res.status(401).json({ message: "Refresh token đã được sử dụng, vui lòng đăng nhập lại" });
		}

		if (e instanceof TokenExpiredError) {
			return res.status(401).json({ message: "Refresh token đã hết hạn, vui lòng đăng nhập lại" });
		}

		if (e instanceof NotBeforeError) {
			return res.status(401).json({ message: "Refresh token chưa có hiệu lực" });
		}

		if (e instanceof JsonWebTokenError) {
			return res.status(401).json({ message: "Refresh token không hợp lệ" });
		}

		console.error(e);
		return res.status(500).send({ message: "Lỗi server không xác định" });
	}
}

export async function logout(req: Request, res: Response, next: NextFunction) {
	res.clearCookie("refreshToken", refreshCookieOptions);

	try {
		const requestCookie = req.cookies?.refreshToken;
		if (requestCookie) {
			await prisma.refreshToken.deleteMany({
				where: { tokenHash: hashToken(requestCookie) },
			});
		}

		return res.status(204).send();
	} catch (e) {
		console.error(e);
		return res.status(500).send({ message: "Lỗi server không xác định" });
	}
}

export async function profile(req: Request, res: Response, next: NextFunction) {
	if (!req.userId) {
		return res.status(401).json({
			message: "Không tìm thấy người dùng",
		});
	}

	try {
		const user = await prisma.user.findUnique({
			where: { id: req.userId },
			select: { id: true, name: true, email: true },
		});

		if (!user) {
			return res.status(401).json({
				message: "Không tìm thấy người dùng",
			});
		}

		return res.status(200).json({
			user,
		});
	} catch (e) {
		console.error(e);
		return res.status(500).json({ message: "Lỗi server không xác định" });
	}
}
