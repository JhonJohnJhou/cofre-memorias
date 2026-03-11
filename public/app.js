const timelineEl = document.querySelector("#timeline");
const heroFrameEl = document.querySelector("#hero-frame");
const heroVideoEl = document.querySelector("#hero-video");
const heroControlsEl = document.querySelector("#hero-controls");
const heroPlayToggleEl = document.querySelector("#hero-play-toggle");
const heroBackwardEl = document.querySelector("#hero-backward");
const heroForwardEl = document.querySelector("#hero-forward");
const heroProgressEl = document.querySelector("#hero-progress");
const heroTimeEl = document.querySelector("#hero-time");
const heroMuteToggleEl = document.querySelector("#hero-mute-toggle");
const heroVolumeEl = document.querySelector("#hero-volume");
const galleryEl = document.querySelector("#love-gallery");
const cinemaShellEl = document.querySelector("#cinema-shell");
const cinemaVideoEl = document.querySelector("#cinema-video");
const modalEl = document.querySelector("#question-modal");
const modalPhaseEl = document.querySelector("#modal-phase");
const modalTitleEl = document.querySelector("#modal-title");
const modalQuestionEl = document.querySelector("#modal-question");
const modalFeedbackEl = document.querySelector("#modal-feedback");
const closeModalButton = document.querySelector("#modal-close");
const answerForm = document.querySelector("#answer-form");
const answerInput = document.querySelector("#answer-input");
const answerSubmit = document.querySelector("#answer-submit");

const LOCK_SYMBOL = "\uD83D\uDD12";
const LOVE_SYMBOL = "\u2764";

const state = {
  memories: [],
  experience: {
    heroVideoUrl: "",
    cinematicVideoUrl: "",
    galleryPhotos: []
  },
  activeMemoryId: null,
  isSubmitting: false,
  heroLastVolume: 1
};

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof text === "string") el.textContent = text;
  return el;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const totalSeconds = Math.floor(seconds);
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function hasHeroSource() {
  return Boolean(heroVideoEl && heroVideoEl.getAttribute("src"));
}

function setHeroControlsDisabled(disabled) {
  if (!heroControlsEl) return;

  const controls = [
    heroPlayToggleEl,
    heroBackwardEl,
    heroForwardEl,
    heroProgressEl,
    heroMuteToggleEl,
    heroVolumeEl
  ];

  controls.forEach((control) => {
    if (control) control.disabled = disabled;
  });
}

function syncHeroVideoControls() {
  if (!heroVideoEl || !heroControlsEl) return;

  const hasSource = hasHeroSource();
  setHeroControlsDisabled(!hasSource);

  if (!hasSource) {
    if (heroPlayToggleEl) heroPlayToggleEl.textContent = "Tocar";
    if (heroMuteToggleEl) heroMuteToggleEl.textContent = "Audio indisponivel";
    if (heroProgressEl) {
      heroProgressEl.max = "100";
      heroProgressEl.value = "0";
    }
    if (heroVolumeEl) heroVolumeEl.value = String(state.heroLastVolume);
    if (heroTimeEl) heroTimeEl.textContent = "00:00 / 00:00";
    return;
  }

  const duration = Number.isFinite(heroVideoEl.duration) ? heroVideoEl.duration : 0;
  const currentTime = Number.isFinite(heroVideoEl.currentTime) ? heroVideoEl.currentTime : 0;
  const isMuted = heroVideoEl.muted || heroVideoEl.volume === 0;

  if (heroPlayToggleEl) {
    heroPlayToggleEl.textContent = heroVideoEl.paused ? "Tocar" : "Pausar";
  }

  if (heroMuteToggleEl) {
    heroMuteToggleEl.textContent = isMuted ? "Ativar audio" : "Silenciar";
    heroMuteToggleEl.setAttribute("aria-pressed", String(!isMuted));
  }

  if (heroProgressEl) {
    heroProgressEl.max = String(duration || 100);
    heroProgressEl.value = String(Math.min(currentTime, duration || currentTime || 0));
  }

  if (heroVolumeEl) {
    heroVolumeEl.value = String(isMuted ? 0 : heroVideoEl.volume);
  }

  if (heroTimeEl) {
    heroTimeEl.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
  }
}

