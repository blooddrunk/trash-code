<template>
  <div class="kanban-app">
    <!-- Header -->
    <header class="app-header">
      <h1>Local-First Kanban</h1>
      <div class="board-controls">
        <select v-model="currentBoardId" @change="switchBoard">
          <option v-for="board in boards" :key="board.id" :value="board.id">
            {{ board.title }}
          </option>
        </select>
        <button @click="createNewBoard" class="btn-primary">New Board</button>
        <button @click="exportBoard" class="btn-secondary">Export</button>
        <input type="file" ref="importInput" @change="importBoard" accept=".json" style="display: none" />
        <button @click="$refs.importInput.click()" class="btn-secondary">Import</button>
      </div>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="filter-section">
          <h3>Filters</h3>
          <input 
            v-model="searchTerm" 
            placeholder="Search cards..." 
            class="search-input"
          />
          
          <h4>Labels</h4>
          <div class="label-filters">
            <label 
              v-for="label in allLabels" 
              :key="label.id"
              class="label-filter"
              :class="{ active: activeLabels.includes(label.id) }"
              @click="toggleLabelFilter(label.id)"
            >
              <span 
                class="label-color" 
                :style="{ backgroundColor: label.color }"
              ></span>
              {{ label.text }}
            </label>
          </div>
          
          <h4>Due Date</h4>
          <select v-model="dueDateFilter" class="due-date-filter">
            <option value="">All</option>
            <option value="overdue">Overdue</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
          </select>
        </div>
        
        <div class="keyboard-shortcuts">
          <h3>Shortcuts</h3>
          <ul>
            <li><kbd>Ctrl+N</kbd> New Card</li>
            <li><kbd>Ctrl+Z</kbd> Undo</li>
            <li><kbd>Ctrl+Shift+Z</kbd> Redo</li>
            <li><kbd>←→↑↓</kbd> Move Cards</li>
          </ul>
        </div>
      </aside>

      <!-- Board Area -->
      <section class="board-area">
        <div class="columns-container">
          <draggable 
            v-model="columns" 
            group="columns" 
            item-key="id"
            class="columns-wrapper"
            tag="div"
            @end="onColumnDragEnd"
          >
            <template #item="{ element: column }">
              <div class="column" :key="column.id">
                <div class="column-header">
                  <h3 contenteditable @blur="updateColumnTitle(column.id, $event.target.innerText)">
                    {{ column.title }}
                  </h3>
                  <button @click="addColumn" class="add-column-btn">+</button>
                </div>
                
                <draggable 
                  v-model="column.cards" 
                  group="cards" 
                  item-key="id"
                  class="cards-list"
                  :animation="200"
                  @end="onCardDragEnd(column)"
                >
                  <template #item="{ element: card }">
                    <div 
                      class="card"
                      :class="{ selected: selectedCard?.id === card.id }"
                      @click="selectCard(card)"
                      :data-card-id="card.id"
                    >
                      <div class="card-header">
                        <h4>{{ card.title }}</h4>
                        <div class="card-labels">
                          <span 
                            v-for="labelId in card.labels" 
                            :key="labelId"
                            class="card-label"
                            :style="{ backgroundColor: getLabelColor(labelId) }"
                          ></span>
                        </div>
                      </div>
                      <p v-if="card.description" class="card-description">{{ card.description.substring(0, 100) }}...</p>
                      <div class="card-footer">
                        <span v-if="card.dueDate" class="due-date" :class="getDueDateClass(card.dueDate)">
                          {{ formatDate(card.dueDate) }}
                        </span>
                        <span v-if="card.checklist && card.checklist.length" class="checklist-progress">
                          {{ getChecklistProgress(card.checklist) }}
                        </span>
                      </div>
                    </div>
                  </template>
                </draggable>
                
                <button @click="addCard(column.id)" class="add-card-btn">Add Card</button>
              </div>
            </template>
          </draggable>
        </div>
      </section>
    </main>

    <!-- Card Detail Panel -->
    <div v-if="selectedCard" class="card-detail-panel">
      <div class="panel-header">
        <h2>Card Details</h2>
        <button @click="deselectCard" class="close-btn">×</button>
      </div>
      
      <div class="panel-content">
        <input 
          v-model="selectedCard.title" 
          class="card-title-input"
          placeholder="Card title"
        />
        
        <div class="card-section">
          <h3>Description</h3>
          <textarea 
            v-model="selectedCard.description" 
            placeholder="Add description..."
            rows="4"
          ></textarea>
        </div>
        
        <div class="card-section">
          <h3>Labels</h3>
          <div class="labels-manager">
            <div 
              v-for="label in allLabels" 
              :key="label.id"
              class="label-option"
              :class="{ selected: selectedCard.labels.includes(label.id) }"
              @click="toggleCardLabel(label.id)"
            >
              <span 
                class="label-color" 
                :style="{ backgroundColor: label.color }"
              ></span>
              {{ label.text }}
            </div>
            <button @click="addNewLabel" class="btn-small">+ Add Label</button>
          </div>
        </div>
        
        <div class="card-section">
          <h3>Due Date</h3>
          <input type="date" v-model="selectedCard.dueDate" />
        </div>
        
        <div class="card-section">
          <h3>Checklist</h3>
          <div v-for="(item, index) in selectedCard.checklist" :key="index" class="checklist-item">
            <input type="checkbox" v-model="item.completed" />
            <input v-model="item.text" placeholder="Checklist item" />
            <button @click="removeChecklistItem(index)" class="btn-icon">×</button>
          </div>
          <button @click="addChecklistItem" class="btn-small">+ Add Item</button>
        </div>
        
        <div class="card-section">
          <h3>Activity History</h3>
          <ul class="activity-log">
            <li v-for="activity in selectedCard.activity" :key="activity.id">
              <strong>{{ activity.user }}</strong> {{ activity.action }} 
              <span class="timestamp">{{ formatActivityTime(activity.timestamp) }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Undo/Redo Controls -->
    <div class="history-controls">
      <button 
        @click="undo" 
        :disabled="!canUndo" 
        class="btn-history"
      >
        ↶ Undo
      </button>
      <button 
        @click="redo" 
        :disabled="!canRedo" 
        class="btn-history"
      >
        ↷ Redo
      </button>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, onMounted, watch } from 'vue'
