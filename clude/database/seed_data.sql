-- KTU Campus Mapping Database Seed Data
-- Sample data for Koforidua Technical University

-- Insert sample campus
INSERT INTO campus (name, polygon) VALUES (
    'Koforidua Technical University',
    ST_GeomFromGeoJSON('{
        "type": "Polygon",
        "coordinates": [[
            [-0.2833, 6.0833],
            [-0.2800, 6.0833],
            [-0.2800, 6.0867],
            [-0.2833, 6.0867],
            [-0.2833, 6.0833]
        ]]
    }')
);

-- Insert sample users
INSERT INTO users (email, password, name, role) VALUES 
    ('admin@ktu.edu.gh', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', 'Admin User', 'admin'),
    ('student@ktu.edu.gh', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', 'Student User', 'user'),
    ('staff@ktu.edu.gh', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', 'Staff User', 'user');

-- Insert sample buildings
INSERT INTO building (name, campus_id, footprint, levels, metadata) VALUES 
    ('Administration Block', 1, ST_GeomFromGeoJSON('{
        "type": "Polygon",
        "coordinates": [[
            [-0.2825, 6.0840],
            [-0.2820, 6.0840],
            [-0.2820, 6.0845],
            [-0.2825, 6.0845],
            [-0.2825, 6.0840]
        ]]
    }'), 3, '{"description": "Main administration building", "accessibility": true}'),
    
    ('Library', 1, ST_GeomFromGeoJSON('{
        "type": "Polygon",
        "coordinates": [[
            [-0.2815, 6.0840],
            [-0.2810, 6.0840],
            [-0.2810, 6.0845],
            [-0.2815, 6.0845],
            [-0.2815, 6.0840]
        ]]
    }'), 2, '{"description": "University library", "accessibility": true, "wifi": true}'),
    
    ('Engineering Block', 1, ST_GeomFromGeoJSON('{
        "type": "Polygon",
        "coordinates": [[
            [-0.2805, 6.0840],
            [-0.2800, 6.0840],
            [-0.2800, 6.0845],
            [-0.2805, 6.0845],
            [-0.2805, 6.0840]
        ]]
    }'), 4, '{"description": "Engineering faculty building", "accessibility": true, "labs": true}'),
    
    ('Student Center', 1, ST_GeomFromGeoJSON('{
        "type": "Polygon",
        "coordinates": [[
            [-0.2825, 6.0850],
            [-0.2820, 6.0850],
            [-0.2820, 6.0855],
            [-0.2825, 6.0855],
            [-0.2825, 6.0850]
        ]]
    }'), 2, '{"description": "Student activities center", "accessibility": true, "cafeteria": true}');

-- Insert sample floors
INSERT INTO floor (building_id, level_number, floorplan_geojson) VALUES 
    -- Administration Block floors
    (1, 0, '{"type": "FeatureCollection", "features": []}'),
    (1, 1, '{"type": "FeatureCollection", "features": []}'),
    (1, 2, '{"type": "FeatureCollection", "features": []}'),
    
    -- Library floors
    (2, 0, '{"type": "FeatureCollection", "features": []}'),
    (2, 1, '{"type": "FeatureCollection", "features": []}'),
    
    -- Engineering Block floors
    (3, 0, '{"type": "FeatureCollection", "features": []}'),
    (3, 1, '{"type": "FeatureCollection", "features": []}'),
    (3, 2, '{"type": "FeatureCollection", "features": []}'),
    (3, 3, '{"type": "FeatureCollection", "features": []}'),
    
    -- Student Center floors
    (4, 0, '{"type": "FeatureCollection", "features": []}'),
    (4, 1, '{"type": "FeatureCollection", "features": []}');

-- Insert sample rooms
INSERT INTO room (building_id, floor_id, name, room_number, location, facing, metadata) VALUES 
    -- Administration Block rooms
    (1, 1, 'Vice Chancellor Office', 'A101', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2822, 6.0842]}'), 0, '{"capacity": 8, "type": "office"}'),
    (1, 1, 'Registrar Office', 'A102', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2823, 6.0842]}'), 0, '{"capacity": 6, "type": "office"}'),
    (1, 2, 'Finance Office', 'A201', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2822, 6.0843]}'), 0, '{"capacity": 4, "type": "office"}'),
    
    -- Library rooms
    (2, 1, 'Main Reading Hall', 'L101', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2812, 6.0842]}'), 0, '{"capacity": 200, "type": "study_area"}'),
    (2, 1, 'Computer Lab', 'L102', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2813, 6.0842]}'), 0, '{"capacity": 30, "type": "lab"}'),
    
    -- Engineering Block rooms
    (3, 1, 'Mechanical Lab', 'E101', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2802, 6.0842]}'), 0, '{"capacity": 25, "type": "lab"}'),
    (3, 2, 'Electrical Lab', 'E201', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2802, 6.0843]}'), 0, '{"capacity": 20, "type": "lab"}'),
    (3, 3, 'Computer Lab', 'E301', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2802, 6.0844]}'), 0, '{"capacity": 40, "type": "lab"}'),
    
    -- Student Center rooms
    (4, 1, 'Cafeteria', 'S101', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2822, 6.0852]}'), 0, '{"capacity": 150, "type": "dining"}'),
    (4, 1, 'Student Lounge', 'S102', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2823, 6.0852]}'), 0, '{"capacity": 50, "type": "lounge"}');

