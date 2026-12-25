import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
export default {
  output: 'export', // plain files in out/, no server needed
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '', // set this to host the page inside another site
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
};
