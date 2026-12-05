import { Eye, EyeOff } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { Link, NavLink } from "react-router";
import clsx from "clsx";
import useAuthStore from "../../stores/useAuthStore";

async function createAccountAction(_: unknown, formData: FormData) {
    const name: string = formData.get("username")?.toString()!;
    const email: string = formData.get("email")?.toString()!;
    const password: string = formData.get("password")?.toString()!;

    const register = useAuthStore.getState().register;
    try {
        const data = await register(name, email, password);
        console.log("Đăng ký thành công");
        console.log(data);
        return { state: "succesful" };
    } catch (e) {
        console.log(e);
        return { state: "error", error: e };
    }
}

function Register() {
    const [isShowPassword, setIsShowPassword] = useState(false);

    const [state, action, isPending] = useActionState(
        createAccountAction,
        undefined
    );

    useEffect(() => {
        console.log("Data: ", state);
    }, [state]);

    return (
        <div className="w-full p-15">
            <h3 className="text-ink text-4xl font-bold">Tạo tài khoản</h3>
            <p className="text-muted mt-2 text-lg">
                Điền thông tin để bắt đầu quản lý kho hàng.
            </p>

            <form action={action} className="text-ink flex flex-col gap-5 p-10">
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
