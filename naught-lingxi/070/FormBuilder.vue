<template>
  <div class="form-builder" :class="{ dark: isDarkMode }">
    <div class="toolbar">
      <h1>Dynamic Form Builder</h1>
      <div class="actions">
        <button @click="toggleDarkMode" class="icon-button">
          <i :class="isDarkMode ? 'sun-icon' : 'moon-icon'"></i>
        </button>
        <button @click="exportForm" class="btn-secondary">Export</button>
        <button @click="importForm" class="btn-secondary">Import</button>
        <button @click="saveForm" class="btn-primary">Save Template</button>
        <button @click="loadForm" class="btn-secondary">Load Template</button>
      </div>
    </div>

    <div class="main-content">
      <!-- Toolbox Sidebar -->
      <div class="toolbox">
        <h3>Form Elements</h3>
        <div 
          v-for="element in formElements" 
          :key="element.type"
          class="draggable-element"
          draggable="true"
          @dragstart="startDrag($event, element)"
        >
          <i :class="element.icon"></i>
          {{ element.label }}
        </div>
      </div>

      <!-- Preview Panel -->
      <div class="preview-panel">
        <div 
          class="drop-zone"
          @dragover.prevent
          @drop="onDrop"
        >
          <div v-if="formSchema.length === 0" class="empty-state">
            <p>Drag elements here to build your form</p>
          </div>
          
          <draggable 
            v-model="formSchema" 
            tag="div"
            class="form-container"
            handle=".drag-handle"
            ghost-class="ghost"
            :animation="200"
          >
            <div 
              v-for="(field, index) in formSchema" 
              :key="field.id"
              class="form-field"
            >
              <div class="field-header">
                <span class="drag-handle">⋮⋮</span>
                <span class="field-label">{{ field.label }}</span>
                <div class="field-actions">
                  <button @click="editField(index)" class="icon-button small">
                    <i class="edit-icon"></i>
                  </button>
                  <button @click="removeField(index)" class="icon-button small">
                    <i class="delete-icon"></i>
                  </button>
                </div>
              </div>
              
              <component 
                :is="getFieldComponent(field.type)"
                v-model="formData[field.id]"
                :field="field"
                :errors="errors"
              />
            </div>
          </draggable>
        </div>
        
        <div class="preview-actions">
          <button @click="resetForm" class="btn-secondary">Reset</button>
          <button @click="submitForm" class="btn-primary">Submit</button>
        </div>
      </div>

      <!-- Properties Panel -->
      <div class="properties-panel" v-if="editingField !== null">
        <h3>Edit Field</h3>
        <div class="property-group">
          <label>Label</label>
          <input 
            v-model="formSchema[editingField].label" 
            type="text"
            class="form-input"
          />
        </div>
        
        <div class="property-group">
          <label>Placeholder</label>
          <input 
            v-model="formSchema[editingField].placeholder" 
            type="text"
            class="form-input"
          />
        </div>
        
        <div class="property-group">
          <label>Required</label>
          <input 
            v-model="formSchema[editingField].required" 
            type="checkbox"
            class="form-checkbox"
          />
        </div>
        
        <div v-if="formSchema[editingField].type === 'select'" class="property-group">
          <label>Options (one per line)</label>
          <textarea 
            v-model="formSchema[editingField].options" 
            class="form-textarea"
            rows="4"
          ></textarea>
        </div>
        
        <div class="property-group">
          <label>Validation Rule</label>
          <select v-model="formSchema[editingField].validation" class="form-select">
            <option value="">None</option>
            <option value="email">Email</option>
            <option value="number">Number</option>
            <option value="minLength:5">Min Length (5)</option>
          </select>
        </div>
        
        <button @click="closeEdit" class="btn-secondary">Done</button>
      </div>
    </div>

    <!-- Modal for saving templates -->
    <div v-if="showSaveModal" class="modal-overlay">
      <div class="modal">
        <h3>Save Form Template</h3>
        <input 
          v-model="templateName" 
          type="text" 
          placeholder="Template name"
          class="form-input"
        />
        <div class="modal-actions">
          <button @click="cancelSave" class="btn-secondary">Cancel</button>
          <button @click="confirmSave" class="btn-primary">Save</button>
        </div>
      </div>
    </div>

    <!-- Modal for loading templates -->
    <div v-if="showLoadModal" class="modal-overlay">
      <div class="modal">
        <h3>Load Form Template</h3>
        <div class="template-list">
          <div 
            v-for="template in savedTemplates" 
            :key="template.id"
            class="template-item"
            @click="loadTemplate(template)"
          >
            {{ template.name }}
          </div>
        </div>
        <div class="modal-actions">
          <button @click="cancelLoad" class="btn-secondary">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
