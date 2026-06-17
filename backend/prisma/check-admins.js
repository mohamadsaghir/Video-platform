const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const path = require('path');

async function main() {
    const dbPath = path.join(process.cwd(), 'dev.db');
    const dbUrl = `file:${dbPath.replace(/\\/g, '/')}`;
    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        const admins = await prisma.admin.findMany();
        console.log("Found admins:", admins.length);
        admins.forEach(a => console.log("-", a.username));
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
