import { Eye } from "lucide-react";
import { Link, NavLink } from "react-router";

function Register() {
    return (
        <div className="p-15">
            <h3 className="text-ink text-4xl font-bold">Tạo tài khoản</h3>
            <p className="text-muted mt-2 text-lg">Điền thông tin để bắt đầu quản lý kho hàng.</p>

            <form action="" className="text-ink flex flex-col gap-5 p-10">
                <div className="flex flex-col gap-2">
                    <label htmlFor="username">Họ và tên</label>
                    <input
                        className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white px-5 py-3"
                        type="text"
                        placeholder="Nhập họ tên của bạn..."
                        id="username"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="email">Email</label>
                    <input
                        className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white px-5 py-3"
                        type="email"
                        placeholder="Nhập email..."
                        id="email"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label htmlFor="password">Mật khẩu</label>
                    <div className="relative flex">
                        <input
                            className="border-line placeholder:text-muted/60 w-full rounded-xl border-2 bg-white py-3 pr-12 pl-5"
                            type="password"
                            placeholder="Tối thiểu 8 kí tự"
                            id="password"
                        />
                        <Eye className="absolute top-1/2 right-5 -translate-y-1/2" size={20} />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <input
                        className="border-1.5 border-muted h-5 w-5 rounded-sm focus:ring-0 focus:outline-0"
                        type="checkbox"
                        id="agree"
                        required
                    />
                    <label className="" htmlFor="agree">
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

                <button className="bg-blue text-ink w-full rounded-xl py-3 font-bold" type="submit">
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
