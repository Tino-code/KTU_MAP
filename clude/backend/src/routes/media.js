const express = require('express');
const multer = require('multer');
const AWS = require('aws-sdk');
const db = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024, // 50MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      ...(process.env.ALLOWED_IMAGE_TYPES || 'image/jpeg,image/png,image/webp').split(','),
      ...(process.env.ALLOWED_VIDEO_TYPES || 'video/mp4,video/webm').split(',')
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// Helper function to generate unique filename
function generateFileName(originalName, userId) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  const extension = originalName.split('.').pop();
  return `${userId}/${timestamp}-${random}.${extension}`;
}

// Helper function to upload file to S3
async function uploadToS3(file, fileName) {
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'public-read'
  };

  return new Promise((resolve, reject) => {
    s3.upload(params, (err, data) => {
      if (err) {
        reject(err);
      } else {
        resolve(data.Location);
      }
    });
  });
}

// POST /api/media/upload - Upload media file
router.post('/upload', authenticateToken, upload.single('media'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileName = generateFileName(req.file.originalname, req.user.id);
    const fileUrl = await uploadToS3(req.file, fileName);

    res.json({
      url: fileUrl,
      filename: fileName,
      size: req.file.size,
      mimetype: req.file.mimetype
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/media/panorama - Create panorama record
router.post('/panorama', authenticateToken, [
  body('location_type').isIn(['building', 'floor', 'room', 'outdoor_node']),
  body('location_id').isInt({ min: 1 }),
  body('url').isURL(),
  body('media_type').isIn(['image', 'video']),
  body('heading').optional().isFloat({ min: 0, max: 360 }),
  body('pitch').optional().isFloat({ min: -90, max: 90 }),
  body('elevation').optional().isFloat()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      location_type,
      location_id,
      url,
      media_type,
      heading = 0,
      pitch = 0,
      elevation = 0,
      lat,
      lon
    } = req.body;

    // Validate location exists
    let locationExists = false;
    switch (location_type) {
      case 'building':
        const buildingResult = await db.query('SELECT id FROM building WHERE id = $1', [location_id]);
        locationExists = buildingResult.rows.length > 0;
        break;
      case 'floor':
        const floorResult = await db.query('SELECT id FROM floor WHERE id = $1', [location_id]);
        locationExists = floorResult.rows.length > 0;
        break;
      case 'room':
        const roomResult = await db.query('SELECT id FROM room WHERE id = $1', [location_id]);
        locationExists = roomResult.rows.length > 0;
        break;
      case 'outdoor_node':
        const nodeResult = await db.query('SELECT id FROM outdoor_node WHERE id = $1', [location_id]);
        locationExists = nodeResult.rows.length > 0;
        break;
    }

    if (!locationExists) {
      return res.status(400).json({ error: 'Invalid location reference' });
    }

    const result = await db.query(`
      INSERT INTO panorama (
        location_type, location_id, url, media_type, 
        heading, pitch, elevation, lat, lon, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at
    `, [location_type, location_id, url, media_type, heading, pitch, elevation, lat, lon, req.user.id]);

    res.status(201).json({
      id: result.rows[0].id,
      created_at: result.rows[0].created_at
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/media/panoramas - Get panoramas
router.get('/panoramas', async (req, res, next) => {
  try {
    const { 
      location_type, 
      location_id, 
      lat, 
      lon, 
      radius = 1000,
      limit = 50 
    } = req.query;

    let query = `
      SELECT 
        p.id,
        p.location_type,
        p.location_id,
        p.url,
        p.media_type,
        p.heading,
        p.pitch,
        p.elevation,
        p.lat,
        p.lon,
        p.created_at,
        p.created_by
      FROM panorama p
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (location_type) {
      paramCount++;
      query += ` AND p.location_type = $${paramCount}`;
      params.push(location_type);
    }

    if (location_id) {
      paramCount++;
      query += ` AND p.location_id = $${paramCount}`;
      params.push(location_id);
    }

    if (lat && lon) {
      paramCount++;
      query += ` AND ST_DWithin(
        ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326)::geography,
        ST_SetSRID(ST_MakePoint($${paramCount + 1}, $${paramCount}), 4326)::geography,
        $${paramCount + 2}
      )`;
      params.push(lat, lon, radius);
      paramCount += 2;
    }

    query += ` ORDER BY p.created_at DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await db.query(query, params);

    res.json({ panoramas: result.rows });
  } catch (error) {
    next(error);
  }
});

// GET /api/media/panoramas/near - Get panoramas near coordinates
router.get('/panoramas/near', async (req, res, next) => {
  try {
    const { lat, lon, radius = 100 } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }

    const result = await db.query(`
      SELECT 
        p.id,
        p.location_type,
        p.location_id,
        p.url,
        p.media_type,
        p.heading,
        p.pitch,
        p.elevation,
        p.lat,
        p.lon,
        ST_Distance(
          ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326)::geography,
          ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
        ) as distance,
        p.created_at
      FROM panorama p
      WHERE ST_DWithin(
        ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326)::geography,
        ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
        $3
      )
      ORDER BY distance
      LIMIT 10
    `, [lat, lon, radius]);

    res.json({ panoramas: result.rows });
  } catch (error) {
    next(error);
  }
});

// GET /api/media/panorama/:id - Get specific panorama
router.get('/panorama/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        p.id,
        p.location_type,
        p.location_id,
        p.url,
        p.media_type,
        p.heading,
        p.pitch,
        p.elevation,
        p.lat,
        p.lon,
        p.created_at,
        p.created_by,
        u.name as created_by_name
      FROM panorama p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Panorama not found' });
    }

    res.json({ panorama: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// PUT /api/media/panorama/:id - Update panorama
router.put('/panorama/:id', authenticateToken, [
  body('heading').optional().isFloat({ min: 0, max: 360 }),
  body('pitch').optional().isFloat({ min: -90, max: 90 }),
  body('elevation').optional().isFloat()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { heading, pitch, elevation } = req.body;

    // Check if panorama exists and user has permission
    const existingResult = await db.query(
      'SELECT created_by FROM panorama WHERE id = $1',
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Panorama not found' });
    }

    // Only allow creator or admin to update
    if (existingResult.rows[0].created_by !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (heading !== undefined) {
      paramCount++;
      updateFields.push(`heading = $${paramCount}`);
      params.push(heading);
    }

    if (pitch !== undefined) {
      paramCount++;
      updateFields.push(`pitch = $${paramCount}`);
      params.push(pitch);
    }

    if (elevation !== undefined) {
      paramCount++;
      updateFields.push(`elevation = $${paramCount}`);
      params.push(elevation);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = NOW()`);
    params.push(id);

    const result = await db.query(`
      UPDATE panorama 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, heading, pitch, elevation, updated_at
    `, params);

    res.json({ panorama: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/media/panorama/:id - Delete panorama
router.delete('/panorama/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if panorama exists and user has permission
    const existingResult = await db.query(
      'SELECT created_by, url FROM panorama WHERE id = $1',
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Panorama not found' });
    }

    // Only allow creator or admin to delete
    if (existingResult.rows[0].created_by !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Permission denied' });
    }

    // Delete from database
    await db.query('DELETE FROM panorama WHERE id = $1', [id]);

    // TODO: Delete file from S3 (optional)
    // const fileName = existingResult.rows[0].url.split('/').pop();
    // await s3.deleteObject({ Bucket: process.env.S3_BUCKET_NAME, Key: fileName }).promise();

    res.json({ message: 'Panorama deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;






