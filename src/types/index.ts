export interface ProjectLabel {
  id: string;
  name: string;
  color: string;
  shortcut?: string;
}

export interface ProjectLayer {
  id: string;
  name: string;
  labels: ProjectLabel[];
}

export interface Project {
  id: number;
  name: string;
  created_at: string;
  labels: ProjectLabel[];
  layers?: ProjectLayer[];
  settings?: ProjectSettings;
}

export interface ProjectSettings {
  pageNavPrevKey: string;
  pageNavNextKey: string;
}

export interface Document {
  id: number;
  project_id: number;
  filename: string;
  created_at: string;
  page_count: number;
}

export interface Page {
  id: number;
  document_id: number;
  page_number: number;
  image_path: string;
  width: number;
  height: number;
  image_url: string;
}

export interface Annotation {
  id: number;
  page_id: number;
  layer_id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnnotationCreate {
  layer_id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExportPage {
  image: string;
  width: number;
  height: number;
  annotations: { layer: string; label: string; bbox: number[] }[];
  document_id: number;
  document_filename: string;
  page_id: number;
  page_number: number;
}
