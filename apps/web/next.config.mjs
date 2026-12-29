/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The workspace packages ship TypeScript source, so Next compiles them.
  transpilePackages: ["@invariant/panel", "@invariant/engine", "@invariant/config"],
};
export default nextConfig;
