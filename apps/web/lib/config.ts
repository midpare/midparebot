import { GuildType } from '@midparebot/db';

export async function getConfig(guildId: string): Promise<GuildType> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/config`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
        let message = `HTTP ${res.status} ${res.statusText}: Failed to to fetch guild config `;

    try {
      const data = await res.json();

      if (data?.message) {
        message = data.message;
      } else if (data?.error) {
        message = data.error;
      }
    } catch {

    }

    throw new Error(message);
  }

  return res.json();
}