export interface User {
    id: string;
    name: string;
    email: string;
}

export interface AuthState {
    user: User | null;
    accessToken: string | null;
    error?: Error;
}

export interface AuthActions {
    register: (name: string, email: string, password: string) => Promise<any>;
    login: (email: string, password: string) => Promise<any>;
}
