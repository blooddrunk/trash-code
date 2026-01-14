<template>
  <div class="resume-builder">
    <!-- Header Controls -->
    <header class="builder-header">
      <h1>Interactive Resume Builder</h1>
      <div class="controls">
        <button @click="saveResume" class="btn-primary">Save</button>
        <button @click="exportToPDF" class="btn-secondary">Export PDF</button>
        <button @click="exportJSON" class="btn-secondary">Export JSON</button>
        <label class="btn-secondary file-input-label">
          Import JSON
          <input type="file" @change="importJSON" accept=".json" class="file-input">
        </label>
        <select v-model="selectedTemplate" @change="applyTemplate">
          <option value="minimal">Minimal</option>
          <option value="modern">Modern</option>
          <option value="creative">Creative</option>
        </select>
      </div>
    </header>

    <div class="builder-container">
      <!-- Sidebar for Customization -->
      <aside class="sidebar">
        <div class="section">
          <h3>Theme Customization</h3>
          <div class="color-picker">
            <label>Primary Color:</label>
            <input type="color" v-model="theme.primaryColor">
          </div>
          <div class="font-selector">
            <label>Font Family:</label>
            <select v-model="theme.fontFamily">
              <option value="Arial, sans-serif">Arial</option>
              <option value="'Times New Roman', serif">Times New Roman</option>
              <option value="'Courier New', monospace">Courier New</option>
              <option value="'Georgia', serif">Georgia</option>
            </select>
          </div>
        </div>

        <div class="section">
          <h3>Templates</h3>
          <ul class="template-list">
            <li v-for="template in templates" :key="template.id" 
                @click="loadTemplate(template)"
                :class="{ active: currentTemplateId === template.id }">
              {{ template.name }}
            </li>
          </ul>
          <button @click="createNewTemplate" class="btn-small">New Template</button>
        </div>

        <div class="section">
          <h3>Version History</h3>
          <ul class="version-list">
            <li v-for="(version, index) in versions" :key="index" 
                @click="loadVersion(index)">
              Version {{ index + 1 }} - {{ new Date(version.timestamp).toLocaleString() }}
            </li>
          </ul>
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="main-content">
        <!-- Preview/Print Toggle -->
        <div class="view-toggle">
          <button :class="{ active: viewMode === 'edit' }" @click="viewMode = 'edit'">Edit Mode</button>
          <button :class="{ active: viewMode === 'preview' }" @click="viewMode = 'preview'">Preview</button>
          <button :class="{ active: viewMode === 'print' }" @click="viewMode = 'print'">Print</button>
        </div>

        <!-- Resume Preview Area -->
        <div ref="resumeContainer" class="resume-container" 
             :class="[selectedTemplate, viewMode, { dragging: isDragging }]">
          <div class="resume-content">
            <!-- Basic Info Section -->
            <draggable v-model="resume.sections" tag="div" class="sections-container"
                      @start="dragStart" @end="dragEnd" handle=".drag-handle">
              <div v-for="(section, index) in resume.sections" 
                   :key="section.id" 
                   class="section-card"
                   :class="section.type">
                <div class="section-header" v-if="viewMode === 'edit'">
                  <span class="drag-handle">☰</span>
                  <h3>{{ section.title }}</h3>
                  <button @click="removeSection(index)" class="remove-btn">×</button>
                </div>
                
                <div class="section-content">
                  <component 
                    :is="getComponentForSection(section.type)" 
                    :data="section.data"
                    :editable="viewMode === 'edit'"
                    @update="updateSectionData(index, $event)"
                  />
                </div>
              </div>
            </draggable>
            
            <!-- Add Section Button -->
            <div class="add-section" v-if="viewMode === 'edit'">
              <button @click="showAddSection = true" class="btn-add">+ Add Section</button>
            </div>
          </div>
        </div>
      </main>
    </div>

    <!-- Add Section Modal -->
    <div v-if="showAddSection" class="modal-overlay" @click="showAddSection = false">
      <div class="modal-content" @click.stop>
        <h2>Add New Section</h2>
        <div class="section-options">
          <button v-for="type in availableSections" 
                  :key="type" 
                  @click="addSection(type)"
                  class="section-option">
            {{ type }}
          </button>
        </div>
        <button @click="showAddSection = false" class="close-modal">Cancel</button>
      </div>
    </div>
  </div>
