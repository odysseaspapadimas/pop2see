export const getWeather = async ({ location }: { location: string }) => {
  const geoResult = await fetch(
    `http://api.openweathermap.org/geo/1.0/direct?q=${location}&limit=1&appid=${process.env.WEATHER_API_KEY}`
  );

  const geoData = await geoResult.json();

  if (!geoData.length) {
    throw new Error("No location found");
  }

  const {
    lat,
    lon,
  }: {
    lat: number;
    lon: number;
    local_names: { [key: string]: string };
    country: string;
  } = geoData[0];

  const weatherResult = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`
  );

  const weatherData = await weatherResult.json();
console.log(weatherData, "weatherData")
  return {
    temp: weatherData.main.temp,
    weather: weatherData.weather[0].main,
  };
};
