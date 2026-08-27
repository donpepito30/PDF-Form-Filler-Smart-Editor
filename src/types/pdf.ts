/**
 * Types for PDF Form Filler & Smart Editor
 */

export type ToolMode = 
  | 'select'         // Select, move, resize overlays
  | 'smart-replace'  // Click existing text to auto-whiteout and replace
  | 'whiteout'       // Draw opaque rectangle to erase/cover anything
  | 'text'           // Place free text box
  | 'rich-text'      // Place rich text block overlay
  | 'signature'      // Place signature stamp
  | 'checkmark'      // Place interactive checkmark / cross / bullet
  | 'eyedropper';    // Sample background color from canvas

export type PDFFontFamily = 
  | 'Helvetica'
  | 'Helvetica-Bold'
  | 'Helvetica-Oblique'
  | 'Times-Roman'
  | 'Times-Bold'
  | 'Times-Italic'
  | 'Courier'
  | 'Courier-Bold'
  | 'Courier-Oblique';

export type TextAlign = 'left' | 'center' | 'right';

export type OverlayType = 
  | 'smart-replace'
  | 'whiteout'
  | 'text'
  | 'signature'
  | 'checkmark'
  | 'date'
  | 'rich-text';

export interface RichTextMark {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: string;
  backgroundColor?: string;
}

export interface RichTextBlock {
  id: string;
  type: 'paragraph' | 'heading' | 'list' | 'quote';
  text: string;
  marks: RichTextMark[];
}

export interface RichTextContent {
  blocks: RichTextBlock[];
}

export interface SmartOverlay {
  id: string;
  pageIndex: number; // 0-indexed
  // Coordinates in PDF points (72 DPI, from PDF top-left origin for easy calculation)
  x: number;
  y: number;
  width: number;
  height: number;
  type: OverlayType;
  
  // Text properties
  originalText?: string;
  text: string;
  fontFamily: PDFFontFamily;
  fontSize: number;
  textColor: string; // Hex e.g. #000000
  textAlign: TextAlign;
  lineHeight: number;
  isBold?: boolean;
  isItalic?: boolean;

  // Rich Text properties
  content?: RichTextContent;
  lineSpacing?: number;
  
  // Patch / Whiteout properties
  backgroundColor: string; // Hex e.g. #ffffff or sampled background color
  backgroundOpacity: number; // 0 to 1
  padding: number; // pt margin
  hasBorder?: boolean;
  borderColor?: string;
  borderWidth?: number;
  
  // Signature / Image properties
  signatureDataUrl?: string;
  
  // Checkmark properties
  isChecked?: boolean;
  checkmarkStyle?: 'check' | 'cross' | 'bullet' | 'dot';
}

export interface RichTextOverlay extends SmartOverlay {
  type: 'rich-text';
  content: RichTextContent;
  lineSpacing: number;
}

export type AcroFormFieldType = 
  | 'text'
  | 'checkbox'
  | 'radio'
  | 'dropdown'
  | 'optionlist'
  | 'button'
  | 'unknown';

export interface AcroFormField {
  name: string;
  type: AcroFormFieldType;
  value: string | boolean | string[];
  options?: string[]; // For dropdown, radio, optionlist
  pageIndex: number;
  rect?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  isReadOnly?: boolean;
  isRequired?: boolean;
  isMultiline?: boolean;
  maxLength?: number;
}

export interface PDFPageInfo {
  pageIndex: number;
  pageNumber: number; // 1-indexed
  width: number; // PDF points
  height: number; // PDF points
  rotation: number; // 0, 90, 180, 270
}

export interface PDFDocumentState {
  file: File | null;
  fileName: string;
  fileBytes: Uint8Array | null;
  numPages: number;
  currentPageIndex: number;
  pagesInfo: PDFPageInfo[];
  scale: number; // Viewport zoom scale (e.g. 1.0, 1.25)
  hasAcroForm: boolean;
  acroFields: AcroFormField[];
  overlays: SmartOverlay[];
  isLoading: boolean;
  loadingMessage: string;
  error: string | null;
}

export interface ExtractedTextItem {
  id: string;
  text: string;
  x: number; // PDF points
  y: number; // PDF points from bottom or top
  width: number;
  height: number;
  fontSize: number;
  fontFamily?: string;
  pageIndex: number;
}

export interface ColorSample {
  hex: string;
  rgb: { r: number; g: number; b: number };
  isWhite: boolean;
  confidence: number;
}

export interface ExportOptions {
  fileName: string;
  flatten: boolean; // Permanently lock AcroForm fields
  burnOverlays: boolean; // Always true
}