</template>

<script>
  // CSWID-2025-00SL8R
import { defineAsyncComponent } from 'vue'
import draggable from 'vuedraggable'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

// Async components for different section types
const BasicInfoSection = defineAsyncComponent(() => import('./sections/BasicInfoSection.vue'))
const ExperienceSection = defineAsyncComponent(() => import('./sections/ExperienceSection.vue'))
const EducationSection = defineAsyncComponent(() => import('./sections/EducationSection.vue'))
const SkillsSection = defineAsyncComponent(() => import('./sections/SkillsSection.vue'))
const ProjectsSection = defineAsyncComponent(() => import('./sections/ProjectsSection.vue'))

export default {
  name: 'InteractiveResumeBuilder',
  components: {
    draggable,
    BasicInfoSection,
    ExperienceSection,
    EducationSection,
    SkillsSection,
    ProjectsSection
  },
  data() {
    return {
      viewMode: 'edit', // edit, preview, print
      selectedTemplate: 'minimal',
      showAddSection: false,
      isDragging: false,
      currentTemplateId: null,
      
      // Resume data structure
      resume: {
        id: Date.now(),
        title: 'My Resume',
        sections: [
          {
            id: 'basic-info-1',
            type: 'Basic Info',
            title: 'Basic Information',
            data: {
              name: 'John Doe',
              title: 'Software Engineer',
              email: 'john.doe@example.com',
              phone: '(123) 456-7890',
              location: 'San Francisco, CA',
              summary: 'Passionate software engineer with 5 years of experience...'
            }
          }
        ]
      },
      
      // Theme customization
      theme: {
        primaryColor: '#3498db',
        fontFamily: 'Arial, sans-serif'
      },
      
      // Templates management
      templates: [
        { id: 'template-1', name: 'Professional Resume', data: {} },
        { id: 'template-2', name: 'Creative Portfolio', data: {} }
      ],
      
      // Version history (last 3 saves)
      versions: [
        { timestamp: Date.now(), data: {} }
      ],
      
      // Available section types
      availableSections: [
        'Experience',
        'Education',
        'Skills',
        'Projects'
      ]
    }
  },
  methods: {
    // Drag and drop handlers
    dragStart() {
      this.isDragging = true
    },
    dragEnd() {
      this.isDragging = false
      this.saveVersion()
    },
    
    // Section management
    addSection(type) {
      const newSection = {
        id: `${type.toLowerCase()}-${Date.now()}`,
        type: type,
        title: type,
        data: this.getDefaultDataForType(type)
      }
      
      this.resume.sections.push(newSection)
      this.showAddSection = false
      this.saveVersion()
    },
    
    removeSection(index) {
      this.resume.sections.splice(index, 1)
      this.saveVersion()
    },
    
    updateSectionData(index, data) {
      this.resume.sections[index].data = { ...this.resume.sections[index].data, ...data }
      this.autoSave()
    },
    
    getDefaultDataForType(type) {
      const defaults = {
        'Experience': { positions: [{ company: '', position: '', duration: '', description: '' }] },
        'Education': { degrees: [{ institution: '', degree: '', year: '' }] },
        'Skills': { skills: [{ name: '', level: 3 }] },
        'Projects': { projects: [{ name: '', description: '', technologies: [] }] }
      }
      return defaults[type] || {}
    },
    
    getComponentForSection(type) {
      const componentMap = {
        'Basic Info': 'BasicInfoSection',
        'Experience': 'ExperienceSection',
        'Education': 'EducationSection',
        'Skills': 'SkillsSection',
        'Projects': 'ProjectsSection'
      }
      return componentMap[type] || 'div'
    },
    
    // Template management
    createNewTemplate() {
      const newTemplate = {
        id: `template-${Date.now()}`,
        name: `New Template ${this.templates.length + 1}`,
        data: JSON.parse(JSON.stringify(this.resume))
      }
      this.templates.push(newTemplate)
      this.saveTemplates()
    },
    
    loadTemplate(template) {
      this.currentTemplateId = template.id
      // In a real app, this would load the template data
      this.applyTemplateStyles()
    },
    
    applyTemplate() {
      this.applyTemplateStyles()
    },
    
    applyTemplateStyles() {
      // Apply template-specific styles
      document.documentElement.style.setProperty('--primary-color', this.theme.primaryColor)
      document.documentElement.style.setProperty('--font-family', this.theme.fontFamily)
    },
    
    // Version control
    saveVersion() {
      const newVersion = {
        timestamp: Date.now(),
        data: JSON.parse(JSON.stringify(this.resume))
      }
      
      this.versions.unshift(newVersion)
      
      // Keep only last 3 versions
      if (this.versions.length > 3) {
        this.versions.pop()
      }
      
      this.saveVersions()
    },
    
    loadVersion(index) {
      if (this.versions[index]) {
        this.resume = JSON.parse(JSON.stringify(this.versions[index].data))
      }
    },
    
    // Save operations
    autoSave() {
      // Debounced save operation
      clearTimeout(this.saveTimeout)
      this.saveTimeout = setTimeout(() => {
        this.saveResume()
      }, 2000)
    },
    
    saveResume() {
      // Save to IndexedDB
      this.saveToIndexedDB()
      this.saveVersion()
    },
    
    async saveToIndexedDB() {
      try {
        const request = indexedDB.open('ResumeBuilderDB', 1)
        
        request.onupgradeneeded = function(event) {
          const db = event.target.result
          if (!db.objectStoreNames.contains('resumes')) {
            db.createObjectStore('resumes', { keyPath: 'id' })
          }
        }
        
        request.onsuccess = function(event) {
          const db = event.target.result
          const transaction = db.transaction(['resumes'], 'readwrite')
          const store = transaction.objectStore('resumes')
          store.put(this.resume)
        }.bind(this)
      } catch (error) {
        console.error('Error saving to IndexedDB:', error)
      }
    },
    
    // Export functionality
    async exportToPDF() {
      const element = this.$refs.resumeContainer
      const canvas = await html2canvas(element)
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF()
      const imgWidth = 210
      const pageHeight = 295
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      let heightLeft = imgHeight
      let position = 0
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight
      }
      
      pdf.save('resume.pdf')
    },
    
    exportJSON() {
      const dataStr = JSON.stringify(this.resume, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'resume.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    },
    
    importJSON(event) {
      const file = event.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target.result)
          this.resume = jsonData
          this.saveVersion()
        } catch (error) {
          console.error('Error parsing JSON file:', error)
          alert('Invalid JSON file')
        }
      }
      reader.readAsText(file)
    },
    
    // Storage methods (simplified)
    saveTemplates() {
      localStorage.setItem('resumeTemplates', JSON.stringify(this.templates))
    },
    
    saveVersions() {
      localStorage.setItem(`resumeVersions_${this.resume.id}`, JSON.stringify(this.versions))
    }
  },
  
  mounted() {
    // Load saved data
    this.applyTemplateStyles()
    
    // Load templates from localStorage
    const savedTemplates = localStorage.getItem('resumeTemplates')
    if (savedTemplates) {
      this.templates = JSON.parse(savedTemplates)
    }
    
    // Load versions
    const savedVersions = localStorage.getItem(`resumeVersions_${this.resume.id}`)
    if (savedVersions) {
      this.versions = JSON.parse(savedVersions)
    }
  },
  
  watch: {
    theme: {
      handler() {
        this.applyTemplateStyles()
      },
      deep: true
    }
  }
}
</script>

