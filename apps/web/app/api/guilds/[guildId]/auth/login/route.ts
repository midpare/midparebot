import { NextResponse } from 'next/server';
import {
  createGuildAuthToken,
  guildAuthCookieName,
} from '@/lib/guildAuth';

type Params = {
  params: Promise<{
    guildId: string;
  }>;
};

export async function POST(req: Request, { params }: Params) {
  const { guildId } = await params;
  const { password } = await req.json();

  const adminPassword = process.env.MIDPARE_ADMIN_PASSWORD;

  if (!adminPassword) {
    return NextResponse.json(
      { message: 'MIDPARE_ADMIN_PASSWORD is not defined' },
      { status: 500 }
    );
  }

  if (password !== adminPassword) {
    return NextResponse.json(
      { message: '비밀번호가 올바르지 않습니다.' },
      { status: 401 }
    );
  }

  const token = createGuildAuthToken(guildId);

  const res = NextResponse.json({
    ok: true,
  });

  res.cookies.set(guildAuthCookieName(guildId), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 60 * 60 * 12,
  });

  return res;
}