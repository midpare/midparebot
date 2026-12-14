import { Events, REST, Routes } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';

export default async function (client: MidpareClient): Promise<void> {
  client.once(Events.ClientReady, async () => {
    try {
      const commands = [...client.context.registries.commands.values()].map(({ aliases, category, usage, execute, ...command }) => command);
      const applicationId = client.user?.id;
      if (!applicationId)
        throw new Error('Discord application is unavailable during command registration');

      const rest = new REST().setToken(client.token ?? '');
      const registeredCommands = await rest.put(Routes.applicationCommands(applicationId), { body: commands });
      if (Array.isArray(registeredCommands))
        console.log(`Successfully set up ${registeredCommands.length} commands!`);
    } catch (error) {
      console.error('Failed to register Discord commands:', error);
    }
  });
}
