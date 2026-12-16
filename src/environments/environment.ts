export const environment = {
  production: false,
  // Replace with your API gateway/BFF URL when the backend is available.
  // apiBaseUrl: 'http://localhost:8000'
  apiBaseUrl: '/api',
  // price of 1 kWh for the cost estimate; the contract leaves the tariff to the UI
  tariffEurPerKwh: 0.2
};
