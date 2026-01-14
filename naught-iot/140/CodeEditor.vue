<!--
// CSWID-2025-00SV3J
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Playground</title>
  <script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    :root {
      --primary: #4361ee;
      --secondary: #3f37c9;
      --success: #4cc9f0;
      --danger: #f72585;
      --warning: #f8961e;
      --info: #4895ef;
      --light: #f8f9fa;
      --dark: #212529;
      --editor-bg: #2d2d30;
      --editor-text: #cccccc;
      --preview-bg: #ffffff;
      --border-color: #444444;
      --header-height: 50px;
      --sidebar-width: 250px;
    }

    .dark-theme {
      --bg-primary: #1e1e1e;
      --bg-secondary: #252526;
      --bg-tertiary: #3c3c3c;
      --text-primary: #ffffff;
      --text-secondary: #cccccc;
      --text-tertiary: #999999;
      --accent: #4361ee;
      --border: #454545;
    }

    .light-theme {
      --bg-primary: #ffffff;
      --bg-secondary: #f5f5f5;
      --bg-tertiary: #e0e0e0;
      --text-primary: #333333;
      --text-secondary: #555555;
      --text-tertiary: #777777;
      --accent: #4361ee;
      --border: #dddddd;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    body {
      background-color: var(--bg-primary);
      color: var(--text-primary);
      height: 100vh;
      overflow: hidden;
    }

    #app {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Header Styles */
    .header {
      height: var(--header-height);
      background-color: var(--bg-secondary);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      padding: 0 20px;
      justify-content: space-between;
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: bold;
      font-size: 1.2rem;
      color: var(--accent);
    }

    .logo i {
      font-size: 1.5rem;
    }

    .controls {
      display: flex;
      gap: 10px;
    }

    .btn {
      padding: 8px 15px;
      border-radius: 4px;
      border: none;
      background-color: var(--accent);
      color: white;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      font-weight: 500;
      transition: all 0.2s;
    }

    .btn:hover {
      opacity: 0.9;
      transform: translateY(-2px);
    }

    .btn-outline {
      background: transparent;
      border: 1px solid var(--accent);
      color: var(--accent);
    }

    .btn-success {
      background-color: #2ecc71;
    }

    .btn-warning {
      background-color: #f39c12;
    }

    .btn-danger {
      background-color: #e74c3c;
    }

    /* Main Layout */
    .main-container {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    /* Sidebar */
    .sidebar {
      width: var(--sidebar-width);
      background-color: var(--bg-secondary);
      border-right: 1px solid var(--border);
      padding: 15px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .sidebar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }

    .sidebar-title {
      font-weight: 600;
      font-size: 1.1rem;
    }

    .templates-list, .snippets-list {
      overflow-y: auto;
      flex: 1;
    }

    .template-item, .snippet-item {
      padding: 10px;
      border-radius: 4px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: all 0.2s;
      border: 1px solid transparent;
    }

    .template-item:hover, .snippet-item:hover {
      background-color: var(--bg-tertiary);
    }

    .template-item.active, .snippet-item.active {
      background-color: var(--accent);
      color: white;
    }

    .template-item i, .snippet-item i {
      margin-right: 8px;
    }

    /* Editor Area */
    .editor-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .tabs {
      display: flex;
      background-color: var(--bg-secondary);
      border-bottom: 1px solid var(--border);
    }

    .tab {
      padding: 12px 20px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      transition: all 0.2s;
    }

    .tab.active {
      border-bottom: 2px solid var(--accent);
      color: var(--accent);
      font-weight: 500;
    }

    .editor-container {
      flex: 1;
      position: relative;
      overflow: hidden;
    }

    textarea {
      width: 100%;
      height: 100%;
      background-color: var(--editor-bg);
      color: var(--editor-text);
      border: none;
      padding: 15px;
      font-family: 'Fira Code', 'Consolas', monospace;
      font-size: 14px;
      resize: none;
      outline: none;
      tab-size: 2;
    }

    /* Preview Area */
    .preview-container {
      width: 40%;
      background-color: var(--preview-bg);
      border-left: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .preview-header {
      padding: 10px 15px;
      background-color: var(--bg-secondary);
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .preview-actions {
      display: flex;
      gap: 10px;
    }

    .preview-frame {
      flex: 1;
      border: none;
      background-color: white;
    }

    /* Fullscreen Preview */
    .fullscreen-preview {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      z-index: 1000;
      background-color: white;
      display: flex;
      flex-direction: column;
    }

    .fullscreen-header {
      padding: 10px 20px;
      background-color: var(--bg-secondary);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .fullscreen-frame {
      flex: 1;
      border: none;
    }

    /* Status Bar */
    .status-bar {
      height: 30px;
      background-color: var(--bg-secondary);
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      padding: 0 15px;
      font-size: 0.9rem;
      color: var(--text-tertiary);
    }

    /* Responsive adjustments */
    @media (max-width: 992px) {
      .preview-container {
        width: 35%;
      }
    }

    @media (max-width: 768px) {
      .main-container {
        flex-direction: column;
      }
      
      .sidebar {
        width: 100%;
        height: 200px;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      
      .preview-container {
        width: 100%;
        height: 40%;
      }
    }
  </style>
</head>
<body>
  <div id="app">
    <!-- Header -->
    <div class="header">
      <div class="logo">
        <i class="fas fa-code"></i>
        <span>Code Playground</span>
      </div>
      <div class="controls">
        <button class="btn btn-outline" @click="toggleTheme">
          <i :class="isDarkTheme ? 'fas fa-sun' : 'fas fa-moon'"></i>
          {{ isDarkTheme ? 'Light Mode' : 'Dark Mode' }}
        </button>
        <button class="btn" @click="saveSnippet">
          <i class="fas fa-save"></i> Save
        </button>
        <button class="btn btn-outline" @click="exportSnippets">
          <i class="fas fa-file-export"></i> Export
        </button>
        <button class="btn btn-outline" @click="importSnippets">
          <i class="fas fa-file-import"></i> Import
        </button>
        <button class="btn btn-success" @click="toggleFullscreen">
          <i class="fas fa-expand"></i> Fullscreen
        </button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="main-container">
      <!-- Sidebar -->
      <div class="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-title">Templates & Snippets</div>
        </div>
        
        <div class="templates-section">
          <h3><i class="fas fa-bolt"></i> Templates</h3>
          <div class="templates-list">
            <div 
              v-for="(template, index) in templates" 
              :key="index"
              class="template-item"
              :class="{ active: activeTemplate === index }"
              @click="loadTemplate(index)"
            >
              <i class="fas fa-file-code"></i> {{ template.name }}
            </div>
          </div>
        </div>
        
        <div class="snippets-section" style="margin-top: 20px;">
          <h3><i class="fas fa-bookmark"></i> My Snippets</h3>
          <div class="snippets-list">
            <div 
              v-for="(snippet, index) in savedSnippets" 
              :key="index"
              class="snippet-item"
              :class="{ active: activeSnippet === index }"
              @click="loadSnippet(index)"
            >
              <i class="fas fa-file-alt"></i> {{ snippet.name || 'Untitled' }}
            </div>
          </div>
        </div>
      </div>

      <!-- Editor Area -->
      <div class="editor-area">
        <div class="tabs">
          <div 
            class="tab" 
            :class="{ active: activeEditor === 'html' }"
            @click="activeEditor = 'html'"
          >
            <i class="fab fa-html5"></i> HTML
          </div>
          <div 
            class="tab" 
            :class="{ active: activeEditor === 'css' }"
            @click="activeEditor = 'css'"
          >
            <i class="fab fa-css3-alt"></i> CSS
          </div>
          <div 
            class="tab" 
            :class="{ active: activeEditor === 'js' }"
            @click="activeEditor = 'js'"
          >
            <i class="fab fa-js"></i> JavaScript
          </div>
        </div>
        
        <div class="editor-container">
          <textarea 
            v-if="activeEditor === 'html'"
            v-model="code.html"
            placeholder="Enter your HTML here..."
          ></textarea>
          <textarea 
            v-if="activeEditor === 'css'"
            v-model="code.css"
            placeholder="Enter your CSS here..."
          ></textarea>
          <textarea 
            v-if="activeEditor === 'js'"
            v-model="code.js"
            placeholder="Enter your JavaScript here..."
          ></textarea>
        </div>
      </div>

      <!-- Preview Area -->
      <div class="preview-container">
        <div class="preview-header">
          <div><i class="fas fa-eye"></i> Live Preview</div>
          <div class="preview-actions">
            <button class="btn btn-outline btn-sm" @click="refreshPreview">
              <i class="fas fa-sync"></i> Refresh
            </button>
          </div>
        </div>
        <iframe 
          ref="previewFrame"
          class="preview-frame"
          sandbox="allow-scripts allow-same-origin"
          title="Code Preview"
        ></iframe>
      </div>
    </div>

    <!-- Status Bar -->
    <div class="status-bar">
      <div>Status: Ready | Lines: {{ getLineCount() }}</div>
      <div>Theme: {{ isDarkTheme ? 'Dark' : 'Light' }}</div>
    </div>

    <!-- Fullscreen Preview Modal -->
    <div v-if="isFullscreen" class="fullscreen-preview">
      <div class="fullscreen-header">
        <div>Fullscreen Preview</div>
        <button class="btn btn-danger" @click="toggleFullscreen">
          <i class="fas fa-times"></i> Close
        </button>
      </div>
      <iframe 
        class="fullscreen-frame"
        :srcdoc="fullScreenContent"
        sandbox="allow-scripts allow-same-origin"
        title="Fullscreen Preview"
      ></iframe>
    </div>
  </div>

  <script>
    const { createApp, ref, reactive, onMounted, computed, watch } = Vue;

    createApp({
      setup() {
        // Theme management
        const isDarkTheme = ref(true);
        const toggleTheme = () => {
          isDarkTheme.value = !isDarkTheme.value;
          document.body.className = isDarkTheme.value ? 'dark-theme' : 'light-theme';
        };

        // Active editor state
        const activeEditor = ref('html');
        
        // Code storage
        const code = reactive({
          html: '<!-- Write your HTML here -->\n<div class="container">\n  <h1>Hello World!</h1>\n  <p>Edit this code to see changes in real-time.</p>\n</div>',
          css: '/* Write your CSS here */\n.container {\n  padding: 20px;\n  font-family: Arial, sans-serif;\n}\n\nh1 {\n  color: #4361ee;\n}',
          js: '// Write your JavaScript here\nconsole.log("Hello from JavaScript!");\ndocument.querySelector("h1").addEventListener("click", function() {\n  alert("You clicked the heading!");\n});'
        });

        // Templates
        const templates = [
          {
            name: "Basic Template",
            html: '<div class="container">\n  <h1>Welcome</h1>\n  <p>Edit me!</p>\n</div>',
            css: '.container {\n  padding: 20px;\n  text-align: center;\n}',
            js: 'console.log("Template loaded");'
          },
          {
            name: "Flexbox Layout",
            html: '<div class="flex-container">\n  <div class="item">Item 1</div>\n  <div class="item">Item 2</div>\n  <div class="item">Item 3</div>\n</div>',
            css: '.flex-container {\n  display: flex;\n  justify-content: space-around;\n  align-items: center;\n  height: 100vh;\n}\n\n.item {\n  padding: 20px;\n  background: #4361ee;\n  color: white;\n  border-radius: 5px;\n}',
            js: ''
          },
          {
            name: "Interactive Button",
            html: '<div class="container">\n  <button id="myButton">Click Me!</button>\n  <p id="message"></p>\n</div>',
            css: '.container {\n  padding: 20px;\n  text-align: center;\n}\n\nbutton {\n  padding: 10px 20px;\n  font-size: 16px;\n  background: #4361ee;\n  color: white;\n  border: none;\n  border-radius: 5px;\n  cursor: pointer;\n}\n\nbutton:hover {\n  background: #3a56d4;\n}',
            js: 'document.getElementById("myButton").addEventListener("click", function() {\n  const messages = [\n    "Great job!",\n    "Keep going!",\n    "You did it!",\n    "Awesome!"\n  ];\n  \n  const randomMessage = messages[Math.floor(Math.random() * messages.length)];\n  document.getElementById("message").textContent = randomMessage;\n});'
          }
        ];

        // Saved snippets
        const savedSnippets = ref([]);
        const activeTemplate = ref(null);
        const activeSnippet = ref(null);

        // Fullscreen preview
        const isFullscreen = ref(false);
        const fullScreenContent = computed(() => {
          return `
            <!DOCTYPE html>
            <html>
            <head>
              <style>${code.css}</style>
            </head>
            <body>
              ${code.html}
              <script>${code.js}<\/script>
            </body>
            </html>
          `;
        });

        // Preview frame reference
        const previewFrame = ref(null);

        // Initialize the app
        onMounted(() => {
          document.body.className = isDarkTheme.value ? 'dark-theme' : 'light-theme';
          loadTemplate(0);
          updatePreview();
          
          // Watch for code changes to update preview
          watch(code, () => {
            updatePreview();
          }, { deep: true });
        });

        // Update the preview iframe
        const updatePreview = () => {
          if (!previewFrame.value) return;
          
          const iframeDoc = previewFrame.value.contentDocument || previewFrame.value.contentWindow.document;
          iframeDoc.open();
          iframeDoc.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <style>${code.css}</style>
            </head>
            <body>
              ${code.html}
              <script>${code.js}<\/script>
            </body>
            </html>
          `);
          iframeDoc.close();
        };

        // Refresh the preview
        const refreshPreview = () => {
          updatePreview();
        };

        // Load a template
        const loadTemplate = (index) => {
          activeTemplate.value = index;
          activeSnippet.value = null;
          
          code.html = templates[index].html;
          code.css = templates[index].css;
          code.js = templates[index].js;
        };

        // Load a saved snippet
        const loadSnippet = (index) => {
          activeSnippet.value = index;
          activeTemplate.value = null;
          
          const snippet = savedSnippets.value[index];
          code.html = snippet.html || '';
          code.css = snippet.css || '';
          code.js = snippet.js || '';
        };

        // Save current code as a snippet
        const saveSnippet = () => {
          const name = prompt("Enter a name for this snippet:", "My Snippet");
          if (name !== null) {
            savedSnippets.value.push({
              name: name,
              html: code.html,
              css: code.css,
              js: code.js,
              date: new Date().toISOString()
            });
            
            alert(`Snippet "${name}" saved successfully!`);
          }
        };

        // Toggle fullscreen preview
        const toggleFullscreen = () => {
          isFullscreen.value = !isFullscreen.value;
        };

        // Export snippets as JSON
        const exportSnippets = () => {
          const dataStr = JSON.stringify(savedSnippets.value, null, 2);
          const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
          
          const exportFileDefaultName = 'code-snippets.json';
          
          const linkElement = document.createElement('a');
          linkElement.setAttribute('href', dataUri);
          linkElement.setAttribute('download', exportFileDefaultName);
          linkElement.click();
        };

        // Import snippets from JSON
        const importSnippets = () => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.json';
          
          input.onchange = e => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.readAsText(file, 'UTF-8');
            
            reader.onload = readerEvent => {
              try {
                const content = readerEvent.target.result;
                const importedSnippets = JSON.parse(content);
                
                if (Array.isArray(importedSnippets)) {
                  savedSnippets.value = [...savedSnippets.value, ...importedSnippets];
                  alert(`${importedSnippets.length} snippets imported successfully!`);
                } else {
                  alert('Invalid file format. Please import a valid JSON file.');
                }
              } catch (error) {
                alert('Error importing file. Please check the file format.');
              }
            };
          };
          
          input.click();
        };

        // Get line count for status bar
        const getLineCount = () => {
          const currentCode = code[activeEditor.value] || '';
          return currentCode.split('\n').length;
        };

        return {
          isDarkTheme,
          toggleTheme,
          activeEditor,
          code,
          templates,
          savedSnippets,
          activeTemplate,
          activeSnippet,
          isFullscreen,
          fullScreenContent,
          previewFrame,
          updatePreview,
          refreshPreview,
          loadTemplate,
          loadSnippet,
          saveSnippet,
          toggleFullscreen,
          exportSnippets,
          importSnippets,
          getLineCount
        };
      }
    }).mount('#app');
  </script>
</body>
</html>

-->
