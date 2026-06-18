export async function GET() {
  const res = await fetch(`${process.env.BOT_API_URL}/guilds`, {
    cache: 'no-store'
  });
  
  const data = await res.json();

  return Response.json(data);
}