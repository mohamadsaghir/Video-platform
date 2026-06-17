const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const path = require('path');

const getDatabaseUrl = () => {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('file:./')) {
        return process.env.DATABASE_URL;
    }
    const dbPath = path.join(__dirname, '../dev.db');
    return `file:${dbPath.replace(/\\/g, '/')}`;
};

const dbUrl = getDatabaseUrl();
const adapter = new PrismaLibSql({ url: dbUrl });

let prisma;

if (process.env.NODE_ENV === 'production') {
    prisma = new PrismaClient({ adapter });
} else {
    if (!global.prisma) {
        global.prisma = new PrismaClient({ adapter });
    }
    prisma = global.prisma;
}

module.exports = prisma;
