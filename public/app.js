// State
let compressedResults = [];
let currentQuality = 80;
let currentFormat = '';

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const selectBtn = document.getElementById('selectBtn');
const qualitySlider = document.getElementById('qualitySlider');
const qualityValue = document.getElementById('qualityValue');
const formatSelect = document.getElementById('formatSelect');
const presetBtns = document.querySelectorAll('.preset-btn');
const uploadProgress = document.getElementById('uploadProgress');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const resultsSection = document.getElementById('resultsSection');
const resultsList = document.getElementById('resultsList');
const resultsSummary = document.getElementById('resultsSummary');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const clearAllBtn = document.getElementById('clearAllBtn');

// Initialize
/**
 * 初始化函数
 * 用于启动应用程序并设置必要的事件监听器
 */
function init() {
    // 设置事件监听器，为交互元素绑定事件处理函数
    setupEventListeners();
}

// Event Listeners
/**
 * 设置所有事件监听器
 * 该函数负责为页面中的各种元素绑定事件处理函数
 */
function setupEventListeners() {
    // Upload area click
    selectBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    // Quality slider
    qualitySlider.addEventListener('input', handleQualityChange);

    // Preset buttons
    presetBtns.forEach(btn => {
        btn.addEventListener('click', handlePresetClick);
    });

    // Format select
    formatSelect.addEventListener('change', () => {
        currentFormat = formatSelect.value;
    });

    // Download all
    downloadAllBtn.addEventListener('click', handleDownloadAll);

    // Clear all
    clearAllBtn.addEventListener('click', handleClearAll);
}

// Drag and Drop handlers
/**
 * 处理拖拽悬停事件
 * @param {Event} e - 拖拽事件对象
 */
function handleDragOver(e) {
    e.preventDefault();    // 阻止默认行为（如浏览器打开拖拽的文件）
    e.stopPropagation();   // 阻止事件冒泡，防止事件传播到父元素
    uploadArea.classList.add('dragover');  // 为上传区域添加dragover样式类
}

/**
 * 处理拖拽离开事件的处理函数
 * 当用户将拖拽的元素离开上传区域时触发此函数
 * @param {Event} e - 事件对象，包含事件相关的信息
 */
function handleDragLeave(e) {
    e.preventDefault();  // 阻止事件的默认行为，避免浏览器对拖拽操作的默认处理
    e.stopPropagation(); // 阻止事件冒泡，防止事件被传播到父元素
    uploadArea.classList.remove('dragover');  // 移除上传区域的'dragover'类，取消拖拽状态的视觉反馈
}

/**
 * 处理文件拖放事件的处理函数
 * @param {Event} e - 拖放事件对象
 */
function handleDrop(e) {
    // 阻止默认行为和事件冒泡
    e.preventDefault();
    e.stopPropagation();
    // 移除拖放区域的拖放样式
    uploadArea.classList.remove('dragover');

    // 获取拖放的文件列表
    const files = e.dataTransfer.files;
    // 如果有文件被拖放，则处理这些文件
    if (files.length > 0) {
        processFiles(files);
    }
}

// File selection handler
/**
 * 处理文件选择事件的函数
 * 当用户选择文件后，此函数会被触发
 * @param {Event} e - 文件选择事件对象
 */
function handleFileSelect(e) {
    const files = e.target.files; // 获取用户选择的文件列表
    if (files.length > 0) { // 检查是否有文件被选择
        processFiles(files); // 如果有文件，则处理这些文件
    }
    fileInput.value = ''; // 清空文件输入框的值，允许用户再次选择相同的文件
}

// Quality change handler
/**
 * 处理质量变化的函数
 * @param {Event} e - 事件对象，包含触发事件的元素信息
 */
function handleQualityChange(e) {
    // 将事件目标元素的值转换为整数并赋给currentQuality
    currentQuality = parseInt(e.target.value);
    // 更新显示质量值的文本内容
    qualityValue.textContent = currentQuality;

    // Update active preset
    presetBtns.forEach(btn => {
        const btnQuality = parseInt(btn.dataset.quality);
        btn.classList.toggle('active', btnQuality === currentQuality);
    });
}

// Preset click handler
/**
 * 处理预设按钮点击事件的函数
 * @param {Object} e - 点击事件对象
 */
