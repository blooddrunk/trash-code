<template>
  <div class="dashboard-builder">
    <!-- Top Toolbar -->
    <div class="toolbar">
      <button @click="createNewDashboard" class="btn-primary">New Dashboard</button>
      <button @click="cloneCurrentDashboard" class="btn-secondary">Clone</button>
      <button @click="exportAsJSON" class="btn-secondary">Export JSON</button>
      <button @click="exportAsPNG" class="btn-secondary">Export PNG</button>
      <select v-model="currentDashboardId" @change="switchDashboard" class="dashboard-selector">
        <option v-for="db in dashboards" :key="db.id" :value="db.id">
          {{ db.name }}
        </option>
      </select>
      <input 
        v-model="dashboards.find(d => d.id === currentDashboardId).name" 
        class="dashboard-name"
        placeholder="Dashboard Name"
      />
    </div>

    <!-- Main Content Area -->
    <div class="main-content">
      <!-- Widget Palette -->
      <div class="widget-palette">
        <h3>Widgets</h3>
        <div 
          v-for="widgetType in widgetTypes" 
          :key="widgetType.type"
          class="widget-item"
          draggable="true"
          @dragstart="onDragStart($event, widgetType)"
        >
          <i :class="widgetType.icon"></i>
          {{ widgetType.label }}
        </div>
      </div>

      <!-- Dashboard Canvas -->
      <div 
        class="dashboard-canvas"
        @drop="onDrop"
        @dragover="onDragOver"
      >
        <grid-layout
          :layout.sync="currentLayout"
          :col-num="12"
          :row-height="30"
          :is-draggable="true"
          :is-resizable="true"
          :vertical-compact="true"
          :use-css-transforms="true"
        >
          <grid-item
            v-for="item in currentLayout"
            :x="item.x"
            :y="item.y"
            :w="item.w"
            :h="item.h"
            :i="item.i"
            :key="item.i"
            @resized="handleWidgetResize"
            @moved="handleWidgetMove"
          >
            <div class="widget-container">
              <div class="widget-header">
                <span>{{ getWidgetTitle(item.i) }}</span>
                <button @click="removeWidget(item.i)" class="close-btn">×</button>
              </div>
              <component 
                :is="getWidgetComponent(item.widgetType)"
                :config="getWidgetConfig(item.i)"
                :data="getWidgetData(item.i)"
                @update-config="updateWidgetConfig(item.i, $event)"
              />
            </div>
          </grid-item>
        </grid-layout>
      </div>

      <!-- Configuration Panel -->
      <div class="config-panel" v-if="selectedWidgetId">
        <h3>Configuration</h3>
        <div class="config-form">
          <label>Widget Title</label>
          <input 
            v-model="tempWidgetConfig.title" 
            @input="updateTempConfig"
          />
          
          <label>Data Source</label>
          <select 
            v-model="tempWidgetConfig.dataSource" 
            @change="updateTempConfig"
          >
            <option value="">Select Data Source</option>
            <option 
              v-for="(source, key) in dataSources" 
              :key="key" 
              :value="key"
            >
              {{ source.name }}
            </option>
          </select>
          
          <div v-if="tempWidgetConfig.dataSource">
            <label>X Axis Field</label>
            <select 
              v-model="tempWidgetConfig.xField" 
              @change="updateTempConfig"
            >
              <option value="">Select Field</option>
              <option 
                v-for="field in getDataFields(tempWidgetConfig.dataSource)" 
                :key="field" 
                :value="field"
              >
                {{ field }}
              </option>
            </select>
            
            <label>Y Axis Field</label>
            <select 
              v-model="tempWidgetConfig.yField" 
              @change="updateTempConfig"
            >
              <option value="">Select Field</option>
              <option 
                v-for="field in getDataFields(tempWidgetConfig.dataSource)" 
                :key="field" 
                :value="field"
              >
                {{ field }}
              </option>
            </select>
          </div>
          
          <button @click="saveWidgetConfig" class="btn-primary">Save</button>
          <button @click="cancelWidgetConfig" class="btn-secondary">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Data Sources Panel -->
    <div class="data-sources-panel">
      <h3>Data Sources</h3>
      <div class="data-source-item">
        <h4>Mock Data</h4>
        <button @click="loadMockData" class="btn-small">Load Sample</button>
      </div>
      <div class="data-source-item">
        <h4>Upload CSV</h4>
        <input 
          type="file" 
          @change="handleFileUpload" 
          accept=".csv"
          class="file-input"
        />
      </div>
      <div class="filters">
        <h4>Global Filters</h4>
        <div v-for="(filter, key) in globalFilters" :key="key" class="filter-item">
          <label>{{ key }}</label>
          <input 
            v-model="filter.value" 
            @input="applyFilters"
            placeholder="Filter value"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { GridLayout, GridItem } from 'vue-grid-layout'
