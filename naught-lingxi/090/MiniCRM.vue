<template>
  <div class="crm-app" :class="{ 'dark-theme': isDarkMode }">
    <!-- 头部导航 -->
    <header class="crm-header">
      <div class="header-left">
        <h1>Mini CRM</h1>
        <nav>
          <button 
            @click="activeTab = 'customers'" 
            :class="{ active: activeTab === 'customers' }"
          >
            客户
          </button>
          <button 
            @click="activeTab = 'deals'" 
            :class="{ active: activeTab === 'deals' }"
          >
            交易
          </button>
          <button 
            @click="activeTab = 'dashboard'" 
            :class="{ active: activeTab === 'dashboard' }"
          >
            仪表板
          </button>
        </nav>
      </div>
      <div class="header-right">
        <button @click="toggleTheme" class="theme-toggle">
          {{ isDarkMode ? '☀️' : '🌙' }}
        </button>
        <button @click="showImportModal = true" class="import-btn">
          导入/导出
        </button>
      </div>
    </header>

    <!-- 主内容区域 -->
    <main class="crm-main">
      <!-- 客户管理 -->
      <section v-if="activeTab === 'customers'" class="customers-section">
        <div class="section-header">
          <h2>客户管理</h2>
          <div class="controls">
            <input 
              v-model="searchQuery" 
              placeholder="搜索客户..." 
              class="search-input"
            />
            <button @click="showCreateModal = true" class="primary-btn">
              新建客户
            </button>
          </div>
        </div>

        <!-- 客户列表 -->
        <div class="customers-list">
          <div 
            v-for="customer in filteredCustomers" 
            :key="customer.id"
            class="customer-card"
          >
            <div class="customer-info">
              <h3>{{ customer.name }}</h3>
              <p>{{ customer.company }}</p>
              <p>{{ customer.email }}</p>
              <div class="tags">
                <span 
                  v-for="tag in customer.tags" 
                  :key="tag" 
                  class="tag"
                >
                  {{ tag }}
                </span>
              </div>
            </div>
            <div class="customer-actions">
              <button @click="editCustomer(customer)" class="edit-btn">
                编辑
              </button>
              <button @click="deleteCustomer(customer.id)" class="delete-btn">
                删除
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 交易管理 -->
      <section v-if="activeTab === 'deals'" class="deals-section">
        <div class="section-header">
          <h2>交易跟踪</h2>
          <div class="controls">
            <button @click="showDealModal = true" class="primary-btn">
              新建交易
            </button>
          </div>
        </div>

        <!-- 看板视图 -->
        <div class="kanban-board">
          <div 
            v-for="stage in dealStages" 
            :key="stage" 
            class="kanban-column"
          >
            <h3>{{ stage }}</h3>
            <div class="deals-container">
              <div 
                v-for="deal in filteredDealsByStage(stage)" 
                :key="deal.id"
                class="deal-card"
                @dragstart="dragStart($event, deal)"
                @dragover.prevent
                @drop="dropDeal($event, stage)"
              >
                <h4>{{ deal.title }}</h4>
                <p>客户: {{ deal.customerName }}</p>
                <p>金额: {{ deal.amount }}元</p>
                <div class="deal-tags">
                  <span 
                    v-for="tag in deal.tags" 
                    :key="tag" 
                    class="tag"
                  >
                    {{ tag }}
                  </span>
                </div>
                <div class="deal-actions">
                  <button @click="editDeal(deal)" class="edit-btn">
                    编辑
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 仪表板 -->
      <section v-if="activeTab === 'dashboard'" class="dashboard-section">
        <h2>仪表板</h2>
        <div class="metrics-grid">
          <div class="metric-card">
            <h3>开放交易</h3>
            <p>{{ openDealsCount }}</p>
          </div>
          <div class="metric-card">
            <h3>胜率</h3>
            <p>{{ winRate }}%</p>
          </div>
          <div class="metric-card">
            <h3>总金额</h3>
            <p>{{ totalAmount }}元</p>
          </div>
          <div class="metric-card">
            <h3>活跃客户</h3>
            <p>{{ activeCustomersCount }}</p>
          </div>
        </div>

        <!-- 活动日志 -->
        <div class="activities-section">
          <h3>最近活动</h3>
          <div class="activities-list">
            <div 
              v-for="activity in recentActivities" 
              :key="activity.id"
              class="activity-item"
            >
              <span class="activity-type">{{ activity.type }}</span>
              <span class="activity-description">{{ activity.description }}</span>
              <span class="activity-time">{{ activity.time }}</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- 模态框 -->
    <CustomerModal 
      v-if="showCreateModal || showEditModal"
      :customer="editingCustomer"
      :is-editing="showEditModal"
      @close="handleModalClose"
      @save="handleCustomerSave"
    />

    <DealModal 
      v-if="showDealModal || showEditDealModal"
      :deal="editingDeal"
      :is-editing="showEditDealModal"
      @close="handleDealModalClose"
      @save="handleDealSave"
    />

    <ImportExportModal 
      v-if="showImportModal"
      @close="showImportModal = false"
      @import="handleImport"
      @export="handleExport"
    />
  </div>
