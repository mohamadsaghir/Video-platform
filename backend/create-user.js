const prisma = require('./lib/prisma-db');
const bcrypt = require('bcryptjs');

async function main() {
    const email = 'test@example.com';
    const password = 'password123';
    const passwordHash = await bcrypt.hash(password, 10);

    try {
        const user = await prisma.user.upsert({
            where: { email },
            update: { passwordHash },
            create: {
                email,
                name: 'Test User',
                passwordHash,
                subscriptionExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days sub
            },
        });
        console.log('-----------------------------------');
        console.log('User created/updated successfully!');
        console.log('Email: ' + email);
        console.log('Password: ' + password);
        console.log('-----------------------------------');
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
