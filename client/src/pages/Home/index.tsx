import { useEffect } from "react";
import { NavLink } from "react-router";

function Home() {
    useEffect(() => {}, []);

    return (
        <>
            <h1>Home Page</h1>
            <NavLink to="/register">Đăng ký</NavLink>
        </>
    );
}

export default Home;
