import { create } from "zustand";

import { loginApi, registerApi } from "../api/userApi";
import type { AuthActions, AuthState } from "./auth.types";
import extractApiError from "../lib/extractApiError";

const useAuthStore = create<AuthState & AuthActions>()((set, _: unknown) => ({
    user: null,
    accessToken: null,

    register: async (name: string, email: string, password: string) => {
        try {
            await registerApi(name, email, password);
        } catch (e) {
            const parsed = extractApiError(e);
            throw new Error(parsed.message);
        }
    },

    login: async (email: string, password: string) => {
        try {
            const data = await loginApi(email, password);

            // If login success
            set({
                user: data.user,
                accessToken: data.accessToken,
            });
        } catch (e) {
            const parsed = extractApiError(e);
            throw new Error(parsed.message);
        }
    },

    setAccessToken: (newAccessToken: string = "") =>
        set({ accessToken: newAccessToken }),
}));

export default useAuthStore;
