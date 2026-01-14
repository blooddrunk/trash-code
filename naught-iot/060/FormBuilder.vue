<template>
  <div class="form-builder" :class="{ 'dark-mode': isDarkMode }">
    <!-- Header -->
    <header class="header">
      <h1>Dynamic Form Builder</h1>
      <div class="header-controls">
        <button @click="toggleTheme" class="theme-toggle">
          {{ isDarkMode ? '☀️ Light' : '🌙 Dark' }}
        </button>
        <button @click="exportForm" class="btn-primary">Export</button>
        <button @click="importForm" class="btn-secondary">Import</button>
        <button @click="saveForm" class="btn-success">Save</button>
      </div>
    </header>

    <div class="main-container">
      <!-- Toolbox Sidebar -->
      <aside class="toolbox">
        <h2>Components</h2>
        <draggable 
          v-model="availableComponents" 
          :group="{ name: 'components', pull: 'clone', put: false }"
          :clone="cloneComponent"
          item-key="type"
          class="components-list"
        >
          <template #item="{ element }">
            <div class="component-item" :data-type="element.type">
              <span class="icon">{{ element.icon }}</span>
              <span>{{ element.label }}</span>
            </div>
          </template>
        </draggable>

        <h2>Saved Forms</h2>
        <ul class="saved-forms">
          <li 
            v-for="form in savedForms" 
            :key="form.id"
            @click="loadForm(form)"
            class="saved-form-item"
          >
            {{ form.name }}
          </li>
        </ul>
      </aside>

      <!-- Form Design Area -->
      <main class="design-area">
        <div class="form-header">
          <input 
            v-model="currentForm.name" 
            placeholder="Form Name" 
            class="form-title-input"
          />
        </div>

        <draggable 
          v-model="currentForm.fields" 
          group="components"
          item-key="id"
          class="form-designer"
          :animation="200"
        >
          <template #item="{ element: field }">
            <div class="form-field-wrapper">
              <div class="field-controls">
                <button @click="editField(field)" class="edit-btn">✏️</button>
                <button @click="removeField(field)" class="delete-btn">❌</button>
              </div>
              
              <component 
                :is="getFieldComponent(field.type)"
                :field="field"
                :value="previewData[field.id]"
                @update:value="val => updatePreviewValue(field.id, val)"
                class="design-field"
              />
            </div>
          </template>
        </draggable>

        <div v-if="currentForm.fields.length === 0" class="empty-state">
          Drag components here to build your form
        </div>
      </main>

      <!-- Preview Panel -->
      <aside class="preview-panel">
        <h2>Preview</h2>
        <form @submit.prevent="submitForm" class="preview-form">
          <div 
            v-for="field in currentForm.fields" 
            :key="field.id"
            class="preview-field"
          >
            <label v-if="field.label" :for="field.id">{{ field.label }}</label>
            
            <component 
              :is="getFieldComponent(field.type)"
              :field="field"
              :value="previewData[field.id]"
              @update:value="val => updatePreviewValue(field.id, val)"
              :class="{ 'error': errors[field.id] }"
            />
            
            <div v-if="errors[field.id]" class="error-message">
              {{ errors[field.id] }}
            </div>
          </div>
          
          <button type="submit" class="submit-btn">Submit Form</button>
        </form>

        <div v-if="submissionData" class="submission-data">
          <h3>Submission Data:</h3>
          <pre>{{ JSON.stringify(submissionData, null, 2) }}</pre>
        </div>
      </aside>
    </div>

    <!-- Field Editor Modal -->
    <div v-if="editingField" class="modal-overlay" @click="closeEditor">
      <div class="modal-content" @click.stop>
        <h2>Edit Field</h2>
        
        <div class="form-group">
          <label>Label</label>
          <input v-model="editingField.label" />
        </div>
        
        <div class="form-group">
          <label>Placeholder</label>
          <input v-model="editingField.placeholder" />
        </div>
        
        <div class="form-group">
          <label>Required</label>
          <input type="checkbox" v-model="editingField.required" />
        </div>
        
        <div v-if="editingField.type === 'select'" class="form-group">
          <label>Options (one per line)</label>
          <textarea 
            v-model="editingField.options" 
            rows="4"
            placeholder="Option 1
Option 2
Option 3"
          ></textarea>
        </div>
        
        <div class="form-actions">
          <button @click="saveFieldEdit" class="btn-primary">Save</button>
          <button @click="closeEditor" class="btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
  // CSWID-2025-00SLYF
