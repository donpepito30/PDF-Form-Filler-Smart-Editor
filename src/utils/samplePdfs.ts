/**
 * Sample PDF Generator using PDF-lib
 * Generates realistic PDFs for both Interactive AcroForms and Flat Document editing
 */

import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

/**
 * SAMPLE 1: Interactive AcroForm Document (Application & Registration Form)
 */
export async function createSampleAcroFormPdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([600, 750]);
  const form = pdfDoc.getForm();

  // Header Banner
  page.drawRectangle({
    x: 40,
    y: 670,
    width: 520,
    height: 45,
    color: rgb(0.12, 0.23, 0.36),
  });

  page.drawText('FORMULARIO OFICIAL DE SOLICITUD DE EMPLEO', {
    x: 60,
    y: 688,
    size: 14,
    font: boldFont,
    color: rgb(1, 1, 1),
  });

  page.drawText('Documento con campos interactivos AcroForm detectables y editables', {
    x: 40,
    y: 650,
    size: 9,
    font: font,
    color: rgb(0.4, 0.45, 0.5),
  });

  // Section 1: Datos Personales
  page.drawText('1. DATOS PERSONALES', {
    x: 40,
    y: 620,
    size: 11,
    font: boldFont,
    color: rgb(0.12, 0.23, 0.36),
  });

  page.drawLine({
    start: { x: 40, y: 612 },
    end: { x: 560, y: 612 },
    thickness: 1,
    color: rgb(0.8, 0.85, 0.9),
  });

  // Field: Nombre Completo
  page.drawText('Nombre Completo:', { x: 40, y: 585, size: 10, font });
  const nameField = form.createTextField('fullName');
  nameField.setText('Alejandro Ramirez');
  nameField.addToPage(page, { x: 150, y: 575, width: 220, height: 22 });

  // Field: DNI / Pasaporte
  page.drawText('DNI / Pasaporte:', { x: 385, y: 585, size: 10, font });
  const idField = form.createTextField('documentId');
  idField.setText('78492019-K');
  idField.addToPage(page, { x: 470, y: 575, width: 90, height: 22 });

  // Field: Correo Electrónico
  page.drawText('Correo Electrónico:', { x: 40, y: 545, size: 10, font });
  const emailField = form.createTextField('email');
  emailField.setText('alejandro.ramirez@empresa.com');
  emailField.addToPage(page, { x: 150, y: 535, width: 220, height: 22 });

  // Field: Teléfono
  page.drawText('Teléfono de Contacto:', { x: 385, y: 545, size: 10, font });
  const phoneField = form.createTextField('phone');
  phoneField.setText('+34 612 345 678');
  phoneField.addToPage(page, { x: 470, y: 535, width: 90, height: 22 });

  // Section 2: Preferencias Laborales
  page.drawText('2. PREFERENCIAS LABORALES & ROL', {
    x: 40,
    y: 490,
    size: 11,
    font: boldFont,
    color: rgb(0.12, 0.23, 0.36),
  });

  page.drawLine({
    start: { x: 40, y: 482 },
    end: { x: 560, y: 482 },
    thickness: 1,
    color: rgb(0.8, 0.85, 0.9),
  });

  // Dropdown: Departamento
  page.drawText('Departamento:', { x: 40, y: 455, size: 10, font });
  const deptDropdown = form.createDropdown('department');
  deptDropdown.addOptions(['Ingeniería de Software', 'Diseño de Producto', 'Finanzas & Contabilidad', 'Operaciones & Logística']);
  deptDropdown.select('Ingeniería de Software');
  deptDropdown.addToPage(page, { x: 150, y: 445, width: 220, height: 22 });

  // Radio: Modalidad
  page.drawText('Modalidad de Trabajo:', { x: 40, y: 410, size: 10, font });
  const modalityRadio = form.createRadioGroup('workModality');
  modalityRadio.addOptionToPage('Remoto', page, { x: 160, y: 408, width: 14, height: 14 });
  page.drawText('Remoto', { x: 180, y: 410, size: 9, font });

  modalityRadio.addOptionToPage('Híbrido', page, { x: 250, y: 408, width: 14, height: 14 });
  page.drawText('Híbrido', { x: 270, y: 410, size: 9, font });

  modalityRadio.addOptionToPage('Presencial', page, { x: 340, y: 408, width: 14, height: 14 });
  page.drawText('Presencial', { x: 360, y: 410, size: 9, font });
  modalityRadio.select('Remoto');

  // Checkboxes: Habilidades
  page.drawText('Disponibilidad Inmediata:', { x: 40, y: 365, size: 10, font });
  const checkAvail = form.createCheckBox('immediateAvailability');
  checkAvail.check();
  checkAvail.addToPage(page, { x: 180, y: 362, width: 16, height: 16 });
  page.drawText('Sí, disponible para incorporación en 15 días', { x: 205, y: 365, size: 9, font });

  page.drawText('Permiso de Conducir:', { x: 40, y: 335, size: 10, font });
  const checkDrive = form.createCheckBox('hasDrivingLicense');
  checkDrive.uncheck();
  checkDrive.addToPage(page, { x: 180, y: 332, width: 16, height: 16 });
  page.drawText('Posee carnet clase B vigente', { x: 205, y: 335, size: 9, font });

  // Section 3: Observaciones y Carta de Presentación
  page.drawText('3. CARTA DE PRESENTACIÓN & EXPERIENCIA', {
    x: 40,
    y: 290,
    size: 11,
    font: boldFont,
    color: rgb(0.12, 0.23, 0.36),
  });

  page.drawLine({
    start: { x: 40, y: 282 },
    end: { x: 560, y: 282 },
    thickness: 1,
    color: rgb(0.8, 0.85, 0.9),
  });

  page.drawText('Resumen Profesional:', { x: 40, y: 255, size: 10, font });
  const coverField = form.createTextField('coverLetter');
  coverField.enableMultiline();
  coverField.setText('Desarrollador Full Stack con más de 6 años de experiencia en aplicaciones web de alto rendimiento, React, TypeScript y arquitecturas Cloud.');
  coverField.addToPage(page, { x: 40, y: 150, width: 520, height: 95 });

  // Footer Note
  page.drawText('Este formulario contiene campos nativos AcroForm. Puedes llenarlos en el panel lateral o directamente sobre el visor.', {
    x: 40,
    y: 70,
    size: 8,
    font,
    color: rgb(0.5, 0.55, 0.6),
  });

  return await pdfDoc.save();
}

