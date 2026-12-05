# What should I wear? ☂️🧥

A friendly weather app that **never shows numbers**. It shows a picture of someone dressed for the day, with the day's sky behind them: sunny, cloudy, rainy, snowy, stormy, foggy or windy.

## How it decides

- **Only the daytime counts (10am–8pm).** Rain at 6am or 11pm won't get you an umbrella if midday is dry. After 8pm the app switches to tomorrow automatically.
- **It uses "feels like", not the thermometer.** It reads Open-Meteo's *apparent temperature*, which already includes wind chill and humidity. The outfit is picked for the cooler part of the day (lower quartile), so one chilly hour won't put you in a parka.

| Feels like      | Outfit                                 |
| --------------- | -------------------------------------- |
| 21 °C and above | T-shirt (and shorts unless it's wet)   |
| 16 to 21 °C     | Long sleeves                           |
| 11 to 16 °C     | Sweater                                |
| 5 to 11 °C      | Light jacket                           |
| −3 to 5 °C      | Heavy coat, hat and scarf              |
| below −3 °C     | Parka with the hood up, and mittens    |

- **Extras:** an umbrella and rain boots if any daytime hour is likely to be properly wet, warm boots for snow, a scarf and flapping hair when it's windy, sunglasses on sunny days, and a sun hat when it's hot.

These thresholds live in `src/outfit.ts` and are easy to tweak.

## Run it

```sh
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

Open `http://localhost:5173/?gallery` to see every outfit and sky side by side.

Weather data: [Open-Meteo](https://open-meteo.com) (free, no API key).
