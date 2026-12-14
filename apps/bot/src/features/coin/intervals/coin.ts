import { Interval } from '../../../managers/Interval.js';

export default new Interval({
  execute: async (client) => {
    const res = await fetch('https://api.upbit.com/v1/market/all', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })

    const allCoin = await res.json();
    for (const coin of allCoin) {
      if (coin.market.startsWith('KRW')) {
        const coinName = coin.korean_name;
        const market = coin.market;
        client.context.features.coin.set(coinName, market);
      }
    }
  },
  interval: '1d',
  immediate: true,
});
