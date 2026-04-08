<!--CSWID-2026-00S4JZ-->
<template>
  <div :class="['markdown-editor', theme]">
    <!-- Header -->
    <header class="editor-header">
      <h1>Markdown Blog Editor</h1>
      <div class="header-controls">
        <button @click="createNewPost" class="btn-primary">New Post</button>
        <button @click="toggleTheme" class="btn-secondary">
          {{ theme === 'dark' ? '☀️ Light' : '🌙 Dark' }}
        </button>
        <select v-model="fontFamily" class="font-selector">
          <option value="system-ui">System Default</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Courier New', monospace">Courier New</option>
          <option value="Arial, sans-serif">Arial</option>
        </select>
      </div>
    </header>

    <!-- Main Content -->
    <div class="main-container">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="search-box">
          <input 
            v-model="searchQuery" 
            placeholder="Search posts..." 
            class="search-input"
          />
        </div>
        
        <div class="tag-filter">
          <h3>Filter by Tags</h3>
          <div class="tag-list">
            <span 
              v-for="tag in allTags" 
              :key="tag"
              @click="toggleTagFilter(tag)"
              :class="{ active: selectedTags.includes(tag) }"
              class="tag-item"
            >
              #{{ tag }}
            </span>
          </div>
        </div>
        
        <div class="post-list">
          <h3>Your Posts ({{ filteredPosts.length }})</h3>
          <ul>
            <li 
              v-for="post in filteredPosts" 
              :key="post.id"
              @click="loadPost(post.id)"
              :class="{ active: currentPost?.id === post.id }"
              class="post-item"
            >
              <div class="post-title">{{ post.title || 'Untitled' }}</div>
              <div class="post-meta">
                <span class="post-date">{{ formatDate(post.date) }}</span>
                <span class="post-tags">{{ post.tags?.join(', ') || '' }}</span>
              </div>
            </li>
          </ul>
        </div>
        
        <div class="export-section">
          <button @click="exportAllPosts" class="btn-secondary">Export All</button>
          <button @click="importPosts" class="btn-secondary">Import</button>
          <input 
            type="file" 
            ref="fileInput" 
            @change="handleImport" 
            accept=".json" 
            style="display: none;"
          />
        </div>
      </aside>

      <!-- Editor Area -->
      <main class="editor-area">
        <div class="editor-container">
          <!-- Frontmatter Editor -->
          <div class="frontmatter-editor">
            <div class="form-group">
              <label>Title</label>
              <input 
                v-model="currentPost.title" 
                placeholder="Post title"
                @input="autosave"
              />
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label>Date</label>
                <input 
                  v-model="currentPost.date" 
                  type="date"
                  @input="autosave"
                />
              </div>
              
              <div class="form-group">
                <label>Tags</label>
                <input 
                  v-model="tagInput" 
                  @keyup.enter="addTag"
                  placeholder="Add tags (press Enter)"
                />
                <div class="tags-display">
                  <span 
                    v-for="tag in currentPost.tags" 
                    :key="tag"
                    class="tag-badge"
                  >
                    {{ tag }}
                    <button @click="removeTag(tag)" class="remove-tag">×</button>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Split Editor/Preview -->
          <div class="editor-preview-container">
            <!-- Markdown Editor -->
            <div class="editor-pane">
              <textarea
                v-model="currentPost.content"
                @input="autosave"
                placeholder="Write your markdown here..."
                ref="editor"
              ></textarea>
              
              <div class="editor-toolbar">
                <button @click="insertImage" class="btn-icon">📷</button>
                <input 
                  type="file" 
                  ref="imageInput" 
                  @change="handleImageUpload" 
                  accept="image/*" 
                  style="display: none;"
                />
                
                <div class="word-count">
                  Words: {{ wordCount }} | Reading Time: {{ readingTime }} min
                </div>
              </div>
            </div>

            <!-- Live Preview -->
            <div class="preview-pane">
              <div class="preview-content" v-html="renderedContent"></div>
              
              <div class="preview-actions">
                <button @click="generateShareLink" class="btn-secondary">
                  Generate Share Link
                </button>
                <button @click="deleteCurrentPost" class="btn-danger">
                  Delete Post
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- Status Bar -->
    <footer class="status-bar">
      <div class="status-info">
        {{ statusMessage }}
      </div>
      <div class="autosave-indicator" :class="{ saving: isSaving }">
        {{ isSaving ? 'Saving...' : 'All changes saved' }}
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

// State management
const theme = ref('light')
const fontFamily = ref('system-ui')
const searchQuery = ref('')
const selectedTags = ref([])
const tagInput = ref('')
const isSaving = ref(false)
const statusMessage = ref('Ready')
const currentPost = reactive({
  id: null,
  title: '',
  date: new Date().toISOString().split('T')[0],
  tags: [],
  content: '',
  versions: []
})

// Refs
const fileInput = ref(null)
const imageInput = ref(null)
const editor = ref(null)

// Database operations
let db = null

