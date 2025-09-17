document.addEventListener("DOMContentLoaded", () => {
  const audio = document.getElementById("audio");
  const playBtn = document.getElementById("play");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const progress = document.getElementById("progress");
  const title = document.getElementById("title");
  const artist = document.getElementById("artist");
  const cover = document.getElementById("cover");
  const volume = document.getElementById("volume");
  const playlistContainer = document.getElementById("playlist");
  const fileBtn = document.getElementById("File");
  const fileInput = document.getElementById("fileInput");
  const volomeOff = document.getElementById("volome-off");
  const playPath = document.getElementById("playPath");
  const volumeValue = document.getElementById("volumeValue");

  let songs = [];
  let index = 0;
  let isPlaying = false;
  let lastVolume = 50;

  function formatTime(sec) {
    if (isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  }
  // ---------- لود آهنگ‌ها از سرور ----------
  async function loadSongs() {
    try {
      const res = await fetch("songs.php");
      const serverSongs = await res.json();
      songs = serverSongs;
      if (songs.length > 0) {
        loadSong(0);
      }
    } catch (err) {
      console.error("Failed to load songs:", err);
      alert("❌ خطا در ارتباط با سرور");
    }
  }
  function loadSong(i) {
    if (!Array.isArray(songs) || songs.length === 0) {
      index = -1;
      audio.pause();
      audio.removeAttribute("src");
      title.textContent = "No Song";
      artist.textContent = "";
      cover.src = "./src/img/download.svg";
      renderPlaylist();
      return;
    }
    let idx = parseInt(i, 10);
    if (isNaN(idx)) idx = 0;
    if (idx < 0) idx = 0;
    if (idx >= songs.length) idx = songs.length - 1;
    index = idx;
    const song = songs[index];
    if (!song || !song.file) {
      console.warn("Invalid song at index", index);
      return;
    }
    audio.src = song.file;
    title.textContent = song.title || "No Song";
    artist.textContent = song.artist || "Unknown Artist";
    cover.src = song.cover || "./src/img/download.svg";
    renderPlaylist();
    let vol = parseFloat(volume.value);
    if (vol > 1) vol = vol / 100;
    if (isNaN(vol)) vol = 0.5;
    audio.volume = Math.min(Math.max(vol, 0), 1);
    updateVolumeIcon(audio.volume * 100);
  }
  function playSong() {
    if (!songs.length) return;
    audio.play();
  }
  function pauseSong() {
    audio.pause();
  }
  function nextSong() {
    audio.currentTime = 0;
    loadSong((index + 1) % songs.length);
    playSong();
  }
  function prevSong() {
    audio.currentTime = 0;
    loadSong((index - 1 + songs.length) % songs.length);
    playSong();
  }
function renderPlaylist() {
  playlistContainer.innerHTML = "";
  songs.forEach((song, idx) => {
    const div = document.createElement("div");
    div.className = `bg-zinc-700 p-2 rounded-lg mb-2 hover:bg-zinc-600 cursor-pointer flex items-center justify-between ${
      idx === index ? "bg-green-500/20" : ""
    }`;

    div.innerHTML = `
      <!-- ستون عکس -->
      <div class="flex-shrink-0 w-16">
        <img src="${song.cover || './src/img/download.svg'}" class="w-14 h-14 rounded-lg" />
      </div>

      <!-- ستون نام آهنگ -->
      <div class="flex-1 px-2 min-w-[150px]">
        <p class="font-semibold truncate" title="${song.title}">${song.title}</p>
      </div>

      <!-- ستون خواننده -->
      <div class="flex-1 px-2 min-w-[120px]">
        <p class="text-sm text-gray-400 truncate" title="${song.artist || 'Unknown Artist'}">${song.artist || 'Unknown Artist'}</p>
      </div>

      <!-- ستون مدت زمان -->
      <div class="w-20 text-sm text-gray-300 text-center">
        ${song.duration || '0:00'}
      </div>

      <!-- ستون دکمه حذف (فیکس راست) -->
      <div class="flex-shrink-0 ml-2">
        <button class="delete-btn text-red-400 hover:text-red-600 text-lg">
          <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" class="w-6 h-6">
            <path d="M3 6h18v2H3V6zm2 3h14l-1.5 12.5c-.1.8-.8 1.5-1.6 1.5H8.1c-.8 0-1.5-.7-1.6-1.5L5 9zm5 2v8h2v-8H10zm4 0v8h2v-8h-2z"/>
          </svg>
        </button>
      </div>
    `;

    // پخش آهنگ با کلیک روی ردیف
    div.addEventListener("click", () => {
      progress.value = 0;
      loadSong(idx);
      playSong();
    });

    // حذف آهنگ
    div.querySelector(".delete-btn").addEventListener("click", async (e) => {
      e.stopPropagation();
      const result = await Swal.fire({
        title: `آیا از حذف مطمئن هستی؟`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        cancelButtonText: "انصراف",
        confirmButtonText: "بله",
      });
      if (result.isConfirmed) {
        try {
          const res = await fetch("delete.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ file: song.file }),
          });
          const data = await res.json();
          if (data.success) {
            songs.splice(idx, 1);
            if (idx === index) {
              if (songs.length) loadSong(0);
              else {
                audio.pause();
                audio.src = "";
                title.textContent = "No Song";
                artist.textContent = "";
                cover.src = "./src/img/download.svg";
              }
            }
            renderPlaylist();
            Swal.fire({ title: "حذف شد!", icon: "success" });
          } else {
            Swal.fire("Error", "❌ حذف نشد: " + data.error, "error");
          }
        } catch (err) {
          console.error("Delete error:", err);
          Swal.fire("Error", "❌ خطا در حذف آهنگ", "error");
        }
      }
    });

    playlistContainer.appendChild(div);
  });
}


  // --------- کنترل دکمه‌ها ---------
  playBtn.addEventListener("click", () => {
    if (isPlaying) pauseSong();
    else playSong();
  });
  nextBtn.addEventListener("click", nextSong);
  prevBtn.addEventListener("click", prevSong);
  // همگام‌سازی وضعیت play/pause
  audio.addEventListener("play", () => {
    isPlaying = true;
    playPath.setAttribute("d", "M6 2h4v20H6zm8 0h4v20h-4z");
  });
  audio.addEventListener("pause", () => {
    isPlaying = false;
    playPath.setAttribute("d", "M4 2v20l18-10z");
  });

  // ---------- کنترل ولوم و آیکون ----------
  function updateVolumeIcon(vol) {
    vol = parseFloat(vol);
    if (vol === 0) {
      volomeOff.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"
           fill="currentColor" viewBox="0 0 24 24">
        <path d="M9 9H5v6h4l5 5V4L9 9z"/>
        <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2"/>
      </svg>`;
    } else if (vol <= 30) {
      volomeOff.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"
           fill="currentColor" viewBox="0 0 24 24">
        <path d="M9 9H5v6h4l5 5V4L9 9z"/>
      </svg>`;
    } else if (vol <= 70) {
      volomeOff.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"
           fill="currentColor" viewBox="0 0 24 24">
        <path d="M9 9H5v6h4l5 5V4L9 9z"/>
        <path d="M15.54 8.46a5 5 0 010 7.07l-1.41-1.41a3 3 0 000-4.24l1.41-1.42z"/>
      </svg>`;
    } else {
      volomeOff.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"
           fill="currentColor" viewBox="0 0 24 24">
        <path d="M9 9H5v6h4l5 5V4L9 9z"/>
        <path d="M15.54 8.46a5 5 0 010 7.07l-1.41-1.41a3 3 0 000-4.24l1.41-1.42z"/>
        <path d="M18.07 5.93a9 9 0 010 12.73l-1.41-1.41a7 7 0 000-9.9l1.41-1.42z"/>
      </svg>`;
    }
  }

  volomeOff.addEventListener("click", () => {
    if (audio.volume > 0) {
      lastVolume = audio.volume;
      audio.volume = 0;
      volume.value = 0;
    } else {
      audio.volume = lastVolume;
      volume.value = lastVolume * 100;
    }
    updateVolumeIcon(audio.volume * 100);
    volumeValue.textContent = volume.value;
    localStorage.setItem("lastVolume", lastVolume);
  });

  volume.addEventListener("input", () => {
    let vol = parseInt(volume.value);
    if (isNaN(vol)) vol = 50;
    if (vol < 0) vol = 0;
    if (vol > 100) vol = 100;
    audio.volume = vol / 100;
    volumeValue.textContent = vol;
    updateVolumeIcon(vol);

    lastVolume = audio.volume; // ← بروزرسانی lastVolume
    localStorage.setItem("playerVolume", vol);
    localStorage.setItem("lastVolume", lastVolume);
    localStorage.setItem("playerVolumeNum", volumeValue.textContent);
  });

  window.addEventListener("load", () => {
    const savedVolume = localStorage.getItem("playerVolume");
    const savedVolumeNum = localStorage.getItem("playerVolumeNum");
    const savedLastVolume = localStorage.getItem("lastVolume");

    if (savedVolume !== null) {
      volume.value = savedVolume;
      audio.volume = savedVolume / 100;
      updateVolumeIcon(savedVolume);
      volumeValue.textContent = savedVolumeNum;
    }

    if (savedLastVolume !== null) {
      lastVolume = parseFloat(savedLastVolume); // ← بارگذاری lastVolume
    }
  });

  // --------- Progress Bar ---------
  audio.addEventListener("timeupdate", () => {
    if (!isNaN(audio.duration) && audio.duration > 0) {
      progress.value = (audio.currentTime / audio.duration) * 100;
    }
    document.getElementById("currentTime").textContent = formatTime(
      audio.currentTime
    );
    document.getElementById("duration").textContent = formatTime(
      audio.duration
    );
  });

  audio.addEventListener("ended", () => {
    nextSong();
  });

  progress.addEventListener("input", () => {
    audio.currentTime = (progress.value / 100) * audio.duration;
  });

  // ---------- آپلود ----------
  fileBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("fileInput", file);

    try {
      const res = await fetch("upload.php", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        const song = data.data;
        songs.push(song);
        loadSong(songs.length - 1);
        playSong();
      } else {
        alert("Upload failed: " + data.message);
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("❌ خطا در آپلود آهنگ");
    }
  });

  // ---------- کلیدهای کیبورد ----------
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    switch (e.code) {
      case "Space":
        e.preventDefault();
        if (isPlaying) pauseSong();
        else playSong();
        break;
      case "ArrowDown":
        audio.volume = Math.max(audio.volume - 0.05, 0);
        volume.value = Math.round(audio.volume * 100);
        updateVolumeIcon(volume.value);
        break;
      case "ArrowUp":
        audio.volume = Math.min(audio.volume + 0.05, 1);
        volume.value = Math.round(audio.volume * 100);
        updateVolumeIcon(volume.value);
        break;
      case "MediaTrackNext":
        nextSong();
        break;
      case "MediaTrackPrevious":
        prevSong();
        break;
      case "ArrowRight":
        audio.currentTime += 2.5;
        break;
      case "ArrowLeft":
        audio.currentTime -= 2.5;
        break;
    }
  });

  window.onload = progress.value = 0;

  // شروع لود
  loadSongs();
});
