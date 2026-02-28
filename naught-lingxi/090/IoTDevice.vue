<template>
  <div class="iot-dashboard">
    <header class="dashboard-header">
      <h1>IoT设备监控仪表板</h1>
      <div class="controls">
        <button @click="addDevice" class="btn btn-primary">添加设备</button>
        <button @click="toggleAutoUpdate" class="btn btn-secondary">
          {{ autoUpdate ? '停止更新' : '开始更新' }}
        </button>
      </div>
    </header>

    <div class="dashboard-content">
      <!-- 设备分组筛选器 -->
      <div class="filter-section">
        <label>按位置分组:</label>
        <select v-model="selectedLocation" @change="filterDevices">
          <option value="">全部位置</option>
          <option v-for="location in locations" :key="location" :value="location">
            {{ location }}
          </option>
        </select>
      </div>

      <!-- 设备状态卡片 -->
      <div class="devices-grid">
        <div 
          v-for="device in filteredDevices" 
          :key="device.id"
          class="device-card"
          :class="{ 'offline': !device.connected }"
        >
          <div class="device-header">
            <h3>{{ device.name }}</h3>
            <span :class="['status-badge', { 'online': device.connected, 'offline': !device.connected }]">
              {{ device.connected ? '在线' : '离线' }}
            </span>
          </div>
          
          <div class="device-metrics">
            <div class="metric-item">
              <label>温度</label>
              <div class="metric-value" :class="getAlertClass(device.metrics.temperature)">
                {{ device.metrics.temperature }}°C
              </div>
            </div>
            
            <div class="metric-item">
              <label>湿度</label>
              <div class="metric-value" :class="getAlertClass(device.metrics.humidity)">
                {{ device.metrics.humidity }}%
              </div>
            </div>
            
            <div class="metric-item">
              <label>网络状态</label>
              <div class="metric-value">{{ device.network }}</div>
            </div>
          </div>

          <!-- 实时图表 -->
          <div class="chart-container">
            <canvas ref="chartCanvas" width="200" height="100"></canvas>
          </div>

          <!-- 警报信息 -->
          <div v-if="device.alerts.length" class="alerts-section">
            <div 
              v-for="alert in device.alerts" 
              :key="alert.id"
              class="alert-item"
              :class="alert.level"
            >
              {{ alert.message }}
            </div>
          </div>

          <div class="device-actions">
            <button 
              @click="removeDevice(device.id)" 
              class="btn btn-danger btn-sm"
            >
              删除
            </button>
            <button 
              @click="simulateDisconnect(device.id)" 
              class="btn btn-warning btn-sm"
            >
              模拟断开
            </button>
          </div>
        </div>
      </div>

      <!-- 历史数据视图 -->
      <div class="historical-data-section">
        <h2>历史数据</h2>
        <div class="historical-controls">
          <select v-model="selectedHistoricalDevice" @change="loadHistoricalData">
            <option value="">选择设备</option>
            <option v-for="device in devices" :key="device.id" :value="device.id">
              {{ device.name }}
            </option>
          </select>
          <select v-model="timeRange" @change="loadHistoricalData">
            <option value="1h">最近1小时</option>
            <option value="6h">最近6小时</option>
            <option value="24h">最近24小时</option>
          </select>
        </div>
        <div class="historical-chart">
          <canvas ref="historicalChartCanvas" width="400" height="200"></canvas>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import Chart from 'chart.js/auto'