//CSWID-2025-00SXQR
 
import { defineComponent, ref, reactive, onMounted } from 'vue'
import { useField, useForm } from 'vee-validate'
import draggable from 'vuedraggable'

// Form element definitions
const formElements = [
  { type: 'text', label: 'Text Input', icon: 'text-icon' },
  { type: 'textarea', label: 'Text Area', icon: 'textarea-icon' },
  { type: 'select', label: 'Select', icon: 'select-icon' },
  { type: 'checkbox', label: 'Checkbox', icon: 'checkbox-icon' },
  { type: 'radio', label: 'Radio Group', icon: 'radio-icon' },
  { type: 'date', label: 'Date Picker', icon: 'date-icon' },
  { type: 'number', label: 'Number Input', icon: 'number-icon' }
]

// Field components
const TextField = defineComponent({
  props: ['field', 'modelValue', 'errors'],
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const { value, errorMessage } = useField(
      props.field.id,
      props.field.validation || '',
      { initialValue: props.modelValue }
    )
    
    return { value, errorMessage }
  },
  template: `
    <div class="field-wrapper">
      <input 
        v-model="value"
        :placeholder="field.placeholder"
        type="text"
        class="form-input"
        :class="{ 'error': errorMessage }"
      />
      <span v-if="errorMessage" class="error-message">{{ errorMessage }}</span>
    </div>
  `
})

const TextArea = defineComponent({
  props: ['field', 'modelValue', 'errors'],
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const { value, errorMessage } = useField(
      props.field.id,
      props.field.validation || '',
      { initialValue: props.modelValue }
    )
    
    return { value, errorMessage }
  },
  template: `
    <div class="field-wrapper">
      <textarea 
        v-model="value"
        :placeholder="field.placeholder"
        class="form-textarea"
        :class="{ 'error': errorMessage }"
      ></textarea>
      <span v-if="errorMessage" class="error-message">{{ errorMessage }}</span>
    </div>
  `
})

const SelectField = defineComponent({
  props: ['field', 'modelValue', 'errors'],
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const { value, errorMessage } = useField(
      props.field.id,
      props.field.validation || '',
      { initialValue: props.modelValue }
    )
    
    const options = props.field.options ? props.field.options.split('\n') : []
    
    return { value, errorMessage, options }
  },
  template: `
    <div class="field-wrapper">
      <select 
        v-model="value"
        class="form-select"
        :class="{ 'error': errorMessage }"
      >
        <option value="">{{ field.placeholder || 'Select an option' }}</option>
        <option 
          v-for="(option, index) in options" 
          :key="index" 
          :value="option"
        >
          {{ option }}
        </option>
      </select>
      <span v-if="errorMessage" class="error-message">{{ errorMessage }}</span>
    </div>
  `
})

const CheckboxField = defineComponent({
  props: ['field', 'modelValue', 'errors'],
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const { value, errorMessage } = useField(
      props.field.id,
      props.field.validation || '',
      { initialValue: props.modelValue }
    )
    
    return { value, errorMessage }
  },
  template: `
    <div class="field-wrapper">
      <label class="checkbox-label">
        <input 
          v-model="value"
          type="checkbox"
          class="form-checkbox"
        />
        {{ field.label }}
      </label>
      <span v-if="errorMessage" class="error-message">{{ errorMessage }}</span>
    </div>
  `
})

