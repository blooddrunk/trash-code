<template>
  <div class="wiki-container" :class="theme">
    <!-- Header -->
    <header class="wiki-header">
      <h1>Project Documentation Wiki</h1>
      <div class="header-controls">
        <input 
          v-model="searchQuery" 
          placeholder="Search pages..." 
          class="search-input"
        />
        <button @click="toggleTheme" class="theme-toggle">Theme: {{ theme }}</button>
        <button @click="exportWiki" class="export-btn">Export</button>
        <button @click="importWiki" class="import-btn">Import</button>
      </div>
    </header>

    <div class="wiki-content">
      <!-- Sidebar Navigation -->
      <aside class="sidebar">
        <nav class="navigation">
          <ul>
            <li v-for="section in sections" :key="section.id" class="nav-section">
              <div @click="toggleSection(section.id)" class="section-header">
                <span class="section-toggle">{{ section.expanded ? '▼' : '►' }}</span>
                {{ section.title }}
              </div>
              <ul v-show="section.expanded" class="pages-list">
                <li 
                  v-for="page in section.pages" 
                  :key="page.id"
                  @click="selectPage(page)"
                  :class="{ active: currentPage?.id === page.id }"
                  class="nav-page"
                >
                  {{ page.title }}
                </li>
              </ul>
            </li>
          </ul>
        </nav>
        
        <button @click="createNewPage" class="new-page-btn">+ New Page</button>
      </aside>

      <!-- Main Content Area -->
      <main class="main-content">
        <div v-if="currentPage" class="page-view">
          <div class="page-header">
            <h2>{{ currentPage.title }}</h2>
            <div class="page-actions">
              <button @click="editPage" v-if="!isEditing">Edit</button>
              <button @click="savePage" v-else>Save</button>
              <button @click="cancelEdit" v-if="isEditing">Cancel</button>
              <button @click="deletePage">Delete</button>
            </div>
          </div>
          
          <div v-if="!isEditing" class="page-content">
            <div v-html="renderedContent"></div>
            
            <div class="backlinks-section" v-if="backlinks.length > 0">
              <h3>Referenced by:</h3>
              <ul class="backlinks-list">
                <li v-for="link in backlinks" :key="link.id" @click="selectPage(link)">
                  {{ link.title }}
                </li>
              </ul>
            </div>
            
            <div class="history-section">
              <h3>History ({{ versions.length }} versions)</h3>
              <ul class="history-list">
                <li 
                  v-for="(version, index) in versions" 
                  :key="index"
                  @click="restoreVersion(index)"
                  :class="{ active: index === currentVersionIndex }"
                >
                  Version {{ index + 1 }} - {{ formatDate(version.timestamp) }}
                </li>
              </ul>
            </div>
          </div>
          
          <div v-else class="editor-section">
            <input 
              v-model="editingTitle" 
              placeholder="Page title" 
              class="title-input"
            />
            <textarea 
              v-model="editingContent" 
              placeholder="Write content in Markdown..."
              class="content-editor"
            ></textarea>
          </div>
        </div>
        
        <div v-else class="welcome-message">
          <h2>Welcome to the Project Documentation Wiki</h2>
          <p>Select a page from the sidebar or create a new one to get started.</p>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
// CSWID-2025-00SV3L

import { marked } from 'marked';
import { debounce } from 'lodash-es';

// Mock data structure for demonstration
const mockSections = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    expanded: true,
    pages: [
      { id: 'intro', title: 'Introduction', content: '# Welcome\nThis is an introduction to our project.', versions: [] },
      { id: 'install', title: 'Installation', content: '## Installation Guide\nFollow these steps...', versions: [] }
    ]
  },
  {
    id: 'api-reference',
    title: 'API Reference',
    expanded: false,
    pages: [
      { id: 'endpoints', title: 'Endpoints', content: '### Available Endpoints\n- GET /users\n- POST /users', versions: [] },
      { id: 'auth', title: 'Authentication', content: '## Auth Process\nDetails about authentication...', versions: [] }
    ]
  },
  {
    id: 'tutorials',
    title: 'Tutorials',
    expanded: false,
    pages: [
      { id: 'first-app', title: 'Building Your First App', content: '# Tutorial\nStep-by-step guide...', versions: [] }
    ]
  }
];

