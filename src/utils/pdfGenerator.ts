/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from "jspdf";

/**
 * Generates a clean A4 PDF file of the Surat Kuasa using jsPDF
 * @param title Title of the document
 * @param content Processed layout string with variables replaced
 * @param filename File name when downloaded
 */
export function generateSuratKuasaPDF(title: string, content: string, filename: string): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Margins & Dimensions (A4: 210 x 297 mm)
  const leftMargin = 20;
  const topMargin = 25;
  const rightMargin = 20;
  const printableWidth = 210 - leftMargin - rightMargin;

  // Title styling
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  
  // Draw Document Header / Title centered
  const splitTitle = doc.splitTextToSize(title.toUpperCase(), printableWidth);
  let currentY = topMargin;
  
  splitTitle.forEach((line: string) => {
    doc.text(line, 105, currentY, { align: "center" });
    currentY += 8;
  });

  // Underline
  doc.setLineWidth(0.5);
  doc.line(leftMargin, currentY + 2, 210 - rightMargin, currentY + 2);
  currentY += 12;

  // Body text
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setLineHeightFactor(1.5);

  // We split the paragraphs to handle splitTextToSize properly
  const paragraphs = content.split("\n");
  
  paragraphs.forEach((para) => {
    // If the paragraph is empty, just add spacing
    if (para.trim() === "") {
      currentY += 6;
      return;
    }

    // Wrap paragraph text
    const lines = doc.splitTextToSize(para, printableWidth) as string[];
    
    lines.forEach((line) => {
      // Check for page overflow
      if (currentY > 270) {
        doc.addPage();
        currentY = topMargin;
      }
      
      // Handle centered signatures or dates if a line contains tabs / spacing
      if (line.includes("                      ")) {
        // If it starts with spaces, print aligned to the right or center
        doc.setFont("helvetica", "normal");
        const cleanLine = line.trim();
        doc.text(cleanLine, 190, currentY, { align: "right" });
      } else {
        doc.text(line, leftMargin, currentY);
      }
      currentY += 6;
    });
  });

  // Make sure it saves with a .pdf extension
  const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  doc.save(safeName);
}
