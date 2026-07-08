const API_URL = "http://localhost:4000/api";

export type LoginResponse = {
    success: boolean;
    token?: string;
    error?: string;
};

export type RegisterResponse = {
    success: boolean;
    error?: string;
};

export async function login(email: string, password: string): Promise<LoginResponse> {
    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });

        return await res.json();
    } catch (err) {
        return { success: false, error: "Eroare de conexiune cu serverul" };
    }
}

export async function register(name: string, email: string, password: string): Promise<RegisterResponse> {
    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password }),
        });

        return await res.json();
    } catch (err) {
        return { success: false, error: "Eroare de conexiune cu serverul" };
    }
}

export async function authFetch(url: string, options: RequestInit = {}) {
    const token = localStorage.getItem("token");

    const res = await fetch(`${API_URL}${url}`, {
        method: options.method || "GET",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {})
        },
        body: options.body,
    });


    const contentType = res.headers.get("content-type");

    if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        return {
            success: false,
            error: "Răspuns invalid de la server (non-JSON).",
            raw: text
        };
    }

    const data = await res.json();

    if (!res.ok) {
        return {
            success: false,
            error: data.error || "Eroare server."
        };
    }

    return data;
}


export const isAuthenticated = () => {
    const token = localStorage.getItem("token");
    return !!token;
};

export const logout = () => {
    localStorage.removeItem("token");
};
