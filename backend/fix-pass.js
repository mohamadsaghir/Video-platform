const prisma = require('./lib/prisma-db');
const bcrypt = require('bcryptjs');

async function fix() {
    try {
        const username = 'dx2';
        const pass = '123456';
        const hash = await bcrypt.hash(pass, 10);
        
        await prisma.admin.upsert({
            where: { username },
            update: { passwordHash: hash },
            create: { 
                username, 
                passwordHash: hash
            }
        });
        
        console.log(`[ADMIN FIX] Admin "dx2" is now ready with password "123456"`);
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        await prisma.$disconnect();
        process.exit(0);
    }
}

fix();
