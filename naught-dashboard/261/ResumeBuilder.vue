<template>
  <div class="resume-builder">
    <!-- Header Controls -->
    <header class="builder-header">
      <h1>Interactive Resume Builder</h1>
      <div class="controls">
        <button @click="saveResume" class="btn-primary">Save</button>
        <button @click="exportToPDF" class="btn-secondary">Export PDF</button>
        <button @click="togglePreviewMode" class="btn-secondary">
          {{ previewMode ? 'Edit Mode' : 'Preview Mode' }}
        </button>
        <select v-model="selectedTemplate" @change="applyTemplate">
          <option value="minimal">Minimal</option>
          <option value="modern">Modern</option>
          <option value="creative">Creative</option>
        </select>
        <button @click="openThemeCustomizer" class="btn-secondary">Customize Theme</button>
      </div>
    </header>

    <div class="builder-container">
      <!-- Sidebar with Sections -->
      <aside class="sidebar" v-if="!previewMode">
        <h2>Sections</h2>
        <draggable 
          v-model="sectionsOrder" 
          tag="ul" 
          class="sections-list"
          handle=".drag-handle"
        >
          <li 
            v-for="section in sectionsOrder" 
            :key="section.id"
            class="section-item"
            :class="{ active: activeSection === section.id }"
            @click="setActiveSection(section.id)"
          >
            <span class="drag-handle">⋮⋮</span>
            {{ section.title }}
          </li>
        </draggable>
        
        <button @click="addNewSection" class="btn-add-section">+ Add Section</button>
        
        <div class="version-history">
          <h3>Version History</h3>
          <ul>
            <li v-for="(version, index) in versionHistory" :key="index">
              <button @click="loadVersion(index)" class="version-btn">
                Version {{ versionHistory.length - index }}
              </button>
            </li>
          </ul>
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="content-area">
        <div 
          v-if="!previewMode" 
          class="theme-customizer"
          :class="{ open: showThemeCustomizer }"
        >
          <h3>Theme Customization</h3>
          <div class="theme-options">
            <label>
              Primary Color:
              <input type="color" v-model="theme.primaryColor">
            </label>
            <label>
              Secondary Color:
              <input type="color" v-model="theme.secondaryColor">
            </label>
            <label>
              Font Family:
              <select v-model="theme.fontFamily">
                <option value="Arial, sans-serif">Arial</option>
                <option value="'Times New Roman', serif">Times New Roman</option>
                <option value="'Courier New', monospace">Courier New</option>
                <option value="'Georgia', serif">Georgia</option>
              </select>
            </label>
          </div>
          <button @click="closeThemeCustomizer" class="btn-close">Close</button>
        </div>

        <!-- Resume Preview/Editor -->
        <div 
          class="resume-preview" 
          :class="[selectedTemplate, { preview: previewMode }]"
          :style="themeStyles"
        >
          <section 
            v-for="section in orderedSections" 
            :key="section.id"
            class="resume-section"
            :class="{ editing: activeSection === section.id && !previewMode }"
          >
            <div class="section-header">
              <h2>{{ section.title }}</h2>
              <button 
                v-if="!previewMode" 
                @click="removeSection(section.id)"
                class="remove-btn"
              >×</button>
            </div>
            
            <!-- Basic Info Section -->
            <div v-if="section.type === 'basicInfo'" class="section-content">
              <div v-if="!previewMode" class="editable-field">
                <label>Name:</label>
                <input v-model="resumeData.basicInfo.name" placeholder="Your Name">
              </div>
              <h1 v-else>{{ resumeData.basicInfo.name }}</h1>
              
              <div v-if="!previewMode" class="editable-field">
                <label>Title:</label>
                <input v-model="resumeData.basicInfo.title" placeholder="Professional Title">
              </div>
              <p v-else class="title">{{ resumeData.basicInfo.title }}</p>
              
              <div class="contact-info">
                <div v-if="!previewMode" class="editable-field">
                  <label>Email:</label>
                  <input v-model="resumeData.basicInfo.email" placeholder="Email">
                </div>
                <p v-else>{{ resumeData.basicInfo.email }}</p>
                
                <div v-if="!previewMode" class="editable-field">
                  <label>Phone:</label>
                  <input v-model="resumeData.basicInfo.phone" placeholder="Phone">
                </div>
                <p v-else>{{ resumeData.basicInfo.phone }}</p>
                
                <div v-if="!previewMode" class="editable-field">
                  <label>Location:</label>
                  <input v-model="resumeData.basicInfo.location" placeholder="City, Country">
                </div>
                <p v-else>{{ resumeData.basicInfo.location }}</p>
              </div>
            </div>
            
            <!-- Experience Section -->
            <div v-else-if="section.type === 'experience'" class="section-content">
              <div 
                v-for="(exp, index) in resumeData.experience" 
                :key="index" 
                class="experience-item"
              >
                <div class="exp-header">
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="exp.position" placeholder="Position">
                  </div>
                  <h3 v-else>{{ exp.position }}</h3>
                  
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="exp.company" placeholder="Company">
                  </div>
                  <p v-else class="company">{{ exp.company }}</p>
                  
                  <div v-if="!previewMode" class="editable-field date-field">
                    <input v-model="exp.startDate" placeholder="Start Date">
                    <span>-</span>
                    <input v-model="exp.endDate" placeholder="End Date">
                  </div>
                  <p v-else class="date">{{ exp.startDate }} - {{ exp.endDate }}</p>
                </div>
                
                <div v-if="!previewMode" class="editable-field">
                  <textarea v-model="exp.description" placeholder="Job Description"></textarea>
                </div>
                <p v-else class="description">{{ exp.description }}</p>
                
                <button 
                  v-if="!previewMode" 
                  @click="removeExperience(index)"
                  class="remove-exp-btn"
                >Remove</button>
              </div>
              <button 
                v-if="!previewMode" 
                @click="addExperience"
                class="btn-add"
              >+ Add Experience</button>
            </div>
            
            <!-- Education Section -->
            <div v-else-if="section.type === 'education'" class="section-content">
              <div 
                v-for="(edu, index) in resumeData.education" 
                :key="index" 
                class="education-item"
              >
                <div class="edu-header">
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="edu.degree" placeholder="Degree">
                  </div>
                  <h3 v-else>{{ edu.degree }}</h3>
                  
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="edu.institution" placeholder="Institution">
                  </div>
                  <p v-else class="institution">{{ edu.institution }}</p>
                  
                  <div v-if="!previewMode" class="editable-field date-field">
                    <input v-model="edu.startDate" placeholder="Start Date">
                    <span>-</span>
                    <input v-model="edu.endDate" placeholder="End Date">
                  </div>
                  <p v-else class="date">{{ edu.startDate }} - {{ edu.endDate }}</p>
                </div>
                
                <div v-if="!previewMode" class="editable-field">
                  <textarea v-model="edu.description" placeholder="Description"></textarea>
                </div>
                <p v-else class="description">{{ edu.description }}</p>
                
                <button 
                  v-if="!previewMode" 
                  @click="removeEducation(index)"
                  class="remove-edu-btn"
                >Remove</button>
              </div>
              <button 
                v-if="!previewMode" 
                @click="addEducation"
                class="btn-add"
              >+ Add Education</button>
            </div>
            
            <!-- Skills Section -->
            <div v-else-if="section.type === 'skills'" class="section-content">
              <div 
                v-for="(skill, index) in resumeData.skills" 
                :key="index" 
                class="skill-item"
              >
                <div v-if="!previewMode" class="editable-field">
                  <input v-model="skill.name" placeholder="Skill Name">
                </div>
                <span v-else>{{ skill.name }}</span>
                
                <div v-if="!previewMode" class="skill-level-edit">
                  <label>Level (1-5):</label>
                  <input 
                    type="number" 
                    v-model.number="skill.level" 
                    min="1" 
                    max="5"
                  >
                </div>
                <div v-else class="skill-level-display">
                  <div class="stars">
                    <span 
                      v-for="i in 5" 
                      :key="i" 
                      class="star"
                      :class="{ filled: i <= skill.level }"
                    >★</span>
                  </div>
                  <div class="bars">
                    <div 
                      v-for="i in 5" 
                      :key="i" 
                      class="bar"
                      :class="{ filled: i <= skill.level }"
                    ></div>
                  </div>
                </div>
                
                <button 
                  v-if="!previewMode" 
                  @click="removeSkill(index)"
                  class="remove-skill-btn"
                >Remove</button>
              </div>
              <button 
                v-if="!previewMode" 
                @click="addSkill"
                class="btn-add"
              >+ Add Skill</button>
            </div>
            
            <!-- Projects Section -->
            <div v-else-if="section.type === 'projects'" class="section-content">
              <div 
                v-for="(project, index) in resumeData.projects" 
                :key="index" 
                class="project-item"
              >
                <div class="project-header">
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="project.name" placeholder="Project Name">
                  </div>
                  <h3 v-else>{{ project.name }}</h3>
                  
                  <div v-if="!previewMode" class="editable-field">
                    <input v-model="project.technologies" placeholder="Technologies Used">
                  </div>
                  <p v-else class="technologies">{{ project.technologies }}</p>
                </div>
                
                <div v-if="!previewMode" class="editable-field">
                  <textarea v-model="project.description" placeholder="Project Description"></textarea>
                </div>
                <p v-else class="description">{{ project.description }}</p>
                
                <div v-if="!previewMode" class="editable-field">
                  <input v-model="project.link" placeholder="Project Link">
                </div>
                <p v-else class="link"><a :href="project.link" target="_blank">{{ project.link }}</a></p>
                
                <button 
                  v-if="!previewMode" 
                  @click="removeProject(index)"
                  class="remove-project-btn"
                >Remove</button>
              </div>
              <button 
                v-if="!previewMode" 
                @click="addProject"
                class="btn-add"
              >+ Add Project</button>
            </div>
          </section>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
  // CSWID-2025-00S39Z
