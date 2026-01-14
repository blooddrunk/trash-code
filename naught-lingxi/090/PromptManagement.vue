<template>
  <div class="ai-prompt-manager">
    <!-- Header -->
    <header class="header">
      <h1>AI Prompt Manager</h1>
      <div class="header-actions">
        <button @click="exportPrompts" class="btn-primary">Export</button>
        <button @click="importPrompts" class="btn-secondary">Import</button>
        <input type="file" ref="fileInput" @change="handleImport" accept=".json" style="display: none" />
      </div>
    </header>

    <div class="main-layout">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="search-box">
          <input 
            v-model="searchQuery" 
            placeholder="Search prompts..." 
            class="search-input"
          />
        </div>

        <div class="filters">
          <h3>Categories</h3>
          <ul>
            <li 
              v-for="category in categories" 
              :key="category.id"
              @click="filterByCategory(category.id)"
              :class="{ active: activeCategory === category.id }"
            >
              {{ category.name }}
            </li>
          </ul>

          <h3>Tags</h3>
          <div class="tags">
            <span 
              v-for="tag in allTags" 
              :key="tag"
              @click="toggleTagFilter(tag)"
              :class="{ active: tagFilters.includes(tag) }"
              class="tag"
            >
              {{ tag }}
            </span>
          </div>
        </div>

        <button @click="createNewPrompt" class="btn-primary full-width">
          + New Prompt
        </button>
      </aside>

      <!-- Main Content -->
      <main class="content">
        <div v-if="viewMode === 'list'" class="prompt-list">
          <div 
            v-for="prompt in filteredPrompts" 
            :key="prompt.id"
            class="prompt-card"
            @click="openPromptDetail(prompt)"
          >
            <div class="prompt-header">
              <h3>{{ prompt.title }}</h3>
              <span class="version">v{{ prompt.version }}</span>
            </div>
            <p class="prompt-description">{{ prompt.description }}</p>
            <div class="prompt-meta">
              <span class="category">{{ getCategoryName(prompt.categoryId) }}</span>
              <div class="tags">
                <span v-for="tag in prompt.tags" :key="tag" class="tag">{{ tag }}</span>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="viewMode === 'detail'" class="prompt-detail">
          <div class="detail-header">
            <button @click="backToList" class="btn-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
            <h2>{{ currentPrompt.title }}</h2>
            <div class="detail-actions">
              <button @click="duplicatePrompt" class="btn-secondary">Duplicate</button>
              <button @click="deletePrompt" class="btn-danger">Delete</button>
            </div>
          </div>

          <div class="detail-content">
            <div class="prompt-editor">
              <textarea 
                v-model="currentPrompt.content" 
                placeholder="Enter your prompt here..."
                class="prompt-textarea"
              ></textarea>
              
              <div class="variables-section">
                <h3>Variables</h3>
                <div class="variable-list">
                  <div 
                    v-for="(variable, index) in extractVariables(currentPrompt.content)" 
                    :key="index"
                    class="variable-item"
                  >
                    <span class="variable-name">{{ variable }}</span>
                    <input 
                      :placeholder="`Value for ${variable}`"
                      v-model="variableValues[variable]"
                      class="variable-input"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="prompt-preview">
              <h3>Preview</h3>
              <div class="preview-content">
                {{ renderPromptPreview() }}
              </div>
              
              <div class="test-section">
                <h3>Test Prompt</h3>
                <button @click="testPrompt" class="btn-primary">Execute Test</button>
                <div v-if="testResponse" class="test-response">
                  <h4>Response:</h4>
                  <pre>{{ testResponse }}</pre>
                </div>
              </div>
            </div>
          </div>

          <div class="versions-section">
            <h3>Versions</h3>
            <div class="versions-list">
              <div 
                v-for="version in promptVersions" 
                :key="version.version"
                class="version-item"
                :class="{ active: version.version === currentPrompt.version }"
                @click="switchToVersion(version)"
              >
                <span>v{{ version.version }}</span>
                <span class="version-date">{{ formatDate(version.updatedAt) }}</span>
              </div>
            </div>
            <button @click="createNewVersion" class="btn-secondary">Create New Version</button>
          </div>
        </div>

        <div v-else-if="viewMode === 'compare'" class="compare-view">
          <div class="compare-header">
            <button @click="backToList" class="btn-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
            <h2>Compare Versions</h2>
          </div>
          
          <div class="compare-content">
            <div class="version-selector">
              <select v-model="compareVersionA">
                <option v-for="version in promptVersions" :key="version.version" :value="version.version">
                  Version {{ version.version }} - {{ formatDate(version.updatedAt) }}
                </option>
              </select>
              <select v-model="compareVersionB">
                <option v-for="version in promptVersions" :key="version.version" :value="version.version">
                  Version {{ version.version }} - {{ formatDate(version.updatedAt) }}
                </option>
              </select>
            </div>
            
            <div class="diff-view">
              <div class="diff-column">
                <h3>Version {{ compareVersionA }}</h3>
                <pre>{{ getVersionContent(compareVersionA) }}</pre>
              </div>
              <div class="diff-column">
                <h3>Version {{ compareVersionB }}</h3>
                <pre>{{ getVersionContent(compareVersionB) }}</pre>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- Modal for creating/editing prompts -->
    <div v-if="showEditModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <h2>{{ isEditing ? 'Edit Prompt' : 'Create New Prompt' }}</h2>
        <form @submit.prevent="savePrompt">
          <div class="form-group">
            <label>Title</label>
            <input v-model="editingPrompt.title" required />
          </div>
          
          <div class="form-group">
            <label>Description</label>
            <textarea v-model="editingPrompt.description"></textarea>
          </div>
          
          <div class="form-group">
            <label>Category</label>
            <select v-model="editingPrompt.categoryId">
              <option v-for="category in categories" :key="category.id" :value="category.id">
                {{ category.name }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Tags</label>
            <input 
              v-model="newTag" 
              @keyup.enter="addTag" 
              placeholder="Add tag and press Enter"
            />
            <div class="tags">
              <span v-for="tag in editingPrompt.tags" :key="tag" class="tag">
                {{ tag }} <button @click="removeTag(tag)" class="remove-tag">×</button>
              </span>
            </div>
          </div>
          
          <div class="form-actions">
            <button type="button" @click="closeModal" class="btn-secondary">Cancel</button>
            <button type="submit" class="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import { openDB } from 'idb';

const DB_NAME = 'AIPromptManager';
const STORE_NAME = 'prompts';

export default {
  name: 'AIPromptManager',
  data() {
    return {
      prompts: [],
      categories: [
        { id: 'writing', name: 'Writing' },
        { id: 'coding', name: 'Coding' },
        { id: 'analysis', name: 'Analysis' },
        { id: 'creative', name: 'Creative' }
      ],
      allTags: ['gpt', 'claude', 'copywriting', 'development', 'research'],
      
      // UI State
      viewMode: 'list', // list, detail, compare
      searchQuery: '',
      activeCategory: null,
      tagFilters: [],
      showEditModal: false,
      isEditing: false,
      newTag: '',
      
      // Current items
      currentPrompt: null,
      promptVersions: [],
      editingPrompt: {
        title: '',
        description: '',
        categoryId: '',
        tags: []
      },
      
      // Comparison
      compareVersionA: 1,
      compareVersionB: 1,
      
      // Testing
      variableValues: {},
      testResponse: '',
      
      // Database
      db: null
    };
  },
  computed: {
    filteredPrompts() {
      let result = this.prompts;
      
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        result = result.filter(p => 
          p.title.toLowerCase().includes(query) || 
          p.description.toLowerCase().includes(query)
        );
      }
      
      if (this.activeCategory) {
        result = result.filter(p => p.categoryId === this.activeCategory);
      }
      
      if (this.tagFilters.length > 0) {
        result = result.filter(p => 
          this.tagFilters.every(tag => p.tags.includes(tag))
        );
      }
      
      return result;
    }
  },
  async mounted() {
    await this.initDB();
    await this.loadPrompts();
  },
  methods: {
    async initDB() {
      this.db = await openDB(DB_NAME, 1, {
        upgrade(db) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('categoryId', 'categoryId', { unique: false });
          store.createIndex('tags', 'tags', { unique: false, multiEntry: true });
        }
      });
    },
    
    async loadPrompts() {
      this.prompts = await this.db.getAll(STORE_NAME);
    },
    
    async savePrompt() {
      const prompt = {
        ...this.editingPrompt,
        id: this.isEditing ? this.editingPrompt.id : Date.now().toString(),
        createdAt: this.isEditing ? this.editingPrompt.createdAt : new Date(),
        updatedAt: new Date(),
        version: this.isEditing ? this.editingPrompt.version : 1
      };
      
      await this.db.put(STORE_NAME, prompt);
      await this.loadPrompts();
      this.closeModal();
    },
    
    createNewPrompt() {
      this.isEditing = false;
      this.editingPrompt = {
        title: '',
        description: '',
        categoryId: '',
        tags: []
      };
      this.showEditModal = true;
    },
    
    openPromptDetail(prompt) {
      this.currentPrompt = { ...prompt };
      this.viewMode = 'detail';
      this.loadPromptVersions(prompt.id);
      this.extractVariables(prompt.content).forEach(variable => {
        if (!this.variableValues[variable]) {
          this.variableValues[variable] = '';
        }
      });
    },
    
    async loadPromptVersions(promptId) {
      // In a real app, this would fetch all versions of a prompt
      // For now, we'll simulate with just the current version
      this.promptVersions = [this.currentPrompt];
      this.compareVersionA = this.currentPrompt.version;
      this.compareVersionB = this.currentPrompt.version;
    },
    
    backToList() {
      this.viewMode = 'list';
      this.currentPrompt = null;
      this.testResponse = '';
    },
    
    closeModal() {
      this.showEditModal = false;
    },
    
    addTag() {
      if (this.newTag && !this.editingPrompt.tags.includes(this.newTag)) {
        this.editingPrompt.tags.push(this.newTag);
        this.newTag = '';
      }
    },
    
    removeTag(tag) {
      this.editingPrompt.tags = this.editingPrompt.tags.filter(t => t !== tag);
    },
    
    filterByCategory(categoryId) {
      this.activeCategory = this.activeCategory === categoryId ? null : categoryId;
    },
    
    toggleTagFilter(tag) {
      const index = this.tagFilters.indexOf(tag);
      if (index > -1) {
        this.tagFilters.splice(index, 1);
      } else {
        this.tagFilters.push(tag);
      }
    },
    
    getCategoryName(categoryId) {
      const category = this.categories.find(c => c.id === categoryId);
      return category ? category.name : 'Uncategorized';
    },
    
    extractVariables(content) {
      if (!content) return [];
      const matches = content.match(/\{\{(\w+)\}\}/g);
      return matches ? [...new Set(matches.map(m => m.slice(2, -2)))] : [];
    },
    
    renderPromptPreview() {
      if (!this.currentPrompt?.content) return '';
      
      let preview = this.currentPrompt.content;
      Object.entries(this.variableValues).forEach(([key, value]) => {
        preview = preview.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
      });
      
      return preview;
    },
    
    async testPrompt() {
      // Simulate AI response
      this.testResponse = "This is a simulated AI response to your prompt. In a real implementation, this would connect to an AI service.";
      
      // Add to usage history (simplified)
      console.log(`Prompt tested: ${this.currentPrompt.title}`);
    },
    
    async createNewVersion() {
      const newVersion = {
        ...this.currentPrompt,
        version: this.currentPrompt.version + 1,
        updatedAt: new Date()
      };
      
      await this.db.put(STORE_NAME, newVersion);
      this.currentPrompt = newVersion;
      await this.loadPromptVersions(newVersion.id);
    },
    
    switchToVersion(version) {
      this.currentPrompt = { ...version };
    },
    
    getVersionContent(versionNumber) {
      const version = this.promptVersions.find(v => v.version === versionNumber);
      return version ? version.content : '';
    },
    
    duplicatePrompt() {
      const duplicated = {
        ...this.currentPrompt,
        id: Date.now().toString(),
        title: `${this.currentPrompt.title} (Copy)`,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      this.db.put(STORE_NAME, duplicated);
      this.loadPrompts();
    },
    
    async deletePrompt() {
      if (confirm('Are you sure you want to delete this prompt?')) {
        await this.db.delete(STORE_NAME, this.currentPrompt.id);
        this.backToList();
        this.loadPrompts();
      }
    },
    
    exportPrompts() {
      const dataStr = JSON.stringify(this.prompts, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'ai-prompts.json';
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    
    importPrompts() {
      this.$refs.fileInput.click();
    },
    
    async handleImport(event) {
      const file = event.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const importedPrompts = JSON.parse(e.target.result);
          for (const prompt of importedPrompts) {
            await this.db.put(STORE_NAME, {
              ...prompt,
              id: prompt.id || Date.now().toString() + Math.random(),
              createdAt: prompt.createdAt ? new Date(prompt.createdAt) : new Date(),
              updatedAt: prompt.updatedAt ? new Date(prompt.updatedAt) : new Date()
            });
          }
          await this.loadPrompts();
          alert('Prompts imported successfully!');
        } catch (error) {
          alert('Error importing prompts: ' + error.message);
        }
      };
      reader.readAsText(file);
    },
    
    formatDate(date) {
      return new Date(date).toLocaleDateString();
    }
  }
};
</script>

