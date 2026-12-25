/**
 * The entrance app from source, on a virtual tablet on this computer.
 *
 *   npm run kiosk                          build, start, then follow: every saved file and every push rebuilds it
 *   npm run kiosk -- --once                build and start, then stop
 *   npm run kiosk -- --fresh               also read the website again
 *   npm run kiosk -- open saint <slug>     go to a saint, or: open post <shortcode>
 *   npm run kiosk -- shot [file.png]       save what the screen shows
 *
 *   --no-window       a tablet without a window, for agents
 *   --device <serial> another device than the virtual tablet
 *
 * Needs Node and Android Studio, nothing else.
 */
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, watch, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const APP = "org.hindusaints.kiosk";
const TABLET = "hindu_saints_entrance";
const PORT = 5680;
const LOOK_FOR_PUSHES = 20_000;

const kiosk = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(kiosk);
const pack = path.join(kiosk, "app/src/pack/assets/pack");
const windows = process.platform === "win32";
const home = os.homedir();

const { values: options, positionals: [command, ...words] } = parseArgs({
  allowPositionals: true,
  options: {
    once: { type: "boolean" },
    fresh: { type: "boolean" },
    "no-window": { type: "boolean" },
    device: { type: "string" }
  }
});

const sdk = findSdk();
const adbPath = path.join(sdk, "platform-tools", windows ? "adb.exe" : "adb");
const serial = options.device ?? `emulator-${PORT}`;
const env = { ...process.env, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk, GIT_TERMINAL_PROMPT: "0" };

if (command === "open") await open(words);
else if (command === "shot") await shot(words[0]);
else if (command) stop(`Unknown: ${command}. Use "open" or "shot", or nothing to build and start.`);
else await develop();

async function develop() {
  env.JAVA_HOME = findJava();
  await Promise.all([preparePack(), options.device ? undefined : startTablet()]);
  if (!existsSync(path.join(pack, "museum.json"))) say(`The museum plan is missing, so the app shows no vitrines. It is private: ask the team for museum.json and put it into ${pack}`);
  const works = await buildAndStart();
  if (options.once) process.exit(works ? 0 : 1);
  await follow();
}

/** The archive, read from the public website. It stays on this computer and is not in the repository. */
async function preparePack() {
  if (existsSync(path.join(pack, "content.json")) && !options.fresh) return;
  if (!existsSync(path.join(root, "node_modules/sharp"))) {
    say("Installing the packages of this repository");
    await show(windows ? "npm.cmd" : "npm", ["ci"], root);
  }
  if (options.fresh) rmSync(path.join(kiosk, ".cache/pages"), { recursive: true, force: true });
  say("Collecting saints and pictures from the website. The first time takes several minutes");
  await show(process.execPath, [path.join(root, "node_modules/tsx/dist/cli.mjs"), "kiosk/content/build-pack.mts"], root);
}

async function startTablet() {
  if (await booted()) return;
  makeTablet();
  say("Starting the virtual tablet");
  const args = ["-avd", TABLET, "-port", String(PORT), "-no-audio", "-no-boot-anim", "-no-snapshot", "-gpu", "host"];
  if (options["no-window"]) args.push("-no-window");
  const emulator = path.join(sdk, "emulator", windows ? "emulator.exe" : "emulator");
  const child = spawn(emulator, args, { env, detached: true, stdio: "ignore" });
  child.on("error", (error) => stop(`The emulator did not start: ${error.message}`));
  child.unref();
  for (let second = 0; second < 240; second++) {
    if (await booted()) return;
    if (child.exitCode) stop(`The emulator stopped at once. To see why, run: "${emulator}" ${args.join(" ")}`);
    await sleep(1000);
  }
  stop("The virtual tablet did not finish starting within four minutes.");
}

/** A tall Full HD screen like the one in the museum, on whichever Android is installed here. */
function makeTablet() {
  const avds = process.env.ANDROID_AVD_HOME ?? path.join(home, ".android/avd");
  if (existsSync(path.join(avds, `${TABLET}.ini`))) return;
  const abi = process.arch === "arm64" ? "arm64-v8a" : "x86_64";
  const images = folders(path.join(sdk, "system-images")).flatMap((version) =>
    folders(path.join(sdk, "system-images", version)).map((kind) => ["system-images", version, kind, abi].join("/"))
  ).filter((image) => existsSync(path.join(sdk, image, "system.img")) && api(image) >= 24);
  images.sort((a, b) => api(b) - api(a));
  if (!images[0]) stop(`No Android for the virtual tablet. In Android Studio open Settings > Android SDK, tick "Show Package Details", and install a system image for ${abi}, for example of Android 15.`);
  const folder = path.join(avds, `${TABLET}.avd`);
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, "config.ini"), Object.entries({
    "AvdId": TABLET,
    "avd.ini.displayname": "Hindu Saints entrance",
    "abi.type": abi,
    "hw.cpu.arch": abi === "arm64-v8a" ? "arm64" : "x86_64",
    "hw.cpu.ncore": 4,
    "hw.ramSize": 2048,
    "hw.lcd.width": 1080,
    "hw.lcd.height": 1920,
    "hw.lcd.density": 160,
    "hw.gpu.enabled": "yes",
    "hw.gpu.mode": "host",
    "hw.keyboard": "yes",
    "hw.mainKeys": "no",
    "disk.dataPartition.size": "4G",
    "showDeviceFrame": "no",
    "tag.id": images[0].split("/")[2],
    "image.sysdir.1": `${images[0]}/`
  }).map(([key, value]) => `${key}=${value}\n`).join(""));
  writeFileSync(path.join(avds, `${TABLET}.ini`), `avd.ini.encoding=UTF-8\npath=${folder}\ntarget=${images[0].split("/")[1]}\n`);
}