function createCard(memory, index) {
  const item = createElement("article", "timeline-item");
  if (!memory.locked) item.classList.add("final-card");
  item.dataset.memoryId = memory.id;
  item.style.animationDelay = `${Math.min(index * 120, 640)}ms`;

  const anchor = createElement(
    "div",
    "timeline-item__anchor",
    memory.locked ? LOCK_SYMBOL : LOVE_SYMBOL
  );
  anchor.setAttribute("aria-hidden", "true");

  const wrap = createElement("div", "timeline-item__wrap");
  const card = createElement("div", "memory-card");
  if (!memory.locked) card.classList.add("unlocked");

  const inner = createElement("div", "memory-card__inner");

  const front = createElement("section", "memory-face memory-face--front");
  front.append(
    createElement("p", "memory-phase", memory.phase),
    createElement("h3", "memory-title", memory.title),
    createElement("p", "memory-date", memory.date),
    createElement(
      "p",
      "memory-status",
      memory.locked
        ? "Memoria protegida. Clique para responder a pergunta secreta."
        : "Sem senha: um recado aberto sobre tudo o que ainda vamos viver."
    )
  );

  const action = createElement(
    "button",
    "memory-action",
    memory.locked ? "Desbloquear card" : "Capitulo aberto"
  );
  action.type = "button";
  action.dataset.memoryId = memory.id;
  action.disabled = !memory.locked;
  front.append(action);

  const back = createElement("section", "memory-face memory-face--back");
  const image = createElement("img", "memory-image");
  image.alt = `Memoria: ${memory.title}`;
  image.loading = "lazy";
  image.src = memory.reveal?.imageUrl || "/assets/memory-placeholder.svg";
  image.style.objectPosition = memory.reveal?.imagePosition || "center center";

  const revealText = createElement(
    "p",
    "memory-reveal",
    memory.reveal?.message || "Esta lembranca sera revelada quando a resposta certa aparecer."
  );

  back.append(image, revealText);
  inner.append(front, back);
  card.append(inner);
  wrap.append(card);
  item.append(anchor, wrap);

  return item;
}

function renderExperience() {
  const { heroVideoUrl, cinematicVideoUrl, galleryPhotos } = state.experience;

  if (heroVideoEl && heroFrameEl) {
    if (heroVideoUrl) {
      heroVideoEl.src = heroVideoUrl;
      heroVideoEl.currentTime = 0;
      heroVideoEl.volume = state.heroLastVolume;
      heroVideoEl.muted = true;
      heroFrameEl.classList.remove("no-video");
      heroVideoEl.play().catch(() => {});
    } else {
      heroFrameEl.classList.add("no-video");
      heroVideoEl.removeAttribute("src");
      heroVideoEl.load();
    }
  }

  syncHeroVideoControls();

  if (cinemaVideoEl && cinemaShellEl) {
    const videoSource = cinematicVideoUrl || heroVideoUrl;
    if (videoSource) {
      cinemaVideoEl.src = videoSource;
      cinemaShellEl.classList.remove("hidden");
    } else {
      cinemaShellEl.classList.add("hidden");
    }
  }

  if (galleryEl) {
    galleryEl.innerHTML = "";

    if (!Array.isArray(galleryPhotos) || galleryPhotos.length === 0) {
      galleryEl.append(
        createElement(
          "p",
          "gallery-placeholder",
          "Adicione fotos em public/media/fotos para preencher esta galeria automaticamente."
        )
      );
      return;
    }

    galleryPhotos.forEach((photo, index) => {
      const photoUrl =
        typeof photo === "string" ? photo : typeof photo?.url === "string" ? photo.url : "";
      const photoPosition =
        typeof photo === "object" && typeof photo?.position === "string"
          ? photo.position
          : "center center";
      if (!photoUrl) return;

      const figure = createElement("figure", "gallery-item");
      figure.style.animationDelay = `${Math.min(index * 90, 600)}ms`;

      const image = createElement("img");
      image.src = photoUrl;
      image.alt = `Momento romantico ${index + 1}`;
      image.loading = "lazy";
      image.style.objectPosition = photoPosition;

      const caption = createElement("figcaption", "gallery-item__caption", `Capitulo ${index + 1}`);

      figure.append(image, caption);
      galleryEl.append(figure);
    });
  }
}