</template>

<script>
import CustomerModal from './components/CustomerModal.vue'
import DealModal from './components/DealModal.vue'
import ImportExportModal from './components/ImportExportModal.vue'

export default {
  name: 'MiniCRM',
  components: {
    CustomerModal,
    DealModal,
    ImportExportModal
  },
  data() {
    return {
      isDarkMode: false,
      activeTab: 'customers',
      searchQuery: '',
      showCreateModal: false,
      showEditModal: false,
      showDealModal: false,
      showEditDealModal: false,
      showImportModal: false,
      editingCustomer: null,
      editingDeal: null,
      customers: [],
      deals: [],
      activities: [],
      dealStages: ['待定', '讨论中', '报价', '谈判', '已成交', '已放弃']
    }
  },
  computed: {
    filteredCustomers() {
      if (!this.searchQuery) return this.customers
      return this.customers.filter(customer =>
        customer.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        customer.company.toLowerCase().includes(this.searchQuery.toLowerCase())
      )
    },
    openDealsCount() {
      return this.deals.filter(deal => deal.stage !== '已成交' && deal.stage !== '已放弃').length
    },
    winRate() {
      const total = this.deals.length
      const won = this.deals.filter(deal => deal.stage === '已成交').length
      return total ? Math.round((won / total) * 100) : 0
    },
    totalAmount() {
      return this.deals
        .filter(deal => deal.stage === '已成交')
        .reduce((sum, deal) => sum + deal.amount, 0)
    },
    activeCustomersCount() {
      return this.customers.length
    },
    recentActivities() {
      return this.activities.slice(0, 5)
    }
  },
  methods: {
    toggleTheme() {
      this.isDarkMode = !this.isDarkMode
    },
    editCustomer(customer) {
      this.editingCustomer = { ...customer }
      this.showEditModal = true
    },
    deleteCustomer(id) {
      this.customers = this.customers.filter(customer => customer.id !== id)
      this.saveToIndexedDB()
    },
    handleModalClose() {
      this.showCreateModal = false
      this.showEditModal = false
      this.editingCustomer = null
    },
    handleCustomerSave(customer) {
      if (customer.id) {
        // 更新客户
        const index = this.customers.findIndex(c => c.id === customer.id)
        if (index !== -1) {
          this.customers[index] = customer
        }
      } else {
        // 新建客户
        customer.id = Date.now().toString()
        this.customers.push(customer)
      }
      this.saveToIndexedDB()
      this.handleModalClose()
    },
    showDealModal() {
      this.showDealModal = true
    },
    editDeal(deal) {
      this.editingDeal = { ...deal }
      this.showEditDealModal = true
    },
    handleDealModalClose() {
      this.showDealModal = false
      this.showEditDealModal = false
      this.editingDeal = null
    },
    handleDealSave(deal) {
      if (deal.id) {
        // 更新交易
        const index = this.deals.findIndex(d => d.id === deal.id)
        if (index !== -1) {
          this.deals[index] = deal
        }
      } else {
        // 新建交易
        deal.id = Date.now().toString()
        this.deals.push(deal)
      }
      this.saveToIndexedDB()
      this.handleDealModalClose()
    },
    filteredDealsByStage(stage) {
      return this.deals.filter(deal => deal.stage === stage)
    },
    dragStart(event, deal) {
      event.dataTransfer.setData('dealId', deal.id)
    },
    dropDeal(event, stage) {
      const dealId = event.dataTransfer.getData('dealId')
      const deal = this.deals.find(d => d.id === dealId)
      if (deal) {
        deal.stage = stage
        this.saveToIndexedDB()
      }
    },
    handleImport(data) {
      // 处理导入逻辑
      console.log('导入数据:', data)
      this.showImportModal = false
    },
    handleExport() {
      // 处理导出逻辑
      const data = {
        customers: this.customers,
        deals: this.deals,
        activities: this.activities
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'crm-export.json'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      this.showImportModal = false
    },
    saveToIndexedDB() {
      // 保存到IndexedDB的逻辑
      console.log('保存到IndexedDB')
    }
  },
  mounted() {
    // 初始化数据
    this.loadFromIndexedDB()
  }
}
</script>

<style scoped>
/* 样式设计 */
.crm-app {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  height: 100vh;
  background-color: #f5f7fa;
  color: #333;
  transition: background-color 0.3s, color 0.3s;
}

.crm-app.dark-theme {
  background-color: #1a1a1a;
  color: #f0f0f0;
}

.crm-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.crm-header.dark-theme {
  background-color: #2d2d2d;
}

.header-left h1 {
  margin: 0;
  color: #2c3e50;
}

.header-left nav {
  display: flex;
  gap: 1rem;
  margin-left: 2rem;
}

.header-left nav button {
  padding: 0.5rem 1rem;
  border: none;
  background: none;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s;
  border-bottom: 2px solid transparent;
}

.header-left nav button.active {
  border-bottom: 2px solid #3498db;
  color: #3498db;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.2rem;
}

.primary-btn {
  background-color: #3498db;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.primary-btn:hover {
  background-color: #2980b9;
}

.search-input {
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-right: 1rem;
}

.crm-main {
  padding: 2rem;
  height: calc(100vh - 70px);
  overflow-y: auto;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.customers-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.customer-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: transform 0.3s, box-shadow 0.3s;
}

.customer-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.15);
}