<style scoped>
/* CSS Variables for theming */
:root {
  --primary-color: #3498db;
  --secondary-color: #2c3e50;
  --background-color: #f8f9fa;
  --text-color: #333;
  --border-color: #ddd;
  --shadow: 0 2px 10px rgba(0,0,0,0.1);
  --font-family: Arial, sans-serif;
}

/* Base Styles */
.resume-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: var(--font-family);
}

.builder-header {
  background: var(--secondary-color);
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.controls {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-small {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-secondary {
  background: #7f8c8d;
  color: white;
}

.btn-small {
  background: #95a5a6;
  color: white;
  padding: 0.25rem 0.5rem;
  font-size: 0.9rem;
}

.file-input-label {
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.file-input {
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

.builder-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 250px;
  background: #ecf0f1;
  padding: 1rem;
  overflow-y: auto;
  border-right: 1px solid var(--border-color);
}

.section {
  margin-bottom: 1.5rem;
}

.section h3 {
  margin-top: 0;
  margin-bottom: 0.5rem;
  color: var(--secondary-color);
}

.color-picker, .font-selector {
  margin-bottom: 0.5rem;
}

.template-list, .version-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.template-list li, .version-list li {
  padding: 0.5rem;
  margin-bottom: 0.25rem;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid var(--border-color);
  transition: all 0.2s ease;
}

.template-list li:hover, .version-list li:hover {
  background: #d5dbdb;
}

.template-list li.active {
  background: var(--primary-color);
  color: white;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.view-toggle {
  display: flex;
  background: #ecf0f1;
  border-bottom: 1px solid var(--border-color);
}

.view-toggle button {
  flex: 1;
  padding: 0.75rem;
  border: none;
  background: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.view-toggle button:hover {
  background: #d5dbdb;
}

.view-toggle button.active {
  background: var(--primary-color);
  color: white;
}

.resume-container {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
  background: var(--background-color);
  transition: all 0.3s ease;
}

.resume-content {
  max-width: 800px;
  margin: 0 auto;
}

.sections-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.section-card {
  background: white;
  border-radius: 8px;
  box-shadow: var(--shadow);
  overflow: hidden;
  transition: all 0.3s ease;
  border: 1px solid var(--border-color);
}

.section-card:hover {
  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
}

.section-header {
  display: flex;
  align-items: center;
  padding: 1rem;
  background: #f8f9fa;
  border-bottom: 1px solid var(--border-color);
}

.drag-handle {
  cursor: move;
  padding: 0.5rem;
  margin-right: 0.5rem;
  color: #7f8c8d;
}

.remove-btn {
  margin-left: auto;
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #e74c3c;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.section-content {
  padding: 1.5rem;
}

.add-section {
  text-align: center;
  margin-top: 2rem;
}

.btn-add {
  background: var(--primary-color);
  color: white;
  border: none;
  padding: 1rem 2rem;
  border-radius: 30px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-add:hover {
  background: #2980b9;
  transform: translateY(-2px);
}

/* Modal Styles */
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

.modal-content {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  max-width: 500px;
  width: 90%;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
}

.section-options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0;
}

.section-option {
  padding: 1rem;
  background: #f8f9fa;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.section-option:hover {
  background: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
}

.close-modal {
  width: 100%;
  padding: 0.75rem;
  background: #7f8c8d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

/* Template Styles */
.resume-container.minimal .section-card {
  border: 1px solid #ddd;
  box-shadow: none;
}

.resume-container.modern .section-card {
  border-left: 4px solid var(--primary-color);
}

.resume-container.creative .section-card {
  transform: rotate(0deg);
  transition: transform 0.3s ease;
}

.resume-container.creative .section-card:hover {
  transform: rotate(1deg);
}

/* Print Styles */
.resume-container.print {
  padding: 0;
  background: white;
}

.resume-container.print .section-card {
  box-shadow: none;
  border: 1px solid #000;
}

/* Dragging State */
.resume-container.dragging .section-card {
  opacity: 0.7;
}

/* Responsive Design */
@media (max-width: 768px) {
  .builder-container {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--border-color);
  }
  
  .builder-header {
    flex-direction: column;
    gap: 1rem;
  }
  
  .controls {
    width: 100%;
    flex-wrap: wrap;
    justify-content: center;
  }
}
</style>
