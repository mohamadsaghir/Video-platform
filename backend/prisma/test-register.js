const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const { createClient } = require('@libsql/client');
const bcrypt = require('bcryptjs');
const { join } = require('path');

async function test() {
    const rootPath = process.cwd().replace(/\\/g, '/');
    const dbUrl = `file:${rootPath}/dev.db`;

    console.log("Testing with URL:", dbUrl);

    const adapter = new PrismaLibSql({ url: dbUrl });
    const prisma = new PrismaClient({ adapter });

    try {
        const email = `test_${Date.now()}@example.com`;
        const name = "Test User";
        const password = "password123";
        const transactionId = `TX_${Date.now()}`;
        const amount = 5;

        const passwordHash = await bcrypt.hash(password, 10);
        console.log("Password hashed");

        const result = await prisma.$transaction(async (tx) => {
            console.log("Starting DB transaction");
            const newUser = await tx.user.create({
                data: {
                    email,
                    name,
                    passwordHash,
                    isSubscribed: false
                }
            });
            console.log("User created:", newUser.id);

            const subRequest = await tx.subscriptionRequest.create({
                data: {
                    userId: newUser.id,
                    transactionId,
                    amount: parseFloat(amount),
                    status: 'PENDING'
                }
            });
            console.log("Sub request created:", subRequest.id);

            return { newUser, subRequest };
        });

        console.log("SUCCESS: Unified registration worked!");
    } catch (e) {
        console.error("FAILURE: Error in registration logic:", e.message);
        console.error(e.stack);
    } finally {
        await prisma.$disconnect();
    }
}

test();