import draggable from 'vuedraggable'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

export default {
  name: 'InteractiveResumeBuilder',
  components: {
    draggable
  },
  data() {
    return {
      previewMode: false,
      showThemeCustomizer: false,
      selectedTemplate: 'minimal',
      activeSection: 'basicInfo',
      versionHistory: [],
      
      // Theme customization
      theme: {
        primaryColor: '#2c3e50',
        secondaryColor: '#3498db',
        fontFamily: 'Arial, sans-serif'
      },
      
      // Sections configuration
      sectionsOrder: [
        { id: 'basicInfo', title: 'Basic Info', type: 'basicInfo' },
        { id: 'experience', title: 'Experience', type: 'experience' },
        { id: 'education', title: 'Education', type: 'education' },
        { id: 'skills', title: 'Skills', type: 'skills' },
        { id: 'projects', title: 'Projects', type: 'projects' }
      ],
      
      // Resume data
      resumeData: {
        basicInfo: {
          name: '',
          title: '',
          email: '',
          phone: '',
          location: ''
        },
        experience: [],
        education: [],
        skills: [],
        projects: []
      }
    }
  },
  
  computed: {
    orderedSections() {
      return this.sectionsOrder.map(section => {
        return {
          ...section,
          content: this.resumeData[section.type]
        }
      })
    },
    
    themeStyles() {
      return {
        '--primary-color': this.theme.primaryColor,
        '--secondary-color': this.theme.secondaryColor,
        '--font-family': this.theme.fontFamily
      }
    }
  },
  
  methods: {
    togglePreviewMode() {
      this.previewMode = !this.previewMode
    },
    
    setActiveSection(sectionId) {
      this.activeSection = sectionId
    },
    
    saveResume() {
      // Save to IndexedDB logic would go here
      // For now we'll just add to version history
      this.versionHistory.unshift(JSON.parse(JSON.stringify(this.resumeData)))
      if (this.versionHistory.length > 3) {
        this.versionHistory.pop()
      }
      alert('Resume saved!')
    },
    
    loadVersion(index) {
      this.resumeData = JSON.parse(JSON.stringify(this.versionHistory[index]))
    },
    
    exportToPDF() {
      const element = document.querySelector('.resume-preview')
      html2canvas(element).then(canvas => {
        const imgData = canvas.toDataURL('image/png')
        const pdf = new jsPDF()
        const imgWidth = 210
        const pageHeight = 295
        const imgHeight = canvas.height * imgWidth / canvas.width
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
      })
    },
    
    applyTemplate() {
      // Template application logic
    },
    
    openThemeCustomizer() {
      this.showThemeCustomizer = true
    },
    
    closeThemeCustomizer() {
      this.showThemeCustomizer = false
    },
    
    addNewSection() {
      // Logic to add custom sections
    },
    
    removeSection(sectionId) {
      const index = this.sectionsOrder.findIndex(s => s.id === sectionId)
      if (index !== -1) {
        this.sectionsOrder.splice(index, 1)
      }
    },
    
    // Experience methods
    addExperience() {
      this.resumeData.experience.push({
        position: '',
        company: '',
        startDate: '',
        endDate: '',
        description: ''
      })
    },
    
    removeExperience(index) {
      this.resumeData.experience.splice(index, 1)
    },
    
    // Education methods
    addEducation() {
      this.resumeData.education.push({
        degree: '',
        institution: '',
        startDate: '',
        endDate: '',
        description: ''
      })
    },
    
    removeEducation(index) {
      this.resumeData.education.splice(index, 1)
    },
    
    // Skills methods
    addSkill() {
      this.resumeData.skills.push({
        name: '',
        level: 3
      })
    },
    
    removeSkill(index) {
      this.resumeData.skills.splice(index, 1)
    },
    
    // Projects methods
    addProject() {
      this.resumeData.projects.push({
        name: '',
        technologies: '',
        description: '',
        link: ''
      })
    },
    
    removeProject(index) {
      this.resumeData.projects.splice(index, 1)
    }
  },
  
  mounted() {
    // Initialize with sample data
    this.resumeData = {
      basicInfo: {
        name: 'John Doe',
        title: 'Software Engineer',
        email: 'john.doe@example.com',
        phone: '+1 (555) 123-4567',
        location: 'San Francisco, CA'
      },
      experience: [
        {
          position: 'Senior Developer',
          company: 'Tech Corp',
          startDate: 'Jan 2020',
          endDate: 'Present',
          description: 'Led development of cloud-based applications serving 1M+ users'
        }
      ],
      education: [
        {
          degree: 'B.S. Computer Science',
          institution: 'University of Technology',
          startDate: '2015',
          endDate: '2019',
          description: 'Graduated with honors, specialized in software engineering'
        }
      ],
      skills: [
        { name: 'JavaScript', level: 5 },
        { name: 'Vue.js', level: 4 },
        { name: 'Node.js', level: 4 },
        { name: 'Python', level: 3 }
      ],
      projects: [
        {
          name: 'E-commerce Platform',
          technologies: 'Vue.js, Node.js, MongoDB',
          description: 'Full-stack e-commerce solution with payment integration',
          link: 'https://github.com/example/project'
        }
      ]
    }
  }
}
</script>

