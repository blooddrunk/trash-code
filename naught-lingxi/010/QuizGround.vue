<!--CSWID-2026-00S4PD-->
<template>
  <div class="exam-simulator">
    <!-- Header -->
    <header class="app-header">
      <h1>Exam Simulator</h1>
      <nav>
        <button 
          v-for="view in views" 
          :key="view.id"
          @click="currentView = view.id"
          :class="{ active: currentView === view.id }"
        >
          {{ view.name }}
        </button>
      </nav>
    </header>

    <main class="app-content">
      <!-- Dashboard View -->
      <div v-if="currentView === 'dashboard'" class="dashboard-view">
        <div class="stats-summary">
          <div class="stat-card">
            <h3>Total Exams</h3>
            <p>{{ examStats.total }}</p>
          </div>
          <div class="stat-card">
            <h3>Avg Score</h3>
            <p>{{ examStats.averageScore }}%</p>
          </div>
          <div class="stat-card">
            <h3>Weak Topics</h3>
            <p>{{ examStats.weakTopics.length }}</p>
          </div>
        </div>

        <div class="action-sections">
          <div class="section">
            <h2>Start New Exam</h2>
            <select v-model="selectedPreset">
              <option value="">Select Preset</option>
              <option v-for="preset in examPresets" :key="preset.id" :value="preset.id">
                {{ preset.name }}
              </option>
            </select>
            <button @click="startExam" :disabled="!selectedPreset">Start Exam</button>
          </div>

          <div class="section">
            <h2>Recent Results</h2>
            <div v-if="recentResults.length === 0" class="no-data">
              No recent exams
            </div>
            <div v-else class="results-list">
              <div 
                v-for="result in recentResults.slice(0, 5)" 
                :key="result.id"
                class="result-item"
                @click="reviewResult(result)"
              >
                <span>{{ result.date }}</span>
                <span class="score">{{ result.score }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Question Bank Management -->
      <div v-if="currentView === 'bank'" class="bank-view">
        <div class="bank-actions">
          <button @click="showImportModal = true">Import Bank</button>
          <button @click="exportBank">Export Bank</button>
          <button @click="showAddQuestion = true">Add Question</button>
        </div>

        <div class="category-filter">
          <select v-model="selectedCategory">
            <option value="">All Categories</option>
            <option v-for="cat in categories" :key="cat">{{ cat }}</option>
          </select>
        </div>

        <div class="questions-grid">
          <div 
            v-for="question in filteredQuestions" 
            :key="question.id"
            class="question-card"
          >
            <div class="question-header">
              <span class="category-tag">{{ question.category }}</span>
              <span class="type-tag">{{ question.type }}</span>
            </div>
            <p class="question-text">{{ question.text }}</p>
            <div class="question-actions">
              <button @click="editQuestion(question)">Edit</button>
              <button @click="deleteQuestion(question.id)">Delete</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Exam Mode -->
      <div v-if="currentView === 'exam'" class="exam-view">
        <div class="exam-header">
          <div class="timer">⏰ {{ formatTime(timeLeft) }}</div>
          <div class="progress">
            Question {{ currentQuestionIndex + 1 }} of {{ examQuestions.length }}
          </div>
        </div>

        <div class="question-container" v-if="currentQuestion">
          <h2>{{ currentQuestion.text }}</h2>
          
          <div class="options-container">
            <div 
              v-if="currentQuestion.type === 'multiple-choice'"
              v-for="(option, index) in currentQuestion.options" 
              :key="index"
              class="option"
              :class="{ selected: selectedAnswers.includes(index) }"
              @click="toggleAnswer(index)"
            >
              <span class="option-letter">{{ String.fromCharCode(65 + index) }}</span>
              <span class="option-text">{{ option }}</span>
            </div>

            <textarea 
              v-if="currentQuestion.type === 'text'"
              v-model="textAnswer"
              placeholder="Type your answer here..."
              class="text-answer"
            ></textarea>

            <div 
              v-if="currentQuestion.type === 'true-false'"
              class="tf-options"
            >
              <button 
                :class="{ selected: selectedAnswers[0] === true }"
                @click="selectTF(true)"
              >
                True
              </button>
              <button 
                :class="{ selected: selectedAnswers[0] === false }"
                @click="selectTF(false)"
              >
                False
              </button>
            </div>
          </div>
        </div>

        <div class="exam-controls">
          <button 
            @click="previousQuestion" 
            :disabled="currentQuestionIndex === 0"
          >
            Previous
          </button>
          <button 
            @click="nextQuestion" 
            :disabled="currentQuestionIndex === examQuestions.length - 1"
          >
            Next
          </button>
          <button 
            @click="submitExam" 
            class="submit-btn"
            v-if="currentQuestionIndex === examQuestions.length - 1"
          >
            Submit Exam
          </button>
        </div>
      </div>

      <!-- Results Review -->
      <div v-if="currentView === 'review'" class="review-view">
        <div class="review-header">
          <h2>Exam Review</h2>
          <div class="score-display">
            Score: {{ reviewResult.score }}%
          </div>
        </div>

        <div class="analytics-section">
          <h3>Performance Analytics</h3>
          <div class="accuracy-chart">
            <div 
              v-for="topic in reviewResult.topicAccuracy" 
              :key="topic.name"
              class="topic-bar"
            >
              <span class="topic-name">{{ topic.name }}</span>
              <div class="bar-container">
                <div 
                  class="bar" 
                  :style="{ width: topic.accuracy + '%' }"
                ></div>
              </div>
              <span class="accuracy-value">{{ topic.accuracy }}%</span>
            </div>
          </div>
        </div>

        <div class="questions-review">
          <h3>Question Review</h3>
          <div 
            v-for="(qa, index) in reviewResult.questions" 
            :key="index"
            class="review-question"
            :class="{ incorrect: !qa.correct }"
          >
            <div class="question-meta">
              <span class="category">{{ qa.question.category }}</span>
              <span class="status">{{ qa.correct ? '✓ Correct' : '✗ Incorrect' }}</span>
            </div>
            <p class="question-text">{{ qa.question.text }}</p>
            <div class="answers-section">
              <div class="your-answer">
                <strong>Your Answer:</strong> 
                <span>{{ formatAnswer(qa.userAnswer, qa.question.type) }}</span>
              </div>
              <div class="correct-answer">
                <strong>Correct Answer:</strong> 
                <span>{{ formatAnswer(qa.correctAnswer, qa.question.type) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="review-actions">
          <button @click="currentView = 'dashboard'">Back to Dashboard</button>
        </div>
      </div>
    </main>

    <!-- Modals -->
    <div v-if="showImportModal" class="modal-overlay">
      <div class="modal">
        <h2>Import Question Bank</h2>
        <textarea 
          v-model="importData" 
          placeholder="Paste JSON data here..."
          class="import-textarea"
        ></textarea>
        <div class="modal-actions">
          <button @click="importBank">Import</button>
          <button @click="showImportModal = false">Cancel</button>
        </div>
      </div>
    </div>

    <div v-if="showAddQuestion" class="modal-overlay">
      <div class="modal add-question-modal">
        <h2>Add New Question</h2>
        <form @submit.prevent="saveQuestion">
          <div class="form-group">
            <label>Category:</label>
            <input v-model="newQuestion.category" required />
          </div>
          <div class="form-group">
            <label>Type:</label>
            <select v-model="newQuestion.type" required>
              <option value="multiple-choice">Multiple Choice</option>
              <option value="true-false">True/False</option>
              <option value="text">Text Answer</option>
            </select>
          </div>
          <div class="form-group">
            <label>Question Text:</label>
            <textarea v-model="newQuestion.text" required></textarea>
          </div>
          <div v-if="newQuestion.type === 'multiple-choice'" class="form-group">
            <label>Options (one per line):</label>
            <textarea v-model="newQuestion.optionsText" rows="4"></textarea>
          </div>
          <div class="form-group">
            <label>Correct Answer:</label>
            <input v-model="newQuestion.correctAnswer" required />
          </div>
          <div class="modal-actions">
            <button type="submit">Save Question</button>
            <button @click="showAddQuestion = false">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue'

export default {
  name: 'ExamSimulator',
  setup() {
    // State management
    const currentView = ref('dashboard')
    const views = [
      { id: 'dashboard', name: 'Dashboard' },
      { id: 'bank', name: 'Question Bank' },
      { id: 'exam', name: 'Exam Mode' },
      { id: 'review', name: 'Review' }
    ]

    // Dashboard state
    const selectedPreset = ref('')
    const examStats = ref({
      total: 0,
      averageScore: 0,
      weakTopics: []
    })
    const recentResults = ref([])

    // Question bank state
    const showImportModal = ref(false)
    const showAddQuestion = ref(false)
    const importData = ref('')
    const selectedCategory = ref('')
    const questions = ref([])
    const categories = computed(() => {
      return [...new Set(questions.value.map(q => q.category))]
    })
    const filteredQuestions = computed(() => {
      if (!selectedCategory.value) return questions.value
      return questions.value.filter(q => q.category === selectedCategory.value)
    })

    // Exam state
    const examQuestions = ref([])
    const currentQuestionIndex = ref(0)
    const selectedAnswers = ref([])
    const textAnswer = ref('')
    const timeLeft = ref(0)
    const timer = ref(null)
    const examPresets = ref([
      { id: 'quick', name: 'Quick Test (10 questions)', duration: 10 },
      { id: 'full', name: 'Full Exam (50 questions)', duration: 60 }
    ])

    // Review state
    const reviewResult = ref({})

    // New question form
    const newQuestion = ref({
      category: '',
      type: 'multiple-choice',
      text: '',
      optionsText: '',
      correctAnswer: ''
    })

    // Computed properties
    const currentQuestion = computed(() => {
      return examQuestions.value[currentQuestionIndex.value]
    })

    // Methods
    const startExam = () => {
      const preset = examPresets.value.find(p => p.id === selectedPreset.value)
      if (!preset) return

      // Select random questions
      const shuffled = [...questions.value].sort(() => 0.5 - Math.random())
      examQuestions.value = shuffled.slice(0, preset.duration)
      
      // Start timer
      timeLeft.value = preset.duration * 60 // minutes to seconds
      startTimer()
      
      // Reset exam state
      currentQuestionIndex.value = 0
      selectedAnswers.value = []
      textAnswer.value = ''
      
      currentView.value = 'exam'
    }

    const startTimer = () => {
      if (timer.value) clearInterval(timer.value)
      timer.value = setInterval(() => {
        if (timeLeft.value > 0) {
          timeLeft.value--
        } else {
          submitExam()
        }
      }, 1000)
    }

    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const toggleAnswer = (index) => {
      const idx = selectedAnswers.value.indexOf(index)
      if (idx > -1) {
        selectedAnswers.value.splice(idx, 1)
      } else {
        selectedAnswers.value.push(index)
      }
    }

    const selectTF = (value) => {
      selectedAnswers.value = [value]
    }

    const nextQuestion = () => {
      saveCurrentAnswer()
      if (currentQuestionIndex.value < examQuestions.value.length - 1) {
        currentQuestionIndex.value++
        loadCurrentAnswer()
      }
    }

    const previousQuestion = () => {
      saveCurrentAnswer()
      if (currentQuestionIndex.value > 0) {
        currentQuestionIndex.value--
        loadCurrentAnswer()
      }
    }

    const saveCurrentAnswer = () => {
      const questionId = currentQuestion.value.id
      if (currentQuestion.value.type === 'text') {
        examQuestions.value[currentQuestionIndex.value].userAnswer = textAnswer.value
      } else {
        examQuestions.value[currentQuestionIndex.value].userAnswer = [...selectedAnswers.value]
      }
    }

    const loadCurrentAnswer = () => {
      const userAnswer = examQuestions.value[currentQuestionIndex.value].userAnswer
      if (currentQuestion.value.type === 'text') {
        textAnswer.value = userAnswer || ''
      } else {
        selectedAnswers.value = userAnswer || []
      }
    }

    const submitExam = () => {
      saveCurrentAnswer()
      if (timer.value) clearInterval(timer.value)
      
      // Calculate score
      let correctCount = 0
      examQuestions.value.forEach(q => {
        if (isAnswerCorrect(q)) {
          correctCount++
        }
      })
      
      const score = Math.round((correctCount / examQuestions.value.length) * 100)
      
      // Save result
      const result = {
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        score: score,
        questions: examQuestions.value.map(q => ({
          question: q,
          userAnswer: q.userAnswer,
          correctAnswer: q.correctAnswer,
          correct: isAnswerCorrect(q)
        })),
        timeTaken: formatTime(examPresets.value.find(p => p.id === selectedPreset.value)?.duration * 60 - timeLeft.value || 0)
      }
      
      // Update stats
      examStats.value.total++
      examStats.value.averageScore = Math.round(
        (examStats.value.averageScore * (examStats.value.total - 1) + score) / examStats.value.total
      )
      
      // Store result
      recentResults.value.unshift(result)
      
      // Set for review
      reviewResult.value = result
      currentView.value = 'review'
    }

    const isAnswerCorrect = (question) => {
      if (question.type === 'text') {
        return question.userAnswer?.toLowerCase().includes(question.correctAnswer.toLowerCase())
      } else if (question.type === 'true-false') {
        return question.userAnswer?.[0] === question.correctAnswer
      } else {
        return JSON.stringify(question.userAnswer?.sort()) === JSON.stringify(question.correctAnswer.sort())
      }
    }

    const reviewResult = (result) => {
      reviewResult.value = result
      currentView.value = 'review'
    }

    const importBank = () => {
      try {
        const data = JSON.parse(importData.value)
        questions.value = data.questions || []
        showImportModal.value = false
        importData.value = ''
      } catch (e) {
        alert('Invalid JSON format')
      }
    }

    const exportBank = () => {
      const dataStr = JSON.stringify({ questions: questions.value }, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'question-bank.json'
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }

    const saveQuestion = () => {
      const question = {
        id: Date.now(),
        category: newQuestion.value.category,
        type: newQuestion.value.type,
        text: newQuestion.value.text,
        correctAnswer: newQuestion.value.correctAnswer
      }
      
      if (newQuestion.value.type === 'multiple-choice') {
        question.options = newQuestion.value.optionsText.split('\n').filter(o => o.trim())
      }
      
      questions.value.push(question)
      showAddQuestion.value = false
      resetNewQuestion()
    }

    const resetNewQuestion = () => {
      newQuestion.value = {
        category: '',
        type: 'multiple-choice',
        text: '',
        optionsText: '',
        correctAnswer: ''
      }
    }

    const editQuestion = (question) => {
      // Implementation for editing questions
    }

    const deleteQuestion = (id) => {
      if (confirm('Are you sure you want to delete this question?')) {
        questions.value = questions.value.filter(q => q.id !== id)
      }
    }

    const formatAnswer = (answer, type) => {
      if (type === 'multiple-choice' && Array.isArray(answer)) {
        return answer.map(a => String.fromCharCode(65 + a)).join(', ')
      } else if (type === 'true-false') {
        return answer ? 'True' : 'False'
      }
      return answer || ''
    }

    // Initialize
    onMounted(async () => {
      // Load data from IndexedDB would go here
      // For demo, we'll use sample data
      questions.value = [
        {
          id: 1,
          category: 'JavaScript',
          type: 'multiple-choice',
          text: 'What is the correct way to declare a variable in JavaScript?',
          options: ['var myVar;', 'variable myVar;', 'v myVar;', 'declare myVar;'],
          correctAnswer: [0]
        },
        {
          id: 2,
          category: 'CSS',
          type: 'true-false',
          text: 'CSS stands for Cascading Style Sheets.',
          correctAnswer: true
        }
      ]
    })

    // Watch for view changes to clean up
    watch(currentView, (newView) => {
      if (newView !== 'exam' && timer.value) {
        clearInterval(timer.value)
        timer.value = null
      }
    })

    return {
      currentView,
      views,
      selectedPreset,
      examStats,
      recentResults,
      showImportModal,
      showAddQuestion,
      importData,
      selectedCategory,
      questions,
      categories,
      filteredQuestions,
      examQuestions,
      currentQuestionIndex,
      selectedAnswers,
      textAnswer,
      timeLeft,
      examPresets,
      reviewResult,
      newQuestion,
      currentQuestion,
      formatTime,
      startExam,
      toggleAnswer,
      selectTF,
      nextQuestion,
      previousQuestion,
      submitExam,
      reviewResult,
      importBank,
      exportBank,
      saveQuestion,
      editQuestion,
      deleteQuestion,
      formatAnswer
    }
  }
}
</script>

<style scoped>
.exam-simulator {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  border-radius: 10px;
  margin-bottom: 30px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.app-header h1 {
  margin: 0 0 15px 0;
  font-size: 2rem;
}

.app-header nav {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.app-header button {
  background: rgba(255,255,255,0.2);
  border: none;
  color: white;
  padding: 10px 20px;
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.app-header button:hover,
.app-header button.active {
  background: rgba(255,255,255,0.3);
  transform: translateY(-2px);
}

.app-content {
  background: white;
  border-radius: 10px;
  padding: 30px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

/* Dashboard Styles */
.dashboard-view .stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
  padding: 20px;
  border-radius: 10px;
  text-align: center;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.stat-card h3 {
  margin: 0 0 10px 0;
  font-size: 1.1rem;
}

.stat-card p {
  margin: 0;
  font-size: 2rem;
  font-weight: bold;
}

.action-sections {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 30px;
}

.section {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 10px;
  border: 1px solid #e9ecef;
}

.section h2 {
  margin-top: 0;
  color: #495057;
}

.section select,
.section button {
  width: 100%;
  padding: 12px;
  margin: 10px 0;
  border-radius: 5px;
  border: 1px solid #ced4da;
}

.section button {
  background: #007bff;
  color: white;
  border: none;
  cursor: pointer;
  font-weight: bold;
  transition: background 0.3s ease;
}

.section button:hover:not(:disabled) {
  background: #0056b3;
}

.section button:disabled {
  background: #6c757d;
  cursor: not-allowed;
}

.results-list {
  max-height: 200px;
  overflow-y: auto;
}

.result-item {
  display: flex;
  justify-content: space-between;
  padding: 12px;
  border-bottom: 1px solid #e9ecef;
  cursor: pointer;
  transition: background 0.2s ease;
}

.result-item:hover {
  background: #e9ecef;
}

.score {
  font-weight: bold;
  color: #28a745;
}

.no-data {
  text-align: center;
  color: #6c757d;
  padding: 20px;
}

/* Question Bank Styles */
.bank-actions {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.bank-actions button {
  padding: 10px 20px;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.bank-actions button:hover {
  background: #218838;
}

.category-filter {
  margin-bottom: 20px;
}

.category-filter select {
  padding: 10px;
  border-radius: 5px;
  border: 1px solid #ced4da;
  width: 200px;
}

.questions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.question-card {
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 15px;
  background: white;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.question-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
}

.question-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.category-tag,
.type-tag {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: bold;
}

.category-tag {
  background: #17a2b8;
  color: white;
}

.type-tag {
  background: #ffc107;
  color: #212529;
}

.question-text {
  margin-bottom: 15px;
  line-height: 1.5;
}

.question-actions {
  display: flex;
  gap: 10px;
}

.question-actions button {
  padding: 5px 10px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 0.9rem;
}

.question-actions button:first-child {
  background: #007bff;
  color: white;
}

.question-actions button:last-child {
  background: #dc3545;
  color: white;
}

/* Exam Mode Styles */
.exam-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.exam-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 2px solid #e9ecef;
  margin-bottom: 30px;
}

.timer {
  font-size: 1.5rem;
  font-weight: bold;
  color: #dc3545;
}

.progress {
  font-size: 1.1rem;
  color: #6c757d;
}

.question-container {
  flex: 1;
  margin-bottom: 30px;
}

.question-container h2 {
  margin-bottom: 20px;
  color: #343a40;
  line-height: 1.4;
}

.options-container {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.option {
  display: flex;
  align-items: center;
  padding: 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.option:hover {
  border-color: #007bff;
  background: #f8f9fa;
}

.option.selected {
  border-color: #007bff;
  background: #e3f2fd;
  transform: translateX(5px);
}

.option-letter {
  display: inline-block;
  width: 30px;
  height: 30px;
  background: #007bff;
  color: white;
  border-radius: 50%;
  text-align: center;
  line-height: 30px;
  font-weight: bold;
  margin-right: 15px;
}

.tf-options {
  display: flex;
  gap: 20px;
}

.tf-options button {
  flex: 1;
  padding: 20px;
  font-size: 1.2rem;
  font-weight: bold;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tf-options button:hover {
  border-color: #007bff;
  background: #f8f9fa;
}

.tf-options button.selected {
  border-color: #28a745;
  background: #d4edda;
  color: #155724;
}

.text-answer {
  width: 100%;
  min-height: 150px;
  padding: 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  font-family: inherit;
  font-size: 1rem;
  resize: vertical;
  transition: border-color 0.2s ease;
}

.text-answer:focus {
  outline: none;
  border-color: #007bff;
}

.exam-controls {
  display: flex;
  justify-content: space-between;
  padding-top: 20px;
  border-top: 2px solid #e9ecef;
}

.exam-controls button {
  padding: 12px 25px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
}

.exam-controls button:disabled {
  background: #6c757d;
  cursor: not-allowed;
  opacity: 0.6;
}

.exam-controls button:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(0,0,0,0.2);
}

.exam-controls button:first-child {
  background: #6c757d;
  color: white;
}

.exam-controls button:nth-child(2) {
  background: #17a2b8;
  color: white;
}

.submit-btn {
  background: #28a745 !important;
  color: white;
}

/* Review Mode Styles */
.review-view {
  padding: 20px;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding-bottom: 15px;
  border-bottom: 2px solid #e9ecef;
}

.score-display {
  font-size: 2rem;
  font-weight: bold;
  color: #28a745;
}

.analytics-section {
  margin-bottom: 40px;
}

.analytics-section h3 {
  margin-bottom: 20px;
  color: #495057;
}

.accuracy-chart {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.topic-bar {
  display: flex;
  align-items: center;
  gap: 15px;
}

.topic-name {
  width: 150px;
  font-weight: bold;
  color: #495057;
}

.bar-container {
  flex: 1;
  height: 20px;
  background: #e9ecef;
  border-radius: 10px;
  overflow: hidden;
}

.bar {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  transition: width 1s ease-in-out;
}

.accuracy-value {
  width: 50px;
  font-weight: bold;
  color: #28a745;
}

.questions-review {
  margin-bottom: 30px;
}

.questions-review h3 {
  margin-bottom: 20px;
  color: #495057;
}

.review-question {
  padding: 20px;
  margin-bottom: 20px;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  background: #f8f9fa;
  transition: all 0.3s ease;
}

.review-question.incorrect {
  border-left: 5px solid #dc3545;
  background: #f8d7da;
}

.question-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.category {
  background: #17a2b8;
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
}

.status {
  font-weight: bold;
}

.status.correct {
  color: #28a745;
}

.status.incorrect {
  color: #dc3545;
}

.answers-section {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #e9ecef;
}

.your-answer,
.correct-answer {
  margin-bottom: 10px;
  line-height: 1.5;
}

.review-actions {
  text-align: center;
}

.review-actions button {
  padding: 12px 30px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  font-size: 1.1rem;
  transition: background 0.3s ease;
}

.review-actions button:hover {
  background: #0056b3;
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

.modal {
  background: white;
  padding: 30px;
  border-radius: 10px;
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
}

.add-question-modal {
  max-width: 600px;
}

.modal h2 {
  margin-top: 0;
  color: #343a40;
}

.import-textarea {
  width: 100%;
  min-height: 200px;
  padding: 15px;
  border: 1px solid #ced4da;
  border-radius: 5px;
  font-family: monospace;
  resize: vertical;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
  color: #495057;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #ced4da;
  border-radius: 5px;
  font-family: inherit;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 20px;
}

.modal-actions button {
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background 0.3s ease;
}

.modal-actions button:first-child {
  background: #28a745;
  color: white;
}

.modal-actions button:last-child {
  background: #6c757d;
  color: white;
}

.modal-actions button:hover {
  opacity: 0.9;
}

/* Responsive Design */
@media (max-width: 768px) {
  .exam-simulator {
    padding: 10px;
  }
  
  .app-header {
    padding: 15px;
  }
  
  .app-header h1 {
    font-size: 1.5rem;
  }
  
  .app-content {
    padding: 20px;
  }
  
  .exam-header {
    flex-direction: column;
    gap: 10px;
    text-align: center;
  }
  
  .tf-options {
    flex-direction: column;
  }
  
  .exam-controls {
    flex-direction: column;
    gap: 10px;
  }
  
  .exam-controls button {
    width: 100%;
  }
  
  .topic-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }
  
  .topic-name {
    width: auto;
  }
}
</style>
