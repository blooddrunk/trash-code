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

    <!-- Data Preview Section -->
    <section v-if="rawData.length" class="preview-section">
      <h2>Data Preview</h2>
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
              <div class="field-item source-field" :data-id="element.id">
                {{ element.name }}
              </div>
            </template>
          </draggable>
        </div>

        <div class="target-schema">
          <h3>Target Schema</h3>
          <div class="schema-fields">
            <div 
              v-for="field in targetSchema" 
              :key="field.key"
              class="schema-field"
            >
              <label>{{ field.label }}:</label>
              <div class="drop-target" :data-target="field.key">
                <draggable 
                  :list="getMappedFields(field.key)"
                  group="mapping"
                  item-key="id"
                  @add="onAddMapping(field.key, $event)"
                  :animation="200"
                >
                  <template #item="{ element }">
                    <div class="mapped-field">
                      <span>{{ element.name }}</span>
                      <button @click="removeMapping(field.key, element.id)" class="remove-btn">×</button>
                    </div>
                  </template>
                </draggable>
                <div v-if="!mappings[field.key] || mappings[field.key].length === 0" class="placeholder">
                  Drop field here
                </div>
              </div>
              
              <!-- Transformation Rules -->
              <div class="transformation-rules">
                <select v-model="transformations[field.key].type">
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

    <!-- Validation & Export Section -->
    <section v-if="rawData.length" class="validation-section">
      <h2>Validation & Export</h2>
      
      <!-- Statistics -->
      <div class="statistics">
        <div class="stat-card">
          <h3>Total Rows</h3>
          <p>{{ rawData.length }}</p>
        </div>
        <div class="stat-card">
          <h3>Valid Rows</h3>
          <p>{{ validRowsCount }}</p>
        </div>
        <div class="stat-card">
          <h3>Error Rows</h3>
          <p>{{ errorRows.length }}</p>
        </div>
        <div class="stat-card">
          <h3>Warnings</h3>
          <p>{{ warnings.length }}</p>
        </div>
      </div>

      <!-- Error Rows -->
      <div v-if="errorRows.length" class="errors-section">
        <h3>Error Rows</h3>
        <div class="table-container">
          <table class="data-table error-table">
            <thead>
              <tr>
                <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Row #</th>
                <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Errors</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(error, index) in errorRows.slice(0, 5)" :key="index">
                <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">{{ error.rowIndex + 1 }}</td>
                <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">{{ error.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Warnings -->
      <div v-if="warnings.length" class="warnings-section">
        <h3>Warnings</h3>
        <ul>
          <li v-for="(warning, index) in warnings.slice(0, 5)" :key="index">
            Row {{ warning.rowIndex + 1 }}: {{ warning.message }}
          </li>
        </ul>
      </div>

      <!-- Export Actions -->
      <div class="export-actions">
        <button @click="validateData" class="btn-primary">Validate Data</button>
        <button @click="exportData('csv')" class="btn-secondary">Export as CSV</button>
        <button @click="exportData('json')" class="btn-secondary">Export as JSON</button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useDraggable } from 'vue-draggable-plus'

// State
const rawData = ref([])
const headers = ref([])
const sourceFields = ref([])
const targetSchema = ref([
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'date', label: 'Date' }
])
const mappings = reactive({})
const transformations = reactive({})

// Computed
const previewRows = computed(() => {
  return rawData.value.slice(0, 5).map(row => 
    headers.value.map(header => row[header])
  )
})

const validRowsCount = computed(() => {
  return rawData.value.length - errorRows.value.length
})

const errorRows = ref([])
const warnings = ref([])

// Methods
const handleFileDrop = (e) => {
  const files = e.dataTransfer.files
  if (files.length) {
    processFile(files[0])
  }
}

