import { Eye, EyeOff } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import clsx from "clsx";
import { NavLink, useNavigate } from "react-router";
import useAuthStore from "../../stores/useAuthStore";

type LoginActionState =
    | { status: "idle" }
    | { status: "success"; message: string }
    | { status: "error"; message: string };

async function loginAccountAction(
    _: unknown,
    formData: FormData
): Promise<LoginActionState> {
    const email = formData.get("email")?.toString()!;
    const password = formData.get("password")?.toString()!;

    try {
        const login = useAuthStore.getState().login;
        await login(email, password);

        return { status: "success", message: "Đăng nhập thành công" };
    } catch (e) {
        return { status: "error", message: "Có lỗi xảy ra!" };
    }
}

function Login() {
    const [isShowPassword, setIsShowPassword] = useState(false);
    const navigate = useNavigate();
    const user = useAuthStore((s) => s.user);

    const [state, action, isPending] = useActionState(loginAccountAction, {
        status: "idle",
    });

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

            <form action={action} className="text-ink flex flex-col gap-5 p-10">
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
                            placeholder="Tối thiểu 8 kí tự"
                            id="password"
                            name="password"
                            required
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
