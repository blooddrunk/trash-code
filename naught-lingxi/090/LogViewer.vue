<!-- LogViewer.vue -->
<template>
  <div class="log-viewer">
    <!-- 顶部控制栏 -->
    <div class="controls">
      <div class="filter-group">
        <label>级别过滤：</label>
        <div class="checkbox-group">
          <label>
            <input type="checkbox" v-model="filters.level.info" @change="savePreferences" /> Info
          </label>
          <label>
            <input type="checkbox" v-model="filters.level.warn" @change="savePreferences" /> Warn
          </label>
          <label>
            <input type="checkbox" v-model="filters.level.error" @change="savePreferences" /> Error
          </label>
          <label>
            <input type="checkbox" v-model="filters.level.debug" @change="savePreferences" /> Debug
          </label>
        </div>
      </div>

      <div class="filter-group">
        <label>关键词：</label>
        <input
          v-model="filters.keyword"
          @input="savePreferences"
          placeholder="输入关键词过滤..."
          class="keyword-input"
        />
      </div>

      <div class="filter-group">
        <label>时间窗口：</label>
        <select v-model="timeWindow" @change="savePreferences">
          <option value="5m">最近5分钟</option>
          <option value="15m">最近15分钟</option>
          <option value="1h">最近1小时</option>
          <option value="24h">最近24小时</option>
          <option value="all">全部</option>
        </select>
      </div>

      <div class="action-group">
        <button @click="toggleStreaming" :class="{ active: isStreaming }">
          {{ isStreaming ? '暂停' : '开始' }}流
        </button>
        <button @click="exportLogs">导出可见日志</button>
        <button @click="clearLogs">清空日志</button>
      </div>
    </div>

    <!-- 统计面板 -->
    <div class="stats-panel">
      <div class="stat-item">
        <strong>{{ stats.total }}</strong> 条日志
      </div>
      <div class="stat-item">
        <strong>{{ stats.errors }}</strong> 错误
      </div>
      <div class="stat-item">
        <strong>{{ stats.errorRate.toFixed(1) }}%</strong> 错误率
      </div>
      <div class="stat-item">
        <strong>{{ stats.volume }}</strong> 条/分钟
      </div>
    </div>

    <!-- 日志列表（虚拟滚动） -->
    <div class="log-list" ref="logContainer" @scroll="onScroll">
      <div
        v-for="(log, index) in visibleLogs"
        :key="log.id"
        :ref="el => logRefs[index] = el"
        :class="['log-entry', log.level]"
        :style="{ animationDelay: `${index * 0.05}s` }"
      >
        <div class="log-time">{{ log.timestamp }}</div>
        <div class="log-level">{{ log.level.toUpperCase() }}</div>
        <div class="log-message" @click="togglePayload(log)">
          {{ log.message }}
          <span v-if="log.payload" class="payload-toggle"> (展开)</span>
        </div>
        <div v-if="log.payload && isPayloadExpanded(log)" class="payload">
          <pre>{{ JSON.stringify(log.payload, null, 2) }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'

// 模拟日志数据
const logs = ref([])
const logRefs = ref([])
const logContainer = ref(null)

// 过滤与时间窗口
const filters = ref({
  level: { info: true, warn: true, error: true, debug: true },
  keyword: ''
})
const timeWindow = ref('15m')

// 流控
const isStreaming = ref(true)
const streamInterval = ref(null)

// 统计
const stats = computed(() => {
  const total = visibleLogs.value.length
  const errors = visibleLogs.value.filter(l => l.level === 'error').length
  const errorRate = total ? (errors / total) * 100 : 0
  const volume = total / (timeWindow.value === 'all' ? 1 : parseInt(timeWindow.value)) || 0
  return { total, errors, errorRate, volume }
})

// 可见日志（带过滤）
const visibleLogs = computed(() => {
  const now = Date.now()
  const cutoff = timeWindow.value === 'all'
    ? 0
    : now - parseInt(timeWindow.value) * 60 * 1000

  return logs.value
    .filter(log => log.timestamp >= cutoff)
    .filter(log => {
      const matchesLevel = filters.value.level[log.level]
      const matchesKeyword = !filters.value.keyword ||
        log.message.toLowerCase().includes(filters.value.keyword.toLowerCase())
      return matchesLevel && matchesKeyword
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
})

// 展开的 payload
const expandedPayloads = ref(new Set())

const isPayloadExpanded = (log) => expandedPayloads.value.has(log.id)

const togglePayload = (log) => {
  if (expandedPayloads.value.has(log.id)) {
    expandedPayloads.value.delete(log.id)
  } else {
    expandedPayloads.value.add(log.id)
  }
}

// 生成模拟日志
const generateMockLog = () => {
  const levels = ['info', 'warn', 'error', 'debug']
  const messages = [
    'User login success',
    'Database connection timeout',
    'API request failed: 500',
    'Cache miss for key: user:123',
    'WebSocket connected',
    'Authentication token expired'
  ]
  const level = levels[Math.floor(Math.random() * levels.length)]
  const message = messages[Math.floor(Math.random() * messages.length)]
  const timestamp = new Date().toISOString()
  const payload = Math.random() > 0.7 ? { requestId: Math.random().toString(36).substr(2, 9), userId: Math.floor(Math.random() * 1000) } : null

  const log = {
    id: Date.now() + Math.random(),
    level,
    message,
    timestamp,
    payload
  }

  logs.value.unshift(log)
}

// 模拟实时流
const startStreaming = () => {
  if (streamInterval.value) return
  streamInterval.value = setInterval(() => {
    if (isStreaming.value) {
      generateMockLog()
    }
  }, 1000)
}

const stopStreaming = () => {
  if (streamInterval.value) {
    clearInterval(streamInterval.value)
    streamInterval.value = null
  }
}

const toggleStreaming = () => {
  isStreaming.value = !isStreaming.value
  if (isStreaming.value) {
    startStreaming()
  } else {
    stopStreaming()
  }
}

// 导出日志
const exportLogs = () => {
  const data = JSON.stringify(visibleLogs.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `logs-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// 清空日志
const clearLogs = () => {
  logs.value = []
}

// 保存用户偏好
const savePreferences = () => {
  localStorage.setItem('logViewerFilters', JSON.stringify(filters.value))
  localStorage.setItem('logViewerTimeWindow', timeWindow.value)
}

// 从 localStorage 恢复偏好
const loadPreferences = () => {
  const saved = localStorage.getItem('logViewerFilters')
  if (saved) {
    filters.value = JSON.parse(saved)
  }
  const savedTime = localStorage.getItem('logViewerTimeWindow')
  if (savedTime) {
    timeWindow.value = savedTime
  }
}

// 虚拟滚动（简化版：仅滚动时更新可见区域）
const onScroll = () => {
  // 可扩展为真正的虚拟滚动（如使用 vue-virtual-scroller）
  // 此处仅用于触发更新
}

// 初始化
onMounted(() => {
  loadPreferences()
  startStreaming()

  // 模拟初始日志
  for (let i = 0; i < 50; i++) {
    generateMockLog()
  }
})

onUnmounted(() => {
  stopStreaming()
})
</script>

<style scoped>
.log-viewer {
  font-family: 'Courier New', monospace;
  background: #1e1e2e;
  color: #dcdcdc;
  height: 100vh;
  padding: 16px;
  overflow: hidden;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
  align-items: center;
  background: #252536;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #3a3a50;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.checkbox-group label {
  display: flex;
  align-items: center;
  gap: 4px;
}

.keyword-input {
  padding: 6px 10px;
  border: 1px solid #4a4a6a;
  border-radius: 4px;
  background: #2a2a3a;
  color: #e0e0ff;
  width: 180px;
}

select {
  padding: 6px 10px;
  border: 1px solid #4a4a6a;
  border-radius: 4px;
  background: #2a2a3a;
  color: #e0e0ff;
}

.action-group button {
  padding: 6px 12px;
  margin-left: 6px;
  border: none;
  border-radius: 4px;
  background: #4a4a6a;
  color: #e0e0ff;
  cursor: pointer;
  font-size: 13px;
}

.action-group button.active {
  background: #ff5555;
}

.stats-panel {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
  font-size: 14px;
  background: #252536;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #3a3a50;
}

.stat-item {
  font-weight: 500;
  color: #88c0ff;
}

.log-list {
  height: calc(100vh - 200px);
  overflow-y: auto;
  border: 1px solid #3a3a50;
  border-radius: 8px;
  background: #1e1e2e;
  padding: 10px;
  box-sizing: border-box;
}

.log-entry {
  display: flex;
  gap: 10px;
  padding: 8px 10px;
  border-bottom: 1px solid #3a3a50;
  font-size: 13px;
  transition: background 0.2s;
  animation: fadeIn 0.3s ease-out;
}

.log-entry:hover {
  background: #2a2a3a;
}

.log-time {
  color: #88a0ff;
  width: 150px;
  flex-shrink: 0;
}

.log-level {
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
  font-size: 12px;
}

.log-level.info {
  background: #1e5e75;
  color: #a0e0ff;
}

.log-level.warn {
  background: #5e4e1e;
  color: #ffde80;
}

.log-level.error {
  background: #751e1e;
  color: #ff8080;
}

.log-level.debug {
  background: #1e1e5e;
  color: #8080ff;
}

.log-message {
  flex: 1;
  cursor: pointer;
  word-break: break-word;
  color: #dcdcdc;
}

.log-message:hover {
  text-decoration: underline;
}

.payload-toggle {
  font-size: 11px;
  color: #88a0ff;
}

.payload {
  margin-top: 8px;
  padding: 10px;
  background: #2a2a3a;
  border-radius: 6px;
  border: 1px dashed #4a4a6a;
  font-size: 12px;
  color: #a0c0ff;
  white-space: pre-wrap;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