function handlePresetClick(e) {
    // 从点击事件的dataset中获取质量值并转换为整数
    const quality = parseInt(e.target.dataset.quality);
    // 更新当前质量值为点击的质量值
    currentQuality = quality;
    // 设置滑块的值为当前质量值
    qualitySlider.value = quality;
    // 更新质量显示文本为当前质量值
    qualityValue.textContent = quality;

    // 遍历所有预设按钮，移除active类
    presetBtns.forEach(btn => btn.classList.remove('active'));
    // 为当前点击的按钮添加active类
    e.target.classList.add('active');
}

// Process files
/**
 * 处理上传的图片文件，包括验证、上传和压缩
 * @param {FileList} files - 用户选择的文件列表
 * @returns {Promise<void>}
 */
async function processFiles(files) {
    // 筛选出有效的图片文件（仅允许特定的图片格式）
    const validFiles = Array.from(files).filter(file => {
        // 定义允许的图片类型列表
        const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/tiff'];
        // 检查文件类型是否在允许的类型列表中
        return validTypes.includes(file.type);
    });

    // 如果没有有效的图片文件，显示错误提示并返回
    if (validFiles.length === 0) {
        showToast('请选择有效的图片文件', 'error');
        return;
    }

    // 如果文件数量超过20张，显示错误提示并返回
    if (validFiles.length > 20) {
        showToast('一次最多只能处理20张图片', 'error');
        return;
    }

    // Show progress
    showProgress(true);
    updateProgress(0, '准备上传...');

    try {
        const formData = new FormData();
        validFiles.forEach(file => {
            formData.append('images', file);
        });
        formData.append('quality', currentQuality);
        if (currentFormat) {
            formData.append('format', currentFormat);
        }

        updateProgress(30, '正在上传图片...');

        const response = await fetch('/api/compress', {
            method: 'POST',
            body: formData
        });

        updateProgress(70, '正在压缩图片...');

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || '压缩失败');
        }

        updateProgress(100, '压缩完成！');

        // Add results
        compressedResults = [...compressedResults, ...data.results];
        renderResults();

        showToast(`成功压缩 ${data.results.length} 张图片`, 'success');
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setTimeout(() => {
            showProgress(false);
        }, 500);
    }
}

// Show/hide progress
/**
 * 显示或隐藏上传进度条
 * @param {boolean} show - 是否显示进度条
 * @returns {undefined}
 */
function showProgress(show) {
    // 使用classList.toggle方法根据show参数的值来添加或移除'show'类
    uploadProgress.classList.toggle('show', show);
}

// Update progress
/**
 * 更新进度条显示的函数
 * @param {number} percent - 进度百分比（0-100）
 * @param {string} text - 进度条显示的文本内容
 */
function updateProgress(percent, text) {
    // 设置进度条的宽度为百分比
    progressFill.style.width = `${percent}%`;
    // 更新进度条文本内容
    progressText.textContent = text;
}

// Render results
/**
 * 渲染压缩结果页面
 * 该函数负责处理和展示图片压缩的结果，包括统计信息和单个图片的详细信息
 */
function renderResults() {
    // 如果没有压缩结果，隐藏结果区域并返回
    if (compressedResults.length === 0) {
        resultsSection.classList.remove('show');
        return;
    }

    // 显示结果区域
    resultsSection.classList.add('show');

    // Render summary
    const totalOriginal = compressedResults.reduce((sum, r) => sum + r.original.size, 0);
    const totalCompressed = compressedResults.reduce((sum, r) => sum + r.compressed.size, 0);
    const totalSaved = totalOriginal - totalCompressed;
    const avgRatio = (totalSaved / totalOriginal * 100).toFixed(1);

    resultsSummary.innerHTML = `
        <div class="summary-item">
            <div class="summary-value">${compressedResults.length}</div>
            <div class="summary-label">处理图片数</div>
        </div>
        <div class="summary-item">
            <div class="summary-value">${formatFileSize(totalOriginal)}</div>
            <div class="summary-label">原始大小</div>
        </div>
        <div class="summary-item">
            <div class="summary-value">${formatFileSize(totalCompressed)}</div>
            <div class="summary-label">压缩后大小</div>
        </div>
        <div class="summary-item">
            <div class="summary-value">${avgRatio}%</div>
            <div class="summary-label">总体节省</div>
        </div>
    `;

    // Render list
    resultsList.innerHTML = compressedResults.map(result => `
        <div class="result-item" data-id="${result.id}">
            <div class="result-header">
                <span class="result-filename">${escapeHtml(result.originalName)}</span>
                <span class="result-ratio ${result.compressionRatio < 0 ? 'negative' : ''}">
                    ${result.compressionRatio >= 0 ? '↓' : '↑'} ${Math.abs(result.compressionRatio)}%
                </span>
            </div>
            <div class="result-content">
                <div class="result-comparison">
                    <div class="comparison-label">原始图片</div>
                    <div class="comparison-preview">
                        <img src="${result.original.url}" alt="原始图片" loading="lazy">
                    </div>
                    <div class="comparison-info">
                        <div class="info-item">
                            <span class="info-label">尺寸：</span>
                            <span class="info-value">${result.original.width} × ${result.original.height}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">大小：</span>
                            <span class="info-value">${formatFileSize(result.original.size)}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">格式：</span>
                            <span class="info-value">${result.original.format.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
                <div class="result-comparison">
                    <div class="comparison-label">压缩后</div>
                    <div class="comparison-preview">
                        <img src="${result.compressed.url}" alt="压缩后图片" loading="lazy">
                    </div>
                    <div class="comparison-info">
                        <div class="info-item">
                            <span class="info-label">尺寸：</span>
                            <span class="info-value">${result.compressed.width} × ${result.compressed.height}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">大小：</span>
                            <span class="info-value">${formatFileSize(result.compressed.size)}</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">格式：</span>
                            <span class="info-value">${result.compressed.format.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div class="result-actions">
                <button class="remove-btn" onclick="removeResult('${result.id}')" title="移除">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <a href="/api/download/${result.compressed.filename}" class="download-btn" download>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    下载
                </a>
            </div>
        </div>
    `).join('');
}

