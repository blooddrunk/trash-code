<template>
  <!-- Main container for the CMS -->
  <div class="cms-container">
    <!-- Header section with title and user controls -->
    <header class="cms-header">
      <!-- Application title -->
      <h1>Content Management System</h1>
      
      <!-- User role selector (mock implementation) -->
      <div class="role-selector">
        <label for="role">Role:</label>
        <select id="role" v-model="userRole">
          <option value="admin">Admin</option>
          <option value="editor">Editor</option>
        </select>
      </div>
    </header>

    <!-- Main content area -->
    <main class="cms-main">
      <!-- Sidebar for navigation and filters -->
      <aside class="cms-sidebar">
        <!-- Content type switcher -->
        <div class="content-type-switcher">
          <button 
            v-for="type in contentTypes" 
            :key="type.id"
            :class="{ active: currentContentType === type.id }"
            @click="switchContentType(type.id)"
          >
            {{ type.name }}
          </button>
        </div>

        <!-- Tag filter section -->
        <div class="tag-filter">
          <h3>Filter by Tags</h3>
          <div class="tag-list">
            <button
              v-for="tag in allTags"
              :key="tag"
              :class="{ active: selectedTags.includes(tag) }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <!-- Search functionality -->
        <div class="search-box">
          <input
            v-model="searchQuery"
            placeholder="Search content..."
            type="text"
          />
        </div>
      </aside>

      <!-- Content display area -->
      <section class="cms-content">
        <!-- Action buttons for content management -->
        <div class="content-actions">
          <button @click="createNewContent">Create New</button>
          <button @click="exportContent">Export</button>
          <button @click="importContent">Import</button>
        </div>

        <!-- List of content entries -->
        <div class="content-list">
          <div
            v-for="content in filteredContent"
            :key="content.id"
            class="content-item"
            :class="{ draft: !content.published }"
          >
            <!-- Content header with title and status -->
            <div class="content-header">
              <h3>{{ content.title }}</h3>
              <span class="status" :class="content.published ? 'published' : 'draft'">
                {{ content.published ? 'Published' : 'Draft' }}
              </span>
            </div>

            <!-- Content metadata -->
            <div class="content-meta">
              <span>Created: {{ formatDate(content.createdAt) }}</span>
              <span>Last Updated: {{ formatDate(content.updatedAt) }}</span>
              <span>Version: {{ content.version }}</span>
            </div>

            <!-- Content tags -->
            <div class="content-tags">
              <span v-for="tag in content.tags" :key="tag" class="tag">
                {{ tag }}
              </span>
            </div>

            <!-- Action buttons for individual content items -->
            <div class="content-item-actions">
              <button @click="editContent(content)">Edit</button>
              <button @click="viewHistory(content)">History</button>
              <button @click="previewContent(content)">Preview</button>
              <button 
                v-if="content.published" 
                @click="unpublishContent(content)"
              >
                Unpublish
              </button>
              <button 
                v-else 
                @click="publishContent(content)"
              >
                Publish
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Modal for content editing -->
    <div v-if="showEditor" class="modal-overlay">
      <div class="modal-content">
        <div class="modal-header">
          <h2>{{ editingContent ? 'Edit Content' : 'Create New Content' }}</h2>
          <button @click="closeEditor">×</button>
        </div>
        
        <div class="modal-body">
          <!-- Schema-driven form for content editing -->
          <form @submit.prevent="saveContent">
            <!-- Title input field -->
            <div class="form-group">
              <label for="title">Title</label>
              <input
                id="title"
                v-model="currentContent.title"
                type="text"
                required
              />
            </div>

            <!-- Tags input field -->
            <div class="form-group">
              <label for="tags">Tags (comma separated)</label>
              <input
                id="tags"
                v-model="tagsInput"
                type="text"
              />
            </div>

            <!-- Rich text editor -->
            <div class="form-group">
              <label for="content">Content</label>
              <textarea
                id="content"
                v-model="currentContent.content"
                rows="10"
              ></textarea>
            </div>

            <!-- Version information -->
            <div class="form-group">
              <label>Version</label>
              <span>{{ currentContent.version }}</span>
            </div>

            <!-- Status toggle -->
            <div class="form-group">
              <label>
                <input
                  v-model="currentContent.published"
                  type="checkbox"
                />
                Published
              </label>
            </div>

            <!-- Form action buttons -->
            <div class="form-actions">
              <button type="submit">Save</button>
              <button type="button" @click="closeEditor">Cancel</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Preview modal -->
    <div v-if="showPreview" class="modal-overlay">
      <div class="modal-content preview-modal">
        <div class="modal-header">
          <h2>Content Preview</h2>
          <button @click="closePreview">×</button>
        </div>
        
        <div class="modal-body">
          <h1>{{ previewContent.title }}</h1>
          <div class="preview-content" v-html="previewContent.content"></div>
        </div>
      </div>
    </div>

    <!-- Version history modal -->
    <div v-if="showHistory" class="modal-overlay">
      <div class="modal-content history-modal">
        <div class="modal-header">
          <h2>Version History</h2>
          <button @click="closeHistory">×</button>
        </div>
        
        <div class="modal-body">
          <div
            v-for="version in contentHistory"
            :key="version.version"
            class="history-item"
          >
            <div class="history-header">
              <span>Version {{ version.version }}</span>
              <span>{{ formatDate(version.timestamp) }}</span>
            </div>
            <div class="history-actions">
              <button @click="restoreVersion(version)">Restore</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Import reactive and ref from Vue
