import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command } from '../managers/Command.js';
import { Interaction } from '../managers/Interaction.js';
import { Interval } from '../managers/Interval.js';
import { MidpareClient } from '../structures/Client.js';
import { Utils } from '../structures/Utils.js';

export async function registerFeature(client: MidpareClient, featureUrl: string): Promise<void> {
  const featureDirectory = path.dirname(fileURLToPath(featureUrl));
  const registries = client.context.registries;

  for (const [directoryName, register] of [
    ['commands', registerCommand],
    ['interactions', registerInteraction],
    ['intervals', registerInterval],
  ] as const) {
    const sourceDirectory = path.join(featureDirectory, directoryName);
    if (!fs.existsSync(sourceDirectory))
      continue;

    const files: string[] = [];
    Utils.getPath(files, sourceDirectory);
    for (const filePath of files)
      await register(client, filePath);
  }
}

async function registerCommand(client: MidpareClient, filePath: string): Promise<void> {
  const command = (await import(filePath)).default;
  if (!(command instanceof Command))
    return;
  if (client.context.registries.commands.has(command.name))
    throw new Error(`Duplicate command name: ${command.name} in ${filePath}`);
  client.context.registries.commands.set(command.name, command);
}

async function registerInteraction(client: MidpareClient, filePath: string): Promise<void> {
  const interaction = (await import(filePath)).default;
  if (!(interaction instanceof Interaction))
    return;
  if (client.context.registries.interactions.has(interaction.name))
    throw new Error(`Duplicate interaction name: ${interaction.name} in ${filePath}`);
  client.context.registries.interactions.set(interaction.name, interaction);
}

async function registerInterval(client: MidpareClient, filePath: string): Promise<void> {
  const interval = (await import(filePath)).default;
  if (interval instanceof Interval)
    client.context.registries.intervals.push(interval);
}
