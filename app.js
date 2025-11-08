import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import youtubedl from "yt-dlp-exec";
import { download_youtube } from "./downloaders/youtube.js";
import { download_youtube_playlist } from "./downloaders/youtube_playlist.js";
// import { download_xhamster } from "./downloaders/xhamster.js";
import { download_pornhub } from "./downloaders/pornhub.js";
import { download_instagram_reel } from "./downloaders/instagram.js";
import { new_task_id } from "./utils/new_task_id.js";
import { get_video_info } from "./utils/get_info.js";
import { log } from "./utils/logger.js";
import cron from "node-cron";
import e from "express";


async function updateYTDLP() {
  try {
    // --update flag ile binary'i güncelle
    await youtubedl("--update");
    log("yt-dlp-exec güncellendi!");
  } catch (err) {
    log("yt-dlp-exec güncelleme hatası", null, err);
  }
}

//updateYTDLP();


// Türkiye saat dilimi için (UTC+3)
const downloadsDir = path.join(process.cwd(), "downloads");

// Her gün saat 00:00'da (Türkiye saatiyle)
cron.schedule("0 0 * * *", () => {
  try {
    // console.log("---- Günlük klasör kontrolü başlatıldı ----");
    log("Günlük downloads klasör kontrolü başlatıldı.");
    // console.log(`Kontrol edilen klasör: ${downloadsDir}`);
    log(`Kontrol edilen klasör: ${downloadsDir}`);
    if (!fs.existsSync(downloadsDir)) {
      // console.log("Downloads klasörü mevcut değil. İşlem sonlandırıldı.");
      log("Downloads klasörü mevcut değil. İşlem sonlandırıldı.");
      return;
    }

    const files = fs.readdirSync(downloadsDir);

    if (files.length === 0) {
      // console.log("Downloads klasörü boş. İşlem yapılmadı.");
      log("Downloads klasörü boş. İşlem yapılmadı.");
    } else {
      // console.log(`Klasörde ${files.length} öğe bulundu. Temizleme başlatılıyor...`);
      log(`Klasörde ${files.length} öğe bulundu. Temizleme başlatılıyor...`);
      for (const file of files) {
        const filePath = path.join(downloadsDir, file);
        try {
          fs.rmSync(filePath, { recursive: true, force: true });
          // console.log(`Silindi: ${filePath}`);
          log(`Silindi: ${filePath}`);
        } catch (err) {
          // console.error(`Silinemedi: ${filePath}`, err);
          log(`Silinemedi: ${filePath}`, null, err);
        }
      }
      log("Downloads klasörü temizlendi.");
    }
    log("Günlük downloads klasör kontrolü tamamlandı.");
  } catch (err) {
    console.error("Günlük klasör kontrolü sırasında hata oluştu:", err);
    log("Günlük klasör kontrolü sırasında hata oluştu:", null, err);
  }
}, {
  timezone: "Europe/Istanbul", 
});



const app = express();
app.use(express.json());
const PORT = 8000;

app.use(cors({
  origin: ["https://go-on-download.online", "https://www.go-on-download.online", "http://localhost:5173"],
  methods: ["GET", "POST"],
  credentials: true
}));

// 🔹 İndirme görevleri bellekte tutulacak
const tasks = {}; // { task_id: { status, progress, filePath } }

// 🔹 Temp klasörünü sıfırla
try {
  fs.rmSync("./temp", { recursive: true, force: true });
  fs.mkdirSync("./temp", { recursive: true });
  fs.mkdirSync("./downloads", { recursive: true });
  log("Temp klasörü temizlendi ve yeniden oluşturuldu.");
} catch (error) {
  log("Temp klasörü temizlenirken hata oluştu", "", error);
}

async function set_task_status(task_id,finalFile) {
    tasks[task_id] = {
      status: "completed",
      progress: 100,
      filePath: finalFile,
    };
  }

