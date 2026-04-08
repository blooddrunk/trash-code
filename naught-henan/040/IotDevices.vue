<!--
CSWID-2026-00S4PS
-->
<template>
  <div class="iot-dashboard">
    <!-- Header -->
    <header class="dashboard-header">
      <h1>IoT Device Monitoring</h1>
      <div class="header-controls">
        <button @click="addDevice" class="btn-primary">Add Device</button>
        <button @click="toggleNetwork" :class="networkStatusClass">
          {{ isOnline ? 'Online' : 'Offline' }}
        </button>
      </div>
    </header>

    <!-- Main Content -->
    <div class="dashboard-content">
      <!-- Sidebar - Device List -->
      <aside class="device-sidebar">
        <div class="sidebar-header">
          <h2>Devices</h2>
          <div class="group-selector">
            <label>Group by:</label>
            <select v-model="groupBy">
              <option value="location">Location</option>
              <option value="type">Type</option>
            </select>
          </div>
        </div>

        <div class="device-groups">
          <div 
            v-for="(group, groupName) in groupedDevices" 
            :key="groupName"
            class="device-group"
          >
            <h3>{{ groupName }}</h3>
            <ul class="device-list">
              <li 
                v-for="device in group" 
                :key="device.id"
                :class="{ active: selectedDevice?.id === device.id }"
                @click="selectDevice(device)"
              >
                <div class="device-status-indicator" :class="device.status"></div>
                <span class="device-name">{{ device.name }}</span>
                <span class="device-metric">{{ device.metrics.temperature }}°C</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      <!-- Main Panel -->
      <main class="main-panel">
        <!-- Device Detail View -->
        <div v-if="selectedDevice" class="device-detail">
          <div class="device-header">
            <h2>{{ selectedDevice.name }}</h2>
            <div class="device-status-badge" :class="selectedDevice.status">
              {{ selectedDevice.status.toUpperCase() }}
            </div>
          </div>

          <!-- Metrics Cards -->
          <div class="metrics-grid">
            <div class="metric-card" v-for="(value, key) in selectedDevice.metrics" :key="key">
              <h3>{{ formatMetricName(key) }}</h3>
              <div class="metric-value" :class="getMetricClass(key, value)">
                {{ formatMetricValue(key, value) }}
              </div>
              <div class="metric-chart">
                <canvas :ref="`chart-${selectedDevice.id}-${key}`" height="60"></canvas>
              </div>
            </div>
          </div>

          <!-- Detailed Charts -->
          <div class="charts-section">
            <h3>Historical Data</h3>
            <div class="chart-container">
              <canvas ref="historyChart" height="300"></canvas>
            </div>
          </div>

          <!-- Alerts Section -->
          <div class="alerts-section">
            <h3>Alerts & Thresholds</h3>
            <div class="threshold-controls">
              <div class="threshold-input">
                <label>Temperature Max (°C):</label>
                <input type="number" v-model.number="selectedDevice.thresholds.temperature.max">
              </div>
              <div class="threshold-input">
                <label>Humidity Max (%):</label>
                <input type="number" v-model.number="selectedDevice.thresholds.humidity.max">
              </div>
            </div>
            <div class="active-alerts" v-if="selectedDevice.alerts.length">
              <div 
                v-for="alert in selectedDevice.alerts" 
                :key="alert.id"
                class="alert-item"
                :class="alert.severity"
              >
                <span class="alert-message">{{ alert.message }}</span>
                <span class="alert-time">{{ formatTime(alert.timestamp) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Welcome Message -->
        <div v-else class="welcome-message">
          <h2>Select a device to monitor</h2>
          <p>Choose a device from the sidebar to view detailed metrics and analytics</p>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue'
import Chart from 'chart.js/auto'

export default {
  name: 'IoTDeviceMonitoring',
  setup() {
    // Reactive state
    const devices = ref([])
    const selectedDevice = ref(null)
    const groupBy = ref('location')
    const isOnline = ref(true)
    const charts = ref({})

    // Load devices from IndexedDB
    const loadDevices = async () => {
      try {
        const db = await openDB()
        const storedDevices = await db.getAll('devices')
        if (storedDevices.length > 0) {
          devices.value = storedDevices
        } else {
          // Initialize with sample devices
          initializeSampleDevices()
        }
      } catch (error) {
        console.error('Error loading devices:', error)
        initializeSampleDevices()
      }
    }

    // Initialize sample devices
    const initializeSampleDevices = () => {
      devices.value = [
        {
          id: 'device-1',
          name: 'Server Room Sensor',
          location: 'Data Center A',
          type: 'Temperature',
          status: 'online',
          metrics: {
            temperature: 23.5,
            humidity: 45,
            pressure: 1013.25
          },
          thresholds: {
            temperature: { min: 10, max: 30 },
            humidity: { min: 30, max: 60 }
          },
          alerts: [],
          history: []
        },
        {
          id: 'device-2',
          name: 'Warehouse Monitor',
          location: 'Storage B',
          type: 'Humidity',
          status: 'online',
          metrics: {
            temperature: 18.2,
            humidity: 55,
            pressure: 1012.10
          },
          thresholds: {
            temperature: { min: 15, max: 25 },
            humidity: { min: 40, max: 70 }
          },
          alerts: [],
          history: []
        }
      ]
      saveDevices()
    }

    // Save devices to IndexedDB
    const saveDevices = async () => {
      try {
        const db = await openDB()
        for (const device of devices.value) {
          await db.put('devices', device)
        }
      } catch (error) {
        console.error('Error saving devices:', error)
      }
    }

    // Open IndexedDB
    const openDB = () => {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open('IoTMonitorDB', 1)
        
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          if (!db.objectStoreNames.contains('devices')) {
            db.createObjectStore('devices', { keyPath: 'id' })
          }
        }
      })
    }

    // Group devices based on selection
    const groupedDevices = computed(() => {
      const groups = {}
      devices.value.forEach(device => {
        const key = device[groupBy.value] || 'Unknown'
        if (!groups[key]) groups[key] = []
        groups[key].push(device)
      })
      return groups
    })

    // Add new device
    const addDevice = () => {
      const newDevice = {
        id: `device-${Date.now()}`,
        name: `New Device ${devices.value.length + 1}`,
        location: 'New Location',
        type: 'Generic',
        status: isOnline.value ? 'online' : 'offline',
        metrics: {
          temperature: Math.random() * 30 + 10,
          humidity: Math.random() * 50 + 30,
          pressure: Math.random() * 20 + 1000
        },
        thresholds: {
          temperature: { min: 10, max: 30 },
          humidity: { min: 30, max: 60 }
        },
        alerts: [],
        history: []
      }
      devices.value.push(newDevice)
      saveDevices()
    }

    // Remove device
    const removeDevice = (deviceId) => {
      devices.value = devices.value.filter(d => d.id !== deviceId)
      if (selectedDevice.value?.id === deviceId) {
        selectedDevice.value = null
      }
      saveDevices()
    }

    // Select device
    const selectDevice = (device) => {
      selectedDevice.value = device
      nextTick(() => {
        initializeCharts()
      })
    }

    // Toggle network status
    const toggleNetwork = () => {
      isOnline.value = !isOnline.value
      devices.value.forEach(device => {
        device.status = isOnline.value ? 'online' : 'offline'
      })
    }

    // Network status class
    const networkStatusClass = computed(() => {
      return {
        'btn-network': true,
        'online': isOnline.value,
        'offline': !isOnline.value
      }
    })

    // Format metric name
    const formatMetricName = (name) => {
      return name.charAt(0).toUpperCase() + name.slice(1)
    }

    // Format metric value
    const formatMetricValue = (name, value) => {
      switch (name) {
        case 'temperature': return `${value.toFixed(1)} °C`
        case 'humidity': return `${value.toFixed(0)} %`
        case 'pressure': return `${value.toFixed(2)} hPa`
        default: return value
      }
    }

    // Get metric class for styling
    const getMetricClass = (name, value) => {
      if (!selectedDevice.value?.thresholds[name]) return ''
      
      const threshold = selectedDevice.value.thresholds[name]
      if (value > threshold.max || value < threshold.min) {
        return 'critical'
      } else if (
        value > threshold.max * 0.9 || 
        value < threshold.min * 1.1
      ) {
        return 'warning'
      }
      return 'normal'
    }

    // Format time
    const formatTime = (timestamp) => {
      return new Date(timestamp).toLocaleTimeString()
    }

    // Initialize charts
    const initializeCharts = () => {
      if (!selectedDevice.value) return

      // Destroy existing charts
      Object.values(charts.value).forEach(chart => {
        if (chart) chart.destroy()
      })
      charts.value = {}

      // Create metric charts
      Object.keys(selectedDevice.value.metrics).forEach(metric => {
        const canvas = document.querySelector(`[ref="chart-${selectedDevice.value.id}-${metric}"]`)
        if (canvas) {
          const ctx = canvas.getContext('2d')
          charts.value[`${selectedDevice.value.id}-${metric}`] = new Chart(ctx, {
            type: 'line',
            data: {
              labels: Array(10).fill('').map((_, i) => i.toString()),
              datasets: [{
                data: Array(10).fill(0),
                borderColor: getMetricColor(metric),
                backgroundColor: getMetricColor(metric) + '20',
                tension: 0.4,
                fill: true
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false }
              },
              scales: {
                x: { display: false },
                y: { display: false }
              }
            }
          })
        }
      })

      // Create history chart
      const historyCanvas = document.querySelector('[ref="historyChart"]')
      if (historyCanvas) {
        const ctx = historyCanvas.getContext('2d')
        charts.value.history = new Chart(ctx, {
          type: 'line',
          data: {
            labels: [],
            datasets: [
              {
                label: 'Temperature (°C)',
                data: [],
                borderColor: '#FF6384',
                backgroundColor: '#FF6384' + '20',
                tension: 0.4,
                fill: true
              },
              {
                label: 'Humidity (%)',
                data: [],
                borderColor: '#36A2EB',
                backgroundColor: '#36A2EB' + '20',
                tension: 0.4,
                fill: true
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                beginAtZero: true
              }
            }
          }
        })
      }
    }

    // Get color for metric
    const getMetricColor = (metric) => {
      const colors = {
        temperature: '#FF6384',
        humidity: '#36A2EB',
        pressure: '#FFCE56'
      }
      return colors[metric] || '#4BC0C0'
    }

    // Update charts with new data
    const updateCharts = () => {
      if (!selectedDevice.value) return

      Object.keys(selectedDevice.value.metrics).forEach(metric => {
        const chartKey = `${selectedDevice.value.id}-${metric}`
        const chart = charts.value[chartKey]
        if (chart) {
          const dataset = chart.data.datasets[0]
          
          // Add new data point
          dataset.data.push(selectedDevice.value.metrics[metric])
          
          // Remove old data point if more than 10
          if (dataset.data.length > 10) {
            dataset.data.shift()
          }
          
          chart.update()
        }
      })

      // Update history chart
      const historyChart = charts.value.history
      if (historyChart && selectedDevice.value.history.length > 0) {
        const latestHistory = selectedDevice.value.history.slice(-20)
        historyChart.data.labels = latestHistory.map(h => 
          new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        )
        historyChart.data.datasets[0].data = latestHistory.map(h => h.temperature)
        historyChart.data.datasets[1].data = latestHistory.map(h => h.humidity)
        historyChart.update()
      }
    }

    // Simulate device metrics
    const simulateMetrics = () => {
      devices.value.forEach(device => {
        if (device.status === 'online') {
          // Store previous values for smooth animation
          const previousMetrics = { ...device.metrics }
          
          // Update metrics with random variations
          Object.keys(device.metrics).forEach(metric => {
            const variation = (Math.random() - 0.5) * 2
            device.metrics[metric] = parseFloat(
              (previousMetrics[metric] + variation).toFixed(2)
            )
          })

          // Check for alerts
          checkAlerts(device, previousMetrics)

          // Add to history
          device.history.push({
            timestamp: Date.now(),
            ...device.metrics
          })

          // Keep only last 100 history points
          if (device.history.length > 100) {
            device.history.shift()
          }
        }
      })

      // Update charts if device is selected
      if (selectedDevice.value) {
        updateCharts()
      }

      // Save to database
      saveDevices()
    }

    // Check for alerts
    const checkAlerts = (device, previousMetrics) => {
      Object.keys(device.metrics).forEach(metric => {
        const current = device.metrics[metric]
        const previous = previousMetrics[metric]
        const threshold = device.thresholds[metric]

        if (threshold) {
          // Check high threshold
          if (current > threshold.max && previous <= threshold.max) {
            device.alerts.unshift({
              id: `alert-${Date.now()}`,
              message: `${formatMetricName(metric)} exceeded maximum threshold (${threshold.max})`,
              severity: 'high',
              timestamp: Date.now()
            })
          }
          // Check low threshold
          else if (current < threshold.min && previous >= threshold.min) {
            device.alerts.unshift({
              id: `alert-${Date.now()}`,
              message: `${formatMetricName(metric)} below minimum threshold (${threshold.min})`,
              severity: 'high',
              timestamp: Date.now()
            })
          }
        }
      })

      // Keep only last 10 alerts
      if (device.alerts.length > 10) {
        device.alerts = device.alerts.slice(0, 10)
      }
    }

    // Animation frame for smooth updates
    let animationFrameId
    const animateMetrics = () => {
      simulateMetrics()
      animationFrameId = requestAnimationFrame(animateMetrics)
    }

    // Lifecycle hooks
    onMounted(async () => {
      await loadDevices()
      animateMetrics()
    })

    onBeforeUnmount(() => {
      cancelAnimationFrame(animationFrameId)
      // Destroy charts
      Object.values(charts.value).forEach(chart => {
        if (chart) chart.destroy()
      })
    })

    return {
      devices,
      selectedDevice,
      groupBy,
      isOnline,
      groupedDevices,
      networkStatusClass,
      addDevice,
      removeDevice,
      selectDevice,
      toggleNetwork,
      formatMetricName,
      formatMetricValue,
      getMetricClass,
      formatTime
    }
  }
}
</script>

