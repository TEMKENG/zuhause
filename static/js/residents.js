/* Shared household profiles with local camera processing. */
(function () {
  "use strict";

  const MATCH_DISTANCE = 0.46;
  const MATCH_MARGIN = 0.08;
  const SAMPLES = 3;
  const MAX_PROFILES = 100;
  const LEGACY_KEY = "zuhause_residents_v1";
  const PREFERENCE_KEY = "zuhause_resident_camera_v2";
  const ENDPOINT = "/api/residents";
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

  const { $, toast, request, key } = window.ZuhauseAPI;
  const form = $("residentForm");
  const nameField = $("residentName");
  const consent = $("residentConsent");
  const add = $("residentAdd");
  const list = $("residentList");
  const legacyPanel = $("residentLegacy");
  const legacyList = $("residentLegacyList");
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
  let profiles = [];
  let legacyProfiles = readLegacyProfiles();
  let enabled = false;
  let connected = false;
  let busy = false;
  let requestVersion = 0;
  let stream;
  let timer;
  let models;
  let generation = 0;
  let activeMode = "";
  let inference;
  let pendingSpeech;
  let resting = false;

  function readLegacyProfiles() {
    try {
      const saved = JSON.parse(localStorage.getItem(LEGACY_KEY));
      return saved.profiles.filter(profile => profile &&
        typeof profile.id === "string" && typeof profile.name === "string" &&
        profile.name.length > 0 && profile.name.length <= 40 &&
        Array.isArray(profile.samples) && profile.samples.length === SAMPLES &&
        profile.samples.every(validDescriptor));
    } catch (error) {
      return [];
    }
  }

  function readPreference() {
    try {
      return localStorage.getItem(PREFERENCE_KEY) === "on";
    } catch (error) {
      return false;
    }
  }

  function setPreference(value) {
    enabled = value;
    try {
      localStorage.setItem(PREFERENCE_KEY, value ? "on" : "off");
    } catch (error) {
      // The preference still applies to the current tab.
    }
  }

  function api(path, body) {
    return new Promise((resolve, reject) => {
      request(path, body, (error, data) => error ? reject(error) : resolve(data));
    });
  }

  function discardTemplates() {
    requestVersion++;
    profiles = profiles.map(({ id, name }) => ({ id, name }));
  }

  async function refresh() {
    if (!window.isSecureContext || !key || document.hidden) return;
    const version = ++requestVersion;
    const needsTemplates = enabled && cameraAvailable && !resting;
    try {
      const data = await api(ENDPOINT);
      if (version !== requestVersion) return;
      const roster = data.profiles;
      const reusable = needsTemplates && roster.length === profiles.length &&
        roster.every((entry, index) => entry.id === profiles[index].id &&
          entry.name === profiles[index].name && Array.isArray(profiles[index].samples));
      if (needsTemplates && roster.length && !reusable) {
        profiles = profiles.filter(profile => roster.some(entry => entry.id === profile.id));
        const templates = await api(ENDPOINT + "?templates=1");
        if (version !== requestVersion) return;
        profiles = templates.profiles;
      } else if (!reusable) {
        profiles = roster;
      }
      if (!connected && cameraAvailable) status.textContent = "";
      connected = true;
      if (!profiles.length && activeMode === "watch") stop();
      render();
      resume();
    } catch (error) {
      if (version !== requestVersion) return;
      connected = false;
      profiles = [];
      stop();
      status.textContent = error.message || "Bewohnerliste konnte nicht geladen werden.";
    }
  }

  function profileRow(profile, actions) {
    const row = document.createElement("li");
    const label = document.createElement("span");
    const controls = document.createElement("div");
    controls.className = "chip-row";
    label.textContent = profile.name;
    for (const [text, action, availableOffline] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn-ghost btn-sm";
      button.textContent = text;
      button.setAttribute("aria-label", profile.name + ": " + text);
      button.disabled = busy || (!availableOffline && !connected) || activeMode === "enroll";
      button.onclick = action;
      controls.append(button);
    }
    row.append(label, controls);
    return row;
  }

  function forgetLegacy(profile) {
    const remaining = legacyProfiles.filter(entry => entry.id !== profile.id);
    try {
      if (remaining.length) localStorage.setItem(LEGACY_KEY, JSON.stringify({ profiles: remaining }));
      else localStorage.removeItem(LEGACY_KEY);
      legacyProfiles = remaining;
    } catch (error) {
      toast("Lokales Altprofil konnte nicht entfernt werden", profile.name);
    }
  }

  async function mutate(body, onSuccess) {
    if (busy || !connected) return;
    busy = true;
    render();
    try {
      await api(ENDPOINT, body);
      onSuccess();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      busy = false;
      render();
      await refresh();
    }
  }

  function render() {
    add.disabled = !cameraAvailable || !connected || busy || activeMode === "enroll" ||
      profiles.length >= MAX_PROFILES;
    toggle.disabled = !cameraAvailable || activeMode === "enroll" || (!enabled && (!connected || !profiles.length));
    toggle.textContent = enabled ? "Begrüßung pausieren" : "Begrüßung einschalten";
    list.textContent = "";
    for (const profile of profiles) {
      list.append(profileRow(profile, [["Löschen", () => {
        if (!window.confirm("Profil von " + profile.name + " aus dem gemeinsamen Haushalt löschen?")) return;
        mutate({ action: "delete", id: profile.id }, () => {
          profiles = profiles.filter(entry => entry.id !== profile.id);
          if (!profiles.length && activeMode === "watch") stop();
          status.textContent = "Gemeinsames Profil gelöscht.";
        });
      }]]));
    }
    legacyPanel.hidden = !legacyProfiles.length;
    legacyList.textContent = "";
    for (const profile of legacyProfiles) {
      legacyList.append(profileRow(profile, [
        ["Übernehmen", () => {
          if (!window.confirm("Hat " + profile.name + " zugestimmt, dass dieses Profil samt Gesichtsmerkmalen im Haushalt genutzt wird?")) return;
          mutate({ action: "add", consent: true, name: profile.name, samples: profile.samples }, () => {
            forgetLegacy(profile);
            status.textContent = "Profil in den Haushalt übernommen.";
          });
        }],
        ["Lokal entfernen", () => {
          if (!window.confirm("Das bisherige lokale Profil von " + profile.name + " entfernen?")) return;
          forgetLegacy(profile);
          render();
        }, true]
      ]));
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
    setPreference(false);
    discardTemplates();
    stop();
    status.textContent = "Kamera ist pausiert.";
    refresh();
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
      if (mode === "watch") {
        setPreference(false);
        discardTemplates();
        render();
      }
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
                stop();
                await mutate({ action: "add", consent: true, name, samples }, () => {
                  form.reset();
                  status.textContent = "Profil gespeichert. Es steht jetzt im Haushalt zur Verfügung.";
                });
                return;
              }
            } else {
              samples.length = 0;
            }
          } else if (result) {
            const profile = gate({
              empty: result.empty,
              profile: validDescriptor(result.sample) ? identify(profiles, result.sample) : null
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
    if (cameraAvailable && connected && enabled && profiles.length &&
        profiles.every(profile => Array.isArray(profile.samples)) && !document.hidden && !resting && !activeMode) {
      start("watch");
    }
  }

  form.onsubmit = event => {
    event.preventDefault();
    const name = nameField.value.trim();
    if (name && consent.checked && cameraAvailable && connected && !busy && !document.hidden && !resting) {
      start("enroll", name);
    }
  };
  toggle.onclick = () => {
    if (enabled) pause();
    else {
      setPreference(true);
      render();
      refresh();
    }
  };
  indicator.onclick = pause;
  test.onclick = () => {
    if (!greet(profiles.length ? profiles[0].name : "")) {
      status.textContent = "Keine lokale deutsche Stimme verfügbar. Die Begrüßung erscheint als Text.";
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      discardTemplates();
      stop();
    } else refresh();
  });
  document.addEventListener("zuhause:rest", event => {
    resting = event.detail;
    if (resting) {
      discardTemplates();
      stop();
    }
    refresh();
  });
  document.addEventListener("zuhause:tab", event => {
    if (event.detail !== "settings" && activeMode === "enroll") {
      stop();
      status.textContent = "Profileinrichtung abgebrochen.";
      resume();
    }
    if (event.detail === "settings") refresh();
  });
  window.addEventListener("pagehide", () => {
    discardTemplates();
    stop();
  });
  window.addEventListener("pageshow", refresh);
  window.addEventListener("online", refresh);
  window.addEventListener("offline", () => {
    connected = false;
    discardTemplates();
    stop();
    status.textContent = "Verbindung zum Heimserver fehlt. Die Kamera ist pausiert.";
  });
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
  window.addEventListener("storage", event => {
    if (event.key === LEGACY_KEY || event.key === null) legacyProfiles = readLegacyProfiles();
    if (event.key === PREFERENCE_KEY || event.key === null) {
      enabled = readPreference();
      discardTemplates();
      stop();
      refresh();
    }
    render();
  });
  window.ZuhauseResidents = { isWatching: () => activeMode === "watch", refresh };
  enabled = readPreference();
  render();
  if (!cameraAvailable) {
    status.textContent = window.isSecureContext
      ? "Dieser Browser unterstützt keinen Kamerazugriff."
      : "Öffne Zuhause. über die sichere HTTPS-Adresse im Heimnetz, um die Frontkamera zu nutzen.";
  } else if (!key) {
    status.textContent = "Öffne Zuhause. mit dem Zugangsschlüssel deines Haushalts.";
  }
  refresh();
  setInterval(refresh, 30000);
})();
