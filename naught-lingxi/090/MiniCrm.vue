<template>
  <div class="crm-app" :class="theme">
    <!-- Header -->
    <header class="crm-header">
      <h1>Mini CRM</h1>
      <div class="header-actions">
        <button @click="toggleTheme" class="theme-toggle">
          {{ theme === 'light' ? '🌙' : '☀️' }}
        </button>
        <button @click="exportData" class="btn-secondary">Export</button>
        <button @click="importData" class="btn-primary">Import</button>
      </div>
    </header>

    <!-- Navigation -->
    <nav class="crm-nav">
      <button 
        v-for="tab in tabs" 
        :key="tab.id"
        @click="activeTab = tab.id"
        :class="{ active: activeTab === tab.id }"
        class="nav-button"
      >
        {{ tab.label }}
      </button>
    </nav>

    <!-- Main Content -->
    <main class="crm-main">
      <!-- Dashboard -->
      <div v-if="activeTab === 'dashboard'" class="dashboard">
        <div class="metrics-grid">
          <div class="metric-card">
            <h3>Total Customers</h3>
            <p class="metric-value">{{ customers.length }}</p>
          </div>
          <div class="metric-card">
            <h3>Open Deals</h3>
            <p class="metric-value">{{ openDealsCount }}</p>
          </div>
          <div class="metric-card">
            <h3>Win Rate</h3>
            <p class="metric-value">{{ winRate }}%</p>
          </div>
          <div class="metric-card">
            <h3>Total Value</h3>
            <p class="metric-value">${{ totalDealValue.toLocaleString() }}</p>
          </div>
        </div>

        <div class="charts">
          <div class="chart-container">
            <h3>Deals by Stage</h3>
            <div class="stage-chart">
              <div 
                v-for="stage in dealStages" 
                :key="stage.id"
                class="stage-bar"
                :style="{ height: `${(dealsByStage[stage.id] || 0) * 10}px` }"
              >
                <span>{{ stage.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Customers List -->
      <div v-else-if="activeTab === 'customers'" class="customers-view">
        <div class="toolbar">
          <input 
            v-model="searchQuery" 
            placeholder="Search customers..." 
            class="search-input"
          />
          <button @click="showCustomerForm = true" class="btn-primary">
            + Add Customer
          </button>
        </div>

        <div class="customers-grid">
          <div 
            v-for="customer in filteredCustomers" 
            :key="customer.id"
            class="customer-card"
            @click="selectCustomer(customer)"
          >
            <h3>{{ customer.name }}</h3>
            <p>{{ customer.company }}</p>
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
        </div>
      </div>

      <!-- Kanban Pipeline -->
      <div v-else-if="activeTab === 'pipeline'" class="pipeline-view">
        <div class="kanban-board">
          <div 
            v-for="stage in dealStages" 
            :key="stage.id"
            class="kanban-column"
            @drop="onDrop($event, stage.id)"
            @dragover="allowDrop"
          >
            <h3>{{ stage.name }} ({{ dealsByStage[stage.id] || 0 }})</h3>
            <div 
              v-for="deal in dealsByStageFiltered(stage.id)" 
              :key="deal.id"
              class="deal-card"
              draggable="true"
              @dragstart="dragStart($event, deal)"
            >
              <h4>{{ deal.title }}</h4>
              <p>{{ getCustomerName(deal.customerId) }}</p>
              <p class="deal-value">${{ deal.value.toLocaleString() }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Activity Logs -->
      <div v-else-if="activeTab === 'activities'" class="activities-view">
        <div class="activity-timeline">
          <div 
            v-for="activity in activities" 
            :key="activity.id"
            class="activity-item"
          >
            <div class="activity-icon">
              {{ getActivityIcon(activity.type) }}
            </div>
            <div class="activity-content">
              <h4>{{ activity.title }}</h4>
              <p>{{ activity.description }}</p>
              <small>{{ formatDate(activity.date) }}</small>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Customer Form Modal -->
    <div v-if="showCustomerForm" class="modal-overlay">
      <div class="modal">
        <h2>{{ editingCustomer ? 'Edit Customer' : 'Add Customer' }}</h2>
        <form @submit.prevent="saveCustomer">
          <div class="form-group">
            <label>Name</label>
            <input v-model="customerForm.name" required />
          </div>
          <div class="form-group">
            <label>Company</label>
            <input v-model="customerForm.company" required />
          </div>
          <div class="form-group">
            <label>Contact Info</label>
            <input v-model="customerForm.contactInfo" />
          </div>
          <div class="form-group">
            <label>Tags</label>
            <input 
              v-model="tagInput" 
              @keyup.enter="addTag"
              placeholder="Press Enter to add tags"
            />
            <div class="tags-preview">
              <span 
                v-for="tag in customerForm.tags" 
                :key="tag"
                class="tag"
              >
                {{ tag }}
                <button @click="removeTag(tag)" type="button">×</button>
              </span>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" @click="showCustomerForm = false" class="btn-secondary">
              Cancel
            </button>
            <button type="submit" class="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useIDB } from './composables/useIDB'

// Theme management
const theme = ref('light')
const toggleTheme = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

// Tabs
const tabs = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'customers', label: 'Customers' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'activities', label: 'Activities' }
]
const activeTab = ref('dashboard')

// Data
const { customers, deals, activities, addCustomer, updateCustomer, deleteCustomer } = useIDB()

// Search
const searchQuery = ref('')

// Customer form
const showCustomerForm = ref(false)
const editingCustomer = ref(null)
const customerForm = ref({
  name: '',
  company: '',
  contactInfo: '',
  tags: []
})
const tagInput = ref('')

// Deal stages
const dealStages = [
  { id: 'lead', name: 'Lead' },
  { id: 'contacted', name: 'Contacted' },
  { id: 'qualified', name: 'Qualified' },
  { id: 'proposal', name: 'Proposal' },
  { id: 'negotiation', name: 'Negotiation' },
  { id: 'closed-won', name: 'Closed Won' },
  { id: 'closed-lost', name: 'Closed Lost' }
]

// Computed properties
const filteredCustomers = computed(() => {
  if (!searchQuery.value) return customers.value
  const query = searchQuery.value.toLowerCase()
  return customers.value.filter(c => 
    c.name.toLowerCase().includes(query) ||
    c.company.toLowerCase().includes(query) ||
    c.tags.some(t => t.toLowerCase().includes(query))
  )
})

const openDealsCount = computed(() => {
  return deals.value.filter(d => 
    !d.stage.includes('closed')
  ).length
})

const winRate = computed(() => {
  const closedDeals = deals.value.filter(d => d.stage.includes('closed'))
  if (closedDeals.length === 0) return 0
  const wonDeals = closedDeals.filter(d => d.stage === 'closed-won')
  return Math.round((wonDeals.length / closedDeals.length) * 100)
})

const totalDealValue = computed(() => {
  return deals.value.reduce((sum, deal) => sum + deal.value, 0)
})

const dealsByStage = computed(() => {
  return deals.value.reduce((acc, deal) => {
    acc[deal.stage] = (acc[deal.stage] || 0) + 1
    return acc
  }, {})
})

// Methods
const addTag = () => {
  if (tagInput.value && !customerForm.value.tags.includes(tagInput.value)) {
    customerForm.value.tags.push(tagInput.value)
    tagInput.value = ''
  }
}

const removeTag = (tag) => {
  customerForm.value.tags = customerForm.value.tags.filter(t => t !== tag)
}

const saveCustomer = () => {
  if (editingCustomer.value) {
    updateCustomer({ ...editingCustomer.value, ...customerForm.value })
  } else {
    addCustomer({
      id: Date.now().toString(),
      ...customerForm.value
    })
  }
  resetCustomerForm()
}

const resetCustomerForm = () => {
  showCustomerForm.value = false
  editingCustomer.value = null
  customerForm.value = {
    name: '',
    company: '',
    contactInfo: '',
    tags: []
  }
}

const selectCustomer = (customer) => {
  editingCustomer.value = customer
  customerForm.value = { ...customer }
  showCustomerForm.value = true
}

const getCustomerName = (customerId) => {
  const customer = customers.value.find(c => c.id === customerId)
  return customer ? customer.name : 'Unknown'
}

const dealsByStageFiltered = (stageId) => {
  return deals.value.filter(deal => deal.stage === stageId)
}

const getActivityIcon = (type) => {
  const icons = {
    call: '📞',
    email: '📧',
    meeting: '👥',
    note: '📝'
  }
  return icons[type] || '📋'
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString()
}

// Drag and drop for Kanban
const dragDeal = ref(null)

const dragStart = (event, deal) => {
  dragDeal.value = deal
  event.dataTransfer.effectAllowed = 'move'
}

const allowDrop = (event) => {
  event.preventDefault()
}

const onDrop = (event, stageId) => {
  event.preventDefault()
  if (dragDeal.value) {
    // Update deal stage in database
    // This would be implemented in the useIDB composable
    dragDeal.value = null
  }
}

// Import/Export
const exportData = () => {
  const data = {
    customers: customers.value,
    deals: deals.value,
    activities: activities.value
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'crm-data.json'
  a.click()
  URL.revokeObjectURL(url)
}

const importData = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,.csv'
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (file) {
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        // Process imported data
        // This would be implemented in the useIDB composable
      } catch (error) {
        console.error('Error importing data:', error)
      }
    }
  }
  input.click()
}

