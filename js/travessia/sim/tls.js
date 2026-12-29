// TLS e certificados: monta a cadeia que o servidor manda e confere como um cliente faria (RFC 5280 e RFC 9525):
// validade, nome, emissor até uma raiz conhecida, chave e versão do protocolo.
import { linhas, erro, desconhecido, M } from './base.js';

export const dia = s => Date.parse(`${s}T00:00:00Z`) / 864e5;
export const dataTxt = d => new Date(d * 864e5).toISOString().slice(0, 10);
export function casaNome(padrao, host) { // curinga cobre um rótulo só, e só o primeiro
  padrao = padrao.toLowerCase(); host = host.toLowerCase();
  if (!padrao.startsWith('*.')) return padrao === host;
  const i = host.indexOf('.'); return i > 0 && host.slice(i + 1) === padrao.slice(2);
}
export function lerServidor(texto, arquivos) {
  const sites = [], erros = []; let s = null;
  for (const l of linhas(texto)) {
    const [k, ...v] = l.p;
    if (k === 'site') { if (!v[0]) { erros.push(erro(l.n, 'o formato é: site loja.exemplo', 'the format is: site shop.example')); continue; } s = { nome: v[0].toLowerCase(), cadeia: [], chave: null, protos: ['TLSv1.2', 'TLSv1.3'], pedeCliente: null, n: l.n }; sites.push(s); continue; }
    if (!s) { erros.push(erro(l.n, 'comece com “site” e o nome.', 'start with “site” and the name.')); continue; }
    if (k === 'chain') { for (const a of v) { if (arquivos[a]?.tipo !== 'cert') erros.push(erro(l.n, `“${a}” não é um dos certificados da pasta.`, `“${a}” is not one of the certificates in the folder.`)); else s.cadeia.push(a); } }
    else if (k === 'key') { if (arquivos[v[0]]?.tipo !== 'chave') erros.push(erro(l.n, `“${v[0] ?? ''}” não é um dos arquivos de chave da pasta.`, `“${v[0] ?? ''}” is not one of the key files in the folder.`)); else s.chave = v[0]; }
    else if (k === 'protocols') { if (!v.length || v.some(x => !/^TLSv1(\.[0-3])?$/.test(x))) erros.push(erro(l.n, 'os nomes são TLSv1, TLSv1.1, TLSv1.2 e TLSv1.3.', 'the names are TLSv1, TLSv1.1, TLSv1.2 and TLSv1.3.')); else s.protos = v; }
    else if (k === 'client-ca') { if (arquivos[v[0]]?.tipo !== 'cert') erros.push(erro(l.n, `“${v[0] ?? ''}” não é um certificado da pasta.`, `“${v[0] ?? ''}” is not a certificate in the folder.`)); else s.pedeCliente = v[0]; }
    else erros.push(desconhecido(l, ['site', 'chain', 'key', 'protocols', 'client-ca']));
  }
  return { sites, erros };
}
// Sobe da folha até uma raiz do cliente usando só o que o servidor mandou
export function validarCadeia(folha, enviados, raizes, hoje, arq) {
  if (!folha) return { ok: false, cod: 0, msg: M('o servidor não mandou certificado nenhum', 'the server sent no certificate at all') };
  const tenta = (nome, prof) => {
    const c = arq[nome];
    if (hoje < dia(c.de)) return { ok: false, cod: 9, c, msg: M(`${c.cn} só vale a partir de ${c.de}`, `${c.cn} is only valid from ${c.de}`) };
    if (hoje >= dia(c.ate) + 1) return { ok: false, cod: 10, c, msg: M(`${c.cn} venceu em ${c.ate}`, `${c.cn} expired on ${c.ate}`) };
    if (raizes.includes(c.emissor) && (c.emissor !== c.cn || raizes.includes(c.cn))) return { ok: true, caminho: [nome, c.emissor] };
    if (raizes.includes(c.cn)) return { ok: true, caminho: [nome] };
    if (prof > 5) return { ok: false, cod: 20, msg: M('a cadeia não termina', 'the chain never ends') };
    let falha = null;
    for (const p of enviados.filter(x => x !== nome && arq[x].cn === c.emissor && arq[x].ca)) { const r = tenta(p, prof + 1); if (r.ok) return { ok: true, caminho: [nome, ...r.caminho] }; falha = r; }
    return falha || { ok: false, cod: 20, c, msg: M(`falta quem assinou ${c.cn}: o servidor não mandou o certificado de “${c.emissor}” e ele não é uma raiz deste cliente`, `the issuer of ${c.cn} is missing: the server did not send the certificate of “${c.emissor}” and it is not a root on this client`) };
  };
  return tenta(folha, 0);
}
const ORDEM = ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'];
export function conectarTls(sites, arq, { host, raizes, hoje, protos = ['TLSv1.2', 'TLSv1.3'], cert = null }) {
  const s = sites.find(x => casaNome(x.nome, host)) || sites[0];
  if (!s) return { ok: false, msg: M('nenhum site configurado', 'no site configured') };
  const v = ORDEM.filter(p => s.protos.includes(p) && protos.includes(p)).pop();
  if (!v) return { ok: false, etapa: 'proto', msg: M(`nenhuma versão em comum: o servidor oferece ${s.protos.join(', ')} e o cliente fala ${protos.join(', ')}`, `no version in common: the server offers ${s.protos.join(', ')} and the client speaks ${protos.join(', ')}`) };
  const f = s.cadeia[0], c = arq[f];
  if (c && s.chave && arq[s.chave].de !== c.chave) return { ok: false, etapa: 'chave', msg: M(`a chave ${s.chave} não é o par de ${f}: o servidor nem sobe`, `the key ${s.chave} does not match ${f}: the server will not even start`) };
  if (!s.chave) return { ok: false, etapa: 'chave', msg: M('falta a linha “key”', 'the “key” line is missing') };
  if (c?.ca) return { ok: false, etapa: 'ordem', msg: M(`o primeiro da lista é ${c.cn}, uma autoridade. O primeiro tem de ser o certificado do site`, `the first in the list is ${c.cn}, an authority. The first must be the site's certificate`) };
  const r = validarCadeia(f, s.cadeia, raizes, hoje, arq);
  if (!r.ok) return { ...r, etapa: 'cadeia' };
  if (!c.san.some(n => casaNome(n, host))) return { ok: false, etapa: 'nome', msg: M(`o certificado vale para ${c.san.join(', ')}, e o cliente pediu ${host}`, `the certificate is valid for ${c.san.join(', ')}, and the client asked for ${host}`) };
  if (s.pedeCliente) {
    if (!cert) return { ok: false, etapa: 'cliente', msg: M('o servidor pediu um certificado do cliente e ele não tem', 'the server asked for a client certificate and it has none') };
    const q = validarCadeia(cert, [cert], [arq[s.pedeCliente].cn], hoje, arq);
    if (!q.ok) return { ok: false, etapa: 'cliente', msg: M(`o certificado do cliente foi recusado: ${q.msg.pt}`, `the client certificate was refused: ${q.msg.en}`) };
  }
  return { ok: true, proto: v, caminho: r.caminho };
}
// Idas e voltas até o primeiro byte da resposta (sem contar o DNS)
export const idas = { 'tcp+tls1.2': 4, 'tcp+tls1.3': 3, 'quic': 2, 'quic-0rtt': 1 };
// Renovação automática: tenta a cada N horas quando faltam M dias; as tentativas em dias de pane falham
export function renovar({ validade, cada, faltando, pane = [], recarrega = true, dias = 400 }) {
  let vence = validade, servido = validade, novas = 0; const quedas = [];
  for (let h = 0; h < dias * 24; h++) {
    const d = h / 24;
    if (d >= servido) { if (!quedas.length || quedas.at(-1).ate !== h) quedas.push({ de: h, ate: h + 1 }); else quedas.at(-1).ate = h + 1; }
    if (h && h % cada === 0 && vence - d <= faltando && !pane.some(([a, b]) => d >= a && d < b)) { vence = d + validade; novas++; if (recarrega) servido = vence; }
  }
  return { quedas, novas };
}
