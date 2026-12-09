import {
    LoginResponseSchema,
    RefreshResponseSchema,
    RegisterResponseSchema,
} from "../schemas/user.schema";
import client from "./client";

export const registerApi = async (
    name: string,
    email: string,
    password: string
) => {
    const res = await client.post("/auth/register", { name, email, password });
    return RegisterResponseSchema.parse(res.data);
};

export const loginApi = async (email: string, password: string) => {
    const res = await client.post("/auth/login", { email, password });

    return LoginResponseSchema.parse(res.data);
};

export const refreshApi = async () => {
    const res = await client.post("/auth/refresh");
    return RefreshResponseSchema.parse(res.data);
};