export default {
  name: 'IoTDeviceMonitor',
  data() {
    return {
      devices: [],
      locations: ['北京', '上海', '广州', '深圳', '杭州'],
      selectedLocation: '',
      autoUpdate: true,
      selectedHistoricalDevice: '',
      timeRange: '1h',
      chartInstances: new Map(),
      historicalChartInstance: null
    }
  },
  computed: {
    filteredDevices() {
      if (!this.selectedLocation) return this.devices
      return this.devices.filter(device => device.location === this.selectedLocation)
    }
  },
  mounted() {
    this.initDevices()
    this.startAutoUpdate()
  },
  beforeUnmount() {
    this.stopAutoUpdate()
  },
  methods: {
    initDevices() {
      // 初始化设备数据
      this.devices = [
        {
          id: '1',
          name: '温湿度传感器-001',
          location: '北京',
          connected: true,
          network: 'WiFi',
          metrics: {
            temperature: 22.5,
            humidity: 65
          },
          alerts: [],
          alertThresholds: {
            temperature: { high: 30, low: 10 },
            humidity: { high: 80, low: 30 }
          }
        },
        {
          id: '2',
          name: '门禁控制器-002',
          location: '上海',
          connected: true,
          network: '4G',
          metrics: {
            temperature: 25.3,
            humidity: 58
          },
          alerts: [],
          alertThresholds: {
            temperature: { high: 35, low: 15 },
            humidity: { high: 85, low: 25 }
          }
        },
        {
          id: '3',
          name: '环境监测器-003',
          location: '广州',
          connected: false,
          network: 'WiFi',
          metrics: {
            temperature: 28.7,
            humidity: 72
          },
          alerts: [],
          alertThresholds: {
            temperature: { high: 32, low: 12 },
            humidity: { high: 78, low: 28 }
          }
        }
      ]
      
      // 初始化图表
      this.$nextTick(() => {
        this.updateAllCharts()
      })
    },
    
    addDevice() {
      const newDevice = {
        id: Date.now().toString(),
        name: `新设备-${this.devices.length + 1}`,
        location: this.locations[Math.floor(Math.random() * this.locations.length)],
        connected: true,
        network: ['WiFi', '4G', '以太网'][Math.floor(Math.random() * 3)],
        metrics: {
          temperature: Math.floor(Math.random() * 30) + 10,
          humidity: Math.floor(Math.random() * 50) + 30
        },
        alerts: [],
        alertThresholds: {
          temperature: { high: 30, low: 10 },
          humidity: { high: 80, low: 30 }
        }
      }
      
      this.devices.push(newDevice)
      this.updateAllCharts()
    },
    
    removeDevice(deviceId) {
      const index = this.devices.findIndex(device => device.id === deviceId)
      if (index !== -1) {
        this.devices.splice(index, 1)
        // 清除对应图表实例
        this.chartInstances.delete(deviceId)
        this.updateAllCharts()
      }
    },
    
    simulateDisconnect(deviceId) {
      const device = this.devices.find(d => d.id === deviceId)
      if (device) {
        device.connected = !device.connected
        if (!device.connected) {
          device.network = '断开'
        } else {
          device.network = ['WiFi', '4G', '以太网'][Math.floor(Math.random() * 3)]
        }
      }
    },
    
    filterDevices() {
      // 筛选逻辑已在计算属性中实现
    },
    
    updateAllCharts() {
      this.devices.forEach(device => {
        this.updateChart(device.id)
      })
      
      if (this.selectedHistoricalDevice) {
        this.loadHistoricalData()
      }
    },
    
    updateChart(deviceId) {
      const device = this.devices.find(d => d.id === deviceId)
      if (!device || !this.$refs.chartCanvas) return
      
      const canvas = this.$refs.chartCanvas
      const ctx = canvas.getContext('2d')
      
      // 创建图表数据
      const data = {
        labels: ['00:00', '06:00', '12:00', '18:00'],
        datasets: [{
          label: '温度',
          data: [20, 22, 25, device.metrics.temperature],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true
        }]
      }
      
      // 如果已有图表实例，先销毁
      if (this.chartInstances.has(deviceId)) {
        this.chartInstances.get(deviceId).destroy()
      }
      
      // 创建新图表
      const chart = new Chart(ctx, {
        type: 'line',
        data: data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              display: false
            },
            x: {
              display: false
            }
          }
        }
      })
      
      this.chartInstances.set(deviceId, chart)
    },
    
    loadHistoricalData() {
      if (!this.selectedHistoricalDevice) return
      
      const device = this.devices.find(d => d.id === this.selectedHistoricalDevice)
      if (!device) return
      
      // 模拟历史数据
      const timePoints = this.getTimePoints(this.timeRange)
      const temperatureData = timePoints.map(() => 
        device.metrics.temperature + (Math.random() - 0.5) * 10
      )
      
      const data = {
        labels: timePoints,
        datasets: [{
          label: '温度历史',
          data: temperatureData,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          tension: 0.4,
          fill: true
        }]
      }
      
      // 销毁旧图表
      if (this.historicalChartInstance) {
        this.historicalChartInstance.destroy()
      }
      
      // 创建新图表
      const canvas = this.$refs.historicalChartCanvas
      const ctx = canvas.getContext('2d')
      
      this.historicalChartInstance = new Chart(ctx, {
        type: 'line',
        data: data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      })
    },
    
    getTimePoints(range) {
      const points = []
      const now = new Date()
      
      switch(range) {
        case '1h':
          for (let i = 11; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 30 * 60000)
            points.push(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
          }
          break
        case '6h':
          for (let i = 5; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 60 * 60000)
            points.push(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
          }
          break
        case '24h':
          for (let i = 23; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 60 * 60000)
            points.push(time.toLocaleTimeString([], { hour: '2-digit' }))
          }
          break
      }
      
      return points
    },
    
    getAlertClass(value) {
      if (value > 30) return 'high-alert'
      if (value < 10) return 'low-alert'
      return 'normal'
    },
    
    startAutoUpdate() {
      this.autoUpdateInterval = setInterval(() => {
        this.updateDeviceMetrics()
      }, 3000)
    },
    
    stopAutoUpdate() {
      if (this.autoUpdateInterval) {
        clearInterval(this.autoUpdateInterval)
      }
    },
    
    updateDeviceMetrics() {
      this.devices.forEach(device => {
        if (!device.connected) return
        
        // 模拟指标更新
        device.metrics.temperature = Math.max(10, Math.min(40, 
          device.metrics.temperature + (Math.random() - 0.5) * 2))
        device.metrics.humidity = Math.max(30, Math.min(90, 
          device.metrics.humidity + (Math.random() - 0.5) * 3))
        
        // 检查警报
        this.checkAlerts(device)
      })
      
      this.updateAllCharts()
    },
    
    checkAlerts(device) {
      device.alerts = []
      
      const temp = device.metrics.temperature
      const humidity = device.metrics.humidity
      
      if (temp > device.alertThresholds.temperature.high) {
        device.alerts.push({
          id: Date.now(),
          level: 'high',
          message: `温度过高: ${temp.toFixed(1)}°C`
        })
      } else if (temp < device.alertThresholds.temperature.low) {
        device.alerts.push({
          id: Date.now(),
          level: 'low',
          message: `温度过低: ${temp.toFixed(1)}°C`
        })
      }
      
      if (humidity > device.alertThresholds.humidity.high) {
        device.alerts.push({
          id: Date.now(),
          level: 'high',
          message: `湿度过高: ${humidity.toFixed(1)}%`
        })
      } else if (humidity < device.alertThresholds.humidity.low) {
        device.alerts.push({
          id: Date.now(),
          level: 'low',
          message: `湿度过低: ${humidity.toFixed(1)}%`
        })
      }
    },
    
    toggleAutoUpdate() {
      this.autoUpdate = !this.autoUpdate
      if (this.autoUpdate) {
        this.startAutoUpdate()
      } else {
        this.stopAutoUpdate()
      }
    }
  }
}
</script>

