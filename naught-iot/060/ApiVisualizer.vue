<!-- ApiVisualizer.vue -->
<template>
  <div class="api-visualizer" :class="{ 'dark-mode': isDarkMode }">
    <!-- Header -->
    <header class="header">
      <h1>API Response Visualizer</h1>
      <div class="controls">
        <button @click="toggleDarkMode" class="btn-icon">
          {{ isDarkMode ? '☀️' : '🌙' }}
        </button>
        <button @click="exportEndpoints" class="btn-primary">📤 Export</button>
      </div>
    </header>

    <!-- Tabs -->
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.name"
        :class="{ active: currentTab === tab.name }"
        @click="currentTab = tab.name"
        class="tab-btn"
      >
        {{ tab.label }}
        <span v-if="tab.count" class="badge">{{ tab.count }}</span>
      </button>
    </div>

    <!-- Main Content -->
    <div class="content">
      <!-- Request Form -->
      <div v-if="currentTab === 'request'" class="request-panel">
        <div class="form-group">
          <label>Method</label>
          <select v-model="request.method" class="select">
            <option value="GET">GET</option>
            <option value="POST">POST</option>
          </select>
        </div>

        <div class="form-group">
          <label>URL</label>
          <input
            v-model="request.url"
            placeholder="https://api.example.com/data"
            class="input"
            @keyup.enter="fetchData"
          />
        </div>

        <div v-if="request.method === 'POST'" class="form-group">
          <label>Body (JSON)</label>
          <textarea
            v-model="request.body"
            placeholder='{"key": "value"}'
            class="textarea"
            rows="4"
          ></textarea>
        </div>

        <div class="form-group">
          <button @click="fetchData" :disabled="loading" class="btn-primary">
            <span v-if="loading">⏳ Loading...</span>
            <span v-else>🔍 Fetch</span>
          </button>
          <button @click="saveEndpoint" :disabled="!response" class="btn-secondary">
            🌟 Save
          </button>
        </div>
      </div>

      <!-- History & Favorites -->
      <div v-else class="list-panel">
        <div class="list-header">
          <h3>{{ currentTab === 'history' ? 'Recent Requests' : 'Favorites' }}</h3>
          <button @click="clearHistory" v-if="currentTab === 'history'" class="btn-small">🗑️ Clear</button>
        </div>
        <div v-if="endpoints.length === 0" class="empty-state">
          No {{ currentTab === 'history' ? 'history' : 'favorites' }} yet.
        </div>
        <ul class="endpoint-list">
          <li
            v-for="(ep, index) in endpoints"
            :key="ep.id"
            class="endpoint-item"
            @click="loadEndpoint(ep)"
          >
            <div class="ep-meta">
              <span class="method-badge" :class="ep.method.toLowerCase()">{{ ep.method }}</span>
              <span class="label">{{ ep.label || ep.url.slice(0, 30) + '...' }}</span>
            </div>
            <div class="ep-actions">
              <button @click.stop="copyToClipboard(ep.url)" class="btn-icon">📋</button>
              <button @click.stop="toggleFavorite(ep)" class="btn-icon">
                {{ ep.favorite ? '❤️' : '🤍' }}
              </button>
            </div>
          </li>
        </ul>
      </div>

      <!-- Response Viewer -->
      <div v-if="response" class="response-panel">
        <div class="response-header">
          <h3>Response</h3>
          <button @click="copyToClipboard(JSON.stringify(response, null, 2))" class="btn-icon">📋</button>
          <button @click="expandAll" class="btn-small">▶️ Expand All</button>
          <button @click="collapseAll" class="btn-small">◀️ Collapse All</button>
        </div>
        <json-tree-view
          :data="response"
          :expanded="true"
          :theme="isDarkMode ? 'dark' : 'light'"
          @click-node="handleNodeClick"
        />
      </div>
    </div>

    <!-- Error Toast -->
    <div v-if="error" class="toast error">
      {{ error }}
      <button @click="error = null" class="close-btn">×</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useIndexedDB } from 'vue-indexeddb'
