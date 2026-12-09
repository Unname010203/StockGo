import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, redirect } from "react-router";
import { RouterProvider } from "react-router/dom";
import "./index.css";

import Home from "./pages/Home/index.tsx";
import AuthLayout from "./components/layouts/AuthLayout.tsx";
import Register from "./pages/Register/index.tsx";
import Login from "./pages/Login/index.tsx";
import Dashboard from "./pages/Dashboard/index.tsx";
import useAuthStore from "./stores/useAuthStore.ts";

async function rootLoader() {
    const { accessToken, refreshAccessToken } = useAuthStore.getState();

    // If the access token is empty in RAM (due to the user refreshing the page)
    // Call the refreshAccessToken function to obtain a new access token for the user
    if (!accessToken) {
        try {
            await refreshAccessToken();
        } catch {}
    }

    return null;
}

async function protectedLoader() {
    const { accessToken, refreshAccessToken } = useAuthStore.getState();
    if (!accessToken) {
        try {
            // This will be wait along with rootLoader (won't be duplicate because singleton design)
            await refreshAccessToken();
        } catch (e) {
            throw redirect("/login");
        }
    }

    return null;
}

export const router = createBrowserRouter([
    {
        id: "root",
        path: "/",
        loader: rootLoader,
        hydrateFallbackElement: <h1>Đang tải dữ liệu....</h1>,
        children: [
            {
                index: true,
                element: <Home />,
            },
            {
                element: <AuthLayout />,
                children: [
                    { path: "/register", element: <Register /> },
                    { path: "/login", element: <Login /> },
                ],
            },
            {
                path: "/dashboard",
                element: <Dashboard />,
                loader: protectedLoader,
            },
        ],
    },
]);

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>
);
