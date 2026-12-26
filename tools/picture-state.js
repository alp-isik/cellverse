// Asks each picture camera, and says which ones show nothing. A camera fails here for the same reasons as in
// src/data/camera-pictures.js. What needs the pixels (a black picture, a white card) shows in two other ways: the source says it in its
// list, or some of its cameras send the very same bytes.
import { createHash } from "node:crypto";
import { findPictureInPage } from "../src/data/page-picture.js";
import { isPicture, readWidth } from "./picture-size.js";

const ANSWER_MS = 15000;
const MOST_AT_ONCE = 4;
// After so many questions in a row without an answer a host is left alone.
const MOST_SILENT = 20;
// Two cameras can stand in the list twice, but no three real pictures are the same.
const LEAST_SAME = 3;
// The host says: not now. As no answer at all.
const NOT_NOW = [429, 503];

const SILENT = { problem: "does not answer", isSilent: true };

const get = (address, method = "GET") =>
  fetch(address, { method, signal: AbortSignal.timeout(ANSWER_MS) });

async function askJson(address) {
  const response = await get(address);
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  return response.json();
}

// The sources that tell the state of all cameras in one answer. Each gives the addresses of the ones that are down.
async function findDownInNorway(cameras) {
  const withSign = cameras.filter(({ downSign }) => downSign !== undefined);
  if (withSign.length === 0) {
    return [];
  }
  // The page of one camera, without the words that choose it, is the list of all.
  const page = new URL(withSign[0].downSign.page);
  page.searchParams.delete("CQL_FILTER");
  const { features } = await askJson(page);
  const texts = new Map(features.map((one) => [one.properties.cameraId, JSON.stringify(one)]));
  return withSign
    .filter(({ downSign }) => {
      const [, number] = downSign.page.match(/cameraId='(.+)'/);
      return texts.get(number)?.includes(downSign.words);
    })
    .map(({ id }) => id);
}

const DRIVE_BC = /^https:\/\/www\.drivebc\.ca\/images\/(\d+)\.jpg$/;
async function findDownInBritishColumbia(cameras) {
  const numbers = cameras
    .map(({ id, fullPicture }) => [id, fullPicture.match(DRIVE_BC)?.[1]])
    .filter(([, number]) => number !== undefined);
  if (numbers.length === 0) {
    return [];
  }
  const list = await askJson("https://www.drivebc.ca/api/webcams/");
  const off = new Set(list.filter((one) => one.is_on === false).map((one) => String(one.id)));
  return numbers.filter(([, number]) => off.has(number)).map(([id]) => id);
}

async function findDownInLists(cameras) {
  // Without such a list the pictures tell what they can.
  const answers = await Promise.allSettled([
    findDownInNorway(cameras),
    findDownInBritishColumbia(cameras),
  ]);
  return new Set(answers.flatMap(({ value }) => value ?? []));
}

// The small copy does not say when the picture was taken. When the app needs to know that, the head of the full picture says it, and
// the picture itself stays there.
const isHeadEnough = ({ isImageOnly, smallPicture }) => !isImageOnly && smallPicture !== null;
const getAddress = (camera) =>
  isHeadEnough(camera) ? camera.fullPicture : (camera.smallPicture ?? camera.fullPicture);

async function askPicture(camera) {
  const address = getAddress(camera);
  const response = await get(address, isHeadEnough(camera) ? "HEAD" : "GET");
  if (!camera.isNamedInPage || !response.ok) {
    return response;
  }
  const newest = findPictureInPage(await response.text(), camera);
  return newest === null ? null : get(new URL(newest, address));
}

function findProblem(camera, bytes) {
  if (!isPicture(bytes)) {
    return "sends no picture";
  }
  const isCard = camera.cardWidth !== undefined && readWidth(bytes) === camera.cardWidth;
  return isCard ? "sends its notice" : null;
}

// Gives { problem, isSilent, mark }. mark: the same for two pictures with the same bytes. Gives null when only a browser can tell.
async function lookAt(camera) {
  try {
    const response = await askPicture(camera);
    if (response === null) {
      return { problem: "names no picture" };
    }
    // Read to its end in any case, so the connection is free for the next question.
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!response.ok) {
      return { problem: `answers ${response.status}`, isSilent: NOT_NOW.includes(response.status) };
    }
    if (!camera.isImageOnly && !response.headers.has(camera.timeHeader ?? "last-modified")) {
      return { problem: "has no time" };
    }
    if (isHeadEnough(camera)) {
      return { problem: null };
    }
    const mark = createHash("sha1").update(bytes).digest("hex");
    return { problem: findProblem(camera, bytes), mark };
  } catch (error) {
    // The host does not send all of its certificates. A browser finds the missing one by itself, and Node does not.
    if (error.cause?.code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE") {
      return null;
    }
    return SILENT;
  }
}

// Asks some cameras of one host, and gives true when the host stopped to answer.
async function askAll(cameras, seen) {
  const left = [...cameras];
  let silentInRow = 0;
  const work = async () => {
    while (left.length > 0 && silentInRow < MOST_SILENT) {
      const camera = left.shift();
      const look = await lookAt(camera);
      if (look !== null) {
        seen.set(camera.id, look);
        silentInRow = look.isSilent ? silentInRow + 1 : 0;
      }
    }
  };
  await Promise.all(Array.from({ length: MOST_AT_ONCE }, work));
  return silentInRow >= MOST_SILENT;
}

// Gives what it saw of the cameras of one host, by their ids.
async function lookAtHost(cameras) {
  const seen = new Map();
  const hasStopped = await askAll(cameras, seen);
  const looks = [...seen.values()];
  if (hasStopped && looks.every(({ isSilent }) => isSilent)) {
    return new Map(cameras.map(({ id }) => [id, SILENT]));
  }
  // It has had enough of us, so its silence says nothing about a camera.
  if (hasStopped) {
    return new Map([...seen].filter(([, { isSilent }]) => !isSilent));
  }
  return seen;
}

// Marks that three or more cameras share: the notice of a source, or a black picture.
function findNotices(looks) {
  const counts = new Map();
  for (const { mark } of looks) {
    counts.set(mark, (counts.get(mark) ?? 0) + 1);
  }
  counts.delete(undefined);
  return new Set([...counts].filter(([, count]) => count >= LEAST_SAME).map(([mark]) => mark));
}

// Gives a Map with the problem of each camera, or null when it works. A camera that nobody can judge now is not in it.
export async function lookAtPictures(cameras) {
  const down = await findDownInLists(cameras);
  const hosts = Map.groupBy(
    cameras.filter(({ id }) => !down.has(id)),
    (camera) => new URL(getAddress(camera)).host,
  );
  const answers = await Promise.all([...hosts.values()].map(lookAtHost));
  const seen = new Map(answers.flatMap((answer) => [...answer]));
  // A busy source drops a question now and then, and some take a picture away for a moment when a new one comes. So who failed gets a
  // second question, after all others. Not when most cameras of the host failed.
  await Promise.all(
    [...hosts.values()].map(async (group) => {
      const failed = group.filter(({ id }) => seen.get(id)?.problem);
      if (failed.length <= group.length / 2) {
        await askAll(failed, seen);
      }
    }),
  );
  const notices = findNotices(seen.values());
  return new Map([
    ...[...down].map((id) => [id, "is down, says its source"]),
    ...[...seen].map(([id, { problem, mark }]) => [
      id,
      problem ?? (notices.has(mark) ? "sends the same picture as others" : null),
    ]),
  ]);
}
