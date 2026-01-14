<template>
  <div class="ticket-system">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <button @click="showCreateModal = true" class="btn btn-primary">
        创建工单
      </button>
      <div class="search-filter">
        <input v-model="searchQuery" placeholder="搜索工单..." class="form-control" />
        <select v-model="filterPriority" class="form-control">
          <option value="">所有优先级</option>
          <option v-for="priority in priorities" :key="priority.value" :value="priority.value">
            {{ priority.label }}
          </option>
        </select>
        <select v-model="filterStatus" class="form-control">
          <option value="">所有状态</option>
          <option v-for="status in statuses" :key="status.value" :value="status.value">
            {{ status.label }}
          </option>
        </select>
      </div>
    </div>

    <!-- 工单创建模态框 -->
    <div v-if="showCreateModal" class="modal">
      <div class="modal-content">
        <h3>创建新工单</h3>
        <form @submit.prevent="createTicket">
          <input v-model="newTicket.title" placeholder="标题" class="form-control" required />
          <textarea v-model="newTicket.description" placeholder="描述" class="form-control" required></textarea>
          <select v-model="newTicket.priority" class="form-control">
            <option v-for="priority in priorities" :key="priority.value" :value="priority.value">
              {{ priority.label }}
            </option>
          </select>
          <div class="modal-actions">
            <button type="button" @click="showCreateModal = false" class="btn btn-secondary">取消</button>
            <button type="submit" class="btn btn-primary">创建</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 工单卡片区域 -->
    <div class="ticket-columns">
      <div 
        v-for="status in statuses" 
        :key="status.value"
        class="column"
        @dragover.prevent="handleDragOver"
        @drop="handleDrop(status.value)"
      >
        <h4>{{ status.label }} ({{ getTicketsByStatus(status.value).length }})</h4>
        <div class="tickets">
          <div 
            v-for="ticket in getTicketsByStatus(status.value)" 
            :key="ticket.id"
            class="ticket-card"
            draggable="true"
            @dragstart="handleDragStart(ticket)"
          >
            <div class="ticket-header">
              <span class="priority-badge" :class="getPriorityClass(ticket.priority)">
                {{ getPriorityLabel(ticket.priority) }}
              </span>
              <span class="status-badge" :class="getStatusClass(ticket.status)">
                {{ getStatusLabel(ticket.status) }}
              </span>
            </div>
            <h5>{{ ticket.title }}</h5>
            <p>{{ ticket.description }}</p>
            <div class="ticket-footer">
              <small>{{ formatDate(ticket.created) }}</small>
              <div class="quick-replies">
                <select v-model="selectedReply" @change="quickReply(ticket.id)">
                  <option value="">快速回复</option>
                  <option v-for="reply in cannedResponses" :key="reply.id" :value="reply.content">
                    {{ reply.title }}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 分析面板 -->
    <div class="analytics">
      <h3>工单分析</h3>
      <div class="stats">
        <div class="stat-card">
          <h4>每日工单数</h4>
          <div class="chart-placeholder">图表显示</div>
        </div>
        <div class="stat-card">
          <h4>解决时间</h4>
          <div class="chart-placeholder">图表显示</div>
        </div>
      </div>
    </div>

    <!-- 导出导入 -->
    <div class="export-import">
      <button @click="exportTickets" class="btn btn-success">
        导出为JSON
      </button>
      <button @click="importTickets" class="btn btn-info">
        导入JSON
      </button>
      <input ref="fileInput" type="file" accept=".json" @change="handleFileSelect" style="display:none" />
    </div>
  </div>
</template>

