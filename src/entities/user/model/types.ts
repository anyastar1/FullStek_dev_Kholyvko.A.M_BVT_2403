export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  memberSince: string;
}
export type ProfileUpdate = Pick<User, "name" | "phone" | "city">;
export interface RegisterData {
  name: string;
  email: string;
  password: string;
}
