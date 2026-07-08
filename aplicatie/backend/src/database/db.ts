import sqlite3 from "sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "nova.sqlite");

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error("Eroare DB:", err);
    else console.log("Connected to SQLite:", dbPath);
});

export default db;
