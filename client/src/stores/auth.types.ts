export interface User {
    id: number;
    name: string;
    email: string;
}

export interface AuthState {
    user: User | null;
    accessToken: string | null;
}

export interface AuthActions {
    register: (name: string, email: string, password: string) => Promise<any>;
    login: (email: string, password: string) => Promise<any>;
    setAccessToken: (newAccessToken?: string) => void;
}
