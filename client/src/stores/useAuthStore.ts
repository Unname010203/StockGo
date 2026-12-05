import { create } from "zustand";

import { registerApi } from "../api/userApi";
import type { AuthActions, AuthState } from "./auth.types";

const useAuthStore = create<AuthState & AuthActions>()((set, get) => ({
    register: async (name: string, email: string, password: string) => {
        try {
            return await registerApi(name, email, password);
        } catch (e) {
            set({ error: e as Error });
        }
    },
}));

export default useAuthStore;
