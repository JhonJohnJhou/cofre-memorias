const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const PHOTO_DIR = path.join(PUBLIC_DIR, "media", "fotos");
const VIDEO_DIR = path.join(PUBLIC_DIR, "media", "videos");

const MAX_BODY_SIZE = 10 * 1024;
const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".svg",
  ".heic",
  ".heif"
]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".ogg", ".mov"]);

function normalizeAnswer(value) {
  if (typeof value !== "string") return "";

  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashAnswer(value) {
  return crypto.createHash("sha256").update(normalizeAnswer(value)).digest("hex");
}

function listMediaFiles(directoryPath, allowedExtensions) {
  try {
    return fs
      .readdirSync(directoryPath, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((fileName) => allowedExtensions.has(path.extname(fileName).toLowerCase()))
      .sort((left, right) =>
        left.localeCompare(right, "pt-BR", { numeric: true, sensitivity: "base" })
      );
  } catch (error) {
    return [];
  }
}

function toMediaUrl(folder, fileName) {
  return `/media/${folder}/${encodeURIComponent(fileName)}`;
}

function pickFromCollection(collection, fallback, indexSeed) {
  if (!collection.length) return fallback;
  return collection[Math.abs(indexSeed) % collection.length];
}

function pickGalleryPhotos(photoUrls, count) {
  if (photoUrls.length <= count) return photoUrls;

  const output = [];
  const step = (photoUrls.length - 1) / Math.max(count - 1, 1);
  for (let index = 0; index < count; index += 1) {
    output.push(photoUrls[Math.round(index * step)]);
  }

  return [...new Set(output)];
}

const photoFiles = listMediaFiles(PHOTO_DIR, IMAGE_EXTENSIONS);
const mediaCatalog = {
  photoFiles,
  photos: photoFiles.map((fileName) => toMediaUrl("fotos", fileName)),
  videos: listMediaFiles(VIDEO_DIR, VIDEO_EXTENSIONS).map((fileName) =>
    toMediaUrl("videos", fileName)
  )
};

const fallbackPhotos = [
  "/assets/memory-inicio.svg",
  "/assets/memory-pedido.svg",
  "/assets/memory-jornada.svg",
  "/assets/memory-futuro.svg"
];

// Ajuste fino de enquadramento por arquivo (object-position).
// Exemplo: "center 30%" sobe o foco da imagem.
const IMAGE_FOCUS_MAP = {
  "cap-1.jpeg": "center 32%",
  "cap-2.jpeg": "center 25%",
  "cap-3.jpeg": "center 70%",
  "cap-4.jpeg": "center 90%",
  "cap-5.jpeg": "center 35%",
  "cap-6.jpeg": "center 30%",
  "cap-7.jpg": "center 73%",
  "cap-8.jpg": "center 40%",
  "cap-9.jpg": "center 53%",
  "cap-10.jpg": "center 34%",
  "cap-11.jpg": "center 43%"
};

const availablePhotos = mediaCatalog.photos.length ? mediaCatalog.photos : fallbackPhotos;

function pickPhotoByCapNumber(capNumber, fallbackUrl) {
  const pattern = new RegExp(`^cap-${capNumber}\\.`, "i");
  const matchedFile = mediaCatalog.photoFiles.find((fileName) => pattern.test(fileName));
  if (matchedFile) return toMediaUrl("fotos", matchedFile);

  return pickFromCollection(availablePhotos, fallbackUrl, capNumber - 1);
}

function getImageFocusPosition(imageUrl) {
  const fileName = decodeURIComponent((imageUrl || "").split("/").pop() || "").toLowerCase();
  return IMAGE_FOCUS_MAP[fileName] || "center center";
}

const SECURE_MEMORY_BLUEPRINTS = [
  {
    id: "inicio",
    chapterPhotoNumber: 1,
    phase: "O Inicio",
    title: "Onde tudo comecou",
    date: "14 de Novembro de 2022",
    question: "Como eu te conheci?",
    answerHash: hashAnswer(process.env.ANSWER_INICIO || "Instagram"),
    message:
      "Eu lembro da ansiedade boa para te encontrar. Foi ali que minha vida ganhou um novo propósito. Eu já sabia que seria você!"
  },
  {
    id: "pedido",
    chapterPhotoNumber: 2,
    phase: "O Pedido",
    title: "O nosso sim",
    date: "30 de Novembro de 2024",
    question: "Quem estava com a gente quando eu te pedi em noivado?",
    answerHash: hashAnswer(process.env.ANSWER_PEDIDO || "Victor e Keila"),
    message:
      "Naquele instante já tinha certeza: todo a caminhada fez sentido porque nos uniu."
  },
  {
    id: "jornada",
    chapterPhotoNumber: 3,
    phase: "A Jornada",
    title: "Depois de muita degustação",
    date: "2025",
    question: "Qual foi o primeiro grande detalhe do casamento que resolvemos juntos?",
    answerHash: hashAnswer(process.env.ANSWER_JORNADA || "Local da festa"),
    message:
      "Entre listas, prazos e correria e muita degustação, eu descobri o melhor da vida: construir tudo com você, lado a lado."
  },
  {
    id: "primeira-viagem",
    chapterPhotoNumber: 7,
    phase: "A Descoberta",
    title: "Nossa primeira viagem",
    date: "14 de Novembro de 2024",
    question: "Qual foi a cidade da nossa primeira viagem juntos?",
    answerHash: hashAnswer(process.env.ANSWER_PRIMEIRA_VIAGEM || "São Paulo"),
    message:
      "Naqueles dias pude perceber que, qualquer lugar com você é casa."
  },
  {
    id: "parceria",
    chapterPhotoNumber: 8,
    phase: "Parceria Real",
    title: "Nosso caos favorito",
    date: "2024",
    question: "Qual a data que te pedi em noivado? (formato: dd/mm/aaaa)",
    answerHash: hashAnswer(process.env.ANSWER_PARCERIA || "30/11/2024"),
    message:
      "No meio da correria, você foi calmaria. No meio do caos, você foi paz. No meio de tudo, você foi meu porto seguro."
  },
  {
    id: "planejamento",
    chapterPhotoNumber: 6,
    phase: "Vamos viajar o mundo!",
    title: "Viajar juntos",
    date: "2031?",
    question: "Nossa viagem dos sonhos é para onde?",
    answerHash: hashAnswer(process.env.ANSWER_PLANEJAMENTO || "Japao"),
    message: "Cada detalhe da nossa história foi importante para que estivéssemos exatamente aqui e agora. Eu te amo!"
  },
  {
    id: "promessa",
    chapterPhotoNumber: 9,
    phase: "A Promessa",
    title: "Aprendizado",
    date: "Algum dia",
    question: "Eu vou aprender a falar em inglês e você em?",
    answerHash: hashAnswer(process.env.ANSWER_PROMESSA || "Libras"),
    message: "Cada plano, cada ideia, cada desejo e cada sonho, eu quero viver com você e estarei ao seu lado!"
  }
];
const SECURE_MEMORIES = SECURE_MEMORY_BLUEPRINTS.map((memory, index) => {
  const imageUrl = pickPhotoByCapNumber(
    memory.chapterPhotoNumber,
    fallbackPhotos[index % fallbackPhotos.length]
  );

  return {
    id: memory.id,
    phase: memory.phase,
    title: memory.title,
    date: memory.date,
    question: memory.question,
    answerHash: memory.answerHash,
    reveal: {
      imageUrl,
      imagePosition: getImageFocusPosition(imageUrl),
      message: memory.message
    }
  };
});

const FINAL_MEMORY = {
  id: "futuro",
  phase: "O Futuro",
  title: "Tudo o que ainda vamos viver",
  date: "Capitulo aberto",
  locked: false,
  reveal: {
    imageUrl: pickPhotoByCapNumber(11, fallbackPhotos[3]),
    imagePosition: getImageFocusPosition(pickPhotoByCapNumber(11, fallbackPhotos[3])),
    message:
      "Este card nao tem senha porque o nosso futuro nao precisa de chave: Ele já foi escrito, e mesmo que eu não leia, eu já sei a resposta, porque ela nunca irá mudar. Eu te escolho em cada amanhecer que ainda virá, e estarei lá para você sempre."
  }
};

const EXPERIENCE_PAYLOAD = {
  heroVideoUrl: mediaCatalog.videos[0] || "",
  cinematicVideoUrl: mediaCatalog.videos[1] || mediaCatalog.videos[0] || "",
  galleryPhotos: pickGalleryPhotos(availablePhotos, 10).map((url) => ({
    url,
    position: getImageFocusPosition(url)
  }))
};

function getTimelinePayload() {
  const lockedMemories = SECURE_MEMORIES.map((memory) => ({
    id: memory.id,
    phase: memory.phase,
    title: memory.title,
    date: memory.date,
    locked: true,
    question: memory.question
  }));

  const finalMemory = {
    id: FINAL_MEMORY.id,
    phase: FINAL_MEMORY.phase,
    title: FINAL_MEMORY.title,
    date: FINAL_MEMORY.date,
    locked: false,
    reveal: FINAL_MEMORY.reveal
  };

  return {
    memories: [...lockedMemories, finalMemory]
  };
}

function getRevealPayload(memory) {
  return {
    id: memory.id,
    phase: memory.phase,
    title: memory.title,
    date: memory.date,
    imageUrl: memory.reveal.imageUrl,
    imagePosition: memory.reveal.imagePosition,
    message: memory.reveal.message
  };
}

function getExperiencePayload() {
  return EXPERIENCE_PAYLOAD;
}

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  response.end(body);
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeByExt = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".gif": "image/gif",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".heic": "image/heic",
    ".heif": "image/heif",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".ogg": "video/ogg",
    ".mov": "video/quicktime",
    ".ico": "image/x-icon",
    ".json": "application/json; charset=utf-8"
  };

  return mimeByExt[ext] || "application/octet-stream";
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_BODY_SIZE) {
        reject(new Error("Payload muito grande."));
        request.destroy();
      }
    });

    request.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("JSON invalido."));
      }
    });

    request.on("error", (error) => {
      reject(error);
    });
  });
}

