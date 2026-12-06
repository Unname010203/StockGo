import { CircleExclamationPoint, Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { Link, NavLink } from "react-router";
import clsx from "clsx";
import useAuthStore from "../../stores/useAuthStore";
import { RegisterSchema } from "../../schemas/user.schema";

type RegisterActionState =
    | { status: "idle" }
    | { status: "success" }
    | { status: "error"; message?: string };

async function createAccountAction(
    _: unknown,
    formData: FormData
): Promise<RegisterActionState> {
    const raw = {
        name: String(formData.get("username") ?? ""),
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
        termAndPolicy: Boolean(formData.get("terms_and_policy")),
    };

    const parsed = RegisterSchema.safeParse(raw);
    if (!parsed.success) {
        return {
            status: "error",
            message: parsed.error.issues
                .map((issue) => `${issue.message}`)
                .join("\n"),
        };
    }

    try {
        const register = useAuthStore.getState().register;
        await register(
            parsed.data.name,
            parsed.data.email,
            parsed.data.password
        );

        return { status: "success" };
    } catch (e) {
        return {
            status: "error",
            message: e instanceof Error ? e.message : "Có lỗi xảy ra",
        };
    }
}

function Register() {
    const [isShowPassword, setIsShowPassword] = useState(false);
    const [dismissed, setDismissed] = useState<RegisterActionState | null>(
        null
    );

    const [state, action, isPending] = useActionState<
        RegisterActionState,
        FormData
    >(createAccountAction, {
        status: "idle",
    });

    const handleChange = (e: React.ChangeEvent<HTMLFormElement>) => {
        const name = e.target.name;
        if (
            (name == "username" || name == "email" || name == "password") &&
            dismissed !== state
        )
            setDismissed(state);
    };

    return (
        <div className="w-full p-13">
            <h3 className="text-ink text-4xl font-bold">Tạo tài khoản</h3>
            <p className="text-muted mt-2 text-lg">
                Điền thông tin để bắt đầu quản lý kho hàng.
            </p>

            {state.status == "success" && (
                <div
                    role="alert"
                    className="text-bluedeep border-bluedeep mt-3 flex gap-3 rounded-xl border-2 bg-blue-100 p-3"
                >
                    <CircleExclamationPoint />
                    <p>Đăng ký thành công</p>
                </div>
            )}

            <form
                action={action}
                onChange={handleChange}
                className="text-ink flex flex-col gap-5 p-10"
            >
                <div className="flex flex-col gap-2">
                    <label htmlFor="username">Username</label>
                    <input
                        className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white px-5 py-3"
                        type="text"
                        placeholder="Nhập Username..."
                        id="username"
                        name="username"
                        required
                    />
                </div>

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

                {state?.status == "error" && dismissed !== state && (
                    <div
                        role="alert"
                        className="text-error border-peach flex gap-3 rounded-xl border-2 bg-red-100 p-3"
                    >
                        <CircleExclamationPoint />
                        <p className="whitespace-pre-line">
                            {state?.message || "Có lỗi xảy ra!"}
                        </p>
                    </div>
                )}

                <div className="flex items-center gap-2">
                    <input
                        className="border-1.5 border-muted h-5 w-5 cursor-pointer rounded-sm focus:ring-0 focus:outline-0"
                        type="checkbox"
                        id="terms_and_policy"
                        name="terms_and_policy"
                        required
                    />
                    <label className="" htmlFor="terms_and_policy">
                        Tôi đồng ý với{" "}
                        <Link to="/terms" className="text-bluedeep font-bold">
                            Điều khoản sử dụng
                        </Link>{" "}
                        và{" "}
                        <Link to="/policy" className="text-bluedeep font-bold">
                            Chính sách bảo mật
                        </Link>
                        .
                    </label>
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
                    Tạo tài khoản
                </button>
            </form>

            <p className="before:bg-line after:bg-line text-muted flex items-center gap-3 before:h-0.5 before:flex-1 before:content-[''] after:h-0.5 after:flex-1 after:content-['']">
                hoặc
            </p>

            <p className="mt-5 text-center">
                Đã có tài khoản?{" "}
                <NavLink to="/login" className="text-bluedeep font-bold">
                    Đăng nhập
                </NavLink>
            </p>
        </div>
    );
}

export default Register;
