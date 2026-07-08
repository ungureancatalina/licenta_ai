import { authFetch } from "./auth";

export const getAchievementsSummary = (params: {
    period: "week" | "month" | "year";
    date?: string;
    month?: string;
    year?: string;
}) => {
    const q = new URLSearchParams();
    q.set("period", params.period);

    if (params.period === "week" && params.date) q.set("date", params.date);
    if (params.period === "month" && params.month) q.set("month", params.month);
    if (params.period === "year" && params.year) q.set("year", params.year);

    return authFetch(`/achievements/summary?${q.toString()}`);
};
