(() => {
      const scene = document.getElementById("scene");
      const canvas = document.getElementById("snow");
      const context = canvas.getContext("2d");
      const stars = document.getElementById("stars");
      const button = document.getElementById("magicButton");
      const musicButton = document.getElementById("musicButton");
      const musicStatus = document.getElementById("musicStatus");
      const snowPal = document.getElementById("snowPal");
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

      if (!context) return;

      const starCount = Math.min(95, Math.floor(window.innerWidth / 13));
      for (let index = 0; index < starCount; index += 1) {
        const star = document.createElement("i");
        star.className = "star-speck";
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 67}%`;
        star.style.setProperty("--size", `${Math.random() * 2 + 1}px`);
        star.style.setProperty("--opacity", `${Math.random() * 0.55 + 0.2}`);
        star.style.setProperty("--duration", `${Math.random() * 3 + 2}s`);
        star.style.setProperty("--delay", `${Math.random() * -4}s`);
        stars.appendChild(star);
      }

      let width = 0;
      let height = 0;
      let flakes = [];
      let animationFrame = 0;
      let audioContext = null;
      let musicTimer = null;
      let musicMaster = null;
      let musicStep = 0;
      const melody = [523.25, 659.25, 587.33, 783.99, 698.46, 587.33, 523.25, 440, 493.88, 587.33, 659.25, 880, 783.99, 659.25, 587.33, 493.88];
      const bassLine = [130.81, 98, 110, 87.31];

      function playNote(frequency, startTime, duration, volume, waveform) {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        envelope.gain.setValueAtTime(0.0001, startTime);
        envelope.gain.exponentialRampToValueAtTime(volume, startTime + 0.018);
        envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(envelope);
        envelope.connect(musicMaster);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.02);
      }

      function playMusicStep() {
        if (!audioContext || !musicMaster) return;
        const startTime = audioContext.currentTime + 0.025;
        const note = melody[musicStep];
        playNote(note, startTime, 0.32, 0.12, "triangle");
        playNote(note * 2, startTime, 0.19, 0.025, "sine");

        if (musicStep % 4 === 0) {
          playNote(bassLine[Math.floor(musicStep / 4)], startTime, 0.38, 0.14, "sine");
        }
        if (musicStep % 4 === 2) {
          playNote(1567.98, startTime, 0.045, 0.018, "sine");
        }
        musicStep = (musicStep + 1) % melody.length;
      }

      async function toggleMusic() {
        if (musicTimer !== null) {
          window.clearInterval(musicTimer);
          musicTimer = null;
          if (musicMaster && audioContext) {
            musicMaster.gain.cancelScheduledValues(audioContext.currentTime);
            musicMaster.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.08);
            const pausedContext = audioContext;
            window.setTimeout(() => {
              if (musicTimer === null && audioContext === pausedContext && pausedContext.state === "running") {
                pausedContext.suspend();
              }
            }, 350);
          }
          musicButton.setAttribute("aria-pressed", "false");
          musicButton.setAttribute("aria-label", "Reproducir música navideña original");
          musicStatus.textContent = "Música pausada.";
          return;
        }

        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) throw new Error("Este navegador no permite reproducir audio.");
          if (!audioContext || audioContext.state === "closed") {
            audioContext = new AudioContextClass();
            musicMaster = null;
          }
          await audioContext.resume();
          if (!musicMaster) {
            musicMaster = audioContext.createGain();
            musicMaster.connect(audioContext.destination);
          }
          musicMaster.gain.setValueAtTime(0.0001, audioContext.currentTime);
          musicMaster.gain.setTargetAtTime(0.42, audioContext.currentTime, 0.12);
          musicStep = 0;
          playMusicStep();
          musicTimer = window.setInterval(playMusicStep, 420);
          musicButton.setAttribute("aria-pressed", "true");
          musicButton.setAttribute("aria-label", "Pausar música navideña original");
          musicStatus.textContent = "Sonando una melodía navideña instrumental original.";
        } catch (error) {
          if (audioContext && audioContext.state !== "closed") await audioContext.close();
          audioContext = null;
          musicMaster = null;
          musicButton.setAttribute("aria-pressed", "false");
          musicStatus.textContent = error instanceof Error ? error.message : "No se pudo iniciar la música.";
        }
      }

      function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        const count = reducedMotion.matches ? 35 : Math.min(150, Math.round(width / 8));
        flakes = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 2.1 + 0.6,
          speed: Math.random() * 0.75 + 0.3,
          drift: Math.random() * 0.6 - 0.3,
          opacity: Math.random() * 0.6 + 0.22
        }));
      }

      function drawSnow() {
        context.clearRect(0, 0, width, height);
        for (const flake of flakes) {
          context.beginPath();
          context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          context.fillStyle = `rgba(255, 250, 239, ${flake.opacity})`;
          context.fill();
          flake.y += flake.speed;
          flake.x += flake.drift + Math.sin(flake.y * 0.012) * 0.22;
          if (flake.y > height + 5) {
            flake.y = -5;
            flake.x = Math.random() * width;
          }
          if (flake.x < -5) flake.x = width + 5;
          if (flake.x > width + 5) flake.x = -5;
        }
        animationFrame = window.requestAnimationFrame(drawSnow);
      }

      function updateMotion() {
        window.cancelAnimationFrame(animationFrame);
        if (reducedMotion.matches) {
          drawSnow();
          window.cancelAnimationFrame(animationFrame);
        } else {
          drawSnow();
        }
      }

      button.addEventListener("click", () => {
        const isLit = scene.classList.toggle("magic");
        button.setAttribute("aria-pressed", String(isLit));
        button.setAttribute("aria-label", isLit ? "Apagar la magia del árbol" : "Encender la magia del árbol");
        button.title = isLit ? "Apagar la magia" : "Encender la magia";
      });

      musicButton.addEventListener("click", toggleMusic);

      snowPal.addEventListener("click", () => {
        if (snowPal.classList.contains("saluting")) return;
        snowPal.classList.add("saluting");
      });
      snowPal.addEventListener("animationend", (event) => {
        if (event.target.classList.contains("twig-arm")) snowPal.classList.remove("saluting");
      });

      window.addEventListener("resize", () => {
        resize();
        updateMotion();
      });
      reducedMotion.addEventListener("change", updateMotion);
      resize();
      updateMotion();
    })();
