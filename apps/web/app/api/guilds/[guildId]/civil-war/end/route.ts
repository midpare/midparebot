import { NextResponse } from 'next/server';

type Params = {
  params: Promise<{
    guildId: string;
  }>;
};

export async function POST(req: Request, { params }: Params) {
  const { guildId } = await params;
  const body = await req.json();

  const botApiUrl = process.env.BOT_API_URL;

  if (!botApiUrl) {
    return NextResponse.json(
      {
        message: 'BOT_API_URL이 설정되지 않았습니다.',
      },
      { status: 500 }
    );
  }

  const res = await fetch(
    `${botApiUrl}/guilds/${guildId}/civil-war/end`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  const data = await res.json();

  return NextResponse.json(data, {
    status: res.status,
  });
}