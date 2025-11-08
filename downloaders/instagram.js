import youtubedl from "yt-dlp-exec";
import fs from "fs";
import path from "path";
import { log } from "../utils/logger.js";
import { change_extension } from "../utils/change_extension.js";

/**
 * Instagram Reels video indirip istenilen formata dönüştürür
 * @param {string} url - Reels video URL'si
 * @param {string} task_id - İşlem kimliği
 * @param {string} extension - Kullanıcının istediği çıktı uzantısı (örnek: "mp3", "mp4", "avi", "mkv")
 */
export async function download_instagram_reel(url, task_id, extension) {
  const requested_extension = extension.toLowerCase().startsWith(".")
    ? extension.toLowerCase()
    : `.${extension.toLowerCase()}`;

  try {
    // 1. Video bilgilerini al
    const info = await youtubedl(url, {
      dumpSingleJson: true,
      noCheckCertificates: true,
      noWarnings: true,
      preferFreeFormats: true,
      referer: "https://www.instagram.com/",
    });
    log("Reel info fetched", task_id);
    log(`Reel Title: ${info.title}`, task_id);

    // 2. Klasörleri oluştur
    fs.mkdirSync("temp", { recursive: true });
    fs.mkdirSync("downloads", { recursive: true });

    // 3. Dosya yolları
    const tempFile = path.join("temp", `reel_${task_id}.mkv`);
    const finalFile = path.join(
      "downloads",
      `go-on-download.online_${task_id}${requested_extension}`
    );

    // 4. Videoyu MKV olarak indir
    log("Reel indiriliyor (mkv)...", task_id);
    await youtubedl(url, {
      format: "mp4+bestaudio/best",
      mergeOutputFormat: "mkv",
      output: tempFile,
      referer: "https://www.instagram.com/",
    });
    log("Reel indirildi (mkv)", task_id);

    // 5. MKV dosyasını istenilen formata dönüştür
    try {
      log(`MKV dosyası ${requested_extension} formatına dönüştürülüyor...`, task_id);
      const convertedFile = await change_extension(tempFile, requested_extension);
      log(`Dönüştürme tamamlandı: ${convertedFile}`, task_id);

      // 6. Dönüştürülen dosyayı downloads klasörüne taşı
      fs.renameSync(convertedFile, finalFile);

      // 7. Geçici MKV dosyasını sil
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch (err) {
      log("Dönüştürme sırasında hata oluştu", task_id, err);
      throw err;
    }

    log(`İşlem tamamlandı: ${finalFile}`, task_id);
    return finalFile;
  } catch (err) {
    log("Error downloading Instagram Reel", task_id, err);
    throw err;
  }
}
