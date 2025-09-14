const express = require('express');
const db = require('../config/database');
const { requireRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// All admin routes require admin role
router.use(requireRole('admin'));

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'Admin routes are working!' });
});

// GET /api/admin/campus - Get all campuses (admin view)
router.get('/campus', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        id, name, 
        ST_AsGeoJSON(polygon) as polygon,
        created_at, updated_at
      FROM campus
      ORDER BY name
    `);

    const campuses = result.rows.map(row => ({
      ...row,
      polygon: JSON.parse(row.polygon)
    }));

    res.json({ campuses });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/buildings - Get all buildings (admin view)
router.get('/buildings', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        b.id, b.name, b.levels, b.campus_id,
        ST_AsGeoJSON(b.footprint) as footprint,
        ST_AsGeoJSON(b.centroid) as centroid,
        b.metadata, b.created_at, b.updated_at,
        c.name as campus_name
      FROM building b
      JOIN campus c ON b.campus_id = c.id
      ORDER BY b.name
    `);

    const buildings = result.rows.map(row => ({
      ...row,
      footprint: JSON.parse(row.footprint),
      centroid: JSON.parse(row.centroid)
    }));

    res.json({ buildings });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/rooms - Get all rooms (admin view)
router.get('/rooms', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        r.id, r.name, r.room_number, r.building_id, r.floor_id,
        ST_AsGeoJSON(r.location) as location,
        r.facing, r.metadata, r.created_at, r.updated_at,
        f.level_number, b.name as building_name
      FROM room r
      JOIN floor f ON r.floor_id = f.id
      JOIN building b ON r.building_id = b.id
      ORDER BY b.name, f.level_number, r.room_number
    `);

    const rooms = result.rows.map(row => ({
      ...row,
      location: JSON.parse(row.location)
    }));

    res.json({ rooms });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/outdoor-nodes - Get all outdoor nodes
router.get('/outdoor-nodes', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        id, type, 
        ST_AsGeoJSON(geom) as geom,
        neighbors, metadata, created_at, updated_at
      FROM outdoor_node
      ORDER BY id
    `);

    const nodes = result.rows.map(row => ({
      ...row,
      geom: JSON.parse(row.geom),
      latitude: row.geom.coordinates[1],
      longitude: row.geom.coordinates[0]
    }));

    res.json({ nodes });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/outdoor-edges - Get all outdoor edges
router.get('/outdoor-edges', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        id, source_node, target_node, cost,
        ST_AsGeoJSON(geometry) as geometry,
        created_at, updated_at
      FROM outdoor_edge
      ORDER BY id
    `);

    const edges = result.rows.map(row => ({
      ...row,
      geometry: JSON.parse(row.geometry),
      distance: row.cost
    }));

    res.json({ edges });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/media - Get all media
router.get('/media', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        id, location_type, location_id, url, media_type,
        heading, pitch, elevation, lat, lon,
        created_at, updated_at, created_by
      FROM panorama
      ORDER BY created_at DESC
    `);

    res.json({ media: result.rows });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/users - Get all users
