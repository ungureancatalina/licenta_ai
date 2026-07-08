import { authFetch } from "./auth";

export const getProfileGoals = () => authFetch("/profile");

export const updateProfileGoals = (goals: any) =>
    authFetch("/profile/goals", {
        method: "PUT",
        body: JSON.stringify(goals),
    });