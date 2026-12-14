import { connectDB, GuildModel } from "@midparebot/db"

type Params = {
  params: Promise<{
    guildId: string
  }>
}

export async function GET(req: Request, { params }: Params) {
  const { guildId } = await params;

  try {
    await connectDB(process.env.MONGO_DB_URL);
    const guild = await GuildModel.findOne({ id: guildId });

    if (!guild)
      return Response.json({ error: "Guild configuration not found" }, { status: 404 });

    return Response.json(guild);
  } catch (error) {
    console.error(`Failed to load guild configuration for ${guildId}:`, error);
    return Response.json({ error: "Failed to load guild configuration" }, { status: 500 });
  }
}
