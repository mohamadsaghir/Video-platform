const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const video = await prisma.video.findUnique({
    where: { id: 10 }
  });
  console.log(JSON.stringify(video, null, 2));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
