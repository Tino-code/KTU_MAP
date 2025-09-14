const express = require('express');
const db = require('../config/database');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Validation rules
const outdoorRouteValidation = [
  body('from.lat').isFloat({ min: -90, max: 90 }),
  body('from.lon').isFloat({ min: -180, max: 180 }),
  body('to.lat').isFloat({ min: -90, max: 90 }),
  body('to.lon').isFloat({ min: -180, max: 180 }),
  body('mode').optional().isIn(['walking', 'cycling'])
];

const multimodalRouteValidation = [
  body('from.lat').isFloat({ min: -90, max: 90 }),
  body('from.lon').isFloat({ min: -180, max: 180 }),
  body('to.building_id').isInt({ min: 1 }),
  body('to.room_id').optional().isInt({ min: 1 })
];

// Helper function to find nearest outdoor node
async function findNearestOutdoorNode(lat, lon, maxDistance = 8) {
  const result = await db.query(`
    SELECT 
      id,
      ST_Distance(
        geom::geography,
        ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
      ) as distance
    FROM outdoor_node
    WHERE ST_DWithin(
      geom::geography,
      ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
      $3
    )
    ORDER BY distance
    LIMIT 1
  `, [lat, lon, maxDistance]);

  return result.rows[0] || null;
}

// Helper function to find nearest building entry point
async function findNearestBuildingEntry(buildingId, lat, lon) {
  const result = await db.query(`
    SELECT 
      n.id,
      ST_AsGeoJSON(n.geom) as geom,
      ST_Distance(
        n.geom::geography,
        ST_SetSRID(ST_MakePoint($3, $2), 4326)::geography
      ) as distance
    FROM outdoor_node n
    JOIN building b ON ST_Contains(b.footprint, n.geom)
    WHERE b.id = $1
    ORDER BY distance
    LIMIT 1
  `, [buildingId, lat, lon]);

  if (result.rows.length === 0) {
    return null;
  }

  return {
    ...result.rows[0],
    geom: JSON.parse(result.rows[0].geom)
  };
}

// Helper function to generate turn instructions
function generateTurnInstructions(path) {
  const instructions = [];
  
  for (let i = 0; i < path.length - 1; i++) {
    const current = path[i];
    const next = path[i + 1];
    
    if (i === 0) {
      instructions.push({
        type: 'start',
        instruction: 'Start navigation',
        distance: 0,
        heading: current.heading
      });
    }
    
    if (i < path.length - 2) {
      const afterNext = path[i + 2];
      const angle = calculateBearing(next, afterNext) - calculateBearing(current, next);
      const normalizedAngle = ((angle + 180) % 360) - 180;
      
      let turnType = 'continue';
      if (Math.abs(normalizedAngle) > 30) {
        turnType = normalizedAngle > 0 ? 'turn_right' : 'turn_left';
      }
      
      instructions.push({
        type: turnType,
        instruction: getTurnInstruction(turnType, Math.abs(normalizedAngle)),
        distance: current.distance || 0,
        heading: next.heading,
        angle: normalizedAngle
      });
    }
  }
  
  instructions.push({
    type: 'arrive',
    instruction: 'You have arrived at your destination',
    distance: 0,
    heading: path[path.length - 1].heading
  });
  
  return instructions;
}

function calculateBearing(from, to) {
  const lat1 = from.lat * Math.PI / 180;
  const lat2 = to.lat * Math.PI / 180;
  const deltaLon = (to.lon - from.lon) * Math.PI / 180;
  
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  
  let bearing = Math.atan2(y, x) * 180 / Math.PI;
  return (bearing + 360) % 360;
}

function getTurnInstruction(turnType, angle) {
  switch (turnType) {
    case 'turn_left':
      if (angle > 135) return 'Turn around';
      if (angle > 45) return 'Turn left';
      return 'Bear left';
    case 'turn_right':
      if (angle > 135) return 'Turn around';
      if (angle > 45) return 'Turn right';
      return 'Bear right';
    default:
      return 'Continue straight';
  }
}

