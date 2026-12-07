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

    let isRefreshing = false;
    let failedQueue: {
        resolve: (token: string) => void;
        reject: (error: unknown) => void;
    }[] = [];

    const processQueue = (
        error: unknown,
        token: string | null = null
    ): void => {
        failedQueue.forEach((promise) => {
            if (error) {
                promise.reject(error);
            } else if (token) {
                promise.resolve(token);
            }
        });
        failedQueue = [];
    };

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
            if (requestUrl.includes("/auth/refresh")) {
                return Promise.reject(error);
            }

            if (status !== 401 || originalRequest._retry) {
                return Promise.reject(error);
            }

            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({
                        resolve: (token: string) => {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                            resolve(axiosInstance(originalRequest));
                        },
                        reject,
                    });
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;
            const setAccessToken = useAuthStore.getState().setAccessToken;

            try {
                const response = await axiosInstance.post("/auth/refresh");
                const newToken = response.data.data.accessToken;

                setAccessToken(newToken);
                processQueue(null, newToken);
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return axiosInstance(originalRequest);
            } catch (refreshError) {
                processQueue(refreshError, null);
                setAccessToken();
                router.navigate("/login", { replace: true });
                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }
    );
}
