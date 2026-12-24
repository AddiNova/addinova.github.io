// Static assets are served by Cloudflare. Keep old checkout URLs inert, even
// if a previous build's test secrets or payment variables are still configured.
const headers = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

export default {
  async fetch(request) {
    const {pathname} = new URL(request.url);
    if (pathname === '/api/config' && request.method === 'GET') {
      return Response.json({enabled: false, mode: 'off'}, {headers});
    }
    if (pathname.startsWith('/api/')) {
      return Response.json({error: 'On-site checkout is closed. Visit the shop to buy on Etsy.'},
        {status: 410, headers});
    }
    return new Response('Not found', {status: 404, headers});
  }
};