export default defineComponent({
  name: 'DynamicFormBuilder',
  components: {
    draggable,
    TextField,
    TextArea,
    SelectField,
    CheckboxField
  },
  setup() {
    // State
    const isDarkMode = ref(false)
    const formSchema = ref([])
    const formData = reactive({})
    const editingField = ref(null)
    const showSaveModal = ref(false)
    const showLoadModal = ref(false)
    const templateName = ref('')
    const savedTemplates = ref([])
    const errors = ref({})

    // Form validation
    const { validate, resetForm } = useForm()

    // Methods
    const toggleDarkMode = () => {
      isDarkMode.value = !isDarkMode.value
    }

    const startDrag = (event, element) => {
      event.dataTransfer.setData('element', JSON.stringify(element))
    }

    const onDrop = (event) => {
      const elementData = event.dataTransfer.getData('element')
      const element = JSON.parse(elementData)
      
      const newField = {
        id: `field_${Date.now()}`,
        type: element.type,
        label: element.label,
        placeholder: '',
        required: false,
        validation: ''
      }
      
      if (element.type === 'select') {
        newField.options = ''
      }
      
      formSchema.value.push(newField)
      formData[newField.id] = ''
    }

    const getFieldComponent = (type) => {
      const componentMap = {
        text: 'TextField',
        textarea: 'TextArea',
        select: 'SelectField',
        checkbox: 'CheckboxField',
        radio: 'TextField',
        date: 'TextField',
        number: 'TextField'
      }
      return componentMap[type] || 'TextField'
    }

    const editField = (index) => {
      editingField.value = index
    }

    const closeEdit = () => {
      editingField.value = null
    }

    const removeField = (index) => {
      const fieldId = formSchema.value[index].id
      delete formData[fieldId]
      formSchema.value.splice(index, 1)
    }

    const resetFormBuilder = () => {
      formSchema.value = []
      Object.keys(formData).forEach(key => delete formData[key])
      editingField.value = null
    }

    const submitForm = async () => {
      const result = await validate()
      if (result.valid) {
        console.log('Form submitted:', formData)
        alert('Form submitted successfully!')
      } else {
        errors.value = result.errors
        console.log('Validation errors:', result.errors)
      }
    }

    const exportForm = () => {
      const dataStr = JSON.stringify(formSchema.value, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'form-schema.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }

    const importForm = () => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'application/json'
      
      input.onchange = e => {
        const file = e.target.files[0]
        const reader = new FileReader()
        reader.onload = event => {
          try {
            const schema = JSON.parse(event.target.result)
            formSchema.value = schema
            // Reset form data
            Object.keys(formData).forEach(key => delete formData[key])
            schema.forEach(field => {
              formData[field.id] = ''
            })
          } catch (error) {
            alert('Invalid JSON file')
          }
        }
        reader.readAsText(file)
      }
      
      input.click()
    }

    const saveForm = () => {
      showSaveModal.value = true
    }

    const confirmSave = () => {
      if (templateName.value.trim()) {
        const template = {
          id: Date.now(),
          name: templateName.value,
          schema: JSON.parse(JSON.stringify(formSchema.value))
        }
        
        // Save to localStorage (in a real app, this would be IndexedDB)
        const templates = JSON.parse(localStorage.getItem('formTemplates') || '[]')
        templates.push(template)
        localStorage.setItem('formTemplates', JSON.stringify(templates))
        
        templateName.value = ''
        showSaveModal.value = false
      }
    }

    const cancelSave = () => {
      showSaveModal.value = false
      templateName.value = ''
    }

    const loadForm = () => {
      const templates = JSON.parse(localStorage.getItem('formTemplates') || '[]')
      savedTemplates.value = templates
      showLoadModal.value = true
    }

    const loadTemplate = (template) => {
      formSchema.value = JSON.parse(JSON.stringify(template.schema))
      // Reset form data
      Object.keys(formData).forEach(key => delete formData[key])
      template.schema.forEach(field => {
        formData[field.id] = ''
      })
      showLoadModal.value = false
    }

    const cancelLoad = () => {
      showLoadModal.value = false
    }

    // Initialize
    onMounted(() => {
      // Check for saved dark mode preference
      const savedDarkMode = localStorage.getItem('darkMode') === 'true'
      isDarkMode.value = savedDarkMode
    })

    return {
      // State
      isDarkMode,
      formSchema,
      formData,
      editingField,
      showSaveModal,
      showLoadModal,
      templateName,
      savedTemplates,
      errors,
      formElements,
      
      // Methods
      toggleDarkMode,
      startDrag,
      onDrop,
      getFieldComponent,
      editField,
      closeEdit,
      removeField,
      resetForm: resetFormBuilder,
      submitForm,
      exportForm,
      importForm,
      saveForm,
      confirmSave,
      cancelSave,
      loadForm,
      loadTemplate,
      cancelLoad
    }
  }
})
</script>

<style scoped>
.form-builder {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
  color: #333;
  transition: background-color 0.3s, color 0.3s;
}

.form-builder.dark {
  background-color: #1a1a1a;
  color: #f0f0f0;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #ffffff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  border-bottom: 1px solid #e0e0e0;
}

.form-builder.dark .toolbar {
  background-color: #2d2d2d;
  border-bottom: 1px solid #444;
}

.toolbar h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #2c3e50;
}

