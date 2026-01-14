<!-- PomodoroApp.vue -->
<template>
  <div :class="`app theme-${currentTheme}`">
    <!-- 主题切换按钮 -->
    <div class="theme-controls">
      <button @click="setTheme('minimal')" :class="{ active: currentTheme === 'minimal' }">Minimal</button>
      <button @click="setTheme('colorful')" :class="{ active: currentTheme === 'colorful' }">Colorful</button>
      <button @click="setTheme('focus')" :class="{ active: currentTheme === 'focus' }">Focus</button>
    </div>

    <div class="container">
      <!-- 当前任务与计时器 -->
      <div class="timer-section">
        <h2 class="task-title">{{ currentTask?.title || 'No Task' }}</h2>

        <div class="timer-display">
          <div class="progress-ring">
            <svg width="160" height="160" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="transparent"
                stroke="#e0e0e0"
                stroke-width="10"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="transparent"
                :stroke="timerColor"
                stroke-width="10"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="dashOffset"
                class="progress-ring__circle"
                :style="{ transition: 'stroke-dashoffset 1s linear' }"
              />
            </svg>
            <span class="time">{{ formatTime(timeLeft) }}</span>
          </div>
        </div>

        <div class="timer-controls">
          <button @click="startTimer" v-if="!isRunning && timeLeft > 0" class="btn-primary">Start</button>
          <button @click="pauseTimer" v-if="isRunning" class="btn-warning">Pause</button>
          <button @click="resetTimer" v-if="!isRunning && timeLeft === 0" class="btn-secondary">Reset</button>
          <button @click="skipTimer" v-if="isRunning" class="btn-danger">Skip</button>
        </div>
      </div>

      <!-- 任务管理 -->
      <div class="task-section">
        <h3>Tasks</h3>
        <div class="task-list">
          <div
            v-for="task in tasks"
            :key="task.id"
            :class="['task-item', { active: currentTask?.id === task.id }]"
            @click="selectTask(task)"
          >
            <span>{{ task.title }}</span>
            <span class="task-time">{{ formatTime(task.totalTime) }}</span>
          </div>
        </div>

        <div class="add-task">
          <input
            v-model="newTaskTitle"
            placeholder="Add new task..."
            @keyup.enter="addTask"
          />
          <button @click="addTask" class="btn-primary">Add</button>
        </div>
      </div>

      <!-- 统计与图表 -->
      <div class="stats-section">
        <h3>Stats</h3>
        <div class="stats-grid">
          <div class="stat-card">
            <p>Pomodoros Completed</p>
            <p class="value">{{ stats.completedPomodoros }}</p>
          </div>
          <div class="stat-card">
            <p>Time Spent</p>
            <p class="value">{{ formatTime(stats.totalTime) }}</p>
          </div>
          <div class="stat-card">
            <p>Today's Focus</p>
            <p class="value">{{ formatTime(stats.todayTime) }}</p>
          </div>
        </div>

        <!-- 模拟图表 -->
        <div class="chart">
          <h4>Daily Productivity (Last 7 Days)</h4>
          <div class="bar-chart">
            <div
              v-for="(time, day) in stats.dailyChart"
              :key="day"
              :style="{ height: `${time / 100}px` }"
              class="bar"
              :title="`${day}: ${formatTime(time)}`"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 导出/导入 -->
    <div class="export-import">
      <button @click="exportData" class="btn-secondary">Export Data</button>
      <input type="file" @change="importData" accept=".json" style="display: none" ref="importInput" />
      <button @click="$refs.importInput.click()" class="btn-secondary">Import Data</button>
    </div>

    <!-- 通知提醒（模拟） -->
    <Notification
      v-if="notification.show"
      :message="notification.message"
      :type="notification.type"
      @close="notification.show = false"
    />
  </div>
</template>

<script setup>
// CSWID-2025-00SV3X

import { ref, onMounted, computed, watch } from 'vue'
import { useIndexedDB } from 'vue-indexeddb'
import Notification from './components/Notification.vue'

// -----------------------------
// 数据状态管理
// -----------------------------
const tasks = ref([])
const currentTask = ref(null)
const newTaskTitle = ref('')
const stats = ref({
  completedPomodoros: 0,
  totalTime: 0,
  todayTime: 0,
  dailyChart: { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 }
})

// -----------------------------
// 计时器状态
// -----------------------------
const isRunning = ref(false)
const timeLeft = ref(25 * 60) // 默认 25 分钟
const timerInterval = ref(null)
const currentTimerType = ref('work') // 'work' | 'break'
const workDuration = ref(25 * 60) // 25分钟
const breakDuration = ref(5 * 60) // 5分钟

// -----------------------------
// 主题管理
// -----------------------------
const currentTheme = ref('minimal')

const setTheme = (theme) => {
  currentTheme.value = theme
}

// -----------------------------
// IndexedDB 持久化
// -----------------------------
const { db } = useIndexedDB('PomodoroDB', {
  tasks: { keyPath: 'id', autoIncrement: true },
  stats: { keyPath: 'id' }
})

onMounted(async () => {
  // 加载数据
  const storedTasks = await db.get('tasks')
  if (storedTasks) tasks.value = storedTasks

  const storedStats = await db.get('stats')
  if (storedStats) stats.value = storedStats

  // 恢复上次任务
  const lastTask = await db.get('lastTask')
  if (lastTask) {
    currentTask.value = tasks.value.find(t => t.id === lastTask.id)
  }
})