<style scoped>
.resume-builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: var(--font-family, Arial, sans-serif);
}

.builder-header {
  background: #2c3e50;
  color: white;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.controls {
  display: flex;
  gap: 0.5rem;
}

.btn-primary, .btn-secondary, .btn-add-section, .btn-add, .version-btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-secondary, .btn-add-section {
  background: #95a5a6;
  color: white;
}

.btn-add {
  background: #2ecc71;
  color: white;
  margin-top: 1rem;
}

.btn-add-section {
  width: 100%;
  margin-top: 1rem;
}

.version-btn {
  background: #34495e;
  color: white;
  width: 100%;
  text-align: left;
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
  border-right: 1px solid #bdc3c7;
  overflow-y: auto;
}

.sections-list {
  list-style: none;
  padding: 0;
}

.section-item {
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  transition: all 0.3s;
}

.section-item:hover {
  background: #d5dbdb;
}

.section-item.active {
  background: #3498db;
  color: white;
}

.drag-handle {
  cursor: move;
  margin-right: 0.5rem;
  opacity: 0.5;
}

.version-history {
  margin-top: 2rem;
}

.version-history h3 {
  margin-top: 0;
}

.content-area {
  flex: 1;
  overflow-y: auto;
  position: relative;
}

.theme-customizer {
  position: absolute;
  top: 0;
  right: -300px;
  width: 300px;
  background: white;
  padding: 1rem;
  box-shadow: -2px 0 5px rgba(0,0,0,0.1);
  z-index: 10;
  transition: right 0.3s;
}

.theme-customizer.open {
  right: 0;
}

.theme-options {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.theme-options label {
  display: flex;
  flex-direction: column;
}

.resume-preview {
  padding: 2rem;
  min-height: 100%;
  background: white;
}

.resume-preview.minimal {
  font-family: 'Georgia', serif;
}

.resume-preview.modern {
  font-family: 'Arial', sans-serif;
}

.resume-preview.creative {
  font-family: 'Courier New', monospace;
}

.resume-section {
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #eee;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.section-header h2 {
  color: var(--primary-color, #2c3e50);
  margin: 0;
}

.remove-btn {
  background: #e74c3c;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
}

.editable-field {
  margin-bottom: 0.5rem;
}

.editable-field label {
  display: block;
  font-weight: bold;
  margin-bottom: 0.25rem;
}

.editable-field input,
.editable-field textarea {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: inherit;
}

.date-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.contact-info {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.experience-item,
.education-item,
.skill-item,
.project-item {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 4px;
  margin-bottom: 1rem;
  position: relative;
}

.exp-header,
.edu-header,
.project-header {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 0.5rem;
}

.exp-header h3,
.edu-header h3,
.project-header h3 {
  margin: 0 0 0.5rem 0;
}

.company,
.institution,
.date,
.technologies {
  margin: 0 0 0.5rem 0;
  color: #7f8c8d;
}

.description {
  margin: 0.5rem 0;
}

.remove-exp-btn,
.remove-edu-btn,
.remove-skill-btn,
.remove-project-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  background: #e74c3c;
  color: white;
  border: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  cursor: pointer;
}

.skill-level-edit {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0.5rem 0;
}

.skill-level-edit input {
  width: 60px;
}

.skill-level-display {
  margin: 0.5rem 0;
}

.stars .star {
  color: #bdc3c7;
}

.stars .star.filled {
  color: #f1c40f;
}

.bars {
  display: flex;
  gap: 2px;
  margin-top: 5px;
}

.bar {
  width: 20px;
  height: 10px;
  background: #bdc3c7;
}

.bar.filled {
  background: var(--secondary-color, #3498db);
}

.link a {
  color: var(--secondary-color, #3498db);
  text-decoration: none;
}

.link a:hover {
  text-decoration: underline;
}

@media print {
  .resume-preview {
    padding: 0;
    box-shadow: none;
  }
  
  .resume-section {
    break-inside: avoid;
  }
}
</style>
