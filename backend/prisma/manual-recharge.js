const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const { createClient } = require('@libsql/client');
const path = require('path');

async function main() {
    const dbPath = path.join(process.cwd(), 'dev.db');
    const dbUrl = `file:${dbPath.replace(/\\/g, '/')}`;

    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        const userId = 4; // Based on previous diag-users output
        const planMonths = 1;

        console.log(`Manually recharging User ID: ${userId} for ${planMonths} months...`);

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            console.error("User not found!");
            return;
        }

        const baseDate = user.subscriptionExpiry && new Date(user.subscriptionExpiry) > new Date()
            ? new Date(user.subscriptionExpiry)
            : new Date();

        const newExpiry = new Date(baseDate);
        newExpiry.setMonth(newExpiry.getMonth() + planMonths);

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { subscriptionExpiry: newExpiry }
        });

        console.log("SUCCESS!");
        console.log(`User: ${updatedUser.email}`);
        console.log(`New Expiry: ${updatedUser.subscriptionExpiry.toLocaleString()}`);

    } catch (error) {
        console.error("FAILED:");
        console.error(error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
