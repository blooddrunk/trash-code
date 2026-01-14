<template>
  <div class="resume-builder">
    <!-- Header Controls -->
    <div class="header-controls">
      <div class="left-controls">
        <select v-model="selectedTemplate" @change="loadTemplate">
          <option value="minimal">Minimal</option>
          <option value="modern">Modern</option>
          <option value="creative">Creative</option>
        </select>
        
        <select v-model="selectedFont">
          <option value="Arial">Arial</option>
          <option value="Helvetica">Helvetica</option>
          <option value="Georgia">Georgia</option>
          <option value="Times New Roman">Times New Roman</option>
        </select>
        
        <input type="color" v-model="primaryColor" @input="updateTheme">
        
        <button @click="toggleEditMode">{{ isEditing ? 'Preview' : 'Edit' }}</button>
        <button @click="printResume">Print</button>
        <button @click="exportToPDF">Export PDF</button>
        <button @click="exportJSON">Export JSON</button>
        <label class="file-input-label">
          Import JSON
          <input type="file" @change="importJSON" accept=".json" class="file-input">
        </label>
      </div>
      
      <div class="right-controls">
        <button @click="saveVersion" :disabled="!isEditing">Save Version</button>
        <select v-model="selectedVersion" @change="loadVersion" v-if="versions.length > 1">
          <option v-for="(version, index) in versions" :key="index" :value="index">
            Version {{ index + 1 }} - {{ new Date(version.timestamp).toLocaleString() }}
          </option>
        </select>
      </div>
    </div>

    <!-- Resume Preview/Edit Area -->
    <div 
      class="resume-container" 
      :class="{ 'edit-mode': isEditing, 'preview-mode': !isEditing }"
      :style="{ fontFamily: selectedFont, '--primary-color': primaryColor }"
    >
      <div 
        class="resume-content" 
        :class="`template-${selectedTemplate}`"
        ref="resumeContent"
      >
        <!-- Draggable Sections -->
        <draggable 
          v-model="sections" 
          :disabled="!isEditing"
          item-key="id"
          handle=".drag-handle"
          ghost-class="ghost"
          animation="200"
        >
          <template #item="{ element }">
            <div class="section-wrapper" :class="element.type">
              <div v-if="isEditing" class="section-controls">
                <span class="drag-handle">⋮⋮</span>
                <button @click="removeSection(element.id)" class="remove-btn">×</button>
              </div>
              
              <component 
                :is="getComponentName(element.type)"
                :data="element.data"
                :is-editing="isEditing"
                @update="updateSectionData(element.id, $event)"
              />
            </div>
          </template>
        </draggable>
        
        <!-- Add Section Button (Edit Mode Only) -->
        <div v-if="isEditing" class="add-section-controls">
          <button 
            v-for="sectionType in availableSections" 
            :key="sectionType"
            @click="addSection(sectionType)"
            class="add-section-btn"
          >
            + Add {{ sectionType }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// CSWID-2025-00SSEZ
import { ref, reactive, onMounted, watch } from 'vue'
import draggable from 'vuedraggable'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

// Section Components
const BasicInfo = {
  props: ['data', 'isEditing'],
  emits: ['update'],
  template: `
    <div class="basic-info-section">
      <div v-if="isEditing" class="edit-fields">
        <input v-model="localData.name" placeholder="Full Name" @input="emitUpdate" />
        <input v-model="localData.title" placeholder="Professional Title" @input="emitUpdate" />
        <input v-model="localData.email" placeholder="Email" @input="emitUpdate" />
        <input v-model="localData.phone" placeholder="Phone" @input="emitUpdate" />
        <textarea v-model="localData.summary" placeholder="Professional Summary" @input="emitUpdate"></textarea>
      </div>
      <div v-else class="preview-content">
        <h1>{{ data.name }}</h1>
        <h2>{{ data.title }}</h2>
        <div class="contact-info">
          <span v-if="data.email">{{ data.email }}</span>
          <span v-if="data.phone">{{ data.phone }}</span>
        </div>
        <p class="summary" v-if="data.summary">{{ data.summary }}</p>
      </div>
    </div>
  `,
  data() {
    return {
      localData: { ...this.data }
    }
  },
  watch: {
    data: {
      handler(newVal) {
        this.localData = { ...newVal }
      },
      deep: true
    }
  },
  methods: {
    emitUpdate() {
      this.$emit('update', this.localData)
    }
  }
}

const Experience = {
  props: ['data', 'isEditing'],
  emits: ['update'],
  template: `
    <div class="experience-section">
      <h2>Experience</h2>
      <div v-if="isEditing" class="edit-items">
        <div v-for="(item, index) in localData" :key="index" class="experience-item edit">
          <input v-model="item.company" placeholder="Company" @input="emitUpdate" />
          <input v-model="item.position" placeholder="Position" @input="emitUpdate" />
          <div class="date-range">
            <input v-model="item.startDate" placeholder="Start Date" @input="emitUpdate" />
            <input v-model="item.endDate" placeholder="End Date" @input="emitUpdate" />
          </div>
          <textarea v-model="item.description" placeholder="Description" @input="emitUpdate"></textarea>
          <button @click="removeItem(index)" class="remove-item">×</button>
        </div>
        <button @click="addItem" class="add-item">+ Add Experience</button>
      </div>
      <div v-else class="preview-items">
        <div v-for="(item, index) in data" :key="index" class="experience-item">
          <h3>{{ item.position }} at {{ item.company }}</h3>
          <div class="date-range">{{ item.startDate }} - {{ item.endDate }}</div>
          <p>{{ item.description }}</p>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      localData: [...this.data]
    }
  },
  watch: {
    data: {
      handler(newVal) {
        this.localData = [...newVal]
      },
      deep: true
    }
  },
  methods: {
    emitUpdate() {
      this.$emit('update', this.localData)
    },
    addItem() {
      this.localData.push({
        company: '',
        position: '',
        startDate: '',
        endDate: '',
        description: ''
      })
      this.emitUpdate()
    },
    removeItem(index) {
      this.localData.splice(index, 1)
      this.emitUpdate()
    }
  }
}

const Education = {
  props: ['data', 'isEditing'],
  emits: ['update'],
  template: `
    <div class="education-section">
      <h2>Education</h2>
      <div v-if="isEditing" class="edit-items">
        <div v-for="(item, index) in localData" :key="index" class="education-item edit">
          <input v-model="item.institution" placeholder="Institution" @input="emitUpdate" />
          <input v-model="item.degree" placeholder="Degree" @input="emitUpdate" />
          <div class="date-range">
            <input v-model="item.startDate" placeholder="Start Date" @input="emitUpdate" />
            <input v-model="item.endDate" placeholder="End Date" @input="emitUpdate" />
          </div>
          <button @click="removeItem(index)" class="remove-item">×</button>
        </div>
        <button @click="addItem" class="add-item">+ Add Education</button>
      </div>
      <div v-else class="preview-items">
        <div v-for="(item, index) in data" :key="index" class="education-item">
          <h3>{{ item.degree }}</h3>
          <p>{{ item.institution }}</p>
          <div class="date-range">{{ item.startDate }} - {{ item.endDate }}</div>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      localData: [...this.data]
    }
  },
  watch: {
    data: {
      handler(newVal) {
        this.localData = [...newVal]
      },
      deep: true
    }
  },
  methods: {
    emitUpdate() {
      this.$emit('update', this.localData)
    },
    addItem() {
      this.localData.push({
        institution: '',
        degree: '',
        startDate: '',
        endDate: ''
      })
      this.emitUpdate()
    },
    removeItem(index) {
      this.localData.splice(index, 1)
      this.emitUpdate()
    }
  }
}

