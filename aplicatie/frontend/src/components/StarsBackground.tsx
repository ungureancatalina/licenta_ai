import { useEffect } from "react";
import styles from "../styles/StarsBackground.module.css";

export default function StarsBackground({ id = "starsCanvas" }) {

    useEffect(() => {
        const canvas = document.getElementById(id) as HTMLCanvasElement | null;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener("resize", resize);

        type Star = { x: number; y: number; size: number; opacity: number };
        const stars: Star[] = Array.from({ length: 350 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 1.4 + 0.3,
            opacity: Math.random() * 0.5 + 0.4
        }));

        let shooting: any = null;
        let last = performance.now();

        const spawn = () => {
            shooting = {
                x: Math.random() * canvas.width,
                y: -20,
                dx: (Math.random() - 0.5) * 5,
                dy: Math.random() * 6 + 5,
                life: 0
            };
        };

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            stars.forEach(s => {
                ctx.fillStyle = `rgba(255,255,255,${s.opacity})`;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            });

            const now = performance.now();
            if (!shooting && now - last > 2500) {
                spawn();
                last = now;
            }

            if (shooting) {
                ctx.strokeStyle = "white";
                ctx.lineWidth = 3;
                ctx.shadowBlur = 10;
                ctx.shadowColor = "white";

                ctx.beginPath();
                ctx.moveTo(shooting.x, shooting.y);
                ctx.lineTo(
                    shooting.x - shooting.dx * 8,
                    shooting.y - shooting.dy * 8
                );
                ctx.stroke();

                shooting.x += shooting.dx;
                shooting.y += shooting.dy;

                if (shooting.y > canvas.height + 50) shooting = null;
            }

            requestAnimationFrame(draw);
        };

        draw();

        return () => window.removeEventListener("resize", resize);
    }, [id]);

    return <canvas id={id} className={styles.stars} />;
}
