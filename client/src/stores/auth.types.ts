export interface AuthState {
    isLogged?: boolean;
    error?: Error;
}

export interface AuthActions {
    register: (name: string, email: string, password: string) => Promise<any>;
}
