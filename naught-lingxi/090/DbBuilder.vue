<template>
  <div class="dashboard-builder">
    <!-- Header Controls -->
    <header class="dashboard-header">
      <h1>Analytics Dashboard Builder</h1>
      <div class="controls">
        <button @click="createNewDashboard" class="btn-primary">New Dashboard</button>
        <button @click="cloneCurrentDashboard" class="btn-secondary">Clone</button>
        <button @click="exportDashboard('json')" class="btn-secondary">Export JSON</button>
        <button @click="exportDashboard('png')" class="btn-secondary">Export PNG</button>
        <select v-model="currentDashboardId" @change="switchDashboard" class="dashboard-selector">
          <option v-for="db in dashboards" :key="db.id" :value="db.id">
            {{ db.name }}
          </option>
        </select>
      </div>
    </header>

    <!-- Main Content -->
    <div class="main-content">
      <!-- Sidebar - Widget Library -->
      <aside class="widget-library">
        <h3>Widgets</h3>
        <div 
          v-for="widgetType in widgetTypes" 
          :key="widgetType.type"
          class="widget-item"
          draggable="true"
          @dragstart="onDragStart($event, widgetType.type)"
        >
          <i :class="widgetType.icon"></i>
          {{ widgetType.label }}
        </div>
        
        <h3>Data Sources</h3>
        <div class="data-controls">
          <button @click="loadMockData" class="btn-small">Load Mock Data</button>
          <input 
            type="file" 
            ref="fileInput" 
            @change="handleFileUpload" 
            accept=".csv,.json" 
            class="file-input"
          />
          <button @click="$refs.fileInput.click()" class="btn-small">Upload Dataset</button>
        </div>
      </aside>

      <!-- Dashboard Canvas -->
      <main class="dashboard-canvas" @drop="onDrop" @dragover="onDragOver">
        <grid-layout
          v-if="currentDashboard"
          :layout.sync="currentDashboard.layout"
          :col-num="12"
          :row-height="30"
          :is-draggable="true"
          :is-resizable="true"
          :vertical-compact="true"
          :margin="[10, 10]"
          :use-css-transforms="true"
        >
          <grid-item
            v-for="widget in currentDashboard.widgets"
            :key="widget.id"
            :x="widget.x"
            :y="widget.y"
            :w="widget.w"
            :h="widget.h"
            :i="widget.id"
            @resize="handleWidgetResize"
            @moved="handleWidgetMove"
          >
            <div class="widget-container">
              <div class="widget-header">
                <h4>{{ widget.title }}</h4>
                <div class="widget-actions">
                  <button @click="openConfigPanel(widget)" class="config-btn">⚙️</button>
                  <button @click="removeWidget(widget.id)" class="remove-btn">✕</button>
                </div>
              </div>
              
              <!-- Render different widget types -->
              <div class="widget-content">
                <component
                  :is="getWidgetComponent(widget.type)"
                  :data="filteredData"
                  :config="widget.config"
                  :filters="activeFilters"
                  @filter-change="handleFilterChange"
                />
              </div>
            </div>
          </grid-item>
        </grid-layout>
        
        <div v-else class="empty-state">
          <p>Create a new dashboard or select an existing one</p>
        </div>
      </main>

      <!-- Configuration Panel -->
      <aside v-if="showConfigPanel" class="config-panel">
        <h3>Widget Configuration</h3>
        <form @submit.prevent="saveWidgetConfig">
          <div class="form-group">
            <label>Title</label>
            <input v-model="configuringWidget.title" type="text" />
          </div>
          
          <div class="form-group" v-if="configuringWidget.type === 'chart'">
            <label>Chart Type</label>
            <select v-model="configuringWidget.config.chartType">
              <option value="bar">Bar Chart</option>
              <option value="line">Line Chart</option>
              <option value="pie">Pie Chart</option>
            </select>
          </div>
          
          <div class="form-group" v-if="configuringWidget.type === 'kpi'">
            <label>Metric Field</label>
            <select v-model="configuringWidget.config.metricField">
              <option v-for="field in dataFields" :key="field" :value="field">
                {{ field }}
              </option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Data Filter</label>
            <input v-model="configuringWidget.config.filter" placeholder="e.g., category=Tech" />
          </div>
          
          <div class="form-actions">
            <button type="button" @click="closeConfigPanel" class="btn-secondary">Cancel</button>
            <button type="submit" class="btn-primary">Save</button>
          </div>
        </form>
      </aside>
    </div>
  </div>
