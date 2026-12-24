import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { getInstagramImageUrls, getInstagramStillUrl, getInstagramVideoUrl } from "./instagram";
import { getFirstPageImageUrl } from "./instagram-first-page-extraction";
import { openStoredVideo, parseByteRange, saveVideoStream } from "./media-storage";

// Instagram lists the film before its still.
const reel = {
  media_type: "VIDEO",
  media_product_type: "REELS",
  media_url: "https://cdn.example/film.mp4",
  permalink: "https://www.instagram.com/reel/abc/",
  thumbnail_url: "https://cdn.example/still.jpg"
};

test("a reel gives its still as the picture and its film as the video", () => {
  assert.equal(getInstagramStillUrl(reel), "https://cdn.example/still.jpg");
  assert.deepEqual(getInstagramImageUrls(reel, getInstagramStillUrl(reel)), ["https://cdn.example/still.jpg"]);
  assert.equal(getFirstPageImageUrl(reel), "https://cdn.example/still.jpg");
  assert.equal(getInstagramVideoUrl(reel), "https://cdn.example/film.mp4");
});

test("a reel with licensed music has no video, and a picture never has one", () => {
  assert.equal(getInstagramVideoUrl({ ...reel, media_url: undefined }), undefined);
  const picture = { media_type: "IMAGE", media_url: "https://cdn.example/picture.jpg" };
  assert.equal(getInstagramVideoUrl(picture), undefined);
  assert.equal(getInstagramStillUrl(picture), "https://cdn.example/picture.jpg");
});

test("a film inside a carousel is shown as its still", () => {
  const children = { data: [{ media_type: "IMAGE", media_url: "https://cdn.example/1.jpg" }, reel] };
  assert.deepEqual(getInstagramImageUrls({ media_type: "CAROUSEL_ALBUM", children }), ["https://cdn.example/1.jpg", "https://cdn.example/still.jpg"]);
});

test("parts of a video are answered as browsers ask for them", () => {
  assert.equal(parseByteRange(null, 100), undefined);
  assert.deepEqual(parseByteRange("bytes=0-", 100), { start: 0, end: 99 });
  assert.deepEqual(parseByteRange("bytes=10-19", 100), { start: 10, end: 19 });
  assert.deepEqual(parseByteRange("bytes=90-500", 100), { start: 90, end: 99 });
  assert.deepEqual(parseByteRange("bytes=-5", 100), { start: 95, end: 99 });
  assert.equal(parseByteRange("bytes=100-", 100), null);
});

test("only a whole MP4 of an accepted size is kept", async (context) => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "video-"));
  const before = { ...process.env };
  Object.assign(process.env, { MEDIA_UPLOAD_ROOT: folder, MEDIA_STORAGE_BACKEND: "filesystem", MEDIA_VIDEO_MAX_BYTES: "64" });
  context.after(async () => {
    process.env = before;
    await rm(folder, { recursive: true });
  });
  const save = (...pieces: string[]) => saveVideoStream({
    body: new Blob(pieces).stream(),
    fileName: "Reel One",
    folder: "instagram-video"
  });

  const stored = await save("\0\0\0 ftypisom", "the rest");
  assert.match(stored.url, /^\/media\/instagram-video\/[\d-]+\/reel-one-[\w-]+\.mp4$/);
  assert.equal(await readFile(path.join(folder, stored.storageKey), "latin1"), "\0\0\0 ftypisomthe rest");
  const { stream } = await openStoredVideo(stored.storageKey, "bytes=4-7");
  assert.equal(await new Response(stream).text(), "ftyp");

  await assert.rejects(save("<html>Not found</html>"), /not an MP4/);
  await assert.rejects(save("\0\0\0 ftypisom", "x".repeat(80)), /larger/);
  await assert.rejects(save("abc"), /empty/);
  const files = await readdir(path.dirname(path.join(folder, stored.storageKey)));
  assert.equal(files.length, 1, "nothing half-written stays behind");
});