-- Insert sample outdoor routing nodes
INSERT INTO outdoor_node (type, geom, metadata) VALUES 
    ('intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2825, 6.0835]}'), '{"name": "Main Gate"}'),
    ('intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2820, 6.0835]}'), '{"name": "Central Plaza"}'),
    ('intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2815, 6.0835]}'), '{"name": "Library Junction"}'),
    ('intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2810, 6.0835]}'), '{"name": "Engineering Junction"}'),
    ('intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2805, 6.0835]}'), '{"name": "East Gate"}'),
    
    ('path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2825, 6.0840]}'), '{"name": "Admin Walkway"}'),
    ('path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2820, 6.0840]}'), '{"name": "Admin-Library Path"}'),
    ('path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2815, 6.0840]}'), '{"name": "Library Walkway"}'),
    ('path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2810, 6.0840]}'), '{"name": "Library-Engineering Path"}'),
    ('path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2805, 6.0840]}'), '{"name": "Engineering Walkway"}'),
    
    ('building_entry', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2822, 6.0840]}'), '{"building_id": 1, "name": "Admin Entry"}'),
    ('building_entry', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2812, 6.0840]}'), '{"building_id": 2, "name": "Library Entry"}'),
    ('building_entry', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2802, 6.0840]}'), '{"building_id": 3, "name": "Engineering Entry"}'),
    ('building_entry', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [-0.2822, 6.0850]}'), '{"building_id": 4, "name": "Student Center Entry"}');

-- Insert sample outdoor routing edges
INSERT INTO outdoor_edge (source_node, target_node, cost, geometry) VALUES 
    -- Main paths
    (1, 2, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2825, 6.0835], [-0.2820, 6.0835]]}')),
    (2, 3, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2820, 6.0835], [-0.2815, 6.0835]]}')),
    (3, 4, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2815, 6.0835], [-0.2810, 6.0835]]}')),
    (4, 5, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2810, 6.0835], [-0.2805, 6.0835]]}')),
    
    -- Vertical paths
    (1, 6, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2825, 6.0835], [-0.2825, 6.0840]]}')),
    (2, 7, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2820, 6.0835], [-0.2820, 6.0840]]}')),
    (3, 8, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2815, 6.0835], [-0.2815, 6.0840]]}')),
    (4, 9, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2810, 6.0835], [-0.2810, 6.0840]]}')),
    (5, 10, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2805, 6.0835], [-0.2805, 6.0840]]}')),
    
    -- Building connections
    (6, 7, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2825, 6.0840], [-0.2820, 6.0840]]}')),
    (7, 8, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2820, 6.0840], [-0.2815, 6.0840]]}')),
    (8, 9, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2815, 6.0840], [-0.2810, 6.0840]]}')),
    (9, 10, 50, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2810, 6.0840], [-0.2805, 6.0840]]}')),
    
    -- Building entries
    (6, 11, 25, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2825, 6.0840], [-0.2822, 6.0840]]}')),
    (8, 12, 25, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2815, 6.0840], [-0.2812, 6.0840]]}')),
    (10, 13, 25, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2805, 6.0840], [-0.2802, 6.0840]]}')),
    
    -- Student Center connection
    (2, 14, 100, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[-0.2820, 6.0835], [-0.2822, 6.0850]]}'));

