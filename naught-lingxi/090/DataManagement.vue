<template>
  <div class="data-import-tool">
    <!-- Header -->
    <header class="tool-header">
      <h1>Data Import & Mapping Tool</h1>
      <div class="header-actions">
        <button @click="saveTemplate" class="btn-primary">Save Template</button>
        <button @click="loadTemplate" class="btn-secondary">Load Template</button>
      </div>
    </header>

    <!-- File Upload Section -->
    <section class="file-upload-section">
      <div 
        class="drop-zone"
        @dragover.prevent
        @drop.prevent="handleFileDrop"
        @click="$refs.fileInput.click()"
      >
        <input 
          type="file" 
          ref="fileInput" 
          @change="handleFileSelect" 
          accept=".csv,.json"
          style="display: none"
        />
        <div class="drop-content">
          <i class="upload-icon">📁</i>
          <p>Drag & drop your CSV or JSON file here</p>
          <p class="small">or click to browse</p>
        </div>
      </div>
    </section>

    <!-- Preview Table -->
    <section v-if="rawData.length" class="preview-section">
      <h2>Raw Data Preview</h2>
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="(header, index) in headers" :key="index">{{ header }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rowIndex) in previewRows" :key="rowIndex">
              <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Mapping Section -->
    <section v-if="rawData.length" class="mapping-section">
      <h2>Field Mapping</h2>
      <div class="mapping-container">
        <div class="source-fields">
          <h3>Source Fields</h3>
          <draggable 
            v-model="sourceFields" 
            :group="{ name: 'mapping', pull: 'clone', put: false }"
            :clone="cloneField"
            item-key="id"
          >
            <template #item="{ element }">
              <div 
                class="field-item source-field"
                :class="{ mapped: isMapped(element.id) }"
              >
                {{ element.name }}
              </div>
            </template>
          </draggable>
        </div>

        <div class="mapping-area">
          <h3>Target Schema</h3>
          <div class="target-fields">
            <div 
              v-for="target in targetSchema" 
              :key="target.id"
              class="target-field"
            >
              <label>{{ target.label }}:</label>
              <div class="mapping-slot">
                <draggable 
                  :list="getMappedFields(target.id)" 
                  group="mapping"
                  :animation="200"
                  item-key="id"
                  @add="onMapField($event, target.id)"
                >
                  <template #item="{ element }">
                    <div class="mapped-field">
                      {{ element.name }}
                      <button @click="removeMapping(element.id, target.id)" class="remove-btn">×</button>
                    </div>
                  </template>
                </drgable>
                <div v-if="!mappings[target.id] || mappings[target.id].length === 0" class="empty-slot">
                  Drop field here
                </div>
              </div>
              
              <!-- Transformation Rules -->
              <div class="transformation-rules">
                <select v-model="transformations[target.id].type">
                  <option value="">No transformation</option>
                  <option value="trim">Trim whitespace</option>
                  <option value="uppercase">Uppercase</option>
                  <option value="lowercase">Lowercase</option>
                  <option value="date">Parse as Date</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Validation & Statistics -->
    <section v-if="processedData.length" class="validation-section">
      <h2>Validation Results</h2>
      <div class="stats-container">
        <div class="stat-card">
          <h3>Total Rows</h3>
          <p>{{ totalRows }}</p>
        </div>
        <div class="stat-card success">
          <h3>Valid Rows</h3>
          <p>{{ validRows }}</p>
        </div>
        <div class="stat-card warning">
          <h3>Warnings</h3>
          <p>{{ warningCount }}</p>
        </div>
        <div class="stat-card error">
          <h3>Errors</h3>
          <p>{{ errorCount }}</p>
        </div>
      </div>

      <!-- Error Rows -->
      <div v-if="errorRows.length" class="errors-section">
        <h3>Error Rows</h3>
        <div class="error-table-container">
          <table class="error-table">
            <thead>
              <tr>
                <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Row #</th>
                <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Field</th>
                <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Error</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(error, index) in errorRows" :key="index">
                <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">{{ error.rowIndex + 1 }}</td>
                <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">{{ error.field }}</td>
                <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">{{ error.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Export Section -->
    <section v-if="processedData.length" class="export-section">
      <h2>Export Processed Data</h2>
      <div class="export-buttons">
        <button @click="exportCSV" class="btn-export">Export as CSV</button>
        <button @click="exportJSON" class="btn-export">Export as JSON</button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import draggable from 'vuedraggable'