function renderTimeline() {
  timelineEl.innerHTML = "";
  state.memories.forEach((memory, index) => {
    timelineEl.append(createCard(memory, index));
  });
}

function openModal(memoryId) {
  const memory = state.memories.find((item) => item.id === memoryId);
  if (!memory || !memory.locked) return;

  state.activeMemoryId = memory.id;
  modalPhaseEl.textContent = memory.phase;
  modalTitleEl.textContent = memory.title;
  modalQuestionEl.textContent = memory.question || "Responda para desbloquear.";
  modalFeedbackEl.textContent = "";
  modalFeedbackEl.className = "modal__feedback";
  answerInput.value = "";

  modalEl.classList.remove("hidden");
  requestAnimationFrame(() => answerInput.focus());
}

function closeModal() {
  if (state.isSubmitting) return;
  state.activeMemoryId = null;
  modalEl.classList.add("hidden");
}

function setFeedback(message, mode = "neutral") {
  modalFeedbackEl.textContent = message;
  modalFeedbackEl.className = "modal__feedback";
  if (mode === "error") modalFeedbackEl.classList.add("error");
  if (mode === "success") modalFeedbackEl.classList.add("success");
}

function markMemoryAsUnlocked(memoryId, reveal) {
  const memory = state.memories.find((item) => item.id === memoryId);
  if (!memory) return;

  memory.locked = false;
  memory.reveal = reveal;

  const item = timelineEl.querySelector(`.timeline-item[data-memory-id="${memoryId}"]`);
  if (!item) return;

  const anchor = item.querySelector(".timeline-item__anchor");
  const card = item.querySelector(".memory-card");
  const action = item.querySelector(".memory-action");
  const status = item.querySelector(".memory-status");
  const image = item.querySelector(".memory-image");
  const text = item.querySelector(".memory-reveal");

  if (anchor) anchor.textContent = LOVE_SYMBOL;
  if (image) image.src = reveal.imageUrl;
  if (image) image.style.objectPosition = reveal.imagePosition || "center center";
  if (text) text.textContent = reveal.message;
  if (status) status.textContent = "Memoria revivida com sucesso.";

  if (action) {
    action.disabled = true;
    action.textContent = "Memoria revelada";
  }

  if (card) {
    card.classList.add("unlocked");
  }
}

async function loadMemories() {
  const response = await fetch("/api/memories");
  if (!response.ok) {
    throw new Error("Nao foi possivel carregar as memorias.");
  }

  const payload = await response.json();
  state.memories = Array.isArray(payload.memories) ? payload.memories : [];
  renderTimeline();
}

async function loadExperience() {
  const response = await fetch("/api/experience");
  if (!response.ok) {
    throw new Error("Nao foi possivel carregar as midias da experiencia.");
  }

  const payload = await response.json();
  state.experience = {
    heroVideoUrl: typeof payload.heroVideoUrl === "string" ? payload.heroVideoUrl : "",
    cinematicVideoUrl:
      typeof payload.cinematicVideoUrl === "string" ? payload.cinematicVideoUrl : "",
    galleryPhotos: Array.isArray(payload.galleryPhotos) ? payload.galleryPhotos : []
  };

  renderExperience();
}

async function unlockMemory(memoryId, answer) {
  const response = await fetch(`/api/memories/${encodeURIComponent(memoryId)}/unlock`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ answer })
  });

  const payload = await response.json().catch(() => ({}));
  return { ok: response.ok, payload };
}

timelineEl.addEventListener("click", (event) => {
  const button = event.target.closest(".memory-action");
  if (!button || button.disabled) return;
  openModal(button.dataset.memoryId);
});

if (heroVideoEl) {
  heroVideoEl.addEventListener("loadedmetadata", syncHeroVideoControls);
  heroVideoEl.addEventListener("timeupdate", syncHeroVideoControls);
  heroVideoEl.addEventListener("play", syncHeroVideoControls);
  heroVideoEl.addEventListener("pause", syncHeroVideoControls);
  heroVideoEl.addEventListener("volumechange", syncHeroVideoControls);
}