// POST /api/routing/outdoor - Outdoor routing
router.post('/outdoor', outdoorRouteValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { from, to, mode = 'walking' } = req.body;

    // Find nearest nodes
    const fromNode = await findNearestOutdoorNode(from.lat, from.lon);
    const toNode = await findNearestOutdoorNode(to.lat, to.lon);

    if (!fromNode || !toNode) {
      return res.status(400).json({ 
        error: 'Could not find routing nodes near start or end point' 
      });
    }

    console.log('From node:', fromNode);
    console.log('To node:', toNode);

    // Simple routing without pgRouting - return direct path
    const fromNodeResult = await db.query(`
      SELECT 
        1 as seq,
        id as node,
        null as edge,
        0::numeric as cost,
        0::numeric as agg_cost,
        ST_AsGeoJSON(geom) as geom
      FROM outdoor_node 
      WHERE id = $1
    `, [fromNode.id]);

    const toNodeResult = await db.query(`
      SELECT 
        2 as seq,
        id as node,
        null as edge,
        ST_Distance(
          (SELECT geom FROM outdoor_node WHERE id = $1)::geography,
          (SELECT geom FROM outdoor_node WHERE id = $2)::geography
        ) as cost,
        ST_Distance(
          (SELECT geom FROM outdoor_node WHERE id = $1)::geography,
          (SELECT geom FROM outdoor_node WHERE id = $2)::geography
        ) as agg_cost,
        ST_AsGeoJSON(geom) as geom
      FROM outdoor_node 
      WHERE id = $2
    `, [fromNode.id, toNode.id]);

    const result = {
      rows: [...fromNodeResult.rows, ...toNodeResult.rows]
    };

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'No route found' });
    }

    // Build path with coordinates and headings
    const path = result.rows.map((row, index) => {
      const geom = JSON.parse(row.geom);
      const coords = geom.coordinates; // Point coordinates
      const lat = coords[1];
      const lon = coords[0];
      
      let heading = 0;
      if (index < result.rows.length - 1) {
        const nextGeom = JSON.parse(result.rows[index + 1].geom);
        const nextCoords = nextGeom.coordinates;
        heading = calculateBearing(
          { lat, lon },
          { lat: nextCoords[1], lon: nextCoords[0] }
        );
      }

      return {
        lat,
        lon,
        heading,
        distance: row.agg_cost
      };
    });

    const totalDistance = result.rows[result.rows.length - 1].agg_cost;
    const instructions = generateTurnInstructions(path);

    res.json({
      path,
      distance: totalDistance,
      eta: Math.round(totalDistance / (mode === 'cycling' ? 4 : 1.4)), // meters per second
      turn_instructions: instructions,
      mode
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/routing/multimodal - Multimodal routing (outdoor + indoor)
router.post('/multimodal', multimodalRouteValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { from, to } = req.body;

    // Find nearest outdoor node to start
    const fromNode = await findNearestOutdoorNode(from.lat, from.lon);
    if (!fromNode) {
      return res.status(400).json({ 
        error: 'Could not find routing node near start point' 
      });
    }

    // Find nearest building entry point
    const buildingEntry = await findNearestBuildingEntry(to.building_id, from.lat, from.lon);
    if (!buildingEntry) {
      return res.status(400).json({ 
        error: 'Could not find entry point for building' 
      });
    }

    // Get outdoor route to building
    const outdoorResult = await db.query(`
      SELECT 
        seq,
        node,
        edge,
        cost,
        agg_cost,
        ST_AsGeoJSON(geom) as geom
      FROM (
        SELECT 
          1 as seq,
          $1::integer as node,
          null as edge,
          0::numeric as cost,
          0::numeric as agg_cost,
          ST_AsGeoJSON(geom) as geom
        FROM outdoor_node 
        WHERE id = $1::integer
        UNION ALL
        SELECT 
          2 as seq,
          $2::integer as node,
          null as edge,
          ST_Distance(
            (SELECT geom FROM outdoor_node WHERE id = $1::integer)::geography,
            (SELECT geom FROM outdoor_node WHERE id = $2::integer)::geography
          ) as cost,
          ST_Distance(
            (SELECT geom FROM outdoor_node WHERE id = $1::integer)::geography,
            (SELECT geom FROM outdoor_node WHERE id = $2::integer)::geography
          ) as agg_cost,
          ST_AsGeoJSON(geom) as geom
        FROM outdoor_node 
        WHERE id = $2::integer
      ) AS di
      ORDER BY seq
    `, [fromNode.id, buildingEntry.id]);

    if (outdoorResult.rows.length === 0) {
      return res.status(400).json({ error: 'No outdoor route found' });
    }

    // Build outdoor path
    const outdoorPath = outdoorResult.rows.map((row, index) => {
      const geom = JSON.parse(row.geom);
      const coords = geom.coordinates;
      const lat = coords[1];
      const lon = coords[0];
      
      let heading = 0;
      if (index < outdoorResult.rows.length - 1) {
        const nextGeom = JSON.parse(outdoorResult.rows[index + 1].geom);
        const nextCoords = nextGeom.coordinates;
        heading = calculateBearing(
          { lat, lon },
          { lat: nextCoords[1], lon: nextCoords[0] }
        );
      }

      return {
        lat,
        lon,
        heading,
        distance: row.agg_cost
      };
    });

    const outdoorDistance = outdoorResult.rows[outdoorResult.rows.length - 1].agg_cost;
    const outdoorInstructions = generateTurnInstructions(outdoorPath);

    // Get indoor route if room is specified
    let indoorPath = null;
    let indoorInstructions = null;

    if (to.room_id) {
      // Get room details
      const roomResult = await db.query(`
        SELECT 
          r.id,
          r.name,
          r.room_number,
          f.level_number,
          ST_AsGeoJSON(r.location) as location
        FROM room r
        JOIN floor f ON r.floor_id = f.id
        WHERE r.id = $1
      `, [to.room_id]);

      if (roomResult.rows.length > 0) {
        const room = roomResult.rows[0];
        const location = JSON.parse(room.location);
        
        // Simple indoor navigation (would need indoor graph in real implementation)
        indoorPath = [{
          floor: room.level_number,
          room_id: room.id,
          room_name: room.name,
          room_number: room.room_number,
          location: location.coordinates
        }];

        indoorInstructions = [{
          floor: room.level_number,
          instruction: `Go to ${room.name} (${room.room_number})`,
          steps: ['Enter building', 'Go to floor ' + room.level_number, 'Find room ' + room.room_number]
        }];
      }
    }

    res.json({
      outdoor_path: outdoorPath,
      building_entry_point: buildingEntry,
      indoor_path: indoorPath,
      instructions_by_floor: indoorInstructions,
      outdoor_instructions: outdoorInstructions,
      total_distance: outdoorDistance,
      eta: Math.round(outdoorDistance / 1.4) // walking speed
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/routing/nodes/near - Find nodes near coordinates
router.get('/nodes/near', async (req, res, next) => {
  try {
    const { lat, lon, radius = 50 } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }

    const result = await db.query(`
      SELECT 
        id,
        type,
        ST_AsGeoJSON(geom) as geom,
        ST_Distance(
          geom::geography,
          ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
        ) as distance
      FROM outdoor_node
      WHERE ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
        $3
      )
      ORDER BY distance
      LIMIT 10
    `, [lat, lon, radius]);

    const nodes = result.rows.map(row => ({
      ...row,
      geom: JSON.parse(row.geom)
    }));

    res.json({ nodes });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


