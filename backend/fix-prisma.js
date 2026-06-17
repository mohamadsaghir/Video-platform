const fs = require('fs');
const glob = 'routes/*.js';
const files = ['routes/auth.js', 'routes/videos.js', 'routes/admin.js'];
files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace("const { PrismaClient } = require('@prisma/client');", "");
    content = content.replace("const prisma = new PrismaClient();", "const prisma = require('../lib/prisma-db');");
    fs.writeFileSync(file, content);
});
