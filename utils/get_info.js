import youtubedl from "yt-dlp-exec";
import { log } from "./logger.js";
const thumbnailimg = "../download.png";

export async function get_video_info(url) {
  let site = "";
  log("Fetching video info", null);
  log(`Entered url : ${url}`);

  // --- YouTube video ---
  if (
    url.startsWith("https://www.youtube.com/watch?v=") ||
    url.startsWith("www.youtube.com/watch?v=") ||
    url.startsWith("https://youtube.com/watch?v=") ||
    url.startsWith("youtube.com/watch?v=")
  ) {
    log("Youtube video detected");
    site = "youtube";
    return await getinfo(url);

    // --- YouTube playlist ---
  } else if (
    url.startsWith("https://www.youtube.com/playlist?list=") ||
    url.startsWith("https://youtube.com/playlist?list=") ||
    url.startsWith("www.youtube.com/playlist?list=") ||
    url.startsWith("youtube.com/playlist?list=")
  ) {
    log("Youtube playlist detected");
    site = "youtubeplaylist";
    return await getinfo(url);

    // --- XHamster ---
  } else if (
    url.startsWith("https://xhamster.com") ||
    url.startsWith("https://www.xhamster.com") ||
    url.startsWith("www.xhamster.com") ||
    url.startsWith("xhamster.com")
  ) {
    log("XHamster video detected");
    log("XHamster indirme desteği henüz yok.");
    return { error: "XHamster indirme desteği henüz yok." };

    // --- Pornhub ---
  } else if (
    url.startsWith("https://www.pornhub.com/") ||
    url.startsWith("https://pornhub.com/") ||
    url.startsWith("www.pornhub.com/") ||
    url.startsWith("pornhub.com/")
  ) {
    log("Pornhub video detected");
    site = "pornhub";
    return await getinfo(url);

    // --- Instagram Reels ---
  } else if (
    url.startsWith("https://www.instagram.com/reel/") ||
    url.startsWith("https://instagram.com/reel/") ||
    url.startsWith("www.instagram.com/reel/") ||
    url.startsWith("instagram.com/reel/")
  ) {
    log("Instagram Reels detected");
    site = "instagram";
    return await getinfo(url);

    // --- Diğer ---
  } else {
    log("Desteklenmeyen site");
    return { error: "Desteklenmeyen site." };
  }

  // === Alt fonksiyon ===
  async function getinfo(url) {
    try {
      const info = await youtubedl(url, {
        dumpSingleJson: true,
        noCheckCertificates: true,
        noWarnings: true,
        preferFreeFormats: true,
        referer:
          site === "instagram" ? "https://www.instagram.com/" : undefined,
      });

      let formats = [];
      let extensions;

      if (site === "youtubeplaylist") {
        extensions = ["mp4", "mkv"].map((ext) => ({
          format_note: ext,
          id: ext,
        }));
      } else {
        extensions = ["mp4", "mp3", "mkv"].map((ext) => ({
          format_note: ext,
          id: ext,
        }));
      }

      // if (site === "youtube") {
      //   formats = info.formats
      //     .filter((f) => f.format_note && f.vcodec !== "none")
      //     .map((f) => ({
      //       format_note: f.format_note,
      //       resolution: f.resolution || "?",
      //       vcodec: f.vcodec,
      //       id: f.format_id,
      //     }));
      // }

      log("Video info fetched", null);
      const title = info.title;
      const description = info.description
        ? (info.description.length > 100
            ? info.description.substring(0, 100) + "..."
            : info.description
          ).replace(/\n/g, " ")
        : "not available";
      const view_count = info.view_count || "not available";
      const like_count = info.like_count || "not available";
      const thumbnail = info.thumbnail || thumbnailimg;

      if (
        site === "pornhub" ||
        site === "youtubeplaylist" ||
        site === "instagram"||
        site === "youtube"
      )
        formats = [
          {
            format_note: "En iyi Kalite",
            resolution: "En iyi Kalite",
            vcodec: "En iyi Kalite",
            id: "bestvideo",
          },
        ];

      return {
        title,
        description,
        view_count,
        like_count,
        formats,
        thumbnail,
        extensions,
        url,
      };
    } catch (err) {
      // === Instagram özel hata yakalama ===
      if (site === "instagram") {
        const errMsg = err.stderr?.toString() || err.message || "";
        if (
          errMsg.includes("login required") ||
          errMsg.includes("private") ||
          errMsg.includes("not available") ||
          errMsg.includes("HTTP Error 403")
        ) {
          log(
            "Instagram Reels gizli hesap tespit edildi, işlem durduruldu.",
            null
          );
          return {
            error:
              "Bu Reels videosu gizli bir hesaba ait veya giriş yapılması gerekiyor. Lütfen herkese açık bir Reels bağlantısı gönder.",
          };
        }
      }

      log("Error fetching video info", null, err);
      throw err;
    }
  }
}
