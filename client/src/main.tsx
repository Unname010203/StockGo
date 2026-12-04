import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import "./index.css";

import Home from "./pages/Home/index.tsx";
import AuthLayout from "./components/layouts/AuthLayout.tsx";
import Register from "./pages/Register/index.tsx";

const router = createBrowserRouter([
	{
		path: "/",
		element: <Home />,
	},
	{
		element: <AuthLayout />,
		children: [{ path: "register", element: <Register /> }],
	},
]);

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<RouterProvider router={router} />
	</StrictMode>,
);
