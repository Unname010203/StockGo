import { Router } from "express";
import { login, logout, profile, refresh, register } from "../controllers/authController";
import { protect } from "../middleware/protectMiddleware";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.get("/profile", protect, profile);

export default authRouter;
