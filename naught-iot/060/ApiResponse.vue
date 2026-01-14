<template>
  <div class="api-visualizer" :class="{ 'dark-mode': isDarkMode }">
    <!-- Header -->
    <header class="app-header">
      <h1>API Response Visualizer</h1>
      <div class="theme-toggle">
        <button @click="toggleDarkMode" class="btn btn-secondary">
          {{ isDarkMode ? '☀️' : '🌙' }}
        </button>
      </div>
    </header>

    <!-- Tabs -->
    <div class="tabs">
      <button 
        v-for="tab in tabs" 
        :key="tab.id"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
        class="tab-btn"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Main Content -->
    <div class="main-content">
      <!-- Request Tab -->
      <div v-show="activeTab === 'request'" class="request-section">
        <div class="request-form">
          <div class="form-group">
            <label>Method:</label>
            <select v-model="request.method" class="form-control">
              <option value="GET">GET</option>
              <option value="POST">POST</option>
            </select>
          </div>

          <div class="form-group">
            <label>URL:</label>
            <input 
              v-model="request.url" 
              type="url" 
              placeholder="https://api.example.com/endpoint"
              class="form-control"
            />
          </div>

          <div class="form-group" v-if="request.method === 'POST'">
            <label>Body:</label>
            <textarea 
              v-model="request.body" 
              placeholder="JSON body"
              class="form-control"
              rows="4"
            ></textarea>
          </div>

          <div class="form-group">
            <label>Label:</label>
            <input 
              v-model="request.label" 
              type="text" 
              placeholder="Save this endpoint with a label"
              class="form-control"
            />
          </div>

          <div class="form-actions">
            <button @click="executeRequest" :disabled="loading" class="btn btn-primary">
              {{ loading ? 'Executing...' : 'Execute' }}
            </button>
            <button @click="clearHistory" class="btn btn-secondary">Clear History</button>
          </div>
        </div>

        <!-- Request History -->
        <div class="history-section">
          <h3>Request History</h3>
          <div class="history-list">
            <div 
              v-for="item in requestHistory" 
              :key="item.id"
              @click="loadFromHistory(item)"
              class="history-item"
            >
              <span class="method-badge" :class="item.method">{{ item.method }}</span>
              <span class="url-text">{{ item.url }}</span>
              <span class="timestamp">{{ formatTime(item.timestamp) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Response Tab -->
      <div v-show="activeTab === 'response'" class="response-section">
        <div class="response-header">
          <div class="response-info">
            <span v-if="responseStatus" class="status-badge" :class="statusClass">
              {{ responseStatus }}
            </span>
            <span v-if="responseTime" class="response-time">
              {{ responseTime }}ms
            </span>
          </div>
          <div class="response-actions">
            <button @click="copyToClipboard" class="btn btn-secondary">
              Copy JSON
            </button>
            <button @click="exportEndpoints" class="btn btn-secondary">
              Export Endpoints
            </button>
            <button @click="expandAll" class="btn btn-secondary">
              Expand All
            </button>
            <button @click="collapseAll" class="btn btn-secondary">
              Collapse All
            </button>
          </div>
        </div>

        <div v-if="loading" class="loading">
          <div class="spinner"></div>
          <p>Fetching data...</p>
        </div>

        <div v-else-if="error" class="error">
          <p>{{ error }}</p>
        </div>

        <div v-else-if="responseData" class="response-content">
          <div class="tree-view">
            <json-tree 
              :data="responseData" 
              :expanded="expandedNodes"
              @toggle-node="toggleNode"
            />
          </div>
        </div>
      </div>

      <!-- Favorites Tab -->
      <div v-show="activeTab === 'favorites'" class="favorites-section">
        <h3>Saved Endpoints</h3>
        <div class="favorites-list">
          <div 
            v-for="endpoint in favoriteEndpoints" 
            :key="endpoint.id"
            class="favorite-item"
          >
            <div class="favorite-header">
              <span class="method-badge" :class="endpoint.method">{{ endpoint.method }}</span>
              <span class="favorite-label">{{ endpoint.label }}</span>
            </div>
            <div class="favorite-url">{{ endpoint.url }}</div>
            <div class="favorite-actions">
              <button @click="loadFavorite(endpoint)" class="btn btn-small btn-primary">
                Load
              </button>
              <button @click="deleteFavorite(endpoint.id)" class="btn btn-small btn-danger">
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
  // CSWID-2025-00SLHP
  
import { ref, reactive, onMounted, computed } from 'vue'
import JsonTree from './JsonTree.vue' // 假设我们有单独的JsonTree组件

export default {
  name: 'ApiVisualizer',
  components: {
    JsonTree
  },
  setup() {
    // State
    const activeTab = ref('request')
    const isDarkMode = ref(false)
    const loading = ref(false)
    const error = ref(null)
    const responseData = ref(null)
    const responseStatus = ref(null)
    const responseTime = ref(null)
    const requestHistory = ref([])
    const favoriteEndpoints = ref([])
    const expandedNodes = ref(new Set())
    
    // Request form data
    const request = reactive({
      method: 'GET',
      url: '',
      body: '',
      label: ''
    })

    // Tabs configuration
    const tabs = [
      { id: 'request', label: 'Request' },
      { id: 'response', label: 'Response' },
      { id: 'favorites', label: 'Favorites' }
    ]

    // Computed properties
    const statusClass = computed(() => {
      if (responseStatus.value) {
        const code = parseInt(responseStatus.value)
        if (code >= 200 && code < 300) return 'success'
        if (code >= 400 && code < 500) return 'error'
        if (code >= 500) return 'server-error'
        return 'info'
      }
      return ''
    })

    // Methods
    const toggleDarkMode = () => {
      isDarkMode.value = !isDarkMode.value
    }

    const executeRequest = async () => {
      if (!request.url) {
        error.value = 'Please enter a valid URL'
        return
      }

      loading.value = true
      error.value = null
      responseData.value = null

      try {
        const startTime = Date.now()

        const init = {
          method: request.method,
          headers: {
            'Content-Type': 'application/json'
          }
        }

        if (request.method === 'POST' && request.body) {
          init.body = request.body
        }

        const response = await fetch(request.url, init)
        const endTime = Date.now()
        responseTime.value = endTime - startTime

        responseStatus.value = `${response.status} ${response.statusText}`

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const data = await response.json()
        responseData.value = data

        // Save to history
        addToHistory({
          method: request.method,
          url: request.url,
          body: request.body,
          label: request.label,
          timestamp: Date.now()
        })

        // Save to favorites if label exists
        if (request.label) {
          saveToFavorites({
            method: request.method,
            url: request.url,
            body: request.body,
            label: request.label
          })
        }

      } catch (err) {
        error.value = err.message
        console.error('API request error:', err)
      } finally {
        loading.value = false
      }
    }

    const addToHistory = (item) => {
      // Add to beginning of history
      requestHistory.value.unshift(item)
      // Keep only last 20 items
      if (requestHistory.value.length > 20) {
        requestHistory.value.pop()
      }
      saveToIndexedDB()
    }

    const loadFromHistory = (item) => {
      request.method = item.method
      request.url = item.url
      request.body = item.body
      request.label = item.label
      activeTab.value = 'request'
    }

    const saveToFavorites = (endpoint) => {
      favoriteEndpoints.value.push({
        id: Date.now(),
        ...endpoint
      })
      saveToIndexedDB()
    }

    const loadFavorite = (endpoint) => {
      request.method = endpoint.method
      request.url = endpoint.url
      request.body = endpoint.body
      request.label = endpoint.label
      activeTab.value = 'request'
    }

    const deleteFavorite = (id) => {
      favoriteEndpoints.value = favoriteEndpoints.value.filter(fav => fav.id !== id)
      saveToIndexedDB()
    }

    const clearHistory = () => {
      requestHistory.value = []
      saveToIndexedDB()
    }

    const copyToClipboard = () => {
      if (responseData.value) {
        const jsonStr = JSON.stringify(responseData.value, null, 2)
        navigator.clipboard.writeText(jsonStr).then(() => {
          // Show feedback
        })
      }
    }

    const exportEndpoints = () => {
      const dataStr = JSON.stringify(favoriteEndpoints.value, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'api-endpoints.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }

    const expandAll = () => {
      // Expand all nodes in the tree
      expandedNodes.value = new Set(['root'])
    }

    const collapseAll = () => {
      // Collapse all nodes
      expandedNodes.value.clear()
    }

    const toggleNode = (nodeId) => {
      if (expandedNodes.value.has(nodeId)) {
        expandedNodes.value.delete(nodeId)
      } else {
        expandedNodes.value.add(nodeId)
      }
    }

    const formatTime = (timestamp) => {
      return new Date(timestamp).toLocaleTimeString()
    }

    const saveToIndexedDB = async () => {
      try {
        const db = await openIndexedDB()
        const transaction = db.transaction(['history', 'favorites'], 'readwrite')
        const historyStore = transaction.objectStore('history')
        const favoritesStore = transaction.objectStore('favorites')
        
        historyStore.clear()
        favoritesStore.clear()
        
        requestHistory.value.forEach(item => historyStore.add(item))
        favoriteEndpoints.value.forEach(item => favoritesStore.add(item))
        
        await transaction.done
      } catch (err) {
        console.error('Failed to save to IndexedDB:', err)
      }
    }

    const loadFromIndexedDB = async () => {
      try {
        const db = await openIndexedDB()
        const transaction = db.transaction(['history', 'favorites'], 'readonly')
        const historyStore = transaction.objectStore('history')
        const favoritesStore = transaction.objectStore('favorites')
        
        requestHistory.value = await historyStore.getAll()
        favoriteEndpoints.value = await favoritesStore.getAll()
      } catch (err) {
        console.error('Failed to load from IndexedDB:', err)
      }
    }

    const openIndexedDB = () => {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open('ApiVisualizerDB', 1)
        
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          
          if (!db.objectStoreNames.contains('history')) {
            const historyStore = db.createObjectStore('history', { keyPath: 'id' })
            historyStore.createIndex('timestamp', 'timestamp', { unique: false })
          }
          
          if (!db.objectStoreNames.contains('favorites')) {
            const favoritesStore = db.createObjectStore('favorites', { keyPath: 'id' })
          }
        }
      })
    }

    // Initialize
    onMounted(async () => {
      await loadFromIndexedDB()
      // Set initial dark mode preference
      const savedDarkMode = localStorage.getItem('darkMode')
      if (savedDarkMode !== null) {
        isDarkMode.value = JSON.parse(savedDarkMode)
      }
    })

    // Watch dark mode changes
    watch(isDarkMode, (newVal) => {
      localStorage.setItem('darkMode', JSON.stringify(newVal))
    })

    return {
      activeTab,
      isDarkMode,
      loading,
      error,
      responseData,
      responseStatus,
      responseTime,
      requestHistory,
      favoriteEndpoints,
      expandedNodes,
      request,
      tabs,
      statusClass,
      
      toggleDarkMode,
      executeRequest,
      loadFromHistory,
      loadFavorite,
      deleteFavorite,
      clearHistory,
      copyToClipboard,
      exportEndpoints,
      expandAll,
      collapseAll,
      toggleNode,
      formatTime
    }
  }
}
</script>

<style scoped>
.api-visualizer {
  min-height: 100vh;
  background-color: #f5f5f5;
  color: #333;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.api-visualizer.dark-mode {
  background-color: #1a1a1a;
  color: #f0f0f0;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #fff;
  border-bottom: 1px solid #ddd;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.app-header.dark-mode {
  background-color: #2d2d2d;
  border-bottom: 1px solid #444;
}

.main-content {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.tabs {
  display: flex;
  border-bottom: 1px solid #ddd;
  background-color: #fff;
}

.tabs.dark-mode {
  background-color: #2d2d2d;
  border-bottom: 1px solid #444;
}

.tab-btn {
  padding: 1rem 2rem;
  background: none;
  border: none;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.3s ease;
}

.tab-btn.active {
  border-bottom-color: #007bff;
  color: #007bff;
}

.tab-btn.dark-mode {
  color: #ccc;
}

.tab-btn.active.dark-mode {
  color: #61dafb;
}

.request-section, .response-section, .favorites-section {
  background-color: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.request-section.dark-mode, 
.response-section.dark-mode, 
.favorites-section.dark-mode {
  background-color: #2d2d2d;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.request-form {
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

.form-control {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  background-color: #fff;
  color: #333;
}

.form-control.dark-mode {
  background-color: #3a3a3a;
  color: #f0f0f0;
  border-color: #444;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: all 0.3s ease;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-danger {
  background-color: #dc3545;
  color: white;
}

.btn-small {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.history-section, .favorites-section {
  margin-top: 2rem;
}

.history-list, .favorites-list {
  margin-top: 1rem;
}

.history-item, .favorite-item {
  padding: 1rem;
  border: 1px solid #eee;
  margin-bottom: 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-item:hover, .favorite-item:hover {
  background-color: #f8f9fa;
  border-color: #007bff;
}

.history-item.dark-mode, .favorite-item.dark-mode {
  border-color: #444;
}

.history-item:hover.dark-mode, .favorite-item:hover.dark-mode {
  background-color: #3a3a3a;
}

.method-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.875rem;
  font-weight: bold;
  color: white;
}

.method-badge.GET {
  background-color: #28a745;
}

.method-badge.POST {
  background-color: #ffc107;
  color: #212529;
}

.url-text {
  flex: 1;
  margin: 0 1rem;
  word-break: break-all;
}

.timestamp {
  color: #6c757d;
  font-size: 0.875rem;
}

.response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.response-info {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.status-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.875rem;
  font-weight: bold;
  color: white;
}

.status-badge.success {
  background-color: #28a745;
}

.status-badge.error {
  background-color: #dc3545;
}

.status-badge.server-error {
  background-color: #6f42c1;
}

.response-time {
  color: #6c757d;
}

.response-actions {
  display: flex;
  gap: 0.5rem;
}

.response-content {
  background-color: #f8f9fa;
  padding: 1rem;
  border-radius: 4px;
  overflow: auto;
  max-height: 500px;
}

.response-content.dark-mode {
  background-color: #3a3a3a;
}

.loading, .error {
  text-align: center;
  padding: 2rem;
  color: #6c757d;
}

.error {
  color: #dc3545;
}

.tree-view {
  font-family: 'Courier New', monospace;
  font-size: 0.9rem;
}

.spinner {
  border: 4px solid #f3f3f3;
  border-top: 4px solid #007bff;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .app-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }
  
  .tabs {
    flex-wrap: wrap;
  }
  
  .tab-btn {
    flex: 1;
    text-align: center;
  }
  
  .response-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .response-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
