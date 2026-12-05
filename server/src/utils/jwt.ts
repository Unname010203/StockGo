import jwt, { JwtPayload } from "jsonwebtoken";
import { randomUUID } from "node:crypto";

export interface SignTokenPayload {
	id: number;
}

export const signAccessToken = ({ id }: SignTokenPayload): string =>
	jwt.sign({ id }, process.env.ACCESS_SECRET!, {
		expiresIn: "30m",
	});

export const signRefreshToken = ({ id }: SignTokenPayload): { token: string; exp: Date } => {
	const token = jwt.sign({ id }, process.env.REFRESH_SECRET!, {
		expiresIn: "15d",
		jwtid: randomUUID(),
	});
	const { exp } = jwt.decode(token) as { exp: number };

	return { token, exp: new Date(exp * 1000) };
};

export const verifyAccessToken = (token: string): SignTokenPayload & JwtPayload =>
	jwt.verify(token, process.env.ACCESS_SECRET!) as SignTokenPayload & JwtPayload;

export const verifyRefreshToken = (token: string): SignTokenPayload & JwtPayload =>
	jwt.verify(token, process.env.REFRESH_SECRET!) as SignTokenPayload & JwtPayload;
