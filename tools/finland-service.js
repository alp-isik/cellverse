// Asks Fintraffic / digitraffic.fi (CC BY 4.0) about its road cameras, for the scripts beside it. It waits 1.1 seconds before each
// question, because the service allows 60 requests a minute. It keeps the answers in tools/data/, so a second run asks only for what
// is new: delete that folder for new answers.
import fs from "node:fs/promises";

const SERVICE = "https://tie.digitraffic.fi/api/weathercam/v1/stations";
const ANSWERS = new URL("data/stations/", import.meta.url);
const LISTS = new URL("data/finland-lists/", import.meta.url);
const WAIT_MS = 1100;

async function ask(address, file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  }
  const response = await fetch(address);
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  const answer = await response.json();
  await fs.mkdir(new URL(".", file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(answer));
  return answer;
}

export function askStation(id) {
  return ask(`${SERVICE}/${id}`, new URL(`${id}.json`, ANSWERS));
}

// All stations, each with its views and nothing about the road.
export function askStations() {
  return ask(SERVICE, new URL("stations.json", LISTS));
}

// The time of the newest picture of each view.
export function askPictureTimes() {
  return ask(`${SERVICE}/data`, new URL("times.json", LISTS));
}