</template>

<script>
import { GridLayout, GridItem } from 'vue-grid-layout'
import { v4 as uuidv4 } from 'uuid'
import localforage from 'localforage'

// Widget Components (simplified for this example)
const ChartWidget = {
  props: ['data', 'config'],
  template: `<div class="chart-placeholder">Chart: {{ config.chartType }}</div>`
}

const TableWidget = {
  props: ['data', 'config'],
  template: `
    <div class="table-widget">
      <table style="border-collapse: collapse; width: 100%; border: 1px solid #ddd;">
        <thead>
          <tr><th v-for="key in Object.keys(data[0] || {})">{{ key }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in data.slice(0, 5)">
            <td v-for="key in Object.keys(data[0] || {})">{{ item[key] }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `
}

const KpiWidget = {
  props: ['data', 'config'],
  computed: {
    value() {
      if (!this.data.length) return 0
      const field = this.config.metricField
      return this.data.reduce((sum, item) => sum + (parseFloat(item[field]) || 0), 0)
    }
  },
  template: `<div class="kpi-widget"><div class="value">{{ value.toFixed(2) }}</div></div>`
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
      dashboards: [],
      currentDashboardId: null,
      showConfigPanel: false,
      configuringWidget: null,
      draggedWidgetType: null,
      activeFilters: {},
      dataset: [],
      
      widgetTypes: [
        { type: 'chart', label: 'Chart', icon: '📊' },
        { type: 'table', label: 'Table', icon: '📋' },
        { type: 'kpi', label: 'KPI Metric', icon: '📈' }
      ]
    }
  },
  computed: {
    currentDashboard() {
      return this.dashboards.find(d => d.id === this.currentDashboardId) || null
    },
    filteredData() {
      // Apply active filters to dataset
      return this.dataset.filter(item => {
        return Object.entries(this.activeFilters).every(([key, value]) => {
          return !value || item[key] === value
        })
      })
    },
    dataFields() {
      if (!this.dataset.length) return []
      return Object.keys(this.dataset[0])
    }
  },
  async created() {
    await this.loadDashboards()
    if (this.dashboards.length > 0) {
      this.currentDashboardId = this.dashboards[0].id
    }
  },
  methods: {
    async loadDashboards() {
      try {
        this.dashboards = (await localforage.getItem('dashboards')) || []
      } catch (error) {
        console.error('Error loading dashboards:', error)
        this.dashboards = []
      }
    },
    
    async saveDashboards() {
      try {
        await localforage.setItem('dashboards', this.dashboards)
      } catch (error) {
        console.error('Error saving dashboards:', error)
      }
    },
    
    createNewDashboard() {
      const newDashboard = {
        id: uuidv4(),
        name: `Dashboard ${this.dashboards.length + 1}`,
        layout: [],
        widgets: []
      }
      this.dashboards.push(newDashboard)
      this.currentDashboardId = newDashboard.id
      this.saveDashboards()
    },
    
    cloneCurrentDashboard() {
      if (!this.currentDashboard) return
      
      const cloned = JSON.parse(JSON.stringify(this.currentDashboard))
      cloned.id = uuidv4()
      cloned.name = `${cloned.name} Copy`
      this.dashboards.push(cloned)
      this.currentDashboardId = cloned.id
      this.saveDashboards()
    },
    
    switchDashboard() {
      // Dashboard switching handled by computed property
    },
    
    onDragStart(event, widgetType) {
      this.draggedWidgetType = widgetType
      event.dataTransfer.effectAllowed = 'copy'
    },
    
    onDragOver(event) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    },
    
    onDrop(event) {
      event.preventDefault()
      if (!this.draggedWidgetType || !this.currentDashboard) return
      
      const rect = event.currentTarget.getBoundingClientRect()
      const x = Math.floor(((event.clientX - rect.left) / rect.width) * 12)
      const y = Math.floor(((event.clientY - rect.top) / rect.height) * 10)
      
      const newWidget = {
        id: uuidv4(),
        type: this.draggedWidgetType,
        title: this.getDefaultTitle(this.draggedWidgetType),
        x: Math.max(0, x),
        y: Math.max(0, y),
        w: 4,
        h: 3,
        config: this.getDefaultConfig(this.draggedWidgetType)
      }
      
      this.currentDashboard.widgets.push(newWidget)
      this.updateLayout()
      this.saveDashboards()
    },
    
    getDefaultTitle(type) {
      const titles = {
        chart: 'New Chart',
        table: 'Data Table',
        kpi: 'KPI Metric'
      }
      return titles[type] || 'New Widget'
    },
    
    getDefaultConfig(type) {
      const configs = {
        chart: { chartType: 'bar' },
        table: {},
        kpi: { metricField: '' }
      }
      return configs[type] || {}
    },
    
    updateLayout() {
      if (!this.currentDashboard) return
      
      this.currentDashboard.layout = this.currentDashboard.widgets.map(widget => ({
        x: widget.x,
        y: widget.y,
        w: widget.w,
        h: widget.h,
        i: widget.id
      }))
    },
    
    handleWidgetMove(i, x, y) {
      const widget = this.currentDashboard.widgets.find(w => w.id === i)
      if (widget) {
        widget.x = x
        widget.y = y
        this.updateLayout()
        this.saveDashboards()
      }
    },
    
    handleWidgetResize(i, w, h) {
      const widget = this.currentDashboard.widgets.find(w => w.id === i)
      if (widget) {
        widget.w = w
        widget.h = h
        this.updateLayout()
        this.saveDashboards()
      }
    },
    
    openConfigPanel(widget) {
      this.configuringWidget = JSON.parse(JSON.stringify(widget))
      this.showConfigPanel = true
    },
    
    closeConfigPanel() {
      this.showConfigPanel = false
      this.configuringWidget = null
    },
    
    saveWidgetConfig() {
      const index = this.currentDashboard.widgets.findIndex(
        w => w.id === this.configuringWidget.id
      )
      if (index !== -1) {
        this.currentDashboard.widgets[index] = this.configuringWidget
        this.updateLayout()
        this.saveDashboards()
      }
      this.closeConfigPanel()
    },
    
    removeWidget(widgetId) {
      if (!this.currentDashboard) return
      this.currentDashboard.widgets = this.currentDashboard.widgets.filter(
        w => w.id !== widgetId
      )
      this.updateLayout()
      this.saveDashboards()
    },
    
    getWidgetComponent(type) {
      const components = {
        chart: 'ChartWidget',
        table: 'TableWidget',
        kpi: 'KpiWidget'
      }
      return components[type] || 'div'
    },
    
    handleFilterChange(filterKey, value) {
      this.$set(this.activeFilters, filterKey, value)
    },
    
    loadMockData() {
      // Mock dataset
      this.dataset = [
        { id: 1, name: 'Product A', category: 'Electronics', sales: 1200, date: '2023-01-15' },
        { id: 2, name: 'Product B', category: 'Clothing', sales: 800, date: '2023-01-16' },
        { id: 3, name: 'Product C', category: 'Electronics', sales: 1500, date: '2023-01-17' },
        { id: 4, name: 'Product D', category: 'Home', sales: 600, date: '2023-01-18' },
        { id: 5, name: 'Product E', category: 'Clothing', sales: 900, date: '2023-01-19' }
      ]
    },
    
    handleFileUpload(event) {
      const file = event.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          if (file.name.endsWith('.json')) {
            this.dataset = JSON.parse(e.target.result)
          } else if (file.name.endsWith('.csv')) {
            this.dataset = this.csvToArray(e.target.result)
          }
        } catch (error) {
          console.error('Error parsing file:', error)
        }
      }
      reader.readAsText(file)
    },
    
    csvToArray(csv) {
      const lines = csv.split('\n')
      const headers = lines[0].split(',').map(h => h.trim())
      return lines.slice(1).map(line => {
        const values = line.split(',')
        const obj = {}
        headers.forEach((header, i) => {
          obj[header] = values[i]?.trim() || ''
        })
        return obj
      }).filter(obj => Object.values(obj).some(v => v))
    },
    
    exportDashboard(format) {
      if (!this.currentDashboard) return
      
      if (format === 'json') {
        const dataStr = JSON.stringify(this.currentDashboard, null, 2)
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
        const exportFileDefaultName = `${this.currentDashboard.name}.json`
        
        const linkElement = document.createElement('a')
        linkElement.setAttribute('href', dataUri)
        linkElement.setAttribute('download', exportFileDefaultName)
        linkElement.click()
      } else if (format === 'png') {
        // In a real app, you would use html2canvas or similar
        alert('PNG export would be implemented with html2canvas in a real application')
      }
    }
  }
}
</script>