// Initialize
onMounted(async () => {
  // Initialize database
  // This would be handled by the useIDB composable
})
</script>

<style scoped>
.crm-app {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  min-height: 100vh;
  transition: background-color 0.3s, color 0.3s;
}

/* Light Theme */
.crm-app.light {
  --bg-primary: #f8fafc;
  --bg-secondary: #ffffff;
  --bg-card: #ffffff;
  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --border: #e2e8f0;
  --primary: #3b82f6;
  --secondary: #64748b;
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
  --shadow: 0 1px 3px rgba(0,0,0,0.1);
}

/* Dark Theme */
.crm-app.dark {
  --bg-primary: #0f172a;
  --bg-secondary: #1e293b;
  --bg-card: #1e293b;
  --text-primary: #f1f5f9;
  --text-secondary: #94a3b8;
  --border: #334155;
  --primary: #60a5fa;
  --secondary: #94a3b8;
  --success: #34d399;
  --warning: #fbbf24;
  --danger: #f87171;
  --shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.crm-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.crm-header h1 {
  color: var(--text-primary);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.crm-nav {
  display: flex;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.nav-button {
  padding: 1rem 1.5rem;
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.nav-button:hover {
  color: var(--primary);
}

.nav-button.active {
  color: var(--primary);
  border-bottom: 3px solid var(--primary);
}

.crm-main {
  padding: 2rem;
  background: var(--bg-primary);
  min-height: calc(100vh - 120px);
}

/* Dashboard Styles */
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.metric-card {
  background: var(--bg-card);
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}

.metric-card h3 {
  color: var(--text-secondary);
  margin-top: 0;
  font-size: 0.9rem;
  font-weight: 500;
}

.metric-value {
  font-size: 2rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0.5rem 0 0;
}

.charts {
  background: var(--bg-card);
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
}

.stage-chart {
  display: flex;
  align-items: end;
  gap: 1rem;
  height: 200px;
  margin-top: 1rem;
}

.stage-bar {
  flex: 1;
  background: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  border-radius: 4px 4px 0 0;
  transition: height 0.3s ease;
}

.stage-bar span {
  transform: rotate(-90deg);
  white-space: nowrap;
}

/* Customers View */
.toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.search-input {
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-card);
  color: var(--text-primary);
  width: 300px;
}

.customers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.customer-card {
  background: var(--bg-card);
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.customer-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.customer-card h3 {
  margin: 0 0 0.5rem 0;
  color: var(--text-primary);
}

.customer-card p {
  margin: 0 0 1rem 0;
  color: var(--text-secondary);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tag {
  background: var(--primary);
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.8rem;
}

/* Pipeline View */
.pipeline-view {
  overflow-x: auto;
}

.kanban-board {
  display: flex;
  gap: 1rem;
  min-width: fit-content;
}

.kanban-column {
  min-width: 280px;
  background: var(--bg-secondary);
  border-radius: 8px;
  padding: 1rem;
  border: 1px solid var(--border);
}

.kanban-column h3 {
  color: var(--text-primary);
  margin-top: 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border);
}

.deal-card {
  background: var(--bg-card);
  padding: 1rem;
  border-radius: 6px;
  margin-bottom: 1rem;
  box-shadow: var(--shadow);
  border: 1px solid var(--border);
  cursor: move;
  transition: all 0.2s;
}

.deal-card:hover {
  transform: translateX(4px);
  border-left: 4px solid var(--primary);
}

.deal-card h4 {
  margin: 0 0 0.5rem 0;
  color: var(--text-primary);
}

.deal-card p {
  margin: 0 0 0.25rem 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.deal-value {
  font-weight: bold;
  color: var(--success);
}

/* Activities View */
.activity-timeline {
  max-width: 800px;
  margin: 0 auto;
}

.activity-item {
  display: flex;
  gap: 1rem;
  padding: 1.5rem;
  border-bottom: 1px solid var(--border);
}

.activity-icon {
  font-size: 1.5rem;
  width: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.activity-content {
  flex: 1;
}

.activity-content h4 {
  margin: 0 0 0.5rem 0;
  color: var(--text-primary);
}

.activity-content p {
  margin: 0 0 0.5rem 0;
  color: var(--text-secondary);
}

.activity-content small {
  color: var(--text-secondary);
  opacity: 0.7;
}

/* Buttons */
.btn-primary, .btn-secondary {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary {
  background: var(--primary);
  color: white;
}

.btn-primary:hover {
  background: #2563eb;
  transform: translateY(-1px);
}

.btn-secondary {
  background: var(--secondary);
  color: white;
}

.btn-secondary:hover {
  background: #475569;
  transform: translateY(-1px);
}

.theme-toggle {
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-toggle:hover {
  background: var(--border);
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: var(--bg-card);
  border-radius: 8px;
  padding: 2rem;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
}

.modal h2 {
  margin-top: 0;
  color: var(--text-primary);
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--text-primary);
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 1rem;
}

.tags-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.tags-preview .tag {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.tags-preview .tag button {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

/* Responsive Design */
@media (max-width: 768px) {
  .crm-header {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
  }
  
  .crm-main {
    padding: 1rem;
  }
  
  .toolbar {
    flex-direction: column;
    gap: 1rem;
  }
  
  .search-input {
    width: 100%;
  }
  
  .kanban-board {
    flex-direction: column;
  }
  
  .kanban-column {
    min-width: 100%;
  }
}
</style>
