<template>
  <div class="music-player">
    <!-- 添加歌曲表单 -->
    <form @submit.prevent="addSong">
      <input v-model="newSong.title" placeholder="歌曲标题" required />
      <input v-model="newSong.artist" placeholder="艺术家" required />
      <input v-model="newSong.url" placeholder="URL" required />
      <button type="submit">添加歌曲</button>
    </form>

    <!-- 播放控制 -->
    <div class="controls">
      <button @click="prevSong">上一首</button>
      <button @click="togglePlay">{{ isPlaying ? '暂停' : '播放' }}</button>
      <button @click="nextSong">下一首</button>
    </div>

    <!-- 可视化效果 -->
    <div class="visualizer"></div>

    <!-- 播放列表 -->
    <ul>
      <draggable v-model="currentPlaylist.songs" @end="savePlaylist">
        <li v-for="(song, index) in sortedSongs" :key="index" draggable>
          {{ song.title }} - {{ song.artist }}
          <button @click="removeSong(index)">删除</button>
        </li>
      </draggable>
    </ul>

    <!-- 播放列表切换 -->
    <select v-model="selectedPlaylist" @change="loadPlaylist">
      <option v-for="playlist in playlists" :key="playlist.name" :value="playlist.name">
        {{ playlist.name }}
      </option>
    </select>

    <!-- 导出/导入 -->
    <button @click="exportPlaylists">导出</button>
    <input type="file" @change="importPlaylists" accept=".json" />

    <!-- 音频播放器 -->
    <audio ref="audioPlayer" :src="currentSong.url" @ended="nextSong"></audio>
  </div>
</template>

<script>
// CSWID-2025-000ELU

import { ref, computed, onMounted } from 'vue';
import draggable from 'vuedraggable';

// IndexedDB操作
const dbPromise = indexedDB.open('musicPlaylists', 1);

dbPromise.onupgradeneeded = function(event) {
  const db = event.target.result;
  const objectStore = db.createObjectStore('playlists', { keyPath: 'name' });
};

let db;

dbPromise.onsuccess = function(event) {
  db = event.target.result;
};

function saveToIndexedDB(name, data) {
  const transaction = db.transaction(['playlists'], 'readwrite');
  const objectStore = transaction.objectStore('playlists');
  objectStore.put({ name, data });
}

function loadFromIndexedDB(name) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['playlists'], 'readonly');
    const objectStore = transaction.objectStore('playlists');
    const request = objectStore.get(name);
    request.onsuccess = function(event) {
      resolve(event.target.result?.data || []);
    };
    request.onerror = reject;
  });
}

export default {
  components: {
    draggable,
  },
  setup() {
    const newSong = ref({ title: '', artist: '', url: '' });
    const playlists = ref([]);
    const selectedPlaylist = ref('');
    const currentPlaylist = ref({ name: '', songs: [] });
    const isPlaying = ref(false);
    const audioPlayer = ref(null);

    // 加载所有播放列表
    onMounted(async () => {
      const transaction = db.transaction(['playlists'], 'readonly');
      const objectStore = transaction.objectStore('playlists');
      const request = objectStore.getAllKeys();
      request.onsuccess = async (event) => {
        const keys = event.target.result;
        playlists.value = await Promise.all(keys.map(key => loadFromIndexedDB(key)));
        selectedPlaylist.value = playlists.value[0]?.name || '';
        loadPlaylist();
      };
    });

    // 当前播放歌曲
    const currentSong = computed(() => {
      return currentPlaylist.value.songs[currentPlaylist.value.currentIndex] || {};
    });

    // 排序后的歌曲列表
    const sortedSongs = computed(() => {
      // 这里可以添加排序逻辑
      return currentPlaylist.value.songs;
    });

    // 添加歌曲
    const addSong = () => {
      currentPlaylist.value.songs.push({ ...newSong.value });
      newSong.value = { title: '', artist: '', url: '' };
      savePlaylist();
    };

    // 删除歌曲
    const removeSong = (index) => {
      currentPlaylist.value.songs.splice(index, 1);
      savePlaylist();
    };

    // 切换播放列表
    const loadPlaylist = async () => {
      currentPlaylist.value = await loadFromIndexedDB(selectedPlaylist.value);
      currentPlaylist.value.currentIndex = 0;
      audioPlayer.value.load();
    };

    // 保存当前播放列表到IndexedDB
    const savePlaylist = () => {
      saveToIndexedDB(currentPlaylist.value.name, currentPlaylist.value);
    };

    // 播放/暂停
    const togglePlay = () => {
      if (isPlaying.value) {
        audioPlayer.value.pause();
      } else {
        audioPlayer.value.play();
      }
      isPlaying.value = !isPlaying.value;
    };

    // 上一首
    const prevSong = () => {
      if (currentPlaylist.value.currentIndex > 0) {
        currentPlaylist.value.currentIndex--;
        audioPlayer.value.load();
        audioPlayer.value.play();
      }
    };

    // 下一首
    const nextSong = () => {
      if (currentPlaylist.value.currentIndex < currentPlaylist.value.songs.length - 1) {
        currentPlaylist.value.currentIndex++;
        audioPlayer.value.load();
        audioPlayer.value.play();
      }
    };

    // 导出播放列表
    const exportPlaylists = () => {
      const blob = new Blob([JSON.stringify(playlists.value)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'playlists.json';
      link.click();
    };

    // 导入播放列表
    const importPlaylists = (event) => {
      const file = event.target.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        playlists.value = JSON.parse(e.target.result);
        selectedPlaylist.value = playlists.value[0].name;
        loadPlaylist();
      };
      reader.readAsText(file);
    };

    return {
      newSong,
      playlists,
      selectedPlaylist,
      currentPlaylist,
      isPlaying,
      audioPlayer,
      currentSong,
      sortedSongs,
      addSong,
      removeSong,
      loadPlaylist,
      savePlaylist,
      togglePlay,
      prevSong,
      nextSong,
      exportPlaylists,
      importPlaylists,
    };
  },
};
</script>

<style scoped>
.music-player {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: linear-gradient(to bottom, #ff9a9e, #fad0c4);
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.visualizer {
  width: 100%;
  height: 100px;
  background-color: #fff;
  margin: 20px 0;
  /* 这里可以添加动画效果 */
}

.controls button {
  margin: 0 5px;
  padding: 10px 20px;
  background-color: #fff;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.controls button:hover {
  background-color: #f0f0f0;
}

ul {
  list-style-type: none;
  padding: 0;
  width: 100%;
  max-width: 400px;
}

ul li {
  background-color: #fff;
  margin-bottom: 5px;
  padding: 10px;
  border-radius: 5px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

ul li button {
  background-color: #ff6b6b;
  color: white;
  border: none;
  padding: 5px 10px;
  border-radius: 5px;
  cursor: pointer;
}

ul li button:hover {
  background-color: #ff4d4d;
}

select, input[type="file"] {
  margin-top: 20px;
  padding: 10px;
  border-radius: 5px;
  border: 1px solid #ccc;
}

input[type="submit"] {
  margin-top: 20px;
  padding: 10px 20px;
  background-color: #ff6b6b;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

input[type="submit"]:hover {
  background-color: #ff4d4d;
}
</style>
