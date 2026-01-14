<template>
  <div :class="theme">
    <header>
      <h1>个人日记</h1>
      <button @click="toggleTheme">切换主题</button>
    </header>
    <section>
      <input type="text" v-model="newEntry.text" placeholder="输入您的日记..." />
      <select v-model="newEntry.mood">
        <option value="😊">😊</option>
        <option value="😃">😃</option>
        <option value="😢">😢</option>
        <option value="😴">😴</option>
      </select>
      <button @click="addEntry">添加条目</button>
    </section>
    <section>
      <input type="text" v-model="searchQuery" placeholder="搜索日记..." />
      <ul>
        <li v-for="(entry, index) in filteredEntries" :key="index" :style="{ color: moodColor(entry.mood) }">
          {{ entry.date }} - {{ entry.text }} - {{ entry.mood }}
        </li>
      </ul>
    </section>
    <section>
      <h2>情绪统计</h2>
      <p>最常见的情绪: {{ mostFrequentMood }}</p>
      <p>连续最长的心情: {{ longestStreak }}</p>
    </section>
    <section>
      <button @click="exportData">导出数据</button>
      <button @click="importData">导入数据</button>
    </section>
  </div>
</template>

<script>
// CSWID-2025-0002D6

import { ref, computed, onMounted, onUnmounted } from 'vue';
import { openDB } from 'idb';

export default {
  setup() {
    const dbPromise = openDB('journal-db', 1, {
      upgrade(db) {
        db.createObjectStore('entries', { keyPath: 'date' });
      },
    });

    const theme = ref('calm');
    const toggleTheme = () => {
      theme.value = theme.value === 'calm' ? 'dark' : 'calm';
    };

    const newEntry = ref({ text: '', mood: '😊', date: new Date().toISOString().split('T')[0] });
    const addEntry = async () => {
      const tx = (await dbPromise).transaction('entries', 'readwrite');
      await tx.store.add(newEntry.value);
      await tx.done;
      newEntry.value = { text: '', mood: '😊', date: new Date().toISOString().split('T')[0] };
      loadEntries();
    };

    const entries = ref([]);
    const loadEntries = async () => {
      entries.value = await (await dbPromise).getAll('entries');
    };

    const searchQuery = ref('');
    const filteredEntries = computed(() => {
      return entries.value.filter(entry =>
        entry.text.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
        entry.mood.includes(searchQuery.value)
      );
    });

    const moodColor = (mood) => {
      switch (mood) {
        case '😊': return 'green';
        case '😃': return 'yellow';
        case '😢': return 'red';
        case '😴': return 'blue';
        default: return 'black';
      }
    };

    const mostFrequentMood = computed(() => {
      const moodCount = {};
      entries.value.forEach(entry => {
        moodCount[entry.mood] = (moodCount[entry.mood] || 0) + 1;
      });
      return Object.keys(moodCount).reduce((a, b) => moodCount[a] > moodCount[b] ? a : b, '');
    });

    const longestStreak = computed(() => {
      // 简单的实现，仅作为示例
      let maxStreak = 0;
      let currentStreak = 1;
      let lastMood = null;
      entries.value.sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(entry => {
        if (lastMood === entry.mood) {
          currentStreak++;
        } else {
          maxStreak = Math.max(maxStreak, currentStreak);
          currentStreak = 1;
          lastMood = entry.mood;
        }
      });
      maxStreak = Math.max(maxStreak, currentStreak);
      return maxStreak;
    });

    const exportData = async () => {
      const data = await (await dbPromise).getAll('entries');
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'journal-data.json';
      a.click();
      window.URL.revokeObjectURL(url);
    };

    const importData = async () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = async (event) => {
          const data = JSON.parse(event.target.result);
          const tx = (await dbPromise).transaction('entries', 'readwrite');
          data.forEach(entry => tx.store.add(entry));
          await tx.done;
          loadEntries();
        };
        reader.readAsText(file);
      };
      input.click();
    };

    onMounted(loadEntries);

    return {
      theme,
      toggleTheme,
      newEntry,
      addEntry,
      entries,
      searchQuery,
      filteredEntries,
      moodColor,
      mostFrequentMood,
      longestStreak,
      exportData,
      importData,
    };
  },
};
</script>

<style scoped>
.calm {
  background-color: #f9f9f9;
  color: #333;
}

.dark {
  background-color: #333;
  color: #fff;
}

/* 其他样式可以根据需求进一步调整 */
</style>
