import { MidpareClient } from '../../structures/Client.js';
import { registerFeature } from '../registerFeature.js';

export default async function registerShop(client: MidpareClient): Promise<void> {
  await registerFeature(client, import.meta.url);
}
