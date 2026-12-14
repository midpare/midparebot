import { MidpareClient } from '../../structures/Client.js';
import { registerFeature } from '../registerFeature.js';

export default async function registerAdmin(client: MidpareClient): Promise<void> {
  await registerFeature(client, import.meta.url);
}
