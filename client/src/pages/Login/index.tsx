import { Eye, EyeOff, CircleExclamationPoint } from "lucide-react";
import { z } from "zod";
import { useActionState, useEffect, useState } from "react";
import clsx from "clsx";
import { NavLink, useNavigate } from "react-router";
import useAuthStore from "../../stores/useAuthStore";
import { LoginSchema } from "../../schemas/user.schema";

type LoginActionState =
    | { status: "idle" }
    | { status: "success" }
    | { status: "error"; message?: string };

async function loginAccountAction(
    _: unknown,
    formData: FormData
): Promise<LoginActionState> {
    const raw = {
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
    };

    const parsed = LoginSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            status: "error",
            message: z.prettifyError(parsed.error).replace(/\n\s*→ at .*/g, ""),
        };
    }

    try {
        const login = useAuthStore.getState().login;
        await login(parsed.data.email, parsed.data.password);

        return { status: "success" };
    } catch (e) {
        return {
            status: "error",
            message: e instanceof Error ? e.message : "Có lỗi xảy ra",
        };
    }
}

function Login() {
    const [isShowPassword, setIsShowPassword] = useState(false);
    const [dismissed, setDismissed] = useState<LoginActionState | null>(null);
    const navigate = useNavigate();
    const user = useAuthStore((s) => s.user);

    const [state, action, isPending] = useActionState<
        LoginActionState,
        FormData
    >(loginAccountAction, {
        status: "idle",
    });

    const handleChange = (e: React.ChangeEvent<HTMLFormElement>) => {
        const name = e.target.name;
        if ((name == "email" || name == "password") && dismissed !== state)
            setDismissed(state);
    };

    useEffect(() => {
        if (state.status == "success" || user != null) {
            navigate("/dashboard");
        }
    }, [state.status, navigate, user]);

    return (
        <div className="w-full p-15">
            <h3 className="text-ink text-4xl font-bold">Đăng nhập</h3>
            <p className="text-muted mt-2 text-lg">
                Chào mừng quay trở lại StockGo.
            </p>

            <form
                action={action}
                onChange={handleChange}
                className="text-ink flex flex-col gap-5 p-10"
            >
                <div className="flex flex-col gap-2">
                    <label htmlFor="email">Email</label>
                    <input
                        className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white px-5 py-3"
                        type="email"
                        placeholder="Nhập email..."
                        id="email"
                        name="email"
                        required
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="password">Mật khẩu</label>
                    <div className="relative flex">
                        <input
                            className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white py-3 pr-12 pl-5"
                            type={isShowPassword ? "text" : "password"}
                            placeholder="Nhập mật khẩu..."
                            id="password"
                            name="password"
                            required
                            minLength={8}
                        />
                        {!isShowPassword ? (
                            <Eye
                                className="absolute top-1/2 right-5 -translate-y-1/2 cursor-pointer select-none"
                                size={20}
                                onClick={() => setIsShowPassword(true)}
                            />
                        ) : (
                            <EyeOff
                                className="absolute top-1/2 right-5 -translate-y-1/2 cursor-pointer select-none"
                                size={20}
                                onClick={() => setIsShowPassword(false)}
                            />
                        )}
                    </div>
                </div>

                {state?.status == "error" && dismissed !== state && (
                    <div
                        role="alert"
                        className="text-error border-peach flex gap-3 rounded-xl border-2 bg-red-100 p-3"
                    >
                        <CircleExclamationPoint />
                        {state?.message || "Có lỗi xảy ra!"}
                    </div>
                )}

                <div className="flex justify-between">
                    <div className="flex items-center gap-2">
                        <input
                            className="border-1.5 border-muted h-5 w-5 cursor-pointer rounded-sm focus:ring-0 focus:outline-0"
                            type="checkbox"
                            id="terms_and_policy"
                            name="terms_and_policy"
                        />
                        <label className="" htmlFor="terms_and_policy">
                            Ghi nhớ đăng nhập
                        </label>
                    </div>
                    <NavLink
                        className="text-bluedeep font-bold"
                        to="forgot-password"
                    >
                        Quên mật khẩu?
                    </NavLink>
                </div>

                <button
                    className={clsx(
                        "text-cream w-full rounded-xl py-3 font-bold select-none",
                        isPending
                            ? "bg-blue cursor-not-allowed"
                            : "bg-bluedeep cursor-pointer"
                    )}
                    disabled={isPending}
                    type="submit"
                >
                    Đăng nhập
                </button>
            </form>

            <p className="before:bg-line after:bg-line text-muted flex items-center gap-3 before:h-0.5 before:flex-1 before:content-[''] after:h-0.5 after:flex-1 after:content-['']">
                hoặc
            </p>

            <p className="mt-5 text-center">
                Chưa có tài khoản?{" "}
                <NavLink to="/register" className="text-bluedeep font-bold">
                    Đăng ký
                </NavLink>
            </p>
        </div>
    );
}

export default Login;
