<template>
  <!-- Main container for the AI Prompt Management Tool -->
  <div class="flex flex-col h-screen bg-gray-50">
    <!-- Header section with title and primary actions -->
    <header class="bg-white shadow-sm py-4 px-6 flex justify-between items-center">
      <h1 class="text-2xl font-bold text-gray-800">AI Prompt Management</h1>
      <!-- Action buttons for importing/exporting prompts -->
      <div class="space-x-2">
        <el-button @click="importPrompts" type="primary" plain>Import</el-button>
        <el-button @click="exportPrompts" type="success" plain>Export</el-button>
      </div>
    </header>

    <!-- Main content area with sidebar and main panel -->
    <div class="flex flex-1 overflow-hidden">
      <!-- Sidebar for navigation and filtering -->
      <aside class="w-64 bg-white border-r border-gray-200 p-4 overflow-y-auto">
        <!-- Search input for filtering prompts -->
        <div class="mb-4">
          <el-input
            v-model="searchQuery"
            placeholder="Search prompts..."
            clearable
            prefix-icon="Search"
          />
        </div>

        <!-- Category filter section -->
        <div class="mb-6">
          <h3 class="font-semibold mb-2">Categories</h3>
          <el-checkbox-group v-model="selectedCategories">
            <el-checkbox 
              v-for="category in categories" 
              :key="category.id" 
              :label="category.id"
              class="block mb-1"
            >
              {{ category.name }}
            </el-checkbox>
          </el-checkbox-group>
        </div>

        <!-- Tag filter section -->
        <div>
          <h3 class="font-semibold mb-2">Tags</h3>
          <el-checkbox-group v-model="selectedTags">
            <el-checkbox 
              v-for="tag in tags" 
              :key="tag.id" 
              :label="tag.id"
              class="block mb-1"
            >
              {{ tag.name }}
            </el-checkbox>
          </el-checkbox-group>
        </div>
      </aside>

      <!-- Main content panel -->
      <main class="flex-1 overflow-auto p-6">
        <!-- Prompt list section -->
        <section class="mb-8">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-semibold">Prompts</h2>
            <!-- Button to create new prompt -->
            <el-button @click="createNewPrompt" type="primary">New Prompt</el-button>
          </div>

          <!-- Display filtered prompts in a table -->
          <el-table 
            :data="filteredPrompts" 
            style="width: 100%" 
            row-class-name="cursor-pointer"
            @row-click="selectPrompt"
          >
            <el-table-column prop="title" label="Title" />
            <el-table-column prop="category" label="Category" />
            <el-table-column label="Tags">
              <template #default="scope">
                <el-tag 
                  v-for="tag in scope.row.tags" 
                  :key="tag" 
                  size="small" 
                  class="mr-1"
                >
                  {{ tag }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="lastModified" label="Last Modified" width="180" />
          </el-table>
        </section>

        <!-- Prompt editor section -->
        <section v-if="selectedPrompt" class="mb-8">
          <h2 class="text-xl font-semibold mb-4">
            {{ isEditing ? 'Edit Prompt' : 'View Prompt' }}
          </h2>
          
          <!-- Prompt form when in edit mode -->
          <div v-if="isEditing" class="bg-white p-4 rounded-lg shadow mb-4">
            <el-form :model="editingPrompt" label-width="120px">
              <el-form-item label="Title">
                <el-input v-model="editingPrompt.title" />
              </el-form-item>
              <el-form-item label="Description">
                <el-input 
                  v-model="editingPrompt.description" 
                  type="textarea" 
                />
              </el-form-item>
              <el-form-item label="Category">
                <el-select v-model="editingPrompt.category" placeholder="Select category">
                  <el-option 
                    v-for="category in categories" 
                    :key="category.id" 
                    :label="category.name" 
                    :value="category.id" 
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="Tags">
                <el-select 
                  v-model="editingPrompt.tags" 
                  multiple 
                  placeholder="Select tags"
                >
                  <el-option 
                    v-for="tag in tags" 
                    :key="tag.id" 
                    :label="tag.name" 
                    :value="tag.id" 
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="Content">
                <el-input 
                  v-model="editingPrompt.content" 
                  type="textarea" 
                  :rows="10"
                  placeholder="Enter prompt content with {{variable}} placeholders"
                />
              </el-form-item>
            </el-form>
            
            <!-- Form action buttons -->
            <div class="flex justify-end space-x-2 mt-4">
              <el-button @click="cancelEdit">Cancel</el-button>
              <el-button @click="savePrompt" type="primary">Save</el-button>
            </div>
          </div>

          <!-- Prompt display when in view mode -->
          <div v-else class="bg-white p-4 rounded-lg shadow mb-4">
            <h3 class="text-lg font-semibold mb-2">{{ selectedPrompt.title }}</h3>
            <p class="text-gray-600 mb-4">{{ selectedPrompt.description }}</p>
            
            <div class="grid grid-cols-2 gap-4 mb-4">
              <div>
                <h4 class="font-medium mb-1">Category</h4>
                <p>{{ getCategoryName(selectedPrompt.category) }}</p>
              </div>
              <div>
                <h4 class="font-medium mb-1">Tags</h4>
                <p>
                  <el-tag 
                    v-for="tag in selectedPrompt.tags" 
                    :key="tag" 
                    class="mr-1"
                  >
                    {{ getTagName(tag) }}
                  </el-tag>
                </p>
              </div>
            </div>
            
            <div class="mb-4">
              <h4 class="font-medium mb-1">Content</h4>
              <pre class="bg-gray-100 p-3 rounded whitespace-pre-wrap">{{ selectedPrompt.content }}</pre>
            </div>
            
            <!-- Variable placeholders section -->
            <div class="mb-4">
              <h4 class="font-medium mb-1">Variables</h4>
              <div v-if="promptVariables.length > 0">
                <el-input 
                  v-for="variable in promptVariables" 
                  :key="variable"
                  v-model="variableValues[variable]"
                  :placeholder="variable"
                  class="mb-2"
                />
              </div>
              <p v-else class="text-gray-500">No variables found in prompt</p>
            </div>
            
            <!-- Test execution section -->
            <div>
              <h4 class="font-medium mb-2">Test Execution</h4>
              <div class="flex space-x-2 mb-2">
                <el-button @click="testPrompt" type="primary">Run Test</el-button>
                <el-button @click="toggleEditMode">Edit</el-button>
                <el-button @click="createVersion">New Version</el-button>
              </div>
              
              <!-- Display test results if available -->
              <div v-if="testResult" class="mt-4">
                <h5 class="font-medium mb-1">Test Result</h5>
                <pre class="bg-green-50 p-3 rounded whitespace-pre-wrap border border-green-200">{{ testResult }}</pre>
              </div>
            </div>
          </div>
        </section>

        <!-- Prompt version history section -->
        <section v-if="selectedPrompt">
          <h2 class="text-xl font-semibold mb-4">Version History</h2>
          
          <!-- Display version history as a timeline -->
          <div class="relative pl-8 border-l-2 border-gray-200 space-y-6">
            <div 
              v-for="(version, index) in promptVersions" 
              :key="version.id"
              class="relative"
            >
              <!-- Timeline node -->
              <div class="absolute -left-11 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                <span class="text-white text-sm">{{ promptVersions.length - index }}</span>
              </div>
              
              <!-- Version card -->
              <div 
                class="bg-white p-4 rounded-lg shadow cursor-pointer hover:shadow-md transition-shadow"
                :class="{ 'border-2 border-blue-500': version.id === selectedPrompt.id }"
                @click="selectVersion(version)"
              >
                <div class="flex justify-between items-start">
                  <h3 class="font-medium">{{ version.title }}</h3>
                  <el-tag size="small">{{ formatDate(version.lastModified) }}</el-tag>
                </div>
                <p class="text-gray-600 text-sm mt-1 line-clamp-2">{{ version.content.substring(0, 100) }}...</p>
                
                <!-- Version actions -->
                <div class="flex space-x-2 mt-3">
                  <el-button size="small" @click.stop="compareWithCurrent(version)">Compare</el-button>
                  <el-button size="small" @click.stop="restoreVersion(version)">Restore</el-button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>

    <!-- Comparison dialog -->
    <el-dialog v-model="showComparison" title="Prompt Comparison" width="80%">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <h3 class="font-medium mb-2">Current Version</h3>
          <pre class="bg-gray-100 p-3 rounded whitespace-pre-wrap">{{ selectedPrompt?.content }}</pre>
        </div>
        <div>
          <h3 class="font-medium mb-2">Compared Version</h3>
          <pre class="bg-gray-100 p-3 rounded whitespace-pre-wrap">{{ comparisonVersion?.content }}</pre>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
// Import required modules and components
import { ref, computed, reactive, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// Reactive references for component state
const searchQuery = ref('') // User search input
const selectedCategories = ref([]) // Selected category filters
const selectedTags = ref([]) // Selected tag filters
const selectedPrompt = ref(null) // Currently selected prompt
const isEditing = ref(false) // Edit mode flag
const showComparison = ref(false) // Show comparison dialog flag
const comparisonVersion = ref(null) // Version to compare with
const testResult = ref('') // Result of prompt test execution

// Reactive objects for form data
const editingPrompt = reactive({
  id: null,
  title: '',
  description: '',
  category: '',
  tags: [],
  content: '',
  lastModified: new Date()
})

// Sample data - would normally come from IndexedDB
const prompts = ref([
  {
    id: '1',
    title: 'Creative Writing Assistant',
    description: 'Helps generate creative writing ideas',
    category: 'writing',
    tags: ['creative', 'writing'],
    content: 'Write a story about {{topic}} in the style of {{style}}',
    lastModified: new Date('2023-06-15')
  },
  {
    id: '2',
    title: 'Code Explanation',
    description: 'Explains programming concepts',
    category: 'development',
    tags: ['coding', 'education'],
    content: 'Explain {{concept}} in {{language}} with examples',
    lastModified: new Date('2023-06-10')
  }
])

// Available categories
const categories = ref([
  { id: 'writing', name: 'Writing' },
  { id: 'development', name: 'Development' },
  { id: 'marketing', name: 'Marketing' },
  { id: 'research', name: 'Research' }
])

// Available tags
const tags = ref([
  { id: 'creative', name: 'Creative' },
  { id: 'technical', name: 'Technical' },
  { id: 'coding', name: 'Coding' },
  { id: 'education', name: 'Education' },
  { id: 'seo', name: 'SEO' }
])

// Computed property to filter prompts based on search and filters
const filteredPrompts = computed(() => {
  return prompts.value.filter(prompt => {
    // Check search query match
    const matchesSearch = !searchQuery.value || 
      prompt.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      prompt.description.toLowerCase().includes(searchQuery.value.toLowerCase())
    
    // Check category filter match
    const matchesCategory = selectedCategories.value.length === 0 || 
      selectedCategories.value.includes(prompt.category)
    
    // Check tag filter match
    const matchesTags = selectedTags.value.length === 0 || 
      selectedTags.value.some(tag => prompt.tags.includes(tag))
    
    return matchesSearch && matchesCategory && matchesTags
  })
})

// Extract variables from prompt content
const promptVariables = computed(() => {
  if (!selectedPrompt.value) return []
  const matches = selectedPrompt.value.content.match(/{{\s*[\w\s]+\s*}}/g)
  return [...new Set(matches?.map(match => match.slice(2, -2).trim()) || [])]
})

// Store values for prompt variables
const variableValues = ref({})

// Get versions of the selected prompt
const promptVersions = computed(() => {
  if (!selectedPrompt.value) return []
  // In a real app, this would fetch from IndexedDB
  return [selectedPrompt.value]
})

// Watch for changes in selected prompt to reset test results
watch(selectedPrompt, () => {
  testResult.value = ''
})

// Helper function to get category name by ID
const getCategoryName = (categoryId) => {
  const category = categories.value.find(c => c.id === categoryId)
  return category ? category.name : categoryId
}

// Helper function to get tag name by ID
const getTagName = (tagId) => {
  const tag = tags.value.find(t => t.id === tagId)
  return tag ? tag.name : tagId
}

// Format date for display
const formatDate = (date) => {
  return new Date(date).toLocaleDateString()
}

// Select a prompt from the list
const selectPrompt = (prompt) => {
  selectedPrompt.value = { ...prompt }
  isEditing.value = false
}

// Create a new prompt
const createNewPrompt = () => {
  const newPrompt = {
    id: Date.now().toString(),
    title: 'New Prompt',
    description: '',
    category: '',
    tags: [],
    content: '',
    lastModified: new Date()
  }
  
  editingPrompt.id = newPrompt.id
  Object.assign(editingPrompt, newPrompt)
  isEditing.value = true
}

// Toggle edit mode
const toggleEditMode = () => {
  if (selectedPrompt.value) {
    Object.assign(editingPrompt, selectedPrompt.value)
    isEditing.value = true
  }
}

// Cancel editing
const cancelEdit = () => {
  isEditing.value = false
}

// Save prompt (new or existing)
const savePrompt = () => {
  editingPrompt.lastModified = new Date()
  
  if (editingPrompt.id && prompts.value.some(p => p.id === editingPrompt.id)) {
    // Update existing prompt
    const index = prompts.value.findIndex(p => p.id === editingPrompt.id)
    prompts.value[index] = { ...editingPrompt }
    selectedPrompt.value = { ...editingPrompt }
  } else {
    // Create new prompt
    prompts.value.push({ ...editingPrompt })
    selectedPrompt.value = { ...editingPrompt }
  }
  
  isEditing.value = false
  ElMessage.success('Prompt saved successfully')
}

// Create a new version of the current prompt
const createVersion = () => {
  if (!selectedPrompt.value) return
  
  const newVersion = {
    ...selectedPrompt.value,
    id: Date.now().toString(),
    lastModified: new Date()
  }
  
  prompts.value.push(newVersion)
  selectedPrompt.value = newVersion
  ElMessage.success('New version created')
}

// Select a specific version of a prompt
const selectVersion = (version) => {
  selectedPrompt.value = { ...version }
}

// Compare a version with the current prompt
const compareWithCurrent = (version) => {
  comparisonVersion.value = version
  showComparison.value = true
}

// Restore a previous version
const restoreVersion = (version) => {
  ElMessageBox.confirm(
    'Are you sure you want to restore this version? This will replace the current version.',
    'Confirm Restore',
    {
      confirmButtonText: 'Restore',
      cancelButtonText: 'Cancel',
      type: 'warning'
    }
  ).then(() => {
    Object.assign(editingPrompt, version)
    savePrompt()
    ElMessage.success('Version restored')
  })
}

// Test prompt execution with mock AI response
const testPrompt = () => {
  if (!selectedPrompt.value) return
  
  // Replace variables with sample values
  let content = selectedPrompt.value.content
  for (const [variable, value] of Object.entries(variableValues.value)) {
    content = content.replace(new RegExp(`{{\\s*${variable}\\s*}}`, 'g'), value || `[${variable}]`)
  }
  
  // Mock AI response
  setTimeout(() => {
    testResult.value = `AI Response to: "${content}"\n\nThis is a simulated response from the AI model. In a real implementation, this would contain the actual AI-generated content based on your prompt.`
    ElMessage.success('Test executed successfully')
  }, 1000)
}

// Import prompts from file
const importPrompts = () => {
  // Implementation would handle file upload and parsing
  ElMessage.info('Import functionality would be implemented here')
}

// Export prompts to file
const exportPrompts = () => {
  // Implementation would generate and download export file
  ElMessage.info('Export functionality would be implemented here')
}
</script>

<style scoped>
/* Style for cursor pointer on table rows */
.cursor-pointer {
  cursor: pointer;
}

/* Clamp text to two lines */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
