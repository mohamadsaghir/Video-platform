const { createClient } = require('@libsql/client');
const path = require('path');

const dbPath = path.join(__dirname, '../dev.db');
const url = `file:${dbPath}`;

const client = createClient({ url });

async function apply() {
    console.log(`Connecting to ${url}...`);
    try {
        await client.execute(`
            CREATE TABLE IF NOT EXISTS WatchHistory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER NOT NULL,
                videoId INTEGER NOT NULL,
                watchedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userId) REFERENCES User (id) ON DELETE CASCADE,
                FOREIGN KEY (videoId) REFERENCES Video (id) ON DELETE CASCADE
            )
        `);
        console.log('Created WatchHistory table.');

        await client.execute(`
            CREATE TABLE IF NOT EXISTS SavedVideo (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER NOT NULL,
                videoId INTEGER NOT NULL,
                savedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userId) REFERENCES User (id) ON DELETE CASCADE,
                FOREIGN KEY (videoId) REFERENCES Video (id) ON DELETE CASCADE,
                UNIQUE (userId, videoId)
            )
        `);
        console.log('Created SavedVideo table.');

        await client.execute(`CREATE INDEX IF NOT EXISTS WatchHistory_userId_idx ON WatchHistory (userId)`);
        await client.execute(`CREATE INDEX IF NOT EXISTS SavedVideo_userId_idx ON SavedVideo (userId)`);
        console.log('Created indexes.');

        await client.execute(`
            CREATE TABLE IF NOT EXISTS Notification (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                isRead BOOLEAN DEFAULT FALSE,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userId) REFERENCES User (id) ON DELETE CASCADE
            )
        `);
        console.log('Created Notification table.');

        console.log('Database schema applied successfully.');
    } catch (error) {
        console.error('Failed to apply schema:', error);
    } finally {
        client.close();
    }
}

apply();