const Skills = {
  props: ['data', 'isEditing'],
  emits: ['update'],
  template: `
    <div class="skills-section">
      <h2>Skills</h2>
      <div v-if="isEditing" class="edit-items">
        <div v-for="(skill, index) in localData" :key="index" class="skill-item edit">
          <input v-model="skill.name" placeholder="Skill Name" @input="emitUpdate" />
          <select v-model="skill.level" @change="emitUpdate">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <button @click="removeSkill(index)" class="remove-item">×</button>
        </div>
        <button @click="addSkill" class="add-item">+ Add Skill</button>
      </div>
      <div v-else class="preview-items">
        <div v-for="(skill, index) in data" :key="index" class="skill-item">
          <span class="skill-name">{{ skill.name }}</span>
          <div class="skill-level">
            <div 
              v-for="i in 4" 
              :key="i" 
              class="level-indicator"
              :class="{ filled: i <= getLevelIndex(skill.level) }"
            ></div>
          </div>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      localData: [...this.data]
    }
  },
  watch: {
    data: {
      handler(newVal) {
        this.localData = [...newVal]
      },
      deep: true
    }
  },
  methods: {
    emitUpdate() {
      this.$emit('update', this.localData)
    },
    addSkill() {
      this.localData.push({
        name: '',
        level: 'intermediate'
      })
      this.emitUpdate()
    },
    removeSkill(index) {
      this.localData.splice(index, 1)
      this.emitUpdate()
    },
    getLevelIndex(level) {
      const levels = ['beginner', 'intermediate', 'advanced', 'expert']
      return levels.indexOf(level) + 1
    }
  }
}

const Projects = {
  props: ['data', 'isEditing'],
  emits: ['update'],
  template: `
    <div class="projects-section">
      <h2>Projects</h2>
      <div v-if="isEditing" class="edit-items">
        <div v-for="(project, index) in localData" :key="index" class="project-item edit">
          <input v-model="project.name" placeholder="Project Name" @input="emitUpdate" />
          <input v-model="project.technologies" placeholder="Technologies" @input="emitUpdate" />
          <textarea v-model="project.description" placeholder="Description" @input="emitUpdate"></textarea>
          <input v-model="project.link" placeholder="Project Link" @input="emitUpdate" />
          <button @click="removeProject(index)" class="remove-item">×</button>
        </div>
        <button @click="addProject" class="add-item">+ Add Project</button>
      </div>
      <div v-else class="preview-items">
        <div v-for="(project, index) in data" :key="index" class="project-item">
          <h3>{{ project.name }}</h3>
          <p class="technologies">{{ project.technologies }}</p>
          <p>{{ project.description }}</p>
          <a v-if="project.link" :href="project.link" target="_blank">{{ project.link }}</a>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      localData: [...this.data]
    }
  },
  watch: {
    data: {
      handler(newVal) {
        this.localData = [...newVal]
      },
      deep: true
    }
  },
  methods: {
    emitUpdate() {
      this.$emit('update', this.localData)
    },
    addProject() {
      this.localData.push({
        name: '',
        technologies: '',
        description: '',
        link: ''
      })
      this.emitUpdate()
    },
    removeProject(index) {
      this.localData.splice(index, 1)
      this.emitUpdate()
    }
  }
}

