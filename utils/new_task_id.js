import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from "crypto";
import { log } from './logger.js';

export async function new_task_id() {


// __dirname ES Modules'ta yok, bunu oluşturuyoruz
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Kayıt dizini ve dosya yolu
const logDir = path.join(__dirname,'..', 'logs', 'task_logs');
const logFile = path.join(logDir, 'task_logs.txt');

// Klasör yoksa oluştur
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

// Son sayıyı oku
let lastNumber = -1;
if (fs.existsSync(logFile)) {
    const lines = fs.readFileSync(logFile, 'utf8').trim().split('\n');
    if (lines.length > 0) {
        const lastLine = lines[lines.length - 1];
        lastNumber = parseInt(lastLine, 10);
        if (isNaN(lastNumber)) lastNumber = -1;
    }
}

// Yeni sayı
const uuid = randomUUID();
const task_id = (lastNumber + 1)+"-"+uuid;
log("New Task ID Created",task_id);
// console.log(`New Task ID Created, TaskID: ${task_id}`);

// Sayıyı dosyaya ekle
 fs.appendFileSync(logFile, task_id + '\n', 'utf8');

return task_id;
}


