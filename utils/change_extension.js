import path from "path";
import fs from "fs/promises";
import { exec } from "child_process";
import { promisify } from "util";
import { log } from "./logger.js";

const execAsync = promisify(exec);

/**
 * Dosyanın uzantısını değiştirir veya dönüştürür.
 * @param {string} filePath - Giriş dosya yolu
 * @param {string} newExt - Yeni uzantı (örnek: ".mp3")
 * @returns {Promise<string>} Yeni dosya yolu
 */
export async function change_extension(filePath, newExt) {
  if (!newExt.startsWith(".")) newExt = `.${newExt}`;

  const parsed = path.parse(filePath);
  const oldExt = parsed.ext.toLowerCase();
  const targetExt = newExt.toLowerCase();
  const newFilePath = path.join(parsed.dir, `${parsed.name}${targetExt}`);

  // Eğer mevcut uzantı istenenle aynıysa hiçbir şey yapma
  if (oldExt === targetExt) {
    // Aynı dosya yolunu döndür
    log("Dosya uzantısı zaten istenen formatta, dönüştürme yapılmadı.", null);
    return filePath;
  }

  // ffmpeg ile dönüştürme işlemi
  try {
    await execAsync(`ffmpeg -y -i "${filePath}" "${newFilePath}"`);
    return newFilePath;
  } catch (err) {
    throw new Error(`Dönüştürme hatası: ${err.message}`);
  }
}
