# NJ Transit

Next trains and delays at New Jersey stations (NJ Transit rail), read from the NJ Transit cloud API. United States only.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **NJ Transit** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Create a free account on the [NJ Transit developer portal](https://developer.njtransit.com) and request access to the rail data API.
2. Open the **Configuration** tab and enter the **username** and **password** of that account.
3. Enter the **station codes** to follow, separated by commas (for example `NY` for New York Penn, `NP` for Newark Penn, `TR` for Trenton).
4. Choose the **refresh interval** (60 s minimum, 300 s by default: the NJ Transit API limits the number of requests).
5. Save, then press **Test the NJ Transit connection**.

## Devices

Each station becomes a device with four read-only features: minutes before the next departure, its delay in minutes, its destination and its track. Cancelled trains are skipped.

## Scenes and dashboards

- **Triggers**: _Train delayed_ and _Train cancelled_, with a station filter and the variables `station_code`, `train`, `destination` (and `delay_minutes`). A delay is announced once per train, again if it grows by 5 minutes or more. The first read after a start is a baseline and sends no event.
- **Actions**: _Refresh departures_ (output `stations`) and _Get the next departure_ (outputs `found`, `minutes`, `delay_minutes`, `destination`, `track`).
- **Widget** _Next trains_: next departure, destination and track of each station, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-nj-transit/issues).
