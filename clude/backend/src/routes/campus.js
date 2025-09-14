const express = require('express');
const db = require('../config/database');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/campus - Get all campuses
router.get('/', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT 
        id, 
        name, 
        ST_AsGeoJSON(polygon) as polygon,
        created_at,
        updated_at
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

// GET /api/campus/:id - Get specific campus
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        id, 
        name, 
        ST_AsGeoJSON(polygon) as polygon,
        created_at,
        updated_at
      FROM campus 
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Campus not found' });
    }

    const campus = result.rows[0];
    campus.polygon = JSON.parse(campus.polygon);

    res.json({ campus });
  } catch (error) {
    next(error);
  }
});

// GET /api/campus/:id/bounds - Get campus bounding box
router.get('/:id/bounds', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        ST_AsGeoJSON(ST_Envelope(polygon)) as bounds
      FROM campus 
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Campus not found' });
    }

    const bounds = JSON.parse(result.rows[0].bounds);

    res.json({ bounds });
  } catch (error) {
    next(error);
  }
});

// GET /api/campus/:id/buildings - Get all buildings in campus
router.get('/:id/buildings', async (req, res, next) => {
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
        b.created_at,
        b.updated_at
      FROM building b
      WHERE b.campus_id = $1
      ORDER BY b.name
    `, [id]);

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

// GET /api/campus/:id/outdoor-nodes - Get outdoor routing nodes
router.get('/:id/outdoor-nodes', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        n.id,
        n.type,
        ST_AsGeoJSON(n.geom) as geom,
        n.neighbors
      FROM outdoor_node n
      JOIN campus c ON ST_Contains(c.polygon, n.geom)
      WHERE c.id = $1
    `, [id]);

    const nodes = result.rows.map(row => ({
      ...row,
      geom: JSON.parse(row.geom)
    }));

    res.json({ nodes });
  } catch (error) {
    next(error);
  }
});

// GET /api/campus/:id/outdoor-edges - Get outdoor routing edges
router.get('/:id/outdoor-edges', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query(`
      SELECT 
        e.id,
        e.source_node,
        e.target_node,
        e.cost,
        ST_AsGeoJSON(e.geometry) as geometry
      FROM outdoor_edge e
      JOIN outdoor_node n1 ON e.source_node = n1.id
      JOIN outdoor_node n2 ON e.target_node = n2.id
      JOIN campus c ON ST_Contains(c.polygon, n1.geom) AND ST_Contains(c.polygon, n2.geom)
      WHERE c.id = $1
    `, [id]);

    const edges = result.rows.map(row => ({
      ...row,
      geometry: JSON.parse(row.geometry)
    }));

    res.json({ edges });
  } catch (error) {
    next(error);
  }
});

// GET /api/campus/:id/panoramas - Get panoramas near campus
router.get('/:id/panoramas', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { lat, lon, radius = 1000 } = req.query;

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
        p.created_at
      FROM panorama p
      JOIN campus c ON ST_Contains(c.polygon, ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326))
      WHERE c.id = $1
    `;

    const params = [id];

    if (lat && lon) {
      query += ` AND ST_DWithin(
        ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
        ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326)::geography,
        $4
      )`;
      params.push(lon, lat, radius);
    }

    query += ' ORDER BY p.created_at DESC';

    const result = await db.query(query, params);

    res.json({ panoramas: result.rows });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


