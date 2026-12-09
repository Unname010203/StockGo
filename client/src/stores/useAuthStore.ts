import { create } from "zustand";

import { loginApi, refreshApi, registerApi } from "../api/userApi";
import type { AuthActions, AuthState } from "./auth.types";
import extractApiError from "../lib/extractApiError";

let refreshPromise: Promise<string> | null = null;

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

    refreshAccessToken: async () => {
        // Use singleton promise to avoid race-condition request
        if (refreshPromise) {
            return refreshPromise;
        }

        refreshPromise = (async () => {
            try {
                const data = await refreshApi();

                if (!data.accessToken) {
                    throw new Error("Không nhận được Access token mới");
                }
                set({ accessToken: data.accessToken });
                return data.accessToken;
            } catch (e) {
                set({ accessToken: null, user: null });
                const parsed = extractApiError(e);
                throw new Error(parsed.message);
            } finally {
                refreshPromise = null;
            }
        })();

        return refreshPromise;
    },
}));

export default useAuthStore;
