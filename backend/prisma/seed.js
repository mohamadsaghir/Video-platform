require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaLibSql } = require('@prisma/adapter-libsql')
const { createClient } = require('@libsql/client')

const libsql = createClient({
    url: process.env.DATABASE_URL
})

const adapter = new PrismaLibSql(libsql)
const prisma = new PrismaClient({ adapter })

async function main() {
    const videos = Array.from({ length: 12 }).map((_, i) => ({
        title: `Amazing Video Title ${i + 1}`,
        description: "This is a great description for the video. Providing some context about what you are watching.",
        url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
        thumbnail: `https://images.unsplash.com/photo-${1611162617474 + i}?w=800&q=80`,
        duration: "10:30",
        views: Math.floor(Math.random() * 10000),
        channelName: `Channel ${i + 1}`,
        channelAvatar: `https://ui-avatars.com/api/?name=Channel+${i + 1}&background=random`
    }))

    for (const video of videos) {
        try {
            await prisma.video.create({
                data: video,
            })
        } catch (e) {
            console.log('Error creating video:', video.title)
        }
    }
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