import * as htmlToImage from 'html-to-image'

// Widget Components
const ChartWidget = {
  props: ['config', 'data'],
  template: `
    <div class="chart-widget">
      <canvas ref="chartCanvas"></canvas>
    </div>
  `,
  mounted() {
    this.renderChart()
  },
  watch: {
    data: {
      handler() {
        this.renderChart()
      },
      deep: true
    }
  },
  methods: {
    renderChart() {
      // Simplified chart rendering logic
      const ctx = this.$refs.chartCanvas.getContext('2d')
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      
      if (this.data && this.data.length > 0) {
        // Render simple bar chart
        const maxWidth = ctx.canvas.width - 40
        const maxHeight = ctx.canvas.height - 40
        const barWidth = maxWidth / this.data.length
        
        ctx.fillStyle = '#4e73df'
        this.data.forEach((item, i) => {
          const height = (item[this.config.yField] / Math.max(...this.data.map(d => d[this.config.yField]))) * maxHeight
          ctx.fillRect(20 + i * barWidth, maxHeight - height + 20, barWidth - 4, height)
        })
      }
    }
  }
}

const TableWidget = {
  props: ['config', 'data'],
  template: `
    <div class="table-widget">
      <table style="border-collapse: collapse; width: 100%; border: 1px solid #ddd;">
        <thead>
          <tr>
            <th v-for="key in Object.keys(data[0] || {})" :key="key">{{ key }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in data" :key="i">
            <td v-for="(value, key) in row" :key="key">{{ value }}</td>
            </tr>
        </tbody>
      </table>
    </div>
  `
}

const KpiWidget = {
  props: ['config', 'data'],
  template: `
    <div class="kpi-widget">
      <div class="kpi-value">{{ kpiValue }}</div>
      <div class="kpi-label">{{ config.title }}</div>
    </div>
  `,
  computed: {
    kpiValue() {
      if (!this.data || this.data.length === 0) return '0'
      const sum = this.data.reduce((acc, item) => acc + (item[this.config.yField] || 0), 0)
      return sum.toLocaleString()
    }
  }
}

