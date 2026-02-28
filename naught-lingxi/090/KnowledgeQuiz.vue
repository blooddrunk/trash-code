<template>
  <div class="exam-simulator">
    <!-- Header -->
    <header class="header">
      <h1>Exam Simulator</h1>
      <nav class="navigation">
        <button 
          v-for="tab in tabs" 
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="{ active: activeTab === tab.id }"
        >
          {{ tab.label }}
        </button>
      </nav>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <!-- Dashboard Tab -->
      <div v-if="activeTab === 'dashboard'" class="dashboard">
        <div class="stats-grid">
          <div class="stat-card">
            <h3>Total Exams</h3>
            <p>{{ examStats.total }}</p>
          </div>
          <div class="stat-card">
            <h3>Avg Score</h3>
            <p>{{ examStats.averageScore }}%</p>
          </div>
          <div class="stat-card">
            <h3>Best Score</h3>
            <p>{{ examStats.bestScore }}%</p>
          </div>
          <div class="stat-card">
            <h3>Study Time</h3>
            <p>{{ formatTime(examStats.studyTime) }}</p>
          </div>
        </div>

        <div class="actions-section">
          <button @click="startNewExam" class="primary-btn">Start New Exam</button>
          <button @click="importQuestions" class="secondary-btn">Import Questions</button>
          <button @click="exportQuestions" class="secondary-btn">Export Questions</button>
        </div>

        <div class="recent-exams">
          <h2>Recent Exam Attempts</h2>
          <div v-if="recentAttempts.length === 0" class="no-data">
            No exam attempts yet
          </div>
          <div v-else class="attempts-list">
            <div 
              v-for="attempt in recentAttempts" 
              :key="attempt.id"
              class="attempt-item"
            >
              <div class="attempt-info">
                <span>{{ attempt.date }}</span>
                <span>{{ attempt.score }}%</span>
              </div>
              <div class="attempt-details">
                <span>{{ attempt.questions }} questions</span>
                <span>{{ formatTime(attempt.duration) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Question Bank Tab -->
      <div v-if="activeTab === 'bank'" class="question-bank">
        <div class="bank-controls">
          <input 
            v-model="searchQuery" 
            placeholder="Search questions..."
            class="search-input"
          />
          <select v-model="selectedCategory" class="category-filter">
            <option value="">All Categories</option>
            <option 
              v-for="category in categories" 
              :key="category"
              :value="category"
            >
              {{ category }}
            </option>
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
            <div class="question-content">
              <h4>{{ question.text }}</h4>
              <div v-if="question.type === 'multiple-choice'" class="options-preview">
                <div 
                  v-for="(option, index) in question.options" 
                  :key="index"
                  class="option-preview"
                >
                  {{ option }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Exam Mode Tab -->
      <div v-if="activeTab === 'exam'" class="exam-mode">
        <div v-if="!currentExam" class="exam-setup">
          <h2>Create New Exam</h2>
          <div class="setup-form">
            <div class="form-group">
              <label>Number of Questions</label>
              <input 
                v-model.number="examConfig.questionCount" 
                type="number" 
                min="1"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label>Time Limit (minutes)</label>
              <input 
                v-model.number="examConfig.timeLimit" 
                type="number" 
                min="1"
                class="form-input"
              />
            </div>
            <div class="form-group">
              <label>Categories</label>
              <select multiple v-model="examConfig.categories" class="form-select">
                <option 
                  v-for="category in categories" 
                  :key="category"
                  :value="category"
                >
                  {{ category }}
                </option>
              </select>
            </div>
            <button @click="startExam" class="primary-btn">Start Exam</button>
          </div>
        </div>

        <div v-else class="active-exam">
          <div class="exam-header">
            <div class="timer">{{ formatTime(remainingTime) }}</div>
            <div class="progress">
              Question {{ currentQuestionIndex + 1 }} of {{ currentExam.questions.length }}
            </div>
          </div>

          <div class="question-container">
            <h3>{{ currentQuestion.text }}</h3>
            
            <div v-if="currentQuestion.type === 'multiple-choice'" class="mc-options">
              <div 
                v-for="(option, index) in currentQuestion.options" 
                :key="index"
                @click="selectAnswer(index)"
                :class="{
                  'option': true,
                  'selected': selectedAnswers[currentQuestion.id] === index,
                  'correct': showResults && currentQuestion.correctAnswer === index,
                  'incorrect': showResults && selectedAnswers[currentQuestion.id] === index && currentQuestion.correctAnswer !== index
                }"
              >
                <span class="option-letter">{{ String.fromCharCode(65 + index) }}</span>
                <span class="option-text">{{ option }}</span>
              </div>
            </div>

            <div v-if="currentQuestion.type === 'true-false'" class="tf-options">
              <button 
                @click="selectAnswer(true)"
                :class="{
                  'tf-btn': true,
                  'selected': selectedAnswers[currentQuestion.id] === true,
                  'correct': showResults && currentQuestion.correctAnswer === true,
                  'incorrect': showResults && selectedAnswers[currentQuestion.id] === true && currentQuestion.correctAnswer !== true
                }"
              >
                True
              </button>
              <button 
                @click="selectAnswer(false)"
                :class="{
                  'tf-btn': true,
                  'selected': selectedAnswers[currentQuestion.id] === false,
                  'correct': showResults && currentQuestion.correctAnswer === false,
                  'incorrect': showResults && selectedAnswers[currentQuestion.id] === false && currentQuestion.correctAnswer !== false
                }"
              >
                False
              </button>
            </div>

            <div v-if="currentQuestion.type === 'short-answer'" class="sa-input">
              <textarea 
                v-model="selectedAnswers[currentQuestion.id]"
                placeholder="Enter your answer..."
                rows="4"
              ></textarea>
            </div>
          </div>

          <div class="exam-actions">
            <button 
              @click="previousQuestion" 
              :disabled="currentQuestionIndex === 0"
              class="secondary-btn"
            >
              Previous
            </button>
            <button 
              @click="nextQuestion" 
              v-if="currentQuestionIndex < currentExam.questions.length - 1"
              class="primary-btn"
            >
              Next
            </button>
            <button 
              @click="submitExam" 
              v-if="currentQuestionIndex === currentExam.questions.length - 1 && !showResults"
              class="primary-btn"
            >
              Submit Exam
            </button>
            <button 
              @click="reviewIncorrect" 
              v-if="showResults"
              class="secondary-btn"
            >
              Review Incorrect Answers
            </button>
          </div>
        </div>
      </div>

      <!-- Analytics Tab -->
      <div v-if="activeTab === 'analytics'" class="analytics">
        <div class="performance-overview">
          <h2>Performance Overview</h2>
          <div class="charts-container">
            <div class="chart">
              <h3>Score Distribution</h3>
              <!-- Chart would go here in a real implementation -->
              <div class="chart-placeholder">Score Distribution Chart</div>
            </div>
            <div class="chart">
              <h3>Category Performance</h3>
              <div class="chart-placeholder">Category Performance Chart</div>
            </div>
          </div>
        </div>

        <div class="weak-topics">
          <h2>Weak Topics</h2>
          <div class="topics-list">
            <div 
              v-for="topic in weakTopics" 
              :key="topic.name"
              class="topic-item"
            >
              <span>{{ topic.name }}</span>
              <span>{{ topic.accuracy }}%</span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Results Modal -->
    <div v-if="showResultsModal" class="modal-overlay">
      <div class="modal">
        <h2>Exam Results</h2>
        <div class="result-stats">
          <div class="score">{{ finalScore }}%</div>
          <div class="details">
            <p>Correct: {{ correctCount }}/{{ totalQuestions }}</p>
            <p>Time: {{ formatTime(examDuration) }}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button @click="closeResults" class="primary-btn">Close</button>
          <button @click="reviewIncorrect" class="secondary-btn">Review Answers</button>
        </div>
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
    const activeTab = ref('dashboard')
    const tabs = [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'bank', label: 'Question Bank' },
      { id: 'exam', label: 'Exam Mode' },
      { id: 'analytics', label: 'Analytics' }
    ]

    // Dashboard data
    const examStats = ref({
      total: 12,
      averageScore: 78,
      bestScore: 95,
      studyTime: 7200 // seconds
    })

    const recentAttempts = ref([
      { id: 1, date: '2023-05-15', score: 85, questions: 50, duration: 1800 },
      { id: 2, date: '2023-05-10', score: 72, questions: 40, duration: 1500 },
      { id: 3, date: '2023-05-05', score: 91, questions: 60, duration: 2100 }
    ])

    // Question bank data
    const searchQuery = ref('')
    const selectedCategory = ref('')
    const categories = ref(['Mathematics', 'Science', 'History', 'Literature'])

    const questions = ref([
      {
        id: 1,
        text: 'What is the capital of France?',
        type: 'multiple-choice',
        category: 'Geography',
        options: ['London', 'Berlin', 'Paris', 'Madrid'],
        correctAnswer: 2
      },
      {
        id: 2,
        text: 'Water boils at 100°C.',
        type: 'true-false',
        category: 'Science',
        correctAnswer: true
      },
      {
        id: 3,
        text: 'Explain the theory of relativity in simple terms.',
        type: 'short-answer',
        category: 'Physics',
        correctAnswer: 'Theory explaining relationship between space and time'
      }
    ])

    const filteredQuestions = computed(() => {
      return questions.value.filter(q => {
        const matchesSearch = q.text.toLowerCase().includes(searchQuery.value.toLowerCase())
        const matchesCategory = !selectedCategory.value || q.category === selectedCategory.value
        return matchesSearch && matchesCategory
      })
    })

    // Exam mode data
    const currentExam = ref(null)
    const showResults = ref(false)
    const showResultsModal = ref(false)
    const currentQuestionIndex = ref(0)
    const selectedAnswers = ref({})
    const remainingTime = ref(0)
    const examStartTime = ref(null)
    const examDuration = ref(0)
    const finalScore = ref(0)
    const correctCount = ref(0)
    const totalQuestions = ref(0)

    const examConfig = ref({
      questionCount: 20,
      timeLimit: 30,
      categories: []
    })

    // Computed properties
    const currentQuestion = computed(() => {
      if (!currentExam.value || currentExam.value.questions.length === 0) return null
      return currentExam.value.questions[currentQuestionIndex.value]
    })

    // Methods
    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }

    const startNewExam = () => {
      activeTab.value = 'exam'
    }

    const importQuestions = () => {
      // Implementation for importing questions
      console.log('Import questions functionality')
    }

    const exportQuestions = () => {
      // Implementation for exporting questions
      console.log('Export questions functionality')
    }

    const startExam = () => {
      // Create mock exam based on config
      const examQuestions = [...questions.value]
        .sort(() => 0.5 - Math.random())
        .slice(0, examConfig.value.questionCount)
      
      currentExam.value = {
        id: Date.now(),
        questions: examQuestions,
        startTime: new Date()
      }
      
      remainingTime.value = examConfig.value.timeLimit * 60
      examStartTime.value = Date.now()
      currentQuestionIndex.value = 0
      selectedAnswers.value = {}
      showResults.value = false
      
      // Start timer
      const timer = setInterval(() => {
        if (remainingTime.value > 0) {
          remainingTime.value--
        } else {
          clearInterval(timer)
          submitExam()
        }
      }, 1000)
    }

    const selectAnswer = (answer) => {
      selectedAnswers.value[currentQuestion.value.id] = answer
    }

    const nextQuestion = () => {
      if (currentQuestionIndex.value < currentExam.value.questions.length - 1) {
        currentQuestionIndex.value++
      }
    }

    const previousQuestion = () => {
      if (currentQuestionIndex.value > 0) {
        currentQuestionIndex.value--
      }
    }

    const submitExam = () => {
      // Calculate score
      let correct = 0
      const total = currentExam.value.questions.length
      
      currentExam.value.questions.forEach(question => {
        const userAnswer = selectedAnswers.value[question.id]
        if (userAnswer === question.correctAnswer) {
          correct++
        }
      })
      
      correctCount.value = correct
      totalQuestions.value = total
      finalScore.value = Math.round((correct / total) * 100)
      examDuration.value = Math.floor((Date.now() - examStartTime.value) / 1000)
      
      showResults.value = true
      showResultsModal.value = true
      
      // Save exam result to IndexedDB (mock implementation)
      saveExamResult({
        score: finalScore.value,
        correct: correct,
        total: total,
        duration: examDuration.value,
        date: new Date()
      })
    }

    const saveExamResult = (result) => {
      // Mock IndexedDB save
      console.log('Saving exam result:', result)
    }

    const closeResults = () => {
      showResultsModal.value = false
      currentExam.value = null
      activeTab.value = 'dashboard'
    }

    const reviewIncorrect = () => {
      showResultsModal.value = false
      // Logic to show only incorrect answers
      console.log('Reviewing incorrect answers')
    }

    // Analytics data
    const weakTopics = ref([
      { name: 'Algebra', accuracy: 65 },
      { name: 'World History', accuracy: 58 },
      { name: 'Chemistry', accuracy: 72 }
    ])

    // Lifecycle
    onMounted(() => {
      // Initialize IndexedDB connection
      console.log('Initializing IndexedDB...')
    })

    return {
      // Reactive data
      activeTab,
      tabs,
      examStats,
      recentAttempts,
      searchQuery,
      selectedCategory,
      categories,
      questions,
      filteredQuestions,
      currentExam,
      showResults,
      showResultsModal,
      currentQuestionIndex,
      selectedAnswers,
      remainingTime,
      examDuration,
      finalScore,
      correctCount,
      totalQuestions,
      examConfig,
      currentQuestion,
      weakTopics,
      
      // Methods
      formatTime,
      startNewExam,
      importQuestions,
      exportQuestions,
      startExam,
      selectAnswer,
      nextQuestion,
      previousQuestion,
      submitExam,
      closeResults,
      reviewIncorrect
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

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  border-radius: 10px;
  margin-bottom: 30px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.header h1 {
  margin: 0 0 15px 0;
  font-size: 2.5em;
}

.navigation {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.navigation button {
  background: rgba(255,255,255,0.2);
  border: none;
  color: white;
  padding: 12px 20px;
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
}

.navigation button:hover {
  background: rgba(255,255,255,0.3);
  transform: translateY(-2px);
}

.navigation button.active {
  background: white;
  color: #667eea;
}

.main-content {
  background: white;
  border-radius: 10px;
  padding: 30px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

/* Dashboard Styles */
.stats-grid {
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
  font-size: 1.1em;
  font-weight: 500;
}

.stat-card p {
  margin: 0;
  font-size: 2em;
  font-weight: bold;
}

.actions-section {
  display: flex;
  gap: 15px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.primary-btn, .secondary-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 25px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s ease;
  font-size: 1em;
}

.primary-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.secondary-btn {
  background: #e1e8ed;
  color: #333;
}

.primary-btn:hover, .secondary-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0,0,0,0.2);
}

.recent-exams h2 {
  margin-bottom: 20px;
  color: #333;
}

.attempts-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.attempt-item {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 10px;
  border-left: 4px solid #667eea;
}

.attempt-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  font-weight: 500;
}

