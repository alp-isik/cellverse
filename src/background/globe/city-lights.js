// The city lights on the night side of the Globe view: big cities with their latitude, longitude and
// about how many million people live in the city and its suburbs. A short list written by hand, so the
// numbers are rough. The plan is to build a longer list from Natural Earth's populated places
// (public domain) with a tool, like the world map.

// prettier-ignore
export const CITY_LIGHTS = [
  // East Asia
  ["Tokyo", 35.68, 139.69, 37], ["Osaka", 34.69, 135.5, 19], ["Nagoya", 35.18, 136.91, 9.5],
  ["Fukuoka", 33.59, 130.4, 5.5], ["Seoul", 37.57, 126.98, 25], ["Busan", 35.18, 129.08, 3.4],
  ["Shanghai", 31.23, 121.47, 29], ["Beijing", 39.9, 116.4, 21], ["Chongqing", 29.56, 106.55, 17],
  ["Guangzhou", 23.13, 113.26, 14], ["Shenzhen", 22.54, 114.06, 13], ["Hong Kong", 22.32, 114.17, 7.5],
  ["Tianjin", 39.34, 117.36, 14], ["Chengdu", 30.57, 104.07, 9.5], ["Nanjing", 32.06, 118.8, 9.4],
  ["Wuhan", 30.59, 114.31, 8.6], ["Xi'an", 34.34, 108.94, 8.6], ["Hangzhou", 30.27, 120.16, 8],
  ["Suzhou", 31.3, 120.59, 7], ["Shenyang", 41.8, 123.43, 7.5], ["Harbin", 45.8, 126.53, 6.5],
  ["Qingdao", 36.07, 120.38, 6], ["Dalian", 38.91, 121.6, 5.5], ["Jinan", 36.65, 117.12, 5.5],
  ["Zhengzhou", 34.75, 113.63, 7], ["Changsha", 28.23, 112.94, 5.6], ["Kunming", 25.04, 102.71, 5],
  ["Lanzhou", 36.06, 103.83, 3.5], ["Urumqi", 43.83, 87.62, 4], ["Taipei", 25.03, 121.57, 7],
  // South and Southeast Asia
  ["Delhi", 28.61, 77.21, 32], ["Mumbai", 19.08, 72.88, 21], ["Kolkata", 22.57, 88.36, 15],
  ["Bangalore", 12.97, 77.59, 13], ["Chennai", 13.08, 80.27, 12], ["Hyderabad", 17.39, 78.49, 10.5],
  ["Ahmedabad", 23.02, 72.57, 8.5], ["Pune", 18.52, 73.86, 7], ["Surat", 21.17, 72.83, 7.5],
  ["Jaipur", 26.91, 75.79, 4], ["Lucknow", 26.85, 80.95, 3.9], ["Dhaka", 23.81, 90.41, 23],
  ["Karachi", 24.86, 67.01, 17], ["Lahore", 31.55, 74.34, 14], ["Kabul", 34.53, 69.17, 4.5],
  ["Colombo", 6.93, 79.86, 2.5], ["Kathmandu", 27.72, 85.32, 1.5], ["Bangkok", 13.76, 100.5, 11],
  ["Yangon", 16.84, 96.17, 5.5], ["Hanoi", 21.03, 105.85, 8], ["Ho Chi Minh City", 10.82, 106.63, 9],
  ["Phnom Penh", 11.56, 104.92, 2.3], ["Kuala Lumpur", 3.14, 101.69, 8.4], ["Singapore", 1.35, 103.82, 6],
  ["Jakarta", -6.21, 106.85, 11], ["Bandung", -6.92, 107.62, 2.6], ["Surabaya", -7.25, 112.75, 3],
  ["Medan", 3.59, 98.67, 2.4], ["Manila", 14.6, 120.98, 15], ["Cebu", 10.32, 123.89, 1],
  // West and Central Asia
  ["Tehran", 35.69, 51.39, 9.5], ["Baghdad", 33.31, 44.36, 7.5], ["Riyadh", 24.71, 46.68, 7.5],
  ["Jeddah", 21.49, 39.19, 4.7], ["Dubai", 25.2, 55.27, 3.5], ["Tel Aviv", 32.08, 34.78, 4],
  ["Istanbul", 41.01, 28.98, 16], ["Ankara", 39.93, 32.86, 5.5], ["Tashkent", 41.3, 69.24, 2.9],
  ["Almaty", 43.24, 76.89, 2],
  // Europe
  ["Moscow", 55.76, 37.62, 12.6], ["Saint Petersburg", 59.93, 30.34, 5.5], ["London", 51.51, -0.13, 9.6],
  ["Paris", 48.86, 2.35, 11], ["Madrid", 40.42, -3.7, 6.7], ["Barcelona", 41.39, 2.17, 5.6],
  ["Berlin", 52.52, 13.4, 4.5], ["Ruhr", 51.46, 7.01, 5], ["Hamburg", 53.55, 9.99, 3.3],
  ["Munich", 48.14, 11.58, 2.9], ["Rome", 41.9, 12.5, 4.3], ["Milan", 45.46, 9.19, 4.3],
  ["Athens", 37.98, 23.73, 3.6], ["Kyiv", 50.45, 30.52, 3], ["Warsaw", 52.23, 21.01, 3.1],
  ["Vienna", 48.21, 16.37, 2.9], ["Budapest", 47.5, 19.04, 3], ["Bucharest", 44.43, 26.1, 2.2],
  ["Amsterdam", 52.37, 4.9, 2.5], ["Brussels", 50.85, 4.35, 2.1], ["Lisbon", 38.72, -9.14, 2.9],
  ["Stockholm", 59.33, 18.07, 2.4], ["Copenhagen", 55.68, 12.57, 2.1], ["Oslo", 59.91, 10.75, 1.6],
  ["Helsinki", 60.17, 24.94, 1.5], ["Dublin", 53.35, -6.26, 2], ["Manchester", 53.48, -2.24, 2.8],
  ["Birmingham", 52.49, -1.89, 2.9], ["Glasgow", 55.86, -4.25, 1.7], ["Minsk", 53.9, 27.56, 2],
  ["Reykjavik", 64.15, -21.94, 0.24], ["Novosibirsk", 55.01, 82.93, 1.6], ["Yekaterinburg", 56.84, 60.61, 1.5],
  // Africa
  ["Cairo", 30.04, 31.24, 22], ["Alexandria", 31.2, 29.92, 5.5], ["Lagos", 6.52, 3.38, 16],
  ["Kano", 12, 8.52, 4], ["Kinshasa", -4.44, 15.27, 17], ["Luanda", -8.84, 13.23, 9],
  ["Khartoum", 15.5, 32.56, 6], ["Addis Ababa", 9.03, 38.74, 5], ["Nairobi", -1.29, 36.82, 5],
  ["Dar es Salaam", -6.79, 39.21, 7.5], ["Johannesburg", -26.2, 28.05, 6], ["Cape Town", -33.92, 18.42, 4.8],
  ["Abidjan", 5.36, -4.01, 5.5], ["Accra", 5.6, -0.19, 2.6], ["Dakar", 14.72, -17.47, 3.3],
  ["Casablanca", 33.57, -7.59, 4], ["Algiers", 36.75, 3.06, 3],
  // North America
  ["New York", 40.71, -74.01, 18.8], ["Los Angeles", 34.05, -118.24, 12.5], ["Chicago", 41.88, -87.63, 9.4],
  ["Dallas", 32.78, -96.8, 7.6], ["Houston", 29.76, -95.37, 7.1], ["Washington", 38.91, -77.04, 6.3],
  ["Philadelphia", 39.95, -75.17, 6.2], ["Miami", 25.76, -80.19, 6.1], ["Atlanta", 33.75, -84.39, 6.1],
  ["San Francisco", 37.77, -122.42, 6.7], ["Boston", 42.36, -71.06, 4.9], ["Phoenix", 33.45, -112.07, 4.9],
  ["Seattle", 47.61, -122.33, 4], ["Detroit", 42.33, -83.05, 4.3], ["Minneapolis", 44.98, -93.27, 3.7],
  ["Denver", 39.74, -104.99, 3], ["Las Vegas", 36.17, -115.14, 2.3], ["Anchorage", 61.22, -149.9, 0.4],
  ["Honolulu", 21.31, -157.86, 1], ["Toronto", 43.65, -79.38, 6.3], ["Montreal", 45.5, -73.57, 4.3],
  ["Vancouver", 49.28, -123.12, 2.6], ["Mexico City", 19.43, -99.13, 22], ["Guadalajara", 20.67, -103.35, 5.3],
  ["Monterrey", 25.69, -100.32, 5.3], ["Puebla", 19.04, -98.21, 3], ["Tijuana", 32.51, -117.04, 2.2],
  ["Havana", 23.11, -82.37, 2.1], ["Santo Domingo", 18.49, -69.93, 3.5],
  // South America
  ["Sao Paulo", -23.55, -46.63, 22], ["Rio de Janeiro", -22.91, -43.17, 14], ["Belo Horizonte", -19.92, -43.94, 6],
  ["Brasilia", -15.79, -47.88, 4.8], ["Salvador", -12.97, -38.5, 3.9], ["Recife", -8.05, -34.88, 4],
  ["Fortaleza", -3.73, -38.53, 4], ["Porto Alegre", -30.03, -51.23, 4.3], ["Curitiba", -25.43, -49.27, 3.7],
  ["Manaus", -3.12, -60.02, 2.3], ["Buenos Aires", -34.6, -58.38, 15], ["Cordoba", -31.42, -64.18, 1.6],
  ["Montevideo", -34.9, -56.16, 1.8], ["Asuncion", -25.26, -57.58, 2.3], ["Santiago", -33.45, -70.67, 6.9],
  ["Lima", -12.05, -77.04, 11], ["Bogota", 4.71, -74.07, 11], ["Medellin", 6.24, -75.58, 4],
  ["Caracas", 10.48, -66.9, 3], ["Quito", -0.18, -78.47, 2], ["Guayaquil", -2.17, -79.92, 3],
  ["La Paz", -16.49, -68.12, 2],
  // Oceania
  ["Sydney", -33.87, 151.21, 5.3], ["Melbourne", -37.81, 144.96, 5.2], ["Brisbane", -27.47, 153.03, 2.6],
  ["Perth", -31.95, 115.86, 2.1], ["Auckland", -36.85, 174.76, 1.7],
];