// Reactive data
const rawData = ref([])
const headers = ref([])
const sourceFields = ref([])
const targetSchema = ref([
  { id: 'name', label: 'Full Name' },
  { id: 'email', label: 'Email Address' },
  { id: 'phone', label: 'Phone Number' },
  { id: 'date', label: 'Date' }
])
const mappings = reactive({})
const transformations = reactive({})
const processedData = ref([])
const errorRows = ref([])

// Computed properties
const previewRows = computed(() => {
  return rawData.value.slice(0, 5)
})

const totalRows = computed(() => rawData.value.length)
const validRows = computed(() => totalRows.value - errorRows.value.length)
const errorCount = computed(() => errorRows.value.length)
const warningCount = computed(() => 0) // Simplified for this example

// Methods
const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    processFile(file)
  }
}

const handleFileDrop = (event) => {
  const file = event.dataTransfer.files[0]
  if (file) {
    processFile(file)
  }
}

const processFile = (file) => {
  const reader = new FileReader()
  
  if (file.name.endsWith('.csv')) {
    reader.onload = (e) => {
      const csv = e.target.result
      parseCSV(csv)
    }
    reader.readAsText(file)
  } else if (file.name.endsWith('.json')) {
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result)
        parseJSON(json)
      } catch (error) {
        console.error('Error parsing JSON:', error)
      }
    }
    reader.readAsText(file)
  }
}

const parseCSV = (csv) => {
  const lines = csv.split('\n')
  headers.value = lines[0].split(',').map(h => h.trim())
  
  // Create source fields
  sourceFields.value = headers.value.map((header, index) => ({
    id: `field_${index}`,
    name: header,
    sourceIndex: index
  }))
  
  // Parse data rows
  rawData.value = lines.slice(1).map(line => {
    return line.split(',').map(cell => cell.trim())
  })
  
  initializeMappings()
}

const parseJSON = (json) => {
  if (Array.isArray(json) && json.length > 0) {
    // Extract headers from first object keys
    headers.value = Object.keys(json[0])
    
    // Create source fields
    sourceFields.value = headers.value.map((header, index) => ({
      id: `field_${index}`,
      name: header,
      sourceIndex: index
    }))
    
    // Convert objects to arrays
    rawData.value = json.map(obj => {
      return headers.value.map(header => obj[header] || '')
    })
    
    initializeMappings()
  }
}

const initializeMappings = () => {
  // Initialize empty mappings for each target field
  targetSchema.value.forEach(target => {
    mappings[target.id] = []
    transformations[target.id] = { type: '' }
  })
}

const cloneField = (field) => {
  return { ...field }
}

const isMapped = (fieldId) => {
  return Object.values(mappings).some(mapping => 
    mapping.some(f => f.id === fieldId)
  )
}

const getMappedFields = (targetId) => {
  return mappings[targetId] || []
}

const onMapField = (event, targetId) => {
  // Handle field mapping
  const field = sourceFields.value.find(f => f.id === event.item._underlying_vm_.id)
  if (field) {
    if (!mappings[targetId]) {
      mappings[targetId] = []
    }
    mappings[targetId].push(field)
  }
}

const removeMapping = (fieldId, targetId) => {
  const index = mappings[targetId].findIndex(f => f.id === fieldId)
  if (index > -1) {
    mappings[targetId].splice(index, 1)
  }
}

const saveTemplate = () => {
  // Save current mapping configuration
  const template = {
    mappings: { ...mappings },
    transformations: { ...transformations },
    createdAt: new Date().toISOString()
  }
  
  // In a real app, this would save to IndexedDB
  localStorage.setItem('mappingTemplate', JSON.stringify(template))
  alert('Mapping template saved!')
}

const loadTemplate = () => {
  // Load saved mapping template
  const templateStr = localStorage.getItem('mappingTemplate')
  if (templateStr) {
    const template = JSON.parse(templateStr)
    Object.assign(mappings, template.mappings)
    Object.assign(transformations, template.transformations)
    alert('Mapping template loaded!')
  } else {
    alert('No saved template found')
  }
}