import { defineComponent, ref, reactive, computed, onMounted } from 'vue'
import draggable from 'vuedraggable'

// Form field components
const TextField = defineComponent({
  props: ['field', 'value'],
  emits: ['update:value'],
  template: `
    <input 
      :type="field.inputType || 'text'"
      :placeholder="field.placeholder"
      :value="value"
      @input="$emit('update:value', $event.target.value)"
    />
  `
})

const SelectField = defineComponent({
  props: ['field', 'value'],
  emits: ['update:value'],
  template: `
    <select 
      :value="value"
      @change="$emit('update:value', $event.target.value)"
    >
      <option value="">{{ field.placeholder || 'Select an option' }}</option>
      <option 
        v-for="option in field.options?.split('\\n') || []" 
        :key="option" 
        :value="option"
      >
        {{ option }}
      </option>
    </select>
  `
})

const CheckboxField = defineComponent({
  props: ['field', 'value'],
  emits: ['update:value'],
  template: `
    <label class="checkbox-container">
      <input 
        type="checkbox"
        :checked="value"
        @change="$emit('update:value', $event.target.checked)"
      />
      <span v-if="field.label">{{ field.label }}</span>
    </label>
  `
})

const DateField = defineComponent({
  props: ['field', 'value'],
  emits: ['update:value'],
  template: `
    <input 
      type="date"
      :value="value"
      @input="$emit('update:value', $event.target.value)"
    />
  `
})

export default defineComponent({
  name: 'FormBuilder',
  components: {
    draggable,
    TextField,
    SelectField,
    CheckboxField,
    DateField
  },
  setup() {
    // State
    const isDarkMode = ref(false)
    const currentForm = reactive({
      id: null,
      name: 'My Form',
      fields: []
    })
    
    const previewData = reactive({})
    const errors = reactive({})
    const submissionData = ref(null)
    const editingField = ref(null)
    const savedForms = ref([])
    
    // Available components for toolbox
    const availableComponents = ref([
      { type: 'text', label: 'Text Input', icon: '📝' },
      { type: 'select', label: 'Dropdown', icon: '🔻' },
      { type: 'checkbox', label: 'Checkbox', icon: '☑️' },
      { type: 'date', label: 'Date Picker', icon: '📅' }
    ])
    
    // Computed
    const getFieldComponent = computed(() => (type) => {
      const componentMap = {
        text: 'TextField',
        select: 'SelectField',
        checkbox: 'CheckboxField',
        date: 'DateField'
      }
      return componentMap[type] || 'TextField'
    })
    
    // Methods
    const toggleTheme = () => {
      isDarkMode.value = !isDarkMode.value
    }
    
    const cloneComponent = (component) => {
      return {
        ...component,
        id: `field_${Date.now()}`,
        label: component.label,
        placeholder: '',
        required: false
      }
    }
    
    const editField = (field) => {
      editingField.value = { ...field }
    }
    
    const saveFieldEdit = () => {
      const index = currentForm.fields.findIndex(f => f.id === editingField.value.id)
      if (index !== -1) {
        currentForm.fields[index] = { ...editingField.value }
      }
      closeEditor()
    }
    
    const closeEditor = () => {
      editingField.value = null
    }
    
    const removeField = (field) => {
      const index = currentForm.fields.findIndex(f => f.id === field.id)
      if (index !== -1) {
        currentForm.fields.splice(index, 1)
        delete previewData[field.id]
      }
    }
    
    const updatePreviewValue = (fieldId, value) => {
      previewData[fieldId] = value
    }
    
    const validateForm = () => {
      let isValid = true
      Object.keys(errors).forEach(key => delete errors[key])
      
      currentForm.fields.forEach(field => {
        if (field.required && (!previewData[field.id] || previewData[field.id].trim() === '')) {
          errors[field.id] = `${field.label || field.type} is required`
          isValid = false
        }
      })
      
      return isValid
    }
    
    const submitForm = () => {
      if (validateForm()) {
        submissionData.value = { ...previewData }
        alert('Form submitted successfully!')
      }
    }
    
    const exportForm = () => {
      const dataStr = JSON.stringify(currentForm, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = `${currentForm.name.replace(/\s+/g, '_')}.json`
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }
    
    const importForm = () => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      
      input.onchange = e => {
        const file = e.target.files[0]
        const reader = new FileReader()
        reader.onload = event => {
          try {
            const formData = JSON.parse(event.target.result)
            currentForm.name = formData.name || 'Imported Form'
            currentForm.fields = formData.fields || []
            // Reset preview data
            Object.keys(previewData).forEach(key => delete previewData[key])
            currentForm.fields.forEach(field => {
              previewData[field.id] = ''
            })
          } catch (error) {
            alert('Invalid JSON file')
          }
        }
        reader.readAsText(file)
      }
      
      input.click()
    }
    
    const saveForm = async () => {
      try {
        const db = await openDB()
        const formToSave = {
          ...currentForm,
          id: currentForm.id || Date.now().toString(),
          lastModified: new Date().toISOString()
        }
        
        await db.put('forms', formToSave)
        loadSavedForms()
        alert('Form saved successfully!')
      } catch (error) {
        console.error('Error saving form:', error)
        alert('Failed to save form')
      }
    }
    
    const loadForm = (form) => {
      currentForm.id = form.id
      currentForm.name = form.name
      currentForm.fields = form.fields || []
      
      // Reset preview data
      Object.keys(previewData).forEach(key => delete previewData[key])
      currentForm.fields.forEach(field => {
        previewData[field.id] = ''
      })
    }
    
    const openDB = () => {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open('FormBuilderDB', 1)
        
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result
          if (!db.objectStoreNames.contains('forms')) {
            db.createObjectStore('forms', { keyPath: 'id' })
          }
        }
      })
    }
    
    const loadSavedForms = async () => {
      try {
        const db = await openDB()
        const transaction = db.transaction('forms', 'readonly')
        const store = transaction.objectStore('forms')
        const request = store.getAll()
        
        request.onsuccess = () => {
          savedForms.value = request.result
        }
      } catch (error) {
        console.error('Error loading saved forms:', error)
      }
    }
    
    // Lifecycle
    onMounted(async () => {
      await loadSavedForms()
    })
    
    return {
      // State
      isDarkMode,
      currentForm,
      previewData,
      errors,
      submissionData,
      editingField,
      savedForms,
      availableComponents,
      
      // Computed
      getFieldComponent,
      
      // Methods
      toggleTheme,
      cloneComponent,
      editField,
      saveFieldEdit,
      closeEditor,
      removeField,
      updatePreviewValue,
      submitForm,
      exportForm,
      importForm,
      saveForm,
      loadForm
    }
  }
})
</script>