.form-builder.dark .toolbar h1 {
  color: #ecf0f1;
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.btn-primary, .btn-secondary {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-primary:hover {
  background-color: #2980b9;
}

.btn-secondary {
  background-color: #ecf0f1;
  color: #2c3e50;
}

.btn-secondary:hover {
  background-color: #d5dbdb;
}

.form-builder.dark .btn-primary {
  background-color: #3498db;
}

.form-builder.dark .btn-secondary {
  background-color: #444;
  color: #ecf0f1;
}

.icon-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-button:hover {
  background-color: #eee;
}

.form-builder.dark .icon-button:hover {
  background-color: #444;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.toolbox {
  width: 250px;
  padding: 1.5rem;
  background-color: #ffffff;
  border-right: 1px solid #e0e0e0;
  overflow-y: auto;
}

.form-builder.dark .toolbox {
  background-color: #2d2d2d;
  border-right: 1px solid #444;
}

.toolbox h3 {
  margin-top: 0;
  color: #2c3e50;
}

.form-builder.dark .toolbox h3 {
  color: #ecf0f1;
}

.draggable-element {
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background-color: #f8f9fa;
  border: 1px dashed #3498db;
  border-radius: 4px;
  cursor: grab;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s;
}

.draggable-element:hover {
  background-color: #e3f2fd;
  transform: translateY(-2px);
}

.form-builder.dark .draggable-element {
  background-color: #3a3a3a;
  border-color: #3498db;
}

.form-builder.dark .draggable-element:hover {
  background-color: #2c3e50;
}

.preview-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  background-color: #fafafa;
  overflow-y: auto;
}

.form-builder.dark .preview-panel {
  background-color: #1e1e1e;
}

.drop-zone {
  flex: 1;
  min-height: 400px;
  border: 2px dashed #bdc3c7;
  border-radius: 8px;
  padding: 1rem;
  background-color: #ffffff;
  transition: all 0.3s;
}

.form-builder.dark .drop-zone {
  background-color: #2d2d2d;
  border-color: #555;
}

.drop-zone:hover {
  border-color: #3498db;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #7f8c8d;
  font-size: 1.1rem;
}

.form-builder.dark .empty-state {
  color: #95a5a6;
}

.form-container {
  min-height: 100%;
}

.form-field {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  border: 1px solid #e0e0e0;
  transition: all 0.3s;
}

.form-field:hover {
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
  border-color: #3498db;
}

.form-builder.dark .form-field {
  background-color: #2d2d2d;
  border-color: #444;
}

.form-builder.dark .form-field:hover {
  border-color: #3498db;
}

.field-header {
  display: flex;
  align-items: center;
  margin-bottom: 0.75rem;
}

.drag-handle {
  cursor: move;
  padding: 0.25rem;
  margin-right: 0.5rem;
  color: #95a5a6;
}

.field-label {
  flex: 1;
  font-weight: 500;
  color: #2c3e50;
}

.form-builder.dark .field-label {
  color: #ecf0f1;
}

.field-actions {
  display: flex;
  gap: 0.25rem;
}

.icon-button.small {
  padding: 0.25rem;
  font-size: 0.8rem;
}

.field-wrapper {
  margin-top: 0.5rem;
}

.form-input, .form-textarea, .form-select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #bdc3c7;
  border-radius: 4px;
  font-size: 1rem;
  transition: border-color 0.2s;
  background-color: #ffffff;
  color: #333;
}

