import { connectDB, GuildModel } from "@midparebot/db"

type Params = {
  params: Promise<{
    guildId: string
  }>
}

export async function GET(req: Request, { params }: Params) {
  const { guildId } = await params;
  console.log(1);
  await connectDB(process.env.MONGO_DB_URL);

  console.log(2);
  const guild = await GuildModel.findOne({ id: guildId });

  console.log(3);
  return Response.json(guild);
}
