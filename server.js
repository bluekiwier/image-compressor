const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure directories exist
const uploadsDir = path.join(__dirname, 'uploads');
const compressedDir = path.join(__dirname, 'compressed');
const publicDir = path.join(__dirname, 'public');

[uploadsDir, compressedDir, publicDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/tiff'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('不支持的图片格式。支持的格式：JPG, PNG, WebP, GIF, BMP, TIFF'));
        }
    }
});

// Serve static files
app.use(express.static(publicDir));
app.use('/uploads', express.static(uploadsDir));
app.use('/compressed', express.static(compressedDir));
app.use(express.json());

// Get image metadata
async function getImageMetadata(filePath) {
    const metadata = await sharp(filePath).metadata();
    const stats = fs.statSync(filePath);
    return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: stats.size
    };
}

// Compress image
async function compressImage(inputPath, outputPath, quality, format) {
    const image = sharp(inputPath);
    const metadata = await image.metadata();

    let outputFormat = format || metadata.format;
    if (outputFormat === 'gif') outputFormat = 'png'; // Convert GIF to PNG for compression

    const options = {};

    switch (outputFormat) {
        case 'jpeg':
        case 'jpg':
            options.quality = quality;
            await image.jpeg(options).toFile(outputPath);
            break;
        case 'png':
            // PNG uses compression level 0-9, we map quality percentage to this
            options.compressionLevel = Math.round(9 - (quality / 100) * 9);
            options.quality = quality;
            await image.png(options).toFile(outputPath);
            break;
        case 'webp':
            options.quality = quality;
            await image.webp(options).toFile(outputPath);
            break;
        default:
            options.quality = quality;
            await image.jpeg(options).toFile(outputPath);
            break;
    }

    return outputPath;
}

// Upload and compress endpoint
app.post('/api/compress', upload.array('images', 20), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: '请选择要上传的图片' });
        }

        const quality = parseInt(req.body.quality) || 80;
        const format = req.body.format || null; // null means keep original format

        const results = [];

        for (const file of req.files) {
            const inputPath = file.path;
            const originalMetadata = await getImageMetadata(inputPath);

            // Determine output format
            let outputFormat = format || originalMetadata.format;
            if (outputFormat === 'gif') outputFormat = 'png';

            const outputFilename = `${path.basename(file.filename, path.extname(file.filename))}_compressed.${outputFormat === 'jpeg' ? 'jpg' : outputFormat}`;
            const outputPath = path.join(compressedDir, outputFilename);

            await compressImage(inputPath, outputPath, quality, outputFormat);

            const compressedMetadata = await getImageMetadata(outputPath);

            const compressionRatio = ((1 - compressedMetadata.size / originalMetadata.size) * 100).toFixed(1);

            results.push({
                id: uuidv4(),
                originalName: file.originalname,
                original: {
                    url: `/uploads/${file.filename}`,
                    width: originalMetadata.width,
                    height: originalMetadata.height,
                    size: originalMetadata.size,
                    format: originalMetadata.format
                },
                compressed: {
                    url: `/compressed/${outputFilename}`,
                    filename: outputFilename,
                    width: compressedMetadata.width,
                    height: compressedMetadata.height,
                    size: compressedMetadata.size,
                    format: compressedMetadata.format
                },
                compressionRatio: parseFloat(compressionRatio),
                quality: quality
            });
        }

        res.json({ success: true, results });
    } catch (error) {
        console.error('Compression error:', error);
        res.status(500).json({ error: error.message || '压缩过程中出现错误' });
    }
});

// Download single file
app.get('/api/download/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(compressedDir, filename);

    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).json({ error: '文件未找到' });
    }
});

// Clean up old files (runs every hour)
function cleanupOldFiles() {
    const maxAge = 60 * 60 * 1000; // 1 hour

    [uploadsDir, compressedDir].forEach(dir => {
        fs.readdirSync(dir).forEach(file => {
            const filePath = path.join(dir, file);
            const stats = fs.statSync(filePath);
            if (Date.now() - stats.mtime.getTime() > maxAge) {
                fs.unlinkSync(filePath);
            }
        });
    });
}

setInterval(cleanupOldFiles, 60 * 60 * 1000);

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: '文件大小超过限制（最大50MB）' });
        }
    }
    res.status(500).json({ error: error.message || '服务器错误' });
});

app.listen(PORT, () => {
    console.log(`🖼️  图片压缩工具服务器运行在 http://localhost:${PORT}`);
});
