/* Local, opt-in resident recognition. Camera frames never leave the browser. */
(function () {
  "use strict";

  const MATCH_DISTANCE = 0.46;
  const MATCH_MARGIN = 0.08;
  const SAMPLES = 3;
  const MAX_PROFILES = 20;
  const STORAGE_KEY = "zuhause_residents_v1";
  const MODEL_PATH = "/static/vendor/face-api";

  function validDescriptor(value) {
    return Array.isArray(value) && value.length === 128 && value.every(Number.isFinite);
  }

  function distance(a, b) {
    return Math.sqrt(a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0));
  }

  function score(profile, sample) {
    return Math.min(...profile.samples.map(known => distance(known, sample)));
  }

  function identify(profiles, sample) {
    const ranked = profiles.map(profile => ({ profile, distance: score(profile, sample) }))
      .sort((a, b) => a.distance - b.distance);
    const [best, next] = ranked;
    if (!best || best.distance > MATCH_DISTANCE) return null;
    if (next && next.distance - best.distance < MATCH_MARGIN) return null;
    return best.profile;
  }

  function createGreetingGate() {
    let greeted = false;
    let last = "";
    let matches = 0;
    let emptyFrames = 0;
    return function (result) {
      emptyFrames = result.empty ? emptyFrames + 1 : 0;
      if (emptyFrames >= SAMPLES) greeted = false;
      const id = result.profile ? result.profile.id : "";
      matches = id && id === last ? matches + 1 : (id ? 1 : 0);
      last = id;
      if (greeted || matches < SAMPLES) return null;
      greeted = true;
      return result.profile;
    };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { identify, createGreetingGate };
    return;
  }

  const { $, toast } = window.ZuhauseAPI;
  const form = $("residentForm");
  const nameField = $("residentName");
  const consent = $("residentConsent");
  const add = $("residentAdd");
  const list = $("residentList");
  const status = $("residentStatus");
  const preview = $("residentPreview");
  const toggle = $("residentToggle");
  const test = $("residentTest");
  const indicator = $("residentCameraActive");
  const cameraAvailable = window.isSecureContext &&
    navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function";
  const frame = document.createElement("canvas");
  const drawing = frame.getContext("2d");
  const gate = createGreetingGate();
  let data = readData();
  let stream;
  let timer;
  let models;
  let generation = 0;
  let activeMode = "";
  let inference;
  let pendingSpeech;
  let resting = false;

  function readData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const profiles = saved.profiles.filter(profile => profile &&
        typeof profile.id === "string" && typeof profile.name === "string" &&
        profile.name.length > 0 && profile.name.length <= 40 &&
        Array.isArray(profile.samples) && profile.samples.length === SAMPLES &&
        profile.samples.every(validDescriptor)).slice(0, MAX_PROFILES);
      return { profiles, enabled: saved.enabled === true };
    } catch (error) {
      return { profiles: [], enabled: false };
    }
  }

  function updateData(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      status.textContent = "Der Browser konnte die Änderung nicht speichern.";
      return false;
    }
    data = next;
    render();
    return true;
  }

  function render() {
    add.disabled = !cameraAvailable || activeMode === "enroll" ||
      data.profiles.length >= MAX_PROFILES;
    toggle.disabled = !cameraAvailable || activeMode === "enroll" || !data.profiles.length;
    toggle.textContent = activeMode === "watch" ? "Begrüßung pausieren" : "Begrüßung einschalten";
    list.textContent = "";
    for (const profile of data.profiles) {
      const row = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = profile.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn-ghost btn-sm";
      remove.textContent = "Löschen";
      remove.setAttribute("aria-label", "Profil von " + profile.name + " löschen");
      remove.onclick = () => {
        if (!window.confirm("Profil von " + profile.name + " auf diesem Tablet löschen?")) return;
        const profiles = readData().profiles.filter(entry => entry.id !== profile.id);
        stop();
        if (updateData({ profiles, enabled: data.enabled && !!profiles.length })) resume();
      };
      row.append(label, remove);
      list.append(row);
    }
  }

  function loadModels() {
    if (!models) {
      models = new Promise((resolve, reject) => {
        if (window.faceapi) return resolve(window.faceapi);
        const script = document.createElement("script");
        script.src = MODEL_PATH + "/face-api.min.js";
        script.onload = () => window.faceapi ? resolve(window.faceapi) : reject(new Error());
        script.onerror = () => { script.remove(); reject(new Error()); };
        document.head.append(script);
      }).then(async api => {
        await Promise.all([
          api.nets.tinyFaceDetector.loadFromUri(MODEL_PATH),
          api.nets.faceLandmark68TinyNet.loadFromUri(MODEL_PATH),
          api.nets.faceRecognitionNet.loadFromUri(MODEL_PATH)
        ]);
        return api;
      }).catch(error => {
        models = null;
        throw error;
      });
    }
    return models;
  }

  function stop() {
    generation++;
    clearTimeout(timer);
    activeMode = "";
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    preview.srcObject = null;
    preview.hidden = true;
    indicator.hidden = true;
    if (!inference) frame.width = 0;
    if (pendingSpeech) {
      pendingSpeech = null;
      window.speechSynthesis.cancel();
    }
    gate({ empty: false });
    render();
  }

  function pause() {
    stop();
    if (updateData({ profiles: data.profiles, enabled: false })) {
      status.textContent = "Kamera ist pausiert.";
    }
  }

  function speak(message) {
    const synth = window.speechSynthesis;
    const voice = synth && synth.getVoices().find(entry => entry.localService && /^de(?:[-_]|$)/i.test(entry.lang));
    if (!voice || !window.SpeechSynthesisUtterance) return false;
    const utterance = new window.SpeechSynthesisUtterance(message);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = utterance.onerror = () => {
      if (pendingSpeech === utterance) pendingSpeech = null;
    };
    pendingSpeech = utterance;
    synth.speak(utterance);
    return true;
  }

  function greet(name) {
    const message = name ? "Hey " + name + ", wie geht’s dir?" : "Hallo! So klingt die Begrüßung.";
    toast(message, "");
    try {
      return speak(message);
    } catch (error) {
      pendingSpeech = null;
      return false;
    }
  }

  async function detect(api) {
    if (preview.readyState < 2 || !preview.videoWidth) return null;
    frame.width = Math.min(preview.videoWidth, 480);
    frame.height = Math.round(frame.width * preview.videoHeight / preview.videoWidth);
    drawing.drawImage(preview, 0, 0, frame.width, frame.height);
    try {
      const options = new api.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
      const results = await api.detectAllFaces(frame, options).withFaceLandmarks(true).withFaceDescriptors();
      const face = results.length === 1 ? results[0] : null;
      return {
        empty: results.length === 0,
        sample: face && face.detection.box.width >= frame.width * 0.18
          ? Array.from(face.descriptor) : null
      };
    } finally {
      frame.width = 0;
    }
  }

  async function start(mode, name) {
    stop();
    const run = generation;
    activeMode = mode;
    status.textContent = "Erkennung wird geladen …";
    render();
    const samples = [];

    function fail(message) {
      if (run !== generation) return;
      stop();
      if (mode === "watch") updateData({ profiles: data.profiles, enabled: false });
      status.textContent = message;
    }

    try {
      const api = await loadModels();
      if (run !== generation) return;
      const opened = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: "user" }, width: { ideal: 480 }, height: { ideal: 360 } }
      });
      if (run !== generation) {
        opened.getTracks().forEach(track => track.stop());
        return;
      }
      stream = opened;
      stream.getVideoTracks().forEach(track => track.addEventListener("ended", () => {
        fail("Die Kamera wurde getrennt. Schalte die Begrüßung bei Bedarf wieder ein.");
      }));
      preview.srcObject = stream;
      preview.hidden = mode !== "enroll";
      indicator.hidden = false;
      await preview.play();
      if (run !== generation) return;
      status.textContent = mode === "enroll"
        ? "Schau allein und aus kurzer Entfernung in die Kamera." : "Kamera an. Die Begrüßung ist aktiv.";
      const deadline = Date.now() + 30000;

      async function step() {
        if (run !== generation) return;
        if (inference) {
          timer = setTimeout(step, 400);
          return;
        }
        if (mode === "enroll" && Date.now() > deadline) {
          fail("Die Einrichtung wurde beendet. Versuche es bei gutem Licht erneut.");
          return;
        }
        try {
          inference = detect(api);
          const result = await inference;
          if (run !== generation) return;
          if (mode === "enroll") {
            if (result && validDescriptor(result.sample)) {
              if (samples.some(sample => distance(sample, result.sample) > MATCH_DISTANCE)) {
                samples.length = 0;
              }
              samples.push(result.sample);
              status.textContent = "Gesicht erfasst (" + samples.length + "/" + SAMPLES + ").";
              if (samples.length === SAMPLES) {
                const current = readData();
                if (samples.some(sample => current.profiles.some(profile => score(profile, sample) <= MATCH_DISTANCE))) {
                  fail("Für dieses Gesicht gibt es vermutlich bereits ein Profil.");
                  return;
                }
                if (current.profiles.length >= MAX_PROFILES) {
                  fail("Auf diesem Tablet sind bereits alle Profilplätze belegt.");
                  return;
                }
                const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
                stop();
                if (updateData({ ...current, profiles: [...current.profiles, { id, name, samples }] })) {
                  form.reset();
                  if (data.enabled) resume();
                  else status.textContent = "Profil gespeichert. Schalte die Begrüßung ein, wenn du bereit bist.";
                }
                return;
              }
            } else {
              samples.length = 0;
            }
          } else if (result) {
            const profile = gate({
              empty: result.empty,
              profile: validDescriptor(result.sample) ? identify(data.profiles, result.sample) : null
            });
            if (profile) greet(profile.name);
          }
        } catch (error) {
          fail("Die Gesichtserkennung konnte nicht ausgeführt werden.");
          return;
        } finally {
          inference = null;
        }
        if (run === generation) timer = setTimeout(step, 600);
      }
      step();
    } catch (error) {
      fail(error.name === "NotAllowedError"
        ? "Die Kamera ist nicht freigegeben. Prüfe die Berechtigungen dieser Seite."
        : "Kamera oder Erkennungsmodell nicht verfügbar. Prüfe die Kamera und lade die Seite neu.");
    }
  }

  function resume() {
    if (cameraAvailable && data.enabled && data.profiles.length && !document.hidden && !resting && !activeMode) {
      start("watch");
    }
  }

  form.onsubmit = event => {
    event.preventDefault();
    const name = nameField.value.trim();
    if (name && consent.checked && cameraAvailable && !document.hidden && !resting) {
      start("enroll", name);
    }
  };
  toggle.onclick = () => {
    if (activeMode === "watch") pause();
    else if (updateData({ profiles: data.profiles, enabled: true })) resume();
  };
  indicator.onclick = pause;
  test.onclick = () => {
    if (!greet(data.profiles.length ? data.profiles[0].name : "")) {
      status.textContent = "Keine lokale deutsche Stimme verfügbar. Die Begrüßung erscheint als Text.";
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else resume();
  });
  document.addEventListener("zuhause:rest", event => {
    resting = event.detail;
    if (resting) stop();
    else resume();
  });
  document.addEventListener("zuhause:tab", event => {
    if (event.detail !== "settings" && activeMode === "enroll") {
      stop();
      status.textContent = "Profileinrichtung abgebrochen.";
      resume();
    }
  });
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", resume);
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
  window.addEventListener("storage", event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    data = readData();
    stop();
    resume();
  });
  window.ZuhauseResidents = { isWatching: () => activeMode === "watch" };
  render();
  if (!cameraAvailable) {
    status.textContent = window.isSecureContext
      ? "Dieser Browser unterstützt keinen Kamerazugriff."
      : "Öffne Zuhause. über die sichere HTTPS-Adresse im Heimnetz, um die Frontkamera zu nutzen.";
  }
  resume();
})();
