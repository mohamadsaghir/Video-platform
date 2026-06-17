const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const prisma = require('./prisma-db');

async function optimizeForFastStart(filePath) {
    const tempPath = filePath + '.tmp.mp4';
    return new Promise((resolve, reject) => {
        ffmpeg(filePath)
            .outputOptions('-movflags +faststart')
            .outputOptions('-c copy') // Just copy, no re-encoding (very fast)
            .save(tempPath)
            .on('end', () => {
                fs.renameSync(tempPath, filePath);
                resolve();
            })
            .on('error', (err) => reject(err));
    });
}

async function processVideoToHLS(videoId, originalFilePath, outputDir) {
    // 1. Optimize original for fast start immediately (takes seconds)
    try {
        console.log(`[VIDEO PROCESSOR] Optimizing original for Fast Start: ${videoId}`);
        await optimizeForFastStart(originalFilePath);
    } catch (e) {
        console.error('[VIDEO PROCESSOR] Fast start optimization failed:', e.message);
    }

    const filename = path.basename(originalFilePath, path.extname(originalFilePath));
    const hlsDir = path.join(outputDir, 'hls', filename);
    
    if (!fs.existsSync(hlsDir)) {
        fs.mkdirSync(hlsDir, { recursive: true });
    }

    // Prepare directories for different qualities
    const qualities = [
        { name: '1080p', size: '1920x1080', bitrate: '4500k', audioBitrate: '192k' },
        { name: '720p', size: '1280x720', bitrate: '2500k', audioBitrate: '128k' },
        { name: '480p', size: '854x480', bitrate: '1000k', audioBitrate: '128k' },
        { name: '360p', size: '640x360', bitrate: '600k', audioBitrate: '96k' }
    ];

    qualities.forEach(q => {
        fs.mkdirSync(path.join(hlsDir, q.name), { recursive: true });
    });

    console.log(`[VIDEO PROCESSOR] Starting Multi-Quality HLS transcoding for Video ${videoId}`);

    return new Promise((resolve, reject) => {
        let proc = ffmpeg(originalFilePath);

        qualities.forEach(q => {
            proc = proc.output(path.join(hlsDir, q.name, 'index.m3u8'))
                .outputOptions([
                    `-s ${q.size}`,
                    '-c:v libx264',
                    '-preset superfast',
                    '-crf 20',
                    `-b:v ${q.bitrate}`,
                    '-c:a aac',
                    `-b:a ${q.audioBitrate}`,
                    '-f hls',
                    '-hls_time 6',
                    '-hls_list_size 0',
                    '-hls_segment_filename', path.join(hlsDir, q.name, 'segment_%03d.ts')
                ]);
        });

        proc.on('end', async () => {
            console.log(`[VIDEO PROCESSOR] Finished all qualities for Video ${videoId}`);
            
            // Create Master Playlist with Multiple Qualities
            const masterPlaylistContent = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080
1080p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=854x480
480p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360
360p/index.m3u8`;

            const masterPlaylistPath = path.join(hlsDir, 'master.m3u8');
            fs.writeFileSync(masterPlaylistPath, masterPlaylistContent);

            const relativeUrl = `/uploads/hls/${filename}/master.m3u8`;

            try {
                await prisma.video.update({
                    where: { id: videoId },
                    data: { url: relativeUrl }
                });
                console.log(`[VIDEO PROCESSOR] DB updated for Video ${videoId}`);
                resolve();
            } catch (e) {
                console.error('DB Update Error:', e);
                reject(e);
            }
        })
        .on('error', (err) => {
            console.error(`[VIDEO PROCESSOR ERROR] Video ${videoId}:`, err.message);
            reject(err);
        })
        .run();
    });
}

module.exports = { processVideoToHLS };
