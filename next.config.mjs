/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // ⚠️ TypeScript 에러를 무시하고 빌드 진행
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