import { debounce } from 'lodash-es'
import draggable from 'vuedraggable'

// Mock data for initial state
const MOCK_BOARDS = [
  {
    id: 'board-1',
    title: 'Project Alpha',
    columns: [
      {
        id: 'col-1',
        title: 'To Do',
        cards: [
          {
            id: 'card-1',
            title: 'Research competitors',
            description: 'Analyze main competitors in the market',
            labels: ['label-1'],
            dueDate: '2023-12-15',
            checklist: [
              { id: 'chk-1', text: 'Identify top 5 competitors', completed: true },
              { id: 'chk-2', text: 'Create comparison matrix', completed: false }
            ],
            activity: [
              { id: 'act-1', user: 'You', action: 'created card', timestamp: new Date('2023-10-01') }
            ]
          }
        ]
      },
      {
        id: 'col-2',
        title: 'In Progress',
        cards: [
          {
            id: 'card-2',
            title: 'Design wireframes',
            description: 'Create initial UI wireframes for dashboard',
            labels: ['label-2', 'label-3'],
            dueDate: '2023-11-30',
            checklist: [],
            activity: []
          }
        ]
      }
    ]
  }
]

const MOCK_LABELS = [
  { id: 'label-1', text: 'Research', color: '#3498db' },
  { id: 'label-2', text: 'Design', color: '#9b59b6' },
  { id: 'label-3', text: 'Priority', color: '#e74c3c' }
]

