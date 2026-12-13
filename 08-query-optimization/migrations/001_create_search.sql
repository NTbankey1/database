-- Documents table for Full Text Search
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Standard B-Tree Index (for exact match)
CREATE INDEX idx_documents_title ON documents(title);

-- 2. Full Text Search Setup
ALTER TABLE documents ADD COLUMN search_vector tsvector;

-- Auto-update search vector trigger
CREATE FUNCTION documents_search_trigger() RETURNS trigger AS $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.content,'')), 'B');
  return new;
end
$$ LANGUAGE plpgsql;

CREATE TRIGGER tsvectorupdate BEFORE INSERT OR UPDATE
ON documents FOR EACH ROW EXECUTE FUNCTION documents_search_trigger();

-- 3. GIN Index (for fast full-text search)
CREATE INDEX idx_documents_search ON documents USING GIN(search_vector);
