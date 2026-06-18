import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12시간

type GuildSessionPayload = {
  guildId: string;
  exp: number;
};

function getSecret() {
  const secret = process.env.MIDPARE_AUTH_SECRET;

  if (!secret) {
    throw new Error('MIDPARE_AUTH_SECRET is not defined');
  }

  return secret;
}

function base64url(input: string) {
  return Buffer.from(input).toString('base64url');
}

function sign(value: string) {
  return createHmac('sha256', getSecret()).update(value).digest('base64url');
}

export function guildAuthCookieName(guildId: string) {
  return `midpare_guild_${guildId}_auth`;
}

export function createGuildAuthToken(guildId: string) {
  const payload: GuildSessionPayload = {
    guildId,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };

  const encodedPayload = base64url(JSON.stringify(payload));
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifyGuildAuthToken(token: string | undefined, guildId: string) {
  if (!token) {
    return false;
  }

  const [encodedPayload, signature] = token.split('.');

  if (!encodedPayload || !signature) {
    return false;
  }

  const expectedSignature = sign(encodedPayload);

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }

  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return false;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString()
    ) as GuildSessionPayload;

    if (payload.guildId !== guildId) {
      return false;
    }

    if (payload.exp < Date.now()) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function hasGuildAuth(guildId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(guildAuthCookieName(guildId))?.value;

  return verifyGuildAuthToken(token, guildId);
}