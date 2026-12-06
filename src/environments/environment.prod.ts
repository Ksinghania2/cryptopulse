declare global {
  interface Window {
    CRYPTOPULSE_API_URL?: string;
  }
}

export const environment = {
  production: true,
  javaUrl: window.CRYPTOPULSE_API_URL || '/api',
  binanceUrl: 'https://api.binance.com/api/v3/ticker/24hr',
};