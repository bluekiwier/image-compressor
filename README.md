AI图片压缩工具。以下是项目概览：


项目结构

image-compressor/
├── package.json          # 项目配置
├── server.js             # Express 后端服务器
├── public/
│   ├── index.html        # 前端页面
│   ├── styles.css        # 样式文件
│   └── app.js            # 前端 JavaScript
├── uploads/              # 上传的原始图片（自动清理）
└── compressed/           # 压缩后的图片（自动清理）

功能特性

图片格式支持: JPG、PNG、WebP、GIF、BMP、TIFF
压缩质量设置: 预设按钮（高/推荐/中/低）+ 自定义滑块（1-100%）
输出格式转换: 保持原格式或转换为 JPEG/PNG/WebP
原图与压缩图对比: 显示尺寸、文件大小、格式、预览图
批量处理: 最多同时上传 20 张图片
下载功能: 单个下载或全部下载

设计特点

绿色主题的现代简约风格
响应式布局，适配手机和桌面
拖放上传区域，操作直观
实时压缩进度显示

运行方式

cd image-compressor
npm install
npm start

服务器已在 http://localhost:3000 运行，可以在浏览器中访问测试。