import youtubedl from "yt-dlp-exec";
import fs from "fs";
import path from "path";
import { log } from "../utils/logger.js";
import { change_extension } from "../utils/change_extension.js";

export async function download_pornhub(url, task_id, itag, extension) {
  const requested_extension = extension.toLowerCase().startsWith(".")
    ? extension.toLowerCase()
    : `.${extension.toLowerCase()}`;

  try {
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
    });
    log("Video info fetched", task_id);
    log(`Video Title: ${info.title}`, task_id);

    fs.mkdirSync("temp", { recursive: true });
    fs.mkdirSync("downloads", { recursive: true });

    const tempFile = path.join("temp", `video_${task_id}.mkv`);
    const finalFile = path.join("downloads", `go-on-download.online_${task_id}${requested_extension}`);

    await youtubedl(url, {
      format: `${itag}+bestaudio/best`,
      mergeOutputFormat: "mkv",
      output: tempFile,
    });
    log("Video downloaded as mkv", task_id);

    try {
      log(`Converting mkv to ${requested_extension}`, task_id);
      const convertedFile = await change_extension(tempFile, requested_extension);
      fs.renameSync(convertedFile, finalFile);
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (err) {
      log("Conversion error", task_id, err);
      throw err;
    }

    log(`Process completed: ${finalFile}`, task_id);
    return finalFile;
  } catch (err) {
    log("Error downloading video", task_id, err);
    throw err;
  }
}
