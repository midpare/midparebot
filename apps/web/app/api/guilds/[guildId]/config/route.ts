import { connectDB, GuildModel } from "@midparebot/db"

type Params = {
  params: Promise<{
    guildId: string
  }>
}

export async function GET(req: Request, { params }: Params) {
  const { guildId } = await params;
  await connectDB(process.env.MONGO_DB_URL);

  const guild = await GuildModel.findOne({ id: guildId });

  return Response.json(guild);
}