export default defineComponent({
  name: 'KanbanBoard',
  components: {
    draggable
  },
  setup() {
    // Reactive state
    const boards = ref([...MOCK_BOARDS])
    const labels = ref([...MOCK_LABELS])
    const currentBoardId = ref('board-1')
    const selectedCard = ref(null)
    const searchTerm = ref('')
    const activeLabels = ref([])
    const dueDateFilter = ref('')
    const history = ref([])
    const historyIndex = ref(-1)
    
    // Computed properties
    const currentBoard = computed(() => {
      return boards.value.find(board => board.id === currentBoardId.value) || boards.value[0]
    })
    
    const columns = computed({
      get: () => currentBoard.value.columns,
      set: (newColumns) => {
        const board = boards.value.find(b => b.id === currentBoardId.value)
        if (board) {
          board.columns = newColumns
          saveState()
        }
      }
    })
    
    const allLabels = computed(() => labels.value)
    
    const canUndo = computed(() => historyIndex.value > 0)
    const canRedo = computed(() => historyIndex.value < history.value.length - 1)
    
    // Methods
    const saveState = debounce(() => {
      // Save to localStorage
      localStorage.setItem('kanban-boards', JSON.stringify(boards.value))
      localStorage.setItem('kanban-labels', JSON.stringify(labels.value))
      
      // Add to history for undo/redo
      const currentState = JSON.parse(JSON.stringify({
        boards: boards.value,
        currentBoardId: currentBoardId.value
      }))
      
      // If we're not at the end of history, truncate it
      if (historyIndex.value < history.value.length - 1) {
        history.value = history.value.slice(0, historyIndex.value + 1)
      }
      
      history.value.push(currentState)
      historyIndex.value = history.value.length - 1
    }, 1000)
    
    const loadState = () => {
      const savedBoards = localStorage.getItem('kanban-boards')
      const savedLabels = localStorage.getItem('kanban-labels')
      
      if (savedBoards) boards.value = JSON.parse(savedBoards)
      if (savedLabels) labels.value = JSON.parse(savedLabels)
      
      // Initialize history
      history.value = [{
        boards: JSON.parse(JSON.stringify(boards.value)),
        currentBoardId: currentBoardId.value
      }]
      historyIndex.value = 0
    }
    
    const switchBoard = () => {
      saveState()
    }
    
    const createNewBoard = () => {
      const newBoard = {
        id: `board-${Date.now()}`,
        title: `Board ${boards.value.length + 1}`,
        columns: [
          { id: `col-${Date.now()}`, title: 'To Do', cards: [] },
          { id: `col-${Date.now()}-1`, title: 'Doing', cards: [] },
          { id: `col-${Date.now()}-2`, title: 'Done', cards: [] }
        ]
      }
      
      boards.value.push(newBoard)
      currentBoardId.value = newBoard.id
      saveState()
    }
    
    const addColumn = () => {
      const newColumn = {
        id: `col-${Date.now()}`,
        title: 'New Column',
        cards: []
      }
      
      currentBoard.value.columns.push(newColumn)
      saveState()
    }
    
    const updateColumnTitle = (columnId, title) => {
      const column = currentBoard.value.columns.find(col => col.id === columnId)
      if (column) {
        column.title = title
        saveState()
      }
    }
    
    const addCard = (columnId) => {
      const column = currentBoard.value.columns.find(col => col.id === columnId)
      if (column) {
        const newCard = {
          id: `card-${Date.now()}`,
          title: 'New Card',
          description: '',
          labels: [],
          dueDate: null,
          checklist: [],
          activity: [{
            id: `act-${Date.now()}`,
            user: 'You',
            action: 'created card',
            timestamp: new Date()
          }]
        }
        
        column.cards.push(newCard)
        saveState()
      }
    }
    
    const selectCard = (card) => {
      selectedCard.value = JSON.parse(JSON.stringify(card))
    }
    
    const deselectCard = () => {
      if (selectedCard.value) {
        // Find and update the original card
        for (const column of currentBoard.value.columns) {
          const index = column.cards.findIndex(c => c.id === selectedCard.value.id)
          if (index !== -1) {
            column.cards[index] = selectedCard.value
            break
          }
        }
        saveState()
      }
      selectedCard.value = null
    }
    
    const toggleCardLabel = (labelId) => {
      if (!selectedCard.value.labels) {
        selectedCard.value.labels = []
      }
      
      const index = selectedCard.value.labels.indexOf(labelId)
      if (index > -1) {
        selectedCard.value.labels.splice(index, 1)
      } else {
        selectedCard.value.labels.push(labelId)
      }
    }
    
    const addChecklistItem = () => {
      if (!selectedCard.value.checklist) {
        selectedCard.value.checklist = []
      }
      
      selectedCard.value.checklist.push({
        id: `chk-${Date.now()}`,
        text: '',
        completed: false
      })
    }
    
    const removeChecklistItem = (index) => {
      selectedCard.value.checklist.splice(index, 1)
    }
    
    const getChecklistProgress = (checklist) => {
      if (!checklist || checklist.length === 0) return ''
      const completed = checklist.filter(item => item.completed).length
      return `${completed}/${checklist.length}`
    }
    
    const getLabelColor = (labelId) => {
      const label = labels.value.find(l => l.id === labelId)
      return label ? label.color : '#ccc'
    }
    
    const formatDate = (dateString) => {
      const options = { year: 'numeric', month: 'short', day: 'numeric' }
      return new Date(dateString).toLocaleDateString(undefined, options)
    }
    
    const getDueDateClass = (dateString) => {
      const today = new Date()
      const dueDate = new Date(dateString)
      
      if (dueDate < today) return 'overdue'
      if (dueDate.toDateString() === today.toDateString()) return 'today'
      return ''
    }
    
    const formatActivityTime = (timestamp) => {
      return new Date(timestamp).toLocaleString()
    }
    
    const onCardDragEnd = (column) => {
      // Add activity log for moving card
      // In a real app, you would identify which card was moved
      saveState()
    }
    
    const onColumnDragEnd = () => {
      saveState()
    }
    
    const exportBoard = () => {
      const dataStr = JSON.stringify(currentBoard.value, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = `${currentBoard.value.title}.json`
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }
    
    const importBoard = (event) => {
      const file = event.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const importedBoard = JSON.parse(e.target.result)
          importedBoard.id = `board-${Date.now()}`
          boards.value.push(importedBoard)
          currentBoardId.value = importedBoard.id
          saveState()
        } catch (error) {
          console.error('Error importing board:', error)
          alert('Invalid file format')
        }
      }
      reader.readAsText(file)
    }
    
    const undo = () => {
      if (canUndo.value) {
        historyIndex.value--
        const prevState = history.value[historyIndex.value]
        boards.value = JSON.parse(JSON.stringify(prevState.boards))
        currentBoardId.value = prevState.currentBoardId
      }
    }
    
    const redo = () => {
      if (canRedo.value) {
        historyIndex.value++
        const nextState = history.value[historyIndex.value]
        boards.value = JSON.parse(JSON.stringify(nextState.boards))
        currentBoardId.value = nextState.currentBoardId
      }
    }
    
    const toggleLabelFilter = (labelId) => {
      const index = activeLabels.value.indexOf(labelId)
      if (index > -1) {
        activeLabels.value.splice(index, 1)
      } else {
        activeLabels.value.push(labelId)
      }
    }
    
    const addNewLabel = () => {
      const colors = ['#3498db', '#9b59b6', '#e74c3c', '#2ecc71', '#f1c40f', '#e67e22']
      const randomColor = colors[Math.floor(Math.random() * colors.length)]
      
      const newLabel = {
        id: `label-${Date.now()}`,
        text: 'New Label',
        color: randomColor
      }
      
      labels.value.push(newLabel)
      saveState()
    }
    
    // Keyboard shortcuts
    const handleKeyDown = (e) => {
      // Only handle global shortcuts when not in an input field
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
      
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault()
        undo()
      } else if (e.ctrlKey && e.shiftKey && e.key === 'Z') {
        e.preventDefault()
        redo()
      } else if (e.ctrlKey && e.key === 'n') {
        e.preventDefault()
        // Add new card to first column
        if (currentBoard.value.columns.length > 0) {
          addCard(currentBoard.value.columns[0].id)
        }
      }
    }
    
    // Lifecycle
    onMounted(() => {
      loadState()
      window.addEventListener('keydown', handleKeyDown)
    })
    
    // Watchers
    watch(columns, saveState, { deep: true })
    watch(selectedCard, () => {
      if (selectedCard.value) {
        document.body.classList.add('card-selected')
      } else {
        document.body.classList.remove('card-selected')
      }
    })
    
    return {
      boards,
      currentBoardId,
      columns,
      selectedCard,
      searchTerm,
      activeLabels,
      dueDateFilter,
      allLabels,
      canUndo,
      canRedo,
      
      switchBoard,
      createNewBoard,
      addColumn,
      updateColumnTitle,
      addCard,
      selectCard,
      deselectCard,
      toggleCardLabel,
      addChecklistItem,
      removeChecklistItem,
      getChecklistProgress,
      getLabelColor,
      formatDate,
      getDueDateClass,
      formatActivityTime,
      onCardDragEnd,
      onColumnDragEnd,
      exportBoard,
      importBoard,
      undo,
      redo,
      toggleLabelFilter,
      addNewLabel
    }
  }
})
</script>