<style scoped>
.form-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f5f7fa;
  color: #333;
}

.dark-mode {
  background-color: #1a1a1a;
  color: #f0f0f0;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  border-bottom: 1px solid #e1e5e9;
}

.dark-mode .header {
  background-color: #2d2d2d;
  border-color: #444;
}

.header h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.header-controls {
  display: flex;
  gap: 0.5rem;
}

.main-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.toolbox {
  width: 250px;
  background-color: #fff;
  padding: 1rem;
  border-right: 1px solid #e1e5e9;
  overflow-y: auto;
}

.dark-mode .toolbox {
  background-color: #2d2d2d;
  border-color: #444;
}

.toolbox h2 {
  font-size: 1.1rem;
  margin-top: 0;
  margin-bottom: 1rem;
  color: #495057;
}

.dark-mode .toolbox h2 {
  color: #e9ecef;
}

.components-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 2rem;
}

.component-item {
  display: flex;
  align-items: center;
  padding: 0.75rem;
  background-color: #f8f9fa;
  border: 1px dashed #ced4da;
  border-radius: 4px;
  cursor: grab;
  transition: all 0.2s ease;
}

.dark-mode .component-item {
  background-color: #3d3d3d;
  border-color: #555;
}

.component-item:hover {
  background-color: #e9ecef;
  transform: translateY(-2px);
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.dark-mode .component-item:hover {
  background-color: #4d4d4d;
}

.component-item .icon {
  margin-right: 0.5rem;
  font-size: 1.2rem;
}

.saved-forms {
  list-style: none;
  padding: 0;
  margin: 0;
}

.saved-form-item {
  padding: 0.5rem;
  cursor: pointer;
  border-radius: 4px;
  margin-bottom: 0.25rem;
  transition: background-color 0.2s;
}

.saved-form-item:hover {
  background-color: #e9ecef;
}

.dark-mode .saved-form-item:hover {
  background-color: #3d3d3d;
}

.design-area {
  flex: 1;
  padding: 1.5rem;
  overflow-y: auto;
  background-color: #fafafa;
}

.dark-mode .design-area {
  background-color: #222;
}

.form-header {
  margin-bottom: 1.5rem;
}

.form-title-input {
  width: 100%;
  padding: 0.75rem;
  font-size: 1.5rem;
  font-weight: bold;
  border: none;
  border-bottom: 2px solid #dee2e6;
  background: transparent;
  outline: none;
}

.dark-mode .form-title-input {
  color: #f8f9fa;
  border-color: #495057;
}

.form-designer {
  min-height: 400px;
}

.form-field-wrapper {
  position: relative;
  padding: 1rem;
  margin-bottom: 1rem;
  background-color: #fff;
  border: 1px solid #e1e5e9;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  transition: box-shadow 0.2s;
}

.dark-mode .form-field-wrapper {
  background-color: #333;
  border-color: #444;
}

.form-field-wrapper:hover {
  box-shadow: 0 4px 8px rgba(0,0,0,0.15);
}

.field-controls {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  display: flex;
  gap: 0.25rem;
}

.edit-btn, .delete-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  padding: 0.25rem;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.edit-btn:hover {
  background-color: rgba(0, 123, 255, 0.1);
}

.delete-btn:hover {
  background-color: rgba(220, 53, 69, 0.1);
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
  font-style: italic;
}

.dark-mode .empty-state {
  color: #adb5bd;
}

.preview-panel {
  width: 350px;
  padding: 1.5rem;
  background-color: #fff;
  border-left: 1px solid #e1e5e9;
  overflow-y: auto;
}

.dark-mode .preview-panel {
  background-color: #2d2d2d;
  border-color: #444;
}

.preview-panel h2 {
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #495057;
}

.dark-mode .preview-panel h2 {
  color: #e9ecef;
}

.preview-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.preview-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.preview-field label {
  font-weight: 500;
  color: #495057;
}

.dark-mode .preview-field label {
  color: #e9ecef;
}

.preview-field input,
.preview-field select,
.preview-field textarea {
  padding: 0.75rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-family: inherit;
  font-size: 1rem;
  background-color: #fff;
  color: #495057;
}

.dark-mode .preview-field input,
.dark-mode .preview-field select,
.dark-mode .preview-field textarea {
  background-color: #333;
  border-color: #495057;
  color: #f8f9fa;
}

.preview-field input:focus,
.preview-field select:focus,
.preview-field textarea:focus {
  outline: none;
  border-color: #80bdff;
  box-shadow: 0 0 0 0.2rem rgba(0,123,255,0.25);
}

.error {
  border-color: #dc3545 !important;
}

.error-message {
  color: #dc3545;
  font-size: 0.875rem;
}

.submit-btn {
  align-self: flex-start;
  padding: 0.75rem 1.5rem;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.2s;
}

.submit-btn:hover {
  background-color: #0056b3;
}

.submission-data {
  margin-top: 2rem;
  padding: 1rem;
  background-color: #f8f9fa;
  border-radius: 4px;
  max-height: 200px;
  overflow-y: auto;
}

.dark-mode .submission-data {
  background-color: #333;
}

.submission-data pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Buttons */
.btn-primary, .btn-secondary, .btn-success {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-primary:hover {
  background-color: #0056b3;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background-color: #545b62;
}

.btn-success {
  background-color: #28a745;
  color: white;
}

.btn-success:hover {
  background-color: #1e7e34;
}

.theme-toggle {
  background: none;
  border: 1px solid #ced4da;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.dark-mode .theme-toggle {
  border-color: #495057;
  color: #f8f9fa;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background-color: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.dark-mode .modal-content {
  background-color: #2d2d2d;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-family: inherit;
  font-size: 1rem;
}

.dark-mode .form-group input,
.dark-mode .form-group textarea {
  background-color: #3d3d3d;
  border-color: #555;
  color: #f8f9fa;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
}

.checkbox-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

/* Responsive design */
@media (max-width: 768px) {
  .main-container {
    flex-direction: column;
  }
  
  .toolbox, .preview-panel {
    width: 100%;
  }
  
  .toolbox {
    order: 2;
  }
  
  .preview-panel {
    order: 3;
  }
}
</style>
