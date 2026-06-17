const fs = require('fs');
const path = require('path');
const { Blob } = require('buffer');

async function test() {
  const form = new FormData();
  form.append('title', 'Test Video');
  form.append('description', 'Test Description');
  form.append('channelName', 'Admin');
  form.append('duration', '1:00');
  
  // Create a dummy video file using Blob
  const dummyContent = Buffer.from('dummy video content');
  const videoBlob = new Blob([dummyContent], { type: 'video/mp4' });
  form.append('video', videoBlob, 'dummy.mp4');

  // Get admin token from DB directly to bypass login
  const prisma = require('./lib/prisma-db');
  const admin = await prisma.admin.findFirst();
  const jwt = require('jsonwebtoken');
  const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, process.env.JWT_SECRET || '196c1782c9c1c5c5dd2134a14db93c883017f5bca866a20a5014fd66fa7e77cf');

  try {
    const res = await fetch('http://192.168.1.19:5000/api/videos', {
      method: 'POST',
      body: form,
      headers: {
        'x-admin-token': token,
      }
    });

    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Response:', text);
  } catch (err) {
    console.error('Fetch error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
