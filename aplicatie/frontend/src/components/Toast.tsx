import {useEffect} from "react";
import styles from "../styles/Toast.module.css";

type ToastProps = {
    message: string;
    type?: "info" | "success" | "error";
    duration?: number;
    onClose: () => void;
}

export default function Toast({message,type ="error" ,duration = 3000, onClose}: ToastProps) {

    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, duration);
        return () => clearTimeout(timer);
    }, [duration, onClose]);

    return (
        <div className={`${styles.toast} ${styles[type]}`}>
            {message}
        </div>
    );
}