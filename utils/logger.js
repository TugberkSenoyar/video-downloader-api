import e from "express";
import fs from "fs";
const logDir = "./logs/logs.txt";
const webhookUrl = "https://discord.com/api/webhooks/1429551176873148487/QPakJqRBONorttW3LcopUPX46oB1_bJoh9K3Puok_C4MFaBNx8-Rv_RgKr_IQl0skMWY";

export function log(message, task_id = null, error = false) {
  const timestamp = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
  if (error) {
    const logMessageToConsole = `[${timestamp}] ${message} (ERROR) ${error}`;
    const logMessageToFile = `[${timestamp}] Task ID: (${task_id}) ${message} (ERROR) ${error}`;
    console.log(logMessageToConsole);
    fs.appendFileSync(logDir, logMessageToFile + "\n", "utf8");

    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: logMessageToFile })
    })
    .catch(err => console.log("Hata:", err));

  } else {
    const logMessageToConsole = `[${timestamp}] ${message}`;
    const logMessageToFile = `[${timestamp}] Task ID: (${task_id}) ${message}`;
    console.log(logMessageToConsole);
    fs.appendFileSync(logDir, logMessageToFile + "\n", "utf8");

    fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: logMessageToConsole })
    })
    .catch(err => console.log("Hata:", err));
  }
}