export default {
  name: 'WikiSystem',
  data() {
    return {
      sections: [],
      currentPage: null,
      isEditing: false,
      editingTitle: '',
      editingContent: '',
      searchQuery: '',
      theme: 'docs',
      versions: [],
      currentVersionIndex: -1,
      backlinks: []
    };
  },
  computed: {
    renderedContent() {
      if (!this.currentPage) return '';
      
      // Highlight search terms if searching
      let content = this.currentPage.content;
      if (this.searchQuery) {
        const regex = new RegExp(`(${this.searchQuery})`, 'gi');
        content = content.replace(regex, '<mark>$1</mark>');
      }
      
      return marked(content);
    }
  },
  methods: {
    async initDatabase() {
      // In a real implementation, this would initialize IndexedDB
      // For demo purposes, we're using mock data
      this.sections = JSON.parse(JSON.stringify(mockSections));
      this.selectPage(this.sections[0].pages[0]);
    },
    
    toggleSection(sectionId) {
      const section = this.sections.find(s => s.id === sectionId);
      if (section) {
        section.expanded = !section.expanded;
      }
    },
    
    selectPage(page) {
      this.isEditing = false;
      this.currentPage = page;
      this.versions = page.versions || [];
      this.currentVersionIndex = this.versions.length - 1;
      this.calculateBacklinks();
    },
    
    editPage() {
      this.isEditing = true;
      this.editingTitle = this.currentPage.title;
      this.editingContent = this.currentPage.content;
    },
    
    savePage() {
      // Save version before updating
      if (this.currentPage) {
        const version = {
          title: this.currentPage.title,
          content: this.currentPage.content,
          timestamp: new Date()
        };
        this.currentPage.versions = this.currentPage.versions || [];
        this.currentPage.versions.push(version);
        
        // Update current page
        this.currentPage.title = this.editingTitle;
        this.currentPage.content = this.editingContent;
        
        this.isEditing = false;
        this.versions = this.currentPage.versions;
        this.currentVersionIndex = this.versions.length - 1;
      }
    },
    
    cancelEdit() {
      this.isEditing = false;
    },
    
    deletePage() {
      if (confirm('Are you sure you want to delete this page?')) {
        // In a real app, remove from database
        const section = this.sections.find(s => 
          s.pages.some(p => p.id === this.currentPage.id)
        );
        if (section) {
          section.pages = section.pages.filter(p => p.id !== this.currentPage.id);
          this.currentPage = null;
        }
      }
    },
    
    createNewPage() {
      const newPage = {
        id: `page-${Date.now()}`,
        title: 'New Page',
        content: '# New Page\nStart writing here...',
        versions: []
      };
      
      // Add to first section for demo
      this.sections[0].pages.push(newPage);
      this.selectPage(newPage);
      this.editPage();
    },
    
    calculateBacklinks() {
      // In a real implementation, this would search through all pages
      // to find references to the current page
      this.backlinks = [];
      if (this.currentPage) {
        // Mock backlinks for demo
        if (this.currentPage.id === 'intro') {
          this.backlinks = [this.sections[1].pages[0]];
        } else if (this.currentPage.id === 'install') {
          this.backlinks = [this.sections[0].pages[0]];
        }
      }
    },
    
    restoreVersion(index) {
      if (this.currentPage && this.currentPage.versions[index]) {
        this.currentVersionIndex = index;
        const version = this.currentPage.versions[index];
        this.currentPage.title = version.title;
        this.currentPage.content = version.content;
      }
    },
    
    formatDate(date) {
      return new Date(date).toLocaleString();
    },
    
    toggleTheme() {
      const themes = ['docs', 'dark', 'minimal'];
      const currentIndex = themes.indexOf(this.theme);
      this.theme = themes[(currentIndex + 1) % themes.length];
    },
    
    exportWiki() {
      // Export as JSON
      const dataStr = JSON.stringify(this.sections, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'wiki-export.json';
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    
    importWiki() {
      alert('In a full implementation, this would allow importing wiki data from JSON/Markdown files.');
    }
  },
  
  mounted() {
    this.initDatabase();
  }
};
</script>

<style scoped>
.wiki-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
}

/* Theme Variables */
.docs {
  --bg-primary: #ffffff;
  --bg-secondary: #f8f9fa;
  --text-primary: #212529;
  --text-secondary: #6c757d;
  --border-color: #dee2e6;
  --accent-color: #0d6efd;
  --hover-bg: #e9ecef;
  --sidebar-width: 250px;
}

.dark {
  --bg-primary: #121212;
  --bg-secondary: #1e1e1e;
  --text-primary: #e0e0e0;
  --text-secondary: #a0a0a0;
  --border-color: #333333;
  --accent-color: #4dabf7;
  --hover-bg: #2a2a2a;
  --sidebar-width: 250px;
}

.minimal {
  --bg-primary: #ffffff;
  --bg-secondary: #ffffff;
  --text-primary: #000000;
  --text-secondary: #555555;
  --border-color: #dddddd;
  --accent-color: #333333;
  --hover-bg: #f5f5f5;
  --sidebar-width: 250px;
}

/* Header Styles */
.wiki-header {
  background-color: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-controls {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.search-input {
  padding: 0.5rem;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.theme-toggle, .export-btn, .import-btn {
  padding: 0.5rem 1rem;
  background-color: var(--accent-color);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

/* Content Layout */
.wiki-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Sidebar Styles */
.sidebar {
  width: var(--sidebar-width);
  background-color: var(--bg-secondary);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.navigation {
  flex: 1;
  padding: 1rem 0;
}

.nav-section {
  list-style: none;
}

.section-header {
  padding: 0.75rem 1rem;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  user-select: none;
}

.section-header:hover {
  background-color: var(--hover-bg);
}

.section-toggle {
  margin-right: 0.5rem;
  font-size: 0.8rem;
}

.pages-list {
  list-style: none;
  padding-left: 1.5rem;
}

.nav-page {
  padding: 0.5rem 1rem;
  cursor: pointer;
  border-left: 2px solid transparent;
}

.nav-page:hover {
  background-color: var(--hover-bg);
}

.nav-page.active {
  border-left-color: var(--accent-color);
  background-color: var(--hover-bg);
  font-weight: 500;
}

.new-page-btn {
  margin: 1rem;
  padding: 0.75rem;
  background-color: var(--accent-color);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
}

/* Main Content Styles */
.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border-color);
}

.page-actions button {
  margin-left: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: var(--accent-color);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.page-content {
  line-height: 1.6;
}

.page-content h1, .page-content h2, .page-content h3 {
  margin-top: 1.5rem;
  margin-bottom: 1rem;
}

.page-content p {
  margin-bottom: 1rem;
}

.page-content code {
  background-color: var(--bg-secondary);
  padding: 0.2rem 0.4rem;
  border-radius: 3px;
  font-family: monospace;
}

.page-content pre {
  background-color: var(--bg-secondary);
  padding: 1rem;
  border-radius: 5px;
  overflow-x: auto;
}

.page-content mark {
  background-color: #fff3cd;
  padding: 0.1rem;
}

.backlinks-section, .history-section {
  margin-top: 2rem;
}

.backlinks-list, .history-list {
  list-style: none;
  padding-left: 0;
}

.backlinks-list li, .history-list li {
  padding: 0.5rem;
  cursor: pointer;
  border-bottom: 1px solid var(--border-color);
}

.backlinks-list li:hover, .history-list li:hover {
  background-color: var(--hover-bg);
}

.history-list li.active {
  background-color: var(--hover-bg);
  font-weight: 500;
}

.editor-section {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.title-input {
  margin-bottom: 1rem;
  padding: 0.75rem;
  font-size: 1.5rem;
  font-weight: bold;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.content-editor {
  flex: 1;
  padding: 1rem;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-family: monospace;
  resize: none;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.welcome-message {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary);
}
</style>
