<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>多步骤工作流运行器</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        .workflow-container {
            background: #f8f9fa;
            min-height: 100vh;
        }
        .step-card {
            transition: all 0.3s ease;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            margin-bottom: 15px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .step-card:hover {
            box-shadow: 0 4px 8px rgba(0,0,0,0.15);
            transform: translateY(-2px);
        }
        .step-header {
            background: #e9ecef;
            padding: 12px 15px;
            border-radius: 8px 8px 0 0;
            cursor: move;
        }
        .step-content {
            padding: 15px;
        }
        .status-indicator {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            display: inline-block;
            margin-right: 8px;
        }
        .status-pending { background-color: #adb5bd; }
        .status-running { background-color: #0d6efd; }
        .status-success { background-color: #198754; }
        .status-error { background-color: #dc3545; }
        .timeline-step {
            position: relative;
            padding: 10px 0;
        }
        .timeline-step:not(:last-child):after {
            content: "";
            position: absolute;
            top: 0;
            left: 15px;
            bottom: 0;
            width: 2px;
            background: #dee2e6;
        }
        .timeline-dot {
            position: absolute;
            top: 10px;
            left: 10px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #dee2e6;
        }
        .timeline-dot.active {
            background: #0d6efd;
        }
        .progress-bar {
            transition: width 0.5s ease;
        }
        .log-entry {
            font-family: 'Courier New', monospace;
            font-size: 0.85rem;
            margin-bottom: 5px;
        }
        .workflow-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
        }
        .control-btn {
            margin-right: 10px;
            margin-bottom: 10px;
        }
        .step-config {
            background: #f8f9fa;
            border-radius: 5px;
            padding: 10px;
            margin-bottom: 10px;
        }
        .error-toggle {
            margin-left: 15px;
        }
    </style>
</head>
<body class="workflow-container">
    <div class="container mt-4">
        <!-- 工作流头部信息 -->
        <div class="workflow-header">
            <h2><i class="fas fa-tasks"></i> 多步骤工作流运行器</h2>
            <p>定义和执行顺序工作流步骤</p>
        </div>

        <!-- 控制面板 -->
        <div class="card mb-4">
            <div class="card-body">
                <div class="d-flex flex-wrap align-items-center">
                    <button class="btn btn-success control-btn" id="runBtn">
                        <i class="fas fa-play"></i> 运行
                    </button>
                    <button class="btn btn-warning control-btn" id="pauseBtn">
                        <i class="fas fa-pause"></i> 暂停
                    </button>
                    <button class="btn btn-danger control-btn" id="resetBtn">
                        <i class="fas fa-redo"></i> 重置
                    </button>
                    <button class="btn btn-primary control-btn" id="cloneBtn">
                        <i class="fas fa-copy"></i> 克隆
                    </button>
                    <button class="btn btn-info control-btn" id="saveBtn">
                        <i class="fas fa-save"></i> 保存
                    </button>
                    <div class="form-check form-switch error-toggle ms-auto">
                        <input class="form-check-input" type="checkbox" id="errorToggle">
                        <label class="form-check-label" for="errorToggle">错误模拟</label>
                    </div>
                </div>
            </div>
        </div>

        <!-- 工作流定义区域 -->
        <div class="row">
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header">
                        <h5><i class="fas fa-list"></i> 工作流步骤</h5>
                    </div>
                    <div class="card-body" id="workflowSteps">
                        <!-- 步骤将动态添加到这里 -->
                    </div>
                </div>
            </div>
            
            <div class="col-md-4">
                <!-- 时间线显示 -->
                <div class="card mb-4">
                    <div class="card-header">
                        <h5><i class="fas fa-chart-line"></i> 执行时间线</h5>
                    </div>
                    <div class="card-body">
                        <div id="timeline">
                            <!-- 时间线将动态添加到这里 -->
                        </div>
                    </div>
                </div>
                
                <!-- 执行日志 -->
                <div class="card">
                    <div class="card-header">
                        <h5><i class="fas fa-file-alt"></i> 执行日志</h5>
                    </div>
                    <div class="card-body" id="executionLog" style="height: 300px; overflow-y: auto;">
                        <div class="log-entry text-muted">等待开始执行...</div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        // 工作流数据结构
        let workflow = {
            steps: [
                { 
                    id: 1, 
                    name: "步骤1", 
                    config: { description: "配置描述" },
                    status: "pending",
                    progress: 0,
                    logs: []
                },
                { 
                    id: 2, 
                    name: "步骤2", 
                    config: { description: "配置描述" },
                    status: "pending",
                    progress: 0,
                    logs: []
                },
                { 
                    id: 3, 
                    name: "步骤3", 
                    config: { description: "配置描述" },
                    status: "pending",
                    progress: 0,
                    logs: []
                }
            ],
            isRunning: false,
            isPaused: false
        };

        // DOM元素
        const workflowSteps = document.getElementById('workflowSteps');
        const timeline = document.getElementById('timeline');
        const executionLog = document.getElementById('executionLog');
        const runBtn = document.getElementById('runBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        const resetBtn = document.getElementById('resetBtn');
        const cloneBtn = document.getElementById('cloneBtn');
        const saveBtn = document.getElementById('saveBtn');
        const errorToggle = document.getElementById('errorToggle');

        // 添加日志
        function addLog(message, type = 'info') {
            const logEntry = document.createElement('div');
            logEntry.className = `log-entry text-${type}`;
            logEntry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
            executionLog.appendChild(logEntry);
            executionLog.scrollTop = executionLog.scrollHeight;
        }

        // 更新时间线
        function updateTimeline() {
            timeline.innerHTML = '';
            workflow.steps.forEach((step, index) => {
                const timelineStep = document.createElement('div');
                timelineStep.className = 'timeline-step';
                timelineStep.innerHTML = `
                    <div class="timeline-dot ${index < workflow.steps.length - 1 ? 'active' : ''}"></div>
                    <div class="ms-3">${step.name}</div>
                `;
                timeline.appendChild(timelineStep);
            });
        }

        // 渲染工作流步骤
        function renderWorkflowSteps() {
            workflowSteps.innerHTML = '';
            
            workflow.steps.forEach((step, index) => {
                const stepCard = document.createElement('div');
                stepCard.className = 'step-card';
                stepCard.draggable = true;
                stepCard.dataset.index = index;
                
                stepCard.innerHTML = `
                    <div class="step-header d-flex justify-content-between align-items-center">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-grip-lines me-2"></i>
                            <span class="status-indicator status-${step.status}"></span>
                            <strong>${step.name}</strong>
                        </div>
                        <span class="badge bg-secondary">${index + 1}</span>
                    </div>
                    <div class="step-content">
                        <div class="step-config">
                            <small class="text-muted">${step.config.description || '无配置描述'}</small>
                        </div>
                        <div class="progress mb-2">
                            <div class="progress-bar progress-bar-striped progress-bar-animated" 
                                 role="progressbar" 
                                 style="width: ${step.progress}%"
                                 aria-valuenow="${step.progress}" 
                                 aria-valuemin="0" 
                                 aria-valuemax="100">
                                ${step.progress}%
                            </div>
                        </div>
                        <div class="d-flex justify-content-between">
                            <small class="text-muted">状态: ${step.status}</small>
                            <small class="text-muted">耗时: 0s</small>
                        </div>
                    </div>
                `;
                
                workflowSteps.appendChild(stepCard);
            });
            
            // 更新时间线
            updateTimeline();
        }

        // 模拟步骤执行
        function executeStep(stepIndex) {
            if (workflow.isPaused || !workflow.isRunning) return;
            
            const step = workflow.steps[stepIndex];
            if (!step) return;
            
            step.status = 'running';
            step.progress = 0;
            
            addLog(`开始执行步骤: ${step.name}`, 'primary');
            
            // 模拟异步进度
            const interval = setInterval(() => {
                if (workflow.isPaused || !workflow.isRunning) {
                    clearInterval(interval);
                    return;
                }
                
                step.progress += Math.random() * 10;
                if (step.progress >= 100) {
                    step.progress = 100;
                    step.status = 'success';
                    clearInterval(interval);
                    addLog(`步骤完成: ${step.name}`, 'success');
                    
                    // 检查是否需要失败
                    if (errorToggle.checked && stepIndex === 1) {
                        step.status = 'error';
                        addLog(`步骤失败: ${step.name}`, 'danger');
                    }
                    
                    // 执行下一个步骤
                    if (stepIndex < workflow.steps.length - 1) {
                        setTimeout(() => executeStep(stepIndex + 1), 500);
                    } else {
                        workflow.isRunning = false;
                        addLog('工作流执行完成', 'success');
                    }
                }
                
                renderWorkflowSteps();
            }, 200);
        }

        // 运行工作流
        function runWorkflow() {
            if (workflow.isRunning) return;
            
            workflow.isRunning = true;
            workflow.isPaused = false;
            addLog('开始执行工作流', 'primary');
            
            // 重置所有步骤状态
            workflow.steps.forEach(step => {
                step.status = 'pending';
                step.progress = 0;
            });
            
            renderWorkflowSteps();
            
            // 执行第一个步骤
            executeStep(0);
        }

        // 暂停工作流
        function pauseWorkflow() {
            workflow.isPaused = !workflow.isPaused;
            if (workflow.isPaused) {
                addLog('工作流已暂停', 'warning');
            } else {
                addLog('工作流继续执行', 'primary');
                // 继续执行
                const firstPendingIndex = workflow.steps.findIndex(step => step.status === 'pending');
                if (firstPendingIndex !== -1) {
                    executeStep(firstPendingIndex);
                }
            }
        }

        // 重置工作流
        function resetWorkflow() {
            workflow.isRunning = false;
            workflow.isPaused = false;
            workflow.steps.forEach(step => {
                step.status = 'pending';
                step.progress = 0;
                step.logs = [];
            });
            addLog('工作流已重置', 'info');
            renderWorkflowSteps();
        }

        // 克隆工作流
        function cloneWorkflow() {
            const clonedWorkflow = JSON.parse(JSON.stringify(workflow));
            clonedWorkflow.steps.forEach((step, index) => {
                step.id = Date.now() + index;
                step.name = `${step.name} (副本)`;
            });
            workflow = clonedWorkflow;
            addLog('工作流已克隆', 'info');
            renderWorkflowSteps();
        }

        // 保存工作流
        function saveWorkflow() {
            localStorage.setItem('workflow', JSON.stringify(workflow));
            addLog('工作流已保存到本地存储', 'success');
        }

        // 从本地存储加载工作流
        function loadWorkflow() {
            const saved = localStorage.getItem('workflow');
            if (saved) {
                workflow = JSON.parse(saved);
                addLog('从本地存储加载工作流', 'info');
            }
            renderWorkflowSteps();
        }

        // 初始化事件监听器
        function initEventListeners() {
            runBtn.addEventListener('click', runWorkflow);
            pauseBtn.addEventListener('click', pauseWorkflow);
            resetBtn.addEventListener('click', resetWorkflow);
            cloneBtn.addEventListener('click', cloneWorkflow);
            saveBtn.addEventListener('click', saveWorkflow);
            
            // 保存到本地存储
            window.addEventListener('beforeunload', () => {
                localStorage.setItem('workflow', JSON.stringify(workflow));
            });
        }

        // 页面加载完成后初始化
        document.addEventListener('DOMContentLoaded', () => {
            loadWorkflow();
            initEventListeners();
            renderWorkflowSteps();
        });

        // 拖拽排序功能
        document.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('step-header')) {
                e.dataTransfer.setData('text/plain', e.target.parentElement.dataset.index);
            }
        });

        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        document.addEventListener('drop', (e) => {
            e.preventDefault();
            const draggedIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const targetElement = e.target.closest('.step-card');
            
            if (targetElement && draggedIndex !== undefined) {
                const targetIndex = parseInt(targetElement.dataset.index);
                
                if (draggedIndex !== targetIndex) {
                    // 重新排序
                    const draggedStep = workflow.steps[draggedIndex];
                    workflow.steps.splice(draggedIndex, 1);
                    workflow.steps.splice(targetIndex, 0, draggedStep);
                    
                    renderWorkflowSteps();
                    addLog(`步骤已重新排序`, 'info');
                }
            }
        });
    </script>
</body>
</html>
