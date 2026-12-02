import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.LAVAUTOS_PORT || 4837);
const user = process.env.LAVAUTOS_USUARIO || 'admin';
const password = process.env.LAVAUTOS_CLAVE || 'demo-lavautos';
const sessions = new Map();
const duration = 4 * 60 * 60 * 1000;
const cookie = 'lavautos_demo_session';
const files = new Map([
  ['/propuesta-lavautos-nicaragua.pdf', ['propuesta-lavautos-nicaragua.pdf','application/pdf']],
  ['/', ['index.html','text/html; charset=utf-8']],
  ['/index.html', ['index.html','text/html; charset=utf-8']],
  ['/login.html', ['login.html','text/html; charset=utf-8']],
  ['/admin.html', ['admin.html','text/html; charset=utf-8']],
  ['/servicios.js', ['servicios.js','text/javascript; charset=utf-8']],
  ['/assets/portada-facebook.png', ['assets/portada-facebook.png','image/png']],
  ['/assets/auto-cabecera-transparente.png', ['assets/auto-cabecera-transparente.png','image/png']],
  ['/assets/bienvenido-noviembre.jpg', ['assets/bienvenido-noviembre.jpg','image/jpeg']],
  ['/assets/promocion-lunes.jpg', ['assets/promocion-lunes.jpg','image/jpeg']],
  ['/assets/black-weekend.jpg', ['assets/black-weekend.jpg','image/jpeg']]
]);
function redirect(res, path) {
  res.writeHead(303, { Location: path }).end();
}
const server = createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' https://cdn.jsdelivr.net; base-uri 'none'; form-action 'self'; frame-src https://www.google.com; frame-ancestors 'none'");
  const local = 'http://127.0.0.1:' + port;
  if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)) {
    res.writeHead(403).end();
    return;
  }
  const path = new URL(req.url,local).pathname;
  const token = (req.headers.cookie || '').match(/(?:^|;\s*)lavautos_demo_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    if (origin && ![local,'http://localhost:' + port].includes(origin)) {
      res.writeHead(403).end();
      return;
    }
    if (path === '/logout') {
      sessions.delete(token);
      res.setHeader('Set-Cookie',cookie+'=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');
      redirect(res,'/login.html');
      return;
    }
    if (path === '/login') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) {
          res.writeHead(413).end();
          return;
        }
      }
      const form = new URLSearchParams(body);
      if (form.get('usuario') !== user || form.get('clave') !== password) {
        redirect(res,'/login.html?error=1');
        return;
      }
      for (const [key, expiry] of sessions) if (expiry <= Date.now()) sessions.delete(key);
      sessions.delete(token);
      const issued = randomBytes(32).toString('hex');
      sessions.set(issued,Date.now()+duration);
      res.setHeader('Set-Cookie',cookie+'='+issued+'; Max-Age='+duration/1000+'; Path=/; HttpOnly; SameSite=Strict');
      redirect(res,'/admin.html');
      return;
    }
  }
  if (req.method !== 'GET' || !files.has(path)) {
    res.writeHead(404).end('Página no encontrada');
    return;
  }
  if (path === '/admin.html' && !(sessions.get(token) > Date.now())) {
    redirect(res,'/login.html');
    return;
  }
  const [file,type] = files.get(path);
  try {
    const content = await readFile(new URL(file, import.meta.url));
    res.writeHead(200,{'Content-Type':type}).end(content);
  } catch {
    res.writeHead(500).end('No se pudo abrir el archivo');
  }
});
server.listen(port,'127.0.0.1', () => console.log('Lavautos Nicaragua: http://127.0.0.1:'+port));
