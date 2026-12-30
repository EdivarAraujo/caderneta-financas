/** Lê o arquivo como UTF-8; se houver caracteres inválidos, tenta Windows-1252 (comum em OFX de bancos BR). */
export function decodeBuffer(buf: Buffer): string {
  let text = buf.toString('utf8');
  if (text.includes('\uFFFD')) {
    text = new TextDecoder('windows-1252').decode(buf);
  }
  return text.replace(/^\uFEFF/, '');
}