.form-builder.dark .form-input,
.form-builder.dark .form-textarea,
.form-builder.dark .form-select {
  background-color: #3a3a3a;
  border-color: #555;
  color: #f0f0f0;
}

.form-input:focus, .form-textarea:focus, .form-select:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.form-checkbox {
  margin-right: 0.5rem;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
}

.form-textarea {
  min-height: 100px;
  resize: vertical;
}

.error {
  border-color: #e74c3c !important;
}

.error-message {
  color: #e74c3c;
  font-size: 0.85rem;
  margin-top: 0.25rem;
  display: block;
}

.preview-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1rem 0;
}

.properties-panel {
  width: 300px;
  padding: 1.5rem;
  background-color: #ffffff;
  border-left: 1px solid #e0e0e0;
  overflow-y: auto;
}

.form-builder.dark .properties-panel {
  background-color: #2d2d2d;
  border-left: 1px solid #444;
}

.properties-panel h3 {
  margin-top: 0;
  color: #2c3e50;
}

.form-builder.dark .properties-panel h3 {
  color: #ecf0f1;
}

.property-group {
  margin-bottom: 1.5rem;
}

.property-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #2c3e50;
}

.form-builder.dark .property-group label {
  color: #ecf0f1;
}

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

.modal {
  background-color: #ffffff;
  border-radius: 8px;
  padding: 2rem;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
}

.form-builder.dark .modal {
  background-color: #2d2d2d;
}

.modal h3 {
  margin-top: 0;
  color: #2c3e50;
}

.form-builder.dark .modal h3 {
  color: #ecf0f1;
}

.template-list {
  max-height: 300px;
  overflow-y: auto;
  margin: 1rem 0;
}

.template-item {
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background-color: #f8f9fa;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.template-item:hover {
  background-color: #e3f2fd;
}

.form-builder.dark .template-item {
  background-color: #3a3a3a;
}

.form-builder.dark .template-item:hover {
  background-color: #2c3e50;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

.ghost {
  opacity: 0.5;
  background: #3498db;
}

/* Icons (using CSS classes for simplicity) */
.text-icon::before { content: "T"; }
.textarea-icon::before { content: "A"; }
.select-icon::before { content: "▼"; }
.checkbox-icon::before { content: "☑"; }
.radio-icon::before { content: "◉"; }
.date-icon::before { content: "📅"; }
.number-icon::before { content: "123"; }
.edit-icon::before { content: "✎"; }
.delete-icon::before { content: "✕"; }
.sun-icon::before { content: "☀"; }
.moon-icon::before { content: "🌙"; }

/* Responsive design */
@media (max-width: 768px) {
  .main-content {
    flex-direction: column;
  }
  
  .toolbox, .properties-panel {
    width: 100%;
  }
  
  .toolbox {
    order: 2;
    border-right: none;
    border-top: 1px solid #e0e0e0;
  }
  
  .properties-panel {
    order: 3;
    border-left: none;
    border-top: 1px solid #e0e0e0;
  }
}
</style>
