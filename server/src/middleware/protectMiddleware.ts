import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { JsonWebTokenError } from "jsonwebtoken";

interface ProtectRequest extends Request {
	userid: number;
}

export async function protect(req: ProtectRequest, res: Response, next: NextFunction) {
	const authHeader = req.headers.authorization;

	// Check whether the token has an invalid format
	if (!authHeader && !authHeader?.startsWith("Bearer ")) {
		return res.status(401).json({
			message: "Không tìm thấy Access Token hoặc Token sai định dạng",
		});
	}

	const token = authHeader.split(" ")[1];

	if (!token) {
		return res.status(401).json({
			message: "Access Token rỗng",
		});
	}

	// Verify Access Token
	try {
		const decoded = verifyAccessToken(token);
		req.userid = decoded.id;
		next();
	} catch (e) {
		if (e instanceof JsonWebTokenError && e.name == "TokenExpiredError") {
			return res.status(401).json({
				message: "Access Token đã hết hạn",
				code: "TOKEN_EXPIRED",
			});
		}

		return res.status(401).json({
			message: "Access Token không hợp lệ",
			code: "TOKEN_INVALID",
		});
	}
}