<script>
export default {
  name: 'TicketSystem',
  data() {
    return {
      showCreateModal: false,
      searchQuery: '',
      filterPriority: '',
      filterStatus: '',
      selectedReply: '',
      newTicket: {
        title: '',
        description: '',
        priority: 3,
        status: 1,
        created: new Date()
      },
      tickets: [],
      cannedResponses: [
        { id: 1, title: '问题已解决', content: '问题已经解决，如有其他问题请随时联系我们。' },
        { id: 2, title: '正在处理中', content: '我们正在处理您的问题，请耐心等待。' },
        { id: 3, title: '需要更多信息', content: '我们需要更多关于您问题的信息才能继续处理。' }
      ],
      priorities: [
        { value: 1, label: '1. Critical' },
        { value: 2, label: '2. High' },
        { value: 3, label: '3. Normal' },
        { value: 4, label: '4. Low' },
        { value: 5, label: '5. Very Low' }
      ],
      statuses: [
        { value: 1, label: 'Open' },
        { value: 2, label: 'Reopened' },
        { value: 3, label: 'Resolved' },
        { value: 4, label: 'Closed' },
        { value: 5, label: 'Duplicate' }
      ],
      draggedTicket: null
    }
  },
  mounted() {
    this.loadTickets()
    this.setupIndexedDB()
  },
  methods: {
    async setupIndexedDB() {
      // 初始化IndexedDB存储
      if ('indexedDB' in window) {
        const request = indexedDB.open('TicketDB', 1)
        request.onerror = () => console.error('IndexedDB打开失败')
        request.onsuccess = () => {
          this.db = request.result
          this.loadTickets()
        }
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          if (!db.objectStoreNames.contains('tickets')) {
            const store = db.createObjectStore('tickets', { keyPath: 'id' })
            store.createIndex('status', 'status', { unique: false })
            store.createIndex('priority', 'priority', { unique: false })
            store.createIndex('created', 'created', { unique: false })
          }
        }
      }
    },
    
    async loadTickets() {
      if (this.db) {
        const transaction = this.db.transaction(['tickets'], 'readonly')
        const store = transaction.objectStore('tickets')
        const request = store.getAll()
        request.onsuccess = () => {
          this.tickets = request.result || []
        }
      } else {
        // 如果没有IndexedDB，使用localStorage作为后备
        const savedTickets = localStorage.getItem('tickets')
        this.tickets = savedTickets ? JSON.parse(savedTickets) : []
      }
    },
    
    async saveTickets() {
      if (this.db) {
        const transaction = this.db.transaction(['tickets'], 'readwrite')
        const store = transaction.objectStore('tickets')
        // 清空现有数据并插入所有工单
        store.clear()
        this.tickets.forEach(ticket => store.add(ticket))
      } else {
        localStorage.setItem('tickets', JSON.stringify(this.tickets))
      }
    },
    
    createTicket() {
      if (this.newTicket.title.trim()) {
        const ticket = {
          ...this.newTicket,
          id: Date.now(),
          created: new Date()
        }
        this.tickets.push(ticket)
        this.saveTickets()
        this.newTicket = {
          title: '',
          description: '',
          priority: 3,
          status: 1,
          created: new Date()
        }
        this.showCreateModal = false
      }
    },
    
    getTicketsByStatus(status) {
      let filtered = this.tickets.filter(ticket => ticket.status === status)
      if (this.searchQuery) {
        filtered = filtered.filter(ticket => 
          ticket.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          ticket.description.toLowerCase().includes(this.searchQuery.toLowerCase())
        )
      }
      if (this.filterPriority) {
        filtered = filtered.filter(ticket => ticket.priority == this.filterPriority)
      }
      return filtered
    },
    
    handleDragStart(ticket) {
      this.draggedTicket = ticket
    },
    
    handleDragOver(event) {
      event.preventDefault()
    },
    
    handleDrop(status) {
      if (this.draggedTicket) {
        this.draggedTicket.status = status
        this.draggedTicket.modified = new Date()
        this.saveTickets()
        this.draggedTicket = null
      }
    },
    
    getPriorityClass(priority) {
      switch (priority) {
        case 1: return 'priority-critical'
        case 2: return 'priority-high'
        case 3: return 'priority-normal'
        case 4: return 'priority-low'
        case 5: return 'priority-very-low'
        default: return 'priority-normal'
      }
    },
    
    getStatusClass(status) {
      switch (status) {
        case 1: return 'status-open'
        case 2: return 'status-reopened'
        case 3: return 'status-resolved'
        case 4: return 'status-closed'
        case 5: return 'status-duplicate'
        default: return 'status-open'
      }
    },
    
    getPriorityLabel(priority) {
      const priorityObj = this.priorities.find(p => p.value === priority)
      return priorityObj ? priorityObj.label : 'Normal'
    },
    
    getStatusLabel(status) {
      const statusObj = this.statuses.find(s => s.value === status)
      return statusObj ? statusObj.label : 'Open'
    },
    
    formatDate(date) {
      return new Date(date).toLocaleDateString()
    },
    
    quickReply(ticketId) {
      if (this.selectedReply) {
        // 这里可以实现快速回复逻辑
        console.log(`回复工单 ${ticketId}: ${this.selectedReply}`)
        this.selectedReply = ''
      }
    },
    
    exportTickets() {
      const dataStr = JSON.stringify(this.tickets, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      const exportFileDefaultName = 'tickets-export.json'
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    },
    
    importTickets() {
      this.$refs.fileInput.click()
    },
    
    handleFileSelect(event) {
      const file = event.target.files[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const importedTickets = JSON.parse(e.target.result)
            this.tickets = importedTickets
            this.saveTickets()
          } catch (error) {
            console.error('导入文件错误:', error)
          }
        }
        reader.readAsText(file)
      }
    }
  }
}
</script>

<style scoped>
.ticket-system {
  padding: 20px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
}

.search-filter {
  display: flex;
  gap: 10px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-success {
  background-color: #28a745;
  color: white;
}

.btn-info {
  background-color: #17a2b8;
  color: white;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  width: 500px;
  max-width: 90%;
}

.form-control {
  margin-bottom: 15px;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.ticket-columns {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
}

.column {
  flex: 1;
  background: #f1f3f5;
  border-radius: 8px;
  padding: 15px;
  min-height: 500px;
}

.tickets {
  min-height: 400px;
}

.ticket-card {
  background: white;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 15px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  cursor: move;
  transition: all 0.3s ease;
}

.ticket-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.15);
}

.ticket-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.priority-badge, .status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.priority-critical { background-color: #dc3545; color: white; }
.priority-high { background-color: #fd7e14; color: white; }
.priority-normal { background-color: #ffc107; color: black; }
.priority-low { background-color: #28a745; color: white; }
.priority-very-low { background-color: #17a2b8; color: white; }

.status-open { background-color: #007bff; color: white; }
.status-reopened { background-color: #6c757d; color: white; }
.status-resolved { background-color: #28a745; color: white; }
.status-closed { background-color: #6c757d; color: white; }
.status-duplicate { background-color: #dc3545; color: white; }

.ticket-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}

.quick-replies select {
  padding: 4px;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.analytics {
  margin-bottom: 30px;
}

.stats {
  display: flex;
  gap: 20px;
}

.stat-card {
  flex: 1;
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
}

.export-import {
  text-align: center;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
}

.chart-placeholder {
  height: 200px;
  background: #e9ecef;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6c757d;
}
</style>