async function buildAndStart() {
  const started = Date.now();
  say("Building");
  const gradle = path.join(kiosk, windows ? "gradlew.bat" : "gradlew");
  if (!await show(gradle, [":app:assembleDebug", "-q"], kiosk, false)) {
    say("The build failed, see above. The screen keeps the last version that worked");
    return false;
  }
  const apk = path.join(kiosk, "app/build/outputs/apk/debug/app-debug.apk");
  const installed = await adb("install", "-r", "-g", apk);
  if (/INSTALL_FAILED_UPDATE_INCOMPATIBLE/.test(installed.all)) {
    stop(`This device has the app from another computer. Remove it first, with its settings: adb -s ${serial} uninstall ${APP}`);
  }
  if (!installed.ok) {
    say(`Could not install: ${installed.all.trim()}`);
    return false;
  }
  // Android otherwise explains full screen on top of the app the first time.
  await adb("shell", "settings", "put", "secure", "immersive_mode_confirmations", "confirmed");
  const files = `/sdcard/Android/data/${APP}/files`;
  if (!(await adb("shell", "ls", "-d", files)).ok) {
    // The app has to make this folder itself, or Android does not let it look inside.
    await adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
  }
  await adb("shell", "am", "force-stop", APP);
  // Only what is new goes over, so this takes a minute the first time and a moment afterwards.
  const pushed = await adb("push", "--sync", pack, files);
  if (!pushed.ok) stop(`Could not copy the archive: ${pushed.all.trim().split("\n").pop()}`);
  await adb("shell", "chmod", "-R", "a+rwX", `${files}/pack`);
  await adb("logcat", "-c");
  await adb("shell", "am", "start", "-n", `${APP}/.MainActivity`);
  if (!await showing()) {
    const crash = (await adb("logcat", "-d", "-s", "AndroidRuntime:E")).out;
    say(`The app started but shows no archive.${crash ? `\n${crash.split("\n").slice(0, 12).join("\n")}` : ""}`);
    return false;
  }
  const { out } = await git("log", "-1", "--format=%h %s");
  say(`On screen after ${Math.round((Date.now() - started) / 1000)} s: ${out}`);
  return true;
}

/** The debug app says so itself once the archive is on the screen. */
async function showing() {
  for (let second = 0; second < 30; second++) {
    if ((await adb("logcat", "-d", "-s", "Kiosk:I")).out.includes("showing")) return true;
    await sleep(1000);
  }
  return false;
}

/** Saved files and pushed commits both end up on the screen without anybody doing anything. */
async function follow() {
  let changed = 0;
  let refused = "";
  let looked = Date.now();
  watch(path.join(kiosk, "app/src"), { recursive: true }, (_, file) => {
    if (file && !file.startsWith("pack")) changed = Date.now();
  });
  say("Following. Saved files and pushes appear by themselves. Ctrl+C stops");
  for (;;) {
    await sleep(500);
    if (changed && Date.now() - changed > 700) {
      changed = 0;
      if (!await booted()) stop("The tablet was closed.");
      await buildAndStart();
    }
    if (Date.now() - looked < LOOK_FOR_PUSHES) continue;
    if (!await booted()) stop("The tablet was closed.");
    refused = await pull(refused);
    looked = Date.now();
  }
}

/** Takes what others pushed. Git refuses, without touching a file, when it would collide with work here. That is said once and tried again. */
async function pull(refused) {
  const branch = (await git("branch", "--show-current")).out;
  if (!branch || branch === "deploy") return refused;
  if (!(await git("fetch", "--quiet")).ok) return refused;
  const news = await git("log", "--format=%h %an: %s", "HEAD..@{u}");
  const tip = (await git("rev-parse", "@{u}")).out;
  if (!news.ok || !news.out) return refused;
  const before = (await git("rev-parse", "HEAD")).out;
  if (!(await git("merge", "--ff-only", "@{u}")).ok) {
    if (tip !== refused) say(`New on ${branch}, but there is work here that has to be combined with it. Commit, then: git pull --rebase\n${news.out}`);
    return tip;
  }
  say(`New on ${branch}:\n${news.out}`);
  const files = (await git("diff", "--name-only", before, "HEAD")).out;
  if (/^(kiosk\/content\/|lib\/kiosk-content)/m.test(files)) say("The way content is collected changed. Start again with --fresh to use it");
  if (/^kiosk\/dev\.mjs$/m.test(files)) say("This command changed. Start it again to use the new one");
  return refused;
}

