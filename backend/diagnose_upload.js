const prisma = require('./lib/prisma-db');

async function testUpload() {
  try {
    console.log('Testing video creation...');
    const video = await prisma.video.create({
      data: {
        title: 'Diagnostic Test Video',
        description: 'Testing if DB creation works',
        url: '/uploads/test.mp4',
        thumbnail: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=1600&q=80',
        channelName: 'Diagnostic',
        duration: '0:01',
        views: 0,
        channelAvatar: `https://ui-avatars.com/api/?name=Diagnostic&background=random`
      }
    });
    console.log('Video created successfully:', video.id);
    
    // Test notification creation
    console.log('Testing notification creation...');
    const users = await prisma.user.findMany({ select: { id: true } });
    console.log(`Found ${users.length} users.`);
    if (users.length > 0) {
      const notifications = users.map(user => ({
        userId: user.id,
        title: 'Diagnostic Notification',
        message: 'This is a test notification.'
      }));
      const count = await prisma.notification.createMany({
        data: notifications
      });
      console.log('Notifications created successfully:', count);
    }
  } catch (error) {
    console.error('DIAGNOSTIC_ERROR:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testUpload();
