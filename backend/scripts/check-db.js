
const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const path = require('path');

async function main() {
    const dbPath = path.join(process.cwd(), 'dev.db').replace(/\\/g, '/');
    const dbUrl = `file:${dbPath}`;
    console.log("Checking DB at:", dbUrl);

    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        const count = await prisma.video.count();
        console.log("Total videos in DB:", count);
        const videos = await prisma.video.findMany();
        console.log("Videos:", JSON.stringify(videos, null, 2));
    } catch (e) {
        console.error("Error checking DB:", e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