.attempt-details {
  display: flex;
  justify-content: space-between;
  color: #666;
  font-size: 0.9em;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 40px;
  font-style: italic;
}

/* Question Bank Styles */
.bank-controls {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.search-input, .category-filter, .form-input, .form-select {
  padding: 12px;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  font-size: 1em;
  transition: border-color 0.3s ease;
}

.search-input:focus, .category-filter:focus, .form-input:focus, .form-select:focus {
  outline: none;
  border-color: #667eea;
}

.questions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.question-card {
  background: white;
  border: 1px solid #e1e8ed;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.question-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 20px rgba(0,0,0,0.1);
}

.question-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
}

.category-tag, .type-tag {
  padding: 4px 12px;
  border-radius: 15px;
  font-size: 0.8em;
  font-weight: 500;
}

.category-tag {
  background: #e3f2fd;
  color: #1976d2;
}

.type-tag {
  background: #f3e5f5;
  color: #7b1fa2;
}

.question-content h4 {
  margin: 0 0 15px 0;
  color: #333;
  line-height: 1.4;
}

.options-preview {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.option-preview {
  padding: 8px;
  background: #f8f9fa;
  border-radius: 5px;
  font-size: 0.9em;
  color: #666;
}

/* Exam Mode Styles */
.exam-setup {
  text-align: center;
  max-width: 500px;
  margin: 0 auto;
}

.setup-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  text-align: left;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}