export default {
  name: 'AnalyticsDashboardBuilder',
  components: {
    GridLayout,
    GridItem,
    ChartWidget,
    TableWidget,
    KpiWidget
  },
  data() {
    return {
      // Dashboard management
      dashboards: [
        {
          id: 'dashboard-1',
          name: 'Sales Overview',
          layout: [],
          widgets: {}
        }
      ],
      currentDashboardId: 'dashboard-1',
      
      // Widget definitions
      widgetTypes: [
        { type: 'chart', label: 'Chart', icon: '📊' },
        { type: 'table', label: 'Table', icon: '📋' },
        { type: 'kpi', label: 'KPI', icon: '🔢' }
      ],
      
      // Layout state
      currentLayout: [],
      
      // Configuration state
      selectedWidgetId: null,
      tempWidgetConfig: {},
      
      // Data sources
      dataSources: {
        sales: {
          name: 'Sales Data',
          fields: ['date', 'product', 'amount', 'region']
        },
        users: {
          name: 'User Data',
          fields: ['id', 'name', 'email', 'signupDate']
        }
      },
      
      // Mock data
      mockData: {
        sales: [
          { date: '2023-01', product: 'A', amount: 1200, region: 'North' },
          { date: '2023-02', product: 'B', amount: 1900, region: 'South' },
          { date: '2023-03', product: 'C', amount: 1500, region: 'East' }
        ]
      },
      
      // Global filters
      globalFilters: {
        dateRange: { value: '' },
        region: { value: '' }
      }
    }
  },
  computed: {
    currentDashboard() {
      return this.dashboards.find(d => d.id === this.currentDashboardId)
    }
  },
  async mounted() {
    await this.loadDashboardsFromDB()
    this.initializeLayout()
  },
  methods: {
    // Dashboard Management
    createNewDashboard() {
      const newId = `dashboard-${Date.now()}`
      this.dashboards.push({
        id: newId,
        name: 'New Dashboard',
        layout: [],
        widgets: {}
      })
      this.currentDashboardId = newId
      this.currentLayout = []
      this.selectedWidgetId = null
    },
    
    cloneCurrentDashboard() {
      const original = this.currentDashboard
      const newId = `dashboard-${Date.now()}`
      this.dashboards.push({
        id: newId,
        name: `${original.name} (Copy)`,
        layout: JSON.parse(JSON.stringify(original.layout)),
        widgets: JSON.parse(JSON.stringify(original.widgets))
      })
      this.currentDashboardId = newId
      this.initializeLayout()
    },
    
    switchDashboard() {
      this.initializeLayout()
      this.selectedWidgetId = null
    },
    
    initializeLayout() {
      this.currentLayout = this.currentDashboard.layout.map(item => ({
        ...item,
        static: false,
        draggable: true,
        resizable: true
      }))
    },
    
    // Widget Management
    onDragStart(event, widgetType) {
      event.dataTransfer.setData('widgetType', widgetType.type)
    },
    
    onDragOver(event) {
      event.preventDefault()
    },
    
    onDrop(event) {
      event.preventDefault()
      const widgetType = event.dataTransfer.getData('widgetType')
      if (widgetType) {
        this.addWidget(widgetType)
      }
    },
    
    addWidget(widgetType) {
      const widgetId = `widget-${Date.now()}`
      const newItem = {
        x: 0,
        y: 0,
        w: 4,
        h: 3,
        i: widgetId,
        widgetType
      }
      
      this.currentLayout.push(newItem)
      this.currentDashboard.layout.push({ ...newItem })
      this.currentDashboard.widgets[widgetId] = {
        title: `${widgetType.charAt(0).toUpperCase() + widgetType.slice(1)} Widget`,
        dataSource: '',
        xField: '',
        yField: ''
      }
      
      this.selectWidget(widgetId)
    },
    
    removeWidget(widgetId) {
      this.currentLayout = this.currentLayout.filter(item => item.i !== widgetId)
      this.currentDashboard.layout = this.currentDashboard.layout.filter(item => item.i !== widgetId)
      delete this.currentDashboard.widgets[widgetId]
      if (this.selectedWidgetId === widgetId) {
        this.selectedWidgetId = null
      }
    },
    
    selectWidget(widgetId) {
      this.selectedWidgetId = widgetId
      const widget = this.currentDashboard.widgets[widgetId]
      this.tempWidgetConfig = { ...widget }
    },
    
    getWidgetComponent(widgetType) {
      switch (widgetType) {
        case 'chart': return 'ChartWidget'
        case 'table': return 'TableWidget'
        case 'kpi': return 'KpiWidget'
        default: return 'div'
      }
    },
    
    getWidgetTitle(widgetId) {
      return this.currentDashboard.widgets[widgetId]?.title || 'Untitled Widget'
    },
    
    getWidgetConfig(widgetId) {
      return this.currentDashboard.widgets[widgetId] || {}
    },
    
    getWidgetData(widgetId) {
      const config = this.currentDashboard.widgets[widgetId]
      if (!config || !config.dataSource) return []
      
      let data = this.mockData[config.dataSource] || []
      
      // Apply global filters
      Object.entries(this.globalFilters).forEach(([key, filter]) => {
        if (filter.value) {
          data = data.filter(item => 
            String(item[key]).toLowerCase().includes(filter.value.toLowerCase())
          )
        }
      })
      
      return data
    },
    
    updateWidgetConfig(widgetId, config) {
      this.currentDashboard.widgets = {
        ...this.currentDashboard.widgets,
        [widgetId]: { ...config }
      }
    },
    
    // Configuration Methods
    updateTempConfig() {
      // Debounced update handled by input events
    },
    
    saveWidgetConfig() {
      this.updateWidgetConfig(this.selectedWidgetId, this.tempWidgetConfig)
      this.selectedWidgetId = null
    },
    
    cancelWidgetConfig() {
      this.selectedWidgetId = null
    },
    
    // Data Handling
    loadMockData() {
      // In a real app, this would load more comprehensive mock data
      this.$forceUpdate()
    },
    
    handleFileUpload(event) {
      const file = event.target.files[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          // Parse CSV data
          const lines = e.target.result.split('\n')
          const headers = lines[0].split(',')
          const data = lines.slice(1).map(line => {
            const values = line.split(',')
            const obj = {}
            headers.forEach((header, i) => {
              obj[header.trim()] = values[i]?.trim() || ''
            })
            return obj
          })
          
          // Store in data sources
          const key = `uploaded-${Date.now()}`
          this.dataSources[key] = {
            name: file.name,
            fields: headers.map(h => h.trim())
          }
          this.mockData[key] = data
        }
        reader.readAsText(file)
      }
    },
    
    getDataFields(dataSourceKey) {
      return this.dataSources[dataSourceKey]?.fields || []
    },
    
    applyFilters() {
      // Reactive filtering is handled in getWidgetData
      this.$forceUpdate()
    },
    
    // Layout Events
    handleWidgetResize(i, newH, newW, newHPx, newWPx) {
      // Handle resize animations
      const widgetElement = document.querySelector(`[data-grid-id="${i}"]`)
      if (widgetElement) {
        widgetElement.style.transition = 'all 0.3s ease'
        setTimeout(() => {
          widgetElement.style.transition = ''
        }, 300)
      }
    },
    
    handleWidgetMove(i, newX, newY) {
      // Handle move animations
      console.log(`Widget ${i} moved to (${newX}, ${newY})`)
    },
    
    // Export Functionality
    exportAsJSON() {
      const dataStr = JSON.stringify(this.currentDashboard, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = `${this.currentDashboard.name}.json`
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    },
    
    exportAsPNG() {
      const dashboardElement = document.querySelector('.dashboard-canvas')
      if (dashboardElement) {
        htmlToImage.toPng(dashboardElement)
          .then(function (dataUrl) {
            const link = document.createElement('a')
            link.download = `${this.currentDashboard.name}.png`
            link.href = dataUrl
            link.click()
          }.bind(this))
          .catch(function (error) {
            console.error('Export error:', error)
          })
      }
    },
    
    // Database Methods (IndexedDB)
    async loadDashboardsFromDB() {
      // Simplified implementation - in a real app, you would connect to IndexedDB
      try {
        // This would be replaced with actual IndexedDB calls
        console.log('Loading dashboards from IndexedDB...')
        // const dashboards = await db.getAll('dashboards')
        // this.dashboards = dashboards || this.dashboards
      } catch (error) {
        console.error('Error loading dashboards:', error)
      }
    },
    
    async saveDashboardsToDB() {
      // Simplified implementation
      try {
        // This would be replaced with actual IndexedDB calls
        console.log('Saving dashboards to IndexedDB...')
        // await db.put('dashboards', this.dashboards)
      } catch (error) {
        console.error('Error saving dashboards:', error)
      }
    }
  },
  watch: {
    currentLayout: {
      handler(newLayout) {
        if (this.currentDashboard) {
          this.currentDashboard.layout = [...newLayout]
          this.saveDashboardsToDB()
        }
      },
      deep: true
    },
    dashboards: {
      handler() {
        this.saveDashboardsToDB()
      },
      deep: true
    }
  }
}
</script>

