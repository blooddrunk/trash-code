<!--
CSWID-2026-00S11W

// stores/financeStore.js
import { defineStore } from 'pinia'
import { openDB } from 'idb'

export const useFinanceStore = defineStore('finance', {
  state: () => ({
    entries: [],
    currency: 'CNY',
    theme: 'light',
  }),

  actions: {
    async initDB() {
      const db = await openDB('FinanceDB', 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('entries')) {
            const store = db.createObjectStore('entries', { keyPath: 'id' })
            store.createIndex('date', 'date')
            store.createIndex('category', 'category')
          }
        },
      })
      const tx = db.transaction('entries', 'readonly')
      const data = await tx.objectStore('entries').getAll()
      this.entries = data
    },

    async addEntry(entry) {
      const db = await openDB('FinanceDB', 1)
      entry.id = Date.now().toString()
      await db.add('entries', entry)
      this.entries.unshift(entry)
    },

    async updateEntry(id, updated) {
      const db = await openDB('FinanceDB', 1)
      await db.put('entries', { ...updated, id })
      const index = this.entries.findIndex(e => e.id === id)
      if (index > -1) this.entries.splice(index, 1, updated)
    },

    async deleteEntry(id) {
      const db = await openDB('FinanceDB', 1)
      await db.delete('entries', id)
      this.entries = this.entries.filter(e => e.id !== id)
    },

    setCurrency(currency) {
      this.currency = currency
    },

    setTheme(theme) {
      this.theme = theme
      document.documentElement.classList.toggle('dark', theme === 'dark')
    },
  },
})

<!-- FinanceDashboard.vue -->
<template>
  <div :class="`min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-800'}`">
    <!-- Header -->
    <header class="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md">
      <h1 class="text-3xl font-bold">💼 个人财务仪表盘</h1>
      <p class="mt-2 opacity-90">管理您的收入与支出，掌握每一分钱</p>
    </header>

    <!-- Settings Panel -->
    <div class="p-6 flex flex-wrap gap-4 justify-center">
      <select v-model="currency" @change="updateCurrency" class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500">
        <option value="CNY">¥ 人民币</option>
        <option value="USD">$ 美元</option>
        <option value="EUR">€ 欧元</option>
      </select>

      <button @click="toggleTheme" class="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition">
        {{ theme === 'light' ? '🌙 暗黑模式' : '☀️ 亮色模式' }}
      </button>
    </div>

    <!-- Main Content Grid -->
    <main class="container mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- Add Entry Form -->
      <div class="md:col-span-1 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-colors">
        <h2 class="text-xl font-semibold mb-4">📝 新增记录</h2>
        <form @submit.prevent="addEntry" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-1">类型</label>
            <select v-model="newEntry.type" class="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500">
              <option value="income">收入</option>
              <option value="expense">支出</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">金额</label>
            <input v-model.number="newEntry.amount" type="number" step="0.01" min="0" required class="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500">
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">类别</label>
            <input v-model="newEntry.category" placeholder="如：工资、餐饮、交通" required class="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500">
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">日期</label>
            <input v-model="newEntry.date" type="date" required class="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500">
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">备注</label>
            <textarea v-model="newEntry.notes" rows="2" class="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"></textarea>
          </div>

          <button type="submit" class="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition">
            ✅ 添加记录
          </button>
        </form>
      </div>

      <!-- Summary Cards -->
      <div class="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card title="💰 本月总收入" :value="monthlyTotalIncome" />
        <Card title="📉 本月总支出" :value="monthlyTotalExpense" />
        <Card title="📊 净收入" :value="netIncome" />
        <Card title="📈 年度趋势" :value="yearlyTrend" />
      </div>
    </main>

    <!-- Charts & Calendar -->
    <section class="container mx-auto p-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Pie Chart - Category Distribution -->
        <div class="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
          <h3 class="text-xl font-semibold mb-4">📊 类别分布</h3>
          <pie-chart :chart-data="categoryChartData" />
        </div>

        <!-- Line Chart - Monthly Trends -->
        <div class="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
          <h3 class="text-xl font-semibold mb-4">📈 月度趋势</h3>
          <line-chart :chart-data="monthlyChartData" />
        </div>
      </div>

      <!-- Calendar View -->
      <div class="mt-8 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
        <h3 class="text-xl font-semibold mb-4">📅 日历视图</h3>
        <calendar-view :entries="filteredEntries" />
      </div>
    </section>

    <!-- CSV Import/Export -->
    <section class="container mx-auto p-6 text-center">
      <button @click="exportToCSV" class="bg-green-600 text-white px-6 py-2 rounded-lg mr-4 hover:bg-green-700 transition">
        📥 导出为 CSV
      </button>
      <input type="file" accept=".csv" @change="importFromCSV" class="hidden" ref="csvInput" />
      <button @click="$refs.csvInput.click()" class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition">
        📤 导入 CSV
      </button>
    </section>

    <!-- Search & Filter -->
    <section class="container mx-auto p-6">
      <div class="flex flex-wrap gap-4 justify-center mb-6">
        <input v-model="searchQuery" placeholder="搜索类别或备注..." class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" />
        <input v-model="dateRange.start" type="date" class="px-4 py-2 border rounded-lg" />
        <input v-model="dateRange.end" type="date" class="px-4 py-2 border rounded-lg" />
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useFinanceStore } from '@/stores/financeStore'
import Card from './components/Card.vue'
import PieChart from './components/PieChart.vue'
import LineChart from './components/LineChart.vue'
import CalendarView from './components/CalendarView.vue'

