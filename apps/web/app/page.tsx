import Link from 'next/link';
import { redirect } from 'next/navigation';

type Guild = {
  id: string;
  name: string;
  iconURL: string | null;
  memberCount: number;
};

async function getGuilds(): Promise<Guild[]> {
  const res = await fetch('http://localhost:3000/api/guilds', {
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error('Failed to fetch guilds');
  }

  return res.json();
}

export default async function HomePage() {
  redirect(`/guilds/1372970709730594957`);
  const guilds = await getGuilds();

  return (
    <main style={{ padding: 24 }}>
      <h1>Midpare Bot 관리</h1>

      <h2>서버 선택</h2>

      <ul>
        {guilds.map(guild => (
          <li key={guild.id}>
            <Link href={`/guilds/${guild.id}`}>
              {guild.name} ({guild.memberCount})
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}