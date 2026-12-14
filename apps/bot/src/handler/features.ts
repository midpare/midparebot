import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MidpareClient } from '../structures/Client.js';
import { Utils } from '../structures/Utils.js';

type FeatureRegistrar = (client: MidpareClient) => void | Promise<void>;

export default async function registerFeatures(client: MidpareClient): Promise<void> {
  const featureFiles: string[] = [];
  const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
  Utils.getPath(featureFiles, path.join(currentDirectory, '../features'));

  const entrypoints = featureFiles.filter(file => path.parse(file).name === 'index');
  for (const entrypoint of entrypoints) {
    const register = (await import(entrypoint)).default as FeatureRegistrar | undefined;
    if (typeof register === 'function')
      await register(client);
  }

  console.log(`Successfully registered ${entrypoints.length} feature modules!`);
}