<style scoped>
.kanban-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background-color: #f6f9fc;
  color: #333;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  z-index: 10;
}

.board-controls {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-small {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-primary {
  background: #007bff;
  color: white;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.btn-small {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 250px;
  padding: 1.5rem;
  background: white;
  border-right: 1px solid #e1e8ed;
  overflow-y: auto;
}

.filter-section h3, .filter-section h4 {
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
}

.search-input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-bottom: 1rem;
}

.label-filters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.label-filter {
  display: flex;
  align-items: center;
  padding: 0.25rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.label-filter:hover {
  background: #f1f9ff;
}

.label-filter.active {
  background: #e1f0fa;
}

.label-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin-right: 0.5rem;
  display: inline-block;
}

.due-date-filter {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.keyboard-shortcuts {
  margin-top: 2rem;
}

.keyboard-shortcuts ul {
  list-style: none;
  padding: 0;
}

.keyboard-shortcuts li {
  padding: 0.25rem 0;
  display: flex;
  justify-content: space-between;
}

kbd {
  background: #f1f3f4;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  font-size: 0.8rem;
}

.board-area {
  flex: 1;
  overflow-x: auto;
  padding: 1.5rem;
}

.columns-container {
  display: flex;
  height: 100%;
}

.columns-wrapper {
  display: flex;
  gap: 1rem;
  min-width: fit-content;
}

.column {
  background: #ebecf0;
  border-radius: 6px;
  width: 300px;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 200px);
}

.column-header {
  padding: 0.75rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ddd;
}

.column-header h3 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  outline: none;
}

.add-column-btn, .add-card-btn {
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #6b778c;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.add-card-btn {
  padding: 0.75rem;
  color: #6b778c;
  font-size: 1rem;
  width: 100%;
  text-align: left;
}

.cards-list {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.card {
  background: white;
  border-radius: 4px;
  padding: 0.75rem;
  box-shadow: 0 1px 3px rgba(0,0,0,0.12);
  cursor: pointer;
  transition: all 0.2s ease;
  border-left: 4px solid transparent;
}

.card:hover {
  box-shadow: 0 2px 6px rgba(0,0,0,0.15);
}

.card.selected {
  border-left-color: #007bff;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.card-header h4 {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
}

.card-labels {
  display: flex;
  gap: 0.25rem;
}

.card-label {
  width: 16px;
  height: 4px;
  border-radius: 2px;
  display: block;
}

.card-description {
  font-size: 0.85rem;
  color: #6b778c;
  margin: 0.5rem 0;
  line-height: 1.4;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
}

.due-date {
  padding: 0.1rem 0.4rem;
  border-radius: 2px;
}

.due-date.overdue {
  background: #ffebee;
  color: #e53935;
}

.due-date.today {
  background: #fff8e1;
  color: #ff8f00;
}

.checklist-progress {
  color: #6b778c;
}

.card-detail-panel {
  position: fixed;
  top: 0;
  right: 0;
  width: 400px;
  height: 100vh;
  background: white;
  box-shadow: -2px 0 10px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
  z-index: 100;
  transform: translateX(0);
  transition: transform 0.3s ease;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #eee;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #999;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
}

.card-title-input {
  width: 100%;
  padding: 0.5rem;
  font-size: 1.25rem;
  font-weight: bold;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-bottom: 1rem;
}

.card-section {
  margin-bottom: 1.5rem;
}

.card-section h3 {
  margin-top: 0;
  margin-bottom: 0.5rem;
  font-size: 1rem;
}

.labels-manager {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.label-option {
  display: flex;
  align-items: center;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  background: #f1f3f4;
}

.label-option.selected {
  background: #dbeafe;
}

.label-option .label-color {
  width: 12px;
  height: 12px;
  margin-right: 0.5rem;
}

.checklist-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.checklist-item input[type="text"] {
  flex: 1;
  padding: 0.25rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.btn-icon {
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #999;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.activity-log {
  list-style: none;
  padding: 0;
}

.activity-log li {
  padding: 0.5rem 0;
  border-bottom: 1px solid #eee;
}

.timestamp {
  color: #999;
  font-size: 0.8rem;
}

.history-controls {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  display: flex;
  gap: 0.5rem;
}

.btn-history {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-history:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-history:not(:disabled):hover {
  background: #f1f3f4;
}

/* Responsive design */
@media (max-width: 768px) {
  .sidebar {
    width: 200px;
    padding: 1rem;
  }
  
  .columns-wrapper {
    flex-direction: column;
    align-items: center;
  }
  
  .column {
    width: 100%;
    max-width: 500px;
    margin-bottom: 1rem;
  }
  
  .card-detail-panel {
    width: 100%;
  }
}
</style>
