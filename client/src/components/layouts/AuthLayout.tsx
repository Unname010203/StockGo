import { Outlet } from "react-router";

import Logo_light from "../../assets/Logo/Light.png";
import Shipping_box from "../../assets/icons/ShippingBox.svg";

function AuthLayout() {
    return (
        <main>
            <section>
                <main className="flex h-screen">
                    <section className="bg-sky flex-1 p-20">
                        <img src={Logo_light} alt="Logo" />
                        <div className="mt-10">
                            <h1 className="text-ink mb-7 text-6xl font-bold">Biết chính xác trong kho còn gì.</h1>{" "}
                            <p className="text-ink mb-10 text-2xl">
                                StockGo giúp bạn quản lý kho thông minh, theo dõi hàng nhập, xuất và tồn kho một cách
                                tiện lợi.
                            </p>
                        </div>
                        <img className="m-auto w-full" src={Shipping_box} alt="Shipping Box" />
                    </section>
                    <section className="bg-cream grid flex-1 place-items-center p-20">
                        <Outlet />
                    </section>
                </main>
            </section>
            <section></section>
        </main>
    );
}

export default AuthLayout;