<style scoped>
.dashboard-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f8f9fc;
  color: #5a5c69;
}

/* Toolbar Styles */
.toolbar {
  display: flex;
  align-items: center;
  padding: 1rem;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  gap: 1rem;
  flex-wrap: wrap;
}

.btn-primary, .btn-secondary {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #4e73df;
  color: white;
}

.btn-secondary {
  background-color: #eaecf4;
  color: #5a5c69;
}

.btn-primary:hover {
  background-color: #2e59d9;
}

.btn-secondary:hover {
  background-color: #dddfeb;
}

.dashboard-selector {
  padding: 0.5rem;
  border-radius: 0.375rem;
  border: 1px solid #d1d3e2;
}

.dashboard-name {
  padding: 0.5rem;
  border-radius: 0.375rem;
  border: 1px solid #d1d3e2;
  flex-grow: 1;
  max-width: 300px;
}

/* Main Content Layout */
.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Widget Palette */
.widget-palette {
  width: 200px;
  background: white;
  padding: 1rem;
  box-shadow: 0 0 10px rgba(0,0,0,0.05);
  overflow-y: auto;
}

.widget-palette h3 {
  margin-top: 0;
  color: #4e73df;
}

.widget-item {
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background: #f8f9fc;
  border-radius: 0.375rem;
  cursor: grab;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s;
}

