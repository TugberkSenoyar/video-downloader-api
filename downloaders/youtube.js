import youtubedl from "yt-dlp-exec";
import fs from "fs";
import path from "path";
import { log } from "../utils/logger.js";
import { change_extension } from "../utils/change_extension.js";

async function downloadWithFallback(url, task_id, itag, outputPath) {
  const commonOpts = {
    mergeOutputFormat: "mkv",
    userAgent: "Mozilla/5.0",
    cookies: "cookies.txt",
    addHeader: [
      "Referer: https://www.youtube.com/",
      "Origin: https://www.youtube.com/",
    ],
    noCheckCertificates: true,
    preferFreeFormats: false,
    output: outputPath,
  };

  const attempts = [
    { label: "Attempt #1 — itag + m4a", format: `${itag}+bestaudio[ext=m4a]/best` },
    { label: "Attempt #2 — itag + best audio", format: `${itag}+bestaudio/best` },
    { label: "Attempt #3 — fallback best", format: "best" }
  ];

  for (const attempt of attempts) {
    try {
      log(attempt.label, task_id);
      await youtubedl(url, { format: attempt.format, ...commonOpts });
      return;
    } catch (err) {
      const errStr = String(err);
      log(`${attempt.label} failed`, task_id, errStr.slice(0, 150));
      if (!errStr.includes("403")) throw err;
    }
  }

  throw new Error("All download attempts failed with 403!");
}

export async function download_youtube(url, task_id, itag, extension) {
  const requested_extension = extension.toLowerCase().startsWith(".")
    ? extension.toLowerCase()
    : `.${extension.toLowerCase()}`;

  try {
    log("Fetching video info...", task_id);

    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
    });

    log(`Title: ${info.title}`, task_id);

    fs.mkdirSync("temp", { recursive: true });
    fs.mkdirSync("downloads", { recursive: true });

    const tempFile = path.join("temp", `video_${task_id}.mkv`);
    const finalFile = path.join("downloads", `go-on-download.online_${task_id}${requested_extension}`);

    await downloadWithFallback(url, task_id, itag, tempFile);
    log("Video downloaded as mkv", task_id);

    try {
      log(`Converting to ${requested_extension}`, task_id);
      const convertedFile = await change_extension(tempFile, requested_extension);
      fs.renameSync(convertedFile, finalFile);
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
      log(`Conversion completed: ${finalFile}`, task_id);
    } catch (err) {
      log("Conversion error", task_id, err);
      throw err;
    }

    log("Download and conversion process finished", task_id);
    return finalFile;
  } catch (err) {
    log("Download fatal error", task_id, err);
    throw err;
  }
}