<style scoped>
.iot-dashboard {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #0f172a;
  color: #e2e8f0;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #1e293b;
  border-bottom: 1px solid #334155;
}

.dashboard-header h1 {
  margin: 0;
  color: #60a5fa;
}

.header-controls {
  display: flex;
  gap: 1rem;
}

.btn-primary {
  background-color: #3b82f6;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary:hover {
  background-color: #2563eb;
}

.btn-network {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-network.online {
  background-color: #10b981;
  color: white;
}

.btn-network.offline {
  background-color: #ef4444;
  color: white;
}

.dashboard-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.device-sidebar {
  width: 300px;
  background-color: #1e293b;
  border-right: 1px solid #334155;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  padding: 1rem;
  border-bottom: 1px solid #334155;
}

.sidebar-header h2 {
  margin: 0 0 1rem 0;
  color: #93c5fd;
}

.group-selector {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.group-selector label {
  font-size: 0.875rem;
  color: #cbd5e1;
}

.group-selector select {
  padding: 0.5rem;
  border-radius: 0.375rem;
  background-color: #334155;
  color: white;
  border: 1px solid #475569;
}

.device-groups {
  flex: 1;
  overflow-y: auto;
}

.device-group {
  margin-bottom: 1rem;
}

.device-group h3 {
  padding: 0.5rem 1rem;
  margin: 0;
  background-color: #334155;
  color: #93c5fd;
  font-size: 0.875rem;
}

.device-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.device-list li {
  display: flex;
  align-items: center;
  padding: 0.75rem 1rem;
  cursor: pointer;
  border-bottom: 1px solid #334155;
  transition: background-color 0.2s;
}

.device-list li:hover {
  background-color: #334155;
}

.device-list li.active {
  background-color: #3b82f6;
}

.device-status-indicator {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  margin-right: 0.75rem;
}

.device-status-indicator.online {
  background-color: #10b981;
}

.device-status-indicator.offline {
  background-color: #ef4444;
}

.device-name {
  flex: 1;
}

.device-metric {
  font-size: 0.875rem;
  color: #94a3b8;
}

.main-panel {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.device-detail {
  max-width: 1200px;
  margin: 0 auto;
}

.device-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.device-header h2 {
  margin: 0;
  color: #60a5fa;
}

.device-status-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.device-status-badge.online {
  background-color: #10b981;
  color: white;
}

.device-status-badge.offline {
  background-color: #ef4444;
  color: white;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.metric-card {
  background-color: #1e293b;
  border-radius: 0.5rem;
  padding: 1.5rem;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  border: 1px solid #334155;
}

.metric-card h3 {
  margin: 0 0 1rem 0;
  color: #93c5fd;
  font-size: 1rem;
}

.metric-value {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 1rem;
  transition: color 0.3s;
}

.metric-value.normal {
  color: #10b981;
}

.metric-value.warning {
  color: #f59e0b;
}

.metric-value.critical {
  color: #ef4444;
}

.metric-chart {
  height: 60px;
}

.charts-section {
  background-color: #1e293b;
  border-radius: 0.5rem;
  padding: 1.5rem;
  margin-bottom: 2rem;
  border: 1px solid #334155;
}

.charts-section h3 {
  margin: 0 0 1rem 0;
  color: #93c5fd;
}

.chart-container {
  height: 300px;
}

.alerts-section {
  background-color: #1e293b;
  border-radius: 0.5rem;
  padding: 1.5rem;
  border: 1px solid #334155;
}

.alerts-section h3 {
  margin: 0 0 1rem 0;
  color: #93c5fd;
}

.threshold-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.threshold-input {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.threshold-input label {
  font-size: 0.875rem;
  color: #cbd5e1;
}

.threshold-input input {
  padding: 0.5rem;
  border-radius: 0.375rem;
  background-color: #334155;
  color: white;
  border: 1px solid #475569;
}

.active-alerts {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.alert-item {
  padding: 0.75rem;
  border-radius: 0.375rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alert-item.high {
  background-color: #fee2e2;
  border-left: 4px solid #ef4444;
}

.alert-item.medium {
  background-color: #fef3c7;
  border-left: 4px solid #f59e0b;
}

.alert-message {
  color: #1f2937;
}

.alert-time {
  font-size: 0.75rem;
  color: #6b7280;
}

.welcome-message {
  text-align: center;
  padding: 3rem;
  color: #94a3b8;
}

.welcome-message h2 {
  color: #60a5fa;
  margin-bottom: 1rem;
}

@media (max-width: 768px) {
  .dashboard-content {
    flex-direction: column;
  }
  
  .device-sidebar {
    width: 100%;
    height: auto;
  }
  
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
