const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const { createClient } = require('@libsql/client');
const path = require('path');

async function main() {
    const dbPath = path.join(process.cwd(), 'dev.db');
    const dbUrl = `file:${dbPath.replace(/\\/g, '/')}`;
    console.log("Using DB URL:", dbUrl);

    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        console.log("Fetching users with subscriptionExpiry...");
        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                name: true,
                subscriptionExpiry: true
            }
        });
        console.log("Success! Found users:", users.length);
        console.log(JSON.stringify(users, null, 2));
    } catch (error) {
        console.error("Prisma Query Failed:");
        console.error(error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