.widget-item:hover {
  background: #eaecf4;
  transform: translateY(-2px);
}

.widget-item:active {
  cursor: grabbing;
}

/* Dashboard Canvas */
.dashboard-canvas {
  flex: 1;
  padding: 1rem;
  overflow-y: auto;
  background: #f8f9fc;
  position: relative;
}

.vue-grid-layout {
  background: transparent;
}

.vue-grid-item {
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 0 10px rgba(0,0,0,0.1);
  transition: all 0.3s ease;
}

.vue-grid-item:hover {
  box-shadow: 0 0 15px rgba(0,0,0,0.15);
}

.vue-grid-item.vue-grid-placeholder {
  background: rgba(78, 115, 223, 0.1);
  border: 2px dashed #4e73df;
  border-radius: 0.5rem;
}

.widget-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.widget-header {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e3e6f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #c0c0c0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #ff6b6b;
  background: #f8f9fc;
  border-radius: 50%;
}

/* Configuration Panel */
.config-panel {
  width: 300px;
  background: white;
  padding: 1rem;
  box-shadow: -2px 0 10px rgba(0,0,0,0.05);
  overflow-y: auto;
}

.config-panel h3 {
  margin-top: 0;
  color: #4e73df;
}

.config-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.config-form label {
  font-weight: bold;
  margin-bottom: 0.25rem;
  display: block;
}

.config-form input,
.config-form select {
  width: 100%;
  padding: 0.5rem;
  border-radius: 0.375rem;
  border: 1px solid #d1d3e2;
  margin-bottom: 0.5rem;
}

/* Data Sources Panel */
.data-sources-panel {
  width: 250px;
  background: white;
  padding: 1rem;
  box-shadow: -2px 0 10px rgba(0,0,0,0.05);
  overflow-y: auto;
}

.data-sources-panel h3 {
  margin-top: 0;
  color: #4e73df;
}

.data-source-item,
.filter-item {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #eee;
}

.data-source-item h4,
.filter-item label {
  margin: 0 0 0.5rem 0;
  display: block;
}

.file-input {
  width: 100%;
  margin-top: 0.5rem;
}

.btn-small {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

/* Widget Specific Styles */
.chart-widget,
.table-widget,
.kpi-widget {
  padding: 1rem;
  height: calc(100% - 40px); /* Account for header */
  overflow: auto;
}

.chart-widget canvas {
  width: 100%;
  height: 100%;
}

.table-widget table {
  width: 100%;
  border-collapse: collapse;
}

.table-widget th,
.table-widget td {
  padding: 0.5rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.table-widget th {
  background: #f8f9fc;
  font-weight: bold;
}

.kpi-widget {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.kpi-value {
  font-size: 2rem;
  font-weight: bold;
  color: #4e73df;
  margin-bottom: 0.5rem;
}

.kpi-label {
  font-size: 1rem;
  color: #858796;
}

/* Responsive Design */
@media (max-width: 1200px) {
  .main-content {
    flex-direction: column;
  }
  
  .widget-palette,
  .config-panel,
  .data-sources-panel {
    width: 100%;
    height: auto;
    max-height: 200px;
  }
  
  .dashboard-canvas {
    height: 50vh;
  }
}

@media (max-width: 768px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .dashboard-name {
    max-width: none;
  }
}
</style>
