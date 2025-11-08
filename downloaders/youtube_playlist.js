import youtubedl from "yt-dlp-exec";
import fs from "fs";
import path from "path";
import archiver from "archiver";
import { log } from "../utils/logger.js";

export async function download_youtube_playlist(playlistUrl, task_id, extension) {
  try {
    log("Playlist bilgileri alınıyor...", task_id);

    const requested_extension = extension.toLowerCase().startsWith(".")
      ? extension.toLowerCase().slice(1)
      : extension.toLowerCase();

    const info = await youtubedl(playlistUrl, {
      dumpSingleJson: true,
      yesPlaylist: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
    });

    const playlistTitle = info.title || "Playlist";
    const safeTitle = playlistTitle.replace(/[\/\\?%*:|"<>]/g, "-").substring(0, 60);
    const tempTaskDir = path.join("temp", `${task_id}-${safeTitle}`);

    fs.mkdirSync(tempTaskDir, { recursive: true });
    fs.mkdirSync("downloads", { recursive: true });

    log(`Geçici klasör oluşturuldu: ${tempTaskDir}`, task_id);
    log(`Toplam video: ${info.entries.length}`, task_id);

    await youtubedl(playlistUrl, {
      format: "bestvideo+bestaudio/best",
      mergeOutputFormat: requested_extension, // <-- burası artık dinamik
      userAgent: "Mozilla/5.0",
      cookies: "cookies.txt",
      addHeader: [
        "Referer: https://www.youtube.com/",
        "Origin: https://www.youtube.com/",
      ],
      noCheckCertificates: true,
      yesPlaylist: true,
      output: `${tempTaskDir}/%(playlist_index)s - %(title)s.${requested_extension}`,
    });

    log(`Playlist indirme tamamlandı (${requested_extension} formatında)`, task_id);

    const zipFileName = `go-on-download.online_${task_id}.zip`;
    const zipFilePath = path.join("downloads", zipFileName);

    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFilePath);
      const archive = archiver("zip", { zlib: { level: 9 } });

      output.on("close", () => {
        log(`ZIP oluşturuldu: ${zipFilePath}`, task_id);
        resolve();
      });

      archive.on("error", (err) => {
        log("ZIP oluşturulurken hata oluştu", task_id, err);
        reject(err);
      });

      archive.pipe(output);
      archive.directory(tempTaskDir, false);
      archive.finalize();
    });

    log("İşlem tamamlandı", task_id);
    return zipFilePath;
  } catch (error) {
    log("Playlist indirimi sırasında hata oluştu", task_id, error);
    throw error;
  }
}