<style scoped>
.iot-dashboard {
  padding: 20px;
  font-family: 'Arial', sans-serif;
  background-color: #f5f5f5;
  min-height: 100vh;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ddd;
}

.dashboard-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  background: white;
  border-radius: 5px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.filter-section select {
  padding: 5px;
  border: 1px solid #ccc;
  border-radius: 3px;
}

.devices-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.device-card {
  background: white;
  border-radius: 8px;
  padding: 15px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: all 0.3s ease;
}

.device-card.offline {
  opacity: 0.7;
  border: 2px solid #ef4444;
}

.device-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.device-header h3 {
  margin: 0;
  color: #333;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.status-badge.online {
  background-color: #10b981;
  color: white;
}

.status-badge.offline {
  background-color: #ef4444;
  color: white;
}

.device-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 15px;
}

.metric-item {
  text-align: center;
}

.metric-item label {
  display: block;
  font-size: 12px;
  color: #666;
  margin-bottom: 5px;
}

.metric-value {
  font-size: 16px;
  font-weight: bold;
}

.metric-value.high-alert {
  color: #ef4444;
}

.metric-value.low-alert {
  color: #3b82f6;
}

.metric-value.normal {
  color: #333;
}

.chart-container {
  height: 100px;
  margin-bottom: 10px;
}

.alerts-section {
  margin-bottom: 10px;
}

.alert-item {
  padding: 5px;
  border-radius: 3px;
  font-size: 12px;
  margin-bottom: 3px;
}

.alert-item.high {
  background-color: #fee2e2;
  color: #dc2626;
  border-left: 3px solid #dc2626;
}

.alert-item.low {
  background-color: #dbeafe;
  color: #2563eb;
  border-left: 3px solid #2563eb;
}

.device-actions {
  display: flex;
  gap: 5px;
  justify-content: flex-end;
}

.btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.btn-primary {
  background-color: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background-color: #2563eb;
}

.btn-secondary {
  background-color: #6b7280;
  color: white;
}

.btn-secondary:hover {
  background-color: #4b5563;
}

.btn-danger {
  background-color: #ef4444;
  color: white;
}

.btn-danger:hover {
  background-color: #dc2626;
}

.btn-warning {
  background-color: #f59e0b;
  color: white;
}

.btn-warning:hover {
  background-color: #d97706;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 10px;
}

.historical-data-section {
  background: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.historical-controls {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.historical-controls select {
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.historical-chart {
  height: 200px;
}
</style>