const store = useFinanceStore()

// Form Data
const newEntry = ref({
  type: 'expense',
  amount: 0,
  category: '',
  date: new Date().toISOString().split('T')[0],
  notes: ''
})

// Search & Filter
const searchQuery = ref('')
const dateRange = ref({ start: '', end: '' })

// Actions
const addEntry = async () => {
  await store.addEntry(newEntry.value)
  newEntry.value = { type: 'expense', amount: 0, category: '', date: new Date().toISOString().split('T')[0], notes: '' }
}

const updateCurrency = () => {
  store.setCurrency(currency.value)
}

const toggleTheme = () => {
  const newTheme = theme.value === 'light' ? 'dark' : 'light'
  store.setTheme(newTheme)
}

// Computed Properties
const currency = computed({
  get: () => store.currency,
  set: (val) => store.setCurrency(val)
})

const theme = computed(() => store.theme)

const filteredEntries = computed(() => {
  let result = store.entries

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(e =>
      e.category.toLowerCase().includes(q) ||
      e.notes?.toLowerCase().includes(q)
    )
  }

  if (dateRange.value.start) {
    result = result.filter(e => new Date(e.date) >= new Date(dateRange.value.start))
  }
  if (dateRange.value.end) {
    result = result.filter(e => new Date(e.date) <= new Date(dateRange.value.end))
  }

  return result
})

const monthlyTotalIncome = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  return filteredEntries.value
    .filter(e => e.type === 'income' && new Date(e.date).getFullYear() === year && new Date(e.date).getMonth() === month)
    .reduce((sum, e) => sum + e.amount, 0)
})

const monthlyTotalExpense = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  return filteredEntries.value
    .filter(e => e.type === 'expense' && new Date(e.date).getFullYear() === year && new Date(e.date).getMonth() === month)
    .reduce((sum, e) => sum + e.amount, 0)
})

const netIncome = computed(() => monthlyTotalIncome.value - monthlyTotalExpense.value)

