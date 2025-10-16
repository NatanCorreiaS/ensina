
export default {
  bootstrap: () => import('./main.server.mjs').then(m => m.default),
  inlineCriticalCss: true,
  baseHref: '/ensina/',
  locale: undefined,
  routes: [
  {
    "renderMode": 2,
    "route": "/ensina"
  }
],
  entryPointToBrowserMapping: undefined,
  assets: {
    'index.csr.html': {size: 1211, hash: 'f5ca1d0430c99bd28230865cfc3e037b3d23f683bb17c18ae0def5a838112cc4', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 1037, hash: '4c222871c373626c97b383afbd4978405f990be61d7a0b7ad4d611b783b32091', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)},
    'index.html': {size: 5274, hash: '4d2f1ed0e32231000856473a602df23b58ee9f6878f5069a2de0f9a3568774e3', text: () => import('./assets-chunks/index_html.mjs').then(m => m.default)},
    'styles-YKJ6VIS6.css': {size: 5450, hash: 'dBlUYtkWGWQ', text: () => import('./assets-chunks/styles-YKJ6VIS6_css.mjs').then(m => m.default)}
  },
};