const exportCSV = () => {
  // Export processed data as CSV
  let csvContent = "data:text/csv;charset=utf-8,"
  
  // Add headers
  csvContent += targetSchema.value.map(t => t.label).join(',') + '\n'
  
  // Add data rows
  processedData.value.forEach(row => {
    csvContent += Object.values(row).join(',') + '\n'
  })
  
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement("a")
  link.setAttribute("href", encodedUri)
  link.setAttribute("download", "processed_data.csv")
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const exportJSON = () => {
  // Export processed data as JSON
  const dataStr = JSON.stringify(processedData.value, null, 2)
  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
  
  const link = document.createElement("a")
  link.setAttribute("href", dataUri)
  link.setAttribute("download", "processed_data.json")
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// Initialize
onMounted(() => {
  // Initialize IndexedDB connection here in a real implementation
})
</script>

<style scoped>
.data-import-tool {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.tool-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e0e0e0;
}

.tool-header h1 {
  color: #2c3e50;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.btn-primary, .btn-secondary, .btn-export {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-secondary {
  background-color: #95a5a6;
  color: white;
}

.btn-export {
  background-color: #2ecc71;
  color: white;
}

.btn-primary:hover, .btn-secondary:hover, .btn-export:hover {
  opacity: 0.9;
  transform: translateY(-2px);
}

.file-upload-section {
  margin-bottom: 30px;
}

.drop-zone {
  border: 2px dashed #3498db;
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background-color: #f8f9fa;
}

.drop-zone:hover {
  background-color: #e3f2fd;
  border-color: #2980b9;
}

.upload-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 15px;
}

.drop-content p {
  margin: 5px 0;
  color: #7f8c8d;
}

.drop-content .small {
  font-size: 14px;
}

.preview-section, .mapping-section, .validation-section, .export-section {
  margin-bottom: 40px;
}

.preview-section h2, .mapping-section h2, .validation-section h2, .export-section h2 {
  color: #2c3e50;
  margin-bottom: 15px;
}

.table-container {
  overflow-x: auto;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th, .data-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background-color: #f8f9fa;
  font-weight: 600;
  color: #2c3e50;
}

.mapping-container {
  display: flex;
  gap: 30px;
}

.source-fields, .mapping-area {
  flex: 1;
}

.source-fields h3, .mapping-area h3 {
  margin-top: 0;
  color: #2c3e50;
}

.field-item {
  padding: 10px 15px;
  margin-bottom: 8px;
  background-color: #e3f2fd;
  border-radius: 4px;
  cursor: grab;
  transition: all 0.2s ease;
  border: 1px solid #bbdefb;
}

.field-item:hover {
  background-color: #bbdefb;
  transform: translateX(5px);
}

.field-item.mapped {
  background-color: #c8e6c9;
  border-color: #a5d6a7;
}

.target-fields {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.target-field {
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background-color: #f9f9f9;
}

.target-field label {
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
  color: #2c3e50;
}

.mapping-slot {
  min-height: 50px;
  padding: 10px;
  background-color: #fff;
  border: 1px dashed #ccc;
  border-radius: 4px;
  margin-bottom: 10px;
  position: relative;
}

.empty-slot {
  color: #999;
  font-style: italic;
  text-align: center;
  padding: 15px;
}

.mapped-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background-color: #3498db;
  color: white;
  border-radius: 4px;
  margin-bottom: 5px;
}

.remove-btn {
  background: none;
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.transformation-rules select {
  width: 100%;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.stats-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.stat-card.success {
  border-top: 4px solid #2ecc71;
}

.stat-card.warning {
  border-top: 4px solid #f39c12;
}

.stat-card.error {
  border-top: 4px solid #e74c3c;
}

.stat-card h3 {
  margin: 0 0 10px 0;
  color: #7f8c8d;
  font-size: 16px;
}

.stat-card p {
  margin: 0;
  font-size: 24px;
  font-weight: bold;
  color: #2c3e50;
}

.errors-section {
  margin-top: 30px;
}

.error-table-container {
  overflow-x: auto;
}

.error-table {
  width: 100%;
  border-collapse: collapse;
}

.error-table th, .error-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.error-table th {
  background-color: #f8f9fa;
  font-weight: 600;
}

.export-buttons {
  display: flex;
  gap: 15px;
}

@media (max-width: 768px) {
  .mapping-container {
    flex-direction: column;
  }
  
  .stats-container {
    grid-template-columns: 1fr;
  }
  
  .tool-header {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
