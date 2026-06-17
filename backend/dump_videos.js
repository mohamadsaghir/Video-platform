const { PrismaClient } = require('@prisma/client');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const path = require('path');

const dbPath = path.join(__dirname, 'dev.db');
const dbUrl = `file:${dbPath.replace(/\\/g, '/')}`;
const adapter = new PrismaLibSql({ url: dbUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  const videos = await prisma.video.findMany({
    select: { id: true, title: true, thumbnail: true }
  });
  console.log('---DATABASE_VIDEOS_START---');
  console.log(JSON.stringify(videos, null, 2));
  console.log('---DATABASE_VIDEOS_END---');
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