import JsonTreeView from 'vue3-json-tree-view'

// ================== State ==================
const isDarkMode = ref(false)
const currentTab = ref('request')
const loading = ref(false)
const error = ref<string | null>(null)

const request = ref({
  method: 'GET',
  url: '',
  body: '{}'
})

const response = ref<any>(null)
const endpoints = ref<Array<{ id: string; label: string; url: string; method: string; favorite: boolean }>>([])

// ================== Computed ==================
const tabs = computed(() => [
  { name: 'request', label: 'Request', count: 0 },
  { name: 'history', label: 'History', count: endpoints.value.filter(e => !e.favorite).length },
  { name: 'favorites', label: 'Favorites', count: endpoints.value.filter(e => e.favorite).length }
])

// ================== IndexedDB Setup ==================
const { db } = useIndexedDB('ApiVisualizerDB', {
  version: 1,
  stores: {
    endpoints: {
      keyPath: 'id',
      indexes: ['favorite']
    }
  }
})

// ================== Methods ==================
const toggleDarkMode = () => {
  isDarkMode.value = !isDarkMode.value
}

const fetchData = async () => {
  if (!request.value.url) {
    error.value = 'Please enter a valid URL'
    return
  }

  loading.value = true
  error.value = null

  try {
    const options: RequestInit = {
      method: request.value.method,
      headers: { 'Content-Type': 'application/json' },
      body: request.value.method === 'POST' ? request.value.body : undefined
    }

    const res = await fetch(request.value.url, options)
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)

    const data = await res.json()
    response.value = data

    // Save to history
    const newEndpoint = {
      id: Date.now().toString(),
      label: '',
      url: request.value.url,
      method: request.value.method,
      favorite: false
    }
    endpoints.value.unshift(newEndpoint)
    await db?.endpoints.add(newEndpoint)
  } catch (err: any) {
    error.value = err.message || 'Network error or invalid response'
  } finally {
    loading.value = false
  }
}

const saveEndpoint = async () => {
  if (!response.value || !request.value.url) return

  const label = prompt('Enter a label for this endpoint:', request.value.url.slice(0, 30))
  if (!label) return

  const newEndpoint = {
    id: Date.now().toString(),
    label,
    url: request.value.url,
    method: request.value.method,
    favorite: false
  }

  endpoints.value.unshift(newEndpoint)
  await db?.endpoints.add(newEndpoint)
}

const loadEndpoint = (ep: any) => {
  request.value.url = ep.url
  request.value.method = ep.method
  request.value.body = '{}'
  currentTab.value = 'request'
}

const toggleFavorite = async (ep: any) => {
  ep.favorite = !ep.favorite
  await db?.endpoints.update(ep.id, { favorite: ep.favorite })
}

const copyToClipboard = (text: string) => {
  navigator.clipboard.writeText(text).then(() => {
    alert('Copied to clipboard!')
  }).catch(err => {
    console.error('Copy failed:', err)
  })
}

const expandAll = () => {
  // Trigger expand all in JsonTreeView (via ref)
  // (Assuming JsonTreeView exposes an expandAll method)
}

const collapseAll = () => {
  // Trigger collapse all
}

const clearHistory = async () => {
  endpoints.value = endpoints.value.filter(e => e.favorite)
  await db?.endpoints.clear()
}

const exportEndpoints = async () => {
  const data = JSON.stringify(endpoints.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'api-endpoints.json'
  a.click()
  URL.revokeObjectURL(url)
}

// ================== Lifecycle ==================
onMounted(async () => {
  // Load endpoints from IndexedDB
  const stored = await db?.endpoints.toArray()
  if (stored) endpoints.value = stored

  // Check system preference
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    isDarkMode.value = true
  }
})
</script>

<style scoped>
/* ================== Global Styles ================== */
.api-visualizer {
  font-family: 'Segoe UI', sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  background: #f8f9fa;
  color: #212529;
  transition: background 0.3s, color 0.3s;
}

