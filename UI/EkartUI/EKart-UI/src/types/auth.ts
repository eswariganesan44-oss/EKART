export type LoginDto= {
    email: string;
    password: string;
};


export type RegisterDto = {
    name: string;
    email: string;
    password: string;
    phone: string;
};

export interface AuthResponse {
    token: string;
    user?: User;
}


export type User = {
    id: number;
    name: string;
    email: string;
    role: "Admin" | "User";
};