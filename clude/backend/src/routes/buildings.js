const express = require('express');
const db = require('../config/database');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/buildings - Get all buildings
router.get('/', async (req, res, next) => {
  try {
    const { campus_id } = req.query;

    let query = `
      SELECT 
        b.id,
        b.name,
        b.levels,
        ST_AsGeoJSON(b.footprint) as footprint,
        ST_AsGeoJSON(b.centroid) as centroid,
        b.metadata,
        b.campus_id,
        c.name as campus_name,
        b.created_at,
        b.updated_at
      FROM building b
      JOIN campus c ON b.campus_id = c.id
    `;

    const params = [];
    if (campus_id) {
      query += ' WHERE b.campus_id = $1';
      params.push(campus_id);
    }

    query += ' ORDER BY b.name';

    const result = await db.query(query, params);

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

// GET /api/buildings/:id - Get specific building
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        b.id,
        b.name,
        b.levels,
        ST_AsGeoJSON(b.footprint) as footprint,
        ST_AsGeoJSON(b.centroid) as centroid,
        b.metadata,
        b.campus_id,
        c.name as campus_name,
        b.created_at,
        b.updated_at
      FROM building b
      JOIN campus c ON b.campus_id = c.id
      WHERE b.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Building not found' });
    }

    const building = result.rows[0];
    building.footprint = JSON.parse(building.footprint);
    building.centroid = JSON.parse(building.centroid);

    res.json({ building });
  } catch (error) {
    next(error);
  }
});

// GET /api/buildings/:id/floors - Get floors in building
router.get('/:id/floors', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        f.id,
        f.level_number,
        f.floorplan_geojson,
        f.indoor_graph_id,
        f.created_at,
        f.updated_at
      FROM floor f
      WHERE f.building_id = $1
      ORDER BY f.level_number
    `, [id]);

    const floors = result.rows.map(row => ({
      ...row,
      floorplan_geojson: row.floorplan_geojson ? JSON.parse(row.floorplan_geojson) : null
    }));

    res.json({ floors });
  } catch (error) {
    next(error);
  }
});

// GET /api/buildings/:id/rooms - Get all rooms in building
router.get('/:id/rooms', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { floor_id } = req.query;

    let query = `
      SELECT 
        r.id,
        r.name,
        r.room_number,
        ST_AsGeoJSON(r.location) as location,
        r.facing,
        r.metadata,
        r.building_id,
        r.floor_id,
        f.level_number,
        r.created_at,
        r.updated_at
      FROM room r
      JOIN floor f ON r.floor_id = f.id
      WHERE r.building_id = $1
    `;

    const params = [id];

    if (floor_id) {
      query += ' AND r.floor_id = $2';
      params.push(floor_id);
    }

    query += ' ORDER BY f.level_number, r.room_number';

    const result = await db.query(query, params);

    const rooms = result.rows.map(row => ({
      ...row,
      location: JSON.parse(row.location)
    }));

    res.json({ rooms });
  } catch (error) {
    next(error);
  }
});

// GET /api/buildings/:id/panoramas - Get panoramas in building
router.get('/:id/panoramas', async (req, res, next) => {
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
        p.created_at
      FROM panorama p
      WHERE p.location_type = 'building' AND p.location_id = $1
      ORDER BY p.created_at DESC
    `, [id]);

    res.json({ panoramas: result.rows });
  } catch (error) {
    next(error);
  }
});

// GET /api/buildings/search - Search buildings
router.get('/search', async (req, res, next) => {
  try {
    const { q, campus_id } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    let query = `
      SELECT 
        b.id,
        b.name,
        b.levels,
        ST_AsGeoJSON(b.centroid) as centroid,
        b.campus_id,
        c.name as campus_name
      FROM building b
      JOIN campus c ON b.campus_id = c.id
      WHERE b.name ILIKE $1
    `;

    const params = [`%${q}%`];

    if (campus_id) {
      query += ' AND b.campus_id = $2';
      params.push(campus_id);
    }

    query += ' ORDER BY b.name LIMIT 20';

    const result = await db.query(query, params);

    const buildings = result.rows.map(row => ({
      ...row,
      centroid: JSON.parse(row.centroid)
    }));

    res.json({ buildings });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


