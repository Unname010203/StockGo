import type { ErrorRequestHandler, Request, Response, NextFunction } from "express";

export async function errorMiddleware(err: ErrorRequestHandler, req: Request, res: Response, next: NextFunction) {
	// Todo: Handle error logic
	// 1. Input Validation errors from zod
	// 2. Known query errors from Prisma
	// 2.1. P2002 error (cause by race condition)
	// 2.2. P2025 error
	// 3. Unknown error

	// Todo: Create custom Error class, include message and errorCode
	next();
}