// -----------------------------
// 计时器逻辑
// -----------------------------
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const startTimer = () => {
  if (isRunning.value) return
  isRunning.value = true
  timerInterval.value = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timerInterval.value)
      isRunning.value = false
      notify('Timer finished!', 'success')
      if (currentTimerType.value === 'work') {
        stats.value.completedPomodoros++
        stats.value.totalTime += workDuration.value
        const day = new Date().toLocaleDateString('en-US', { weekday: 'short' })
        stats.value.dailyChart[day] += workDuration.value
        saveStats()
      }
      // 切换到休息或工作
      currentTimerType.value = currentTimerType.value === 'work' ? 'break' : 'work'
      timeLeft.value = currentTimerType.value === 'work' ? workDuration.value : breakDuration.value
    }
  }, 1000)
}

const pauseTimer = () => {
  clearInterval(timerInterval.value)
  isRunning.value = false
}

const resetTimer = () => {
  clearInterval(timerInterval.value)
  isRunning.value = false
  timeLeft.value = currentTimerType.value === 'work' ? workDuration.value : breakDuration.value
}

const skipTimer = () => {
  clearInterval(timerInterval.value)
  isRunning.value = false
  timeLeft.value = currentTimerType.value === 'work' ? breakDuration.value : workDuration.value
  currentTimerType.value = currentTimerType.value === 'work' ? 'break' : 'work'
}

// -----------------------------
// 任务管理
// -----------------------------
const addTask = () => {
  if (!newTaskTitle.value.trim()) return
  const task = {
    id: Date.now(),
    title: newTaskTitle.value,
    totalTime: 0,
    createdAt: new Date().toISOString()
  }
  tasks.value.push(task)
  currentTask.value = task
  newTaskTitle.value = ''
  saveTasks()
}

const selectTask = (task) => {
  currentTask.value = task
  saveLastTask()
}

// -----------------------------
// 数据持久化
// -----------------------------
const saveTasks = async () => {
  await db.put('tasks', tasks.value)
}

const saveStats = async () => {
  await db.put('stats', stats.value)
}

const saveLastTask = async () => {
  if (currentTask.value) {
    await db.put('lastTask', currentTask.value)
  }
}

// -----------------------------
// 导出/导入
// -----------------------------
const exportData = () => {
  const data = {
    tasks: tasks.value,
    stats: stats.value,
    version: '1.0'
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `pomodoro-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

const importData = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (event) => {
    try {
      const imported = JSON.parse(event.target.result)
      tasks.value = imported.tasks || []
      stats.value = imported.stats || stats.value
      saveTasks()
      saveStats()
      notify('Data imported successfully!', 'success')
    } catch (err) {
      notify('Failed to import data.', 'error')
    }
  }
  reader.readAsText(file)
}

// -----------------------------
// 通知系统（模拟）
// -----------------------------
const notification = ref({
  show: false,
  message: '',
  type: 'info'
})

const notify = (msg, type = 'info') => {
  notification.value = { show: true, message: msg, type }
  setTimeout(() => {
    notification.value.show = false
  }, 3000)
}

// -----------------------------
// 进度环计算
// -----------------------------
const circumference = 2 * Math.PI * 70
const dashOffset = computed(() => {
  return circumference - (timeLeft.value / (currentTimerType.value === 'work' ? workDuration.value : breakDuration.value)) * circumference
})

const timerColor = computed(() => {
  return currentTimerType.value === 'work' ? '#4CAF50' : '#2196F3'
})
</script>

<style scoped>
.app {
  font-family: 'Segoe UI', sans-serif;
  min-height: 100vh;
  background: #f5f5f5;
  padding: 20px;
  transition: background 0.3s ease;
}

.theme-minimal {
  background: #ffffff;
  color: #333;
}

.theme-colorful {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.theme-focus {
  background: #1a1a1a;
  color: #fff;
}

.container {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.timer-section {
  background: white;
  border-radius: 16px;
  padding: 30px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  text-align: center;
  transition: transform 0.3s ease;
}

.timer-section:hover {
  transform: translateY(-4px);
}

.task-title {
  font-size: 1.4rem;
  margin-bottom: 20px;
  color: #333;
}

.progress-ring {
  position: relative;
  display: inline-block;
  margin-bottom: 20px;
}

.progress-ring__circle {
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
}

.time {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 2.5rem;
  font-weight: bold;
  color: #333;
}

.timer-controls button {
  margin: 0 5px;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: #4CAF50;
  color: white;
}

.btn-warning {
  background: #ff9800;
  color: white;
}

.btn-danger {
  background: #f44336;
  color: white;
}

.btn-secondary {
  background: #9e9e9e;
  color: white;
}

.task-section {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.task-list .task-item {
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  background: #f8f9fa;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background 0.2s ease;
}

.task-item:hover {
  background: #e9ecef;
}

.task-item.active {
  background: #4CAF50;
  color: white;
}

.add-task {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.add-task input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 1rem;
}

.stats-section {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-bottom: 20px;
}

.stat-card {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  text-align: center;
}

.stat-card p {
  margin: 0;
  font-size: 0.9rem;
  color: #666;
}

.stat-card .value {
  font-size: 1.4rem;
  font-weight: bold;
  color: #333;
}

.chart {
  margin-top: 20px;
}

.bar-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 100px;
  gap: 8px;
}

.bar {
  width: 20px;
  background: #4CAF50;
  border-radius: 4px 4px 0 0;
  transition: height 0.5s ease;
}

.export-import {
  text-align: center;
  margin-top: 30px;
}

.theme-controls {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-bottom: 20px;
}

.theme-controls button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.theme-controls button.active {
  background: #4CAF50;
  color: white;
  border-color: #4CAF50;
}

/* 动画效果 */
.progress-ring__circle {
  transition: stroke-dashoffset 0.5s ease;
}

/* 响应式 */
@media (max-width: 900px) {
  .container {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .timer-section {
    padding: 20px;
  }
}
</style>