-- Insert sample indoor nodes for Administration Block
INSERT INTO indoor_node (floor_id, type, location, metadata) VALUES 
    -- Ground floor (floor_id = 1)
    (1, 'intersection', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [0, 0]}'), '{"name": "Main Entrance"}'),
    (1, 'path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [10, 0]}'), '{"name": "Lobby"}'),
    (1, 'staircase', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [20, 0]}'), '{"name": "Main Stairs"}'),
    
    -- First floor (floor_id = 2)
    (2, 'staircase', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [20, 0]}'), '{"name": "Main Stairs"}'),
    (2, 'path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [10, 0]}'), '{"name": "Corridor"}'),
    (2, 'path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [0, 0]}'), '{"name": "Office Area"}'),
    
    -- Second floor (floor_id = 3)
    (3, 'staircase', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [20, 0]}'), '{"name": "Main Stairs"}'),
    (3, 'path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [10, 0]}'), '{"name": "Corridor"}'),
    (3, 'path', ST_GeomFromGeoJSON('{"type": "Point", "coordinates": [0, 0]}'), '{"name": "Office Area"}');

-- Insert sample indoor edges for Administration Block
INSERT INTO indoor_edge (floor_id, source_node, target_node, cost, geometry) VALUES 
    -- Ground floor connections
    (1, 1, 2, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[0, 0], [10, 0]]}')),
    (1, 2, 3, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[10, 0], [20, 0]]}')),
    
    -- First floor connections
    (2, 4, 5, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[20, 0], [10, 0]]}')),
    (2, 5, 6, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[10, 0], [0, 0]]}')),
    
    -- Second floor connections
    (3, 7, 8, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[20, 0], [10, 0]]}')),
    (3, 8, 9, 10, ST_GeomFromGeoJSON('{"type": "LineString", "coordinates": [[10, 0], [0, 0]]}'));

-- Insert sample panoramas
INSERT INTO panorama (location_type, location_id, url, media_type, heading, pitch, elevation, lat, lon, created_by) VALUES 
    ('building', 1, 'https://example.com/panoramas/admin-building-360.jpg', 'image', 0, 0, 0, -0.2822, 6.0842, 1),
    ('building', 2, 'https://example.com/panoramas/library-360.jpg', 'image', 90, 0, 0, -0.2812, 6.0842, 1),
    ('building', 3, 'https://example.com/panoramas/engineering-360.jpg', 'image', 180, 0, 0, -0.2802, 6.0842, 1),
    ('room', 1, 'https://example.com/panoramas/vc-office-360.jpg', 'image', 0, 0, 0, NULL, NULL, 1),
    ('room', 4, 'https://example.com/panoramas/reading-hall-360.jpg', 'image', 0, 0, 0, NULL, NULL, 1),
    ('outdoor_node', 2, 'https://example.com/panoramas/central-plaza-360.jpg', 'image', 0, 0, 0, -0.2820, 6.0835, 1);

-- Update outdoor node neighbors (this will be done automatically by triggers, but we can verify)
UPDATE outdoor_node SET neighbors = array_agg(DISTINCT id) FROM outdoor_edge WHERE outdoor_node.id = outdoor_edge.source_node;
UPDATE outdoor_node SET neighbors = array_agg(DISTINCT id) FROM outdoor_edge WHERE outdoor_node.id = outdoor_edge.target_node;

-- Update indoor node neighbors
UPDATE indoor_node SET neighbors = array_agg(DISTINCT id) FROM indoor_edge WHERE indoor_node.id = indoor_edge.source_node;
UPDATE indoor_node SET neighbors = array_agg(DISTINCT id) FROM indoor_edge WHERE indoor_node.id = indoor_edge.target_node;