import { ref, reactive, computed, onMounted } from 'vue'

// State for user role (mock implementation)
const userRole = ref('admin')

// Available content types
const contentTypes = [
  { id: 'articles', name: 'Articles' },
  { id: 'pages', name: 'Pages' }
]

// Current selected content type
const currentContentType = ref('articles')

// Selected tags for filtering
const selectedTags = ref([])

// Search query string
const searchQuery = ref('')

// Flag to show/hide content editor modal
const showEditor = ref(false)

// Flag to show/hide preview modal
const showPreview = ref(false)

// Flag to show/hide history modal
const showHistory = ref(false)

// Content being edited
const editingContent = ref(null)

// Content being previewed
const previewContent = ref({})

// Content history for versioning
const contentHistory = ref([])

// Current content being edited in the form
const currentContent = reactive({
  id: null,
  title: '',
  content: '',
  tags: [],
  published: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  version: 1
})

// Input for tags (comma-separated string)
const tagsInput = computed({
  get: () => currentContent.tags.join(', '),
  set: (value) => {
    currentContent.tags = value.split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
  }
})

// All available tags in the system
const allTags = ref([
  'news',
  'tutorial',
  'announcement',
  'documentation'
])

// Sample content data (would come from IndexedDB in real implementation)
const contentData = ref([
  {
    id: 1,
    title: 'Getting Started with Vue 3',
    content: '<p>This is a sample article about Vue 3...</p>',
    tags: ['tutorial', 'vue'],
    published: true,
    createdAt: new Date('2023-01-15'),
    updatedAt: new Date('2023-01-20'),
    version: 2
  },
  {
    id: 2,
    title: 'Welcome to Our Site',
    content: '<p>This is our homepage content...</p>',
    tags: ['announcement'],
    published: true,
    createdAt: new Date('2023-01-10'),
    updatedAt: new Date('2023-01-10'),
    version: 1
  }
])

// Filtered content based on search, tags and content type
const filteredContent = computed(() => {
  return contentData.value.filter(item => {
    // Filter by search query
    const matchesSearch = 
      item.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.value.toLowerCase())
    
    // Filter by selected tags
    const matchesTags = selectedTags.value.length === 0 || 
      selectedTags.value.some(tag => item.tags.includes(tag))
    
    return matchesSearch && matchesTags
  })
})

// Function to switch between content types
function switchContentType(typeId) {
  currentContentType.value = typeId
}

// Function to toggle tag selection
function toggleTag(tag) {
  const index = selectedTags.value.indexOf(tag)
  if (index > -1) {
    selectedTags.value.splice(index, 1)
  } else {
    selectedTags.value.push(tag)
  }
}

// Function to create new content
function createNewContent() {
  editingContent.value = null
  Object.assign(currentContent, {
    id: null,
    title: '',
    content: '',
    tags: [],
    published: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1
  })
  showEditor.value = true
}

// Function to edit existing content
function editContent(content) {
  editingContent.value = content
  Object.assign(currentContent, { ...content })
  showEditor.value = true
}

// Function to save content (new or edited)
function saveContent() {
  if (editingContent.value) {
    // Update existing content
    Object.assign(editingContent.value, { ...currentContent, updatedAt: new Date() })
  } else {
    // Create new content
    const newContent = {
      ...currentContent,
      id: Date.now(), // Simple ID generation
      createdAt: new Date(),
      updatedAt: new Date()
    }
    contentData.value.push(newContent)
  }
  closeEditor()
}

// Function to close the editor modal
function closeEditor() {
  showEditor.value = false
}

// Function to preview content
function previewContent(content) {
  previewContent.value = content
  showPreview.value = true
}

// Function to close the preview modal
function closePreview() {
  showPreview.value = false
}

// Function to view content history
function viewHistory(content) {
  // In a real implementation, this would fetch version history from IndexedDB
  contentHistory.value = [
    { version: 2, timestamp: new Date('2023-01-20') },
    { version: 1, timestamp: new Date('2023-01-15') }
  ]
  showHistory.value = true
}

// Function to close the history modal
function closeHistory() {
  showHistory.value = false
}

// Function to restore a specific version
function restoreVersion(version) {
  // Implementation would restore content to this version
  console.log('Restoring version:', version)
  closeHistory()
}

