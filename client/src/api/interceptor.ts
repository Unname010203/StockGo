import type {
    AxiosInstance,
    AxiosResponse,
    InternalAxiosRequestConfig,
} from "axios";

import useAuthStore from "../stores/useAuthStore";
import axios from "axios";
import { router } from "../main";

export function setupInterceptor(axiosInstance: AxiosInstance) {
    axiosInstance.interceptors.request.use(
        (config: InternalAxiosRequestConfig) => {
            const accessToken = useAuthStore.getState().accessToken;
            if (accessToken && config.headers) {
                config.headers.set("Authorization", `Bearer ${accessToken}`);
            }
            return config;
        },
        (error: unknown) => Promise.reject(error)
    );

    const SKIP_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh"];
    axiosInstance.interceptors.response.use(
        (response: AxiosResponse) => response,
        async (error: unknown) => {
            if (!axios.isAxiosError(error) || !error.config) {
                return Promise.reject(error);
            }

            const originalRequest =
                error.config as InternalAxiosRequestConfig & {
                    _retry?: boolean;
                };

            const status = error.response?.status;
            const requestUrl = originalRequest.url ?? "";

            // Skip interceptor for token refresh endpoint itself
            // to avoid infinite loop when refresh token is invalid
            if (
                status !== 401 ||
                error.response?.data?.code === "TOKEN_MISSING" ||
                originalRequest._retry ||
                SKIP_REFRESH.some((p) => requestUrl.includes(p))
            ) {
                return Promise.reject(error);
            }

            originalRequest._retry = true;

            const refreshAccessToken =
                useAuthStore.getState().refreshAccessToken;

            try {
                const newAccessToken = await refreshAccessToken();
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                return axiosInstance(originalRequest);
            } catch (refreshError) {
                router.navigate("/login", { replace: true });
                return Promise.reject(refreshError);
            }
        }
    );
}