.customer-info h3 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
}

.customer-info p {
  margin: 0.25rem 0;
  color: #666;
}

.tags {
  margin-top: 0.5rem;
}

.tag {
  display: inline-block;
  background-color: #e1f0fa;
  color: #3498db;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.8rem;
  margin-right: 0.25rem;
}

.customer-actions {
  display: flex;
  gap: 0.5rem;
}

.edit-btn, .delete-btn {
  padding: 0.25rem 0.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.3s;
}

.edit-btn {
  background-color: #f39c12;
  color: white;
}

.delete-btn {
  background-color: #e74c3c;
  color: white;
}

.kanban-board {
  display: flex;
  gap: 1rem;
  height: 60vh;
  overflow-x: auto;
}

.kanban-column {
  flex: 1;
  min-width: 250px;
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
}

.kanban-column h3 {
  margin-top: 0;
  margin-bottom: 1rem;
  color: #2c3e50;
}

.deals-container {
  min-height: 400px;
}

.deal-card {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  cursor: grab;
  transition: transform 0.3s;
}

.deal-card:hover {
  transform: scale(1.02);
}

.deal-tags {
  margin: 0.5rem 0;
}

.deal-actions {
  margin-top: 0.5rem;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.metric-card {
  background-color: #ffffff;
  padding: 1.5rem;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.metric-card h3 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
}

.metric-card p {
  font-size: 1.5rem;
  font-weight: bold;
  color: #3498db;
}

.activities-section {
  background-color: #ffffff;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.activities-list {
  margin-top: 1rem;
}

.activity-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid #eee;
}

.activity-type {
  font-weight: bold;
  color: #3498db;
}

.activity-description {
  color: #666;
  flex: 1;
  margin: 0 1rem;
}

.activity-time {
  color: #999;
  font-size: 0.9rem;
}

/* 暗色主题样式 */
.crm-app.dark-theme .customer-card,
.crm-app.dark-theme .kanban-column,
.crm-app.dark-theme .metric-card,
.crm-app.dark-theme .activities-section {
  background-color: #2d2d2d;
  color: #f0f0f0;
}

.crm-app.dark-theme .customer-card h3,
.crm-app.dark-theme .kanban-column h3,
.crm-app.dark-theme .metric-card h3 {
  color: #f0f0f0;
}

.crm-app.dark-theme .customer-info p,
.crm-app.dark-theme .activity-description {
  color: #ccc;
}

.crm-app.dark-theme .edit-btn {
  background-color: #f39c12;
}

.crm-app.dark-theme .delete-btn {
  background-color: #e74c3c;
}
</style>