router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        id, email, name, role, is_active, created_at, last_login
      FROM users
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (role) {
      paramCount++;
      query += ` AND role = $${paramCount}`;
      params.push(role);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    res.json({ users: result.rows });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/stats - Get system statistics
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await db.query(`
      SELECT 
        (SELECT COUNT(*) FROM campus) as campus_count,
        (SELECT COUNT(*) FROM building) as building_count,
        (SELECT COUNT(*) FROM floor) as floor_count,
        (SELECT COUNT(*) FROM room) as room_count,
        (SELECT COUNT(*) FROM outdoor_node) as node_count,
        (SELECT COUNT(*) FROM outdoor_edge) as edge_count,
        (SELECT COUNT(*) FROM panorama) as panorama_count,
        (SELECT COUNT(*) FROM users) as user_count
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/campus - Create campus
router.post('/campus', [
  body('name').trim().isLength({ min: 2 }),
  body('polygon').isObject()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, polygon } = req.body;

    const result = await db.query(`
      INSERT INTO campus (name, polygon)
      VALUES ($1, ST_GeomFromGeoJSON($2))
      RETURNING id, name, created_at
    `, [name, JSON.stringify(polygon)]);

    res.status(201).json({ campus: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/buildings - Create building
router.post('/buildings', [
  body('name').trim().isLength({ min: 2 }),
  body('campus_id').isInt({ min: 1 }),
  body('footprint').isObject(),
  body('levels').isInt({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, campus_id, footprint, levels, metadata } = req.body;

    const result = await db.query(`
      INSERT INTO building (name, campus_id, footprint, levels, metadata)
      VALUES ($1, $2, ST_GeomFromGeoJSON($3), $4, $5)
      RETURNING id, name, levels, created_at
    `, [name, campus_id, JSON.stringify(footprint), levels, metadata || {}]);

    res.status(201).json({ building: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/floors - Create floor
router.post('/floors', [
  body('building_id').isInt({ min: 1 }),
  body('level_number').isInt({ min: 0 }),
  body('name').optional().trim().isLength({ min: 1 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { building_id, level_number, name, metadata } = req.body;

    const result = await db.query(`
      INSERT INTO floor (building_id, level_number, name, metadata)
      VALUES ($1, $2, $3, $4)
      RETURNING id, building_id, level_number, name, created_at
    `, [building_id, level_number, name || `Level ${level_number}`, metadata || {}]);

    res.status(201).json({ floor: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/rooms - Create room
router.post('/rooms', [
  body('building_id').isInt({ min: 1 }),
  body('floor_id').isInt({ min: 1 }),
  body('name').trim().isLength({ min: 1 }),
  body('room_number').trim().isLength({ min: 1 }),
  body('location').isObject()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { building_id, floor_id, name, room_number, location, facing, metadata } = req.body;

    const result = await db.query(`
      INSERT INTO room (building_id, floor_id, name, room_number, location, facing, metadata)
      VALUES ($1, $2, $3, $4, ST_GeomFromGeoJSON($5), $6, $7)
      RETURNING id, name, room_number, created_at
    `, [building_id, floor_id, name, room_number, JSON.stringify(location), facing, metadata || {}]);

    res.status(201).json({ room: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/outdoor-nodes - Create outdoor node
router.post('/outdoor-nodes', [
  body('type').isIn(['entrance', 'path', 'landmark', 'building_entrance']),
  body('geom').isObject(),
  body('neighbors').optional().isArray()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { type, geom, neighbors, metadata } = req.body;

    const result = await db.query(`
      INSERT INTO outdoor_node (type, geom, neighbors, metadata)
      VALUES ($1, ST_GeomFromGeoJSON($2), $3, $4)
      RETURNING id, type, created_at
    `, [type, JSON.stringify(geom), neighbors || [], metadata || {}]);

    res.status(201).json({ node: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/outdoor-edges - Create outdoor edge
router.post('/outdoor-edges', [
  body('source_node').isInt({ min: 1 }),
  body('target_node').isInt({ min: 1 }),
  body('cost').isFloat({ min: 0 }),
  body('geometry').isObject()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { source_node, target_node, cost, geometry } = req.body;

    const result = await db.query(`
      INSERT INTO outdoor_edge (source_node, target_node, cost, geometry)
      VALUES ($1, $2, $3, ST_GeomFromGeoJSON($4))
      RETURNING id, source_node, target_node, cost, created_at
    `, [source_node, target_node, cost, JSON.stringify(geometry)]);

    res.status(201).json({ edge: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/campus/:id - Update campus
router.put('/campus/:id', [
  body('name').optional().trim().isLength({ min: 2 }),
  body('polygon').optional().isObject()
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
    const { name, polygon } = req.body;

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (name) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      params.push(name);
    }

    if (polygon) {
      paramCount++;
      updateFields.push(`polygon = ST_GeomFromGeoJSON($${paramCount})`);
      params.push(JSON.stringify(polygon));
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = NOW()`);
    params.push(id);

    const result = await db.query(`
      UPDATE campus 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, name, created_at, updated_at
    `, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Campus not found' });
    }

    res.json({ campus: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/buildings/:id - Update building
router.put('/buildings/:id', [
  body('name').optional().trim().isLength({ min: 2 }),
  body('levels').optional().isInt({ min: 1 }),
  body('footprint').optional().isObject()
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
    const { name, levels, footprint, metadata } = req.body;

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (name) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      params.push(name);
    }

    if (levels) {
      paramCount++;
      updateFields.push(`levels = $${paramCount}`);
      params.push(levels);
    }

    if (footprint) {
      paramCount++;
      updateFields.push(`footprint = ST_GeomFromGeoJSON($${paramCount})`);
      params.push(JSON.stringify(footprint));
    }

    if (metadata) {
      paramCount++;
      updateFields.push(`metadata = $${paramCount}`);
      params.push(metadata);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = NOW()`);
    params.push(id);

    const result = await db.query(`
      UPDATE building 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, name, levels, created_at, updated_at
    `, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Building not found' });
    }

    res.json({ building: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/campus/:id - Delete campus
router.delete('/campus/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM campus 
      WHERE id = $1
      RETURNING id, name
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Campus not found' });
    }

    res.json({ message: 'Campus deleted successfully', campus: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/buildings/:id - Delete building
router.delete('/buildings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM building 
      WHERE id = $1
      RETURNING id, name
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Building not found' });
    }

    res.json({ message: 'Building deleted successfully', building: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/rooms/:id - Delete room
router.delete('/rooms/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM room 
      WHERE id = $1
      RETURNING id, name, room_number
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json({ message: 'Room deleted successfully', room: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/outdoor-nodes/:id - Delete outdoor node
router.delete('/outdoor-nodes/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM outdoor_node 
      WHERE id = $1
      RETURNING id, type
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Node not found' });
    }

    res.json({ message: 'Node deleted successfully', node: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/outdoor-edges/:id - Delete outdoor edge
router.delete('/outdoor-edges/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM outdoor_edge 
      WHERE id = $1
      RETURNING id, source_node, target_node
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Edge not found' });
    }

    res.json({ message: 'Edge deleted successfully', edge: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/media/:id - Delete media
router.delete('/media/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      DELETE FROM panorama 
      WHERE id = $1
      RETURNING id, url
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Media not found' });
    }

    res.json({ message: 'Media deleted successfully', media: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

module.exports = router;