export default {
  name: 'ResumeBuilder',
  components: {
    draggable,
    BasicInfo,
    Experience,
    Education,
    Skills,
    Projects
  },
  setup() {
    // State
    const isEditing = ref(true)
    const selectedTemplate = ref('minimal')
    const selectedFont = ref('Arial')
    const primaryColor = ref('#3498db')
    const sections = ref([])
    const versions = ref([])
    const selectedVersion = ref(0)
    
    // Available sections to add
    const availableSections = ['Basic Info', 'Experience', 'Education', 'Skills', 'Projects']
    
    // Initialize with default sections
    const initializeSections = () => {
      sections.value = [
        {
          id: 'basic-info',
          type: 'Basic Info',
          data: {
            name: 'John Doe',
            title: 'Software Engineer',
            email: 'john.doe@example.com',
            phone: '(123) 456-7890',
            summary: 'Passionate software engineer with 5 years of experience in web development.'
          }
        },
        {
          id: 'experience',
          type: 'Experience',
          data: [
            {
              company: 'Tech Corp',
              position: 'Senior Developer',
              startDate: '2020',
              endDate: 'Present',
              description: 'Led development of multiple web applications using Vue.js and Node.js.'
            }
          ]
        },
        {
          id: 'education',
          type: 'Education',
          data: [
            {
              institution: 'University of Technology',
              degree: 'B.S. Computer Science',
              startDate: '2014',
              endDate: '2018'
            }
          ]
        },
        {
          id: 'skills',
          type: 'Skills',
          data: [
            { name: 'JavaScript', level: 'advanced' },
            { name: 'Vue.js', level: 'expert' },
            { name: 'Node.js', level: 'intermediate' },
            { name: 'CSS', level: 'advanced' }
          ]
        },
        {
          id: 'projects',
          type: 'Projects',
          data: [
            {
              name: 'E-commerce Platform',
              technologies: 'Vue.js, Node.js, MongoDB',
              description: 'Full-stack e-commerce solution with payment integration.',
              link: 'https://example.com'
            }
          ]
        }
      ]
    }
    
    // Toggle edit/preview mode
    const toggleEditMode = () => {
      isEditing.value = !isEditing.value
    }
    
    // Add a new section
    const addSection = (sectionType) => {
      const newSection = {
        id: `${sectionType.toLowerCase().replace(' ', '-')}-${Date.now()}`,
        type: sectionType,
        data: getDefaultData(sectionType)
      }
      sections.value.push(newSection)
    }
    
    // Get default data for section types
    const getDefaultData = (sectionType) => {
      switch(sectionType) {
        case 'Basic Info':
          return {
            name: '',
            title: '',
            email: '',
            phone: '',
            summary: ''
          }
        case 'Experience':
          return [{
            company: '',
            position: '',
            startDate: '',
            endDate: '',
            description: ''
          }]
        case 'Education':
          return [{
            institution: '',
            degree: '',
            startDate: '',
            endDate: ''
          }]
        case 'Skills':
          return [{
            name: '',
            level: 'intermediate'
          }]
        case 'Projects':
          return [{
            name: '',
            technologies: '',
            description: '',
            link: ''
          }]
        default:
          return {}
      }
    }
    
    // Remove a section
    const removeSection = (id) => {
      const index = sections.value.findIndex(section => section.id === id)
      if (index !== -1) {
        sections.value.splice(index, 1)
      }
    }
    
    // Update section data
    const updateSectionData = (id, newData) => {
      const section = sections.value.find(s => s.id === id)
      if (section) {
        section.data = newData
      }
    }
    
    // Get component name for section type
    const getComponentName = (type) => {
      return type.replace(' ', '')
    }
    
    // Save current version
    const saveVersion = () => {
      const version = {
        timestamp: Date.now(),
        sections: JSON.parse(JSON.stringify(sections.value)),
        template: selectedTemplate.value,
        font: selectedFont.value,
        color: primaryColor.value
      }
      
      // Keep only last 3 versions
      versions.value.unshift(version)
      if (versions.value.length > 3) {
        versions.value.pop()
      }
      
      selectedVersion.value = 0
    }
    
    // Load a specific version
    const loadVersion = () => {
      const version = versions.value[selectedVersion.value]
      if (version) {
        sections.value = JSON.parse(JSON.stringify(version.sections))
        selectedTemplate.value = version.template
        selectedFont.value = version.font
        primaryColor.value = version.color
      }
    }
    
    // Update theme
    const updateTheme = () => {
      // Theme updates are handled via CSS variables
    }
    
    // Load template
    const loadTemplate = () => {
      // Template loading is handled via CSS classes
    }
    
    // Export to PDF
    const exportToPDF = async () => {
      const element = document.querySelector('.resume-content')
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
    }
    
    // Print resume
    const printResume = () => {
      window.print()
    }
    
    // Export to JSON
    const exportJSON = () => {
      const data = {
        sections: sections.value,
        template: selectedTemplate.value,
        font: selectedFont.value,
        color: primaryColor.value
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'resume.json'
      a.click()
      URL.revokeObjectURL(url)
    }
    
    // Import from JSON
    const importJSON = (event) => {
      const file = event.target.files[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result)
            sections.value = data.sections || []
            selectedTemplate.value = data.template || 'minimal'
            selectedFont.value = data.font || 'Arial'
            primaryColor.value = data.color || '#3498db'
          } catch (error) {
            console.error('Error parsing JSON file:', error)
            alert('Invalid JSON file')
          }
        }
        reader.readAsText(file)
      }
    }
    
    // Initialize on mount
    onMounted(() => {
      initializeSections()
      saveVersion() // Save initial version
    })
    
    // Auto-save when sections change
    watch(sections, () => {
      // In a real app, you would save to IndexedDB here
      console.log('Auto-saving...')
    }, { deep: true })
    
    return {
      isEditing,
      selectedTemplate,
      selectedFont,
      primaryColor,
      sections,
      versions,
      selectedVersion,
      availableSections,
      toggleEditMode,
      addSection,
      removeSection,
      updateSectionData,
      getComponentName,
      saveVersion,
      loadVersion,
      updateTheme,
      loadTemplate,
      exportToPDF,
      printResume,
      exportJSON,
      importJSON
    }
  }
}
</script>