async function open([kind, id]) {
  if (!["saint", "post"].includes(kind) || !/^[\w-]+$/.test(id ?? "")) stop("Use: open saint <slug>, or: open post <shortcode>");
  await needTablet();
  await adb("shell", "am", "start", "-n", `${APP}/.MainActivity`, "--es", kind, id);
}

async function shot(name) {
  await needTablet();
  const file = path.resolve(name ?? path.join(kiosk, ".cache/shots", `${new Date().toISOString().slice(0, 19).replace(/\D/g, "-")}.png`));
  mkdirSync(path.dirname(file), { recursive: true });
  const picture = await new Promise((resolve) => execFile(adbPath, ["-s", serial, "exec-out", "screencap", "-p"], { encoding: "buffer", maxBuffer: 1 << 26 }, (error, out) => resolve(error ? undefined : out)));
  if (!picture?.length) stop("The screen could not be read.");
  writeFileSync(file, picture);
  console.log(file);
}

async function needTablet() {
  if (!await booted()) stop("The tablet is not running. Start it with: npm run kiosk");
}

async function booted() {
  if (!(await adb("shell", "getprop", "sys.boot_completed")).out.startsWith("1")) return false;
  if (options.device) return true;
  // Another virtual device may already use this port. It is somebody else's, so it stays untouched.
  const name = (await adb("emu", "avd", "name")).out.split(/\s/)[0];
  if (name && name !== TABLET) stop(`Another virtual device, ${name}, uses ${serial}. Close it, or name a device with --device.`);
  return true;
}

function findSdk() {
  const usual = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, path.join(home, "Library/Android/sdk"), path.join(process.env.LOCALAPPDATA ?? home, "Android/Sdk"), path.join(home, "Android/Sdk"), "/opt/homebrew/share/android-commandlinetools"];
  return usual.find((folder) => folder && existsSync(path.join(folder, "platform-tools")) && existsSync(path.join(folder, "emulator")))
    ?? stop("Android's tools are missing. Install Android Studio (https://developer.android.com/studio), open it once and let it finish its setup.");
}

/** Android Studio brings a Java that fits. */
function findJava() {
  const usual = [process.env.JAVA_HOME, "/Applications/Android Studio.app/Contents/jbr/Contents/Home", path.join(process.env.ProgramFiles ?? "/", "Android/Android Studio/jbr"), "/opt/android-studio/jbr", "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"];
  return usual.find((folder) => {
    if (!folder || !existsSync(path.join(folder, "bin", windows ? "javac.exe" : "javac"))) return false;
    const release = path.join(folder, "release");
    return existsSync(release) && Number(/JAVA_VERSION="(\d+)/.exec(readFileSync(release, "utf8"))?.[1]) >= 21;
  }) ?? stop("Java 21 is missing. Install Android Studio, which brings it, or set JAVA_HOME.");
}

function folders(parent) {
  return existsSync(parent) ? readdirSync(parent).filter((name) => statSync(path.join(parent, name)).isDirectory()) : [];
}

function api(image) {
  return Number(/android-(\d+)/.exec(image)?.[1] ?? 0);
}

function adb(...args) {
  return quiet(adbPath, ["-s", serial, ...args]);
}

function git(...args) {
  return quiet("git", ["-C", root, ...args]);
}

function quiet(file, args) {
  return new Promise((resolve) => execFile(file, args, { env, maxBuffer: 1 << 26 }, (error, out, err) => resolve({ ok: !error, out: out.trim(), all: out + err })));
}

/** Runs something whose output is worth seeing. Windows starts .bat and .cmd files through its shell only. */
async function show(file, args, cwd, needed = true) {
  const script = /\.(bat|cmd)$/.test(file);
  const code = await new Promise((resolve) => {
    const child = spawn(script ? `"${file}"` : file, args, { cwd, env, stdio: "inherit", shell: script });
    child.on("error", () => resolve(1));
    child.on("exit", resolve);
  });
  if (code && needed) stop(`This did not work: ${path.basename(file)} ${args.join(" ")}`);
  return code === 0;
}

function say(text) {
  console.log(`${new Date().toTimeString().slice(0, 5)}  ${text}`);
}

function sleep(time) {
  return new Promise((resolve) => setTimeout(resolve, time));
}

function stop(text) {
  console.error(text);
  process.exit(1);
}