const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('MarkdownBlogDB', 1)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      db = request.result
      resolve(db)
    }
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains('posts')) {
        const store = db.createObjectStore('posts', { keyPath: 'id' })
        store.createIndex('title', 'title', { unique: false })
        store.createIndex('date', 'date', { unique: false })
        store.createIndex('tags', 'tags', { unique: false, multiEntry: true })
      }
    }
  })
}

const savePost = async (post) => {
  if (!db) await initDB()
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['posts'], 'readwrite')
    const store = transaction.objectStore('posts')
    const request = store.put(post)
    
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

const loadPosts = async () => {
  if (!db) await initDB()
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['posts'], 'readonly')
    const store = transaction.objectStore('posts')
    const request = store.getAll()
    
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

const deletePost = async (id) => {
  if (!db) await initDB()
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['posts'], 'readwrite')
    const store = transaction.objectStore('posts')
    const request = store.delete(id)
    
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

// Computed properties
const allPosts = ref([])

const filteredPosts = computed(() => {
  let result = allPosts.value
  
  // Apply search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(post => 
      post.title?.toLowerCase().includes(query) ||
      post.content?.toLowerCase().includes(query) ||
      post.tags?.some(tag => tag.toLowerCase().includes(query))
    )
  }
  
  // Apply tag filters
  if (selectedTags.value.length > 0) {
    result = result.filter(post => 
      post.tags && selectedTags.value.every(tag => post.tags.includes(tag))
    )
  }
  
  return result.sort((a, b) => new Date(b.date) - new Date(a.date))
})

const allTags = computed(() => {
  const tags = new Set()
  allPosts.value.forEach(post => {
    if (post.tags) {
      post.tags.forEach(tag => tags.add(tag))
    }
  })
  return Array.from(tags).sort()
})

const renderedContent = computed(() => {
  if (!currentPost.content) return ''
  
  // Process frontmatter
  let content = currentPost.content
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n/
  const match = content.match(frontmatterRegex)
  
  if (match) {
    content = content.replace(frontmatterRegex, '')
  }
  
  // Render markdown
  const html = marked.parse(content)
  return DOMPurify.sanitize(html)
})

const wordCount = computed(() => {
  return currentPost.content ? currentPost.content.trim().split(/\s+/).length : 0
})

const readingTime = computed(() => {
  const wordsPerMinute = 200
  return Math.ceil(wordCount.value / wordsPerMinute)
})

// Methods
const toggleTheme = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

const createNewPost = () => {
  Object.assign(currentPost, {
    id: Date.now().toString(),
    title: '',
    date: new Date().toISOString().split('T')[0],
    tags: [],
    content: '',
    versions: []
  })
  autosave()
}

const loadPost = async (id) => {
  const post = allPosts.value.find(p => p.id === id)
  if (post) {
    Object.assign(currentPost, JSON.parse(JSON.stringify(post)))
  }
}

const deleteCurrentPost = async () => {
  if (!currentPost.id) return
  
  if (confirm('Are you sure you want to delete this post?')) {
    await deletePost(currentPost.id)
    await refreshPosts()
    createNewPost()
    statusMessage.value = 'Post deleted'
  }
}

const addTag = () => {
  if (tagInput.value && !currentPost.tags.includes(tagInput.value)) {
    currentPost.tags.push(tagInput.value)
    tagInput.value = ''
    autosave()
  }
}

const removeTag = (tagToRemove) => {
  currentPost.tags = currentPost.tags.filter(tag => tag !== tagToRemove)
  autosave()
}

const toggleTagFilter = (tag) => {
  const index = selectedTags.value.indexOf(tag)
  if (index > -1) {
    selectedTags.value.splice(index, 1)
  } else {
    selectedTags.value.push(tag)
  }
}

const insertImage = () => {
  imageInput.value.click()
}

const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      const imgMarkdown = `\n![${file.name}](${e.target.result})\n`
      const cursorPos = editor.value.selectionStart
      const before = currentPost.content.substring(0, cursorPos)
      const after = currentPost.content.substring(cursorPos)
      currentPost.content = before + imgMarkdown + after
      autosave()
    }
    reader.readAsDataURL(file)
  }
}

const autosave = async () => {
  if (!currentPost.id) return
  
  isSaving.value = true
  
  // Add version history
  const version = {
    timestamp: Date.now(),
    content: currentPost.content,
    title: currentPost.title,
    tags: [...currentPost.tags]
  }
  currentPost.versions.unshift(version)
  // Keep only last 10 versions
  if (currentPost.versions.length > 10) {
    currentPost.versions.pop()
  }
  
  try {
    await savePost({ ...currentPost })
    await refreshPosts()
    statusMessage.value = 'Draft saved'
  } catch (error) {
    statusMessage.value = 'Save failed'
    console.error('Save error:', error)
  } finally {
    isSaving.value = false
  }
}

const refreshPosts = async () => {
  try {
    allPosts.value = await loadPosts()
  } catch (error) {
    console.error('Load posts error:', error)
  }
}