if (heroPlayToggleEl && heroVideoEl) {
  heroPlayToggleEl.addEventListener("click", async () => {
    if (!hasHeroSource()) return;

    if (heroVideoEl.paused) {
      await heroVideoEl.play().catch(() => {});
    } else {
      heroVideoEl.pause();
    }
    syncHeroVideoControls();
  });
}

if (heroBackwardEl && heroVideoEl) {
  heroBackwardEl.addEventListener("click", () => {
    if (!hasHeroSource()) return;
    heroVideoEl.currentTime = Math.max(0, heroVideoEl.currentTime - 10);
    syncHeroVideoControls();
  });
}

if (heroForwardEl && heroVideoEl) {
  heroForwardEl.addEventListener("click", () => {
    if (!hasHeroSource()) return;
    const duration = Number.isFinite(heroVideoEl.duration) ? heroVideoEl.duration : 0;
    if (!duration) return;
    heroVideoEl.currentTime = Math.min(duration, heroVideoEl.currentTime + 10);
    syncHeroVideoControls();
  });
}

if (heroProgressEl && heroVideoEl) {
  heroProgressEl.addEventListener("input", () => {
    if (!hasHeroSource()) return;
    const targetTime = Number(heroProgressEl.value);
    if (!Number.isFinite(targetTime)) return;
    heroVideoEl.currentTime = targetTime;
  });
}

if (heroMuteToggleEl && heroVideoEl) {
  heroMuteToggleEl.addEventListener("click", async () => {
    if (!hasHeroSource()) return;

    const isMuted = heroVideoEl.muted || heroVideoEl.volume === 0;
    if (isMuted) {
      const restoredVolume = state.heroLastVolume > 0 ? state.heroLastVolume : 0.7;
      heroVideoEl.muted = false;
      heroVideoEl.volume = restoredVolume;
      await heroVideoEl.play().catch(() => {});
    } else {
      state.heroLastVolume = heroVideoEl.volume > 0 ? heroVideoEl.volume : state.heroLastVolume;
      heroVideoEl.muted = true;
    }

    syncHeroVideoControls();
  });
}

if (heroVolumeEl && heroVideoEl) {
  heroVolumeEl.addEventListener("input", async () => {
    if (!hasHeroSource()) return;

    const volume = Number(heroVolumeEl.value);
    if (!Number.isFinite(volume)) return;

    heroVideoEl.volume = Math.min(1, Math.max(0, volume));
    heroVideoEl.muted = heroVideoEl.volume === 0;
    if (heroVideoEl.volume > 0) {
      state.heroLastVolume = heroVideoEl.volume;
      await heroVideoEl.play().catch(() => {});
    }

    syncHeroVideoControls();
  });
}

closeModalButton.addEventListener("click", closeModal);

modalEl.addEventListener("click", (event) => {
  if (event.target === modalEl) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modalEl.classList.contains("hidden")) {
    closeModal();
  }
});

answerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.isSubmitting || !state.activeMemoryId) return;

  const answer = answerInput.value.trim();
  if (!answer) {
    setFeedback("Escreva uma resposta para tentar desbloquear.", "error");
    return;
  }

  state.isSubmitting = true;
  answerSubmit.disabled = true;
  setFeedback("Validando memoria...");

  try {
    const { ok, payload } = await unlockMemory(state.activeMemoryId, answer);

    if (!ok || !payload.success) {
      setFeedback(payload.message || "Resposta invalida. Tente de novo.", "error");
      return;
    }

    markMemoryAsUnlocked(state.activeMemoryId, payload.memory);
    setFeedback("Memoria desbloqueada.", "success");

    window.setTimeout(() => {
      closeModal();
    }, 580);
  } catch (error) {
    setFeedback("Falha de conexao com o servidor.", "error");
  } finally {
    state.isSubmitting = false;
    answerSubmit.disabled = false;
  }
});

async function initializeApp() {
  syncHeroVideoControls();

  try {
    await loadMemories();
  } catch (error) {
    timelineEl.innerHTML = "";
    const notice = createElement("p", "memory-status");
    notice.textContent = error.message || "Erro ao iniciar a aplicacao.";
    timelineEl.append(notice);
  }

  try {
    await loadExperience();
  } catch (error) {
    renderExperience();
  }
}

initializeApp();
