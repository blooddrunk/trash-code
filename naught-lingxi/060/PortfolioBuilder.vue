<template>
  <div id="portfolio-builder">
    <header>
      <h1>Portfolio Builder</h1>
      <button @click="toggleTheme">{{ isDark ? 'Light Theme' : 'Dark Theme' }}</button>
    </header>
    <main>
      <section>
        <h2>About</h2>
        <textarea v-model="about"></textarea>
      </section>
      <section>
        <h2>Projects</h2>
        <div v-for="(project, index) in projects" :key="index">
          <input type="text" v-model="project.name" placeholder="Project Name">
          <input type="text" v-model="project.description" placeholder="Description">
          <input type="file" @change="uploadScreenshot(index)" accept="image/*">
          <img v-if="project.screenshot" :src="project.screenshot" alt="Project Screenshot" width="100">
        </div>
        <button @click="addProject">Add Project</button>
      </section>
      <!-- Similar sections for Skills and Contact -->
    </main>
    <footer>
      <button @click="savePortfolio">Save Portfolio</button>
      <button @click="exportPortfolio">Export as HTML</button>
    </footer>
  </div>
</template>

<script>
// CSWID-2025-0002DB

export default {
  data() {
    return {
      about: '',
      projects: [],
      isDark: false,
    };
  },
  methods: {
    toggleTheme() {
      this.isDark = !this.isDark;
      document.body.style.backgroundColor = this.isDark ? '#333' : '#fff';
      document.body.style.color = this.isDark ? '#fff' : '#333';
    },
    addProject() {
      this.projects.push({ name: '', description: '', screenshot: '' });
    },
    uploadScreenshot(index) {
      const reader = new FileReader();
      reader.onload = e => {
        this.$set(this.projects[index], 'screenshot', e.target.result);
      };
      reader.readAsDataURL(event.target.files[0]);
    },
    savePortfolio() {
      const dbPromise = indexedDB.open('portfolios', 1);
      dbPromise.onupgradeneeded = function(event) {
        const db = event.target.result;
        db.createObjectStore('portfolios', { keyPath: 'id', autoIncrement: true });
      };
      dbPromise.onsuccess = function(event) {
        const db = event.target.result;
        const tx = db.transaction('portfolios', 'readwrite');
        const store = tx.objectStore('portfolios');
        store.add({
          about: this.about,
          projects: this.projects,
          // Add skills and contact here
        });
        tx.oncomplete = () => {
          console.log('Portfolio saved successfully!');
        };
      }.bind(this);
    },
    exportPortfolio() {
      // Basic export logic, can be expanded to include all sections
      const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Portfolio</title>
        </head>
        <body>
          <h1>About</h1>
          <p>${this.about}</p>
          <h1>Projects</h1>
          <ul>
            ${this.projects.map(project => `<li><strong>${project.name}</strong>: ${project.description}<br><img src="${project.screenshot}" alt="${project.name} Screenshot" width="100"></li>`).join('')}
          </ul>
          <!-- Add skills and contact here -->
        </body>
        </html>
      `;
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'portfolio.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
  },
};
</script>

<style scoped>
#portfolio-builder {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
}
section {
  margin-bottom: 20px;
}
</style>

<!--
<template>
  <div>
    <textarea v-model="aboutContent" placeholder="About me..."></textarea>
    <textarea v-model="projectsContent" placeholder="Projects..."></textarea>
  </div>
</template>

<script>
export default {
  data() {
    return {
      aboutContent: '',
      projectsContent: ''
      // 更多部分
    }
  }
}
</script>

<template>
  <div>
    <button @click="layout = 'onePage'">One Page Layout</button>
    <button @click="layout = 'cardGrid'">Card Grid Layout</button>
    
    <OnePageLayout v-if="layout === 'onePage'" :content="portfolioContent"/>
    <CardGridLayout v-if="layout === 'cardGrid'" :content="portfolioContent"/>
  </div>
</template>

<script>
import OnePageLayout from './layouts/OnePageLayout.vue'
import CardGridLayout from './layouts/CardGridLayout.vue'

export default {
  components: { OnePageLayout, CardGridLayout },
  data() {
    return {
      layout: 'onePage',
      portfolioContent: {
        about: this.aboutContent,
        projects: this.projectsContent,
        // 更多部分
      }
    }
  }
}
</script>

<template>
  <div>
    <input type="file" @change="handleFileUpload" accept="image/*">
    <img v-if="imageUrl" :src="imageUrl" alt="Uploaded Image">
  </div>
</template>

<script>
export default {
  data() {
    return {
      imageUrl: ''
    }
  },
  methods: {
    handleFileUpload(event) {
      const file = event.target.files[0];
      if (file) {
        this.imageUrl = URL.createObjectURL(file);
        // 这里可以添加将图片保存到IndexedDB或其他存储的逻辑
      }
    }
  }
}
</script>

import { get, set } from 'idb-keyval';

async function savePortfolio(portfolioData) {
  await set('portfolio', portfolioData);
}

async function loadPortfolio() {
  return await get('portfolio');
}

<template>
  <div :class="{ 'dark-theme': isDarkTheme }">
  </div>
</template>

<script>
export default {
  data() {
    return {
      isDarkTheme: false
    }
  },
  methods: {
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme;
    }
  }
}
</script>

<style>
.dark-theme {
  background-color: #333;
  color: #fff;
}
</style>

-->