<style scoped>
.dashboard-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  z-index: 10;
}

.dashboard-header h1 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.controls {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-small {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-primary {
  background: #42b983;
  color: white;
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
}

.btn-small {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.btn-primary:hover {
  background: #359c6d;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.dashboard-selector {
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.widget-library, .config-panel {
  width: 250px;
  background: #f8f9fa;
  padding: 1.5rem;
  border-right: 1px solid #e0e0e0;
  overflow-y: auto;
  transition: all 0.3s ease;
}

.widget-library h3, .config-panel h3 {
  margin-top: 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.widget-item {
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background: white;
  border: 1px dashed #ccc;
  border-radius: 4px;
  cursor: grab;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.widget-item:hover {
  background: #e9f7fe;
  border-color: #42b983;
}

.widget-item i {
  font-size: 1.2rem;
}

.data-controls {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1rem;
}

.file-input {
  display: none;
}

.dashboard-canvas {
  flex: 1;
  padding: 1.5rem;
  overflow: auto;
  background: #f0f2f5;
  position: relative;
}

.empty-state {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  color: #999;
  font-size: 1.2rem;
}

.vue-grid-layout {
  height: 100%;
}

.vue-grid-item {
  transition: all 0.3s ease;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.widget-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: white;
}

.widget-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background: #f8f9fa;
  border-bottom: 1px solid #eee;
}

.widget-header h4 {
  margin: 0;
  font-size: 0.9rem;
  color: #2c3e50;
}

.widget-actions {
  display: flex;
  gap: 0.25rem;
}

.config-btn, .remove-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  padding: 0.25rem;
  border-radius: 3px;
}

.config-btn:hover {
  background: #e9f7fe;
}

.remove-btn:hover {
  background: #ffebee;
}

.widget-content {
  flex: 1;
  padding: 1rem;
  overflow: auto;
}

.chart-placeholder, .table-widget, .kpi-widget {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
}

.kpi-widget .value {
  font-size: 2rem;
  font-weight: bold;
  color: #42b983;
}

.table-widget table {
  width: 100%;
  border-collapse: collapse;
}

.table-widget th, .table-widget td {
  padding: 0.5rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.table-widget th {
  background: #f8f9fa;
  font-weight: 600;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.25rem;
  font-weight: 500;
  color: #333;
}

.form-group input, .form-group select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.9rem;
}

.form-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

@media (max-width: 768px) {
  .main-content {
    flex-direction: column;
  }
  
  .widget-library, .config-panel {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #e0e0e0;
  }
  
  .dashboard-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }
  
  .controls {
    width: 100%;
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
