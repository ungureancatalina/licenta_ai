import { authFetch } from "./auth";

export const saveMeditationSession = () =>
    authFetch("/meditation/complete", {
        method: "POST"
    });
