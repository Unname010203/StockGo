import axios from "axios";
import type { AxiosInstance } from "axios";
import { setupInterceptor } from "./interceptor";

const client: AxiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
    timeout: 10000,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

setupInterceptor(client);

export default client;