const handleFileSelect = (e) => {
  const files = e.target.files
  if (files.length) {
    processFile(files[0])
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
  
  rawData.value = lines.slice(1).map(line => {
    const values = line.split(',')
    const obj = {}
    headers.value.forEach((header, index) => {
      obj[header] = values[index] ? values[index].trim() : ''
    })
    return obj
  }).filter(obj => Object.values(obj).some(val => val !== ''))
  
  initializeSourceFields()
}

const parseJSON = (json) => {
  if (Array.isArray(json) && json.length > 0) {
    headers.value = Object.keys(json[0])
    rawData.value = json
    initializeSourceFields()
  }
}

const initializeSourceFields = () => {
  sourceFields.value = headers.value.map((header, index) => ({
    id: `field-${index}`,
    name: header
  }))
  
  // Initialize transformations
  targetSchema.value.forEach(field => {
    transformations[field.key] = { type: '' }
  })
}

const cloneField = (field) => {
  return { ...field }
}

const getMappedFields = (targetKey) => {
  return mappings[targetKey] || []
}

const onAddMapping = (targetKey, event) => {
  if (!mappings[targetKey]) {
    mappings[targetKey] = []
  }
}

const removeMapping = (targetKey, fieldId) => {
  const index = mappings[targetKey].findIndex(f => f.id === fieldId)
  if (index > -1) {
    mappings[targetKey].splice(index, 1)
  }
}

const validateData = () => {
  errorRows.value = []
  warnings.value = []
  
  rawData.value.forEach((row, index) => {
    // Example validation rules
    if (!row.email || !row.email.includes('@')) {
      errorRows.value.push({
        rowIndex: index,
        message: 'Invalid email format'
      })
    }
    
    if (row.name && row.name.length < 2) {
      warnings.value.push({
        rowIndex: index,
        message: 'Name seems too short'
      })
    }
  })
}

const exportData = (format) => {
  validateData()
  
  // Apply mappings and transformations
  const processedData = rawData.value.map(row => {
    const newRow = {}
    
    Object.keys(mappings).forEach(targetKey => {
      const sourceField = mappings[targetKey]?.[0]
      if (sourceField) {
        let value = row[sourceField.name]
        
        // Apply transformations
        const transform = transformations[targetKey]
        if (transform && transform.type) {
          switch (transform.type) {
            case 'trim':
              value = value.trim()
              break
            case 'uppercase':
              value = value.toUpperCase()
              break
            case 'lowercase':
              value = value.toLowerCase()
              break
            case 'date':
              value = new Date(value).toISOString()
              break
          }
        }
        
        newRow[targetKey] = value
      }
    })
    
    return newRow
  })
  
  if (format === 'csv') {
    downloadCSV(processedData)
  } else {
    downloadJSON(processedData)
  }
}

const downloadCSV = (data) => {
  const csvContent = "data:text/csv;charset=utf-8," 
    + [Object.keys(data[0]).join(','), ...data.map(row => 
        Object.values(row).map(value => `"${value}"`).join(',')
      )].join('\n')
  
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement('a')
  link.setAttribute('href', encodedUri)
  link.setAttribute('download', 'processed_data.csv')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const downloadJSON = (data) => {
  const jsonStr = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = 'processed_data.json'
  link.click()
  
  URL.revokeObjectURL(url)
}

const saveTemplate = () => {
  // Save current mappings to IndexedDB
  console.log('Saving template...', mappings)
}

const loadTemplate = () => {
  // Load saved template from IndexedDB
  console.log('Loading template...')
}

onMounted(() => {
  // Initialize database connection
  console.log('Initializing Data Import Tool')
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

.btn-primary, .btn-secondary {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s ease;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-primary:hover {
  background-color: #2980b9;
}

.btn-secondary {
  background-color: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background-color: #7f8c8d;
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
}

.drop-content .small {
  font-size: 14px;
  color: #7f8c8d;
}

.preview-section, .mapping-section, .validation-section {
  margin-bottom: 40px;
}

h2 {
  color: #2c3e50;
  margin-bottom: 20px;
}

.table-container {
  overflow-x: auto;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
}

.data-table th, .data-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background-color: #f5f5f5;
  font-weight: 600;
  color: #2c3e50;
}

.mapping-container {
  display: flex;
  gap: 30px;
}

.source-fields, .target-schema {
  flex: 1;
}

.source-fields h3, .target-schema h3 {
  margin-top: 0;
  color: #2c3e50;
}

.field-item {
  padding: 10px 15px;
  margin-bottom: 8px;
  background: #e3f2fd;
  border: 1px solid #bbdefb;
  border-radius: 4px;
  cursor: move;
  transition: all 0.2s ease;
}

.field-item:hover {
  background: #bbdefb;
  transform: translateY(-2px);
}

.schema-field {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fafafa;
}

.schema-field label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #2c3e50;
}

.drop-target {
  min-height: 50px;
  padding: 10px;
  border: 2px dashed #ccc;
  border-radius: 4px;
  margin-bottom: 10px;
  background: white;
  transition: all 0.2s ease;
}

.drop-target:hover {
  border-color: #3498db;
  background: #f5fbff;
}

.mapped-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #d4edda;
  border: 1px solid #c3e6cb;
  border-radius: 4px;
  margin-bottom: 5px;
}

.remove-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: #dc3545;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.placeholder {
  color: #999;
  font-style: italic;
  padding: 10px;
}

.transformation-rules {
  margin-top: 10px;
}

.transformation-rules select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.statistics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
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

.errors-section, .warnings-section {
  margin-bottom: 20px;
}

.errors-section h3, .warnings-section h3 {
  color: #2c3e50;
  margin-bottom: 10px;
}

.warnings-section ul {
  padding-left: 20px;
}

.warning-item {
  margin-bottom: 5px;
  color: #856404;
  background: #fff3cd;
  padding: 10px;
  border-radius: 4px;
}

.export-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.error-table th, .error-table td {
  background: #f8d7da;
  border-color: #f5c6cb;
}

@media (max-width: 768px) {
  .mapping-container {
    flex-direction: column;
  }
  
  .statistics {
    grid-template-columns: 1fr;
  }
  
  .tool-header {
    flex-direction: column;
    gap: 15px;
  }
}
</style>
