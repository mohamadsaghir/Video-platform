const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const bcrypt = require('bcryptjs');
const path = require('path');

async function main() {
    const dbPath = path.join(process.cwd(), 'dev.db');
    const dbUrl = `file:${dbPath.replace(/\\/g, '/')}`;
    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        const passwordHash = await bcrypt.hash('admin123', 10);
        await prisma.admin.update({
            where: { username: 'admin' },
            data: { passwordHash }
        });
        console.log("SUCCESS: Password for 'admin' has been reset to 'admin123'.");
    } catch (error) {
        console.error("Error:", error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
