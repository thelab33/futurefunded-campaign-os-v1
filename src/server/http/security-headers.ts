/** Minimal enforcement: no script/style/image/connect allowlist is introduced. */
export function productSecurityHeaders() {
  return [{source:"/:path*",headers:[
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"X-Frame-Options",value:"SAMEORIGIN"},
    {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
    {key:"Content-Security-Policy",value:"base-uri 'self'; object-src 'none'; frame-ancestors 'self'"},
  ]}, ...["/organizer/:path*", "/organizer-preview", "/api/organizer/:path*", "/c/:slug/gift"].map(source => ({
    source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
  }))];
}
