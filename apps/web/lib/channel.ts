export type Channel = {
  id: string;
  name: string;
  type: number;
  typeName: 'text' | 'voice' | 'other';
  parentId: string | null;
};

export async function getChannels(guildId: string): Promise<Channel[]> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/channels`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
    let message = `HTTP ${res.status} ${res.statusText}: Failed to fetch channels`;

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