// Function to publish content
function publishContent(content) {
  content.published = true
  content.updatedAt = new Date()
}

// Function to unpublish content
function unpublishContent(content) {
  content.published = false
  content.updatedAt = new Date()
}

// Function to export content data
function exportContent() {
  // Implementation would export data to a file
  console.log('Exporting content...')
}

// Function to import content data
function importContent() {
  // Implementation would import data from a file
  console.log('Importing content...')
}

// Utility function to format dates
function formatDate(date) {
  return new Date(date).toLocaleDateString()
}

// Lifecycle hook when component mounts
onMounted(() => {
  // Initialize IndexedDB connection here in a real implementation
  console.log('CMS component mounted')
})
</script>

<style scoped>
/* Main CMS container styling */
.cms-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: Arial, sans-serif;
}

/* Header styling */
.cms-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background-color: #2c3e50;
  color: white;
}

/* Role selector styling */
.role-selector select {
  margin-left: 0.5rem;
  padding: 0.25rem;
}

/* Main content area styling */
.cms-main {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Sidebar styling */
.cms-sidebar {
  width: 250px;
  padding: 1rem;
  background-color: #ecf0f1;
  border-right: 1px solid #bdc3c7;
}

/* Content type switcher styling */
.content-type-switcher button {
  display: block;
  width: 100%;
  padding: 0.5rem;
  margin-bottom: 0.5rem;
  background-color: #3498db;
  color: white;
  border: none;
  cursor: pointer;
  border-radius: 4px;
}

.content-type-switcher button.active {
  background-color: #2980b9;
}

/* Tag filter styling */
.tag-filter {
  margin-top: 1rem;
}

.tag-filter h3 {
  margin-top: 0;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag-list button {
  padding: 0.25rem 0.5rem;
  background-color: #95a5a6;
  color: white;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  font-size: 0.8rem;
}

.tag-list button.active {
  background-color: #34495e;
}

/* Search box styling */
.search-box {
  margin-top: 1rem;
}

.search-box input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #bdc3c7;
  border-radius: 4px;
}

/* Content display area styling */
.cms-content {
  flex: 1;
  padding: 1rem;
  overflow-y: auto;
}

/* Content actions styling */
.content-actions {
  margin-bottom: 1rem;
}

.content-actions button {
  padding: 0.5rem 1rem;
  margin-right: 0.5rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

/* Content list styling */
.content-list {
  display: grid;
  gap: 1rem;
}

/* Individual content item styling */
.content-item {
  padding: 1rem;
  border: 1px solid #bdc3c7;
  border-radius: 4px;
  background-color: white;
  transition: box-shadow 0.3s ease;
}

.content-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.content-item.draft {
  border-left: 4px solid #f39c12;
}

/* Content header styling */
.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.content-header h3 {
  margin: 0;
  color: #2c3e50;
}

/* Status badge styling */
.status {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: bold;
}

.status.published {
  background-color: #2ecc71;
  color: white;
}

.status.draft {
  background-color: #f39c12;
  color: white;
}

/* Content metadata styling */
.content-meta {
  display: flex;
  gap: 1rem;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
  color: #7f8c8d;
}

.content-meta span {
  white-space: nowrap;
}

/* Content tags styling */
.content-tags {
  margin-bottom: 1rem;
}

.tag {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  margin-right: 0.5rem;
  background-color: #3498db;
  color: white;
  border-radius: 12px;
  font-size: 0.8rem;
}

/* Content item actions styling */
.content-item-actions button {
  padding: 0.25rem 0.5rem;
  margin-right: 0.5rem;
  margin-bottom: 0.5rem;
  background-color: #95a5a6;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
}

/* Modal overlay styling */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

/* Modal content styling */
.modal-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* Modal header styling */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #ecf0f1;
}

.modal-header h2 {
  margin: 0;
  color: #2c3e50;
}

.modal-header button {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
}

/* Modal body styling */
.modal-body {
  padding: 1rem;
  overflow-y: auto;
  flex: 1;
}

/* Form group styling */
.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: bold;
  color: #2c3e50;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #bdc3c7;
  border-radius: 4px;
  font-family: inherit;
}

.form-group textarea {
  resize: vertical;
}

/* Form actions styling */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}

.form-actions button {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.form-actions button[type="submit"] {
  background-color: #2ecc71;
  color: white;
}

.form-actions button[type="button"] {
  background-color: #95a5a6;
  color: white;
}

/* Preview modal specific styling */
.preview-modal .preview-content {
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid #ecf0f1;
  border-radius: 4px;
  background-color: #f8f9fa;
}

/* History modal specific styling */
.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border: 1px solid #ecf0f1;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.history-header {
  display: flex;
  flex-direction: column;
}

.history-actions button {
  padding: 0.25rem 0.5rem;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>