<style scoped>
.resume-builder {
  font-family: Arial, sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.header-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  flex-wrap: wrap;
  gap: 10px;
}

.left-controls, .right-controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

button {
  padding: 8px 16px;
  background: var(--primary-color, #3498db);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

button:hover {
  opacity: 0.9;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

select, input[type="color"] {
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.file-input-label {
  padding: 8px 16px;
  background: #6c757d;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.file-input {
  display: none;
}

.resume-container {
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.resume-content {
  min-height: 800px;
  padding: 40px;
  background: white;
}

/* Template Styles */
.template-minimal {
  font-family: Arial, sans-serif;
}

.template-modern {
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
}

.template-creative {
  font-family: 'Georgia', serif;
}

/* Section Styles */
.section-wrapper {
  margin-bottom: 30px;
  position: relative;
  padding: 20px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.section-wrapper:hover {
  box-shadow: 0 0 10px rgba(0,0,0,0.1);
}

.section-controls {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 5px;
  opacity: 0;
  transition: opacity 0.2s;
}

.section-wrapper:hover .section-controls {
  opacity: 1;
}

.drag-handle {
  cursor: move;
  padding: 5px;
  font-size: 18px;
}

.remove-btn {
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.add-section-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 20px;
  padding: 20px;
  border: 2px dashed #ddd;
  border-radius: 4px;
}

.add-section-btn {
  background: #2ecc71;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

/* Edit Mode Styles */
.edit-fields input,
.edit-fields textarea {
  width: 100%;
  padding: 10px;
  margin-bottom: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: inherit;
  font-size: 14px;
}

.edit-items {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.experience-item.edit,
.education-item.edit,
.skill-item.edit,
.project-item.edit {
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 4px;
  position: relative;
}

.date-range {
  display: flex;
  gap: 10px;
  margin: 10px 0;
}

.date-range input {
  flex: 1;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.remove-item {
  position: absolute;
  top: 10px;
  right: 10px;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.add-item {
  align-self: flex-start;
  background: #3498db;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
}

/* Preview Mode Styles */
.preview-content h1 {
  margin: 0 0 10px 0;
  font-size: 2.5em;
  color: var(--primary-color);
}

.preview-content h2 {
  margin: 0 0 15px 0;
  font-size: 1.5em;
  color: #555;
}

.contact-info {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
}

.summary {
  font-size: 1.1em;
  line-height: 1.6;
  color: #444;
}

.experience-item h3,
.education-item h3,
.project-item h3 {
  margin: 0 0 5px 0;
  color: var(--primary-color);
}

.experience-item .date-range,
.education-item .date-range {
  color: #666;
  font-style: italic;
  margin-bottom: 10px;
}

.experience-item p,
.education-item p,
.project-item p {
  margin: 0 0 15px 0;
  line-height: 1.5;
  color: #555;
}

.skill-item {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.skill-name {
  flex: 1;
  font-weight: 500;
}

.skill-level {
  display: flex;
  gap: 5px;
}

.level-indicator {
  width: 20px;
  height: 20px;
  border: 1px solid #ddd;
  border-radius: 2px;
}

.level-indicator.filled {
  background: var(--primary-color);
  border-color: var(--primary-color);
}

.technologies {
  font-weight: 500;
  color: var(--primary-color);
}

/* Print Styles */
@media print {
  .header-controls {
    display: none;
  }
  
  .resume-container {
    box-shadow: none;
    border: none;
  }
  
  .resume-content {
    padding: 0;
  }
  
  .section-wrapper {
    box-shadow: none;
  }
  
  .section-controls {
    display: none;
  }
}

/* Drag and Drop Styles */
.ghost {
  opacity: 0.5;
  background: #f0f0f0;
}

/* Responsive Design */
@media (max-width: 768px) {
  .header-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .left-controls, .right-controls {
    justify-content: center;
  }
  
  .resume-content {
    padding: 20px;
  }
}
</style>
