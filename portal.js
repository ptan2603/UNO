// Shared by Node and the Worker. Only the server receives the per-game secret.
const portal = (() => {
  const encoder = new TextEncoder()
  const bytes = text => encoder.encode(text)
  const now = () => Math.floor(Date.now() / 1000)
  const used = new Map()
  const encode = data => btoa(String.fromCharCode(...new Uint8Array(data)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  function requireValid(ok) {
    if (!ok) throw new Error('Invalid portal credential')
  }
  function decode(part) {
    requireValid(/^[A-Za-z0-9_-]+$/.test(part))
    const data = Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
    requireValid(encode(data) === part)
    return data
  }
  const parse = part => JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(decode(part)))
  function config(env) {
    const {ZINGME_ORIGIN: origin, ZINGME_GAME_ID: game, ZINGME_SSO_SECRET: secret} = env
    if (!origin || !game || !secret || secret.length < 16) return
    try {
      const u = new URL(origin)
      if (u.origin === origin && u.protocol === 'https:') return {origin, game, secret}
    } catch {}
  }
  const keyFor = secret => crypto.subtle.importKey('raw', bytes(secret),
    {name:'HMAC', hash:'SHA-256'}, false, ['verify','sign'])
  const sign = async (key, value) => encode(await crypto.subtle.sign('HMAC',key,bytes(value)))
  const verify = async (key, value, sig) =>
    requireValid(await crypto.subtle.verify('HMAC',key,decode(sig),bytes(value)))

  // Consume a verified launch ID atomically. D1 is shared by Worker isolates.
  async function consume(db, id, exp, time) {
    if (db) {
      await db.prepare('DELETE FROM portal_launches WHERE expires <= ?').bind(time).run()
      const result = await db.prepare('INSERT OR IGNORE INTO portal_launches (id,expires) VALUES (?,?)').bind(id,exp).run()
      requireValid(result.meta.changes === 1)
      return
    }
    for (const [key, expiry] of used) if (expiry <= time) used.delete(key)
    requireValid(!used.has(id) && used.size < 20000)
    used.set(id, exp)
  }
  function nickname(value) {
    return Array.from(value.normalize('NFC').replace(/[^-\p{L}\p{M}\d_ ]/gu,'').trim()).slice(0,16).join('').trim()
  }
  async function exchange(token, cfg, db) {
    requireValid(token && token.length <= 8192)
    const parts = token.split('.')
    requireValid(parts.length === 3)
    const [header, body, signature] = parts
    const key = await keyFor(cfg.secret)
    await verify(key, header+'.'+body, signature)
    const meta = parse(header), c = parse(body), time = now()
    requireValid(meta.alg === 'HS256' && meta.typ === 'JWT' && !meta.crit)
    requireValid(c.iss === 'zingme-gtk' && c.gameId === cfg.game)
    requireValid([c.sub,c.jti,c.gameSlug,c.username,c.displayName].every(x => typeof x === 'string')
      && c.sub && c.jti && c.gameSlug && c.username)
    requireValid(Number.isSafeInteger(c.iat) && Number.isSafeInteger(c.exp)
      && c.iat <= time+10 && c.exp > time && c.exp > c.iat && c.exp-c.iat <= 600)
    const name = nickname(c.displayName) || nickname(c.username)
    requireValid(name)
    const id = await sign(key, JSON.stringify(['uno-player',cfg.game,c.sub]))
    const nonce = await sign(key, JSON.stringify(['uno-launch',cfg.game,c.jti]))
    await consume(db, nonce, c.exp, time)
    const payload = encode(bytes(JSON.stringify({id,name,game:cfg.game,exp:time+14400,nonce})))
    const ticket = payload+'.'+await sign(key, 'uno-session:'+payload)
    return {id,name,ticket}
  }
  async function identity(ticket, env) {
    if (ticket === undefined) return null
    const cfg = config(env)
    requireValid(cfg && typeof ticket === 'string' && ticket.length < 1500)
    const parts = ticket.split('.')
    requireValid(parts.length === 2)
    await verify(await keyFor(cfg.secret), 'uno-session:'+parts[0], parts[1])
    const player = parse(parts[0])
    requireValid(player.game === cfg.game && player.exp > now())
    return player
  }
  async function play(url, env, html, db) {
    const cfg = config(env)
    const headers = {
      'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer',
      'Content-Type':'text/plain; charset=utf-8', 'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors "+(cfg?.origin || "'none'")
    }
    const error = (status, body) => ({status, headers, body})
    if (!cfg) return error(503,'Chưa cấu hình kết nối portal.')
    const tokens = url.searchParams.getAll('token')
    let user = null
    try {
      requireValid(tokens.length <= 1)
      if (tokens.length) user = await exchange(tokens[0], cfg, db)
    } catch (err) {
      if (err.message !== 'Invalid portal credential' && !(err instanceof SyntaxError)
        && !(err instanceof TypeError) && err.name !== 'InvalidCharacterError')
        return error(503,'Không thể khởi tạo phiên. Vui lòng thử lại.')
      return error(401,'Liên kết không hợp lệ, đã dùng hoặc hết hạn. Hãy mở lại game từ portal.')
    }
    const data = JSON.stringify({origin:cfg.origin,user}).replaceAll('<','\\u003c')
    const marker = '/*PORTAL_BOOT*/null'
    if (!html.includes(marker)) return error(503,'Hãy dựng lại bản web.')
    headers['Content-Type']='text/html; charset=utf-8'
    return {status:200,headers,body:html.replace(marker,()=>data)}
  }
  return {play,identity}
})()
if (typeof module !== 'undefined') module.exports = portal