.exam-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 10px;
}

.timer {
  font-size: 2em;
  font-weight: bold;
  color: #e53935;
}

.progress {
  font-size: 1.2em;
  color: #666;
}

.question-container {
  margin-bottom: 30px;
}

.question-container h3 {
  margin: 0 0 20px 0;
  color: #333;
  line-height: 1.4;
}

.mc-options, .tf-options {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.option {
  display: flex;
  align-items: center;
  padding: 15px;
  border: 2px solid #e1e8ed;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.option:hover {
  border-color: #667eea;
  background: #f0f5ff;
}

.option.selected {
  border-color: #667eea;
  background: #e3f2fd;
}

.option.correct {
  border-color: #4caf50;
  background: #e8f5e8;
}

.option.incorrect {
  border-color: #f44336;
  background: #ffebee;
}

.option-letter {
  display: inline-block;
  width: 30px;
  height: 30px;
  background: #667eea;
  color: white;
  border-radius: 50%;
  text-align: center;
  line-height: 30px;
  margin-right: 15px;
  font-weight: bold;
}

.tf-options {
  flex-direction: row;
  justify-content: center;
  gap: 20px;
}

.tf-btn {
  padding: 15px 30px;
  border: 2px solid #e1e8ed;
  border-radius: 10px;
  background: white;
  font-size: 1.2em;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
}

.tf-btn:hover {
  border-color: #667eea;
  background: #f0f5ff;
}

.tf-btn.selected {
  border-color: #667eea;
  background: #e3f2fd;
}

.tf-btn.correct {
  border-color: #4caf50;
  background: #e8f5e8;
  color: #4caf50;
}

.tf-btn.incorrect {
  border-color: #f44336;
  background: #ffebee;
  color: #f44336;
}

.sa-input textarea {
  width: 100%;
  padding: 15px;
  border: 2px solid #e1e8ed;
  border-radius: 10px;
  font-size: 1em;
  resize: vertical;
  transition: border-color 0.3s ease;
}

.sa-input textarea:focus {
  outline: none;
  border-color: #667eea;
}

.exam-actions {
  display: flex;
  justify-content: space-between;
  gap: 15px;
}

/* Analytics Styles */
.performance-overview {
  margin-bottom: 30px;
}

.charts-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
}