.api-visualizer.dark-mode {
  background: #1a1a1a;
  color: #e0e0e0;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ddd;
}

.header h1 {
  margin: 0;
  font-size: 1.8em;
  color: #0077cc;
}

.controls .btn-icon {
  background: #0077cc;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 1.2em;
  cursor: pointer;
  margin-left: 8px;
}

.btn-primary {
  background: #0077cc;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 4px;
  font-size: 1em;
  cursor: pointer;
}

.btn-secondary {
  background: #6c757d;
  color: white;
  border: none;
  padding: 10px 16px;
  border-radius: 4px;
  font-size: 1em;
  margin-left: 8px;
  cursor: pointer;
}

.btn-small {
  font-size: 0.8em;
  padding: 4px 8px;
  margin-left: 4px;
}

.btn-icon {
  font-size: 1em;
  padding: 4px 8px;
  border-radius: 4px;
  background: #eee;
  border: 1px solid #ccc;
}

/* Tabs */
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.tab-btn {
  padding: 8px 16px;
  background: #e9ecef;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1em;
  transition: all 0.2s;
}

.tab-btn.active {
  background: #0077cc;
  color: white;
  border-color: #0077cc;
}

.badge {
  background: #dc3545;
  color: white;
  font-size: 0.7em;
  padding: 2px 6px;
  border-radius: 10px;
  margin-left: 4px;
}

/* Form & Panel */
.form-group {
  margin-bottom: 12px;
}

.form-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 600;
}

.input, .textarea, .select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 1em;
}

.textarea {
  font-family: 'Courier New', monospace;
}

.response-panel {
  margin-top: 20px;
  border: 1px solid #ddd;
  border-radius: 6px;
  overflow: hidden;
}

.response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f1f1f1;
  border-bottom: 1px solid #ddd;
}

.response-header h3 {
  margin: 0;
  font-size: 1.1em;
}

.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  background: #dc3545;
  color: white;
  padding: 12px 20px;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  z-index: 1000;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.close-btn {
  background: transparent;
  border: none;
  color: white;
  font-size: 1.5em;
  cursor: pointer;
  margin-left: 10px;
}

/* List Panel */
.list-panel {
  margin-top: 20px;
  border: 1px solid #ddd;
  border-radius: 6px;
  overflow: hidden;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f1f1f1;
  border-bottom: 1px solid #ddd;
}

.endpoint-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.endpoint-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background 0.2s;
}

.endpoint-item:hover {
  background: #f5f5f5;
}

.ep-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.method-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.8em;
  font-weight: bold;
  color: white;
}

.method-badge.get { background: #28a745; }
.method-badge.post { background: #ffc107; color: #000; }

.label {
  font-size: 0.9em;
  font-weight: 500;
}

.ep-actions .btn-icon {
  margin-left: 8px;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: #6c757d;
}

/* Dark Mode */
.api-visualizer.dark-mode {
  background: #1a1a1a;
  color: #e0e0e0;
}

.api-visualizer.dark-mode .header,
.api-visualizer.dark-mode .tabs .tab-btn,
.api-visualizer.dark-mode .form-group label,
.api-visualizer.dark-mode .response-header,
.api-visualizer.dark-mode .list-header,
.api-visualizer.dark-mode .endpoint-item {
  background: #2d2d2d;
  color: #e0e0e0;
  border-color: #444;
}

.api-visualizer.dark-mode .input,
.api-visualizer.dark-mode .textarea,
.api-visualizer.dark-mode .select {
  background: #333;
  border-color: #555;
  color: #e0e0e0;
}

.api-visualizer.dark-mode .btn-primary {
  background: #005599;
}

.api-visualizer.dark-mode .btn-secondary {
  background: #444;
}

.api-visualizer.dark-mode .toast {
  background: #c0392b;
}

.api-visualizer.dark-mode .response-panel {
  border-color: #444;
}

/* Responsive */
@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  .controls {
    width: 100%;
    justify-content: flex-end;
  }
  .tabs {
    flex-wrap: wrap;
  }
}
</style>
