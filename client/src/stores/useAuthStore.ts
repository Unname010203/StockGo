import { create } from "zustand";

import { loginApi, registerApi } from "../api/userApi";
import type { AuthActions, AuthState } from "./auth.types";

const useAuthStore = create<AuthState & AuthActions>()((set, _: unknown) => ({
    user: null,
    accessToken: null,

    register: async (name: string, email: string, password: string) => {
        try {
            return await registerApi(name, email, password);
        } catch (e) {
            set({ error: e as Error });
        }
    },

    login: async (email: string, password: string) => {
        try {
            const data = await loginApi(email, password);
            set({
                user: {
                    name: data?.name || "",
                    email: data?.email || "",
                    id: data?.id || "",
                },
                accessToken: data?.user?.accessToken || "",
            });
        } catch (e) {
            console.log(e);
            throw new Error("Có lỗi");
        }
    },
}));

export default useAuthStore;