.chart {
  background: white;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.chart h3 {
  margin: 0 0 15px 0;
  color: #333;
}

.chart-placeholder {
  height: 200px;
  background: #f8f9fa;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-style: italic;
}

.topics-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.topic-item {
  display: flex;
  justify-content: space-between;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  transition: background 0.3s ease;
}

.topic-item:hover {
  background: #e3f2fd;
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
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
  max-width: 500px;
  width: 90%;
  text-align: center;
}

.result-stats {
  margin: 30px 0;
}

.score {
  font-size: 4em;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 10px;
}

.details {
  font-size: 1.2em;
  color: #666;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
  flex-wrap: wrap;
}

/* Responsive Design */
@media (max-width: 768px) {
  .exam-simulator {
    padding: 10px;
  }
  
  .header h1 {
    font-size: 2em;
  }
  
  .navigation {
    flex-direction: column;
  }
  
  .main-content {
    padding: 20px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .actions-section {
    flex-direction: column;
  }
  
  .bank-controls {
    flex-direction: column;
  }
  
  .questions-grid {
    grid-template-columns: 1fr;
  }
  
  .exam-header {
    flex-direction: column;
    gap: 15px;
  }
  
  .tf-options {
    flex-direction: column;
  }
  
  .exam-actions {
    flex-direction: column;
  }
  
  .charts-container {
    grid-template-columns: 1fr;
  }
}
</style>
