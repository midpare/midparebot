type Params = {
  params: Promise<{
    guildId: string;
  }>;
};


export async function GET(req: Request, { params }: Params) {
  const { guildId } = await params;

  const res = await fetch(`${process.env.BOT_API_URL}/guilds/${guildId}/channels`, {
    cache: 'no-store'
  });

  const data = await res.json();

  return Response.json(data, {
    status: res.status,
  });
}