const exportAllPosts = () => {
  const dataStr = JSON.stringify(allPosts.value, null, 2)
  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
  
  const exportFileDefaultName = 'blog-posts.json'
  
  const linkElement = document.createElement('a')
  linkElement.setAttribute('href', dataUri)
  linkElement.setAttribute('download', exportFileDefaultName)
  linkElement.click()
}

const importPosts = () => {
  fileInput.value.click()
}

const handleImport = async (event) => {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const posts = JSON.parse(e.target.result)
        for (const post of posts) {
          await savePost(post)
        }
        await refreshPosts()
        statusMessage.value = `${posts.length} posts imported`
      } catch (error) {
        statusMessage.value = 'Import failed'
        console.error('Import error:', error)
      }
    }
    reader.readAsText(file)
  }
}

const generateShareLink = () => {
  // Mock shareable URL generation
  const baseUrl = window.location.origin
  const shareUrl = `${baseUrl}/share/${currentPost.id}`
  navigator.clipboard.writeText(shareUrl)
  statusMessage.value = 'Share link copied to clipboard'
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString()
}

// Lifecycle
onMounted(async () => {
  try {
    await initDB()
    await refreshPosts()
    createNewPost()
  } catch (error) {
    statusMessage.value = 'Database initialization failed'
    console.error('Init error:', error)
  }
  
  // Set up auto-save interval
  setInterval(() => {
    if (currentPost.id && currentPost.content) {
      autosave()
    }
  }, 30000) // Auto-save every 30 seconds
})

// Watchers
watch(fontFamily, (newFont) => {
  document.documentElement.style.setProperty('--font-family', newFont)
})
</script>

<style scoped>
.markdown-editor {
  --font-family: system-ui;
  --bg-primary: #ffffff;
  --bg-secondary: #f8f9fa;
  --text-primary: #212529;
  --text-secondary: #6c757d;
  --border-color: #dee2e6;
  --accent-color: #007bff;
  --success-color: #28a745;
  --danger-color: #dc3545;
  
  height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: var(--font-family);
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.markdown-editor.dark {
  --bg-primary: #1a1a1a;
  --bg-secondary: #2d2d2d;
  --text-primary: #ffffff;
  --text-secondary: #adb5bd;
  --border-color: #444444;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border-color);
  background-color: var(--bg-secondary);
}

.header-controls {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-danger {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background-color: var(--accent-color);
  color: white;
}

.btn-secondary {
  background-color: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-danger {
  background-color: var(--danger-color);
  color: white;
}

.font-selector {
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid var(--border-color);
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.main-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 280px;
  border-right: 1px solid var(--border-color);
  padding: 1rem;
  overflow-y: auto;
  background-color: var(--bg-secondary);
}

.search-input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.tag-list {
  margin-top: 0.5rem;
}

.tag-item {
  display: inline-block;
  margin: 0.25rem;
  padding: 0.25rem 0.5rem;
  background-color: var(--bg-primary);
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s ease;
}

.tag-item:hover,
.tag-item.active {
  background-color: var(--accent-color);
  color: white;
}

.post-list {
  margin-top: 1rem;
}

.post-item {
  padding: 0.75rem;
  border-bottom: 1px solid var(--border-color);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.post-item:hover {
  background-color: rgba(0,123,255,0.1);
}

.post-item.active {
  background-color: rgba(0,123,255,0.2);
}

.post-title {
  font-weight: 500;
  margin-bottom: 0.25rem;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.export-section {
  margin-top: 1rem;
  display: flex;
  gap: 0.5rem;
}

.editor-area {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.editor-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.frontmatter-editor {
  padding: 1rem;
  border-bottom: 1px solid var(--border-color);
  background-color: var(--bg-secondary);
}

.form-row {
  display: flex;
  gap: 1rem;
}

.form-group {
  flex: 1;
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.25rem;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background-color: var(--bg-primary);
  color: var(--text-primary);
}

.tags-display {
  margin-top: 0.5rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.tag-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.5rem;
  background-color: var(--accent-color);
  color: white;
  border-radius: 12px;
  font-size: 0.875rem;
}

.remove-tag {
  background: none;
  border: none;
  color: white;
  margin-left: 0.25rem;
  cursor: pointer;
  font-size: 1rem;
}

.editor-preview-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.editor-pane, .preview-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 1rem;
}

.editor-pane {
  border-right: 1px solid var(--border-color);
}

textarea {
  flex: 1;
  width: 100%;
  padding: 1rem;
  border: none;
  resize: none;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  font-family: inherit;
  line-height: 1.6;
}

.editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border-color);
}

.btn-icon {
  background: none;
  border: none;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.25rem;
}

.word-count {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.preview-content {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.preview-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
  justify-content: flex-end;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 1rem;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-secondary);
  font-size: 0.875rem;
}

.autosave-indicator.saving {
  color: var(--accent-color);
}

@media (max-width: 768px) {
  .main-container {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--border-color);
  }
  
  .editor-preview-container {
    flex-direction: column;
  }
  
  .editor-pane {
    border-right: none;
    border-bottom: 1px solid var(--border-color);
  }
  
  .form-row {
    flex-direction: column;
    gap: 0;
  }
}
</style>