/**
 * SAMPLE 2: Flat Document / Invoice for Smart Whiteout & Overlay Testing (Method 1)
 */
export async function createSampleFlatInvoicePdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([595, 842]); // A4 Size

  // Subtle warm paper tone background for invoice
  page.drawRectangle({
    x: 0,
    y: 0,
    width: 595,
    height: 842,
    color: rgb(0.985, 0.985, 0.975), // Slightly off-white #FAF9F8
  });

  // Top header banner
  page.drawRectangle({
    x: 40,
    y: 740,
    width: 515,
    height: 60,
    color: rgb(0.15, 0.22, 0.35),
  });

  page.drawText('INNOVA SOLUTIONS S.L.', {
    x: 60,
    y: 770,
    size: 16,
    font: boldFont,
    color: rgb(1, 1, 1),
  });

  page.drawText('FACTURA COMERCIAL Nº: INV-2026-0894', {
    x: 60,
    y: 752,
    size: 10,
    font: font,
    color: rgb(0.85, 0.9, 0.95),
  });

  // Invoice Details Box
  page.drawRectangle({
    x: 40,
    y: 640,
    width: 250,
    height: 85,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.85, 0.87, 0.9),
    borderWidth: 1,
  });

  page.drawText('DATOS DEL CLIENTE:', { x: 50, y: 705, size: 9, font: boldFont, color: rgb(0.3, 0.35, 0.4) });
  page.drawText('Cliente: Constructora Metropolitana S.A.', { x: 50, y: 688, size: 9, font });
  page.drawText('CIF/NIF: B-88491024', { x: 50, y: 672, size: 9, font });
  page.drawText('Dirección: Avda. de la Industria 45, Madrid', { x: 50, y: 656, size: 9, font });

  page.drawRectangle({
    x: 305,
    y: 640,
    width: 250,
    height: 85,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.85, 0.87, 0.9),
    borderWidth: 1,
  });

  page.drawText('DETALLES DE EMISIÓN:', { x: 315, y: 705, size: 9, font: boldFont, color: rgb(0.3, 0.35, 0.4) });
  page.drawText('Fecha de Emisión: 15 de Octubre de 2026', { x: 315, y: 688, size: 9, font });
  page.drawText('Fecha de Vencimiento: 15 de Noviembre de 2026', { x: 315, y: 672, size: 9, font });
  page.drawText('Estado de Pago: PENDIENTE DE PAGO', { x: 315, y: 656, size: 9, font: boldFont, color: rgb(0.8, 0.2, 0.2) });

  // Items Table Header
  page.drawRectangle({
    x: 40,
    y: 585,
    width: 515,
    height: 25,
    color: rgb(0.9, 0.93, 0.97),
  });

  page.drawText('DESCRIPCIÓN DEL SERVICIO', { x: 50, y: 593, size: 9, font: boldFont, color: rgb(0.15, 0.2, 0.3) });
  page.drawText('CANT.', { x: 330, y: 593, size: 9, font: boldFont, color: rgb(0.15, 0.2, 0.3) });
  page.drawText('PRECIO UNIT.', { x: 390, y: 593, size: 9, font: boldFont, color: rgb(0.15, 0.2, 0.3) });
  page.drawText('TOTAL', { x: 490, y: 593, size: 9, font: boldFont, color: rgb(0.15, 0.2, 0.3) });

  // Table Row 1
  page.drawText('Consultoría de Arquitectura Cloud e Infraestructura', { x: 50, y: 560, size: 9, font });
  page.drawText('40 horas', { x: 330, y: 560, size: 9, font });
  page.drawText('75,00 €', { x: 390, y: 560, size: 9, font });
  page.drawText('3.000,00 €', { x: 490, y: 560, size: 9, font });

  page.drawLine({ start: { x: 40, y: 548 }, end: { x: 555, y: 548 }, thickness: 0.5, color: rgb(0.88, 0.88, 0.88) });

  // Table Row 2
  page.drawText('Desarrollo de Módulo de Gestión Documental PDF', { x: 50, y: 525, size: 9, font });
  page.drawText('1 unidad', { x: 330, y: 525, size: 9, font });
  page.drawText('1.850,00 €', { x: 390, y: 525, size: 9, font });
  page.drawText('1.850,00 €', { x: 490, y: 525, size: 9, font });

  page.drawLine({ start: { x: 40, y: 513 }, end: { x: 555, y: 513 }, thickness: 0.5, color: rgb(0.88, 0.88, 0.88) });

  // Table Row 3
  page.drawText('Mantenimiento Preventivo y Soporte Técnico 24/7', { x: 50, y: 490, size: 9, font });
  page.drawText('1 mes', { x: 330, y: 490, size: 9, font });
  page.drawText('650,00 €', { x: 390, y: 490, size: 9, font });
  page.drawText('650,00 €', { x: 490, y: 490, size: 9, font });

  page.drawLine({ start: { x: 40, y: 478 }, end: { x: 555, y: 478 }, thickness: 1, color: rgb(0.7, 0.75, 0.8) });

  // Summary Totals
  page.drawText('Subtotal:', { x: 380, y: 445, size: 9, font });
  page.drawText('5.500,00 €', { x: 490, y: 445, size: 9, font });

  page.drawText('I.V.A. (21%):', { x: 380, y: 425, size: 9, font });
  page.drawText('1.155,00 €', { x: 490, y: 425, size: 9, font });

  page.drawRectangle({
    x: 370,
    y: 390,
    width: 185,
    height: 25,
    color: rgb(0.15, 0.22, 0.35),
  });

  page.drawText('TOTAL A PAGAR:', { x: 380, y: 399, size: 10, font: boldFont, color: rgb(1, 1, 1) });
  page.drawText('6.655,00 €', { x: 485, y: 399, size: 10, font: boldFont, color: rgb(1, 1, 1) });

  // Notes Box
  page.drawRectangle({
    x: 40,
    y: 280,
    width: 515,
    height: 70,
    color: rgb(0.96, 0.97, 0.98),
    borderColor: rgb(0.85, 0.88, 0.92),
    borderWidth: 1,
  });

  page.drawText('INSTRUCCIONES DE PAGO & CUENTA BANCARIA:', { x: 50, y: 332, size: 8, font: boldFont, color: rgb(0.3, 0.35, 0.4) });
  page.drawText('Banco Internacional: ES76 0049 1500 0512 3456 7890 (Titular: Innova Solutions S.L.)', { x: 50, y: 316, size: 8, font });
  page.drawText('Indicar número de factura INV-2026-0894 en el concepto de la transferencia bancaria.', { x: 50, y: 300, size: 8, font });

  // Signature Block
  page.drawText('Firma y Sello del Emisor:', { x: 40, y: 190, size: 9, font: boldFont, color: rgb(0.3, 0.35, 0.4) });
  page.drawLine({ start: { x: 40, y: 130 }, end: { x: 220, y: 130 }, thickness: 1, color: rgb(0.6, 0.6, 0.6) });
  page.drawText('D. Carlos M. Mendoza', { x: 40, y: 115, size: 8, font });
  page.drawText('Director de Operaciones', { x: 40, y: 103, size: 8, font, color: rgb(0.5, 0.5, 0.5) });

  // Smart Edit instructions hint on footer
  page.drawText('Sugerencia de prueba: Haz clic en "Edición Inteligente" para modificar cualquier nombre, importe o fecha con parche automático.', {
    x: 40,
    y: 40,
    size: 7.5,
    font,
    color: rgb(0.45, 0.5, 0.55),
  });

  return await pdfDoc.save();
}

