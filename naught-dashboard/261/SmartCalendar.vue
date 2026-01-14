<template>
  <div class="calendar-app">
    <!-- 顶部导航 -->
    <div class="calendar-header">
      <button @click="prevPeriod" class="nav-btn"><</button>
      <h2>{{ currentPeriodTitle }}</h2>
      <button @click="nextPeriod" class="nav-btn">></button>
      <div class="view-toggle">
        <button :class="{ active: viewMode === 'month' }" @click="setView('month')">月</button>
        <button :class="{ active: viewMode === 'week' }" @click="setView('week')">周</button>
        <button :class="{ active: viewMode === 'day' }" @click="setView('day')">日</button>
      </div>
      <input v-model="searchQuery" placeholder="搜索事件..." class="search-input" />
    </div>

    <!-- 左侧边栏 -->
    <div class="sidebar">
      <h3>即将发生的事件</h3>
      <div class="upcoming-events">
        <div v-for="event in upcomingEvents" :key="event.id" class="event-item">
          <div class="event-title">{{ event.title }}</div>
          <div class="event-time">{{ formatEventTime(event) }}</div>
        </div>
      </div>
    </div>

    <!-- 主要日历区域 -->
    <div class="calendar-main">
      <div class="calendar-container">
        <!-- 月视图 -->
        <div v-if="viewMode === 'month'" class="month-view">
          <div class="calendar-grid">
            <div class="weekdays">
              <div v-for="day in ['日', '一', '二', '三', '四', '五', '六']" :key="day" class="weekday">
                {{ day }}
              </div>
            </div>
            <div class="days-grid">
              <div
                v-for="day in monthDays"
                :key="day.date"
                class="day"
                :class="{ 'current-month': day.isCurrentMonth, 'today': day.isToday }"
                @click="selectDate(day.date)"
                @dragover.prevent
                @drop="onDrop($event, day.date)"
              >
                <div class="day-number">{{ day.day }}</div>
                <div class="events">
                  <div
                    v-for="event in day.events"
                    :key="event.id"
                    class="event"
                    draggable="true"
                    @dragstart="onDragStart($event, event)"
                    :style="{ backgroundColor: event.color }"
                  >
                    <div class="event-title">{{ event.title }}</div>
                    <div class="event-time">{{ formatEventTime(event, true) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 周视图 -->
        <div v-else-if="viewMode === 'week'" class="week-view">
          <div class="week-grid">
            <div class="time-header">时间</div>
            <div class="day-header" v-for="day in weekDays" :key="day.date">
              <div class="day-name">{{ day.name }}</div>
              <div class="day-date">{{ day.date }}</div>
            </div>
            <div class="time-slots">
              <div class="time-slot" v-for="hour in 24" :key="hour">
                {{ hour.toString().padStart(2, '0') }}:00
              </div>
            </div>
            <div class="event-slots">
              <div class="event-slot" v-for="day in weekDays" :key="day.date">
                <div
                  v-for="event in day.events"
                  :key="event.id"
                  class="event"
                  draggable="true"
                  @dragstart="onDragStart($event, event)"
                  :style="{ 
                    top: `${event.startTime * 60}px`, 
                    height: `${event.duration * 60}px`,
                    backgroundColor: event.color
                  }"
                >
                  <div class="event-title">{{ event.title }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 日视图 -->
        <div v-else class="day-view">
          <div class="day-header">
            <div class="date">{{ selectedDate }}</div>
            <div class="time-range">00:00 - 23:59</div>
          </div>
          <div class="day-grid">
            <div class="time-header">时间</div>
            <div class="time-slots">
              <div class="time-slot" v-for="hour in 24" :key="hour">
                {{ hour.toString().padStart(2, '0') }}:00
              </div>
            </div>
            <div class="event-slots">
              <div
                v-for="event in dayEvents"
                :key="event.id"
                class="event"
                draggable="true"
                @dragstart="onDragStart($event, event)"
                :style="{ 
                  top: `${event.startTime * 60}px`, 
                  height: `${event.duration * 60}px`,
                  backgroundColor: event.color
                }"
              >
                <div class="event-title">{{ event.title }}</div>
                <div class="event-time">{{ formatEventTime(event, true) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 事件编辑框 -->
      <div v-if="showEventModal" class="modal-overlay">
        <div class="event-modal">
          <h3>{{ editingEvent.id ? '编辑事件' : '添加事件' }}</h3>
          <input v-model="editingEvent.title" placeholder="标题" />
          <input v-model="editingEvent.description" placeholder="描述" />
          <input v-model="editingEvent.startTime" type="time" />
          <input v-model="editingEvent.endTime" type="time" />
          <input v-model="editingEvent.tags" placeholder="标签(逗号分隔)" />
          <div class="color-picker">
            <span>颜色:</span>
            <input type="color" v-model="editingEvent.color" />
          </div>
          <div class="modal-actions">
            <button @click="saveEvent">保存</button>
            <button @click="closeModal">取消</button>
            <button v-if="editingEvent.id" @click="deleteEvent">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, watch } from 'vue'

export default {
  name: 'SmartCalendar',
  setup() {
    // 状态管理
    const viewMode = ref('month')
    const currentDate = ref(new Date())
    const selectedDate = ref(new Date().toISOString().split('T')[0])
    const events = ref([])
    const showEventModal = ref(false)
    const editingEvent = ref({})
    const searchQuery = ref('')
    const draggedEvent = ref(null)

    // 计算属性
    const currentPeriodTitle = computed(() => {
      const date = new Date(currentDate.value)
      if (viewMode.value === 'month') {
        return `${date.getFullYear()}年${date.getMonth() + 1}月`
      } else if (viewMode.value === 'week') {
        const start = new Date(date)
        start.setDate(start.getDate() - start.getDay())
        const end = new Date(start)
        end.setDate(end.getDate() + 6)
        return `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()} 至 ${end.getFullYear()}-${end.getMonth() + 1}-${end.getDate()}`
      } else {
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
      }
    })

    const monthDays = computed(() => {
      const today = new Date()
      const year = currentDate.value.getFullYear()
      const month = currentDate.value.getMonth()
      
      const firstDay = new Date(year, month, 1)
      const lastDay = new Date(year, month + 1, 0)
      const daysInMonth = lastDay.getDate()
      
      const startDay = firstDay.getDay()
      const days = []
      
      // 添加上个月的日期
      const prevMonthLastDay = new Date(year, month, 0).getDate()
      for (let i = startDay - 1; i >= 0; i--) {
        const date = new Date(year, month - 1, prevMonthLastDay - i)
        days.push({
          date: date.toISOString().split('T')[0],
          day: prevMonthLastDay - i,
          isCurrentMonth: false,
          isToday: date.toDateString() === today.toDateString(),
          events: getEventsForDate(date.toISOString().split('T')[0])
        })
      }
      
      // 添加本月的日期
      for (let i = 1; i <= daysInMonth; i++) {
        const date = new Date(year, month, i)
        days.push({
          date: date.toISOString().split('T')[0],
          day: i,
          isCurrentMonth: true,
          isToday: date.toDateString() === today.toDateString(),
          events: getEventsForDate(date.toISOString().split('T')[0])
        })
      }
      
      // 添加下个月的日期
      const totalCells = 42 // 6行7列
      const remainingCells = totalCells - days.length
      for (let i = 1; i <= remainingCells; i++) {
        const date = new Date(year, month + 1, i)
        days.push({
          date: date.toISOString().split('T')[0],
          day: i,
          isCurrentMonth: false,
          isToday: date.toDateString() === today.toDateString(),
          events: getEventsForDate(date.toISOString().split('T')[0])
        })
      }
      
      return days
    })

    const weekDays = computed(() => {
      const start = new Date(currentDate.value)
      start.setDate(start.getDate() - start.getDay())
      const days = []
      for (let i = 0; i < 7; i++) {
        const date = new Date(start)
        date.setDate(start.getDate() + i)
        const dateString = date.toISOString().split('T')[0]
        days.push({
          date: dateString,
          name: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
          events: getEventsForDate(dateString)
        })
      }
      return days
    })

    const dayEvents = computed(() => {
      return getEventsForDate(selectedDate.value)
    })

    const upcomingEvents = computed(() => {
      const now = new Date()
      const nextWeek = new Date(now)
      nextWeek.setDate(now.getDate() + 7)
      return events.value
        .filter(event => {
          const eventDate = new Date(event.start)
          return eventDate >= now && eventDate <= nextWeek
        })
        .sort((a, b) => new Date(a.start) - new Date(b.start))
        .slice(0, 5)
    })

    // 方法
    function prevPeriod() {
      const date = new Date(currentDate.value)
      if (viewMode.value === 'month') {
        date.setMonth(date.getMonth() - 1)
      } else if (viewMode.value === 'week') {
        date.setDate(date.getDate() - 7)
      } else {
        date.setDate(date.getDate() - 1)
      }
      currentDate.value = date
    }

    function nextPeriod() {
      const date = new Date(currentDate.value)
      if (viewMode.value === 'month') {
        date.setMonth(date.getMonth() + 1)
      } else if (viewMode.value === 'week') {
        date.setDate(date.getDate() + 7)
      } else {
        date.setDate(date.getDate() + 1)
      }
      currentDate.value = date
    }

    function setView(mode) {
      viewMode.value = mode
    }

    function selectDate(date) {
      selectedDate.value = date
      if (viewMode.value !== 'day') {
        viewMode.value = 'day'
      }
    }

    function getEventsForDate(date) {
      return events.value.filter(event => {
        if (viewMode.value === 'day') {
          const eventDate = new Date(event.start)
          return eventDate.toDateString() === new Date(date).toDateString()
        } else {
          const eventDate = new Date(event.start)
          return eventDate.toISOString().split('T')[0] === date
        }
      }).filter(event => {
        if (!searchQuery.value) return true
        return event.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
               event.tags.some(tag => tag.toLowerCase().includes(searchQuery.value.toLowerCase()))
      })
    }

    function onDragStart(event, eventItem) {
      draggedEvent.value = eventItem
      event.dataTransfer.effectAllowed = 'move'
    }

    function onDrop(event, targetDate) {
      if (draggedEvent.value) {
        const eventIndex = events.value.findIndex(e => e.id === draggedEvent.value.id)
        if (eventIndex !== -1) {
          const event = events.value[eventIndex]
          const date = new Date(targetDate)
          const start = new Date(event.start)
          const end = new Date(event.end)
          
          // 调整事件时间
          const diff = date.getDate() - start.getDate()
          start.setDate(start.getDate() + diff)
          end.setDate(end.getDate() + diff)
          
          // 更新事件数据
          event.start = start.toISOString()
          event.end = end.toISOString()
          
          // 保存到 IndexedDB
          saveToIndexedDB()
        }
        draggedEvent.value = null
      }
    }

    function openEventModal(event = null) {
      if (event) {
        editingEvent.value = JSON.parse(JSON.stringify(event))
      } else {
        editingEvent.value = {
          title: '',
          description: '',
          startTime: '09:00',
          endTime: '10:00',
          tags: '',
          color: '#4CAF50'
        }
      }
      showEventModal.value = true
    }

    function closeModal() {
      showEventModal.value = false
      editingEvent.value = {}
    }

    function saveEvent() {
      if (!editingEvent.value.title.trim()) return
      
      const tags = editingEvent.value.tags.split(',').map(tag => tag.trim()).filter(tag => tag)
      
      if (editingEvent.value.id) {
        const index = events.value.findIndex(e => e.id === editingEvent.value.id)
        if (index !== -1) {
          events.value[index] = {
            ...editingEvent.value,
            tags,
            start: `${selectedDate.value}T${editingEvent.value.startTime}`,
            end: `${selectedDate.value}T${editingEvent.value.endTime}`
          }
        }
      } else {
        const newEvent = {
          id: Date.now(),
          ...editingEvent.value,
          tags,
          start: `${selectedDate.value}T${editingEvent.value.startTime}`,
          end: `${selectedDate.value}T${editingEvent.value.endTime}`
        }
        events.value.push(newEvent)
      }
      
      saveToIndexedDB()
      closeModal()
    }

    function deleteEvent() {
      if (editingEvent.value.id) {
        events.value = events.value.filter(e => e.id !== editingEvent.value.id)
        saveToIndexedDB()
        closeModal()
      }
    }

    function formatEventTime(event, short = false) {
      const start = new Date(event.start)
      const end = new Date(event.end)
      
      if (short) {
        return `${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')}-${end.getHours().toString().padStart(2, '0')}:${end.getMinutes().toString().padStart(2, '0')}`
      }
      
      return `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()} ${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')}-${end.getHours().toString().padStart(2, '0')}:${end.getMinutes().toString().padStart(2, '0')}`
    }

    // IndexedDB 相关方法
    async function saveToIndexedDB() {
      try {
        const request = indexedDB.open('CalendarDB', 1)
        
        request.onerror = () => {
          console.error('IndexedDB 错误')
        }
        
        request.onsuccess = () => {
          const db = request.result
          const transaction = db.transaction(['events'], 'readwrite')
          const store = transaction.objectStore('events')
          
          // 清空并重新添加所有事件
          store.clear()
          events.value.forEach(event => {
            store.add(event)
          })
        }
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          if (!db.objectStoreNames.contains('events')) {
            const store = db.createObjectStore('events', { keyPath: 'id' })
            store.createIndex('start', 'start', { unique: false })
            store.createIndex('tags', 'tags', { unique: false })
          }
        }
      } catch (error) {
        console.error('保存到 IndexedDB 失败:', error)
      }
    }

    async function loadFromIndexedDB() {
      try {
        const request = indexedDB.open('CalendarDB', 1)
        
        request.onerror = () => {
          console.error('IndexedDB 错误')
        }
        
        request.onsuccess = () => {
          const db = request.result
          const transaction = db.transaction(['events'], 'readonly')
          const store = transaction.objectStore('events')
          
          const getAllRequest = store.getAll()
          getAllRequest.onsuccess = () => {
            events.value = getAllRequest.result
          }
        }
      } catch (error) {
        console.error('从 IndexedDB 加载失败:', error)
      }
    }

    // 初始化
    onMounted(() => {
      loadFromIndexedDB()
    })

    // 监听事件变化
    watch(events, () => {
      saveToIndexedDB()
    }, { deep: true })

    return {
      viewMode,
      selectedDate,
      currentPeriodTitle,
      monthDays,
      weekDays,
      dayEvents,
      upcomingEvents,
      searchQuery,
      showEventModal,
      editingEvent,
      prevPeriod,
      nextPeriod,
      setView,
      selectDate,
      openEventModal,
      closeModal,
      saveEvent,
      deleteEvent,
      onDragStart,
      onDrop,
      formatEventTime
    }
  }
}
</script>

<style scoped>
.calendar-app {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.calendar-header {
  display: flex;
  align-items: center;
  padding: 10px;
  background-color: #f5f5f5;
  border-bottom: 1px solid #ddd;
}

.nav-btn {
  background: none;
  border: 1px solid #ddd;
  padding: 5px 10px;
  margin: 0 5px;
  cursor: pointer;
}

.view-toggle {
  margin: 0 10px;
}

.view-toggle button {
  background: #e0e0e0;
  border: 1px solid #ddd;
  padding: 5px 10px;
  margin: 0 2px;
  cursor: pointer;
}

.view-toggle button.active {
  background: #4CAF50;
  color: white;
}

.search-input {
  margin-left: auto;
  padding: 5px 10px;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.sidebar {
  width: 250px;
  background-color: #f9f9f9;
  padding: 10px;
  border-right: 1px solid #ddd;
  overflow-y: auto;
}

.upcoming-events {
  margin-top: 10px;
}

.event-item {
  background-color: #fff;
  border: 1px solid #ddd;
  padding: 5px;
  margin-bottom: 5px;
  border-radius: 3px;
}

.event-title {
  font-weight: bold;
  font-size: 14px;
}

.event-time {
  font-size: 12px;
  color: #666;
}

.calendar-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.calendar-container {
  flex: 1;
  overflow: auto;
  padding: 10px;
}

.month-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  background-color: #ddd;
  border: 1px solid #ddd;
  border-radius: 5px;
  overflow: hidden;
}

.weekdays {
  display: contents;
}

.weekday {
  background-color: #f0f0f0;
  padding: 10px;
  text-align: center;
  font-weight: bold;
}

.days-grid {
  display: contents;
}

.day {
  min-height: 100px;
  background-color: white;
  padding: 5px;
  position: relative;
  cursor: pointer;
  border: 1px solid #eee;
}

.day:hover {
  background-color: #f9f9f9;
}

.current-month {
  background-color: white;
}

.today {
  background-color: #e3f2fd;
}

.day-number {
  font-weight: bold;
  margin-bottom: 5px;
}

.events {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.event {
  background-color: #4CAF50;
  color: white;
  padding: 2px 5px;
  font-size: 12px;
  border-radius: 3px;
  cursor: move;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.event-title {
  font-weight: bold;
}

.event-time {
  font-size: 10px;
}

.week-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.week-grid {
  display: grid;
  grid-template-columns: 100px repeat(7, 1fr);
  gap: 1px;
  background-color: #ddd;
  border: 1px solid #ddd;
  border-radius: 5px;
  overflow: hidden;
  height: 100%;
}

.time-header {
  background-color: #f0f0f0;
  padding: 10px;
  text-align: center;
  font-weight: bold;
}

.day-header {
  background-color: #f0f0f0;
  text-align: center;
  padding: 5px;
  font-weight: bold;
  border-bottom: 1px solid #ddd;
}

.day-name {
  font-size: 12px;
}

.day-date {
  font-size: 14px;
}

.time-slots {
  background-color: #f9f9f9;
}

.time-slot {
  height: 60px;
  padding: 5px;
  border-bottom: 1px solid #ddd;
  font-size: 12px;
}

.event-slots {
  display: contents;
}

.event-slot {
  background-color: white;
  position: relative;
  min-height: 100%;
}

.event {
  position: absolute;
  left: 0;
  right: 0;
  padding: 2px 5px;
  font-size: 12px;
  border-radius: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.day-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #f0f0f0;
  padding: 10px;
  font-weight: bold;
  border-bottom: 1px solid #ddd;
}

.day-grid {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 1px;
  background-color: #ddd;
  border: 1px solid #ddd;
  border-radius: 5px;
  overflow: hidden;
  flex: 1;
}

.time-header {
  background-color: #f0f0f0;
  padding: 10px;
  text-align: center;
  font-weight: bold;
}

.time-slots {
  background-color: #f9f9f9;
}

.time-slot {
  height: 60px;
  padding: 5px;
  border-bottom: 1px solid #ddd;
  font-size: 12px;
}

.event-slots {
  position: relative;
}

.event {
  position: absolute;
  left: 0;
  right: 0;
  padding: 2px 5px;
  font-size: 12px;
  border-radius: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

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

.event-modal {
  background-color: white;
  padding: 20px;
  border-radius: 5px;
  width: 400px;
  max-width: 90%;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.event-modal input {
  width: 100%;
  padding: 8px;
  margin: 5px 0;
  border: 1px solid #ddd;
  border-radius: 3px;
}

.color-picker {
  margin: 10px 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.modal-actions button {
  flex: 1;
  padding: 8px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.modal-actions button:first-child {
  background-color: #4CAF50;
  color: white;
}

.modal-actions button:last-child {
  background-color: #f44336;
  color: white;
}

.modal-actions button:nth-child(2) {
  background-color: #9e9e9e;
  color: white;
}
</style>