function serveStatic(requestPath, requestMethod, response) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestPath);
  } catch (error) {
    sendJson(response, 400, { error: "URL invalida." });
    return;
  }

  const normalizedPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^[/\\]+/, "");
  const unsafePath = path.join(PUBLIC_DIR, normalizedPath);
  const safePath = path.normalize(unsafePath);

  if (!safePath.startsWith(PUBLIC_DIR)) {
    sendJson(response, 403, { error: "Acesso negado." });
    return;
  }

  fs.stat(safePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      sendJson(response, 404, { error: "Arquivo nao encontrado." });
      return;
    }

    response.writeHead(200, {
      "Content-Type": getMimeType(safePath),
      "Content-Length": stats.size
    });

    if (requestMethod === "HEAD") {
      response.end();
      return;
    }

    const stream = fs.createReadStream(safePath);
    stream.on("error", () => {
      sendJson(response, 500, { error: "Falha ao carregar arquivo." });
    });
    stream.pipe(response);
  });
}

async function handleApiRequest(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, 200, { status: "ok", service: "love-timeline-api" });
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/memories") {
    sendJson(response, 200, getTimelinePayload());
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/experience") {
    sendJson(response, 200, getExperiencePayload());
    return;
  }

  const unlockMatch = url.pathname.match(/^\/api\/memories\/([a-z0-9-]+)\/unlock$/i);

  if (request.method === "POST" && unlockMatch) {
    const memoryId = unlockMatch[1].toLowerCase();
    const memory = SECURE_MEMORIES.find((item) => item.id === memoryId);

    if (!memory) {
      sendJson(response, 404, { error: "Memoria nao encontrada." });
      return;
    }

    let body;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      sendJson(response, 400, { success: false, message: error.message });
      return;
    }

    const answer = normalizeAnswer(body.answer);
    if (!answer) {
      sendJson(response, 400, { success: false, message: "Digite uma resposta valida." });
      return;
    }

    const incomingHash = hashAnswer(answer);
    if (incomingHash !== memory.answerHash) {
      sendJson(response, 401, {
        success: false,
        message: "Ainda nao foi dessa vez. Confia na memoria e tenta novamente."
      });
      return;
    }

    sendJson(response, 200, {
      success: true,
      memory: getRevealPayload(memory)
    });
    return;
  }

  sendJson(response, 404, { error: "Rota nao encontrada." });
}

const server = http.createServer(async (request, response) => {
  try {
    if (!request.url) {
      sendJson(response, 400, { error: "Requisicao invalida." });
      return;
    }

    const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApiRequest(request, response, url);
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 405, { error: "Metodo nao permitido." });
      return;
    }

    serveStatic(url.pathname, request.method, response);
  } catch (error) {
    sendJson(response, 500, { error: "Erro interno no servidor." });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Love timeline rodando em http://localhost:${PORT}`);
});

