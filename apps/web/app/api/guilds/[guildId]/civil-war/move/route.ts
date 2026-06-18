import { NextResponse } from 'next/server';

type Params = {
  params: Promise<{
    guildId: string;
  }>;
};

export async function POST(req: Request, { params }: Params) {
  const { guildId } = await params;
  const body = await req.json();
  console.log(body);

  const res = await fetch(
    `${process.env.BOT_API_URL}/guilds/${guildId}/civil-war/move`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  console.log()
  const data = await res.json();

  return NextResponse.json(data, {
    status: res.status,
  });
}