// Remove single result
/**
 * 根据ID删除结果
 * @param {number|string} id - 要删除的结果的ID
 */
function removeResult(id) {
    // 从compressedResults数组中过滤掉与指定ID不匹配的结果，实现删除功能
    compressedResults = compressedResults.filter(r => r.id !== id);
    // 重新渲染结果列表，以反映删除操作后的变化
    renderResults();
}

// Download all
/**
 * 处理批量下载所有图片的功能
 * 该函数会遍历压缩结果列表，依次触发每个图片的下载
 */
async function handleDownloadAll() {
    // 如果没有压缩结果，则直接返回
    if (compressedResults.length === 0) return;

    // Download files one by one
    for (const result of compressedResults) {
        const link = document.createElement('a');
        link.href = `/api/download/${result.compressed.filename}`;
        link.download = result.compressed.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Small delay between downloads
        await new Promise(resolve => setTimeout(resolve, 300));
    }

    showToast('开始下载所有图片', 'success');
}

// Clear all
/**
 * 清空所有结果的处理函数
 * 该函数会清空压缩结果数组，重新渲染结果，并显示成功提示
 */
function handleClearAll() {
    // 清空压缩结果数组
    compressedResults = [];
    // 重新渲染结果到界面
    renderResults();
    // 显示操作成功的提示信息
    showToast('已清空所有结果', 'success');
}

// Utility functions
/**
 * 格式化文件大小，将字节数转换为更易读的单位（KB、MB、GB等）
 * @param {number} bytes - 需要格式化的字节数
 * @returns {string} 格式化后的文件大小字符串，如 "1.5 MB"
 */
function formatFileSize(bytes) {
    // 如果字节数为0，直接返回"0 Bytes"
    if (bytes === 0) return '0 Bytes';
    // 定义单位转换的基础值1024和单位名称数组
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    // 计算合适的单位索引，Math.log(bytes) / Math.log(k)相当于以k为底的对数
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    // 将字节数转换为合适的单位，并保留两位小数，然后拼接单位名称返回
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 将文本中的HTML特殊字符转换为HTML实体，防止XSS攻击
 * @param {string} text - 需要转义的文本内容
 * @returns {string} 转义后的HTML字符串
 */
function escapeHtml(text) {
    // 创建一个临时的div元素
    const div = document.createElement('div');
    // 将文本内容设置为div的文本节点，浏览器会自动转义HTML特殊字符
    div.textContent = text;
    // 返回div的innerHTML，此时已经转义了HTML特殊字符
    return div.innerHTML;
}

/**
 * 显示一个提示消息，并在3秒后自动消失
 * @param {string} message - 要显示的消息内容
 * @param {string} [type='info'] - 提示消息的类型，默认为'info'
 */
function showToast(message, type = 'info') {
    // 检查是否已经存在提示消息，如果存在则先移除
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    // 创建新的提示消息元素
    const toast = document.createElement('div');
    // 添加类型样式类
    toast.className = `toast ${type}`;
    // 设置提示消息内容
    toast.textContent = message;
    // 将提示消息添加到页面中
    document.body.appendChild(toast);

    // 设置3秒后自动移除提示消息
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Initialize app
init();