const yearlyTrend = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  return months.map(m => {
    const month = new Date(year, m - 1, 1).toISOString().split('T')[0]
    const income = filteredEntries.value
      .filter(e => e.type === 'income' && e.date.startsWith(`${year}-${m < 10 ? '0' + m : m}`))
      .reduce((sum, e) => sum + e.amount, 0)
    const expense = filteredEntries.value
      .filter(e => e.type === 'expense' && e.date.startsWith(`${year}-${m < 10 ? '0' + m : m}`))
      .reduce((sum, e) => sum + e.amount, 0)
    return income - expense
  })
})

const categoryChartData = computed(() => {
  const categories = {}
  filteredEntries.value.forEach(e => {
    if (e.type === 'expense') {
      categories[e.category] = (categories[e.category] || 0) + e.amount
    }
  })
  return {
    labels: Object.keys(categories),
    datasets: [{
      data: Object.values(categories),
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40']
    }]
  }
})

const monthlyChartData = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const labels = Array.from({ length: 12 }, (_, i) => `${i + 1}月`)
  const data = Array(12).fill(0)
  filteredEntries.value.forEach(e => {
    const date = new Date(e.date)
    if (date.getFullYear() === year) {
      const month = date.getMonth()
      data[month] += e.type === 'income' ? e.amount : -e.amount
    }
  })
  return {
    labels: labels,
    datasets: [{
      label: '净收入（元）',
      data: data,
      borderColor: '#4CAF50',
      backgroundColor: 'rgba(76, 175, 80, 0.2)',
      fill: true
    }]
  }
})

// CSV Export/Import
const exportToCSV = () => {
  const header = ['类型', '金额', '类别', '日期', '备注']
  const rows = filteredEntries.value.map(e => [
    e.type,
    e.amount,
    e.category,
    e.date,
    e.notes || ''
  ])
  const csvContent = [header, ...rows].map(row => row.join(',')).join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', `finance-${new Date().toISOString().split('T')[0]}.csv`)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const importFromCSV = (e) => {
  const file = e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (evt) => {
    const text = evt.target.result
    const lines = text.split('\n')
    const headers = lines[0].split(',')
    const data = lines.slice(1).map(line => {
      const values = line.split(',')
      return {
        type: values[0],
        amount: parseFloat(values[1]),
        category: values[2],
        date: values[3],
        notes: values[4] || ''
      }
    }).filter(row => row.amount > 0)
    data.forEach(row => store.addEntry(row))
  }
  reader.readAsText(file)
}

// Lifecycle
onMounted(async () => {
  await store.initDB()
})
</script>

<template>
  <div class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
    <h3 class="text-lg font-semibold mb-4">支出分类占比</h3>
    <canvas ref="chart"></canvas>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { Chart, registerables } from 'chart.js/auto';
Chart.register(...registerables);

const props = defineProps({ data: Object });
const chart = ref(null);

onMounted(() => {
  new Chart(chart.value, {
    type: 'pie',
    data: {
      labels: props.data.map(d => d.label),
      datasets: [{
        data: props.data.map(d => d.value),
        backgroundColor: [
          '#FF6384', '#36A2EB', '#CC75B9', '#F7A01C', '#4BC0C0'
        ]
      }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
});
</script>

<template>
  <div class="flex gap-2 items-center">
    <select v-model="localCurrency" @change="$emit('update-currency', localCurrency)" class="text-sm border rounded px-2 py-1 dark:bg-gray-700">
      <option value="¥">¥ 人民币</option>
      <option value="$">$ 美元</option>
      <option value="€">€ 欧元</option>
    </select>
    <button @click="$emit('update-theme', isDark ? 'light' : 'dark')" class="text-xs px-2 py-1 bg-gray-200 dark:bg-gray-600 rounded">
      {{ isDark ? '浅色' : '深色' }}
    </button>
  </div>
</template>

<script setup>
const props = defineProps({ currency: String, theme: String });
const emit = defineEmits(['update-currency', 'update-theme']);
const localCurrency = ref(props.currency);
const isDark = ref(props.theme === 'dark');
</script>

// tailwind.config.js
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
-->
