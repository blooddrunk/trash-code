<template>
  <div :class="{'dark-theme': isDarkMode}">
    <header>
      <h1>学习仪表板</h1>
      <button @click="toggleTheme">切换主题</button>
    </header>
    <input type="text" v-model="searchQuery" placeholder="搜索课程..." />
    <div class="course-list">
      <div v-for="course in filteredCourses" :key="course.id" class="course-card">
        <h2>{{ course.title }}</h2>
        <p>{{ course.description }}</p>
        <a :href="course.link" target="_blank">访问课程</a>
        <progress :value="course.progress" max="100"></progress>
        <button @click="toggleBookmark(course)">书签 {{ course.isBookmarked ? '取消' : '' }}</button>
        <button @click="markComplete(course)">标记完成</button>
      </div>
    </div>
    <div class="statistics">
      <p>已完成: {{ completedPercentage }}%</p>
      <p>学习时长: {{ totalHoursStudied }} 小时</p>
    </div>
    <button @click="exportData">导出数据</button>
    <input type="file" @change="importData" accept=".json" />
  </div>
</template>

<script>
// CSWID-2025-000EUB

export default {
  data() {
    return {
      courses: [],
      searchQuery: '',
      isDarkMode: false,
    };
  },
  computed: {
    filteredCourses() {
      return this.courses.filter(course => course.title.toLowerCase().includes(this.searchQuery.toLowerCase()));
    },
    completedPercentage() {
      const total = this.courses.length;
      const completed = this.courses.filter(course => course.progress === 100).length;
      return total ? Math.round((completed / total) * 100) : 0;
    },
    totalHoursStudied() {
      // 假设每个课程有一个hours属性表示学习时长
      return this.courses.reduce((total, course) => total + course.hours, 0);
    },
  },
  methods: {
    toggleBookmark(course) {
      course.isBookmarked = !course.isBookmarked;
      this.saveCourses();
    },
    markComplete(course) {
      course.progress = 100;
      this.saveCourses();
    },
    toggleTheme() {
      this.isDarkMode = !this.isDarkMode;
    },
    saveCourses() {
      const db = new window.indexedDB.open('learningDashboard', 1);
      db.onsuccess = event => {
        const transaction = event.target.result.transaction(['courses'], 'readwrite');
        const objectStore = transaction.objectStore('courses');
        objectStore.clear();
        this.courses.forEach(course => objectStore.add(course));
      };
    },
    exportData() {
      const dataStr = JSON.stringify(this.courses);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const exportFileDefaultName = 'courses.json';
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    importData(event) {
      const file = event.target.files[0];
      if (!file) {
        return;
      }
      const reader = new FileReader();
      reader.onload = e => {
        const contents = e.target.result;
        try {
          this.courses = JSON.parse(contents);
          this.saveCourses();
        } catch (e) {
          alert('导入失败: 文件格式不正确');
        }
      };
      reader.readAsText(file);
    },
  },
  mounted() {
    const request = indexedDB.open('learningDashboard', 1);
    request.onupgradeneeded = event => {
      const db = event.target.result;
      db.createObjectStore('courses', { keyPath: 'id', autoIncrement: true });
    };
    request.onsuccess = event => {
      const db = event.target.result;
      const transaction = db.transaction(['courses'], 'readonly');
      const objectStore = transaction.objectStore('courses');
      const getAllRequest = objectStore.getAll();
      getAllRequest.onsuccess = () => {
        this.courses = getAllRequest.result;
      };
    };
  },
};
</script>

<style scoped>
.dark-theme {
  background-color: #333;
  color: white;
}
.course-list {
  display: flex;
  flex-wrap: wrap;
}
.course-card {
  border: 1px solid #ccc;
  padding: 16px;
  margin: 8px;
  width: calc(33% - 16px);
  box-sizing: border-box;
}
@media (max-width: 768px) {
  .course-card {
    width: calc(50% - 16px);
  }
}
@media (max-width: 480px) {
  .course-card {
    width: 100%;
  }
}
</style>
