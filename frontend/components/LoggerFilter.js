'use client';
import { useEffect } from 'react';

export default function LoggerFilter() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const originalLog = console.log;
      console.log = function (...args) {
        if (typeof args[0] === 'string' && (args[0].includes('[HMR]') || args[0].includes('[Fast Refresh]'))) {
          return;
        }
        originalLog.apply(console, args);
      };
    }
  }, []);

  return null;
}
