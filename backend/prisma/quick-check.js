const { createClient } = require('@libsql/client');
const { join } = require('path');

const dbPath = join(process.cwd(), 'dev.db');
const dbUrl = `file:${dbPath}`;

async function check() {
    const client = createClient({ url: dbUrl });
    try {
        const res = await client.execute("SELECT * FROM Admin;");
        console.log("--- ADMIN ACCOUNTS ---");
        res.rows.forEach(r => {
            console.log(`ID: ${r.id}, Username: "${r.username}"`);
        });
        console.log("----------------------");
    } catch (e) {
        console.error("Check failed:", e.message);
    } finally {
        client.close();
    }
}

check();
