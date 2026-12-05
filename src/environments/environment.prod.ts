declare global {
  interface Window {
    CRYPTOPULSE_API_URL?: string;
  }
}

export const environment = {
  production: true,
  javaUrl: window.CRYPTOPULSE_API_URL || 'http://localhost:8081/api',
  binanceUrl: 'https://api.binance.com/api/v3/ticker/24hr',
};