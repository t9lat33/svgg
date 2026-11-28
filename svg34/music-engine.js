(function () {
  "use strict";

  var API = "https://t9os.space/api/music";
  var STATE_KEY = "niche-music-state";
  var RECENT_KEY = "niche-music-recent";
  var VOLUME_KEY = "niche-music-volume";
  var MAX_RECENT = 12;

  function artistName(track) {
    var artist = track && track.artist;
    return typeof artist === "string" ? artist : (artist && artist.name) || "";
  }

  function keyOf(track) {
    return (track.source || "ytm") + ":" + track.id;
  }

  function artURL(url) {
    return url ? API + "/art?u=" + encodeURIComponent(url) : "";
  }

  function streamURL(track) {
    var params = new URLSearchParams();
    params.set("id", String(track.id));
    params.set("source", track.source || "ytm");
    if (track.title) params.set("title", track.title);
    if (track.artist) params.set("artist", artistName(track));
    if (track.duration) params.set("duration", String(track.duration));
    if (track.isrc) params.set("isrc", track.isrc);
    return API + "/stream?" + params.toString();
  }

  window.__musicAPI = API;
  window.__musicArtistName = artistName;
  window.__musicKeyOf = keyOf;
  window.__musicArtURL = artURL;

  window.__createMusicEngine = function () {
    var audio = document.createElement("audio");
    audio.preload = "auto";
    audio.id = "m-audio";
    audio.setAttribute("playsinline", "");
    audio.style.display = "none";

    var state = {
      queue: [],
      index: -1,
      playing: false,
      loading: false,
      loadText: "",
      loadStart: 0,
      time: 0,
      duration: 0,
      volume: 0.85
    };

    var listeners = [];
    var token = 0;
    var watchdog = 0;
    var loadTicker = 0;
    var lastSaved = "";
    var lastVolume = 0.85;
    var startAt = 0;
    var saveTick = 0;
    var prefetchTimer = 0;
    var prefetchCtl = null;

    function current() {
      return state.queue[state.index] || null;
    }

    function getState() {
      return {
        queue: state.queue.slice(),
        index: state.index,
        track: current(),
        playing: state.playing,
        loading: state.loading,
        loadText: state.loadText,
        loadStart: state.loadStart,
        time: state.time,
        duration: state.duration,
        volume: state.volume
      };
    }

    function emit(type, payload) {
      var snapshot = getState();
      var list = listeners.slice();
      for (var i = 0; i < list.length; i++) {
        try {
          list[i](type || "state", snapshot, payload);
        } catch (error) {}
      }
    }

    function on(listener) {
      if (typeof listener !== "function") return function () {};
      listeners.push(listener);
      return function () {
        listeners = listeners.filter(function (item) {
          return item !== listener;
        });
      };
    }

    function save() {
      try {
        localStorage.setItem(
          STATE_KEY,
          JSON.stringify({
            queue: state.queue,
            index: state.index,
            time: state.time,
            volume: state.volume
          })
        );
      } catch (error) {}
    }

    function restore() {
      var raw = null;
      try {
        raw = localStorage.getItem(STATE_KEY);
      } catch (error) {
        return;
      }
      if (!raw) return;
      try {
        var data = JSON.parse(raw);
        if (!data || !Array.isArray(data.queue) || !data.queue.length) return;
        state.queue = data.queue;
        state.index = Math.max(0, Math.min(Number(data.index) || 0, state.queue.length - 1));
        state.time = Math.max(0, Number(data.time) || 0);
        state.duration = Number(state.queue[state.index].duration) || 0;
        if (Number.isFinite(Number(data.volume))) state.volume = Math.max(0, Math.min(1, Number(data.volume)));
      } catch (error) {}
    }

    function loadRecent() {
      try {
        var parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        return Array.isArray(parsed) ? parsed.filter(function (track) {
          return track && track.id != null;
        }).slice(0, MAX_RECENT) : [];
      } catch (error) {
        return [];
      }
    }

    function saveRecent(track) {
      try {
        var list = loadRecent().filter(function (item) {
          return keyOf(item) !== keyOf(track);
        });
        list.unshift(track);
        localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
      } catch (error) {}
    }

    function duration() {
      if (Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
      var track = current();
      return track && Number(track.duration) > 0 ? Number(track.duration) : 0;
    }

    function setVolume(value, persist) {
      var amount = Math.max(0, Math.min(1, Number(value) || 0));
      audio.volume = amount;
      state.volume = amount;
      if (amount > 0) lastVolume = amount;
      if (persist) {
        try {
          localStorage.setItem(VOLUME_KEY, String(amount));
        } catch (error) {}
      }
      emit("volume");
    }

    function toggleMute() {
      setVolume(state.volume > 0 ? 0 : lastVolume || 0.85, true);
    }

    function initVolume() {
      var saved = 0.85;
      try {
        var raw = localStorage.getItem(VOLUME_KEY);
        if (raw !== null && Number.isFinite(Number(raw))) saved = Number(raw);
      } catch (error) {}
      lastVolume = saved > 0 ? saved : 0.85;
      setVolume(saved, false);
    }

    function paintLoadStatus() {
      if (!state.loading) return;
      emit("loading");
    }

    function beginLoad(text) {
      state.loading = true;
      state.loadText = text || "Preparing track…";
      state.loadStart = Date.now();
      clearInterval(loadTicker);
      loadTicker = setInterval(paintLoadStatus, 1000);
      clearTimeout(watchdog);
      watchdog = setTimeout(function () {
        if (!state.loading) return;
        endLoad();
        audio.pause();
        emit("error", "That track is taking too long to prepare. Try another one.");
      }, 120000);
      emit("loading");
    }

    function endLoad() {
      state.loading = false;
      clearInterval(loadTicker);
      clearTimeout(watchdog);
    }

    function warmTrack(track) {
      if (!track) return;
      try {
        if (prefetchCtl) prefetchCtl.abort();
      } catch (error) {}
      var ctl = null;
      try {
        ctl = new AbortController();
      } catch (error) {}
      prefetchCtl = ctl;
      try {
        fetch(streamURL(track), {
          headers: { Range: "bytes=0-1" },
          signal: ctl ? ctl.signal : undefined
        }).then(function (response) {
          try {
            if (response.body && response.body.cancel) response.body.cancel();
          } catch (error) {}
        }).catch(function () {});
      } catch (error) {}
    }

    function schedulePrefetch() {
      clearTimeout(prefetchTimer);
      prefetchTimer = setTimeout(function () {
        if (!state.playing) return;
        var upcoming = state.queue[state.index + 1];
        if (upcoming) warmTrack(upcoming);
      }, 4000);
    }

    function updateMediaSession(track) {      if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined" || !track) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title || "",
          artist: artistName(track) || "",
          album: track.album || "",
          artwork: track.artwork ? [{ src: artURL(track.artwork), sizes: "512x512" }] : []
        });
      } catch (error) {}
    }

    function attemptPlay(mine) {
      var promise = audio.play();
      if (promise && promise.catch) {
        promise.catch(function (error) {
          if (mine && mine !== token) return;
          if (error && error.name === "AbortError") return;
          endLoad();
          state.playing = false;
          emit("error", "Couldn't play this track. Try another one.");
        });
      }
    }

    function loadCurrent(autoplay, offset) {
      var track = current();
      if (!track) return;
      clearTimeout(prefetchTimer);
      try {
        if (prefetchCtl) prefetchCtl.abort();
      } catch (error) {}
      token += 1;
      var mine = token;
      startAt = Math.max(0, Number(offset) || 0);
      state.time = startAt;
      state.duration = Number(track.duration) || 0;
      state.playing = false;
      beginLoad("Preparing track…");
      audio.pause();
      audio.src = streamURL(track);
      audio.load();
      save();
      updateMediaSession(track);
      emit("track");
      if (autoplay) attemptPlay(mine);
    }

    function setQueue(list, index, autoplay) {
      if (!Array.isArray(list) || !list.length) return;
      state.queue = list.slice();
      state.index = Math.max(0, Math.min(Number(index) || 0, state.queue.length - 1));
      loadCurrent(autoplay !== false, 0);
    }

    function playAt(index) {
      if (!state.queue[index]) return;
      if (index === state.index && audio.currentSrc) {
        toggle();
        return;
      }
      state.index = index;
      loadCurrent(true, 0);
    }

    function toggle() {
      if (!state.queue.length) {
        emit("error", "Pick a track first.");
        return;
      }
      if (audio.paused) {
        if (!audio.currentSrc) {
          loadCurrent(true, state.time || 0);
          return;
        }
        if (!state.loading) beginLoad("Buffering…");
        attemptPlay(0);
        return;
      }
      audio.pause();
    }

    function prev() {
      if (!state.queue.length) return;
      if (audio.currentTime > 4) {
        audio.currentTime = 0;
        return;
      }
      if (state.index > 0) {
        state.index -= 1;
        loadCurrent(true, 0);
      } else {
        audio.currentTime = 0;
      }
    }

    function next() {
      if (!state.queue.length) return;
      if (state.index < state.queue.length - 1) {
        state.index += 1;
        loadCurrent(true, 0);
        return;
      }
      audio.pause();
      audio.currentTime = 0;
      emit("error", "That's the end of the queue.");
    }

    function seek(seconds) {
      var target = Math.max(0, Math.min(Number(seconds) || 0, duration() || Number(seconds) || 0));
      state.time = target;
      try {
        audio.currentTime = target;
      } catch (error) {}
      emit("time");
    }

    function stop() {
      audio.pause();
      token += 1;
      endLoad();
      state.playing = false;
      state.index = -1;
      state.time = 0;
      state.duration = 0;
      try {
        audio.removeAttribute("src");
        audio.load();
      } catch (error) {}
      save();
      emit("stop");
    }

    audio.addEventListener("playing", function () {
      endLoad();
      state.playing = true;
      schedulePrefetch();
      var track = current();
      if (track && keyOf(track) !== lastSaved) {
        lastSaved = keyOf(track);
        saveRecent(track);
      }
      updateMediaSession(track);
      emit("playing");
    });

    audio.addEventListener("pause", function () {
      clearTimeout(prefetchTimer);
      state.playing = false;
      emit("pause");
    });

    audio.addEventListener("waiting", function () {
      if (audio.currentSrc && !audio.paused) beginLoad("Buffering…");
    });

    audio.addEventListener("loadedmetadata", function () {
      if (startAt > 0) {
        try {
          audio.currentTime = startAt;
        } catch (error) {}
        startAt = 0;
      }
      state.duration = duration();
      emit("meta");
    });

    audio.addEventListener("timeupdate", function () {
      state.time = Number(audio.currentTime) || 0;
      state.duration = duration();
      emit("time");
      saveTick += 1;
      if (saveTick >= 25) {
        saveTick = 0;
        save();
      }
    });

    audio.addEventListener("ended", function () {
      if (state.index >= 0 && state.index < state.queue.length - 1) {
        state.index += 1;
        loadCurrent(true, 0);
        return;
      }
      state.playing = false;
      emit("pause");
    });

    audio.addEventListener("error", function () {
      if (!token) return;
      var mediaError = audio.error;
      if (mediaError && mediaError.code === 1) return;
      endLoad();
      state.playing = false;
      emit("error", "This track could not be prepared. Try another one.");
    });

    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.setActionHandler("play", function () {
          toggle();
        });
        navigator.mediaSession.setActionHandler("pause", function () {
          audio.pause();
        });
        navigator.mediaSession.setActionHandler("previoustrack", function () {
          prev();
        });
        navigator.mediaSession.setActionHandler("nexttrack", function () {
          next();
        });
      } catch (error) {}
    }

    if (document.body) document.body.appendChild(audio);
    else document.addEventListener("DOMContentLoaded", function () {
      document.body.appendChild(audio);
    });

    initVolume();
    restore();
    state.volume = audio.volume;

    return {
      audio: audio,
      getState: getState,
      on: on,
      setQueue: setQueue,
      playAt: playAt,
      toggle: toggle,
      play: function () {
        toggle();
      },
      pause: function () {
        if (!audio.paused) audio.pause();
        state.playing = false;
        emit("pause");
      },
      next: next,
      prev: prev,
      seek: seek,
      prefetch: warmTrack,
      stop: stop,
      setVolume: setVolume,
      toggleMute: toggleMute,
      save: save,
      recent: loadRecent
    };
  };
})();