// 🔸 Asenkron indirme fonksiyonu
async function startDownload(url, itag, task_id, extension) {
  tasks[task_id] = { status: "downloading", progress: 0, filePath: null };

  try {
      log(`Entered url : ${url}`)
    if (
      url.startsWith("https://www.youtube.com/playlist") ||
      url.startsWith("https://youtube.com/playlist")
    ) {
      log(`Youtube playlist detected (${task_id})`);
      const downloaded_file_path =  await download_youtube_playlist(url, task_id, extension);
      await set_task_status(task_id, downloaded_file_path);
    } else if (
      url.startsWith("https://www.youtube.com/watch?v=") ||
      url.startsWith("https://www.youtube.com/watch?v=")
    ) {
      log(`Youtube video detected (${task_id})`);
      const downloaded_file_path = await download_youtube(url, task_id, itag, extension);
      await set_task_status(task_id, downloaded_file_path);
      
    } else if (
      url.startsWith("https://www.instagram.com/reel/") ||
      url.startsWith("https://instagram.com/reel/")
    ) {
      log(`Instagram Reel detected (${task_id})`);
      const downloaded_file_path = await download_instagram_reel(url, task_id, extension);
      await set_task_status(task_id, downloaded_file_path);
    } else if (
      url.startsWith("https://xhamster.com/") ||
      url.startsWith("https://www.xhamster.com/")
    ) {
      log(`XHamster video detected (${task_id})`);
      return res
        .status(501)
        .json({ error: "XHamster indirme desteği henüz yok." });
    } else if (
      url.startsWith("https://www.pornhub.com/") ||
      url.startsWith("https://pornhub.com/")
    ) {
      log(`Pornhub video detected (${task_id})`);
       const downloaded_file_path = await download_pornhub(url, task_id, itag, extension);
       await set_task_status(task_id, downloaded_file_path);
    } else {
      log(`İnvalid url detected (${task_id})`);
      return res.status(400).json({ error: "Geçersiz URL formatı." });
    }

    log(`✅ İndirme tamamlandı (${task_id})`);
  } catch (err) {
    tasks[task_id] = { status: "failed", progress: 0, filePath: null };
    log("İndirme hatası oluştu", task_id, err);
  }
}

// 🟢 POST /video/info → video bilgisi al
app.post("/video/info", async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "Video URL gerekli!" });

  try {
    const info = await get_video_info(url);
    res.json(info);
  } catch (err) {
    log("Video bilgisi alınırken hata oluştu.", null, err);
    res.status(500).json({ error: "Video bilgisi alınamadı." });
  }
});

// 🟢 POST /video/download → indirme başlat (arka planda)
app.post("/video/download", async (req, res) => {
  const { url, itag, extension } = req.body;
  
  
  if (!url || !itag)
    return res.status(400).json({ error: "URL ve itag gerekli!" });

  const task_id = await new_task_id();
  startDownload(url, itag, task_id, extension); // arka planda başlat
  log(`Yeni görev başlatıldı (${task_id})`);

  res.json({ message: "İndirme başladı", task_id });
});

// 🟢 GET /video/status?task_id=XYZ → indirme durumunu sorgula
app.get("/video/status", (req, res) => {
  const { task_id } = req.query;
  const task = tasks[task_id];
  if (!task) return res.status(404).json({ error: "Görev bulunamadı" });
  res.json(task);
});

// 🟢 GET /video/file?task_id=XYZ → indirme tamamlandıysa dosyayı indir
app.get("/video/file", (req, res) => {
  const { task_id } = req.query;
  const task = tasks[task_id];
  if (!task || task.status !== "completed")
    return res.status(400).json({ error: "Dosya hazır değil" });
  
  res.download(task.filePath, (err) => {
    if (!err) {
      fs.unlinkSync(task.filePath);
      delete tasks[task_id];
      log(`Dosya gönderildi ve görev temizlendi (${task_id})`);
      log(`Dosya Silindi (${task_id})`);
    }
  });
});

// 🟢 Sunucu başlat
app.listen(PORT, () => log(`Server çalışıyor: http://localhost:${PORT}`));

