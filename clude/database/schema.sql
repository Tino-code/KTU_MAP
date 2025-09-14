-- KTU Campus Mapping Database Schema
-- PostgreSQL with PostGIS and pgRouting extensions

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS postgis;

-- Enable pgRouting extension (optional - will be installed later)
-- CREATE EXTENSION IF NOT EXISTS pgrouting;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE node_type AS ENUM ('path', 'intersection', 'building_entry', 'staircase', 'elevator');
CREATE TYPE media_type AS ENUM ('image', 'video');
CREATE TYPE location_type AS ENUM ('building', 'floor', 'room', 'outdoor_node');

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Campus table
CREATE TABLE campus (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    polygon GEOMETRY(POLYGON, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Building table
CREATE TABLE building (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    campus_id INTEGER REFERENCES campus(id) ON DELETE CASCADE,
    footprint GEOMETRY(POLYGON, 4326) NOT NULL,
    centroid GEOMETRY(POINT, 4326) GENERATED ALWAYS AS (ST_Centroid(footprint)) STORED,
    levels INTEGER NOT NULL DEFAULT 1,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Floor table
CREATE TABLE floor (
    id SERIAL PRIMARY KEY,
    building_id INTEGER REFERENCES building(id) ON DELETE CASCADE,
    level_number INTEGER NOT NULL,
    floorplan_geojson JSONB,
    indoor_graph_id INTEGER, -- Reference to indoor routing graph
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(building_id, level_number)
);

-- Room table
CREATE TABLE room (
    id SERIAL PRIMARY KEY,
    building_id INTEGER REFERENCES building(id) ON DELETE CASCADE,
    floor_id INTEGER REFERENCES floor(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    room_number VARCHAR(50),
    location GEOMETRY(POINT, 4326), -- Point within floor coordinates
    facing DECIMAL(5,2) DEFAULT 0, -- Facing direction in degrees
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Outdoor routing nodes
CREATE TABLE outdoor_node (
    id SERIAL PRIMARY KEY,
    type node_type NOT NULL,
    geom GEOMETRY(POINT, 4326) NOT NULL,
    neighbors INTEGER[] DEFAULT '{}', -- Array of connected edge IDs
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Outdoor routing edges
CREATE TABLE outdoor_edge (
    id SERIAL PRIMARY KEY,
    source_node INTEGER REFERENCES outdoor_node(id) ON DELETE CASCADE,
    target_node INTEGER REFERENCES outdoor_node(id) ON DELETE CASCADE,
    cost DECIMAL(10,2) NOT NULL, -- Cost in meters
    geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indoor routing nodes (per floor)
CREATE TABLE indoor_node (
    id SERIAL PRIMARY KEY,
    floor_id INTEGER REFERENCES floor(id) ON DELETE CASCADE,
    type node_type NOT NULL,
    location GEOMETRY(POINT, 4326) NOT NULL, -- Local floor coordinates
    neighbors INTEGER[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indoor routing edges (per floor)
CREATE TABLE indoor_edge (
    id SERIAL PRIMARY KEY,
    floor_id INTEGER REFERENCES floor(id) ON DELETE CASCADE,
    source_node INTEGER REFERENCES indoor_node(id) ON DELETE CASCADE,
    target_node INTEGER REFERENCES indoor_node(id) ON DELETE CASCADE,
    cost DECIMAL(10,2) NOT NULL,
    geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 360 Panorama media
CREATE TABLE panorama (
    id SERIAL PRIMARY KEY,
    location_type location_type NOT NULL,
    location_id INTEGER NOT NULL, -- References building, floor, room, or outdoor_node
    url VARCHAR(500) NOT NULL,
    media_type media_type NOT NULL,
    heading DECIMAL(5,2) DEFAULT 0, -- Camera heading in degrees
    pitch DECIMAL(5,2) DEFAULT 0, -- Camera pitch in degrees
    elevation DECIMAL(8,2) DEFAULT 0, -- Elevation in meters
    lat DECIMAL(10, 8), -- GPS latitude if outdoor
    lon DECIMAL(11, 8), -- GPS longitude if outdoor
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Audit log for admin actions
CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_campus_polygon ON campus USING GIST (polygon);
CREATE INDEX idx_building_footprint ON building USING GIST (footprint);
CREATE INDEX idx_building_campus ON building (campus_id);
CREATE INDEX idx_floor_building ON floor (building_id);
CREATE INDEX idx_room_building ON room (building_id);
CREATE INDEX idx_room_floor ON room (floor_id);
CREATE INDEX idx_room_location ON room USING GIST (location);
CREATE INDEX idx_outdoor_node_geom ON outdoor_node USING GIST (geom);
CREATE INDEX idx_outdoor_node_type ON outdoor_node (type);
CREATE INDEX idx_outdoor_edge_source ON outdoor_edge (source_node);
CREATE INDEX idx_outdoor_edge_target ON outdoor_edge (target_node);
CREATE INDEX idx_outdoor_edge_geom ON outdoor_edge USING GIST (geometry);
CREATE INDEX idx_indoor_node_floor ON indoor_node (floor_id);
CREATE INDEX idx_indoor_node_location ON indoor_node USING GIST (location);
CREATE INDEX idx_indoor_edge_floor ON indoor_edge (floor_id);
CREATE INDEX idx_indoor_edge_source ON indoor_edge (source_node);
CREATE INDEX idx_indoor_edge_target ON indoor_edge (target_node);
CREATE INDEX idx_panorama_location ON panorama (location_type, location_id);
CREATE INDEX idx_panorama_coords ON panorama USING GIST (ST_SetSRID(ST_MakePoint(lon, lat), 4326)) WHERE lat IS NOT NULL AND lon IS NOT NULL;
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_audit_log_user ON audit_log (user_id);
CREATE INDEX idx_audit_log_created ON audit_log (created_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_campus_updated_at BEFORE UPDATE ON campus FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_building_updated_at BEFORE UPDATE ON building FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_floor_updated_at BEFORE UPDATE ON floor FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_room_updated_at BEFORE UPDATE ON room FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_outdoor_node_updated_at BEFORE UPDATE ON outdoor_node FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_outdoor_edge_updated_at BEFORE UPDATE ON outdoor_edge FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_indoor_node_updated_at BEFORE UPDATE ON indoor_node FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_indoor_edge_updated_at BEFORE UPDATE ON indoor_edge FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_panorama_updated_at BEFORE UPDATE ON panorama FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to update building centroid when footprint changes
CREATE OR REPLACE FUNCTION update_building_centroid()
RETURNS TRIGGER AS $$
BEGIN
    NEW.centroid = ST_Centroid(NEW.footprint);
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_building_centroid_trigger 
    BEFORE INSERT OR UPDATE OF footprint ON building 
    FOR EACH ROW EXECUTE FUNCTION update_building_centroid();

-- Create function to update outdoor node neighbors when edges change
CREATE OR REPLACE FUNCTION update_outdoor_node_neighbors()
RETURNS TRIGGER AS $$
BEGIN
    -- Update source node neighbors
    UPDATE outdoor_node 
    SET neighbors = array_agg(DISTINCT id)
    FROM outdoor_edge 
    WHERE outdoor_node.id = outdoor_edge.source_node;
    
    -- Update target node neighbors
    UPDATE outdoor_node 
    SET neighbors = array_agg(DISTINCT id)
    FROM outdoor_edge 
    WHERE outdoor_node.id = outdoor_edge.target_node;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

CREATE TRIGGER update_outdoor_node_neighbors_trigger 
    AFTER INSERT OR UPDATE OR DELETE ON outdoor_edge 
    FOR EACH ROW EXECUTE FUNCTION update_outdoor_node_neighbors();

-- Create function to update indoor node neighbors when edges change
CREATE OR REPLACE FUNCTION update_indoor_node_neighbors()
RETURNS TRIGGER AS $$
BEGIN
    -- Update source node neighbors
    UPDATE indoor_node 
    SET neighbors = array_agg(DISTINCT id)
    FROM indoor_edge 
    WHERE indoor_node.id = indoor_edge.source_node;
    
    -- Update target node neighbors
    UPDATE indoor_node 
    SET neighbors = array_agg(DISTINCT id)
    FROM indoor_edge 
    WHERE indoor_node.id = indoor_edge.target_node;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

CREATE TRIGGER update_indoor_node_neighbors_trigger 
    AFTER INSERT OR UPDATE OR DELETE ON indoor_edge 
    FOR EACH ROW EXECUTE FUNCTION update_indoor_node_neighbors();

-- Create views for common queries
CREATE VIEW building_summary AS
SELECT 
    b.id,
    b.name,
    b.levels,
    c.name as campus_name,
    ST_AsGeoJSON(b.footprint) as footprint,
    ST_AsGeoJSON(b.centroid) as centroid,
    COUNT(DISTINCT f.id) as floor_count,
    COUNT(DISTINCT r.id) as room_count,
    b.created_at,
    b.updated_at
FROM building b
JOIN campus c ON b.campus_id = c.id
LEFT JOIN floor f ON b.id = f.building_id
LEFT JOIN room r ON b.id = r.building_id
GROUP BY b.id, b.name, b.levels, c.name, b.footprint, b.centroid, b.created_at, b.updated_at;

CREATE VIEW room_summary AS
SELECT 
    r.id,
    r.name,
    r.room_number,
    b.name as building_name,
    f.level_number,
    ST_AsGeoJSON(r.location) as location,
    r.facing,
    r.created_at,
    r.updated_at
FROM room r
JOIN building b ON r.building_id = b.id
JOIN floor f ON r.floor_id = f.id;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO ktu_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO ktu_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO ktu_user;