/**
 * SAMPLE 3: Certificate / Contract Template for Signatures & Text Editing
 */
export async function createSampleCertificatePdf(): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const page = pdfDoc.addPage([792, 612]); // US Letter Landscape

  // Elegant decorative border
  page.drawRectangle({
    x: 20,
    y: 20,
    width: 752,
    height: 572,
    borderColor: rgb(0.15, 0.25, 0.4),
    borderWidth: 2,
  });

  page.drawRectangle({
    x: 26,
    y: 26,
    width: 740,
    height: 560,
    borderColor: rgb(0.8, 0.65, 0.3),
    borderWidth: 1,
  });

  page.drawText('ACADEMIA INTERNACIONAL DE TECNOLOGÍA', {
    x: 230,
    y: 520,
    size: 16,
    font: boldFont,
    color: rgb(0.15, 0.25, 0.4),
  });

  page.drawText('CERTIFICADO DE EXCELENCIA PROFESIONAL', {
    x: 180,
    y: 475,
    size: 20,
    font: boldFont,
    color: rgb(0.8, 0.55, 0.15),
  });

  page.drawText('Se otorga con distinción de honor el presente reconocimiento a:', {
    x: 230,
    y: 420,
    size: 12,
    font: italicFont,
    color: rgb(0.3, 0.3, 0.3),
  });

  // Name to edit
  page.drawText('DRA. MARÍA FERNANDA SUÁREZ', {
    x: 210,
    y: 360,
    size: 22,
    font: boldFont,
    color: rgb(0.1, 0.15, 0.25),
  });

  page.drawLine({
    start: { x: 160, y: 345 },
    end: { x: 632, y: 345 },
    thickness: 1,
    color: rgb(0.8, 0.65, 0.3),
  });

  page.drawText('Por haber completado satisfactoriamente el programa avanzado de especialización en', {
    x: 160,
    y: 305,
    size: 11,
    font: font,
    color: rgb(0.25, 0.25, 0.25),
  });

  page.drawText('Desarrollo de Software Moderno, TypeScript y Sistemas Distribuidos', {
    x: 185,
    y: 285,
    size: 12,
    font: boldFont,
    color: rgb(0.15, 0.25, 0.4),
  });

  page.drawText('con una dedicación de 180 horas lectivas y calificación sobresaliente.', {
    x: 235,
    y: 260,
    size: 11,
    font: font,
    color: rgb(0.25, 0.25, 0.25),
  });

  // Date and Signatures
  page.drawText('Emitido el 24 de Octubre de 2026', {
    x: 320,
    y: 190,
    size: 10,
    font: italicFont,
    color: rgb(0.4, 0.4, 0.4),
  });

  page.drawLine({ start: { x: 120, y: 120 }, end: { x: 300, y: 120 }, thickness: 1, color: rgb(0.5, 0.5, 0.5) });
  page.drawText('Prof. Roberto Gómez', { x: 155, y: 105, size: 9, font: boldFont });
  page.drawText('Director Académico', { x: 162, y: 92, size: 8, font, color: rgb(0.5, 0.5, 0.5) });

  page.drawLine({ start: { x: 492, y: 120 }, end: { x: 672, y: 120 }, thickness: 1, color: rgb(0.5, 0.5, 0.5) });
  page.drawText('Lic. Elena Martínez', { x: 535, y: 105, size: 9, font: boldFont });
  page.drawText('Secretaría General', { x: 540, y: 92, size: 8, font, color: rgb(0.5, 0.5, 0.5) });

  return await pdfDoc.save();
}
