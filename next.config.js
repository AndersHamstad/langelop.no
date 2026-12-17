/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['aqigjepaomgykibkiklz.supabase.co', 'therunningchannel.com'],
  },
  async redirects() {
    return [
      // Gamle løpsadresser som Google fortsatt kjenner (Search Console 404)
      { source: '/berghemultra130', destination: '/berghemultratrail', permanent: true },
      { source: '/tyin-filefjell-ultra', destination: '/tyin-filefjell-extreme', permanent: true },
    ];
  },
};

module.exports = nextConfig;