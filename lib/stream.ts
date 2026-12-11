import { secreto } from "./entorno";

// Cloudflare Stream. Los videos de la academia piden URL firmada: cada vez que un alumno abre una lección,
// el servidor firma un token que vence en 3 horas con la llave de firma de la cuenta.
// La llave vive solo en los secretos del Worker (STREAM_KEY_ID y STREAM_JWK); la crea el proceso
// .github/workflows/stream-llave.yml sin que pase por el chat ni por el repo.
// Mientras no exista la llave, se usa el ID del video tal cual (solo funciona si el video aún no pide firma).

export const STREAM_HOST = "https://customer-63t785d7ubxl4s0v.cloudflarestream.com";
const VIGENCIA = 3 * 60 * 60;

const b64url = (bytes: Uint8Array) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const txt = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

let llaveCache: { kid: string; key: CryptoKey } | null = null;

async function llave(): Promise<{ kid: string; key: CryptoKey } | null> {
  if (llaveCache) return llaveCache;
  const kid = secreto("STREAM_KEY_ID");
  const jwkB64 = secreto("STREAM_JWK");
  if (!kid || !jwkB64) return null;
  const jwk = JSON.parse(atob(jwkB64)) as JsonWebKey;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  llaveCache = { kid, key };
  return llaveCache;
}

// Devuelve lo que va en la URL en lugar del ID: el token firmado o, sin llave, el ID.
export async function tokenDe(uid: string): Promise<string> {
  const k = await llave();
  if (!k) return uid;
  const ahora = Math.floor(Date.now() / 1000);
  const cabeza = txt({ alg: "RS256", kid: k.kid });
  const cuerpo = txt({ sub: uid, kid: k.kid, nbf: ahora - 60, exp: ahora + VIGENCIA });
  const firma = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k.key, new TextEncoder().encode(`${cabeza}.${cuerpo}`));
  return `${cabeza}.${cuerpo}.${b64url(new Uint8Array(firma))}`;
}

export const VIGENCIA_TOKEN = VIGENCIA;

export function duracionTexto(seg: number): string {
  const h = Math.floor(seg / 3600);
  const m = Math.round((seg % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

export function reloj(seg: number): string {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = Math.floor(seg % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