<style scoped>
.ai-prompt-manager {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  z-index: 10;
}

.header h1 {
  margin: 0;
  color: #1e293b;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.main-layout {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 280px;
  background: white;
  border-right: 1px solid #e2e8f0;
  padding: 1.5rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.search-box {
  padding-bottom: 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.search-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  font-size: 1rem;
}

.filters h3 {
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
  color: #334155;
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.filters ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.filters li {
  padding: 0.5rem 0;
  cursor: pointer;
  border-radius: 0.25rem;
  transition: background-color 0.2s;
}

.filters li:hover,
.filters li.active {
  background-color: #dbeafe;
  color: #2563eb;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag {
  background: #eff6ff;
  color: #2563eb;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.tag:hover,
.tag.active {
  background: #2563eb;
  color: white;
}

.full-width {
  width: 100%;
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.prompt-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.prompt-card {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid #e2e8f0;
}

.prompt-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}

.prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
}

.prompt-header h3 {
  margin: 0;
  color: #1e293b;
  font-weight: 600;
}

.version {
  background: #dbeafe;
  color: #2563eb;
  padding: 0.25rem 0.5rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
}

.prompt-description {
  color: #64748b;
  margin-bottom: 1rem;
  line-height: 1.5;
}

.prompt-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category {
  background: #f1f5f9;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  color: #475569;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.detail-header h2 {
  margin: 0;
  flex: 1;
  color: #1e293b;
}

.detail-actions {
  display: flex;
  gap: 0.5rem;
}

.detail-content {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 2rem;
  margin-bottom: 2rem;
}

.prompt-editor {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.prompt-textarea {
  width: 100%;
  height: 200px;
  padding: 1rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  font-family: inherit;
  font-size: 1rem;
  resize: vertical;
}

.variables-section h3,
.preview-content h3 {
  margin-top: 0;
  color: #334155;
}

.variable-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.variable-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.variable-name {
  background: #dbeafe;
  color: #2563eb;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
}

.variable-input {
  flex: 1;
  padding: 0.5rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
}

.prompt-preview {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
}

.preview-content {
  background: #f8fafc;
  padding: 1rem;
  border-radius: 0.5rem;
  min-height: 150px;
  margin-bottom: 1.5rem;
  white-space: pre-wrap;
  font-family: monospace;
}

.test-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.test-response {
  background: #f1f5f9;
  padding: 1rem;
  border-radius: 0.5rem;
  margin-top: 1rem;
}

.test-response pre {
  margin: 0;
  white-space: pre-wrap;
  font-family: inherit;
}

.versions-section {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
}

.versions-list {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.version-item {
  background: #f1f5f9;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s;
}

.version-item:hover,
.version-item.active {
  background: #2563eb;
  color: white;
}

.version-date {
  font-size: 0.75rem;
  opacity: 0.8;
}

.compare-view {
  padding: 1rem;
}

.compare-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
}

.compare-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.version-selector {
  display: flex;
  gap: 1rem;
}

.version-selector select {
  padding: 0.5rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
}

.diff-view {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.diff-column {
  background: white;
  border-radius: 0.5rem;
  padding: 1rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  border: 1px solid #e2e8f0;
}

.diff-column pre {
  white-space: pre-wrap;
  font-family: monospace;
  margin: 0;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 0.75rem;
  padding: 2rem;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-content h2 {
  margin-top: 0;
  color: #1e293b;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #334155;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
  font-family: inherit;
  font-size: 1rem;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 2rem;
}

.remove-tag {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  font-weight: bold;
  margin-left: 0.25rem;
}

.btn-primary, .btn-secondary, .btn-danger, .btn-icon {
  padding: 0.75rem 1.5rem;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  font-family: inherit;
  font-size: 1rem;
}

.btn-primary {
  background: #2563eb;
  color: white;
}

.btn-primary:hover {
  background: #1d4ed8;
}

.btn-secondary {
  background: #f1f5f9;
  color: #334155;
}

.btn-secondary:hover {
  background: #e2e8f0;
}

.btn-danger {
  background: #ef4444;
  color: white;
}

.btn-danger:hover {
  background: #dc2626;
}

.btn-icon {
  background: none;
  border: none;
  color: #64748b;
  padding: 0.5rem;
  border-radius: 0.375rem;
}

.btn-icon:hover {
  background: #f1f5f9;
  color: #475569;
}
</style>
