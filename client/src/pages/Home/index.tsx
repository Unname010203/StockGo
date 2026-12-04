import { NavLink } from "react-router";

function Home() {
	return (
		<>
			<h1>Home Page</h1>
			<NavLink to="/register">Đăng ký</NavLink>
		</>
	);
}

export default Home;
